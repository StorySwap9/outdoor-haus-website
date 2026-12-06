import { randomBytes, randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { getKitchenModel, modificationLabels, nominalDimensionCopy } from "@/content/kitchens";
import type { KitchenEnquiryInput } from "@/lib/kitchen-enquiry-schema";
import { contactMethodLabel, type KitchenConfiguration } from "@/lib/kitchen-configuration";

export const KITCHEN_ENQUIRY_CATEGORY = "outdoor-kitchen-collection";

export type KitchenEnquiryStatus = "new" | "in_review" | "closed";

export type KitchenNotificationStatus = "pending" | "retrying" | "failed" | "sent" | "unknown";

export class KitchenSubmissionConflict extends Error {}

export type StoredPhoto = {
  id: string;
  contentType: string;
  sizeBytes: number;
};

export type StoredKitchenEnquiry = {
  id: string;
  reference: string;
  category: typeof KITCHEN_ENQUIRY_CATEGORY;
  createdAt: string;
  status: KitchenEnquiryStatus;
  name: string;
  phone: string;
  email: string;
  location: string;
  space: string;
  requirements: string;
  contactMethod: string;
  modelId: string;
  modelName: string;
  modelCode: string;
  dimensions: string;
  cabinetFinish: string;
  countertopFinish: string;
  equipment: string;
  orientation: string;
  modifications: string[];
  notes: string;
  photos: StoredPhoto[];
  notificationStatus: KitchenNotificationStatus;
};

export type NewKitchenPhoto = {
  bytes: Uint8Array;
  contentType: "image/jpeg" | "image/png" | "image/webp";
};

const extensionFor = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
} as const;

function dataDirectory(env: NodeJS.ProcessEnv = process.env) {
  const configured = env.KITCHEN_ENQUIRY_DATA_DIR?.trim();
  if (env.NODE_ENV === "production" && (!configured || !path.isAbsolute(configured) || env.VERCEL === "1")) {
    throw new Error("persistent_kitchen_storage_required");
  }
  if (configured) {
    const directory = path.resolve(configured);
    const publicRoot = path.resolve("public");
    if (directory === publicRoot || directory.startsWith(publicRoot + path.sep)) {
      throw new Error("private_kitchen_storage_required");
    }
    return directory;
  }
  return path.join(process.cwd(), "data", "kitchen-enquiries");
}

const migrations = ["001_kitchen_enquiries", "002_kitchen_notifications"];

export function openKitchenDatabase(directory = dataDirectory()) {
  fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
  const databasePath = path.join(directory, "enquiries.sqlite");
  fs.closeSync(fs.openSync(databasePath, "a", 0o600));
  const database = new DatabaseSync(databasePath);
  try {
    database.exec("PRAGMA busy_timeout = 5000; PRAGMA foreign_keys = ON");
    database.exec("BEGIN IMMEDIATE");
    database.exec("CREATE TABLE IF NOT EXISTS schema_migrations (id TEXT PRIMARY KEY, applied_at TEXT NOT NULL)");
    const applied = database.prepare("SELECT id FROM schema_migrations WHERE id = ?");
    const record = database.prepare("INSERT INTO schema_migrations (id, applied_at) VALUES (?, ?)");
    for (const migration of migrations) {
      if (applied.get(migration)) continue;
      const file = path.join(process.cwd(), "migrations", `${migration}.sql`);
      database.exec(fs.readFileSync(file, "utf8"));
      record.run(migration, new Date().toISOString());
    }
    database.exec("COMMIT");
    return { database, directory };
  } catch (error) {
    database.close();
    throw error;
  }
}

function referenceFor(now: Date) {
  const year = String(now.getUTCFullYear()).slice(-2);
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  const day = String(now.getUTCDate()).padStart(2, "0");
  const suffix = randomBytes(2).toString("hex").toUpperCase();
  return `OHK-${year}${month}${day}-${suffix}`;
}

