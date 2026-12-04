import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import { OrganizationEntity } from './entities/organization.entity';

/**
 * Reads and updates the current organization. Single-tenant: resolves the one seeded row (the
 * oldest, so it is stable). When multi-tenant lands, this resolves the org from the access context.
 */
@Injectable()
export class OrganizationService {
  constructor(private readonly dataSource: DataSource) {}

  getCurrent(): Promise<OrganizationEntity> {
    return this.dataSource
      .getRepository(OrganizationEntity)
      .findOneOrFail({ where: {}, order: { createdAt: 'ASC' } });
  }

  async update(
    changes: Partial<OrganizationEntity>,
    updatedBy: string,
  ): Promise<OrganizationEntity> {
    const repo = this.dataSource.getRepository(OrganizationEntity);
    const current = await repo.findOneOrFail({
      where: {},
      order: { createdAt: 'ASC' },
    });
    await repo.update({ id: current.id }, { ...changes, updatedBy });
    return repo.findOneByOrFail({ id: current.id });
  }
}
