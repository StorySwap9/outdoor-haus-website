import { randomBytes } from "node:crypto";
import type { KitchenEnquiryInput } from "@/lib/kitchen-enquiry-schema";
import { contactMethodLabel } from "@/lib/kitchen-configuration";
import { getKitchenModel, modificationLabels, nominalDimensionCopy } from "@/content/kitchens";

export const KITCHEN_ENQUIRY_CATEGORY = "outdoor-kitchen-collection";
export const KITCHEN_LEAD_SOURCE = "outdoor-kitchen-collection";

export type KitchenEnquiryStatus = "new" | "in_review" | "closed";
export type KitchenNotificationStatus = "pending" | "retrying" | "failed" | "sent" | "unknown";

export class KitchenSubmissionConflict extends Error {}

export type StoredPhoto = {
  id: string;
  contentType: string;
  sizeBytes: number;
  pathname: string;
};

export type KitchenFollowUp = {
  at: string;
  status?: KitchenEnquiryStatus;
  notes?: string;
};

export type StoredKitchenEnquiry = {
  schemaVersion: 1;
  id: string;
  reference: string;
  category: typeof KITCHEN_ENQUIRY_CATEGORY;
  leadSource: typeof KITCHEN_LEAD_SOURCE;
  attribution: { landingPath: string | null };
  quotationReference: string | null;
  followUps: KitchenFollowUp[];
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

export type KitchenSubmission = {
  key: string;
  fingerprint: string;
  landingPath?: string | null;
};

export function kitchenLandingPath(value: string) {
  return /^\/outdoor-kitchens(?:\/[a-z0-9-]+)?$/.test(value) ? value : null;
}

export function referenceFor(now: Date) {
  const year = String(now.getUTCFullYear()).slice(-2);
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  const day = String(now.getUTCDate()).padStart(2, "0");
  const suffix = randomBytes(2).toString("hex").toUpperCase();
  return `OHK-${year}${month}${day}-${suffix}`;
}

export function normalizeKitchenEnquiry(value: StoredKitchenEnquiry): StoredKitchenEnquiry {
  return {
    ...value,
    schemaVersion: 1,
    category: KITCHEN_ENQUIRY_CATEGORY,
    leadSource: KITCHEN_LEAD_SOURCE,
    attribution: value.attribution ?? { landingPath: null },
    quotationReference: value.quotationReference ?? null,
    followUps: Array.isArray(value.followUps) ? value.followUps.slice(-100) : [],
    photos: Array.isArray(value.photos) ? value.photos : [],
    notes: value.notes ?? "",
    notificationStatus: value.notificationStatus ?? "unknown",
  };
}

export function buildKitchenEnquiry(
  input: KitchenEnquiryInput,
  photos: StoredPhoto[],
  submission?: KitchenSubmission,
): StoredKitchenEnquiry {
  const model = getKitchenModel(input.model);
  if (!model) throw new Error("unknown_model");
  const now = new Date();
  return {
    schemaVersion: 1,
    id: "",
    reference: "",
    category: KITCHEN_ENQUIRY_CATEGORY,
    leadSource: KITCHEN_LEAD_SOURCE,
    attribution: { landingPath: submission?.landingPath ?? null },
    quotationReference: null,
    followUps: [],
    createdAt: now.toISOString(),
    status: "new",
    name: input.name,
    phone: input.phone,
    email: input.email,
    location: input.location,
    space: input.space,
    requirements: input.requirements,
    contactMethod: contactMethodLabel(input.contactMethod),
    modelId: model.id,
    modelName: model.name,
    modelCode: model.code,
    dimensions: nominalDimensionCopy(model).primary,
    cabinetFinish: input.cabinet,
    countertopFinish: input.countertop,
    equipment: input.equipment,
    orientation: input.orientation,
    modifications: modificationLabels(input.modifications),
    notes: "",
    photos,
    notificationStatus: submission ? "pending" : "unknown",
  };
}
