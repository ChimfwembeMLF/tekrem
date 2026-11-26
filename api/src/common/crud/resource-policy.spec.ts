import { AppRole } from '../../constants';
import type { AccessContext } from '../access';
import {
  canCreate,
  readScope,
  rowAllows,
  type ResourcePolicy,
} from './resource-policy';

const base: AccessContext = {
  userId: 'me',
  sessionId: 's',
  roles: [],
  isStaff: false,
  isAdmin: false,
  portalClientIds: [],
};
const admin: AccessContext = {
  ...base,
  roles: [AppRole.SUPER_ADMIN],
  isStaff: true,
  isAdmin: true,
};
const staff: AccessContext = {
  ...base,
  roles: [AppRole.DRIVER],
  isStaff: true,
};
const customer: AccessContext = {
  ...base,
  roles: [AppRole.CUSTOMER],
  portalClientIds: ['clientA'],
};
const nobody = base;

/** Shape of `invoices`: S | P read, S write, A delete (contracts/resources.md). */
const invoices: ResourcePolicy = {
  read: ['staff', 'portal'],
  create: ['staff'],
  update: ['staff'],
  remove: ['admin'],
  archive: ['staff'],
  portalColumn: 'clientId',
};

/** Shape of `timesheets`: O | A read. */
const ownerOrAdmin: ResourcePolicy = {
  read: ['owner', 'admin'],
  create: 'workflow',
  update: 'workflow',
  remove: 'workflow',
  archive: 'none',
  ownerColumn: 'userId',
};

describe('readScope (list filtering)', () => {
  it('does not filter for staff on a staff-readable resource', () => {
    expect(readScope(invoices, staff)).toEqual({ kind: 'all' });
  });

  it('admins count as staff', () => {
    expect(readScope(invoices, admin)).toEqual({ kind: 'all' });
  });

  it('filters portal customers to their linked clients', () => {
    expect(readScope(invoices, customer)).toEqual({
      kind: 'filtered',
      conditions: [{ column: 'clientId', anyOf: ['clientA'] }],
    });
  });

  it('gives a portal-capable resource an empty filter to users with no links', () => {
    expect(readScope(invoices, nobody)).toEqual({
      kind: 'filtered',
      conditions: [{ column: 'clientId', anyOf: [] }],
    });
  });

  it('denies outright when no rule can ever match', () => {
    const staffOnly: ResourcePolicy = { ...invoices, read: ['staff'] };
    expect(readScope(staffOnly, customer)).toEqual({ kind: 'denied' });
  });

  it('filters non-admins to their own rows on owner resources', () => {
    expect(readScope(ownerOrAdmin, staff)).toEqual({
      kind: 'filtered',
      conditions: [{ column: 'userId', equals: 'me' }],
    });
    expect(readScope(ownerOrAdmin, admin)).toEqual({ kind: 'all' });
  });
});

describe('rowAllows (update / delete / archive on one row)', () => {
  const row = { id: 'r1', clientId: 'clientA', userId: 'me' };

  it('lets staff update and only admins delete invoices', () => {
    expect(rowAllows(invoices.update, invoices, staff, row)).toBe(true);
    expect(rowAllows(invoices.remove, invoices, staff, row)).toBe(false);
    expect(rowAllows(invoices.remove, invoices, admin, row)).toBe(true);
  });

  it('never allows workflow or none rules through the generic endpoints', () => {
    expect(rowAllows(ownerOrAdmin.update, ownerOrAdmin, admin, row)).toBe(
      false,
    );
    expect(rowAllows('none', ownerOrAdmin, admin, row)).toBe(false);
  });

  it('applies owner rules per row', () => {
    const comments: ResourcePolicy = {
      ...ownerOrAdmin,
      remove: ['owner', 'admin'],
      ownerColumn: 'createdBy',
    };
    expect(
      rowAllows(comments.remove, comments, staff, { createdBy: 'me' }),
    ).toBe(true);
    expect(
      rowAllows(comments.remove, comments, staff, { createdBy: 'other' }),
    ).toBe(false);
  });

  it('applies portal rules per row', () => {
    const tickets: ResourcePolicy = {
      ...invoices,
      update: ['staff', 'portal'],
    };
    expect(
      rowAllows(tickets.update, tickets, customer, { clientId: 'clientA' }),
    ).toBe(true);
    expect(
      rowAllows(tickets.update, tickets, customer, { clientId: 'clientB' }),
    ).toBe(false);
  });
});

describe('canCreate', () => {
  const tickets: ResourcePolicy = {
    ...invoices,
    create: ['staff', 'portal'],
    ownerColumn: 'createdBy',
  };

  it('allows staff', () => {
    expect(canCreate(tickets, staff, { clientId: 'anything' })).toBe(true);
  });

  it('allows a portal customer only for a linked client', () => {
    expect(canCreate(tickets, customer, { clientId: 'clientA' })).toBe(true);
    expect(canCreate(tickets, customer, { clientId: 'clientB' })).toBe(false);
    expect(canCreate(tickets, customer, {})).toBe(false);
  });

  it('denies workflow and none', () => {
    expect(canCreate({ ...tickets, create: 'workflow' }, admin, {})).toBe(
      false,
    );
    expect(canCreate({ ...tickets, create: 'none' }, admin, {})).toBe(false);
  });

  it('denies customers on staff-only resources', () => {
    expect(canCreate(invoices, customer, { clientId: 'clientA' })).toBe(false);
  });
});
