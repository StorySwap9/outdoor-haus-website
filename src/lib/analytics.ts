export const ANALYTICS_CONSENT_KEY = "outdoor-haus-analytics";
export const COOKIE_SETTINGS_EVENT = "outdoor-haus-cookie-settings";

const measurementIdPattern = /^G-[A-Z0-9]+$/;
const allowedEvents = new Set([
  "page_view",
  "whatsapp_click",
  "consultation_click",
  "generate_lead",
  "view_kitchen_collection",
  "view_kitchen_model",
  "start_kitchen_configuration",
  "select_kitchen_finish",
  "select_kitchen_equipment",
  "complete_kitchen_configuration",
  "submit_kitchen_enquiry",
]);

const kitchenEvents = new Set([
  "view_kitchen_collection",
  "view_kitchen_model",
  "start_kitchen_configuration",
  "select_kitchen_finish",
  "select_kitchen_equipment",
  "complete_kitchen_configuration",
  "submit_kitchen_enquiry",
]);

const kitchenParamPatterns: Record<string, RegExp> = {
  kitchen_model: /^(essential|signature|entertainer)$/,
  cabinet_finish: /^(signature-olive|desert-sand|charcoal)$/,
  countertop_finish: /^(limestone|travertine|dark-stone)$/,
  equipment: /^(standard|professional|reserve)$/,
  orientation: /^(standard|mirrored)$/,
  finish_group: /^(cabinet|countertop)$/,
};

export type KitchenAnalyticsEvent =
  | "view_kitchen_collection"
  | "view_kitchen_model"
  | "start_kitchen_configuration"
  | "select_kitchen_finish"
  | "select_kitchen_equipment"
  | "complete_kitchen_configuration"
  | "submit_kitchen_enquiry";

export function sanitizeKitchenParams(params: Record<string, unknown>) {
  const safe: Record<string, string> = {};
  for (const [key, pattern] of Object.entries(kitchenParamPatterns)) {
    const value = params[key];
    if (typeof value === "string" && pattern.test(value)) safe[key] = value;
  }
  return safe;
}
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

type JournalAnalytics = { article_slug: string; article_category: string };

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

const clickIdKeys = ["gclid", "gbraid", "wbraid"] as const;
const clickIdValue = /^(?=.*[A-Za-z])[A-Za-z0-9._-]{8,150}$/;

