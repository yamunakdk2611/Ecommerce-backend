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
const ADMIN_EXISTS_MESSAGE = 'Admin setup has already been completed';

/** The user fields that are safe to return to a client: never passwordHash. */
export const safeUserSelect = {
  id: true,
  email: true,
  fullName: true,
  phone: true,
  role: true,
  status: true,
  createdAt: true,
} satisfies Prisma.UserSelect;

export type SafeUser = Prisma.UserGetPayload<{ select: typeof safeUserSelect }>;

@Injectable()
export class AuthService {
  // Read at startup, so the app does not start without it.
  private readonly adminSetupKey: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    config: ConfigService,
  ) {
    this.adminSetupKey = config.getOrThrow<string>('ADMIN_SETUP_KEY');
  }

  /** Public registration always creates a CUSTOMER. */
  async register(dto: RegisterDto): Promise<SafeUser> {
    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
    return this.createUser(this.prisma, dto, passwordHash, Role.CUSTOMER);
  }

  /**
   * Creates the first ADMIN. Works only with the correct setup key and only
   * while no ADMIN exists. The check and the insert run in one SERIALIZABLE
   * transaction: if two requests run at the same time, PostgreSQL lets one
   * commit and aborts the other (P2034), which is reported as already done.
   */
  async adminSetup(dto: AdminSetupDto): Promise<SafeUser> {
    if (!this.isValidSetupKey(dto.setupKey)) {
      throw new ForbiddenException('Invalid setup key');
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);

    try {
      return await this.prisma.$transaction(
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
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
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

  /** Same endpoint and response for CUSTOMER and ADMIN. */
  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      select: { ...safeUserSelect, passwordHash: true },
    });

    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (user.status !== UserStatus.ACTIVE) {
      throw new ForbiddenException('This account is deactivated');
    }

    const { passwordHash: _passwordHash, ...safeUser } = user;

    return {
      accessToken: await this.jwtService.signAsync({ sub: user.id }),
      tokenType: 'Bearer',
      user: safeUser,
    };
  }

  private async createUser(
    db: Prisma.TransactionClient,
    dto: RegisterDto,
    passwordHash: string,
    role: Role,
  ): Promise<SafeUser> {
    const existing = await db.user.findFirst({
      where: { OR: [{ email: dto.email }, { phone: dto.phone }] },
      select: { email: true },
    });
    if (existing) {
      throw new ConflictException(
        existing.email === dto.email
          ? 'Email already exists'
          : 'Phone number already exists',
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
      // Another request registered the same email or phone just now.
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Email or phone number already exists');
      }
      throw error;
    }
  }

  /** Constant-time comparison, so response timing does not leak the key. */
  private isValidSetupKey(key: string): boolean {
    const sha256 = (value: string) =>
      createHash('sha256').update(value).digest();
    return timingSafeEqual(sha256(key), sha256(this.adminSetupKey));
  }
}
