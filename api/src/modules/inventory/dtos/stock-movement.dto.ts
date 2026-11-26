import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, IsUUID } from 'class-validator';

import { MoneyField } from '../../../common/dtos';
import { MovementType } from '../../../constants';

export class CreateStockMovementDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  inventoryItemId: string;

  @ApiProperty({ enum: MovementType })
  @IsEnum(MovementType)
  movementType: MovementType;

  @MoneyField({ example: '1' })
  quantity: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  reference?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  productionJobId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateStockMovementDto extends PartialType(
  CreateStockMovementDto,
) {}