export function parseClickIds(search: string) {
  const query = search.replace(/^[?#]/, "");
  if (!query || !query.includes("=")) return "";
  let params: URLSearchParams;
  try {
    params = new URLSearchParams(query);
  } catch {
    return "";
  }
  const parts: string[] = [];
  for (const key of clickIdKeys) {
    const value = params.get(key)?.trim() ?? "";
    if (!clickIdValue.test(value)) continue;
    parts.push(`${key}=${encodeURIComponent(value)}`);
  }
  return parts.join("&");
}

const personalQueryKeys = ["text", "email", "phone", "name", "message"];

export function urlWithoutTrackingParams(href: string) {
  let url: URL;
  try {
    url = new URL(href, "https://outdoorhaus.ae");
  } catch {
    return null;
  }

  let changed = false;
  for (const key of [...clickIdKeys, ...personalQueryKeys]) {
    if (!url.searchParams.has(key)) continue;
    url.searchParams.delete(key);
    changed = true;
  }
  for (const [key, value] of [...url.searchParams.entries()]) {
    if (!containsPersonalData(`${key}=${value}`) && !containsPersonalData(value)) continue;
    url.searchParams.delete(key);
    changed = true;
  }
  if (!changed) return null;

  const query = url.searchParams.toString();
  return `${url.pathname}${query ? `?${query}` : ""}${url.hash}`;
}

export function consentState(value: AnalyticsConsent) {
  return {
    analytics_storage: value === "granted" ? "granted" : "denied",
    ad_storage: value === "granted" ? "granted" : "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    functionality_storage: "denied",
    personalization_storage: "denied",
  } as const;
}

export function googleTagBootstrap(measurementId: string) {
  const id = measurementIdFrom(measurementId);
  if (!id) return "";
  const denied = JSON.stringify(consentState("denied"));
  const granted = JSON.stringify(consentState("granted"));
  // Consent is queued before config. page_location is left unset so the Google tag
  // reads gclid, gbraid, and wbraid from the document URL and stores them itself.
  return `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('consent','default',${denied});gtag('consent','update',${granted});gtag('js',new Date());gtag('config','${id}',{send_page_view:false,page_referrer:(function(){try{if(!document.referrer)return '';var referrer=new URL(document.referrer);return referrer.origin+referrer.pathname}catch(e){return ''}})(),allow_google_signals:false,allow_ad_personalization_signals:false});`;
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
let pendingLead: JournalAnalytics | true | null = null;
let analyticsStopped = false;
let rememberedClickIds = "";
let clickIdsCaptured = false;
let attributionAttached = false;
let leadLocked = false;

export function rememberClickIds(search: string) {
  if (clickIdsCaptured) return rememberedClickIds;
  clickIdsCaptured = true;
  rememberedClickIds = parseClickIds(search);
  return rememberedClickIds;
}

export function urlForGoogleTag(href: string) {
  let url: URL;
  try {
    url = new URL(href, "https://outdoorhaus.ae");
  } catch {
    return null;
  }
  const original = `${url.pathname}${url.search}${url.hash}`;
  for (const key of personalQueryKeys) url.searchParams.delete(key);
  for (const [key, value] of [...url.searchParams.entries()]) {
    if ((clickIdKeys as readonly string[]).includes(key)) continue;
    if (containsPersonalData(value) || containsPersonalData(`${key}=${value}`)) url.searchParams.delete(key);
  }
  if (rememberedClickIds) {
    for (const [key, value] of new URLSearchParams(rememberedClickIds)) {
      url.searchParams.set(key, value);
    }
  }
  const query = url.searchParams.toString();
  const next = `${url.pathname}${query ? `?${query}` : ""}${url.hash}`;
  return next === original ? null : next;
}

function withoutClickIds(value: string) {
  return value
    .replace(/[?&](?:gclid|gbraid|wbraid)=[A-Za-z0-9._%-]{1,200}/gi, "")
    .replace(/\?&/, "?")
    .replace(/[?&]$/, "");
}

function containsPersonalData(value: string) {
  const inspected = withoutClickIds(value);
  if (/wa\.me|whatsapp\.com/i.test(inspected)) return true;
  if (/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(inspected)) return true;
  if (/[?&#](text|email|phone|name|message)=/i.test(inspected)) return true;
  return /(?:^|[^\d])\+?\d[\d\s().-]{6,}\d(?:[^\d]|$)/.test(inspected);
}

function cleanLocation(value: string, allowClickIds = false) {
  try {
    const url = new URL(value, "https://outdoorhaus.ae");
    const path = sanitizePath(url.pathname);
    if (!path) return null;
    const query = allowClickIds ? parseClickIds(url.search) : "";
    const location = query ? `${url.origin}${path}?${query}` : `${url.origin}${path}`;
    return containsPersonalData(location) ? null : location;
  } catch {
    return null;
  }
}

function landingPageLocation(pageLocation: string) {
  if (attributionAttached || typeof window === "undefined") return pageLocation;
  const query = parseClickIds(window.location.search ?? "");
  if (!query) return pageLocation;
  const location = `${pageLocation}?${query}`;
  return containsPersonalData(location) ? pageLocation : location;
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
      const location = cleanLocation(params.page_location, first === "page_view" && !attributionAttached);
      if (location) safe.page_location = location;
    }
    if (typeof params.page_referrer === "string") {
      const referrer = sanitizeReferrer(params.page_referrer);
      if (referrer && !containsPersonalData(referrer)) safe.page_referrer = referrer;
    }
    if (typeof params.article_slug === "string" && params.article_slug.length <= 100 &&
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(params.article_slug) &&
        typeof params.article_category === "string" && params.article_category.length <= 64 &&
        /^[\p{L}\p{N} &’'()-]+$/u.test(params.article_category) && !containsPersonalData(params.article_category)) {
      safe.article_slug = params.article_slug;
      safe.article_category = params.article_category;
    }
    if (params.transport_type === "beacon") safe.transport_type = "beacon";
    if (first === "page_view") {
      if (!safe.page_path || !safe.page_location) return null;
      if (safe.page_location.includes("?")) attributionAttached = true;
      return ["event", "page_view", safe];
    }
    if (kitchenEvents.has(first)) {
      const kitchen = sanitizeKitchenParams(params);
      if (safe.page_path?.startsWith("/outdoor-kitchens")) kitchen.page_path = safe.page_path;
      if (params.transport_type === "beacon") kitchen.transport_type = "beacon";
      return Object.keys(kitchen).length > 0 ? ["event", first, kitchen] : ["event", first];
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
  const names = new Set<string>(["_ga", "_gid", "_gat", "_gcl_au", "_gcl_aw", "_gcl_dc", "_gcl_gb", "_gcl_gs"]);
  if (measurementId && measurementIdPattern.test(measurementId)) {
    names.add(`_ga_${measurementId.slice(2)}`);
  }
  for (const part of document.cookie.split(";")) {
    const name = part.split("=")[0]?.trim() ?? "";
    if (name.startsWith("_ga") || name.startsWith("_gid") || name.startsWith("_gat") || name.startsWith("_gcl")) {
      names.add(name);
    }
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
  if (value === "granted" && typeof window.gtag === "function") {
    window.gtag("consent", "update", consentState("granted"));
    return;
  }
  if (value !== "denied") return;
  lastPagePath = "";
  pendingLead = null;
  attributionAttached = false;
  leadLocked = false;
  if (typeof window.gtag === "function") {
    window.gtag("consent", "update", consentState("denied"));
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

function journalContext(pathname = window.location.pathname): JournalAnalytics | undefined {
  if (!pathname.startsWith("/journal/")) return undefined;
  const article = window.document.querySelector<HTMLElement>("[data-journal-slug][data-journal-category]");
  const slug = article?.dataset.journalSlug;
  const category = article?.dataset.journalCategory;
  return slug && category && pathname === `/journal/${slug}`
    ? { article_slug: slug, article_category: category } : undefined;
}

function send(name: Exclude<AnalyticsEventName, "page_view">, journal?: JournalAnalytics) {
  if (!consentGranted() || typeof window.gtag !== "function" || window.location.pathname.startsWith("/admin/")) return false;
  installDataLayerGuard();
  const payload = pageViewPayload(
    window.location.origin,
    window.location.pathname,
    window.document.referrer,
  );
  emit(name, { ...payload, ...journal });
  return true;
}

// The Google tag sends one page view when it loads. Remember that path so a
// later visit can be tracked, without sending a second hit for the load.
export function noteAutomaticPageView(pathname: string) {
  if (typeof window === "undefined" || pathname.startsWith("/admin/")) return false;
  const payload = pageViewPayload(window.location.origin, pathname, window.document.referrer);
  if (!payload) return false;
  lastPagePath = payload.page_path;
  if (parseClickIds(window.location.search ?? "")) attributionAttached = true;
  return true;
}

export function trackPageView(pathname: string) {
  if (!consentGranted() || typeof window.gtag !== "function" || window.location.pathname.startsWith("/admin/")) return false;
  installDataLayerGuard();
  const payload = pageViewPayload(window.location.origin, pathname, window.document.referrer);
  const journal = journalContext(pathname);
  if (pathname.startsWith("/journal/") && !journal) return false;
  if (!payload || lastPagePath === payload.page_path) return false;
  lastPagePath = payload.page_path;
  emit("page_view", { ...payload, ...journal, page_location: landingPageLocation(payload.page_location) });
  return true;
}

export function trackClick(eventName: AnalyticsClickEvent) {
  if (typeof window === "undefined") return false;
  return send(eventName, journalContext());
}

export function trackGenerateLead() {
  if (typeof window === "undefined") return false;
  return sendLead(journalContext());
}

function sendLead(journal?: JournalAnalytics) {
  if (!consentGranted() || leadLocked) return false;
  if (typeof window.gtag !== "function") {
    pendingLead = journal ?? true;
    return false;
  }
  pendingLead = null;
  leadLocked = true;
  const sent = send("generate_lead", journal);
  queueMicrotask(() => {
    leadLocked = false;
  });
  return sent;
}

export function trackKitchenEvent(name: KitchenAnalyticsEvent, params: Record<string, string> = {}) {
  if (!consentGranted() || typeof window.gtag !== "function") return false;
  installDataLayerGuard();
  const safe = sanitizeKitchenParams(params);
  const path = sanitizePath(window.location.pathname);
  if (path?.startsWith("/outdoor-kitchens")) safe.page_path = path;
  window.gtag("event", name, { ...safe, transport_type: "beacon" });
  return true;
}

export function flushAnalyticsQueue() {
  if (!pendingLead) return false;
  return sendLead(pendingLead === true ? undefined : pendingLead);
}

export function resetAnalyticsStateForTests() {
  lastPagePath = "";
  pendingLead = null;
  analyticsStopped = false;
  rememberedClickIds = "";
  clickIdsCaptured = false;
  attributionAttached = false;
  leadLocked = false;
}
