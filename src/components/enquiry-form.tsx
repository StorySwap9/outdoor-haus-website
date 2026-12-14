"use client";

import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { trackGenerateLead } from "@/lib/analytics";
import { MAX_ENQUIRY_PHOTO_BYTES, MAX_ENQUIRY_PHOTOS, sniffImageType } from "@/lib/enquiry-photos";
import {
  budgetOptions,
  enquiryFieldErrors,
  enquirySchema,
  serviceOptions,
} from "@/lib/enquiry-schema";

type FieldErrors = Record<string, string>;

type FormStatus =
  | { state: "idle" }
  | { state: "submitting" }
  | { state: "success"; reference?: string }
  | { state: "error"; message: string };

const inputClass =
  "mt-2 w-full border border-charcoal/20 bg-sand px-3 text-base text-charcoal outline-none aria-[invalid=true]:border-charcoal";

const stepOneFields = ["name", "phone", "location"] as const;

function messageFor(payload: { error?: string; detail?: string }) {
  if (payload.error === "not_configured" && payload.detail === "rate_limit") {
    return "This form cannot send your enquiry yet. Rate limiting has not been configured. Your details are still in the form.";
  }
  if (payload.error === "not_configured") {
    return "This form cannot send your enquiry yet. Email delivery has not been configured. Your details are still in the form.";
  }
  if (payload.error === "rate_limited") {
    return "Too many enquiries were sent from this network. Please wait and try again.";
  }
  if (payload.error === "too_large") {
    return "Those photographs are too large to send. Use up to 4 images of 900 KB each.";
  }
  if (payload.error === "submission_conflict") {
    return "Those details differ from an enquiry already received. Your entries are still here. Submit again to send them as a new enquiry.";
  }
  if (payload.error === "not_configured" && payload.detail === "storage") {
    return "We could not save your enquiry. Your details are still in the form. Please try again shortly.";
  }
  return "We could not send your enquiry. Your details are still in the form. Please try again shortly.";
}

