import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, IsUUID } from 'class-validator';

import { MoneyField } from '../../../common/dtos';

export class CreateInvoiceItemDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  invoiceId: string;

  @ApiProperty()
  @IsString()
  description: string;

  @MoneyField({ optional: true, example: '1' })
  quantity?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  unit?: string;

  @MoneyField({ optional: true })
  unitPrice?: string;

  @MoneyField({ optional: true })
  lineTotal?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  position?: number;
}

export class UpdateInvoiceItemDto extends PartialType(CreateInvoiceItemDto) {}
