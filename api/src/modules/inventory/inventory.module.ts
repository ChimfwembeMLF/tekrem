import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { createCrudController } from '../../common/crud';
import {
  CreateInventoryItemDto,
  UpdateInventoryItemDto,
} from './dtos/inventory-item.dto';
import {
  CreateStockMovementDto,
  UpdateStockMovementDto,
} from './dtos/stock-movement.dto';
import { InventoryItemEntity } from './entities/inventory-item.entity';
import { StockMovementEntity } from './entities/stock-movement.entity';
import {
  INVENTORY_ITEM_POLICY,
  InventoryItemsService,
} from './inventory-items.service';
import {
  STOCK_MOVEMENT_POLICY,
  StockMovementsService,
} from './stock-movements.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([InventoryItemEntity, StockMovementEntity]),
  ],
  controllers: [
    createCrudController({
      path: 'inventory-items',
      policy: INVENTORY_ITEM_POLICY,
      service: InventoryItemsService,
      createDto: CreateInventoryItemDto,
      updateDto: UpdateInventoryItemDto,
    }),
    createCrudController({
      path: 'stock-movements',
      policy: STOCK_MOVEMENT_POLICY,
      service: StockMovementsService,
      createDto: CreateStockMovementDto,
      updateDto: UpdateStockMovementDto,
    }),
  ],
  providers: [InventoryItemsService, StockMovementsService],
  exports: [InventoryItemsService, StockMovementsService],
})
export class InventoryModule {}
