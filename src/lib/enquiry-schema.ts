import { z } from "zod";

export const serviceOptions = [
  "Full Outdoor Transformation",
  "Outdoor Kitchen & BBQ",
  "Pergola & Shading",
  "Landscaping & Hardscaping",
  "Outdoor Features",
  "Other",
] as const;

export const budgetOptions = [
  "Not sure yet",
  "Under 15,000 AED",
  "15,000–30,000 AED",
  "30,000–60,000 AED",
  "60,000–100,000 AED",
  "100,000+ AED",
] as const;

export const timelineOptions = [
  "As soon as possible",
  "Within 1 month",
  "1–3 months",
  "3–6 months",
  "Flexible",
] as const;

const singleLineControl = /[\u0000-\u001F\u007F]/;
const multilineControl = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;

function optionalChoice<const T extends readonly [string, ...string[]]>(options: T) {
  return z.union([z.literal(""), z.enum(options)]);
}

export const enquirySchema = z
  .strictObject({
    name: z
      .string()
      .trim()
      .min(2, "Enter your full name.")
      .max(80, "Use 80 characters or fewer.")
      .refine((value) => !singleLineControl.test(value), "Enter your full name."),
    phone: z
      .string()
      .trim()
      .min(8, "Enter a phone number with the country code.")
      .max(30, "Use 30 characters or fewer.")
      .refine((value) => {
        if (singleLineControl.test(value) || /[^\d+\s().-]/.test(value)) {
          return false;
        }
        const digits = value.replace(/\D/g, "");
        return digits.length >= 8 && digits.length <= 15;
      }, "Enter a phone number with the country code."),
    email: z
      .string()
      .trim()
      .min(3, "Enter a valid email address.")
      .max(254, "Use 254 characters or fewer.")
      .refine((value) => !singleLineControl.test(value), "Enter a valid email address.")
      .transform((value) => value.toLowerCase())
      .pipe(z.email("Enter a valid email address.")),
    location: z
      .string()
      .trim()
      .min(2, "Enter the project location in Dubai.")
      .max(120, "Use 120 characters or fewer.")
      .refine((value) => !singleLineControl.test(value), "Enter the project location in Dubai."),
    service: optionalChoice(serviceOptions).optional().default(""),
    budget: optionalChoice(budgetOptions).optional().default(""),
    timeline: optionalChoice(timelineOptions).optional().default(""),
    description: z
      .string()
      .trim()
      .max(2000, "Use 2,000 characters or fewer.")
      .refine((value) => !multilineControl.test(value), "Remove unsupported characters from the description.")
      .optional()
      .default(""),
    oh_hp: z.string().max(500).optional().default(""),
  });

export type Enquiry = z.infer<typeof enquirySchema>;

export function enquiryFieldErrors(error: z.ZodError): Record<string, string> {
  const fields: Record<string, string> = {};

  for (const issue of error.issues) {
    if (issue.code === "unrecognized_keys") {
      fields.form = "This enquiry contains unexpected information.";
      continue;
    }

    const key = issue.path[0];
    if (typeof key !== "string" || fields[key]) {
      continue;
    }
    fields[key] = issue.message;
  }

  if (Object.keys(fields).length === 0) {
    fields.form = "Check the enquiry and try again.";
  }

  return fields;
}

export function isHoneypotSubmission(input: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return false;
  }

  const value = (input as Record<string, unknown>).oh_hp;
  return typeof value === "string" && value.trim().length > 0;
}
