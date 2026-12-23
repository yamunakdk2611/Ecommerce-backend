import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsInt,
  IsString,
  IsUUID,
  Matches,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

export class CheckoutItemDto {
  @IsString()
  @Matches(/^[1-9]\d{0,18}$/, {
    message: 'Product ID must be a positive integer.',
  })
  productId: string;

  @IsInt()
  @Min(1)
  @Max(2147483647)
  quantity: number;
}

export class CheckoutDto {
  @IsUUID('4', { message: 'A UUID v4 idempotencyKey is required.' })
  idempotencyKey: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => CheckoutItemDto)
  items: CheckoutItemDto[];
}
