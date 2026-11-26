import type { DataSource } from 'typeorm';

import { AppRole } from '../../constants';
import { AccessContextFactory } from './access-context.factory';

function dataSourceReturning(
  roles: AppRole[],
  portalClientIds: string[],
): { dataSource: DataSource; query: jest.Mock } {
  const query = jest.fn(async (sql: string) =>
    sql.includes('user_roles')
      ? roles.map((role) => ({ role }))
      : portalClientIds.map((id) => ({ id })),
  );
  return { dataSource: { query } as unknown as DataSource, query };
}

describe('AccessContextFactory', () => {
  const userId = '00000000-0000-0000-0000-000000000001';
  const sessionId = '00000000-0000-0000-0000-0000000000aa';

  it('builds an admin context for a super admin', async () => {
    const { dataSource } = dataSourceReturning([AppRole.SUPER_ADMIN], []);
    const ctx = await new AccessContextFactory(dataSource).build(
      userId,
      sessionId,
    );
    expect(ctx).toEqual({
      userId,
      sessionId,
      roles: [AppRole.SUPER_ADMIN],
      isStaff: true,
      isAdmin: true,
      portalClientIds: [],
    });
  });

  it('builds a staff, non-admin context', async () => {
    const { dataSource } = dataSourceReturning([AppRole.FINANCE_OFFICER], []);
    const ctx = await new AccessContextFactory(dataSource).build(
      userId,
      sessionId,
    );
    expect(ctx.isStaff).toBe(true);
    expect(ctx.isAdmin).toBe(false);
  });

  it('builds a portal customer context with linked clients', async () => {
    const { dataSource } = dataSourceReturning(
      [AppRole.CUSTOMER],
      ['c1', 'c2'],
    );
    const ctx = await new AccessContextFactory(dataSource).build(
      userId,
      sessionId,
    );
    expect(ctx.isStaff).toBe(false);
    expect(ctx.isAdmin).toBe(false);
    expect(ctx.portalClientIds).toEqual(['c1', 'c2']);
  });

  it('gives a user with no roles no access level', async () => {
    const { dataSource } = dataSourceReturning([], []);
    const ctx = await new AccessContextFactory(dataSource).build(
      userId,
      sessionId,
    );
    expect(ctx.roles).toEqual([]);
    expect(ctx.isStaff).toBe(false);
    expect(ctx.isAdmin).toBe(false);
  });

  it('queries roles and portal clients for the given user only', async () => {
    const { dataSource, query } = dataSourceReturning([], []);
    await new AccessContextFactory(dataSource).build(userId, sessionId);
    expect(query).toHaveBeenCalledTimes(2);
    for (const call of query.mock.calls) {
      expect(call[1]).toEqual([userId]);
    }
  });
});
