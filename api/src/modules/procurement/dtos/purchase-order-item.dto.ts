import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID } from 'class-validator';

import { MoneyField } from '../../../common/dtos';

export class CreatePurchaseOrderItemDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  purchaseOrderId: string;

  @ApiProperty()
  @IsString()
  description: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  inventoryItemId?: string;

  @MoneyField({ optional: true, example: '1' })
  quantity?: string;

  @MoneyField({ optional: true })
  unitCost?: string;

  @MoneyField({ optional: true })
  lineTotal?: string;
}

export class UpdatePurchaseOrderItemDto extends PartialType(
  CreatePurchaseOrderItemDto,
) {}
