import {
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { createHash, timingSafeEqual } from 'node:crypto';

import { PrismaService } from '../prisma.service.js';
import { Prisma, Role, UserStatus } from '../generated/prisma/client.js';
import { AdminSetupDto, LoginDto, RegisterDto } from './dto/auth.dto.js';

const BCRYPT_ROUNDS = 12;
const ADMIN_EXISTS_MESSAGE = 'Admin setup has already been completed.';

/** User fields safe to return to the client. Never expose passwordHash. */
export const safeUserSelect = {
  id: true,
  email: true,
  fullName: true,
  phone: true,
  role: true,
  status: true,
  createdAt: true,
} satisfies Prisma.UserSelect;

export type SafeUser = Prisma.UserGetPayload<{
  select: typeof safeUserSelect;
}>;

/** A user as sent to the client: the BIGINT id becomes a string. */
export type UserResponse = Omit<SafeUser, 'id'> & { id: string };

/** Profile fields of a new account (from registration or admin setup). */
type NewUser = Pick<Prisma.UserCreateInput, 'fullName' | 'email' | 'phone'>;

/**
 * Prisma returns BIGINT ids as JS bigint, which JSON.stringify cannot handle,
 * and big numbers lose precision in JavaScript clients. So ids go out as strings.
 */
export function toUserResponse(user: SafeUser): UserResponse {
  return { ...user, id: String(user.id) };
}

@Injectable()
export class AuthService {
  private readonly adminSetupKey: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    config: ConfigService,
  ) {
    this.adminSetupKey = config.getOrThrow<string>('ADMIN_SETUP_KEY');
  }

  /** Public registration always creates a CUSTOMER. */
  async register(dto: RegisterDto): Promise<UserResponse> {
    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);

    // The role is fixed here: RegisterDto has no role field, and the global
    // ValidationPipe rejects unknown fields such as "role".
    const user = await this.createUser(
      this.prisma,
      { fullName: dto.name, email: dto.email, phone: dto.phone },
      passwordHash,
      Role.CUSTOMER,
    );
    return toUserResponse(user);
  }

  /** Creates the first ADMIN using the configured setup key. */
  async adminSetup(dto: AdminSetupDto): Promise<UserResponse> {
    if (!this.isValidSetupKey(dto.setupKey)) {
      throw new ForbiddenException('Invalid admin setup key');
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);

    try {
      const admin = await this.prisma.$transaction(
        async (tx) => {
          const admin = await tx.user.findFirst({
            where: { role: Role.ADMIN },
            select: { id: true },
          });

          if (admin) {
            throw new ForbiddenException(ADMIN_EXISTS_MESSAGE);
          }

          return this.createUser(tx, dto, passwordHash, Role.ADMIN);
        },
        {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        },
      );
      return toUserResponse(admin);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2034'
      ) {
        throw new ForbiddenException(ADMIN_EXISTS_MESSAGE);
      }

      throw error;
    }
  }

  /** Login for both CUSTOMER and ADMIN. */
  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      select: {
        ...safeUserSelect,
        passwordHash: true,
      },
    });

    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (user.status !== UserStatus.ACTIVE) {
      throw new ForbiddenException(
        'Your account is deactivated. Please contact support.',
      );
    }

    // status is checked above but not returned; passwordHash is never returned.
    const {
      id: userId,
      passwordHash: _passwordHash,
      status: _status,
      ...rest
    } = user;
    const id = String(userId);

    // role is informational for clients; guards always re-read it from the DB.
    return {
      accessToken: await this.jwtService.signAsync({
        sub: id,
        role: rest.role,
      }),
      tokenType: 'Bearer',
      user: { id, ...rest },
    };
  }

  /** Creates a user with the requested role. */
  private async createUser(
    db: Prisma.TransactionClient | PrismaService,
    dto: NewUser,
    passwordHash: string,
    role: Role,
  ): Promise<SafeUser> {
    const existing = await db.user.findFirst({
      where: {
        OR: [
          { email: dto.email },
          ...(dto.phone ? [{ phone: dto.phone }] : []),
        ],
      },
      select: {
        email: true,
        phone: true,
      },
    });

    if (existing) {
      throw new ConflictException(
        existing.email === dto.email
          ? 'Email is already registered.'
          : 'Phone number is already registered.',
      );
    }

    try {
      return await db.user.create({
        data: {
          fullName: dto.fullName,
          email: dto.email,
          phone: dto.phone,
          passwordHash,
          role,
        },
        select: safeUserSelect,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'Email or phone number is already registered.',
        );
      }

      throw error;
    }
  }

  /** Constant-time comparison of the admin setup key. */
  private isValidSetupKey(key: string): boolean {
    const sha256 = (value: string) =>
      createHash('sha256').update(value).digest();

    return timingSafeEqual(sha256(key), sha256(this.adminSetupKey));
  }
}
