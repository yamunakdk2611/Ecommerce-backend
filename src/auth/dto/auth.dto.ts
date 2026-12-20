import { Transform, type TransformFnParams } from 'class-transformer';
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

const trim = ({ value }: TransformFnParams): unknown =>
  typeof value === 'string' ? value.trim() : value;

const normalizeEmail = ({ value }: TransformFnParams): unknown =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

export class RegisterDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  fullName: string;

  @Transform(normalizeEmail)
  @IsEmail()
  @MaxLength(254)
  email: string;

  // Nepali mobile number: 10 digits starting with 96, 97 or 98.
  @Transform(trim)
  @Matches(/^9[678]\d{8}$/, {
    message: 'phone must be a 10-digit Nepali mobile number, e.g. 9812345678',
  })
  phone: string;

  // bcrypt only uses the first 72 bytes of a password.
  @IsString()
  @MinLength(8)
  @MaxLength(72)
  password: string;
}

export class AdminSetupDto extends RegisterDto {
  /** Must match ADMIN_SETUP_KEY from the server environment. */
  @IsString()
  @IsNotEmpty()
  setupKey: string;
}

export class LoginDto {
  @Transform(normalizeEmail)
  @IsEmail()
  email: string;

  // No length rules here: login only checks the password against its hash.
  @IsString()
  @IsNotEmpty()
  password: string;
}
