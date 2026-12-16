# Kitchen Collection release operations

Keep `KITCHEN_COLLECTION_ENABLED` unset or false on production. A protected staging deployment may set it to exactly `true` after the dashboard steps in [Vercel storage](kitchen-vercel-storage.md). The collection flag controls public pages and submissions. Previously saved enquiries and scheduled notifications remain accessible through their authenticated paths.

## Storage and notifications

Kitchen enquiries use a dedicated Upstash Redis database and a separate private Vercel Blob store. The function filesystem is not used, and `KITCHEN_ENQUIRY_DATA_DIR` is ignored. Production and Vercel deployments fail closed until `KITCHEN_REDIS_REST_URL`, `KITCHEN_REDIS_REST_TOKEN`, and `KITCHEN_BLOB_READ_WRITE_TOKEN_STORE_ID` are set. Vercel supplies the OIDC token for that store. Do not add an enquiry read-write token, and do not set `BLOB_STORE_ID`. Do not point the enquiry Redis database or store ID at the Journal Redis database or the Journal Blob store. `BLOB_READ_WRITE_TOKEN` stays on the Journal store for production and ordinary Preview. Staging Journal photographs use `JOURNAL_BLOB_READ_WRITE_TOKEN_STORE_ID` with OIDC.

A confirmed quote is stored before email is attempted. The same submission key and the same details return the original reference. Changed details on that key are rejected. Photographs are private Blob objects and are served only through the signed-in admin route. The admin dashboard shows pending, failed with retry scheduled, failed with manual follow-up, or accepted by the email provider. Acceptance indicates Resend queued the email. It does not confirm inbox delivery. After the initial attempt, retries are due after 1 minute, 5 minutes, 30 minutes and 2 hours.

`vercel.json` schedules `GET /api/internal/kitchen-notifications` every minute. The Outdoor Haus team is already on Vercel Pro, so that production schedule can deploy. The same route also retries consultation notifications, alternating with kitchen jobs so one queue cannot take every slot. Vercel Cron runs on the production deployment only. A custom staging environment does not run it automatically. The staging check is an authenticated call to the same route, described in [consultation storage](consultation-storage.md). The endpoint accepts `Authorization: Bearer` with either `CRON_SECRET` or `KITCHEN_NOTIFICATION_WORKER_SECRET`, each at least 32 characters. The response is a processed count and contains no personal data. Request logs must redact the header. Alert on repeated worker failures and review unsuccessful delivery states in admin during launch.

Back up the Redis database from the Upstash console and restore that backup in staging before launch. Photographs remain in the private Blob store. Redeployment does not clear either store.

## Verify in the intended environment

1. Confirm the Vercel plan, private Blob store, Redis eviction setting, backup retention, and scheduler secret. Submit a synthetic quote with a non-sensitive photo on staging. Read it from a second request through the signed-in admin route. Repeat after a redeploy. Verify anonymous and mismatched photo requests fail. Restore a Redis backup into the staging database and read the same reference.
2. Confirm the kitchen Upstash database is not the Journal or rate-limit database. On staging, rate limiting uses `RATELIMIT_KV_REST_API_URL` and `RATELIMIT_KV_REST_API_TOKEN` only. Verify the enquiry rate limit and admin sign-in limiter still use the existing rate-limit keys.
3. Confirm the Resend sender domain is verified and mail is routed to the approved monitored inbox. Check success, a simulated transient failure and the scheduled retry. Allow the approved sender only and review access to emails containing uploaded photos.
4. Verify production Journal article and asset visibility, OAuth allowlisting, and sitemap behavior with the approved GitHub, Redis and Blob configuration.
5. Verify consent, revocation and conversion events in GA4 DebugView without exposing contact data. Keep all temporary test entries and photos out of production analytics and customer records.
