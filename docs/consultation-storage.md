# General consultation storage

General consultations stay on `/api/enquiry`. Kitchen quotations stay on `/api/kitchen-enquiry`. Both can use one Upstash Redis database and one private Blob store. Consultation keys use `outdoor-haus:consultation:v1:`. Kitchen keys stay on `outdoor-haus:kitchen:v1:`. Photographs use `consultations/{enquiryId}/{photoId}.webp` and `kitchen-enquiries/{enquiryId}/{photoId}.webp`. Journal Redis and the Journal Blob store are not used.

`CONSULTATION_STORAGE_ENABLED` must be exactly `true` before a consultation is saved. Any other value keeps the current email-only contact form. The Kitchen Collection flag does not control this path. While the consultation flag is off, the live contact form does not need the kitchen Redis or Blob credentials.

When the flag is exactly `true`, a missing or invalid Redis URL, Redis token, or enquiry Blob store ID is logged as a credential code and the request returns `not_configured`. The server does not send the email instead. A later storage or OIDC authentication error returns `unavailable` and does not tell the customer the enquiry was received. The form keeps the entered values. The same submission key and the same details return the original reference. Changed details on that key return a conflict, leave the form filled, and the next submit uses a new key.

The save uploads private photographs, then runs one Redis script that stores the enquiry, the submission key, and the notification job together. A duplicate or failed script deletes only the photographs from that attempt. Photographs are re-encoded to WebP. The original file and its metadata are not stored. Anonymous requests cannot read them. A signed-in administrator reads them through `/api/admin/consultations/{id}/photos/{photoId}`.

The customer receives a reference after the record is stored. Email is attempted afterwards. The existing worker at `/api/internal/kitchen-notifications` claims consultation and kitchen jobs in turn, at most three jobs per run, so one busy queue cannot take every slot. Retries remain 1 minute, 5 minutes, 30 minutes, and 2 hours. The admin list shows pending, retry scheduled, failed, or accepted by the email provider. Acceptance means Resend queued the message. It does not prove the inbox received it.

Rate limits for `/api/enquiry` use the `consultation:` key. Kitchen quotations keep the `enquiry:` key. Admin sign-in keeps `kitchen-admin:`. The same administrator session opens General consultations and Kitchen enquiries. The lists are separate. Both use the statuses New, In review, and Closed. A record has a schema version, lead source, service category, landing path, lead status, follow-up history, notification status, and an empty quotation reference. That is the shape a later CRM can read. This release does not add a CRM, a sales pipeline, or WhatsApp automation.

## Retention and deletion

There is no automatic deletion. Keep a consultation and its photographs while the project is being quoted and for the studio’s normal client-record period. Review records that are still open after 24 months.

To delete one consultation, sign in to the dashboard and copy the reference and photo pathnames first. In the enquiry Redis database, delete only the keys for that enquiry under `outdoor-haus:consultation:v1:`: `enquiry:{id}`, `notification:{id}`, the matching `submission:` and `reference:` keys, and the id from the `enquiries` and `notifications` sorted sets. In the private Blob store, delete only the pathnames under `consultations/{id}/`. Do not delete `outdoor-haus:kitchen:v1:` keys or `kitchen-enquiries/` objects while removing a consultation. Do not delete the Journal store.

## Migration

Do this only after you approve a production change. Leave `CONSULTATION_STORAGE_ENABLED` unset on production until then. The contact form continues to send email.

1. Confirm the kitchen Redis database has eviction off and backups enabled, and that the Blob store is private. Consultations share those two services. They do not need a second database or a second Blob store.
2. On staging, set `CONSULTATION_STORAGE_ENABLED` to exactly `true` together with `KITCHEN_REDIS_REST_URL`, `KITCHEN_REDIS_REST_TOKEN`, and `KITCHEN_BLOB_READ_WRITE_TOKEN_STORE_ID`. The store must be connected with Vercel OIDC. Do not set an enquiry read-write token or `BLOB_STORE_ID`. Use staging-only values.
3. Submit a synthetic consultation with a non-sensitive photograph. Confirm the reference appears, the admin list shows it, an anonymous photo request fails, and a signed-in request opens the photograph. Repeat one request and confirm it does not create a second record.
4. Stop the email provider or use a bad recipient in a staging-only test and confirm the record remains with a failed or retrying notification. Restore delivery and confirm the worker sends it once.
5. After that check passes, set the same flag and the same shared credential names on production. From that moment, a storage failure must not be patched by turning the flag off in the middle of a request. Customers who received an error still have their form entries and can submit again.

## Rollback

Setting `CONSULTATION_STORAGE_ENABLED` to anything other than `true` returns the contact form to email-only on the next deployment. Records already saved stay in Redis and Blob and remain visible to a signed-in administrator while the credentials are still present. Rollback does not delete those records. Do not point the kitchen credentials at the Journal database as part of a rollback.

If the flag is on and the credentials are wrong, fix the credentials. Do not expect the form to send email until the flag is deliberately turned off in a new deployment.

## Staging worker

Vercel Cron jobs run on the production deployment only. A Pro custom environment named `staging` does not run the `crons` entry in `vercel.json` by itself. The included custom environment does not change that.

