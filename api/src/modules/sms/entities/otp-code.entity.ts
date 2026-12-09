import { Column, Entity, Index } from 'typeorm';

import { AbstractEntity } from '../../../common/abstract.entity';

/** Purposes an OTP can be issued for. Keep in sync with {@link OtpService}. */
export type OtpPurpose = 'phone_verification' | 'login_2fa';

/**
 * A single-use SMS one-time passcode. Only the bcrypt hash of the code is stored; the plaintext
 * exists only long enough to be sent via the gateway. Rows are consumed on success (`usedAt`) and
 * expire by `expiresAt`; a periodic cleanup can delete old rows.
 */
@Entity({ name: 'sms_otp_codes' })
@Index('idx_sms_otp_phone_purpose', ['phone', 'purpose'])
export class OtpCodeEntity extends AbstractEntity {
  /** Recipient in country-code format (e.g. 260971234567). */
  @Column({ type: 'text' })
  phone: string;

  @Column({ type: 'text' })
  purpose: OtpPurpose;

  /** bcrypt hash of the code. Never serialised. */
  @Column({ type: 'text', select: false })
  codeHash: string;

  @Column({ type: 'timestamptz' })
  expiresAt: Date;

  @Column({ type: 'timestamptz', nullable: true })
  usedAt: Date | null;

  /** Failed verification attempts; the code is locked once this exceeds the max. */
  @Column({ type: 'int', default: 0 })
  attempts: number;
}
