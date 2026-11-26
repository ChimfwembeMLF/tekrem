import type { GoogleIdentity } from '../../src/modules/auth/google-id-token.verifier';

/** Records outgoing mail instead of sending it. */
export class FakeMailService {
  readonly sent: {
    to: string;
    kind: 'verification' | 'already-registered';
    link?: string;
  }[] = [];

  async sendVerification(to: string, link: string): Promise<void> {
    this.sent.push({ to, kind: 'verification', link });
  }

  async sendAlreadyRegistered(to: string): Promise<void> {
    this.sent.push({ to, kind: 'already-registered' });
  }

  /** Token from the most recent verification link sent to `to`. */
  lastToken(to: string): string {
    const mail = [...this.sent]
      .reverse()
      .find((m) => m.to === to && m.kind === 'verification');
    if (!mail?.link) {
      throw new Error(`No verification mail sent to ${to}`);
    }
    return new URL(mail.link).searchParams.get('token') ?? '';
  }
}

/** Accepts only the ID tokens registered with `accept`. */
export class FakeGoogleVerifier {
  private readonly identities = new Map<string, GoogleIdentity>();

  accept(idToken: string, identity: GoogleIdentity): void {
    this.identities.set(idToken, identity);
  }

  async verify(idToken: string): Promise<GoogleIdentity | null> {
    return this.identities.get(idToken) ?? null;
  }
}
