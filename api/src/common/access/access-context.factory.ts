import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import { AppRole, hasAdminRole, hasStaffRole } from '../../constants';
import type { AccessContext } from './access-context';

@Injectable()
export class AccessContextFactory {
  constructor(private readonly dataSource: DataSource) {}

  async build(userId: string, sessionId: string): Promise<AccessContext> {
    // Raw queries keep this core free of a dependency on the crm module's entities.
    const [roleRows, clientRows] = await Promise.all([
      this.dataSource.query<{ role: AppRole }[]>(
        'SELECT role FROM user_roles WHERE user_id = $1 ORDER BY role',
        [userId],
      ),
      this.dataSource.query<{ id: string }[]>(
        'SELECT id FROM clients WHERE portal_user_id = $1 ORDER BY id',
        [userId],
      ),
    ]);
    const roles = roleRows.map((row) => row.role);
    return {
      userId,
      sessionId,
      roles,
      isStaff: hasStaffRole(roles),
      isAdmin: hasAdminRole(roles),
      portalClientIds: clientRows.map((row) => row.id),
    };
  }
}
