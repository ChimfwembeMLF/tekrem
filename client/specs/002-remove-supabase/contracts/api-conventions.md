# Contract: API Conventions

Applies to every endpoint in this feature. The OpenAPI document generated at
`api/swagger.json` is the source of truth. This file sets the rules it must follow.

## Base

- Base path: `/api/v1` (global prefix plus URI versioning).
- JSON only. Properties are **camelCase**, timestamps are ISO-8601 UTC strings, money values
  are decimal **strings** (`"1250.00"`), and IDs are UUID strings.
- Authentication: `Authorization: Bearer <accessToken>` on every endpoint unless the endpoint
  is marked `@PublicRoute()`.

## Resource endpoints

These come from the shared CRUD base (research R5). `<resource>` is the kebab-case plural
listed in [resources.md](resources.md).

| Method | Path | Body | Response | Notes |
|---|---|---|---|---|
| GET | `/<resource>` | – | `PageDto<T>` | Query: see below |
| GET | `/<resource>/:id` | – | `T` | 404 if missing **or not visible to the caller** (no existence leak) |
| POST | `/<resource>` | `Create<T>Dto` | `T` (201) | Server sets `createdBy`, the owner and portal fields |
| PATCH | `/<resource>/:id` | `Update<T>Dto` (partial) | `T` | |
| POST | `/<resource>/:id/archive` | – | `T` | Archivable resources only |
| POST | `/<resource>/:id/restore` | – | `T` | Archivable resources only |
| DELETE | `/<resource>/:id` | – | 204 | Admin only for parent records. Allowed for child line items according to their policy |

**List query (`ListQueryDto`, extends `PageOptionsDto`)**

| Param | Example | Rule |
|---|---|---|
| `page`, `take` | `page=1&take=50` | `take` ≤ 1000 (the same cap as Supabase's default row limit) |
| `sort`, `order` | `sort=createdAt&order=DESC` | `sort` must be in the resource's sortable allow-list |
| `q` | `q=acme` | Case-insensitive search over the resource's search columns |
| `archived` | `false` (default) \| `true` \| `all` | |
| `fields` | `fields=id,name` | Allow-listed projection, used by lookups and dashboards |
| `include` | `include=client` | Allow-listed relations, returned as `{ id, name }` objects |
| `<field>` | `status=active`, `projectId=…` | Equality filter on allow-listed fields |
| `<field>[in]` | `status[in]=sent,partial` | |
| `<field>[gte]` / `[lte]` | `workDate[gte]=2026-11-01` | Dates and numbers only |

`PageDto<T>` = `{ data: T[], meta: { page, take, itemCount, pageCount, hasPreviousPage, hasNextPage } }`
(the existing `api/src/common/dtos/page-*.dto.ts`).

## Errors

Every error comes from the existing `AllExceptionsFilter` in this shape:

```json
{ "statusCode": 409, "error": "Conflict", "message": "Week is locked for review", "path": "/api/v1/timesheets", "timestamp": "…" }
```

| Status | When |
|---|---|
| 400 | DTO validation failed (`message` is a string array) |
| 401 | Missing, expired or invalid access token. The client refreshes once and then sends the user to `/auth` |
| 403 | Signed in but the role is not allowed |
| 404 | Not found or not visible |
| 409 | Business rule rejected the change (locked week, immutable payroll, invalid transition) |
| 422 | Valid shape but semantically wrong (for example a payment above the invoice balance) |
| 502 | Upstream provider failed (AI) |

Business-rule messages are written for people to read. The client shows `message` in a toast.
