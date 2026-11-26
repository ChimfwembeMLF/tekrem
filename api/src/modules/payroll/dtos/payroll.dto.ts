import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsArray,
  IsDateString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';

import { MoneyField } from '../../../common/dtos';

export class CreateRunDto {
  @ApiProperty({ description: 'Any date in the payroll month.' })
  @IsDateString()
  period: string;
}

export class AdjustItemDto {
  @ApiProperty()
  @IsNumber()
  allowance: number;

  @ApiProperty()
  @IsNumber()
  deductions: number;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  note: string;
}

export class PayRunDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  paymentReference: string;
}

export class UpdateSettingsDto {
  @MoneyField({ optional: true })
  overtimeAfterHours?: string;

  @MoneyField({ optional: true })
  overtimeRate?: string;

  @MoneyField({ optional: true })
  restDayRate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  bankAccountName?: string;

  @MoneyField({ optional: true })
  openingBankBalance?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  openingBalanceDate?: string;

  @MoneyField({ optional: true })
  napsaRate?: string;

  @MoneyField({ optional: true })
  napsaCeiling?: string;

  @MoneyField({ optional: true })
  nhimaRate?: string;

  @MoneyField({ optional: true })
  standardWeekHours?: string;

  @ApiPropertyOptional({ type: 'array', items: { type: 'object' } })
  @IsOptional()
  @IsArray()
  payeBands?: { upto: number | null; rate: number }[];
}

export class CreateSalaryBandDto {
  @ApiProperty()
  @IsString()
  grade: string;

  @ApiProperty()
  @IsString()
  name: string;

  @MoneyField()
  minSalary: string;

  @MoneyField()
  maxSalary: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateSalaryBandDto extends PartialType(CreateSalaryBandDto) {}
