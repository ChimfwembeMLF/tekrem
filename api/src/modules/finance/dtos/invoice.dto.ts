import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

import { MoneyField } from '../../../common/dtos';
import { InvoiceStatus } from '../../../constants';

export class CreateInvoiceDto {
  @ApiPropertyOptional({ description: 'Auto-assigned when omitted.' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  invoiceNumber?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  clientId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  projectId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  quoteId?: string;

  @ApiPropertyOptional({ enum: InvoiceStatus })
  @IsOptional()
  @IsEnum(InvoiceStatus)
  status?: InvoiceStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  issueDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  dueDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  currency?: string;

  @MoneyField({ optional: true })
  subtotal?: string;

  @MoneyField({ optional: true, example: '16.00' })
  taxRate?: string;

  @MoneyField({ optional: true })
  taxAmount?: string;

  @MoneyField({ optional: true })
  discount?: string;

  @MoneyField({ optional: true })
  total?: string;

  @MoneyField({ optional: true })
  amountPaid?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateInvoiceDto extends PartialType(CreateInvoiceDto) {}
