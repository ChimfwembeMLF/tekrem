import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { createCrudController } from '../../common/crud';
import { InventoryModule } from '../inventory/inventory.module';
import { CreateSupplierDto, UpdateSupplierDto } from './dtos/supplier.dto';
import {
  CreatePurchaseOrderDto,
  UpdatePurchaseOrderDto,
} from './dtos/purchase-order.dto';
import {
  CreatePurchaseOrderItemDto,
  UpdatePurchaseOrderItemDto,
} from './dtos/purchase-order-item.dto';
import { SupplierEntity } from './entities/supplier.entity';
import { SupplierPurchaseOrderEntity } from './entities/supplier-purchase-order.entity';
import { PurchaseOrderItemEntity } from './entities/purchase-order-item.entity';
import { SUPPLIER_POLICY, SuppliersService } from './suppliers.service';
import {
  PURCHASE_ORDER_POLICY,
  PurchaseOrdersService,
} from './purchase-orders.service';
import {
  PURCHASE_ORDER_ITEM_POLICY,
  PurchaseOrderItemsService,
} from './purchase-order-items.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      SupplierEntity,
      SupplierPurchaseOrderEntity,
      PurchaseOrderItemEntity,
    ]),
    InventoryModule,
  ],
  controllers: [
    createCrudController({
      path: 'suppliers',
      policy: SUPPLIER_POLICY,
      service: SuppliersService,
      createDto: CreateSupplierDto,
      updateDto: UpdateSupplierDto,
    }),
    createCrudController({
      path: 'purchase-orders',
      policy: PURCHASE_ORDER_POLICY,
      service: PurchaseOrdersService,
      createDto: CreatePurchaseOrderDto,
      updateDto: UpdatePurchaseOrderDto,
    }),
    createCrudController({
      path: 'purchase-order-items',
      policy: PURCHASE_ORDER_ITEM_POLICY,
      service: PurchaseOrderItemsService,
      createDto: CreatePurchaseOrderItemDto,
      updateDto: UpdatePurchaseOrderItemDto,
    }),
  ],
  providers: [
    SuppliersService,
    PurchaseOrdersService,
    PurchaseOrderItemsService,
  ],
  exports: [SuppliersService, PurchaseOrdersService, PurchaseOrderItemsService],
})
export class ProcurementModule {}
