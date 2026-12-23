import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, Role } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma.service.js';
import { CreateProductDto, UpdateProductDto } from './dto/product.dto.js';

const MAX_BIGINT_ID = 9223372036854775807n;

type ProductRecord = Prisma.ProductGetPayload<object>;

function toProductResponse(product: ProductRecord) {
  return {
    ...product,
    id: String(product.id),
    price: product.price.toString(),
  };
}

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  /** ADMIN sees every product (including archived); CUSTOMER sees active only. */
  async list(role: Role) {
    const products = await this.prisma.product.findMany({
      where: role === Role.ADMIN ? {} : { isActive: true },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    return products.map(toProductResponse);
  }

  /** ADMIN can read archived products; CUSTOMER gets 404 for them. */
  async get(id: string, role: Role) {
    const product = await this.prisma.product.findFirst({
      where: {
        id: this.parseId(id),
        ...(role === Role.ADMIN ? {} : { isActive: true }),
      },
    });
    if (!product) {
      throw new NotFoundException('Product not found');
    }
    return toProductResponse(product);
  }

  async create(dto: CreateProductDto) {
    const product = await this.prisma.product.create({
      data: {
        name: dto.name,
        description: dto.description,
        price: new Prisma.Decimal(dto.price),
        stock: dto.stock ?? 0,
      },
    });
    return toProductResponse(product);
  }

  async update(id: string, dto: UpdateProductDto) {
    const productId = this.parseId(id);
    const existing = await this.prisma.product.findUnique({
      where: { id: productId },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundException('Product not found');
    }

    const data: Prisma.ProductUpdateInput = {};
    if (dto.name !== undefined) data.name = dto.name;
    if (dto.description !== undefined) data.description = dto.description;
    if (dto.price !== undefined) data.price = new Prisma.Decimal(dto.price);
    if (dto.stock !== undefined) data.stock = dto.stock;
    if (dto.isActive !== undefined) data.isActive = dto.isActive;

    const product = await this.prisma.product.update({
      where: { id: productId },
      data,
    });
    return toProductResponse(product);
  }

  /**
   * Permanent delete: the row is removed from the database. Returns the
   * deleted product. Products that appear in orders are protected by the
   * order_items foreign key (ON DELETE RESTRICT), so order history is kept.
   */
  async remove(id: string) {
    try {
      const product = await this.prisma.product.delete({
        where: { id: this.parseId(id) },
      });
      return toProductResponse(product);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        // P2025: no row with this id.
        if (error.code === 'P2025') {
          throw new NotFoundException('Product not found');
        }
        // P2003: order items still reference this product (foreign key).
        if (error.code === 'P2003') {
          throw new ConflictException(
            'This product cannot be deleted because it is part of existing orders. Deactivate it instead with PATCH { "isActive": false }.',
          );
        }
      }
      throw error;
    }
  }

  private parseId(value: string): bigint {
    if (!/^[1-9]\d{0,18}$/.test(value)) {
      throw new BadRequestException('Product ID must be a positive integer');
    }
    const id = BigInt(value);
    if (id > MAX_BIGINT_ID) {
      throw new BadRequestException('Product ID must be a positive integer');
    }
    return id;
  }
}
