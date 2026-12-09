import type { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';

import type { AccessContext } from '../../common/access';
import { AuthController, REFRESH_COOKIE } from './auth.controller';
import type { AuthService, SignedIn } from './auth.service';
import type { SessionsService } from './sessions.service';

const sessions = {} as unknown as SessionsService;

function config(env: string): ConfigService {
  const values: Record<string, unknown> = {
    NODE_ENV: env,
    REFRESH_TTL_DAYS: 30,
  };
  return {
    get: (key: string) => values[key],
    getOrThrow: (key: string) => values[key],
  } as unknown as ConfigService;
}

const signedIn: SignedIn = {
  response: { accessToken: 'jwt', expiresIn: 900, user: {} as never },
  refreshToken: 'raw-refresh-token',
};

function response() {
  return {
    cookie: jest.fn(),
    clearCookie: jest.fn(),
  } as unknown as Response & {
    cookie: jest.Mock;
    clearCookie: jest.Mock;
  };
}

const request = {
  headers: { 'user-agent': 'jest' },
  ip: '10.0.0.1',
  cookies: { [REFRESH_COOKIE]: 'raw-refresh-token' },
} as unknown as Request;

describe('AuthController (refresh cookie)', () => {
  it('returns the body and puts the refresh token only in an HttpOnly cookie', async () => {
    const auth = {
      login: jest.fn().mockResolvedValue(signedIn),
    } as unknown as AuthService;
    const res = response();
    const body = await new AuthController(
      auth,
      config('production'),
      sessions,
    ).login({ email: 'a@b.c', password: 'x' }, request, res);
    expect(body).toEqual(signedIn.response);
    expect(body).not.toHaveProperty('refreshToken');
    expect(res.cookie).toHaveBeenCalledWith(
      REFRESH_COOKIE,
      'raw-refresh-token',
      {
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
        path: '/api/v1/auth',
        maxAge: 30 * 86_400_000,
      },
    );
  });

  it('passes the device details to the session', async () => {
    const login = jest.fn().mockResolvedValue(signedIn);
    await new AuthController(
      { login } as unknown as AuthService,
      config('test'),
      sessions,
    ).login({ email: 'a@b.c', password: 'x' }, request, response());
    expect(login).toHaveBeenCalledWith(expect.anything(), {
      userAgent: 'jest',
      ip: '10.0.0.1',
    });
  });

  it('allows a non-Secure cookie only in development and test', async () => {
    for (const [env, secure] of [
      ['development', false],
      ['test', false],
      ['production', true],
    ] as const) {
      const res = response();
      const auth = {
        login: jest.fn().mockResolvedValue(signedIn),
      } as unknown as AuthService;
      await new AuthController(auth, config(env), sessions).login(
        { email: 'a', password: 'b' },
        request,
        res,
      );
      expect(res.cookie.mock.calls[0][2].secure).toBe(secure);
    }
  });

  it('clears the cookie when a refresh fails', async () => {
    const auth = {
      refresh: jest.fn().mockRejectedValue(new Error('nope')),
    } as unknown as AuthService;
    const res = response();
    await expect(
      new AuthController(auth, config('test'), sessions).refresh(request, res),
    ).rejects.toThrow('nope');
    expect(res.clearCookie).toHaveBeenCalledWith(
      REFRESH_COOKIE,
      expect.objectContaining({ path: '/api/v1/auth' }),
    );
  });

  it('revokes the session and clears the cookie on logout', async () => {
    const logout = jest.fn().mockResolvedValue(undefined);
    const res = response();
    const user = { sessionId: 's1' } as AccessContext;
    await new AuthController(
      { logout } as unknown as AuthService,
      config('test'),
      sessions,
    ).logout(user, res);
    expect(logout).toHaveBeenCalledWith(user);
    expect(res.clearCookie).toHaveBeenCalledWith(
      REFRESH_COOKIE,
      expect.objectContaining({ httpOnly: true }),
    );
  });
});
