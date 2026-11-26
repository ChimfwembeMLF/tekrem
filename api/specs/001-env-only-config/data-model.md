# Data Model: Environment-Only Configuration

## Entity: Application Setting

| Field | Description |
|---|---|
| name | Upper-snake-case variable name |
| type | string, integer, boolean, or enum |
| required | Whether startup fails if absent |
| default | Value used when absent (optional settings only) |

### Validation rules
- Integers (`PORT`, `DB_PORT`, `JWT_EXPIRES_IN`, `REDIS_PORT`): must parse as a positive integer.
- Booleans (`DB_SYNCHRONIZE`): only `true` or `false`.
- `NODE_ENV`: one of `development`, `production`, `test`.
- Required strings: non-empty.
- Failure output lists every invalid variable name, not just the first.

## Entity: Environment Profile

A resolved set of settings for one mode.

- **Sources, highest precedence first**: process environment, `.env.<NODE_ENV>`, `.env`.
- **State transition**: load files, merge, validate. On success the app starts; on failure the process exits before listening.

Full variable list: see [contracts/env-variables.md](contracts/env-variables.md).
