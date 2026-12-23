import { Transform, Type, type TransformFnParams } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';

// Decorator order matters: when several rules fail, the error message comes
// from the top-most one (see toValidationMessage in main.ts).

const trim = ({ value }: TransformFnParams): unknown =>
  typeof value === 'string' ? value.trim() : value;

const trimLower = ({ value }: TransformFnParams): unknown =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SLUG_MESSAGE =
  'Slug may contain only lowercase letters, numbers and single hyphens (e.g. "mens-shoes").';

export class CreateCategoryDto {
  @Transform(trim)
  @IsString({ message: 'Name is required and must be text.' })
  @IsNotEmpty({ message: 'Name is required.' })
  @MaxLength(100, { message: 'Name must be at most 100 characters.' })
  name: string;

  /** Optional: generated from the name when omitted. */
  @Transform(trimLower)
  @IsOptional()
  @IsString({ message: 'Slug must be text.' })
  @Matches(SLUG_PATTERN, { message: SLUG_MESSAGE })
  @MaxLength(120, { message: 'Slug must be at most 120 characters.' })
  slug?: string;

  @Transform(trim)
  @IsOptional()
  @IsString({ message: 'Description must be text.' })
  @MaxLength(2000, { message: 'Description must be at most 2000 characters.' })
  description?: string | null;
}

export class UpdateCategoryDto {
  // ValidateIf instead of IsOptional: omitting name is fine, sending null is not.
  @Transform(trim)
  @ValidateIf((dto: UpdateCategoryDto) => dto.name !== undefined)
  @IsString({ message: 'Name must be text.' })
  @IsNotEmpty({ message: 'Name cannot be empty.' })
  @MaxLength(100, { message: 'Name must be at most 100 characters.' })
  name?: string;

  /** When omitted and the name changes, the slug is regenerated. */
  @Transform(trimLower)
  @ValidateIf((dto: UpdateCategoryDto) => dto.slug !== undefined)
  @IsString({ message: 'Slug must be text.' })
  @Matches(SLUG_PATTERN, { message: SLUG_MESSAGE })
  @MaxLength(120, { message: 'Slug must be at most 120 characters.' })
  slug?: string;

  /** Send null (or "") to clear the description. */
  @Transform(trim)
  @IsOptional()
  @IsString({ message: 'Description must be text.' })
  @MaxLength(2000, { message: 'Description must be at most 2000 characters.' })
  description?: string | null;
}

export class ListCategoriesQueryDto {
  /** Matches anywhere in the name or slug, case-insensitive. */
  @Transform(trim)
  @IsOptional()
  @IsString({ message: 'Search must be text.' })
  @MaxLength(100, { message: 'Search must be at most 100 characters.' })
  search?: string;

  @Type(() => Number)
  @IsOptional()
  @IsInt({ message: 'Page must be a whole number.' })
  @Min(1, { message: 'Page must be at least 1.' })
  @Max(1000000, { message: 'Page must be at most 1000000.' })
  page: number = 1;

  @Type(() => Number)
  @IsOptional()
  @IsInt({ message: 'Limit must be a whole number.' })
  @Min(1, { message: 'Limit must be at least 1.' })
  @Max(100, { message: 'Limit must be at most 100.' })
  limit: number = 100;
}
