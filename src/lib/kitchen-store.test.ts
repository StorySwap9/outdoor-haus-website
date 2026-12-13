import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { KitchenEnquiryInput } from "@/lib/kitchen-enquiry-schema";
import { kitchenSaveCommand } from "@/lib/kitchen-store-redis";
import {
  createKitchenTestEnv,
  getKitchenEnquiry,
  kitchenStorageMode,
  readKitchenPhoto,
  saveKitchenEnquiry,
  updateKitchenEnquiry,
} from "@/lib/kitchen-store";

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

const directories: string[] = [];

afterEach(() => {
  for (const directory of directories) fs.rmSync(directory, { recursive: true, force: true });
  directories.length = 0;
});

describe("kitchen enquiry store", () => {
  it("keeps the configuration, photograph and follow-up with the lead", async () => {
    const env = createKitchenTestEnv();
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
    const saved = await saveKitchenEnquiry(enquiry, [{ bytes: png, contentType: "image/png" }], env, {
      key: "11111111-1111-4111-8111-111111111111",
      fingerprint: "a".repeat(64),
      landingPath: "/outdoor-kitchens/entertainer",
    });
    await saveKitchenEnquiry(enquiry, [], env);
    const record = await getKitchenEnquiry(saved.id, env);
    expect(record?.category).toBe("outdoor-kitchen-collection");
    expect(record?.leadSource).toBe("outdoor-kitchen-collection");
    expect(record?.attribution.landingPath).toBe("/outdoor-kitchens/entertainer");
    expect(record?.quotationReference).toBeNull();
    expect(record?.schemaVersion).toBe(1);
    expect(record?.modelCode).toBe("OH–K03");
    expect(record?.cabinetFinish).toBe("desert-sand");
    expect(record?.orientation).toBe("standard");
    expect(record?.modifications).toEqual(["Additional drawers", "Request a mirrored layout"]);
    expect(record?.photos).toHaveLength(1);
    expect((await readKitchenPhoto(saved.id, record?.photos[0].id ?? "", env))?.bytes.byteLength).toBeGreaterThan(0);
    await updateKitchenEnquiry(saved.id, { status: "in_review", notes: "Call after 4." }, env);
    const updated = await getKitchenEnquiry(saved.id, env);
    expect(updated?.notes).toBe("Call after 4.");
    expect(updated?.status).toBe("in_review");
    expect(updated?.followUps).toEqual([
      expect.objectContaining({ status: "in_review", notes: "Call after 4." }),
    ]);
  });

  it("refuses Vercel disk storage and does not create a sqlite file", async () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), "oh-kitchen-"));
    directories.push(directory);
    const env = { NODE_ENV: "production", VERCEL: "1", KITCHEN_ENQUIRY_DATA_DIR: directory } as NodeJS.ProcessEnv;
    expect(kitchenStorageMode(env)).toBe("unconfigured");
    await expect(saveKitchenEnquiry(enquiry, [], env)).rejects.toThrow("persistent_kitchen_storage_required");
    expect(fs.existsSync(path.join(directory, "enquiries.sqlite"))).toBe(false);
  });

  it("sends a kitchen save as one Redis script", () => {
    const command = kitchenSaveCommand(["prefix", "key", "fingerprint", "{}", "[]", "{}", "0"]);
    expect(command[0]).toBe("EVAL");
    expect(command[2]).toBe("0");
    expect(command[1]).toContain('SET", prefix .. "submission:"');
    expect(command[1]).toContain('"NX"');
    expect(command.slice(3)).toEqual(["prefix", "key", "fingerprint", "{}", "[]", "{}", "0"]);
  });
});
