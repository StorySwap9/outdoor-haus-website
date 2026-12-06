import { z } from "zod";
import { standardKitchenLayout } from "@/lib/kitchen-configuration";
import {
  cabinetFinishIds,
  contactMethodIds,
  countertopFinishIds,
  equipmentIds,
  kitchenModelIds,
  modificationIds,
  orientationIds,
} from "@/content/kitchens";

const singleLineControl = /[\u0000-\u001F\u007F]/;
const multilineControl = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;

export const MAX_KITCHEN_PHOTOS = 4;
export const MAX_KITCHEN_PHOTO_BYTES = 900_000;

export const kitchenEnquirySchema = z.strictObject({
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
      if (singleLineControl.test(value) || /[^\d+\s().-]/.test(value)) return false;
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
    .min(2, "Enter the villa community or location.")
    .max(120, "Use 120 characters or fewer.")
    .refine((value) => !singleLineControl.test(value), "Enter the villa community or location."),
  space: z
    .string()
    .trim()
    .min(2, "Enter the available outdoor space.")
    .max(120, "Use 120 characters or fewer.")
    .refine((value) => !singleLineControl.test(value), "Enter the available outdoor space."),
  requirements: z
    .string()
    .trim()
    .max(2000, "Use 2,000 characters or fewer.")
    .refine((value) => !multilineControl.test(value), "Remove unsupported characters from the requirements.")
    .optional()
    .default(""),
  contactMethod: z.enum(contactMethodIds, { error: "Choose how Outdoor Haus should reply." }),
  model: z.enum(kitchenModelIds),
  cabinet: z.enum(cabinetFinishIds),
  countertop: z.enum(countertopFinishIds),
  equipment: z.enum(equipmentIds),
  orientation: z.enum(orientationIds),
  modifications: z.array(z.enum(modificationIds)).max(modificationIds.length).optional().default([]),
  oh_hp: z.string().max(500).optional().default(""),
}).transform((input) => ({ ...input, ...standardKitchenLayout(input.orientation, input.modifications) }));

export type KitchenEnquiryInput = z.infer<typeof kitchenEnquirySchema>;

export function kitchenEnquiryFieldErrors(error: z.ZodError): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    if (issue.code === "unrecognized_keys") {
      fields.form = "This enquiry contains unexpected information.";
      continue;
    }
    const key = issue.path[0];
    if (typeof key !== "string" || fields[key]) continue;
    fields[key] = issue.message;
  }
  if (Object.keys(fields).length === 0) fields.form = "Check the enquiry and try again.";
  return fields;
}

export function sniffImageType(bytes: Uint8Array) {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg" as const;
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png" as const;
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp" as const;
  }
  return null;
}
