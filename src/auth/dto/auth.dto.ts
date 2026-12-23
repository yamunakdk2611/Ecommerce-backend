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

/** Trims, and turns runs of spaces inside a name into one space. */
const normalizeName = ({ value }: TransformFnParams): unknown =>
  typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : value;

// User-facing messages. main.ts returns only the first failing one: for each
// field that is the TOP-most failing decorator, so "required" checks go first.
const FULL_NAME_MESSAGE = 'Please provide a valid full name.';
const EMAIL_MESSAGE = 'Please provide a valid email address.';
const PHONE_MESSAGE = 'Please provide a valid phone number.';
const PASSWORD_MESSAGE =
  'Password must meet the required security criteria: 8-72 characters with at least one uppercase letter, one lowercase letter, and one number or symbol.';

/**
 * Letters from any language (e.g. "Mandeep Acharya", "मनदीप आचार्य"), with
 * single spaces, apostrophes, hyphens or dots between parts. No digits.
 */
const FULL_NAME_PATTERN = /^[\p{L}\p{M}]+(?:[ '.-]+[\p{L}\p{M}]+)*\.?$/u;

/** One uppercase, one lowercase, and one digit or non-letter character. */
const STRONG_PASSWORD_PATTERN = /^(?=.*\p{Lu})(?=.*\p{Ll})(?=.*[^\p{L}]).*$/u;

/** Body of POST /api/auth/register (public customer registration). */
export class RegisterDto {
  @Transform(normalizeName)
  @IsNotEmpty({ message: 'Full name is required.' })
  @IsString({ message: FULL_NAME_MESSAGE })
  @Matches(FULL_NAME_PATTERN, { message: FULL_NAME_MESSAGE })
  @MinLength(2, { message: FULL_NAME_MESSAGE })
  @MaxLength(150, { message: 'Full name must be 150 characters or fewer.' })
  name: string;

  @Transform(normalizeEmail)
  @IsNotEmpty({ message: 'Email is required.' })
  @IsEmail({}, { message: EMAIL_MESSAGE })
  @MaxLength(254, { message: 'Email must be 254 characters or fewer.' })
  email: string;

  // Nepali mobile number: 10 digits starting with 96, 97 or 98.
  @Transform(trim)
  @IsNotEmpty({ message: 'Phone number is required.' })
  @Matches(/^9[678]\d{8}$/, { message: PHONE_MESSAGE })
  phone: string;

  // Not trimmed: spaces are part of the password. bcrypt only uses the first
  // 72 bytes, hence the upper limit.
  @IsNotEmpty({ message: 'Password is required.' })
  @IsString({ message: PASSWORD_MESSAGE })
  @MinLength(8, { message: PASSWORD_MESSAGE })
  @MaxLength(72, { message: PASSWORD_MESSAGE })
  @Matches(STRONG_PASSWORD_PATTERN, { message: PASSWORD_MESSAGE })
  password: string;
}

/**
 * Body of POST /api/auth/admin-setup. Kept separate from RegisterDto so that
 * changes to customer registration do not change the admin-setup contract.
 */
export class AdminSetupDto {
  @Transform(trim)
  @IsString({ message: FULL_NAME_MESSAGE })
  @IsNotEmpty({ message: FULL_NAME_MESSAGE })
  @MaxLength(150, { message: 'Full name must be 150 characters or fewer.' })
  fullName: string;

  @Transform(normalizeEmail)
  @IsEmail({}, { message: EMAIL_MESSAGE })
  @MaxLength(254, { message: 'Email must be 254 characters or fewer.' })
  email: string;

  // Nepali mobile number: 10 digits starting with 96, 97 or 98.
  @Transform(trim)
  @Matches(/^9[678]\d{8}$/, {
    message:
      'Please provide a valid 10-digit Nepali mobile number, e.g. 9812345678.',
  })
  phone: string;

  // bcrypt only uses the first 72 bytes of a password.
  @IsString({ message: 'Please provide a valid password.' })
  @MinLength(8, { message: 'Password must be between 8 and 72 characters.' })
  @MaxLength(72, { message: 'Password must be between 8 and 72 characters.' })
  password: string;

  /** Must match ADMIN_SETUP_KEY from the server environment. */
  @IsString()
  @IsNotEmpty()
  setupKey: string;
}

export class LoginDto {
  @Transform(normalizeEmail)
  @IsEmail({}, { message: EMAIL_MESSAGE })
  email: string;

  // No length rules here: login only checks the password against its hash.
  @IsString({ message: 'Please provide your password.' })
  @IsNotEmpty({ message: 'Please provide your password.' })
  password: string;
}
