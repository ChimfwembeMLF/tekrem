import { randomBytes, randomUUID, createHash } from 'crypto';
import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { DataSource } from 'typeorm';

import { AppRole, UserStatus } from '../../src/constants';

export interface TestUser {
  id: string;
  email: string;
  token: string;
}

let counter = 0;

/** Inserts a user directly (bypassing sign-up) with the given roles and status. */
export async function createUser(
  dataSource: DataSource,
  options: {
    email?: string;
    fullName?: string;
    roles?: AppRole[];
    status?: UserStatus;
  } = {},
): Promise<{ id: string; email: string }> {
  counter += 1;
  const email =
    options.email ?? `user${counter}-${randomUUID().slice(0, 8)}@example.test`;
  const [user] = await dataSource.query<{ id: string }[]>(
    `INSERT INTO users (email, full_name, status, email_verified_at)
     VALUES ($1, $2, $3, now()) RETURNING id`,
    [
      email,
      options.fullName ?? `Test User ${counter}`,
      options.status ?? UserStatus.ACTIVE,
    ],
  );
  for (const role of options.roles ?? []) {
    await dataSource.query(
      'INSERT INTO user_roles (user_id, role) VALUES ($1, $2)',
      [user.id, role],
    );
  }
  return { id: user.id, email };
}

/** Creates a live session for the user and returns a signed access token for it. */
export async function tokenFor(
  app: INestApplication,
  dataSource: DataSource,
  userId: string,
): Promise<string> {
  const refreshHash = createHash('sha256')
    .update(randomBytes(32))
    .digest('hex');
  const [session] = await dataSource.query<{ id: string }[]>(
    `INSERT INTO sessions (user_id, refresh_token_hash, expires_at)
     VALUES ($1, $2, now() + interval '1 day') RETURNING id`,
    [userId, refreshHash],
  );
  return app.get(JwtService).signAsync({ sub: userId, sid: session.id });
}

/** A signed-in user holding `roles` (empty array = no role at all). */
export async function signedInAs(
  app: INestApplication,
  dataSource: DataSource,
  roles: AppRole[],
  options: { email?: string } = {},
): Promise<TestUser> {
  const user = await createUser(dataSource, { roles, email: options.email });
  return { ...user, token: await tokenFor(app, dataSource, user.id) };
}
