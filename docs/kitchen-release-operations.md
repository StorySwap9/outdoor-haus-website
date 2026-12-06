# Kitchen Collection release operations

Keep `KITCHEN_COLLECTION_ENABLED` unset or false pending approval. Use an isolated release-candidate environment, synthetic records and credentials supplied through the host secret manager. The collection flag controls public pages and submissions. Previously saved enquiries and scheduled notifications remain accessible through their authenticated paths.

## Storage and notifications

Use a private absolute `KITCHEN_ENQUIRY_DATA_DIR` on persistent storage with SQLite-compatible cross-process file locking. A single host with multiple serving processes and a persistent volume is compatible with the model tested locally. Independently hosted instances must use a storage architecture with proven shared locking and durability. Vercel Functions do not provide a persistent filesystem for this workflow. If that remains the intended production host, use a shared managed database and a private photo store before enabling the collection.

Migration 002 adds a submission-key index, a notification outbox and a photo BLOB column without rewriting existing enquiries. Existing photographs are still read from the private `photos` directory. Back up both the database (using a consistent SQLite snapshot) and the legacy photo directory before release. Protect and encrypt the storage and backup, and test restoration with the application's service user.

A confirmed quote was saved, even if email is delayed. The admin dashboard shows pending, failed with retry scheduled, failed with manual follow-up, or accepted by the email provider. Acceptance indicates Resend queued the email. It does not confirm inbox delivery. After the initial attempt, retries are due after 1 minute, 5 minutes, 30 minutes and 2 hours. An expired worker lease can be reclaimed. The stable provider key limits duplicate notifications while Resend retains it, and old uncertain attempts stop automatically. Follow up from the admin record if the notification fails permanently.

Configure a trusted scheduler to send `POST /api/internal/kitchen-notifications` with `Authorization: Bearer <KITCHEN_NOTIFICATION_WORKER_SECRET>` once a minute. Request logs and monitoring must redact the header. The endpoint returns a processed count and accepts no personal data. Alert on repeated worker failures and review unsuccessful delivery states in admin during launch. The worker also covers interruptions before the after-response attempt runs.

## Verify in the intended environment

1. Confirm Node 24, private volume ownership and mode, backup retention, and scheduler secret availability. Start two instances against the approved storage. Submit a synthetic quote with a non-sensitive photo to the first and read it from the other through the signed-in admin route. Repeat after replacing an instance and after a redeploy. Verify anonymous and mis-matched photo requests fail.
2. Confirm Upstash production endpoint and token are scoped to the intended database. Verify the enquiry rate limit and admin sign-in limiter use independent keys. Configure separate Journal preview Redis values if using Vercel Preview.
3. Confirm the Resend sender domain is verified and mail is routed to the approved monitored inbox. Check success, a simulated transient failure and the scheduled retry. Allow the approved sender only and review access to emails containing uploaded photos.
4. Verify production Journal article and asset visibility, OAuth allowlisting, and sitemap behavior with the approved GitHub, Redis and Blob configuration. Confirm legacy records are readable after migration.
5. Verify consent, revocation and conversion events in GA4 DebugView without exposing contact data. Keep all temporary test entries and photos out of production analytics and customer records.
