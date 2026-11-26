# Contract: Authentication and Accounts

Module: `api/src/modules/auth` (extended) + `api/src/modules/user`. Design: research R2–R4.

## Endpoints

| Method | Path | Auth | Body | Success | Errors |
|---|---|---|---|---|---|
| POST | `/auth/register` | public | `{ email, password, fullName? }` | 202 `{ status: "pending_verification" }`. Sends a verification email | 400 password rules. Also 202 for an existing active email (no account enumeration). That case sends a "you already have an account" email instead |
| POST | `/auth/verify-email` | public | `{ token }` | 200 `AuthResponse` + refresh cookie | 400 invalid or expired token |
| POST | `/auth/resend-verification` | public | `{ email }` | 202 (always) | |
| POST | `/auth/login` | public | `{ email, password }` | 200 `AuthResponse` + refresh cookie | 401 `Invalid credentials` (the same message for unknown, unverified, wrong-password and disabled accounts) |
| POST | `/auth/google` | public | `{ idToken }` (Google Identity Services credential) | 200 `AuthResponse` + refresh cookie | 401 token invalid or `email_verified=false` |
| POST | `/auth/refresh` | refresh cookie | – | 200 `AuthResponse` + rotated cookie | 401 missing, expired or reused token (reuse revokes the session) |
| POST | `/auth/logout` | bearer | – | 204, revokes the session and clears the cookie | |
| GET | `/auth/me` | bearer | – | 200 `CurrentUser` | 401 |

`AuthResponse` = `{ accessToken: string, expiresIn: 900, user: CurrentUser }`

`CurrentUser` = `{ id, email, fullName, avatarUrl, jobTitle, roles: AppRole[], isStaff: boolean, isAdmin: boolean, portalClientIds: string[] }`

Refresh cookie: `rt=<token>; HttpOnly; Secure; SameSite=Lax; Path=/api/v1/auth; Max-Age=2592000`.

The existing `GET /auth/google`, `/auth/google/redirect`, `/auth/facebook*` and
`/auth/google-auth` endpoints are replaced by `POST /auth/google`. The Facebook routes are
removed because no client uses them (spec Assumptions).

## User and role administration (`/users`)

| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/users` | any signed-in user | Profile fields only (`id, fullName, avatarUrl, jobTitle, email`). The "Profiles are viewable by authenticated users" rule |
| PATCH | `/users/me` | self | `fullName, avatarUrl, jobTitle, phone` |
| GET | `/users/:id/roles` | self or super admin | |
| PUT | `/users/:id/roles` | super admin | `{ roles: AppRole[] }` replaces the whole set. A user cannot remove `super_admin` from themselves if they are the last super admin (409) |
| PATCH | `/users/:id/status` | super admin | `{ status: "active" \| "disabled" }`. Disabling revokes all of the user's sessions |

## Client portal linking (`crm` module)

| Method | Path | Access | Replaces |
|---|---|---|---|
| POST | `/clients/:id/portal-link` | staff | `link_client_portal` RPC. Body `{ email }`. Finds or creates the user and grants the `customer` role |
| DELETE | `/clients/:id/portal-link` | staff | `unlink_client_portal`. Takes effect on the customer's next request |

## Guarantees (each covered by an e2e test)

1. The first account to become `active` while no `super_admin` exists gets `super_admin`. This
   holds when two registrations happen at the same time (advisory lock).
2. An `unclaimed` user (created by a portal invite) becomes active only after its email is verified. Before verification the
   account cannot sign in and no records are reachable.
3. A role change applies on the next request, with no need to sign in again.
4. A reused refresh token revokes the session, and the user has to sign in again.
