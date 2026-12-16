import { randomBytes } from "node:crypto";
import type { Enquiry } from "@/lib/enquiry-schema";
import type { LeadStatus } from "@/lib/enquiry-status";
import type { NewKitchenPhoto, StoredPhoto } from "@/lib/kitchen-record";

export const CONSULTATION_REDIS_PREFIX = "outdoor-haus:consultation:v1:";
export const CONSULTATION_CATEGORY = "general-consultation";
export const CONSULTATION_LEAD_SOURCE = "website-consultation";

export type ConsultationFollowUp = {
  at: string;
  status?: LeadStatus;
  notes?: string;
};

export type StoredConsultation = {
  schemaVersion: 1;
  id: string;
  reference: string;
  category: typeof CONSULTATION_CATEGORY;
  leadSource: typeof CONSULTATION_LEAD_SOURCE;
  service: string;
  attribution: { landingPath: string | null };
  quotationReference: string | null;
  followUps: ConsultationFollowUp[];
  createdAt: string;
  status: LeadStatus;
  name: string;
  phone: string;
  email: string;
  location: string;
  budget: string;
  timeline: string;
  description: string;
  notes: string;
  photos: StoredPhoto[];
  notificationStatus: "pending" | "retrying" | "failed" | "sent" | "unknown";
};

export type ConsultationSubmission = {
  key: string;
  fingerprint: string;
  landingPath?: string | null;
};

export function consultationLandingPath(value: string | null) {
  if (!value) return null;
  const path = value.trim();
  if (
    path.length > 180
    || !path.startsWith("/")
    || path.startsWith("//")
    || path.includes("\\")
    || path.includes("?")
    || path.includes("#")
    || path.includes("..")
  ) {
    return null;
  }
  return /^\/[A-Za-z0-9._~/-]*$/.test(path) ? path : null;
}

export function consultationReferenceFor(now: Date) {
  const year = String(now.getUTCFullYear()).slice(-2);
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  const day = String(now.getUTCDate()).padStart(2, "0");
  const suffix = randomBytes(2).toString("hex").toUpperCase();
  return `OHC-${year}${month}${day}-${suffix}`;
}

export function normalizeConsultation(value: StoredConsultation): StoredConsultation {
  return {
    ...value,
    schemaVersion: 1,
    category: CONSULTATION_CATEGORY,
    leadSource: CONSULTATION_LEAD_SOURCE,
    service: value.service ?? "",
    attribution: value.attribution ?? { landingPath: null },
    quotationReference: value.quotationReference ?? null,
    followUps: Array.isArray(value.followUps) ? value.followUps.slice(-100) : [],
    budget: value.budget ?? "",
    timeline: value.timeline ?? "",
    description: value.description ?? "",
    photos: Array.isArray(value.photos) ? value.photos : [],
    notes: value.notes ?? "",
    notificationStatus: value.notificationStatus ?? "unknown",
  };
}

export function buildConsultation(
  input: Enquiry,
  photos: StoredPhoto[],
  submission?: ConsultationSubmission,
): StoredConsultation {
  const now = new Date();
  return {
    schemaVersion: 1,
    id: "",
    reference: "",
    category: CONSULTATION_CATEGORY,
    leadSource: CONSULTATION_LEAD_SOURCE,
    service: input.service,
    attribution: { landingPath: submission?.landingPath ?? null },
    quotationReference: null,
    followUps: [],
    createdAt: now.toISOString(),
    status: "new",
    name: input.name,
    phone: input.phone,
    email: input.email,
    location: input.location,
    budget: input.budget,
    timeline: input.timeline,
    description: input.description,
    notes: "",
    photos,
    notificationStatus: submission ? "pending" : "unknown",
  };
}

export type { NewKitchenPhoto };
