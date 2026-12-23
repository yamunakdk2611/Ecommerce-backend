import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Role } from '../generated/prisma/client.js';
import { ResponseMessage } from '../response.js';
import {
  JwtAuthGuard,
  Roles,
  RolesGuard,
  type AuthenticatedRequest,
} from '../auth/Guards/auth.guards.js';
import { CreateProductDto, UpdateProductDto } from './dto/product.dto.js';
import { ProductsService } from './products.service.js';

/**
 * Every route needs a valid Bearer token (ADMIN or CUSTOMER).
 * Routes with @Roles([Role.ADMIN]) are ADMIN-only; the rest allow both roles.
 */
@Controller('products')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  @ResponseMessage('Products retrieved successfully')
  list(@Req() request: AuthenticatedRequest) {
    return this.productsService.list(request.user.role);
  }

  @Get(':id')
  @ResponseMessage('Product retrieved successfully')
  get(@Req() request: AuthenticatedRequest, @Param('id') id: string) {
    return this.productsService.get(id, request.user.role);
  }

  @Post()
  @Roles([Role.ADMIN])
  @ResponseMessage('Product created successfully')
  create(@Body() dto: CreateProductDto) {
    return this.productsService.create(dto);
  }

  @Patch(':id')
  @Roles([Role.ADMIN])
  @ResponseMessage('Product updated successfully')
  update(@Param('id') id: string, @Body() dto: UpdateProductDto) {
    return this.productsService.update(id, dto);
  }

  @Delete(':id')
  @Roles([Role.ADMIN])
  @ResponseMessage('Product deleted successfully')
  remove(@Param('id') id: string) {
    return this.productsService.remove(id);
  }
}
