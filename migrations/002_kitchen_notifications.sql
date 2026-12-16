-- Superseded on Vercel. Notification recovery now uses the Redis outbox and a scheduled worker.
ALTER TABLE kitchen_enquiry_photos ADD COLUMN image_bytes BLOB;

CREATE TABLE kitchen_enquiry_submissions (
  submission_key TEXT PRIMARY KEY,
  fingerprint TEXT NOT NULL,
  enquiry_id TEXT NOT NULL UNIQUE REFERENCES kitchen_enquiries(id)
);

CREATE TABLE kitchen_enquiry_notifications (
  enquiry_id TEXT PRIMARY KEY REFERENCES kitchen_enquiries(id),
  payload TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  attempts INTEGER NOT NULL DEFAULT 0,
  due_at INTEGER NOT NULL,
  first_attempt_at INTEGER,
  lease_token TEXT,
  provider_id TEXT
);

CREATE INDEX kitchen_notifications_due ON kitchen_enquiry_notifications(status, due_at);
