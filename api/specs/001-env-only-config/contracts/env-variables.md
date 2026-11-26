# Contract: Environment Variables

| Variable | Type | Required | Default | Notes |
|---|---|---|---|---|
| NODE_ENV | enum(development, production, test) | no | development | selects `.env.<NODE_ENV>` |
| PORT | int | no | 3000 | HTTP listen port |
| APP_VERSION | string | no | 1.0 | shown in Swagger |
| DB_TYPE | enum(postgres) | no | postgres | only postgres supported; wired into TypeORM |
| DB_HOST | string | yes | | |
| DB_PORT | int | no | 5432 | |
| DB_USERNAME | string | yes | | |
| DB_PASSWORD | string | yes | | |
| DB_DATABASE | string | yes | | replaces `DB_NAME` in the example file |
| DB_SYNCHRONIZE | boolean | no | false | |
| DB_ENV | string | no | NODE_ENV | startup log label |
| CERTIFICATE_PATH / CERTIFICATE_NAME | string | production only | | DB SSL CA |
| JWT_SECRET | string | yes | | |
| JWT_EXPIRES_IN | int (seconds) | no | 3600 | |
| REDIS_HOST | string | no | localhost | currently unused by code |
| REDIS_PORT | int | no | 6379 | currently unused by code |
| GOOGLE_CLIENT_ID / _SECRET / GOOGLE_CALLBACK_URL | string | yes | | strategies register eagerly in AuthModule |
| FACEBOOK_APP_ID / _SECRET / FACEBOOK_CALLBACK_URL | string | yes | | strategies register eagerly in AuthModule |
| FACEBOOK_GRAPH_URL | string | no | https://graph.facebook.com | |
| AWS_S3_BUCKET_NAME / AWS_S3_BUCKET_NAME_REGION | string | when S3 used | | |

## Behavior
- Precedence: process env, then `.env.<NODE_ENV>`, then `.env`.
- Invalid or missing required values: process exits non-zero with a message listing each offending variable name.
- `.env.example` must contain every variable above.
