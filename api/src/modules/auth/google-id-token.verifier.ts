import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { google, type Auth } from 'googleapis';

export interface GoogleIdentity {
  sub: string;
  email: string;
  emailVerified: boolean;
  name: string | null;
  picture: string | null;
}

/** Verifies Google Identity Services ID tokens issued for this app's client ID. */
@Injectable()
export class GoogleIdTokenVerifier {
  private readonly client: Auth.OAuth2Client;
  private readonly audience: string;

  constructor(config: ConfigService) {
    this.audience = config.getOrThrow<string>('GOOGLE_CLIENT_ID');
    this.client = new google.auth.OAuth2(this.audience);
  }

  /** The identity in a valid token, or null when the token is invalid or for another app. */
  async verify(idToken: string): Promise<GoogleIdentity | null> {
    try {
      const ticket = await this.client.verifyIdToken({
        idToken,
        audience: this.audience,
      });
      const payload = ticket.getPayload();
      if (!payload?.sub || !payload.email) {
        return null;
      }
      return {
        sub: payload.sub,
        email: payload.email,
        emailVerified: payload.email_verified === true,
        name: payload.name ?? null,
        picture: payload.picture ?? null,
      };
    } catch {
      return null;
    }
  }
}
