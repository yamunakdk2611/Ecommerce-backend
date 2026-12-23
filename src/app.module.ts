import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { AuthModule } from './auth/auth.module.js';
import { CategoriesModule } from './categories/categories.module.js';
import { OrdersModule } from './orders/orders.module.js';
import { ProductsModule } from './products/products.module.js';

/** Stops startup on bad settings. Messages never include the values. */
function validateEnv(env: Record<string, unknown>): Record<string, unknown> {
  const { DATABASE_URL, JWT_SECRET, ADMIN_SETUP_KEY } = env;
  const errors: string[] = [];

  if (!isPostgresUrl(DATABASE_URL)) {
    errors.push(
      'DATABASE_URL must be a postgresql://USER:PASSWORD@HOST:PORT/DB URL',
    );
  }
  if (typeof JWT_SECRET !== 'string' || JWT_SECRET.trim().length < 32) {
    errors.push('JWT_SECRET must be at least 32 characters');
  }
  if (typeof ADMIN_SETUP_KEY !== 'string' || ADMIN_SETUP_KEY.trim() === '') {
    errors.push('ADMIN_SETUP_KEY is required');
  }

  if (errors.length > 0) {
    throw new Error(`Invalid environment variables: ${errors.join('; ')}`);
  }
  return env;
}

function isPostgresUrl(value: unknown): boolean {
  if (typeof value !== 'string' || !URL.canParse(value)) {
    return false;
  }
  const { protocol, hostname, pathname } = new URL(value);
  return (
    (protocol === 'postgresql:' || protocol === 'postgres:') &&
    hostname !== '' &&
    pathname.length > 1
  );
}

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    AuthModule,
    CategoriesModule,
    ProductsModule,
    OrdersModule,
  ],
})
export class AppModule {}
