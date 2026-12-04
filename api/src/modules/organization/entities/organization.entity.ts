import { Column, Entity } from 'typeorm';

import { AbstractEntity } from '../../../common/abstract.entity';

/**
 * Tenant-wide company settings. Single-tenant today (one seeded row, resolved as "the current
 * organization"); the uuid primary key means going multi-tenant later is additive — other tables
 * gain an `organization_id` FK and queries scope to the signed-in user's org.
 */
@Entity({ name: 'organizations' })
export class OrganizationEntity extends AbstractEntity {
  @Column({ type: 'text' })
  name: string;

  @Column({ type: 'text', nullable: true })
  tradingName: string | null;

  @Column({ type: 'text', nullable: true })
  logoUrl: string | null;

  @Column({ type: 'text', nullable: true })
  email: string | null;

  @Column({ type: 'text', nullable: true })
  phone: string | null;

  @Column({ type: 'text', nullable: true })
  website: string | null;

  @Column({ type: 'text', nullable: true })
  addressLine: string | null;

  @Column({ type: 'text', nullable: true })
  city: string | null;

  @Column({ type: 'text', nullable: true, default: 'Zambia' })
  country: string | null;

  /** Zambia taxpayer identification number. */
  @Column({ type: 'text', nullable: true })
  tpin: string | null;

  @Column({ type: 'text', nullable: true })
  vatNumber: string | null;

  @Column({ type: 'text', default: 'ZMW' })
  currency: string;

  @Column({ type: 'numeric', default: 16 })
  vatRate: string;

  @Column({ type: 'boolean', default: false })
  pricesIncludeVat: boolean;

  @Column({ type: 'integer', default: 14 })
  paymentTermsDays: number;

  @Column({ type: 'integer', default: 30 })
  quoteValidityDays: number;

  @Column({ type: 'text', nullable: true })
  invoiceFooter: string | null;

  @Column({ type: 'integer', default: 1 })
  fiscalYearStartMonth: number;

  @Column({ type: 'uuid', nullable: true })
  updatedBy: string | null;
}