export function EnquiryForm({ initialService = "" }: { initialService?: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const successRef = useRef<HTMLParagraphElement>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);
  const stepTwoRef = useRef<HTMLHeadingElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const submissionKey = useRef<string | null>(null);
  const service = (serviceOptions as readonly string[]).includes(initialService) ? initialService : "";
  const [step, setStep] = useState<1 | 2>(1);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<FormStatus>({ state: "idle" });

  function valuesFrom(form: HTMLFormElement) {
    const data = new FormData(form);
    return {
      name: String(data.get("name") ?? ""),
      phone: String(data.get("phone") ?? ""),
      email: String(data.get("email") ?? ""),
      location: String(data.get("location") ?? ""),
      service: String(data.get("service") ?? ""),
      budget: String(data.get("budget") ?? ""),
      timeline: "",
      description: String(data.get("description") ?? ""),
      oh_hp: String(data.get("oh_hp") ?? ""),
    };
  }

  function showErrors(form: HTMLFormElement, fieldErrors: FieldErrors) {
    setErrors(fieldErrors);
    const firstInvalid = Object.keys(fieldErrors).find((key) => key !== "form");
    if (firstInvalid && stepOneFields.includes(firstInvalid as (typeof stepOneFields)[number])) {
      setStep(1);
    }
    if (firstInvalid) {
      form.querySelector<HTMLElement>(`#${CSS.escape(firstInvalid)}`)?.focus();
    }
  }

  function continueToProject(form: HTMLFormElement) {
    const parsed = enquirySchema.safeParse({ ...valuesFrom(form), service: "", budget: "", description: "" });
    if (!parsed.success) {
      const fieldErrors = enquiryFieldErrors(parsed.error);
      const stepErrors = Object.fromEntries(
        Object.entries(fieldErrors).filter(([key]) => stepOneFields.includes(key as (typeof stepOneFields)[number])),
      );
      if (Object.keys(stepErrors).length > 0) {
        showErrors(form, stepErrors);
        return;
      }
    }
    setErrors({});
    setStep(2);
    requestAnimationFrame(() => stepTwoRef.current?.focus());
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (step === 1) {
      continueToProject(form);
      return;
    }

    const payload = valuesFrom(form);
    const parsed = enquirySchema.safeParse(payload);
    if (!parsed.success) {
      showErrors(form, enquiryFieldErrors(parsed.error));
      setStatus({ state: "idle" });
      return;
    }

    const files = [...(form.querySelector<HTMLInputElement>("#photos")?.files ?? [])];
    const photoError = await photoErrorFor(files);
    if (photoError) {
      setErrors({ photos: photoError });
      form.querySelector<HTMLElement>("#photos")?.focus();
      setStatus({ state: "idle" });
      return;
    }

    setErrors({});
    setStatus({ state: "submitting" });
    const submission = submissionKey.current ?? crypto.randomUUID();
    submissionKey.current = submission;

    try {
      const response = await fetch(
        "/api/enquiry",
        files.length > 0
          ? multipartRequest(form, files, submission)
          : {
              method: "POST",
              headers: {
                "content-type": "application/json",
                "idempotency-key": submission,
                "x-oh-path": window.location.pathname,
              },
              body: JSON.stringify(payload),
            },
      );
      const body = (await response.json()) as {
        ok?: boolean;
        error?: string;
        detail?: string;
        reference?: string;
        fields?: FieldErrors;
      };

      if (response.ok && body.ok) {
        submissionKey.current = null;
        form.reset();
        setStep(1);
        setStatus({ state: "success", reference: body.reference });
        trackGenerateLead();
        successRef.current?.focus();
        return;
      }

      if (response.status === 409) submissionKey.current = null;

      if (body.error === "validation" && body.fields) {
        showErrors(form, body.fields);
        setStatus({ state: "idle" });
        return;
      }

      setStatus({ state: "error", message: messageFor(body) });
      errorRef.current?.focus();
    } catch {
      setStatus({
        state: "error",
        message: "We could not send your enquiry. Please try again shortly.",
      });
      errorRef.current?.focus();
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
          Your enquiry has been sent. Outdoor Haus has the details you provided and will use them to reply.
          {status.reference ? ` Reference ${status.reference}.` : ""}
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

      <p className="text-xs tracking-[0.22em] text-charcoal uppercase">Step {step} of 2</p>

      <div hidden={step !== 1}>
        <h2 className="mt-3 font-serif text-3xl font-medium tracking-tight text-charcoal">How should we reply?</h2>
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <Field id="name" label="Full name" required error={errors.name}>
            <input
              ref={nameRef}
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
          <Field id="phone" label="WhatsApp number" required error={errors.phone}>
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
          <Field id="location" label="Community or location" required error={errors.location} className="md:col-span-2">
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
        </div>
        <button
          type="button"
          className="mt-8 inline-flex h-12 items-center justify-center bg-charcoal px-8 text-sm tracking-wide text-sand transition-opacity duration-300 hover:opacity-90"
          onClick={() => {
            if (formRef.current) continueToProject(formRef.current);
          }}
        >
          Continue
        </button>
      </div>

      <div hidden={step !== 2}>
        <h2
          ref={stepTwoRef}
          tabIndex={-1}
          className="mt-3 font-serif text-3xl font-medium tracking-tight text-charcoal outline-none"
        >
          The project
        </h2>
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <Field id="service" label="Service" error={errors.service} className="md:col-span-2">
            <select
              id="service"
              name="service"
              defaultValue={service}
              aria-invalid={errors.service ? true : undefined}
              aria-describedby={errors.service ? "service-error" : service ? "service-hint" : undefined}
              className={`${inputClass} h-12`}
            >
              <option value="">Select a service</option>
              {serviceOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            {service ? (
              <p id="service-hint" className="mt-2 text-sm leading-relaxed text-charcoal">
                This follows the service you were viewing. You can change it.
              </p>
            ) : null}
          </Field>
          <Field id="email" label="Email, optional" error={errors.email}>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              maxLength={254}
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={errors.email ? "email-error" : undefined}
              className={`${inputClass} h-12`}
            />
          </Field>
          <Field id="budget" label="Estimated budget, optional" error={errors.budget}>
            <select
              id="budget"
              name="budget"
              defaultValue=""
              aria-invalid={errors.budget ? true : undefined}
              aria-describedby={errors.budget ? "budget-error" : undefined}
              className={`${inputClass} h-12`}
            >
              <option value="">No budget selected</option>
              {budgetOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </Field>
          <Field id="description" label="Project description, optional" error={errors.description} className="md:col-span-2">
            <textarea
              id="description"
              name="description"
              rows={5}
              maxLength={2000}
              aria-invalid={errors.description ? true : undefined}
              aria-describedby={errors.description ? "description-error" : undefined}
              className={`${inputClass} py-3`}
            />
          </Field>
          <Field id="photos" label="Site photographs, optional" error={errors.photos} className="md:col-span-2">
            <input
              id="photos"
              name="photos"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              aria-invalid={errors.photos ? true : undefined}
              aria-describedby={errors.photos ? "photos-error" : "photos-hint"}
              className={`${inputClass} py-3 file:mr-3 file:border-0 file:bg-transparent file:text-sm file:text-charcoal`}
            />
            <p id="photos-hint" className="mt-2 text-sm leading-relaxed text-charcoal">
              Up to 4 photographs, JPEG, PNG, or WebP, 900 KB each. They are sent only with this enquiry and are not published.
            </p>
          </Field>
        </div>

        <p id="enquiry-next" className="mt-6 max-w-xl text-sm leading-relaxed text-charcoal">
          Outdoor Haus receives this enquiry by email, including any photographs you attach, and replies using the
          WhatsApp number or email you provided. Sending an enquiry asks for a conversation. It does not reserve a
          site visit or confirm a scope.
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <button
            type="submit"
            disabled={status.state === "submitting"}
            aria-busy={status.state === "submitting"}
            aria-describedby="enquiry-next"
            className="inline-flex h-12 items-center justify-center bg-charcoal px-8 text-sm tracking-wide text-sand transition-opacity duration-300 hover:opacity-90 disabled:opacity-70"
          >
            {status.state === "submitting" ? "Sending…" : "Request a Consultation"}
          </button>
          <button
            type="button"
            className="inline-flex h-12 items-center justify-center border border-charcoal px-6 text-sm tracking-wide text-charcoal transition-colors duration-300 hover:bg-charcoal hover:text-sand"
            onClick={() => {
              setStep(1);
              requestAnimationFrame(() => nameRef.current?.focus());
            }}
          >
            Back
          </button>
        </div>
      </div>
    </form>
  );
}

function multipartRequest(form: HTMLFormElement, files: File[], submissionKey: string) {
  const data = new FormData(form);
  data.delete("photos");
  for (const file of files) data.append("photos", file);
  data.set("timeline", "");
  return {
    method: "POST" as const,
    headers: { "idempotency-key": submissionKey, "x-oh-path": window.location.pathname },
    body: data,
  };
}

async function photoErrorFor(files: File[]) {
  if (files.length > MAX_ENQUIRY_PHOTOS) return "Attach up to 4 photographs.";
  for (const file of files) {
    if (file.size > MAX_ENQUIRY_PHOTO_BYTES) return "Each photograph must be 900 KB or smaller.";
    const type = sniffImageType(new Uint8Array(await file.arrayBuffer()));
    if (!type) return "Use JPEG, PNG, or WebP photographs.";
  }
  return "";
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
