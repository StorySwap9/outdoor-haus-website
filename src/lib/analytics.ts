export const ANALYTICS_CONSENT_KEY = "outdoor-haus-analytics";
export const COOKIE_SETTINGS_EVENT = "outdoor-haus-cookie-settings";

const measurementIdPattern = /^G-[A-Z0-9]+$/;
const allowedEvents = new Set(["page_view", "whatsapp_click", "consultation_click", "generate_lead"]);
const consentKeys = [
  "analytics_storage",
  "ad_storage",
  "ad_user_data",
  "ad_personalization",
  "functionality_storage",
  "personalization_storage",
  "security_storage",
] as const;

export type AnalyticsConsent = "granted" | "denied";
export type AnalyticsClickEvent = "whatsapp_click" | "consultation_click";
export type AnalyticsEventName = AnalyticsClickEvent | "generate_lead" | "page_view";

export type PageViewPayload = {
  page_path: string;
  page_location: string;
  page_referrer?: string;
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

export function shouldReloadAfterDecline(
  previous: AnalyticsConsent | null | "unknown",
  next: AnalyticsConsent,
) {
  return previous === "granted" && next === "denied";
}

export function sanitizePath(input: string) {
  const path = input.split("#")[0]?.split("?")[0] ?? "";
  if (!path.startsWith("/") || path.includes("@") || path.includes("\\") || path.length > 200) {
    return null;
  }
  if (containsPersonalData(path)) return null;
  return path;
}

export function sanitizeReferrer(value: string) {
  if (!value) return "";
  const cleaned = cleanLocation(value);
  if (cleaned) return cleaned;
  try {
    return value ? new URL(value).origin : "";
  } catch {
    return "";
  }
}

export function pageViewPayload(origin: string, pathname: string, referrer = ""): PageViewPayload | null {
  const pagePath = sanitizePath(pathname);
  if (!pagePath) return null;

  let pageOrigin: string;
  try {
    pageOrigin = new URL(origin).origin;
  } catch {
    return null;
  }

  const pageLocation = `${pageOrigin}${pagePath}`;
  if (containsPersonalData(pageLocation) || pageLocation.includes("?") || pageLocation.includes("#")) {
    return null;
  }

  const payload: PageViewPayload = {
    page_path: pagePath,
    page_location: pageLocation,
  };
  const pageReferrer = sanitizeReferrer(referrer);
  if (pageReferrer && !containsPersonalData(pageReferrer)) payload.page_referrer = pageReferrer;
  return payload;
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
let analyticsStopped = false;

function containsPersonalData(value: string) {
  if (/wa\.me|whatsapp\.com/i.test(value)) return true;
  if (/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(value)) return true;
  if (/[?&#](text|email|phone|name|message)=/i.test(value)) return true;
  return /(?:^|[^\d])\+?\d[\d\s().-]{6,}\d(?:[^\d]|$)/.test(value);
}

function cleanLocation(value: string) {
  try {
    const url = new URL(value, "https://outdoorhaus.ae");
    const path = sanitizePath(url.pathname);
    if (!path) return null;
    const location = `${url.origin}${path}`;
    return containsPersonalData(location) ? null : location;
  } catch {
    return null;
  }
}

function consentRecord(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const source = value as Record<string, unknown>;
  const safe: Partial<Record<(typeof consentKeys)[number], "granted" | "denied">> = {};
  for (const key of consentKeys) {
    const entry = source[key];
    if (entry === undefined) continue;
    if (entry !== "granted" && entry !== "denied") return null;
    safe[key] = entry;
  }
  return safe;
}

export function allowAnalyticsCommand(command: unknown[]) {
  const [name, first, second] = command;

  if (name === "js") return command.slice(0, 2);

  if (name === "consent") {
    if (first !== "default" && first !== "update") return null;
    const settings = consentRecord(second);
    return settings ? ["consent", first, settings] : null;
  }

  if (name === "config") {
    if (typeof first !== "string" || !measurementIdPattern.test(first)) return null;
    const params =
      second && typeof second === "object" && !Array.isArray(second)
        ? (second as Record<string, unknown>)
        : {};
    const safe: Record<string, unknown> = {
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    };
    if (typeof params.page_path === "string") {
      const path = sanitizePath(params.page_path);
      if (path) safe.page_path = path;
    }
    if (typeof params.page_location === "string") {
      const location = cleanLocation(params.page_location);
      if (location) safe.page_location = location;
    }
    if (typeof params.page_referrer === "string") {
      const referrer = sanitizeReferrer(params.page_referrer);
      if (referrer && !containsPersonalData(referrer)) safe.page_referrer = referrer;
    }
    return ["config", first, safe];
  }

  if (name === "set") {
    if (!first || typeof first !== "object" || Array.isArray(first)) return null;
    const pageLocation = (first as Record<string, unknown>).page_location;
    if (typeof pageLocation !== "string") return null;
    const location = cleanLocation(pageLocation);
    return location ? ["set", { page_location: location }] : null;
  }

  if (name === "event") {
    if (typeof first !== "string" || !allowedEvents.has(first)) return null;
    const params =
      second && typeof second === "object" && !Array.isArray(second)
        ? (second as Record<string, unknown>)
        : {};
    const safe: Record<string, string> = {};
    if (typeof params.page_path === "string") {
      const path = sanitizePath(params.page_path);
      if (path) safe.page_path = path;
    }
    if (typeof params.page_location === "string") {
      const location = cleanLocation(params.page_location);
      if (location) safe.page_location = location;
    }
    if (typeof params.page_referrer === "string") {
      const referrer = sanitizeReferrer(params.page_referrer);
      if (referrer && !containsPersonalData(referrer)) safe.page_referrer = referrer;
    }
    if (params.transport_type === "beacon") safe.transport_type = "beacon";
    if (first === "page_view") {
      if (!safe.page_path || !safe.page_location) return null;
      return ["event", "page_view", safe];
    }
    return Object.keys(safe).length > 0 ? ["event", first, safe] : ["event", first];
  }

  return null;
}

export function installDataLayerGuard() {
  if (typeof window === "undefined" || typeof window.gtag !== "function") return;
  const current = window.gtag as typeof window.gtag & { __ohGuarded?: boolean };
  if (current.__ohGuarded) return;
  const guarded = ((...args: unknown[]) => {
    const cleaned = allowAnalyticsCommand(args);
    if (!cleaned) return;
    // Call the real gtag function so it queues a genuine Arguments object.
    // Wrapping dataLayer.push itself stops gtag from sending later hits.
    return current.apply(window, cleaned as []);
  }) as typeof window.gtag & { __ohGuarded?: boolean };
  guarded.__ohGuarded = true;
  window.gtag = guarded;
}

export function clearAnalyticsCookies(measurementId: string | null) {
  if (typeof document === "undefined") return;
  const names = new Set<string>(["_ga", "_gid", "_gat"]);
  if (measurementId && measurementIdPattern.test(measurementId)) {
    names.add(`_ga_${measurementId.slice(2)}`);
  }
  for (const part of document.cookie.split(";")) {
    const name = part.split("=")[0]?.trim() ?? "";
    if (name.startsWith("_ga") || name.startsWith("_gid") || name.startsWith("_gat")) names.add(name);
  }

  const hostname = window.location?.hostname ?? "";
  const domains = new Set<string>([""]);
  if (hostname) {
    domains.add(hostname);
    domains.add(`.${hostname}`);
    const parts = hostname.split(".").filter(Boolean);
    if (parts.length >= 2) domains.add(`.${parts.slice(-2).join(".")}`);
  }
  const secure = window.location?.protocol === "https:" ? "; Secure" : "";

  for (const name of names) {
    for (const domain of domains) {
      const domainPart = domain ? `; domain=${domain}` : "";
      document.cookie = `${name}=; Max-Age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domainPart}; SameSite=Lax${secure}`;
    }
  }
}

export function onConsentChanged(value: AnalyticsConsent, measurementId: string | null) {
  if (typeof window === "undefined") return;
  analyticsStopped = value !== "granted";
  if (measurementId) {
    (window as unknown as Record<string, unknown>)[`ga-disable-${measurementId}`] = value !== "granted";
  }
  if (value !== "denied") return;
  lastPagePath = "";
  pendingLead = false;
  if (typeof window.gtag === "function") {
    window.gtag("consent", "update", {
      analytics_storage: "denied",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
      functionality_storage: "denied",
      personalization_storage: "denied",
    });
  }
}

function consentGranted() {
  if (analyticsStopped || typeof window === "undefined") return false;
  try {
    return parseConsent(window.localStorage.getItem(ANALYTICS_CONSENT_KEY)) === "granted";
  } catch {
    return false;
  }
}

function emit(name: AnalyticsEventName, params: Record<string, string>) {
  window.gtag?.("event", name, { ...params, transport_type: "beacon" });
}

function send(name: Exclude<AnalyticsEventName, "page_view">) {
  if (!consentGranted() || typeof window.gtag !== "function") return false;
  installDataLayerGuard();
  const payload = pageViewPayload(
    window.location.origin,
    window.location.pathname,
    window.document.referrer,
  );
  if (payload) emit(name, payload);
  else emit(name, {});
  return true;
}

export function trackPageView(pathname: string) {
  if (!consentGranted() || typeof window.gtag !== "function") return false;
  installDataLayerGuard();
  const payload = pageViewPayload(window.location.origin, pathname, window.document.referrer);
  if (!payload || lastPagePath === payload.page_path) return false;
  lastPagePath = payload.page_path;
  emit("page_view", payload);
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
  analyticsStopped = false;
}
