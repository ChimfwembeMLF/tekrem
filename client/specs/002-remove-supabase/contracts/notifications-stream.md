# Contract: Live Notifications (SSE)

Module: `api/src/modules/notifications`. Design: research R8.

| Method | Path | Auth | Response |
|---|---|---|---|
| POST | `/notifications/stream-ticket` | bearer | `{ ticket: string, expiresIn: 60 }` |
| GET | `/notifications/stream?ticket=…` | ticket (single use) | `text/event-stream` |
| GET | `/notifications/unread-count` | bearer | `{ count: number }` |
| POST | `/notifications/read-all` | bearer | 204 |

These are in addition to the standard `notifications` resource (list, mark read, delete own).

## Stream format

```text
id: <notification uuid>
event: notification
data: {"id":"…","title":"…","body":"…","link":"/app/tasks?id=…","read":false,"createdAt":"…"}

: keep-alive   (comment every 25 s)
```

- When the client reconnects with `Last-Event-ID`, the server first replays the caller's
  notifications created after that ID, oldest first, at most 100.
- An invalid or expired ticket gets 401, and the client gets a new ticket and reconnects.
- An access-token expiry does **not** close an open stream. A disabled user's streams are
  closed when their sessions are revoked.

## Client behaviour

`features/notifications/hooks/use-notification-stream.ts` opens one stream per tab after
sign-in, invalidates the `['notifications']` and `['notifications','unread']` queries on each
event, and reconnects with backoff (1 s → 30 s). This replaces the `supabase.channel(...)`
subscriptions in `routes/_authenticated/app.tsx` and `app.notifications.tsx`.
