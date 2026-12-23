"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { trackGenerateLead } from "@/lib/analytics";
import {
  budgetOptions,
  enquiryFieldErrors,
  enquirySchema,
  serviceOptions,
  timelineOptions,
} from "@/lib/enquiry-schema";

type FieldErrors = Record<string, string>;

type FormStatus =
  | { state: "idle" }
  | { state: "submitting" }
  | { state: "success" }
  | { state: "error"; message: string };

const inputClass =
  "mt-2 w-full border border-charcoal/20 bg-sand px-3 text-base text-charcoal outline-none aria-[invalid=true]:border-charcoal";

function messageFor(payload: { error?: string; detail?: string }) {
  if (payload.error === "not_configured" && payload.detail === "rate_limit") {
    return "Our enquiry form is temporarily unavailable. Please contact us on WhatsApp.";
  }
  if (payload.error === "not_configured") {
    return "Our enquiry form is temporarily unavailable. Please contact us on WhatsApp.";
  }
  if (payload.error === "rate_limited") {
    return "Too many enquiries were sent from this network. Please wait and try again.";
  }
  if (payload.error === "too_large") {
    return "That enquiry is too long to send. Shorten the description and try again.";
  }
  return "We could not send your enquiry. Please try again shortly.";
}

export function EnquiryForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const successRef = useRef<HTMLParagraphElement>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<FormStatus>({ state: "idle" });

  useEffect(() => {
    if (status.state === "success") {
      successRef.current?.focus();
    }
    if (status.state === "error") {
      errorRef.current?.focus();
    }
  }, [status]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const payload = {
      name: String(data.get("name") ?? ""),
      phone: String(data.get("phone") ?? ""),
      email: String(data.get("email") ?? ""),
      location: String(data.get("location") ?? ""),
      service: String(data.get("service") ?? ""),
      budget: String(data.get("budget") ?? ""),
      timeline: String(data.get("timeline") ?? ""),
      description: String(data.get("description") ?? ""),
      oh_hp: String(data.get("oh_hp") ?? ""),
    };

    const parsed = enquirySchema.safeParse(payload);
    if (!parsed.success) {
      const fieldErrors = enquiryFieldErrors(parsed.error);
      setErrors(fieldErrors);
      setStatus({ state: "idle" });
      const firstInvalid = Object.keys(fieldErrors).find((key) => key !== "form");
      if (firstInvalid) {
        form.querySelector<HTMLElement>(`#${CSS.escape(firstInvalid)}`)?.focus();
      }
      return;
    }

    setErrors({});
    setStatus({ state: "submitting" });

    try {
      const response = await fetch("/api/enquiry", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = (await response.json()) as {
        ok?: boolean;
        error?: string;
        detail?: string;
        fields?: FieldErrors;
      };

      if (response.ok && body.ok) {
        form.reset();
        setStatus({ state: "success" });
        if (!payload.oh_hp) trackGenerateLead();
        return;
      }

      if (body.error === "validation" && body.fields) {
        setErrors(body.fields);
        setStatus({ state: "idle" });
        const firstInvalid = Object.keys(body.fields).find((key) => key !== "form");
        if (firstInvalid) {
          form.querySelector<HTMLElement>(`#${CSS.escape(firstInvalid)}`)?.focus();
        }
        return;
      }

      setStatus({ state: "error", message: messageFor(body) });
    } catch {
      setStatus({
        state: "error",
        message: "We could not send your enquiry. Please try again shortly.",
      });
    }
  }

  return (
    <form ref={formRef} className="relative" onSubmit={onSubmit} noValidate>
      <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true">
        <label htmlFor="oh_hp">Website</label>
        <input id="oh_hp" name="oh_hp" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      {status.state === "success" ? (
        <p
          ref={successRef}
          tabIndex={-1}
          role="status"
          className="mb-8 border border-charcoal/20 px-4 py-4 text-base leading-relaxed text-charcoal"
        >
          Thank you for contacting Outdoor Haus. We have received your enquiry and will get back to you by email.
        </p>
      ) : null}

      {status.state === "error" ? (
        <p
          ref={errorRef}
          tabIndex={-1}
          role="alert"
          className="mb-8 border border-charcoal px-4 py-4 text-base leading-relaxed text-charcoal"
        >
          {status.message}
        </p>
      ) : null}

      {errors.form ? (
        <p role="alert" className="mb-8 text-base text-charcoal">
          {errors.form}
        </p>
      ) : null}

      <div className="grid gap-6 md:grid-cols-2">
        <Field id="name" label="Full name" required error={errors.name}>
          <input
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            required
            maxLength={80}
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? "name-error" : undefined}
            className={`${inputClass} h-12`}
          />
        </Field>
        <Field id="phone" label="Phone" required error={errors.phone}>
          <input
            id="phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            required
            maxLength={30}
            aria-invalid={errors.phone ? true : undefined}
            aria-describedby={errors.phone ? "phone-error" : undefined}
            className={`${inputClass} h-12`}
          />
        </Field>
        <Field id="email" label="Email" required error={errors.email}>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? "email-error" : undefined}
            className={`${inputClass} h-12`}
          />
        </Field>
        <Field id="location" label="Villa community or area" required error={errors.location}>
          <input
            id="location"
            name="location"
            type="text"
            autoComplete="address-level2"
            required
            maxLength={120}
            aria-invalid={errors.location ? true : undefined}
            aria-describedby={errors.location ? "location-error" : undefined}
            className={`${inputClass} h-12`}
          />
        </Field>
        <Field id="service" label="Service type" error={errors.service}>
          <select
            id="service"
            name="service"
            defaultValue=""
            aria-invalid={errors.service ? true : undefined}
            aria-describedby={errors.service ? "service-error" : undefined}
            className={`${inputClass} h-12`}
          >
            <option value="">Choose a service</option>
            {serviceOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </Field>
        <Field id="budget" label="Budget range" error={errors.budget}>
          <select
            id="budget"
            name="budget"
            defaultValue=""
            aria-invalid={errors.budget ? true : undefined}
            aria-describedby={errors.budget ? "budget-error" : undefined}
            className={`${inputClass} h-12`}
          >
            <option value="">Choose a budget range</option>
            {budgetOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </Field>
        <Field id="timeline" label="Preferred timeline" error={errors.timeline} className="md:col-span-2">
          <select
            id="timeline"
            name="timeline"
            defaultValue=""
            aria-invalid={errors.timeline ? true : undefined}
            aria-describedby={errors.timeline ? "timeline-error" : undefined}
            className={`${inputClass} h-12`}
          >
            <option value="">Select a timeline</option>
            {timelineOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </Field>
        <Field id="description" label="Project description" error={errors.description} className="md:col-span-2">
          <textarea
            id="description"
            name="description"
            rows={6}
            maxLength={2000}
            aria-invalid={errors.description ? true : undefined}
            aria-describedby={errors.description ? "description-error" : undefined}
            className={`${inputClass} py-3`}
          />
        </Field>
      </div>

      <p className="mt-6 max-w-xl text-sm leading-relaxed text-charcoal">
        Outdoor Haus uses your name, phone number, email address, and project details only to respond
        to this enquiry. The details are emailed to the studio and are not published.
      </p>

      <button
        type="submit"
        disabled={status.state === "submitting"}
        aria-busy={status.state === "submitting"}
        className="mt-8 inline-flex h-12 scroll-mb-24 items-center justify-center bg-charcoal px-8 text-sm tracking-wide text-sand transition-opacity duration-300 hover:opacity-90 disabled:opacity-70"
      >
        {status.state === "submitting" ? "Sending…" : "Request a Consultation"}
      </button>
    </form>
  );
}

function Field({
  id,
  label,
  required = false,
  error,
  className = "",
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="text-sm text-charcoal">
        {label}
        {required ? <span className="sr-only"> (required)</span> : null}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-2 text-sm text-charcoal">
          {error}
        </p>
      ) : null}
    </div>
  );
}
