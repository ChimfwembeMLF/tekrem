import { applyDecorators } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNumberString, IsOptional } from 'class-validator';

/**
 * A money / decimal column. The API contract stores and returns money as decimal **strings**
 * (api-conventions.md), but callers (and the schema-driven test factories) may send a number.
 * We coerce numbers to strings before validating so both are accepted, and the stored and
 * returned value is always the TypeORM `numeric` string.
 */
export function MoneyField(
  options: { optional?: boolean; example?: string } = {},
): PropertyDecorator {
  const example = options.example ?? '1250.00';
  const decorators: PropertyDecorator[] = [
    options.optional
      ? ApiPropertyOptional({ type: String, example })
      : ApiProperty({ type: String, example }),
    Transform(({ value }: { value: unknown }) =>
      typeof value === 'number' ? String(value) : value,
    ),
    IsNumberString(),
  ];
  if (options.optional) {
    decorators.push(IsOptional());
  }
  return applyDecorators(...decorators);
}
