import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport } from 'nodemailer';
import { Resend } from 'resend';

import { IntegrationSettingsService } from '../integration-settings/integration-settings.service';
import { renderBrandedEmail } from './email-template';

/**
 * Transactional email for account flows. Provider config (Resend key, SMTP, From, logo) is
 * resolved at send time via {@link IntegrationSettingsService} (admin DB settings first, env
 * fallback): Resend is preferred, then SMTP, otherwise the message is just logged so the flow is
 * never blocked. Every message is wrapped in the branded Tekrem template. Delivery failures are
 * swallowed so they can't be used to probe which email addresses have accounts.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly appUrl: string;

  constructor(
    config: ConfigService,
    private readonly settings: IntegrationSettingsService,
  ) {
    this.appUrl = (config.get<string>('APP_URL') ?? '').replace(/\/+$/, '');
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

  async sendInvoiceOverdue(
    to: string,
    p: {
      invoiceNumber: string;
      amount: string;
      dueDate: string;
      balance: string;
    },
  ): Promise<void> {
    const url = this.appUrl ? `${this.appUrl}/portal/invoices` : undefined;
    await this.send(
      to,
      `Reminder: invoice ${p.invoiceNumber} is overdue`,
      `Invoice ${p.invoiceNumber} (${p.amount}) was due ${p.dueDate} and has an outstanding ` +
        `balance of ${p.balance}.` +
        (url ? `\n\nView or pay it: ${url}` : ''),
      {
        heading: `Invoice ${p.invoiceNumber} is overdue`,
        paragraphs: [
          `A friendly reminder that invoice ${p.invoiceNumber} (${p.amount}) was due ${p.dueDate}.`,
          `There's an outstanding balance of ${p.balance}. If you've already paid, thank you — please ignore this.`,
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

  // ------------------------------------------------------- generic notification

  /** Email mirror of an in-app notification. `link` may be an app path or an absolute URL. */
  async sendNotification(
    to: string,
    p: { title: string; body?: string | null; link?: string | null },
  ): Promise<void> {
    const url = p.link
      ? p.link.startsWith('http')
        ? p.link
        : this.appUrl
        ? `${this.appUrl}${p.link}`
        : undefined
      : undefined;
    await this.send(
      to,
      p.title,
      `${p.title}${p.body ? `\n\n${p.body}` : ''}${url ? `\n\n${url}` : ''}`,
      {
        heading: p.title,
        paragraphs: p.body
          ? [p.body]
          : ['You have a new update in Tekrem ERP.'],
        cta: url ? { label: 'Open in Tekrem', url } : undefined,
      },
    );
  }

  private async send(
    to: string,
    subject: string,
    text: string,
    branded: Parameters<typeof renderBrandedEmail>[0],
  ): Promise<void> {
    const [from, logoUrl, resendKey, smtpHost] = await Promise.all([
      this.settings.resolve('email.from'),
      this.settings.resolve('email.logoUrl'),
      this.settings.resolve('email.resendApiKey'),
      this.settings.resolve('email.smtpHost'),
    ]);
    const html = renderBrandedEmail({ ...branded, logoUrl });
    try {
      if (resendKey) {
        const resend = new Resend(resendKey);
        const { error } = await resend.emails.send({
          from: from ?? '',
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
      if (smtpHost) {
        const [portRaw, user, pass] = await Promise.all([
          this.settings.resolve('email.smtpPort'),
          this.settings.resolve('email.smtpUser'),
          this.settings.resolve('email.smtpPass'),
        ]);
        const port = Number(portRaw) || 587;
        const transporter = createTransport({
          host: smtpHost,
          port,
          secure: port === 465,
          auth: user ? { user, pass: pass ?? '' } : undefined,
        });
        await transporter.sendMail({
          from: from ?? '',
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
