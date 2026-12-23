import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { createHash } from 'node:crypto';

import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma.service.js';
import { CheckoutDto } from './dto/checkout.dto.js';

const MAX_BIGINT_ID = 9223372036854775807n;
const MAX_MONEY = new Prisma.Decimal('9999999999.99');

const orderDetails = {
  items: true,
  payment: true,
} satisfies Prisma.OrderInclude;

type OrderWithDetails = Prisma.OrderGetPayload<{
  include: typeof orderDetails;
}>;

function toOrderResponse(order: OrderWithDetails) {
  if (!order.payment) {
    throw new InternalServerErrorException(
      'The order payment record could not be loaded.',
    );
  }

  return {
    id: String(order.id),
    userId: String(order.userId),
    status: order.status,
    total: order.total.toString(),
    createdAt: order.createdAt,
    items: order.items.map((item) => ({
      id: String(item.id),
      productId: String(item.productId),
      productName: item.productName,
      unitPrice: item.unitPrice.toString(),
      quantity: item.quantity,
      lineTotal: item.lineTotal.toString(),
    })),
    payment: {
      id: String(order.payment.id),
      amount: order.payment.amount.toString(),
      method: order.payment.method,
      status: order.payment.status,
    },
  };
}

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async checkout(userId: bigint, dto: CheckoutDto) {
    const items = this.normalizeItems(dto);
    const requestHash = createHash('sha256')
      .update(JSON.stringify(items))
      .digest('hex');
    const idempotencyKey = dto.idempotencyKey.toLowerCase();
    const uniqueKey = {
      userId_idempotencyKey: { userId, idempotencyKey },
    };

    const existing = await this.prisma.order.findUnique({
      where: uniqueKey,
      include: orderDetails,
    });
    if (existing) {
      return this.returnExisting(existing, requestHash);
    }

    try {
      const order = await this.prisma.$transaction(async (tx) => {
        const pendingOrder = await tx.order.create({
          data: {
            userId,
            idempotencyKey,
            requestHash,
            total: new Prisma.Decimal(0),
          },
        });

        const orderItems: {
          orderId: bigint;
          productId: bigint;
          productName: string;
          unitPrice: Prisma.Decimal;
          quantity: number;
          lineTotal: Prisma.Decimal;
        }[] = [];
        let total = new Prisma.Decimal(0);

        for (const item of items) {
          const product = await tx.product.findUnique({
            where: { id: BigInt(item.productId) },
            select: {
              id: true,
              name: true,
              price: true,
              isActive: true,
            },
          });
          if (!product || !product.isActive) {
            throw new NotFoundException(
              `Product ${item.productId} is not available.`,
            );
          }

          const stockUpdate = await tx.product.updateMany({
            where: {
              id: product.id,
              isActive: true,
              stock: { gte: item.quantity },
            },
            data: { stock: { decrement: item.quantity } },
          });
          if (stockUpdate.count !== 1) {
            throw new BadRequestException(
              `Product ${item.productId} is out of stock or has insufficient stock.`,
            );
          }

          const lineTotal = product.price.mul(item.quantity);
          total = total.plus(lineTotal);
          if (total.greaterThan(MAX_MONEY)) {
            throw new BadRequestException(
              'The order total exceeds the supported amount.',
            );
          }

          orderItems.push({
            orderId: pendingOrder.id,
            productId: product.id,
            productName: product.name,
            unitPrice: product.price,
            quantity: item.quantity,
            lineTotal,
          });
        }

        await tx.orderItem.createMany({ data: orderItems });
        await tx.payment.create({
          data: {
            orderId: pendingOrder.id,
            amount: total,
            method: 'COD',
            status: 'PENDING',
          },
        });

        return tx.order.update({
          where: { id: pendingOrder.id },
          data: { total },
          include: orderDetails,
        });
      });

      return toOrderResponse(order);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const concurrentOrder = await this.prisma.order.findUnique({
          where: uniqueKey,
          include: orderDetails,
        });
        if (concurrentOrder) {
          return this.returnExisting(concurrentOrder, requestHash);
        }
      }
      throw error;
    }
  }

  private normalizeItems(dto: CheckoutDto) {
    const quantities = new Map<string, number>();
    for (const item of dto.items) {
      const productId = this.parseProductId(item.productId).toString();
      const quantity = (quantities.get(productId) ?? 0) + item.quantity;
      if (!Number.isSafeInteger(quantity) || quantity > 2147483647) {
        throw new BadRequestException('The requested quantity is too large.');
      }
      quantities.set(productId, quantity);
    }

    return [...quantities.entries()]
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([productId, quantity]) => ({ productId, quantity }));
  }

  private parseProductId(value: string): bigint {
    if (!/^[1-9]\d{0,18}$/.test(value)) {
      throw new BadRequestException('Product ID must be a positive integer.');
    }
    const id = BigInt(value);
    if (id > MAX_BIGINT_ID) {
      throw new BadRequestException('Product ID must be a positive integer.');
    }
    return id;
  }

  private returnExisting(order: OrderWithDetails, requestHash: string) {
    if (order.requestHash !== requestHash) {
      throw new ConflictException(
        'This idempotency key was already used for a different order.',
      );
    }
    return toOrderResponse(order);
  }
}
