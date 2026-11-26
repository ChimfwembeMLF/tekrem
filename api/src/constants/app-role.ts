/** The 15 roles of the ERP, identical to the former Supabase `app_role` enum. */
export enum AppRole {
  SUPER_ADMIN = 'super_admin',
  MANAGING_DIRECTOR = 'managing_director',
  CREATIVE_DIRECTOR = 'creative_director',
  PRODUCTION_MANAGER = 'production_manager',
  GRAPHIC_DESIGNER = 'graphic_designer',
  BRAND_SPECIALIST = 'brand_specialist',
  SALES_EXECUTIVE = 'sales_executive',
  MARKETING_OFFICER = 'marketing_officer',
  RECEPTIONIST = 'receptionist',
  FINANCE_OFFICER = 'finance_officer',
  INVENTORY_OFFICER = 'inventory_officer',
  MACHINE_OPERATOR = 'machine_operator',
  PRINT_OPERATOR = 'print_operator',
  DRIVER = 'driver',
  CUSTOMER = 'customer',
}

/** Roles that make a user an administrator (former `is_admin()`). */
export const ADMIN_ROLES: readonly AppRole[] = [
  AppRole.SUPER_ADMIN,
  AppRole.MANAGING_DIRECTOR,
];

/** Former `is_staff()`: holds any role other than `customer`. */
export function hasStaffRole(roles: readonly AppRole[]): boolean {
  return roles.some((role) => role !== AppRole.CUSTOMER);
}

/** Former `is_admin()`. */
export function hasAdminRole(roles: readonly AppRole[]): boolean {
  return roles.some((role) => ADMIN_ROLES.includes(role));
}
