import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { createCrudController } from '../../common/crud';
import {
  CreateClientAssetDto,
  UpdateClientAssetDto,
} from './dtos/client-asset.dto';
import { ClientAssetEntity } from './entities/client-asset.entity';
import {
  CLIENT_ASSET_POLICY,
  ClientAssetsService,
} from './client-assets.service';

@Module({
  imports: [TypeOrmModule.forFeature([ClientAssetEntity])],
  controllers: [
    createCrudController({
      path: 'client-assets',
      policy: CLIENT_ASSET_POLICY,
      service: ClientAssetsService,
      createDto: CreateClientAssetDto,
      updateDto: UpdateClientAssetDto,
    }),
  ],
  providers: [ClientAssetsService],
  exports: [ClientAssetsService],
})
export class AssetsModule {}
