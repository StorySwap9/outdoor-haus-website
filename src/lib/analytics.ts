export const ANALYTICS_CONSENT_KEY = "outdoor-haus-analytics";
export const COOKIE_SETTINGS_EVENT = "outdoor-haus-cookie-settings";

const measurementIdPattern = /^G-[A-Z0-9]+$/;

export type AnalyticsConsent = "granted" | "denied";
export type AnalyticsClickEvent = "whatsapp_click" | "consultation_click";
export type AnalyticsEventName = AnalyticsClickEvent | "generate_lead" | "page_view";

export type PageViewPayload = {
  page_path: string;
  page_location: string;
  page_title: string;
};

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export function measurementIdFrom(value: string | undefined | null) {
  const id = value?.trim() ?? "";
  return measurementIdPattern.test(id) ? id : null;
}

export function parseConsent(value: string | null): AnalyticsConsent | null {
  return value === "granted" || value === "denied" ? value : null;
}

export function sanitizePath(input: string) {
  const path = input.split("#")[0]?.split("?")[0] ?? "";
  if (!path.startsWith("/") || path.includes("@") || path.includes("\\") || path.length > 200) {
    return null;
  }
  return path;
}

export function pageViewPayload(origin: string, pathname: string, title: string): PageViewPayload | null {
  const pagePath = sanitizePath(pathname);
  if (!pagePath) return null;

  let pageOrigin: string;
  try {
    pageOrigin = new URL(origin).origin;
  } catch {
    return null;
  }

  const pageLocation = `${pageOrigin}${pagePath}`;
  if (pageLocation.includes("?") || pageLocation.includes("#") || pageLocation.includes("@")) {
    return null;
  }

  return {
    page_path: pagePath,
    page_location: pageLocation,
    page_title: title.slice(0, 120),
  };
}

export function isWhatsAppHref(href: string) {
  try {
    const host = new URL(href, "https://outdoorhaus.ae").hostname.replace(/^www\./, "").toLowerCase();
    return host === "wa.me" || host === "whatsapp.com" || host.endsWith(".whatsapp.com");
  } catch {
    return false;
  }
}

export function analyticsEventForClick(href: string, text: string): AnalyticsClickEvent | null {
  if (isWhatsAppHref(href)) return "whatsapp_click";
  if (text.replace(/\s+/g, " ").trim() === "Request a Consultation") return "consultation_click";
  return null;
}

let lastPagePath = "";
let pendingLead = false;
let guardInstalled = false;

function isArgumentsObject(value: unknown) {
  return Object.prototype.toString.call(value) === "[object Arguments]";
}

function sanitizeAnalyticsString(value: string) {
  if (!value.includes("?") && !value.includes("#")) return value;
  try {
    const url = new URL(value, "https://outdoorhaus.ae");
    return value.startsWith("/") ? url.pathname : `${url.origin}${url.pathname}`;
  } catch {
    return value.split("#")[0]?.split("?")[0] ?? value;
  }
}

function sanitizeAnalyticsValue(value: unknown): unknown {
  if (typeof value === "string") return sanitizeAnalyticsString(value);
  if (isArgumentsObject(value)) return Array.from(value as ArrayLike<unknown>).map(sanitizeAnalyticsValue);
  if (Array.isArray(value)) return value.map(sanitizeAnalyticsValue);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [key, sanitizeAnalyticsValue(entry)]),
    );
  }
  return value;
}

export function sanitizeGtagArguments(args: unknown[]) {
  const command = args.length === 1 && isArgumentsObject(args[0])
    ? Array.from(args[0] as ArrayLike<unknown>)
    : args;
  const cleaned = command.map(sanitizeAnalyticsValue);
  const serialized = JSON.stringify(cleaned);
  if (/wa\.me|whatsapp\.com/i.test(serialized)) return null;
  if (/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(serialized)) return null;
  if (/[?&](text|email|phone|name)=/i.test(serialized)) return null;
  return cleaned;
}

export function installDataLayerGuard() {
  if (typeof window === "undefined" || guardInstalled) return;
  const dataLayer = (window.dataLayer = window.dataLayer || []);
  const original = dataLayer.push.bind(dataLayer);
  dataLayer.push = ((...args: unknown[]) => {
    const singleCommand = args.length === 1 && (isArgumentsObject(args[0]) || Array.isArray(args[0]));
    const command = isArgumentsObject(args[0])
      ? Array.from(args[0] as ArrayLike<unknown>)
      : Array.isArray(args[0]) && args.length === 1
        ? args[0]
        : args;
    const cleaned = sanitizeGtagArguments(command);
    if (!cleaned) return dataLayer.length;
    return singleCommand ? original(cleaned) : original(...cleaned);
  }) as typeof dataLayer.push;
  guardInstalled = true;
}

export function onConsentChanged(value: AnalyticsConsent, measurementId: string | null) {
  if (typeof window === "undefined" || !measurementId) return;
  (window as unknown as Record<string, unknown>)[`ga-disable-${measurementId}`] = value !== "granted";
  if (value === "denied") {
    lastPagePath = "";
    pendingLead = false;
    if (typeof window.gtag === "function") {
      window.gtag("consent", "update", {
        analytics_storage: "denied",
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied",
      });
    }
  }
}

function consentGranted() {
  if (typeof window === "undefined") return false;
  try {
    return parseConsent(window.localStorage.getItem(ANALYTICS_CONSENT_KEY)) === "granted";
  } catch {
    return false;
  }
}

function send(name: Exclude<AnalyticsEventName, "page_view">) {
  if (!consentGranted() || typeof window.gtag !== "function") return false;
  const payload = pageViewPayload(window.location.origin, window.location.pathname, window.document.title);
  if (payload) {
    window.gtag("set", { page_location: payload.page_location });
  }
  window.gtag("event", name);
  return true;
}

export function trackPageView(pathname: string) {
  if (!consentGranted() || typeof window.gtag !== "function") return false;
  const payload = pageViewPayload(window.location.origin, pathname, window.document.title);
  if (!payload || lastPagePath === payload.page_path) return false;
  lastPagePath = payload.page_path;
  window.gtag("set", { page_location: payload.page_location });
  window.gtag("event", "page_view", payload);
  return true;
}

export function trackClick(eventName: AnalyticsClickEvent) {
  return send(eventName);
}

export function trackGenerateLead() {
  if (!consentGranted()) return false;
  if (typeof window.gtag !== "function") {
    pendingLead = true;
    return false;
  }
  pendingLead = false;
  return send("generate_lead");
}

export function flushAnalyticsQueue() {
  if (!pendingLead) return false;
  return trackGenerateLead();
}

export function resetAnalyticsStateForTests() {
  lastPagePath = "";
  pendingLead = false;
  guardInstalled = false;
}
