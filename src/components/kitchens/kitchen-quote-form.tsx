"use client";

import { Children, cloneElement, isValidElement, useRef, useState, type FormEvent, type ReactElement, type ReactNode } from "react";
import { preferredContactMethods } from "@/content/kitchens";
import { kitchenWhatsAppHref, summarizeKitchen, type KitchenConfiguration } from "@/lib/kitchen-configuration";
import {
  kitchenEnquiryFieldErrors,
  kitchenEnquirySchema,
  MAX_KITCHEN_PHOTO_BYTES,
  MAX_KITCHEN_PHOTOS,
} from "@/lib/kitchen-enquiry-schema";
import { trackKitchenEvent } from "@/lib/analytics";

const inputClass =
  "mt-2 w-full border border-charcoal/20 bg-sand px-3 text-base text-charcoal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-charcoal aria-[invalid=true]:border-charcoal";

function messageFor(payload: { error?: string; detail?: string }) {
  if (payload.error === "not_configured" && payload.detail === "rate_limit") {
    return "Quotation requests are temporarily unavailable. Please try again shortly.";
  }
  if (payload.error === "not_configured") {
    return "Quotation requests are temporarily unavailable. Please try again shortly.";
  }
  if (payload.error === "rate_limited") {
    return "Too many enquiries were sent from this network. Please wait and try again.";
  }
  if (payload.error === "submission_conflict") {
    return "An earlier request was saved. Submit again if you want to send these updated details as a separate request.";
  }
  return "We could not send your quotation request. Please try again shortly.";
}

