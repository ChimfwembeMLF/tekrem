import 'reflect-metadata';

import dataSource from './data-source';
import { generateHash } from '../common/utils';
import { AppRole, UserStatus } from '../constants';
import { UserEntity } from '../modules/user/entities/user.entity';
import { UserRoleEntity } from '../modules/user/entities/user-role.entity';
import { ClientEntity } from '../modules/crm/entities/client.entity';
import { LeadEntity } from '../modules/crm/entities/lead.entity';
import { ProjectEntity } from '../modules/projects/entities/project.entity';
import { TaskEntity } from '../modules/projects/entities/task.entity';

/**
 * Development seed: a few sign-in accounts with a known password plus sample business data.
 * Idempotent — users are upserted by email, and business rows are only added when their table
 * is empty. Run with `npm run seed`. DEV/DEMO ONLY: remove these accounts before production.
 */
const PASSWORD = 'Tekrem#2026';

const seedUsers: {
  email: string;
  fullName: string;
  jobTitle: string;
  roles: AppRole[];
}[] = [
  {
    email: 'admin@tekrem.test',
    fullName: 'Ada Admin',
    jobTitle: 'Managing Director',
    roles: [AppRole.SUPER_ADMIN, AppRole.MANAGING_DIRECTOR],
  },
  {
    email: 'sales@tekrem.test',
    fullName: 'Sam Sales',
    jobTitle: 'Sales Executive',
    roles: [AppRole.SALES_EXECUTIVE],
  },
  {
    email: 'finance@tekrem.test',
    fullName: 'Fiona Finance',
    jobTitle: 'Finance Officer',
    roles: [AppRole.FINANCE_OFFICER],
  },
];

