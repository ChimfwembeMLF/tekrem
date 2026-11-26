import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';

export class CreatePrintRunDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  productionJobId: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  machineId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  operatorId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  sheetsPlanned?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  sheetsPrinted?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  wasteSheets?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  startedAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  endedAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdatePrintRunDto extends PartialType(CreatePrintRunDto) {}
