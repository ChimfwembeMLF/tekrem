import { generateHash } from '../../common/utils';
import { AppRole, UserStatus } from '../../constants';
import { UserEntity } from '../../modules/user/entities/user.entity';
import { UserRoleEntity } from '../../modules/user/entities/user-role.entity';
import { OrganizationEntity } from '../../modules/organization/entities/organization.entity';

import { SEED_EMAILS, SEED_PASSWORD, type SeedContext, money } from './helpers';

const ACCOUNTS: {
  email: string;
  fullName: string;
  jobTitle: string;
  roles: AppRole[];
}[] = [
  {
    email: SEED_EMAILS.admin,
    fullName: 'Ada Admin',
    jobTitle: 'Managing Director',
    roles: [AppRole.SUPER_ADMIN, AppRole.MANAGING_DIRECTOR],
  },
  {
    email: SEED_EMAILS.sales,
    fullName: 'Sam Sales',
    jobTitle: 'Sales Executive',
    roles: [AppRole.SALES_EXECUTIVE],
  },
  {
    email: SEED_EMAILS.finance,
    fullName: 'Fiona Finance',
    jobTitle: 'Finance Officer',
    roles: [AppRole.FINANCE_OFFICER],
  },
  {
    email: SEED_EMAILS.creative,
    fullName: 'Chipo Creative',
    jobTitle: 'Creative Director',
    roles: [AppRole.CREATIVE_DIRECTOR, AppRole.GRAPHIC_DESIGNER],
  },
  {
    email: SEED_EMAILS.production,
    fullName: 'Patrick Production',
    jobTitle: 'Production Manager',
    roles: [AppRole.PRODUCTION_MANAGER],
  },
  {
    email: SEED_EMAILS.inventory,
    fullName: 'Ireen Inventory',
    jobTitle: 'Inventory Officer',
    roles: [AppRole.INVENTORY_OFFICER],
  },
  {
    email: SEED_EMAILS.operator,
    fullName: 'Oscar Operator',
    jobTitle: 'Machine Operator',
    roles: [AppRole.MACHINE_OPERATOR, AppRole.PRINT_OPERATOR],
  },
];

/** Upsert the sign-in accounts by email (idempotent) and give each its roles. */
export async function seedUsers(ctx: SeedContext): Promise<void> {
  const users = ctx.ds.getRepository(UserEntity);
  const userRoles = ctx.ds.getRepository(UserRoleEntity);
  const hash = generateHash(SEED_PASSWORD);

  for (const account of ACCOUNTS) {
    let user = await users.findOne({ where: { email: account.email } });
    if (!user) {
      user = users.create({
        email: account.email,
        fullName: account.fullName,
        jobTitle: account.jobTitle,
      });
    }
    user.passwordHash = hash;
    user.status = UserStatus.ACTIVE;
    user.emailVerifiedAt ??= new Date();
    const saved = await users.save(user);

    for (const role of account.roles) {
      const exists = await userRoles.findOne({
        where: { userId: saved.id, role },
      });
      if (!exists) {
        await userRoles.save(userRoles.create({ userId: saved.id, role }));
      }
    }
  }
  ctx.log(
    `Users ready (${ACCOUNTS.length} accounts, password ${SEED_PASSWORD})`,
  );
}

/** Seed the single organization/company-profile row when none exists. */
export async function seedOrganization(ctx: SeedContext): Promise<void> {
  const repo = ctx.ds.getRepository(OrganizationEntity);
  if ((await repo.count()) > 0) {
    ctx.log('Organization already present — skipped');
    return;
  }
  await repo.save(
    repo.create({
      name: 'Tekrem Innovation Solutions Ltd',
      tradingName: 'Tekrem',
      email: 'hello@tekrem.co.zm',
      phone: '+260 211 000000',
      website: 'https://tekrem.co.zm',
      addressLine: 'Plot 1234, Great East Road',
      city: 'Lusaka',
      country: 'Zambia',
      tpin: '1001234567',
      vatNumber: 'VAT-1001234567',
      currency: 'ZMW',
      vatRate: money(16),
      pricesIncludeVat: false,
      paymentTermsDays: 30,
      quoteValidityDays: 30,
      invoiceFooter: 'Thank you for your business. Payment due within 30 days.',
      fiscalYearStartMonth: 1,
    }),
  );
  ctx.log('Seeded organization profile');
}