function rowToEnquiry(row: Record<string, unknown>, photos: StoredPhoto[]): StoredKitchenEnquiry {
  const modifications = JSON.parse(String(row.modifications)) as unknown;
  return {
    id: String(row.id),
    reference: String(row.reference),
    category: KITCHEN_ENQUIRY_CATEGORY,
    createdAt: String(row.created_at),
    status: String(row.status) as KitchenEnquiryStatus,
    name: String(row.customer_name),
    phone: String(row.phone),
    email: String(row.email),
    location: String(row.location),
    space: String(row.space_dimensions),
    requirements: String(row.additional_requirements),
    contactMethod: String(row.preferred_contact),
    modelId: String(row.model_id),
    modelName: String(row.model_name),
    modelCode: String(row.model_code),
    dimensions: String(row.dimensions),
    cabinetFinish: String(row.cabinet_finish),
    countertopFinish: String(row.countertop_finish),
    equipment: String(row.equipment),
    orientation: String(row.orientation),
    modifications: Array.isArray(modifications) ? modifications.map(String) : [],
    notes: String(row.internal_notes ?? ""),
    photos,
    notificationStatus: (row.notification_status ?? "unknown") as KitchenNotificationStatus,
  };
}

function photosFor(database: DatabaseSync, enquiryId: string): StoredPhoto[] {
  const rows = database
    .prepare(
      "SELECT id, content_type, size_bytes FROM kitchen_enquiry_photos WHERE enquiry_id = ? ORDER BY id",
    )
    .all(enquiryId) as Record<string, unknown>[];
  return rows.map((row) => ({
    id: String(row.id),
    contentType: String(row.content_type),
    sizeBytes: Number(row.size_bytes),
  }));
}

export function configurationFromEnquiry(input: KitchenEnquiryInput): KitchenConfiguration {
  return {
    model: input.model,
    cabinet: input.cabinet,
    countertop: input.countertop,
    equipment: input.equipment,
    orientation: input.orientation,
    modifications: input.modifications,
    requirements: input.requirements,
  };
}

export function saveKitchenEnquiry(
  input: KitchenEnquiryInput,
  photos: NewKitchenPhoto[],
  env: NodeJS.ProcessEnv = process.env,
  submission?: { key: string; fingerprint: string },
) {
  const model = getKitchenModel(input.model);
  if (!model) throw new Error("unknown_model");
  const { database } = openKitchenDatabase(dataDirectory(env));
  const id = randomUUID();
  const now = new Date();
  const summary = nominalDimensionCopy(model);
  const labels = modificationLabels(input.modifications);
  let reference = referenceFor(now);
  const insert = database.prepare(
    `INSERT INTO kitchen_enquiries (
      id, reference, category, created_at, status, customer_name, phone, email, location,
      space_dimensions, additional_requirements, preferred_contact, model_id, model_name,
      model_code, dimensions, cabinet_finish, countertop_finish, equipment, orientation,
      modifications, internal_notes
    ) VALUES (?, ?, ?, ?, 'new', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '')`,
  );

  try {
    database.exec("BEGIN IMMEDIATE");
    if (submission) {
      const previous = database.prepare(
        `SELECT e.id, e.reference, s.fingerprint FROM kitchen_enquiry_submissions s
         JOIN kitchen_enquiries e ON e.id = s.enquiry_id WHERE s.submission_key = ?`,
      ).get(submission.key);
      if (previous) {
        if (previous.fingerprint !== submission.fingerprint) throw new KitchenSubmissionConflict();
        database.exec("COMMIT");
        return { id: String(previous.id), reference: String(previous.reference) };
      }
    }
    for (let attempt = 0; attempt < 5; attempt += 1) {
      try {
        insert.run(
          id,
          reference,
          KITCHEN_ENQUIRY_CATEGORY,
          now.toISOString(),
          input.name,
          input.phone,
          input.email,
          input.location,
          input.space,
          input.requirements,
          contactMethodLabel(input.contactMethod),
          model.id,
          model.name,
          model.code,
          summary.primary,
          input.cabinet,
          input.countertop,
          input.equipment,
          input.orientation,
          JSON.stringify(labels),
        );
        break;
      } catch (error) {
        const message = error instanceof Error ? error.message : "";
        if (!message.includes("UNIQUE") || attempt === 4) throw error;
        reference = referenceFor(now);
      }
    }

    const insertPhoto = database.prepare(
      `INSERT INTO kitchen_enquiry_photos (id, enquiry_id, stored_name, content_type, size_bytes, image_bytes)
       VALUES (?, ?, ?, ?, ?, ?)`,
    );
    for (const photo of photos) {
      const photoId = randomUUID();
      insertPhoto.run(photoId, id, `${photoId}.${extensionFor[photo.contentType]}`,
        photo.contentType, photo.bytes.byteLength, photo.bytes);
    }
    if (submission) {
      database.prepare("INSERT INTO kitchen_enquiry_submissions VALUES (?, ?, ?)")
        .run(submission.key, submission.fingerprint, id);
      database.prepare("INSERT INTO kitchen_enquiry_notifications (enquiry_id, payload, due_at) VALUES (?, ?, ?)")
        .run(id, JSON.stringify(input), now.getTime());
    }
    database.exec("COMMIT");
    return { id, reference };
  } finally {
    database.close();
  }
}

