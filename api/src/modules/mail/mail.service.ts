import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, type Transporter } from 'nodemailer';
import { Resend } from 'resend';

import { renderBrandedEmail } from './email-template';

/**
 * Transactional email for account flows. Uses Resend when `RESEND_API_KEY` is set, otherwise
 * falls back to SMTP (`MAIL_*`), and otherwise just logs the message in development so the flow
 * is never blocked. Every message is wrapped in the branded Tekrem template. Delivery failures
 * are swallowed so they can't be used to probe which email addresses have accounts.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly from: string;
  private readonly logoUrl?: string;
  private readonly appUrl: string;
  private readonly resend?: Resend;
  private readonly transporter?: Transporter;

  constructor(config: ConfigService) {
    this.from = config.getOrThrow<string>('MAIL_FROM');
    this.logoUrl = config.get<string>('MAIL_LOGO_URL') || undefined;
    this.appUrl = (config.get<string>('APP_URL') ?? '').replace(/\/+$/, '');

    const resendKey = config.get<string>('RESEND_API_KEY');
    const host = config.get<string>('MAIL_HOST');
    if (resendKey) {
      this.resend = new Resend(resendKey);
    } else if (host) {
      const port = config.getOrThrow<number>('MAIL_PORT');
      const user = config.get<string>('MAIL_USERNAME');
      this.transporter = createTransport({
        host,
        port,
        secure: port === 465,
        auth: user
          ? { user, pass: config.get<string>('MAIL_PASSWORD') ?? '' }
          : undefined,
      });
    }
  }

  async sendVerification(to: string, link: string): Promise<void> {
    await this.send(
      to,
      'Confirm your email for Tekrem ERP',
      `Confirm your email address to finish signing up:\n\n${link}\n\n` +
        'The link expires in 24 hours. If you did not sign up, ignore this email.',
      {
        heading: 'Confirm your email',
        paragraphs: [
          'Welcome to Tekrem ERP. Confirm your email address to finish setting up your account.',
        ],
        cta: { label: 'Confirm my email', url: link },
        note: 'This link expires in 24 hours. If you did not sign up, you can safely ignore this email.',
      },
    );
  }

  async sendPasswordReset(to: string, link: string): Promise<void> {
    await this.send(
      to,
      'Reset your Tekrem ERP password',
      `Reset your password using this link:\n\n${link}\n\n` +
        'The link expires in 1 hour. If you did not request this, ignore this email.',
      {
        heading: 'Reset your password',
        paragraphs: [
          'We received a request to reset the password on your Tekrem ERP account. Choose a new password with the button below.',
        ],
        cta: { label: 'Reset my password', url: link },
        note: 'This link expires in 1 hour. If you did not request a reset, ignore this email — your password stays the same.',
      },
    );
  }

  async sendAlreadyRegistered(to: string): Promise<void> {
    await this.send(
      to,
      'You already have a Tekrem ERP account',
      'Someone tried to sign up with this email address, but it already has an account. ' +
        'Sign in instead. If this was not you, no action is needed.',
      {
        heading: 'You already have an account',
        paragraphs: [
          'Someone tried to sign up with this email address, but it already has a Tekrem ERP account. Please sign in instead.',
          'If this was not you, no action is needed.',
        ],
      },
    );
  }

  // ---------------------------------------------------------------- invoices

  async sendInvoiceIssued(
    to: string,
    p: { invoiceNumber: string; amount: string; dueDate?: string | null },
  ): Promise<void> {
    const url = this.appUrl ? `${this.appUrl}/portal/invoices` : undefined;
    const due = p.dueDate ? `, due ${p.dueDate}` : '';
    await this.send(
      to,
      `Invoice ${p.invoiceNumber} from Tekrem`,
      `Invoice ${p.invoiceNumber} for ${p.amount} is ready${due}.` +
        (url ? `\n\nView it in your portal: ${url}` : ''),
      {
        heading: `Invoice ${p.invoiceNumber}`,
        paragraphs: [
          `A new invoice (${p.invoiceNumber}) for ${p.amount} is ready${due}.`,
          'You can see the full breakdown, balance and payment history in your client portal.',
        ],
        cta: url ? { label: 'View invoice', url } : undefined,
      },
    );
  }

  async sendInvoicePaid(
    to: string,
    p: { invoiceNumber: string; amount: string },
  ): Promise<void> {
    await this.send(
      to,
      `Payment received — invoice ${p.invoiceNumber}`,
      `We've received payment for invoice ${p.invoiceNumber} (${p.amount}). Thank you!`,
      {
        heading: 'Payment received',
        paragraphs: [
          `Thanks — we've received payment for invoice ${p.invoiceNumber} (${p.amount}).`,
          'No further action is needed. We appreciate your business.',
        ],
      },
    );
  }

  // ---------------------------------------------------------------- tickets

  async sendTicketReceived(
    to: string,
    p: { ticketNumber: string; subject: string; name?: string | null },
  ): Promise<void> {
    const url = this.appUrl ? `${this.appUrl}/embed/support` : undefined;
    const hi = p.name ? `, ${p.name}` : '';
    await this.send(
      to,
      `We've got your request — ${p.ticketNumber}`,
      `Thanks${hi}. We've logged your request "${p.subject}" (ref ${p.ticketNumber}) and will follow up.` +
        (url ? `\n\nTrack it: ${url}` : ''),
      {
        heading: 'Request received',
        paragraphs: [
          `Thanks${hi} — we've logged your support request.`,
          `Reference ${p.ticketNumber}: "${p.subject}". A member of our team will be in touch.`,
        ],
        cta: url ? { label: 'Check status', url } : undefined,
        note: 'You can reply to this email to add more detail.',
      },
    );
  }

  async sendTicketResolved(
    to: string,
    p: { ticketNumber: string; subject: string },
  ): Promise<void> {
    await this.send(
      to,
      `Your request ${p.ticketNumber} is resolved`,
      `Your support request "${p.subject}" (${p.ticketNumber}) has been marked resolved. ` +
        "If it's not sorted, reply and we'll reopen it.",
      {
        heading: 'Request resolved',
        paragraphs: [
          `Good news — your request ${p.ticketNumber} ("${p.subject}") has been resolved.`,
          "If anything still isn't right, just reply and we'll pick it straight back up.",
        ],
      },
    );
  }

  private async send(
    to: string,
    subject: string,
    text: string,
    branded: Parameters<typeof renderBrandedEmail>[0],
  ): Promise<void> {
    const html = renderBrandedEmail({ ...branded, logoUrl: this.logoUrl });
    try {
      if (this.resend) {
        const { error } = await this.resend.emails.send({
          from: this.from,
          to,
          subject,
          text,
          html,
        });
        if (error) {
          throw new Error(`${error.name}: ${error.message}`);
        }
        return;
      }
      if (this.transporter) {
        await this.transporter.sendMail({
          from: this.from,
          to,
          subject,
          text,
          html,
        });
        return;
      }
      // No provider configured: log so development is never blocked.
      this.logger.warn(
        `No email provider configured; "${subject}" to ${to} was not sent.\n${text}`,
      );
    } catch (error) {
      // Never reveal delivery problems to the caller (no account enumeration); log them.
      this.logger.error(
        `Could not send "${subject}"`,
        error instanceof Error ? error.stack : error,
      );
    }
  }
}
