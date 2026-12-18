import { ClientStatus, LeadStage } from '../../constants';
import { ClientEntity } from '../../modules/crm/entities/client.entity';
import { LeadEntity } from '../../modules/crm/entities/lead.entity';

import {
  type SeedContext,
  dateOnly,
  isEmpty,
  money,
  resolveUsers,
} from './helpers';

/** Seed CRM clients and the sales pipeline (leads). */
export async function seedCrm(ctx: SeedContext): Promise<void> {
  const { adminId, salesId } = await resolveUsers(ctx.ds);
  const clients = ctx.ds.getRepository(ClientEntity);

  if (await isEmpty(ctx.ds, ClientEntity)) {
    await clients.save(
      clients.create([
        {
          name: 'Zanaco Bank',
          company: 'Zambia National Commercial Bank',
          email: 'brand@zanaco.co.zm',
          phone: '+260 211 221111',
          city: 'Lusaka',
          industry: 'Banking',
          status: ClientStatus.ACTIVE,
          accountManagerId: salesId,
          createdBy: adminId,
        },
        {
          name: 'MTN Zambia',
          company: 'MTN Zambia Plc',
          email: 'marketing@mtn.zm',
          phone: '+260 966 000000',
          city: 'Lusaka',
          industry: 'Telecoms',
          status: ClientStatus.ACTIVE,
          accountManagerId: salesId,
          createdBy: adminId,
        },
        {
          name: 'Trade Kings',
          company: 'Trade Kings Group',
          email: 'hello@tradekings.co.zm',
          city: 'Lusaka',
          industry: 'FMCG',
          status: ClientStatus.ACTIVE,
          createdBy: adminId,
        },
        {
          name: 'Hungry Lion',
          company: 'Hungry Lion Zambia',
          email: 'ops@hungrylion.zm',
          city: 'Kitwe',
          industry: 'Food & Beverage',
          status: ClientStatus.PROSPECT,
          createdBy: adminId,
        },
        {
          name: 'Madison Insurance',
          company: 'Madison General Insurance',
          email: 'info@madison.co.zm',
          city: 'Lusaka',
          industry: 'Insurance',
          status: ClientStatus.PROSPECT,
          createdBy: adminId,
        },
        {
          name: 'Pick n Pay',
          company: 'Pick n Pay Zambia',
          email: 'retail@pnp.zm',
          city: 'Ndola',
          industry: 'Retail',
          status: ClientStatus.INACTIVE,
          createdBy: adminId,
        },
      ]),
    );
    ctx.log('Seeded 6 clients');
  } else {
    ctx.log('Clients already present — skipped');
  }

  const leads = ctx.ds.getRepository(LeadEntity);
  if (await isEmpty(ctx.ds, LeadEntity)) {
    await leads.save(
      leads.create([
        {
          title: 'Corporate website redesign',
          contactName: 'Chanda M.',
          company: 'ZESCO',
          source: 'Referral',
          stage: LeadStage.QUALIFIED,
          estimatedValue: money(85000),
          probability: 40,
          expectedCloseDate: dateOnly(30),
          ownerId: salesId,
          createdBy: adminId,
        },
        {
          title: 'Delivery mobile app',
          contactName: 'Mwila K.',
          company: 'Hungry Lion',
          source: 'Website',
          stage: LeadStage.CONTACTED,
          estimatedValue: money(120000),
          probability: 25,
          expectedCloseDate: dateOnly(45),
          ownerId: salesId,
          createdBy: adminId,
        },
        {
          title: 'Annual report print run',
          contactName: 'Bupe S.',
          company: 'Madison Insurance',
          source: 'Cold call',
          stage: LeadStage.PROPOSAL,
          estimatedValue: money(30000),
          probability: 60,
          expectedCloseDate: dateOnly(14),
          ownerId: salesId,
          createdBy: adminId,
        },
        {
          title: 'Brand refresh & signage',
          contactName: 'Taonga P.',
          company: 'Trade Kings',
          source: 'Event',
          stage: LeadStage.NEW,
          estimatedValue: money(55000),
          probability: 20,
          ownerId: salesId,
          createdBy: adminId,
        },
      ]),
    );
    ctx.log('Seeded 4 leads');
  } else {
    ctx.log('Leads already present — skipped');
  }
}
