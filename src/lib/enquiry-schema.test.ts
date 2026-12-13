import { describe, expect, it } from "vitest";
import { contactPath, enquiryFieldErrors, enquirySchema, serviceForPath } from "@/lib/enquiry-schema";

const valid = {
  name: "Amina Hassan",
  phone: "+971 50 123 4567",
  email: "Amina@Example.com",
  location: "Arabian Ranches",
  service: "Pergola & Shading",
  budget: "30,000–60,000 AED",
  timeline: "1–3 months",
  description: "A shaded dining terrace.",
  oh_hp: "",
};

describe("enquirySchema", () => {
  it("accepts a complete enquiry and normalizes the email", () => {
    const parsed = enquirySchema.safeParse(valid);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.email).toBe("amina@example.com");
      expect(parsed.data.name).toBe("Amina Hassan");
    }
  });

  it("requires name, WhatsApp number, and location, and allows a blank email", () => {
    const parsed = enquirySchema.safeParse({
      ...valid,
      name: " ",
      phone: "123",
      email: "not-an-email",
      location: "",
    });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const fields = enquiryFieldErrors(parsed.error);
      expect(fields.name).toBeTruthy();
      expect(fields.phone).toBeTruthy();
      expect(fields.email).toBeTruthy();
      expect(fields.location).toBeTruthy();
    }

    const withoutEmail = enquirySchema.safeParse({
      name: "Amina Hassan",
      phone: "+971 50 123 4567",
      location: "Arabian Ranches",
    });
    expect(withoutEmail.success).toBe(true);
    if (withoutEmail.success) expect(withoutEmail.data.email).toBe("");
  });

  it("rejects unexpected fields and invalid choices", () => {
    const parsed = enquirySchema.safeParse({
      ...valid,
      service: "Completed project",
      extra: "nope",
    });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const fields = enquiryFieldErrors(parsed.error);
      expect(fields.form).toBe("This enquiry contains unexpected information.");
      expect(fields.service).toBeTruthy();
    }
  });

  it("enforces length limits", () => {
    const parsed = enquirySchema.safeParse({
      ...valid,
      name: "A".repeat(81),
      description: "word ".repeat(500),
    });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const fields = enquiryFieldErrors(parsed.error);
      expect(fields.name).toMatch(/80/);
      expect(fields.description).toMatch(/2,000/);
    }
  });

  it("carries a known service into the contact path", () => {
    expect(serviceForPath("/services/pergolas")).toBe("Pergola & Shading");
    expect(contactPath("Pergola & Shading")).toBe("/contact?service=Pergola%20%26%20Shading");
    expect(contactPath("Completed project")).toBe("/contact");
  });

  it("allows the optional choices to be blank", () => {
    const parsed = enquirySchema.safeParse({
      name: "Amina Hassan",
      phone: "0501234567",
      email: "amina@example.com",
      location: "Jumeirah",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.service).toBe("");
      expect(parsed.data.budget).toBe("");
      expect(parsed.data.timeline).toBe("");
      expect(parsed.data.description).toBe("");
    }
  });
});