const enquirySelect = `SELECT e.*, n.status AS notification_status FROM kitchen_enquiries e
  LEFT JOIN kitchen_enquiry_notifications n ON n.enquiry_id = e.id`;

export function listKitchenEnquiries(env: NodeJS.ProcessEnv = process.env) {
  const { database } = openKitchenDatabase(dataDirectory(env));
  try {
    const rows = database
      .prepare(`${enquirySelect} ORDER BY e.created_at DESC`)
      .all() as Record<string, unknown>[];
    return rows.map((row) => rowToEnquiry(row, photosFor(database, String(row.id))));
  } finally {
    database.close();
  }
}

export function getKitchenEnquiry(id: string, env: NodeJS.ProcessEnv = process.env) {
  const { database } = openKitchenDatabase(dataDirectory(env));
  try {
    const row = database.prepare(`${enquirySelect} WHERE e.id = ?`).get(id) as
      | Record<string, unknown>
      | undefined;
    if (!row) return null;
    return rowToEnquiry(row, photosFor(database, id));
  } finally {
    database.close();
  }
}

export function updateKitchenEnquiry(
  id: string,
  update: { status?: KitchenEnquiryStatus; notes?: string },
  env: NodeJS.ProcessEnv = process.env,
) {
  const { database } = openKitchenDatabase(dataDirectory(env));
  try {
    if (update.status) {
      database.prepare("UPDATE kitchen_enquiries SET status = ? WHERE id = ?").run(update.status, id);
    }
    if (update.notes !== undefined) {
      database.prepare("UPDATE kitchen_enquiries SET internal_notes = ? WHERE id = ?").run(update.notes, id);
    }
  } finally {
    database.close();
  }
}

export function readKitchenPhoto(enquiryId: string, photoId: string, env: NodeJS.ProcessEnv = process.env) {
  const { database, directory } = openKitchenDatabase(dataDirectory(env));
  try {
    const row = database
      .prepare(
        "SELECT stored_name, content_type, image_bytes FROM kitchen_enquiry_photos WHERE id = ? AND enquiry_id = ?",
      )
      .get(photoId, enquiryId) as Record<string, unknown> | undefined;
    if (!row) return null;
    if (row.image_bytes instanceof Uint8Array) {
      return { bytes: row.image_bytes, contentType: String(row.content_type) };
    }
    const storedName = path.basename(String(row.stored_name));
    const filePath = path.join(directory, "photos", storedName);
    if (!filePath.startsWith(path.join(directory, "photos"))) return null;
    if (!fs.existsSync(filePath)) return null;
    return {
      bytes: fs.readFileSync(filePath),
      contentType: String(row.content_type),
    };
  } finally {
    database.close();
  }
}
