import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';

import { Role, UserStatus } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma.service.js';
import { safeUserSelect, type SafeUser } from '../auth.service.js';

const MAX_BIGINT_ID = 9223372036854775807n;

export type AuthenticatedRequest = Request & { user: SafeUser };

/**
 * Accepts only `Authorization: Bearer <token>` with a token signed by this
 * server. The user is loaded from the database on every request, so a deleted
 * or deactivated account loses access immediately.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const header = request.headers.authorization;

    if (!header) {
      throw new UnauthorizedException('Access token is required');
    }

    const [type, token, ...rest] = header.split(' ');
    if (type !== 'Bearer' || !token || rest.length > 0) {
      throw new UnauthorizedException(
        'Authorization header must be: Bearer <token>',
      );
    }

    let payload: { sub: string };
    try {
      payload = await this.jwtService.verifyAsync<{ sub: string }>(token);
    } catch {
      throw new UnauthorizedException('Invalid access token');
    }

    // sub is the user's BIGINT id as a string. Tokens issued before the switch
    // from UUIDs carry a UUID here and are rejected.
    if (
      typeof payload.sub !== 'string' ||
      !/^[1-9]\d{0,18}$/.test(payload.sub)
    ) {
      throw new UnauthorizedException('Invalid access token');
    }
    const userId = BigInt(payload.sub);
    if (userId > MAX_BIGINT_ID) {
      throw new UnauthorizedException('Invalid access token');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: safeUserSelect,
    });
    if (!user || user.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedException('Invalid access token');
    }

    request.user = user;
    return true;
  }
}

/** Roles allowed to call a route: @Roles([Role.ADMIN]). */
export const Roles = Reflector.createDecorator<Role[]>();

/**
 * Use after JwtAuthGuard: @UseGuards(JwtAuthGuard, RolesGuard).
 * Allows the request only for the roles in @Roles.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride(Roles, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!roles || roles.length === 0) {
      return true;
    }

    const { user } = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!roles.includes(user.role)) {
      throw new ForbiddenException(
        'You do not have permission to access this resource',
      );
    }
    return true;
  }
}
