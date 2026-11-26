import 'reflect-metadata';
import { validate } from './env.validation';

const validEnvironment = {
  DB_HOST: 'localhost',
  DB_USERNAME: 'postgres',
  DB_PASSWORD: 'password',
  DB_DATABASE: 'application',
  JWT_SECRET: 'test-secret',
  GOOGLE_CLIENT_ID: 'google-client-id',
  CORS_ORIGINS: 'http://localhost:8080, https://erp.example.com',
  APP_URL: 'http://localhost:8080',
  MAIL_HOST: 'localhost',
  MAIL_FROM: 'Tekrem ERP <no-reply@example.com>',
};

describe('environment validation', () => {
  it('accepts only the supported database type', () => {
    expect(validate(validEnvironment).DB_TYPE).toBe('postgres');
    expect(() => validate({ ...validEnvironment, DB_TYPE: 'mysql' })).toThrow(
      /DB_TYPE/,
    );
  });

  it('reports a missing Google client ID by name', () => {
    expect(() =>
      validate({ ...validEnvironment, GOOGLE_CLIENT_ID: undefined }),
    ).toThrow(/GOOGLE_CLIENT_ID/);
  });

  it('parses CORS_ORIGINS into a trimmed list', () => {
    expect(validate(validEnvironment).CORS_ORIGINS).toEqual([
      'http://localhost:8080',
      'https://erp.example.com',
    ]);
  });

  it.each(['CORS_ORIGINS', 'APP_URL', 'MAIL_HOST', 'MAIL_FROM'])(
    'reports a missing %s by name',
    (name) => {
      expect(() =>
        validate({ ...validEnvironment, [name]: undefined }),
      ).toThrow(new RegExp(name));
    },
  );

  it('rejects an APP_URL that is not a URL', () => {
    expect(() =>
      validate({ ...validEnvironment, APP_URL: 'not a url' }),
    ).toThrow(/APP_URL/);
  });

  it('applies session, mail and AI defaults', () => {
    const env = validate(validEnvironment);
    expect(env.JWT_EXPIRES_IN).toBe(900);
    expect(env.REFRESH_TTL_DAYS).toBe(30);
    expect(env.MAIL_PORT).toBe(587);
    expect(env.AI_MODEL).toBe('claude-opus-5-5');
  });

  it('treats mail credentials and the Anthropic key as optional', () => {
    const env = validate(validEnvironment);
    expect(env.MAIL_USERNAME).toBeUndefined();
    expect(env.MAIL_PASSWORD).toBeUndefined();
    expect(env.ANTHROPIC_API_KEY).toBeUndefined();
  });
});