export function KitchenQuoteForm({ configuration }: { configuration: KitchenConfiguration }) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const [reference, setReference] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const submitting = useRef(false);
  const submissionKey = useRef<string | null>(null);
  const successRef = useRef<HTMLParagraphElement>(null);
  const whatsappHref = kitchenWhatsAppHref(summarizeKitchen(configuration));

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const modifications = data.getAll("modifications").filter((value): value is string => typeof value === "string");
    const parsed = kitchenEnquirySchema.safeParse({
      name: data.get("name"),
      phone: data.get("phone"),
      email: data.get("email"),
      location: data.get("location"),
      space: data.get("space"),
      requirements: data.get("requirements") ?? configuration.requirements,
      contactMethod: data.get("contactMethod"),
      model: configuration.model,
      cabinet: configuration.cabinet,
      countertop: configuration.countertop,
      equipment: configuration.equipment,
      orientation: configuration.orientation,
      modifications: modifications.length > 0 ? modifications : configuration.modifications,
      oh_hp: data.get("oh_hp") ?? "",
    });

    const files = data
      .getAll("photographs")
      .filter((value): value is File => value instanceof File && value.size > 0);
    const nextErrors = parsed.success ? {} : kitchenEnquiryFieldErrors(parsed.error);
    if (files.length > MAX_KITCHEN_PHOTOS) nextErrors.photographs = "Attach up to 4 photographs.";
    if (files.some((file) => file.size > MAX_KITCHEN_PHOTO_BYTES)) {
      nextErrors.photographs = "Each photograph must be 900 KB or smaller.";
    }
    if (!parsed.success || Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      setFormError(null);
      return;
    }

    setErrors({});
    setFormError(null);
    submitting.current = true;
    setPending(true);
    const body = new FormData();
    body.set("name", parsed.data.name);
    body.set("phone", parsed.data.phone);
    body.set("email", parsed.data.email);
    body.set("location", parsed.data.location);
    body.set("space", parsed.data.space);
    body.set("requirements", parsed.data.requirements);
    body.set("contactMethod", parsed.data.contactMethod);
    body.set("model", parsed.data.model);
    body.set("cabinet", parsed.data.cabinet);
    body.set("countertop", parsed.data.countertop);
    body.set("equipment", parsed.data.equipment);
    body.set("orientation", parsed.data.orientation);
    for (const item of parsed.data.modifications) body.append("modifications", item);
    body.set("oh_hp", parsed.data.oh_hp);
    body.set("landingPath", window.location.pathname);
    for (const file of files) body.append("photographs", file);

    try {
      submissionKey.current ??= crypto.randomUUID();
      const response = await fetch("/api/kitchen-enquiry", {
        method: "POST",
        headers: { "idempotency-key": submissionKey.current },
        body,
      });
      const payload = (await response.json()) as { ok?: boolean; error?: string; detail?: string; reference?: string; fields?: Record<string, string> };
      if (response.ok && payload.ok) {
        if (payload.reference) setReference(payload.reference);
        else setReference("");
        if (payload.reference) trackKitchenEvent("submit_kitchen_enquiry", {
          kitchen_model: parsed.data.model,
          cabinet_finish: parsed.data.cabinet,
          countertop_finish: parsed.data.countertop,
          equipment: parsed.data.equipment,
          orientation: parsed.data.orientation,
        });
        form.reset();
        requestAnimationFrame(() => successRef.current?.focus());
        return;
      }
      if (response.status === 409) submissionKey.current = null;
      if (payload.fields) {
        setErrors(payload.fields);
        requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      }
      setFormError(messageFor(payload));
    } catch {
      setFormError("We could not send your quotation request. Please try again shortly.");
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  if (reference !== null) {
    return (
      <div className="border border-charcoal/20 px-4 py-5">
        <p ref={successRef} tabIndex={-1} role="status" className="text-base leading-relaxed text-charcoal">
          Your outdoor kitchen starts here. Our team will review your configuration and contact you to discuss the next steps.
        </p>
        {reference && <p className="mt-2 text-sm">Reference {reference}</p>}
        {whatsappHref ? (
          <a
            href={whatsappHref}
            className="mt-6 inline-flex h-12 items-center border border-charcoal px-5 text-sm text-charcoal"
          >
            Continue on WhatsApp
          </a>
        ) : null}
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true">
        <label htmlFor="kitchen-hp">Website</label>
        <input id="kitchen-hp" name="oh_hp" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      {configuration.modifications.map((item) => (
        <input key={item} type="hidden" name="modifications" value={item} />
      ))}
      {formError ? (
        <p role="alert" className="mb-6 border border-charcoal px-4 py-4 text-base text-charcoal">
          {formError}
        </p>
      ) : null}
      <div className="grid gap-6 md:grid-cols-2">
        <Field id="kitchen-name" label="Full name" error={errors.name}>
          <input id="kitchen-name" name="name" autoComplete="name" required maxLength={80} aria-invalid={errors.name ? true : undefined} className={`${inputClass} h-12`} />
        </Field>
        <Field id="kitchen-phone" label="Mobile number" error={errors.phone}>
          <input id="kitchen-phone" name="phone" type="tel" autoComplete="tel" required maxLength={30} aria-invalid={errors.phone ? true : undefined} className={`${inputClass} h-12`} />
        </Field>
        <Field id="kitchen-email" label="Email" error={errors.email}>
          <input id="kitchen-email" name="email" type="email" autoComplete="email" required maxLength={254} aria-invalid={errors.email ? true : undefined} className={`${inputClass} h-12`} />
        </Field>
        <Field id="kitchen-location" label="Villa community or location" error={errors.location}>
          <input id="kitchen-location" name="location" autoComplete="address-level2" required maxLength={120} aria-invalid={errors.location ? true : undefined} className={`${inputClass} h-12`} />
        </Field>
        <Field id="kitchen-space" label="Available outdoor space dimensions" error={errors.space}>
          <input id="kitchen-space" name="space" required maxLength={120} aria-invalid={errors.space ? true : undefined} className={`${inputClass} h-12`} />
        </Field>
        <Field id="kitchen-contact" label="Preferred contact method" error={errors.contactMethod}>
          <select id="kitchen-contact" name="contactMethod" required defaultValue="" aria-invalid={errors.contactMethod ? true : undefined} className={`${inputClass} h-12`}>
            <option value="">Choose a method</option>
            {preferredContactMethods.map((method) => (
              <option key={method.id} value={method.id}>
                {method.label}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field id="kitchen-requirements" label="Additional requirements" error={errors.requirements}>
        <textarea
          id="kitchen-requirements"
          name="requirements"
          rows={5}
          maxLength={2000}
          defaultValue={configuration.requirements}
          aria-invalid={errors.requirements ? true : undefined}
          className={`${inputClass} py-3`}
        />
      </Field>
      <Field id="kitchen-photos" label="Site photographs" error={errors.photographs}>
        <input
          id="kitchen-photos"
          name="photographs"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          aria-describedby="kitchen-photos-hint"
          className="mt-2 block w-full text-base text-charcoal file:mr-4 file:h-11 file:border file:border-charcoal/20 file:bg-sand file:px-4 file:text-sm file:text-charcoal"
        />
        <span id="kitchen-photos-hint" className="mt-2 block text-sm leading-relaxed text-charcoal">
          Optional. Up to 4 JPEG, PNG, or WebP files, 900 KB each. Photographs are sent with the quotation and are not used for advertising.
        </span>
      </Field>
      <button
        type="submit"
        disabled={pending}
        className="mt-8 inline-flex h-12 items-center bg-charcoal px-6 text-sm tracking-wide text-sand disabled:opacity-60"
      >
        {pending ? "Sending…" : "Request a Quote"}
      </button>
    </form>
  );
}

function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: ReactNode;
}) {
  const errorId = error ? `${id}-error` : undefined;
  const control = Children.map(children, (child) =>
    isValidElement<{ "aria-describedby"?: string }>(child) && child.type !== "span"
    ? cloneElement(child as ReactElement<{ "aria-describedby"?: string; "aria-invalid"?: boolean }>, {
        "aria-invalid": error ? true : undefined,
        "aria-describedby": [child.props["aria-describedby"], errorId].filter(Boolean).join(" ") || undefined,
      })
    : child);

  return (
    <div className="mt-6">
      <label htmlFor={id} className="text-sm text-charcoal">
        {label}
      </label>
      {control}
      {error ? (
        <p id={errorId} className="mt-2 text-sm text-charcoal">
          {error}
        </p>
      ) : null}
    </div>
  );
}
