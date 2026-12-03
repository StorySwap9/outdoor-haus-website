"use client";

import { useRef, useState } from "react";
import { contact, whatsAppHrefFor } from "@/config/site";
import { trackGenerateLead, trackKitchen } from "@/lib/analytics";
import { enquiryFieldErrors } from "@/lib/enquiry-schema";
import { configurationRows, photoBytes, photoLimit, photoTypes, quoteSchema, type Configuration } from "@/lib/kitchens/configuration";
import { button, outline } from "./ui";

const fields = [
  { name: "name", label: "Customer name", type: "text", autoComplete: "name", maxLength: 80 },
  { name: "phone", label: "Mobile number", type: "tel", autoComplete: "tel", maxLength: 30 },
  { name: "email", label: "Email", type: "email", autoComplete: "email", maxLength: 254 },
  { name: "location", label: "Villa community or location", type: "text", maxLength: 120 },
  { name: "space", label: "Available outdoor space dimensions", type: "text", maxLength: 160 },
] as const;
const input = "mt-1 block min-h-11 w-full border border-charcoal/45 bg-sand px-3 py-2";
const photoError = "Choose up to three JPEG, PNG or WebP files, each 1.2 MB or smaller.";

export function QuoteForm({ configuration }: { configuration: Configuration }) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const locked = useRef(false);
  const attempt = useRef<{ id: string; fingerprint: string } | null>(null);
  const [confirmation, setConfirmation] = useState<{ reference: string; whatsapp: string | null }>();
  const feedback = useRef<HTMLDivElement>(null);

  function showErrors(next: Record<string, string>) {
    setErrors(next);
    requestAnimationFrame(() => feedback.current?.focus());
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (locked.current) return;
    const data = new FormData(event.currentTarget);
    const photos = data.getAll("photos").filter((item): item is File => typeof item !== "string" && item.size > 0);
    const fields = Object.fromEntries([...data].filter(([key]) => key !== "photos"));
    const fingerprint = JSON.stringify([fields, configuration, photos.map(({ name, size, lastModified }) => [name, size, lastModified])]);
    if (attempt.current?.fingerprint !== fingerprint) attempt.current = { id: crypto.randomUUID(), fingerprint };
    const parsed = quoteSchema.safeParse({ ...fields, configuration, requestId: attempt.current.id });
    if (!parsed.success) return showErrors(enquiryFieldErrors(parsed.error));
    if (photos.length > photoLimit || photos.some((file) => file.size > photoBytes || !photoTypes.includes(file.type))) {
      return showErrors({ photos: photoError });
    }
    const body = new FormData();
    body.set("quote", JSON.stringify(parsed.data));
    photos.forEach((photo) => body.append("photos", photo));

    locked.current = true;
    setPending(true);
    setErrors({});
    try {
      const response = await fetch("/api/enquiry", { method: "POST", body });
      const result = await response.json();
      if (!response.ok || !result.ok || typeof result.reference !== "string") {
        showErrors(result.fields ?? { form: response.status === 429
          ? "Please wait a few minutes before trying again."
          : response.status === 413 ? photoError : "We couldn’t send your enquiry. Please try again." });
        return;
      }
      const destination = whatsAppHrefFor(contact.whatsappNumber);
      const message = [`Hello Outdoor Haus, I submitted kitchen enquiry ${result.reference}.`, "",
        ...configurationRows(configuration).map(([label, value]) => `${label}: ${value}`)].join("\n");
      if (destination) {
        const url = new URL(destination);
        url.searchParams.set("text", message);
        setConfirmation({ reference: result.reference, whatsapp: url.href });
      } else setConfirmation({ reference: result.reference, whatsapp: null });
      trackKitchen("submit_kitchen_enquiry");
      trackGenerateLead();
      requestAnimationFrame(() => feedback.current?.focus());
    } catch {
      showErrors({ form: "We couldn’t send your enquiry. Check your connection and try again." });
    } finally {
      locked.current = false;
      setPending(false);
    }
  }

  return <section className="mt-8 border-t border-charcoal/20 pt-6" aria-labelledby="quotation">
    <h2 id="quotation" tabIndex={-1} className="font-serif text-4xl">Request a Quote</h2>
    {confirmation ? <div ref={feedback} tabIndex={-1} role="status" className="mt-4 space-y-3">
      <p>Thank you. Your enquiry <strong>{confirmation.reference}</strong> was received. Outdoor Haus will contact you using your preferred method.</p>
      {confirmation.whatsapp && <a className={outline} href={confirmation.whatsapp} target="_blank" rel="noopener noreferrer">Follow up on WhatsApp</a>}
    </div> : <form className="mt-4 space-y-4" onSubmit={submit}>
      {!!Object.keys(errors).length && <div ref={feedback} tabIndex={-1} role="alert" className="border border-[#84382b] p-3 text-[#84382b]">
        {Object.entries(errors).map(([key, message]) => <p key={key}>{key === "photos" ? "Site photographs. " : ""}{message}</p>)}
      </div>}
      {fields.map(({ label, ...field }) => <label key={field.name} className="block text-sm">{label}
        <input {...field} className={input} required aria-invalid={!!errors[field.name]} />
      </label>)}
      <label className="block text-sm">Preferred contact method
        <select className={input} name="preferredContact" defaultValue="" required>
          <option value="" disabled>Choose a contact method</option><option>Phone</option><option>Email</option><option>WhatsApp</option>
        </select>
      </label>
      <label className="block text-sm">Site photographs (optional)
        <input className={input} name="photos" type="file" accept={photoTypes.join(",")} multiple aria-describedby="photo-help" aria-invalid={!!errors.photos} />
      </label>
      <p className="text-sm" id="photo-help">Up to three JPEG, PNG or WebP files, 1.2 MB each.</p>
      <label className="block text-sm">Additional site requirements (optional)
        <textarea className={input} name="description" rows={3} maxLength={2000} />
      </label>
      <div hidden><label>Leave blank<input name="oh_hp" tabIndex={-1} autoComplete="off" /></label></div>
      <button className={button} disabled={pending}>{pending ? "Sending enquiry…" : "Submit enquiry"}</button>
    </form>}
  </section>;
}
