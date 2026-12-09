import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

/**
 * One admin-configurable integration setting (key/value). Secret values are stored encrypted
 * (see {@link encryptSecret}); non-secret values are plaintext. A missing row means "fall back to
 * the environment variable" for that key.
 */
@Entity({ name: 'integration_settings' })
export class IntegrationSettingEntity {
  @PrimaryColumn({ type: 'text' })
  key: string;

  @Column({ type: 'text', nullable: true })
  value: string | null;

  @Column({ type: 'uuid', nullable: true })
  updatedBy: string | null;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
