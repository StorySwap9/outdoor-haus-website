-- Superseded on Vercel. Kitchen enquiries now live in dedicated Upstash Redis.
-- This schema is kept so an old local snapshot can still be read by hand. Do not deploy it.
  id TEXT PRIMARY KEY,
  reference TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL,
  created_at TEXT NOT NULL,
  status TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  location TEXT NOT NULL,
  space_dimensions TEXT NOT NULL,
  additional_requirements TEXT NOT NULL,
  preferred_contact TEXT NOT NULL,
  model_id TEXT NOT NULL,
  model_name TEXT NOT NULL,
  model_code TEXT NOT NULL,
  dimensions TEXT NOT NULL,
  cabinet_finish TEXT NOT NULL,
  countertop_finish TEXT NOT NULL,
  equipment TEXT NOT NULL,
  orientation TEXT NOT NULL,
  modifications TEXT NOT NULL,
  internal_notes TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS kitchen_enquiry_photos (
  id TEXT PRIMARY KEY,
  enquiry_id TEXT NOT NULL,
  stored_name TEXT NOT NULL,
  content_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  FOREIGN KEY (enquiry_id) REFERENCES kitchen_enquiries (id)
);

CREATE INDEX IF NOT EXISTS kitchen_enquiries_created_at ON kitchen_enquiries (created_at DESC);
