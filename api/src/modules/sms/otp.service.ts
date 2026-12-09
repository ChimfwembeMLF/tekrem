import { randomInt } from 'node:crypto';

import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, LessThan, MoreThan, Repository } from 'typeorm';

import { generateHash, validateHash } from '../../common/utils';
import { OtpCodeEntity, type OtpPurpose } from './entities/otp-code.entity';
import { SmsService } from './sms.service';

/** How long a code stays valid, the resend cooldown, and the abuse caps. */
const TTL_SECONDS = 5 * 60;
const RESEND_COOLDOWN_SECONDS = 60;
const MAX_CODES_PER_HOUR = 5;
const MAX_VERIFY_ATTEMPTS = 5;

/**
 * Issues and verifies SMS one-time passcodes via the Trinolux OTP priority queue.
 *
 * A reusable primitive for phone verification and login 2FA: codes are 6 digits, stored only as a
 * bcrypt hash, single-use, and expire in {@link TTL_SECONDS}. Rate limiting (per-phone cooldown +
 * hourly cap) is enforced here because `request` can be reached pre-auth and each call spends SMS
 * credit. The plaintext code is never returned or logged.
 */
@Injectable()
export class OtpService {
  private readonly logger = new Logger(OtpService.name);

  constructor(
    @InjectRepository(OtpCodeEntity)
    private readonly repo: Repository<OtpCodeEntity>,
    private readonly sms: SmsService,
  ) {}

  /**
   * Generate a code, store its hash, and text it to the (normalised) phone. Returns how long the
   * code is valid; never the code itself. Throws 429 when the cooldown or hourly cap is hit.
   */
  async request(
    rawPhone: string,
    purpose: OtpPurpose = 'phone_verification',
  ): Promise<{ phone: string; expiresInSeconds: number }> {
    const phone = this.sms.normalizePhone(rawPhone);
    if (!phone) {
      throw new BadRequestException('A valid phone number is required');
    }

    const now = Date.now();
    const recent = await this.repo.find({
      where: { phone, purpose },
      order: { createdAt: 'DESC' },
      take: MAX_CODES_PER_HOUR,
    });
    const lastWithinHour = recent.filter(
      (r) => now - r.createdAt.getTime() < 60 * 60 * 1000,
    );
    if (
      lastWithinHour[0] &&
      now - lastWithinHour[0].createdAt.getTime() <
        RESEND_COOLDOWN_SECONDS * 1000
    ) {
      throw new HttpException(
        'Please wait before requesting another code',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    if (lastWithinHour.length >= MAX_CODES_PER_HOUR) {
      throw new HttpException(
        'Too many codes requested; try again later',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    // Invalidate any still-valid earlier codes so only the newest one works.
    await this.repo.update(
      { phone, purpose, usedAt: IsNull() },
      { usedAt: new Date() },
    );

    const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
    const expiresAt = new Date(now + TTL_SECONDS * 1000);
    await this.repo.save(
      this.repo.create({
        phone,
        purpose,
        codeHash: generateHash(code),
        expiresAt,
        attempts: 0,
      }),
    );

    const result = await this.sms.sendOtp(
      phone,
      `Your Tekrem verification code is ${code}. It expires in ${
        TTL_SECONDS / 60
      } minutes. Do not share it.`,
    );
    if (!result.ok && (await this.sms.isEnabled())) {
      // Delivery failed at the gateway; surface it (the code row is harmless, it just expires).
      this.logger.warn(
        `OTP to ${phone} not accepted by gateway: ${result.message}`,
      );
    }

    return { phone, expiresInSeconds: TTL_SECONDS };
  }

  /**
   * Check a code against the newest unused, unexpired row for this phone + purpose. Consumes the
   * code on success. Counts attempts and locks the code after {@link MAX_VERIFY_ATTEMPTS}.
   */
  async verify(
    rawPhone: string,
    code: string,
    purpose: OtpPurpose = 'phone_verification',
  ): Promise<boolean> {
    const phone = this.sms.normalizePhone(rawPhone);
    if (!phone || !/^\d{6}$/.test(code)) {
      return false;
    }

    const row = await this.repo.findOne({
      where: {
        phone,
        purpose,
        usedAt: IsNull(),
        expiresAt: MoreThan(new Date()),
      },
      order: { createdAt: 'DESC' },
      select: { id: true, codeHash: true, attempts: true },
    });
    if (!row) {
      return false;
    }
    if (row.attempts >= MAX_VERIFY_ATTEMPTS) {
      await this.repo.update({ id: row.id }, { usedAt: new Date() });
      return false;
    }

    const ok = await validateHash(code, row.codeHash);
    if (ok) {
      await this.repo.update({ id: row.id }, { usedAt: new Date() });
      return true;
    }
    await this.repo.increment({ id: row.id }, 'attempts', 1);
    return false;
  }

  /** Delete spent/expired codes. Call from a scheduled job if desired. */
  async purgeExpired(): Promise<void> {
    await this.repo.delete({ expiresAt: LessThan(new Date()) });
  }
}
