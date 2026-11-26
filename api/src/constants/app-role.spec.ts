import { AppRole, hasAdminRole, hasStaffRole } from './app-role';

describe('role helpers (former is_staff / is_admin)', () => {
  it('treats every role except customer as staff', () => {
    for (const role of Object.values(AppRole)) {
      expect(hasStaffRole([role])).toBe(role !== AppRole.CUSTOMER);
    }
  });

  it('is not staff with no roles or only customer', () => {
    expect(hasStaffRole([])).toBe(false);
    expect(hasStaffRole([AppRole.CUSTOMER])).toBe(false);
  });

  it('is staff when customer is combined with a staff role', () => {
    expect(hasStaffRole([AppRole.CUSTOMER, AppRole.DRIVER])).toBe(true);
  });

  it('is admin only for super_admin or managing_director', () => {
    const admins = Object.values(AppRole).filter((role) =>
      hasAdminRole([role]),
    );
    expect(admins.sort()).toEqual(
      [AppRole.MANAGING_DIRECTOR, AppRole.SUPER_ADMIN].sort(),
    );
    expect(hasAdminRole([])).toBe(false);
  });
});
