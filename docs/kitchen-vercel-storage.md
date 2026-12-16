# Kitchen Collection storage on Vercel

The collection stays on Vercel. Enquiry records do not use the function filesystem.

## Recommendation

Use three services that already fit this repository:

- A dedicated Upstash Redis database for the enquiry, the idempotency key, and the notification outbox.
- A separate private Vercel Blob store for customer photographs.
- The existing Resend account for notification email.
- Vercel Cron on a Pro project, once a minute, for recovery. The same bearer-protected endpoint accepts an external scheduler when the project is on Hobby.

The Journal Redis database and the Journal Blob store stay separate. Kitchen photographs and customer records are not written into Journal storage. General consultations can use this same enquiry Redis database and private Blob store under a separate key prefix, as described in [consultation storage](consultation-storage.md). `KITCHEN_ENQUIRY_DATA_DIR` is ignored. On Vercel, a missing Redis credential, a missing enquiry store ID, or unavailable OIDC authentication fails closed. The customer is not told the enquiry was received. Enquiry code never reads `BLOB_READ_WRITE_TOKEN` or `BLOB_STORE_ID`.

Each save uploads private photographs first, then runs one Redis script. The script checks the submission key, stores one enquiry, and creates the outbox record together. The same key and same details return the original reference. Changed details on that key return a conflict. A failed script deletes the new private photographs. A duplicate request deletes only the photographs from that duplicate attempt. The customer receives a reference after the record is stored, even when email is delayed. The outbox keeps one lease, a stable Resend idempotency key, and the existing retry intervals of 1 minute, 5 minutes, 30 minutes, and 2 hours. Anonymous photograph requests stay on the existing admin session check.

Records now include a lead source, the collection landing path, an empty quotation reference, notification status, and a follow-up history written when an administrator saves status or notes. That is the shape a later CRM can read. This release does not add a CRM.

## Durability and backups

- Create the Redis database as Pay as You Go or a Fixed plan. Turn eviction off. Use one region near the Vercel functions. Do not use the free database for staging or production; an inactive free database is not the durability target.
- In the Upstash console, enable backups and write down the retention before any staging test. Restore a backup into the staging database and confirm the synthetic reference is still readable.
- Photographs live only in the private Blob store. There is no public Blob URL. Uploads, reads, and deletes use Vercel OIDC with `KITCHEN_BLOB_READ_WRITE_TOKEN_STORE_ID`. The admin route is the only way to read a customer photograph.
- Redeploying or replacing a function does not delete Redis or Blob. Local development without those credentials uses process memory and is discarded when the process stops. That local mode is not production-equivalent.
- A failed commit can leave a private Blob object with no enquiry record. Compare Blob pathnames under `kitchen-enquiries/` with stored photo pathnames before deleting anything.

## Cost at launch volume

Prices below are the public rates checked on 13 December 2026. They exclude tax.

| Service | Choice | Expected launch cost |
|---|---|---|
| Vercel | Pro, already in use by the Outdoor Haus team | $20 per month, already paid. One custom environment is included. A per-minute production cron is about 44,000 function invocations a month, inside the Pro allowance. That cron does not run on a custom staging environment by itself. |
| Upstash Redis | Dedicated Pay as You Go, eviction off, one region, $10 budget cap | About $0.20 per 100,000 commands and $0.25 per GB. Launch volume is about $1 or less. A Fixed 250 MB plan is $10 if a flat price is preferred. |
| Vercel Blob | Separate private store | $0.023 per GB. A few hundred photographs stay under $1. |
| Resend | Existing account and verified domain | No new product. Kitchen mail is additional messages on the current plan. Use a separate staging key and a monitored test inbox. |

If the live project is already on Vercel Pro and Resend, the new production cost is about $1–$15 per month depending on the Redis plan. Confirm the Vercel plan in the project settings before deploying, because the cron expression in this branch is every minute.

## Manual setup

Do this in the provider dashboards. Do not paste secrets into chat.

1. In Upstash, create a Redis database used only for kitchen enquiries. Turn eviction off. Enable backups. Copy the REST URL and REST token into the staging secret manager as `KITCHEN_REDIS_REST_URL` and `KITCHEN_REDIS_REST_TOKEN`.
2. In Vercel, create a second private Blob store and connect it to the intended environment with OIDC. Keep the generated `KITCHEN_BLOB_READ_WRITE_TOKEN_STORE_ID`. Do not create a permanent enquiry read-write token. Leave `KITCHEN_BLOB_READ_WRITE_TOKEN_WEBHOOK_PUBLIC_KEY` unused. Leave `BLOB_READ_WRITE_TOKEN` on the Journal store for production and ordinary Preview. On the custom staging environment, set `JOURNAL_BLOB_READ_WRITE_TOKEN_STORE_ID` for the private Journal store and let Vercel inject OIDC. Do not set `BLOB_STORE_ID`.
3. In Resend, create a staging API key that can send from a verified domain to a monitored test inbox. Set `RESEND_API_KEY`, `ENQUIRY_FROM_EMAIL`, and `ENQUIRY_TO_EMAIL` on staging only.
4. Generate two random strings of at least 32 characters. Store one as `KITCHEN_NOTIFICATION_WORKER_SECRET`. On Pro, store the other as `CRON_SECRET`. Vercel Cron sends `Authorization: Bearer` with `CRON_SECRET`. An external scheduler can send the worker secret instead.
5. Admin sign-in uses the Journal GitHub allow-list, `JOURNAL_ADMIN_GITHUB_IDS`. Do not create a shared admin password. Leave any existing `KITCHEN_ADMIN_TOKEN` value in the secret manager; the application no longer reads it.
6. Keep `KITCHEN_COLLECTION_ENABLED` unset on the production project. Set it to exactly `true` only on the protected staging project or custom environment.
7. If the Vercel project is Hobby, remove the `crons` entry from `vercel.json` before that deployment, or the deployment will be rejected. Call `POST /api/internal/kitchen-notifications` once a minute from an external scheduler with the worker secret. Redact the Authorization header in logs.
8. Confirm Deployment Protection covers the staging hostname, including images and API routes, and that unauthenticated requests fail. Preview responses already send `X-Robots-Tag: noindex, nofollow`.

Journal OAuth, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, and `JOURNAL_ADMIN_GITHUB_IDS` still come from the Journal setup. Point them at the staging origin. Use an isolated Journal Redis database and the Journal Blob store, not the kitchen ones.

Production deployment, a production flag, and a merge to `main` stay off until you approve them.
