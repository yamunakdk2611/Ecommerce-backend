import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import { Role } from '../generated/prisma/client.js';
import { JwtAuthGuard, Roles, RolesGuard } from '../auth/Guards/auth.guards.js';
import type { AuthenticatedRequest } from '../auth/Guards/auth.guards.js';
import { ResponseMessage } from '../response.js';
import { CheckoutDto } from './dto/checkout.dto.js';
import { OrdersService } from './orders.service.js';

@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post('checkout')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles([Role.CUSTOMER])
  @ResponseMessage('Order placed successfully')
  checkout(@Req() request: AuthenticatedRequest, @Body() dto: CheckoutDto) {
    return this.ordersService.checkout(request.user.id, dto);
  }
}
