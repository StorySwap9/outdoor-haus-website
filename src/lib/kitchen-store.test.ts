import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { KitchenEnquiryInput } from "@/lib/kitchen-enquiry-schema";
import { getKitchenEnquiry, saveKitchenEnquiry, updateKitchenEnquiry } from "@/lib/kitchen-store";

const directories: string[] = [];

afterEach(() => {
  for (const directory of directories) fs.rmSync(directory, { recursive: true, force: true });
  directories.length = 0;
});

const enquiry = {
  name: "Amina Hassan",
  phone: "+971 50 123 4567",
  email: "amina@example.com",
  location: "Arabian Ranches",
  space: "6 m by 4 m",
  requirements: "Leave room for a door on the left.",
  contactMethod: "whatsapp",
  model: "entertainer",
  cabinet: "desert-sand",
  countertop: "travertine",
  equipment: "reserve",
  orientation: "standard",
  modifications: ["additionalDrawers", "mirroredLayout"],
  oh_hp: "",
} satisfies KitchenEnquiryInput;

describe("kitchen enquiry store", () => {
  it("applies the migration once and keeps the configuration with the photograph", () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), "oh-kitchen-"));
    directories.push(directory);
    const env = { KITCHEN_ENQUIRY_DATA_DIR: directory } as NodeJS.ProcessEnv;
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
    const saved = saveKitchenEnquiry(enquiry, [{ bytes: png, contentType: "image/png" }], env);
    saveKitchenEnquiry(enquiry, [], env);
    const record = getKitchenEnquiry(saved.id, env);
    expect(record?.category).toBe("outdoor-kitchen-collection");
    expect(record?.modelCode).toBe("OH–K03");
    expect(record?.cabinetFinish).toBe("desert-sand");
    expect(record?.orientation).toBe("standard");
    expect(record?.modifications).toEqual(["Additional drawers", "Request a mirrored layout"]);
    expect(record?.photos).toHaveLength(1);
    expect(fs.statSync(path.join(directory, "enquiries.sqlite")).mode & 0o777).toBe(0o600);
    updateKitchenEnquiry(saved.id, { status: "in_review", notes: "Call after 4." }, env);
    expect(getKitchenEnquiry(saved.id, env)?.notes).toBe("Call after 4.");
    expect(getKitchenEnquiry(saved.id, env)?.status).toBe("in_review");
  });
});
