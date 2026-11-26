import { applyDecorators } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

/** Same rules as the client's former `passwordSchema` (8–128 characters). */
export function IsPassword(): PropertyDecorator {
  return applyDecorators(
    ApiProperty({ minLength: 8, maxLength: 128, format: 'password' }),
    IsString(),
    MinLength(8, { message: 'password must be at least 8 characters' }),
    MaxLength(128, { message: 'password must be at most 128 characters' }),
  );
}

/** A trimmed, lower-cased email address. */
export function IsAccountEmail(): PropertyDecorator {
  return applyDecorators(
    ApiProperty({ format: 'email', example: 'ada@example.com' }),
    Transform(({ value }) =>
      typeof value === 'string' ? value.trim().toLowerCase() : value,
    ),
    IsEmail({}, { message: 'email must be a valid email address' }),
  );
}