async function main(): Promise<void> {
  await dataSource.initialize();
  const users = dataSource.getRepository(UserEntity);
  const userRoles = dataSource.getRepository(UserRoleEntity);
  const hash = generateHash(PASSWORD);

  console.log('Seeding users…');
  for (const u of seedUsers) {
    let user = await users.findOne({ where: { email: u.email } });
    if (!user) {
      user = users.create({ email: u.email, fullName: u.fullName, jobTitle: u.jobTitle });
    }
    user.passwordHash = hash;
    user.status = UserStatus.ACTIVE;
    user.emailVerifiedAt ??= new Date();
    const saved = await users.save(user);
    for (const role of u.roles) {
      const exists = await userRoles.findOne({ where: { userId: saved.id, role } });
      if (!exists) await userRoles.save(userRoles.create({ userId: saved.id, role }));
    }
    console.log(`  • ${u.email} — ${u.roles.join(', ')}`);
  }

  const adminId = (await users.findOne({ where: { email: 'admin@tekrem.test' } }))!.id;
  const salesId = (await users.findOne({ where: { email: 'sales@tekrem.test' } }))!.id;

  const clients = dataSource.getRepository(ClientEntity);
  if ((await clients.count()) === 0) {
    const rows = [
      { name: 'Zanaco Bank', company: 'Zambia National Commercial Bank', email: 'brand@zanaco.co.zm', phone: '+260 211 221111', city: 'Lusaka', industry: 'Banking', status: 'active', accountManagerId: salesId, createdBy: adminId },
      { name: 'MTN Zambia', company: 'MTN Zambia Plc', email: 'marketing@mtn.zm', phone: '+260 966 000000', city: 'Lusaka', industry: 'Telecoms', status: 'active', accountManagerId: salesId, createdBy: adminId },
      { name: 'Trade Kings', company: 'Trade Kings Group', email: 'hello@tradekings.co.zm', city: 'Lusaka', industry: 'FMCG', status: 'active', createdBy: adminId },
      { name: 'Hungry Lion', company: 'Hungry Lion Zambia', email: 'ops@hungrylion.zm', city: 'Kitwe', industry: 'Food & Beverage', status: 'prospect', createdBy: adminId },
      { name: 'Madison Insurance', company: 'Madison General Insurance', email: 'info@madison.co.zm', city: 'Lusaka', industry: 'Insurance', status: 'prospect', createdBy: adminId },
      { name: 'Pick n Pay', company: 'Pick n Pay Zambia', email: 'retail@pnp.zm', city: 'Ndola', industry: 'Retail', status: 'inactive', createdBy: adminId },
    ];
    await clients.save(rows as any);
    console.log(`Seeded ${rows.length} clients`);
  } else {
    console.log('Clients already present — skipped');
  }

  const leads = dataSource.getRepository(LeadEntity);
  if ((await leads.count()) === 0) {
    const rows = [
      { title: 'Corporate website redesign', contactName: 'Chanda M.', company: 'ZESCO', source: 'Referral', estimatedValue: '85000', probability: 40, ownerId: salesId, createdBy: adminId },
      { title: 'Delivery mobile app', contactName: 'Mwila K.', company: 'Hungry Lion', source: 'Website', estimatedValue: '120000', probability: 25, ownerId: salesId, createdBy: adminId },
      { title: 'Annual report print run', contactName: 'Bupe S.', company: 'Madison Insurance', source: 'Cold call', estimatedValue: '30000', probability: 60, ownerId: salesId, createdBy: adminId },
      { title: 'Brand refresh & signage', contactName: 'Taonga P.', company: 'Trade Kings', source: 'Event', estimatedValue: '55000', probability: 20, ownerId: salesId, createdBy: adminId },
    ];
    await leads.save(rows as any);
    console.log(`Seeded ${rows.length} leads`);
  } else {
    console.log('Leads already present — skipped');
  }

  const projects = dataSource.getRepository(ProjectEntity);
  let projectIds: string[] = [];
  if ((await projects.count()) === 0) {
    const clientRows = await clients.find({ take: 3 });
    const rows = [
      { code: 'PRJ-001', name: 'Zanaco digital banking portal', clientId: clientRows[0]?.id ?? null, description: 'Customer-facing web portal.', progress: 65, managerId: adminId, createdBy: adminId, dueDate: '2026-12-20' },
      { code: 'PRJ-002', name: 'MTN campaign microsite', clientId: clientRows[1]?.id ?? null, description: 'Landing pages for the Q4 campaign.', progress: 30, managerId: adminId, createdBy: adminId, dueDate: '2026-12-10' },
      { code: 'PRJ-003', name: 'Trade Kings packaging artwork', clientId: clientRows[2]?.id ?? null, description: 'Print-ready packaging design.', progress: 10, managerId: adminId, createdBy: adminId, dueDate: '2027-01-15' },
    ];
    const saved = (await projects.save(rows as any)) as ProjectEntity[];
    projectIds = saved.map((p) => p.id);
    console.log(`Seeded ${saved.length} projects`);
  } else {
    console.log('Projects already present — skipped');
  }

  const tasks = dataSource.getRepository(TaskEntity);
  if ((await tasks.count()) === 0 && projectIds.length > 0) {
    const rows = [
      { projectId: projectIds[0], title: 'Design login & dashboard', status: 'in_progress', assigneeId: salesId, estimatedHours: '16', storyPoints: 5, position: 1, createdBy: adminId, dueDate: '2026-12-05' },
      { projectId: projectIds[0], title: 'Integrate payments API', status: 'todo', assigneeId: adminId, estimatedHours: '24', storyPoints: 8, position: 2, createdBy: adminId },
      { projectId: projectIds[1], title: 'Build campaign landing page', status: 'in_progress', assigneeId: salesId, estimatedHours: '12', storyPoints: 3, position: 1, createdBy: adminId, dueDate: '2026-12-02' },
      { projectId: projectIds[2], title: 'Prepare print proofs', status: 'todo', assigneeId: adminId, estimatedHours: '8', storyPoints: 2, position: 1, createdBy: adminId },
    ];
    await tasks.save(rows as any);
    console.log(`Seeded ${rows.length} tasks`);
  } else {
    console.log('Tasks already present or no projects — skipped');
  }

  console.log('\n✅ Seed complete. Sign-in password for all seed accounts: ' + PASSWORD);
  await dataSource.destroy();
}

main().catch(async (error) => {
  console.error(error);
  try {
    await dataSource.destroy();
  } catch {
    /* ignore */
  }
  process.exit(1);
});
