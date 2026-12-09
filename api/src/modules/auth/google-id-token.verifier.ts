import { Injectable } from '@nestjs/common';
import { google, type Auth } from 'googleapis';

import { IntegrationSettingsService } from '../integration-settings/integration-settings.service';

export interface GoogleIdentity {
  sub: string;
  email: string;
  emailVerified: boolean;
  name: string | null;
  picture: string | null;
}

/**
 * Verifies Google Identity Services ID tokens issued for this app's client ID. The client ID is
 * resolved at verify time (admin DB setting first, env fallback), so it can be changed in-app.
 */
@Injectable()
export class GoogleIdTokenVerifier {
  private cached?: { audience: string; client: Auth.OAuth2Client };

  constructor(private readonly settings: IntegrationSettingsService) {}

  private clientFor(audience: string): Auth.OAuth2Client {
    if (this.cached?.audience !== audience) {
      this.cached = { audience, client: new google.auth.OAuth2(audience) };
    }
    return this.cached.client;
  }

  /** The identity in a valid token, or null when the token is invalid or for another app. */
  async verify(idToken: string): Promise<GoogleIdentity | null> {
    const audience = await this.settings.resolve('google.clientId');
    if (!audience) return null;
    try {
      const ticket = await this.clientFor(audience).verifyIdToken({
        idToken,
        audience,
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