Until a schedule is enabled for that environment, call the existing worker directly during a staging test:

`POST /api/internal/kitchen-notifications`

Send `Authorization: Bearer` with the staging value of `KITCHEN_NOTIFICATION_WORKER_SECRET` or `CRON_SECRET`. Use a staging secret, not the production secret. The response is a processed count and contains no customer details. Redact the Authorization header in logs.

Vercel Schedules can run in a custom environment, but a new static schedule there starts inactive. Enabling one is a separate change: replace the legacy cron after approval, deploy, then run `vercel schedules enable` for the `staging` environment only. Do not enable that production schedule as part of creating staging. A manual authenticated call is enough to prove recovery before then.

## Environment variables

No secret values belong in chat or in git.

### Existing production variables

These already belong on the live project. Do not rename them for consultations.

- `RESEND_API_KEY`, `ENQUIRY_FROM_EMAIL`, `ENQUIRY_TO_EMAIL`
- `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` for rate limiting only
- `NEXT_PUBLIC_GA_MEASUREMENT_ID`
- Journal OAuth, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, and `JOURNAL_ADMIN_GITHUB_IDS`. That allow-list is also the sign-in for Kitchen Enquiries and General Consultations. Leave any existing `KITCHEN_ADMIN_TOKEN` in place; the application no longer reads it.
- `BLOB_READ_WRITE_TOKEN` for production and Preview Journal photographs, and the Journal Redis variables

### New staging variables

Set these on the protected `staging` custom environment only. Generate new random values. Do not copy production secrets into chat.

- `KITCHEN_REDIS_REST_URL` and `KITCHEN_REDIS_REST_TOKEN` for a staging enquiry database, or the approved shared staging database
- `KITCHEN_BLOB_READ_WRITE_TOKEN_STORE_ID` for the private enquiry Blob store. Vercel injects the OIDC token. `KITCHEN_BLOB_READ_WRITE_TOKEN_WEBHOOK_PUBLIC_KEY` is unused.
- `JOURNAL_BLOB_READ_WRITE_TOKEN_STORE_ID` for the private staging Journal Blob store. Staging Journal media uses that store ID with OIDC and does not fall back to `BLOB_READ_WRITE_TOKEN`. Do not set `BLOB_STORE_ID`.
- `KITCHEN_NOTIFICATION_WORKER_SECRET` and `CRON_SECRET`, each at least 32 characters and different from each other
- `CONSULTATION_STORAGE_ENABLED=true` only while the three store credentials above are valid
- Staging Resend key and inbox: `RESEND_API_KEY`, `ENQUIRY_FROM_EMAIL`, `ENQUIRY_TO_EMAIL`
- `RATELIMIT_KV_REST_API_URL` and `RATELIMIT_KV_REST_API_TOKEN` for the staging rate-limit database. Do not alias them to `UPSTASH_REDIS_REST_URL` or `JOURNAL_PREVIEW_REDIS_URL`. Leave the read-only token and `redis://` URLs unused.

### Future production variables

Add these only when production persistence is approved. Leave the consultation flag unset until that deployment.

- `KITCHEN_REDIS_REST_URL`, `KITCHEN_REDIS_REST_TOKEN`, and `KITCHEN_BLOB_READ_WRITE_TOKEN_STORE_ID` if kitchen storage is not already set. OIDC is injected by Vercel. Do not set `BLOB_STORE_ID`.
- `KITCHEN_NOTIFICATION_WORKER_SECRET`, `CRON_SECRET`
- `CONSULTATION_STORAGE_ENABLED=true` after the staging check

### Feature flags

- `KITCHEN_COLLECTION_ENABLED`: public Kitchen Collection. Leave unset on production.
- `CONSULTATION_STORAGE_ENABLED`: durable consultations. Leave unset on production. Independent of the collection flag.

### Shared infrastructure credentials

`KITCHEN_REDIS_REST_URL`, `KITCHEN_REDIS_REST_TOKEN`, and `KITCHEN_BLOB_READ_WRITE_TOKEN_STORE_ID` are shared by kitchen quotations and consultations. The key prefix and Blob directory keep the records apart. Hosted Blob calls authenticate with Vercel OIDC for that store ID. Production rate limiting remains `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`. Staging rate limiting remains `RATELIMIT_KV_REST_API_URL` and `RATELIMIT_KV_REST_API_TOKEN`. Production and Preview Journal photographs use `BLOB_READ_WRITE_TOKEN`. Staging Journal photographs use `JOURNAL_BLOB_READ_WRITE_TOKEN_STORE_ID` with OIDC. Do not set `BLOB_STORE_ID`.

## Cost

The Outdoor Haus Vercel team is already on Pro at $20 per month. One custom environment is included and does not add a subscription. Consultations do not add a second Redis plan, Blob plan, or cron. The extra cost is the Redis commands and private Blob storage for consultation volume on the enquiry database already proposed for kitchens, about $1 or less at launch volume, plus the existing Redis plan if that database is new. Public rates were checked on 13 December 2026 and exclude tax.
