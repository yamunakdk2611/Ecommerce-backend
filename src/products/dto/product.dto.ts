import { Transform, type TransformFnParams } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

const trim = ({ value }: TransformFnParams): unknown =>
  typeof value === 'string' ? value.trim() : value;

const PRICE_PATTERN = /^\d{1,10}(?:\.\d{1,2})?$/;

export class CreateProductDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name: string;

  @Transform(trim)
  @IsOptional()
  @IsString()
  description?: string | null;

  @Matches(PRICE_PATTERN, {
    message: 'Price must be a non-negative amount with up to two decimals.',
  })
  price: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(2147483647)
  stock?: number;
}

export class UpdateProductDto {
  @Transform(trim)
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name?: string;

  @Transform(trim)
  @IsOptional()
  @IsString()
  description?: string | null;

  @IsOptional()
  @Matches(PRICE_PATTERN, {
    message: 'Price must be a non-negative amount with up to two decimals.',
  })
  price?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(2147483647)
  stock?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
