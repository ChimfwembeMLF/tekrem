import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, type Transporter } from 'nodemailer';

/** Transactional email for account flows. Content is plain and short on purpose. */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: Transporter;
  private readonly from: string;

  constructor(config: ConfigService) {
    const user = config.get<string>('MAIL_USERNAME');
    const port = config.getOrThrow<number>('MAIL_PORT');
    this.transporter = createTransport({
      host: config.getOrThrow<string>('MAIL_HOST'),
      port,
      secure: port === 465,
      auth: user
        ? { user, pass: config.get<string>('MAIL_PASSWORD') ?? '' }
        : undefined,
    });
    this.from = config.getOrThrow<string>('MAIL_FROM');
  }

  async sendVerification(to: string, link: string): Promise<void> {
    await this.send(
      to,
      'Confirm your email for Tekrem ERP',
      `Confirm your email address to finish signing up:\n\n${link}\n\n` +
        'The link expires in 24 hours. If you did not sign up, ignore this email.',
    );
  }

  async sendAlreadyRegistered(to: string): Promise<void> {
    await this.send(
      to,
      'You already have a Tekrem ERP account',
      'Someone tried to sign up with this email address, but it already has an account. ' +
        'Sign in instead. If this was not you, no action is needed.',
    );
  }

  private async send(to: string, subject: string, text: string): Promise<void> {
    try {
      await this.transporter.sendMail({ from: this.from, to, subject, text });
    } catch (error) {
      // Never reveal delivery problems to the caller (no account enumeration); log them.
      this.logger.error(
        `Could not send "${subject}"`,
        error instanceof Error ? error.stack : error,
      );
    }
  }
}
