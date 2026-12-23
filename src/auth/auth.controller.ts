import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';

import { ResponseMessage } from '../response.js';
import { AuthService, toUserResponse } from './auth.service.js';
import { AdminSetupDto, LoginDto, RegisterDto } from './dto/auth.dto.js';
import {
  JwtAuthGuard,
  type AuthenticatedRequest,
} from './Guards/auth.guards.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @ResponseMessage('User registered successfully')
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post('admin-setup')
  @ResponseMessage('Admin account created successfully')
  adminSetup(@Body() dto: AdminSetupDto) {
    return this.authService.adminSetup(dto);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('User logged in successfully')
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ResponseMessage('Current user retrieved successfully')
  me(@Req() request: AuthenticatedRequest) {
    return toUserResponse(request.user);
  }
}
