# Quickstart: Validate "Remove Supabase from the Client"

A runbook that proves the feature works end to end. It covers setup, then one scenario per user
story, then the checks that Supabase is gone. Behaviour details are in [contracts/](contracts/)
and [data-model.md](data-model.md).

## Prerequisites

- Node 22, PostgreSQL 16 running locally, and two empty databases: `tekrem` and `tekrem_test`.
- `api/.env`: the existing `DB_*` and `JWT_SECRET`, plus the new variables:
  `CORS_ORIGINS=http://localhost:8080`, `APP_URL=http://localhost:8080`, `MAIL_*` (SMTP, or a
  local catcher such as Mailpit), `GOOGLE_CLIENT_ID`, and optionally `ANTHROPIC_API_KEY`.
- `client/.env`: **no Supabase variables**. Optionally `VITE_GOOGLE_CLIENT_ID`.

## Setup

```bash
cd api && npm install && npm run migration:run && npm run start:dev    # :3000
cd client && npm install && npm run dev                                 # :8080, proxies /api → :3000
```

## Automated gates (must all pass)

```bash
cd api    && npm run lint && npx tsc --noEmit && npm test && npm run test:e2e
cd client && npm run lint && npx tsc --noEmit && npx vitest run && npm run build
```

`test:e2e` includes the permission matrix generated from
[contracts/resources.md](contracts/resources.md) (SC-003) and one suite per row of
[contracts/business-rules.md](contracts/business-rules.md) (SC-004).

## Scenario 1: Sign in (US1)

1. Block Supabase: add `127.0.0.1 arcyqmbjfcjbolwprkvr.supabase.co` to `/etc/hosts`.
2. Register at `/auth` with a new email, open the verification link from the mail catcher, and
   expect to land on `/app`. This first account shows **Super admin**.
3. Reload: you are still signed in. In DevTools → Application, the cookie `rt` is `HttpOnly`,
   and `localStorage` holds no tokens.
4. Sign out, then open `/app/projects`: you are redirected to `/auth`.
5. Sign in with Google: you land on `/app` with the same account every time.
6. Register a second account. It has no roles and sees only the portal.

## Scenario 2: Modules work (US2)

As super admin, for each sidebar module: open the list, create a record, edit it, archive it
(it disappears from the list and appears under the "Archived" filter), and restore it. On
quotes, invoices and purchase orders, add and delete a line item.
Expected: no errors, and DevTools → Network shows only `/api/v1/*` requests.

## Scenario 3: Business rules (US3)

Run these with `curl` against the api to show the UI is not what enforces them:

- Submit a timesheet week as user B, then `POST /api/v1/hr/timesheets` for that week → **409**.
- Approve a payroll run, then `PATCH …/runs/:id/items/:itemId` → **409**.
- Add an invoice item, then `GET /invoices/:id` → `total` has been updated. Add a payment
  equal to the total → `status: "paid"`.
- Set a purchase order to `received` → the item quantities have gone up.
- Assign a task to user B → B's bell count increases.

## Scenario 4: Portal isolation (US4)

Link customer C1 to client A and C2 to client B (`POST /clients/:id/portal-link`). As C1,
`GET /invoices` returns only client A's invoices, and `GET /invoices/<client B invoice id>`
→ **404**. Unlink C1, and their next request → no client A data.

## Scenario 5: Live notifications (US5)

Open two browsers as A and B. A assigns a task to B, and B's bell updates within 5 s with no
reload. Stop the api for 10 s and start it again: B's stream reconnects and shows any
notifications it missed.

## Scenario 6: AI drafting (US6)

As staff, open a project, click "Draft with AI", and receive a story with criteria and points.
As a customer, `POST /api/v1/ai/story-drafts` → **403** `Only Tekrem staff can use AI drafting.`

## Scenario 7: Supabase and Lovable are gone (FR-001–003, FR-018, SC-002)

```bash
cd client
grep -rniE "supabase|lovable" --exclude-dir=node_modules --exclude-dir=specs . ; echo "exit=$?"   # expect exit=1 (no matches)
test ! -d supabase && test ! -d drizzle && test ! -f drizzle.config.ts && echo "folders removed"
```
