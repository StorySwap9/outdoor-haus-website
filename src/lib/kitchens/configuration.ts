import { z } from "zod";
import { enquirySchema } from "@/lib/enquiry-schema";
import {
  cabinetIds, cabinets, catalog, countertopIds, countertops, dimensions, equipment, equipmentIds,
  modelIds, modifications, orientationIds, orientations, type ModelId,
} from "./catalog";

const requirements = z.string().trim().max(1000).regex(/^[^\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]*$/);
export const configurationSchema = z.strictObject({
  model: z.enum(modelIds),
  cabinet: z.enum(cabinetIds),
  countertop: z.enum(countertopIds),
  equipment: z.enum(equipmentIds),
  orientation: z.enum(orientationIds),
  accessories: z.array(z.string().max(100)).max(5),
  modifications: z.array(z.enum(modifications)).max(modifications.length),
  requirements,
}).refine((value) => catalog[value.model].available &&
  value.accessories.every((item) => catalog[value.model].accessories.includes(item)) &&
  new Set(value.accessories).size === value.accessories.length &&
  new Set(value.modifications).size === value.modifications.length, "Check the model and requested options.");

export type Configuration = z.infer<typeof configurationSchema>;
export function defaultConfiguration(model: ModelId = "essential"): Configuration {
  return { model, cabinet: "olive", countertop: "limestone", equipment: "standard", orientation: "standard",
    accessories: [], modifications: [], requirements: "" };
}

export const quoteSchema = enquirySchema.pick({ name: true, phone: true, email: true, location: true, description: true, oh_hp: true }).extend({
  requestId: z.uuid(),
  space: z.string().trim().min(2, "Enter your available outdoor space dimensions.").max(160)
    .regex(/^[^\u0000-\u001f\u007f]*$/),
  preferredContact: z.enum(["Phone", "Email", "WhatsApp"]),
  configuration: configurationSchema,
});
export type Quote = z.infer<typeof quoteSchema>;
export const photoLimit = 3;
export const photoBytes = 1_200_000;
export const photoTypes = ["image/jpeg", "image/png", "image/webp"];

export function configurationRows(value: Configuration) {
  const model = catalog[value.model];
  return [
    ["Model", `${model.name} · ${model.number}`],
    ["Nominal dimensions", dimensions(model)],
    ["Cabinet finish", cabinets[value.cabinet]],
    ["Countertop finish", countertops[value.countertop]],
    ["BBQ equipment", equipment[value.equipment]],
    ["Orientation", orientations[value.orientation]],
    ["Requested accessories", value.accessories.join(", ") || "None"],
    ["Requested modifications", value.modifications.join(", ") || "None"],
    ["Additional requirements", value.requirements || "None"],
  ] as const;
}
