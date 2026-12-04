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
import { QuoteStatus } from '../../../constants';

export class CreateQuoteDto {
  @ApiPropertyOptional({ description: 'Auto-assigned when omitted.' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  quoteNumber?: string;

  @ApiProperty()
  @IsString()
  @MaxLength(255)
  title: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  clientId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  leadId?: string;

  @ApiPropertyOptional({ enum: QuoteStatus })
  @IsOptional()
  @IsEnum(QuoteStatus)
  status?: QuoteStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  issueDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  validUntil?: string;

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

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateQuoteDto extends PartialType(CreateQuoteDto) {}
