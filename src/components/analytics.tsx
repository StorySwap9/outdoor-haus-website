"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import {
  ANALYTICS_CONSENT_KEY,
  COOKIE_SETTINGS_EVENT,
  analyticsEventForClick,
  clearAnalyticsCookies,
  flushAnalyticsQueue,
  googleTagBootstrap,
  installDataLayerGuard,
  measurementIdFrom,
  onConsentChanged,
  parseConsent,
  rememberClickIds,
  urlForGoogleTag,
  urlWithoutTrackingParams,
  shouldReloadAfterDecline,
  trackClick,
  noteAutomaticPageView,
  trackPageView,
  type AnalyticsConsent,
} from "@/lib/analytics";

function rememberConsent(value: AnalyticsConsent) {
  try {
    window.localStorage.setItem(ANALYTICS_CONSENT_KEY, value);
  } catch {
    return false;
  }
  return true;
}

function ConsentChoice({
  onChoose,
  declineRef,
}: {
  onChoose: (value: AnalyticsConsent) => void;
  declineRef?: RefObject<HTMLButtonElement | null>;
}) {
  return (
    <div
      id="cookie-settings"
      role="dialog"
      aria-modal="false"
      aria-label="Cookie settings"
      className="fixed inset-x-0 bottom-20 z-20 border-t border-charcoal/10 bg-sand md:bottom-0"
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-4 md:flex-row md:items-center md:justify-between md:px-10 md:pr-28">
        <p id="analytics-consent-copy" className="max-w-3xl text-sm leading-relaxed text-charcoal">
          Google Analytics is optional. If you allow it, Outdoor Haus records page visits and whether
          you open WhatsApp, request a consultation, or send an enquiry. An ad click can be recognized
          after that choice. Your name, email, phone number, and message are not included, and the data
          is not used for personalized ads.
        </p>
        <div className="flex gap-3" role="group" aria-labelledby="analytics-consent-copy">
          <button
            ref={declineRef}
            type="button"
            className="inline-flex h-12 items-center justify-center border border-charcoal bg-sand px-5 text-sm tracking-wide text-charcoal"
            onClick={() => onChoose("denied")}
          >
            Decline
          </button>
          <button
            type="button"
            className="inline-flex h-12 items-center justify-center bg-charcoal px-5 text-sm tracking-wide text-sand"
            onClick={() => onChoose("granted")}
          >
            Allow
          </button>
        </div>
      </div>
    </div>
  );
}

export function CookieSettingsButton({ measurementId }: { measurementId?: string }) {
  if (!measurementIdFrom(measurementId)) return null;

  return (
    <button
      type="button"
      className="inline-flex min-h-11 items-center text-sm text-charcoal underline-offset-4 hover:underline"
      aria-haspopup="dialog"
      onClick={(event) => {
        window.dispatchEvent(new CustomEvent(COOKIE_SETTINGS_EVENT, { detail: event.currentTarget }));
      }}
    >
      Cookie Settings
    </button>
  );
}

export function Analytics({ measurementId }: { measurementId?: string }) {
  const id = measurementIdFrom(measurementId);
  const pathname = usePathname();
  const declineRef = useRef<HTMLButtonElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const [consent, setConsent] = useState<AnalyticsConsent | null | "unknown">("unknown");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [configReady, setConfigReady] = useState(false);
  const [libraryReady, setLibraryReady] = useState(false);
  const initialPageViewNoted = useRef(false);

  useEffect(() => {
    let stored: AnalyticsConsent | null = null;
    try {
      stored = parseConsent(window.localStorage.getItem(ANALYTICS_CONSENT_KEY));
    } catch {
      stored = null;
    }
    if (stored === "denied") {
      onConsentChanged("denied", id);
      clearAnalyticsCookies(id);
      const nextUrl = urlWithoutTrackingParams(window.location.href);
      if (nextUrl) window.history.replaceState(window.history.state, "", nextUrl);
    }
    // The saved choice exists only in the browser, so it cannot be read during server render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setConsent(stored);
  }, [id]);

  useEffect(() => {
    function openSettings(event: Event) {
      returnFocusRef.current =
        event instanceof CustomEvent && event.detail instanceof HTMLElement ? event.detail : null;
      setSettingsOpen(true);
    }

    window.addEventListener(COOKIE_SETTINGS_EVENT, openSettings);
    return () => window.removeEventListener(COOKIE_SETTINGS_EVENT, openSettings);
  }, []);

  useEffect(() => {
    if (!settingsOpen || consent === null || consent === "unknown") return;

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSettingsOpen(false);
        returnFocusRef.current?.focus();
        return;
      }
      if (event.key !== "Tab") return;
      const dialog = document.getElementById("cookie-settings");
      if (!dialog) return;
      const items = [...dialog.querySelectorAll<HTMLElement>("button")];
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [consent, settingsOpen]);

  useEffect(() => {
    if (!settingsOpen) return;
    declineRef.current?.focus();
  }, [settingsOpen]);

  useLayoutEffect(() => {
    rememberClickIds(window.location.search);
    const nextUrl = urlForGoogleTag(window.location.href);
    if (!nextUrl) return;
    window.history.replaceState(window.history.state, "", nextUrl);
  }, []);

  useLayoutEffect(() => {
    if (consent !== "granted") return;
    const nextUrl = urlForGoogleTag(window.location.href);
    if (!nextUrl) return;
    window.history.replaceState(window.history.state, "", nextUrl);
  }, [consent]);

  useLayoutEffect(() => {
    if (consent === "granted" && libraryReady) installDataLayerGuard();
  }, [consent, libraryReady]);

  useEffect(() => {
    function onClick(event: MouseEvent) {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest("a");
      if (!anchor) return;
      const eventName = analyticsEventForClick(anchor.href, anchor.textContent ?? "");
      if (eventName) trackClick(eventName);
    }

    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  useEffect(() => {
    if (consent !== "granted" || !configReady || !libraryReady) return;
    if (!initialPageViewNoted.current) {
      initialPageViewNoted.current = true;
      noteAutomaticPageView(pathname);
    } else {
      trackPageView(pathname);
    }
    flushAnalyticsQueue();
    const nextUrl = urlWithoutTrackingParams(window.location.href);
    if (nextUrl) window.history.replaceState(window.history.state, "", nextUrl);
  }, [consent, configReady, libraryReady, pathname]);

  if (!id || pathname.startsWith("/admin/")) return null;

  function choose(value: AnalyticsConsent) {
    const reload = shouldReloadAfterDecline(consent, value);
    if (!rememberConsent(value)) return;
    onConsentChanged(value, id);
    if (value === "denied") {
      clearAnalyticsCookies(id);
      const nextUrl = urlWithoutTrackingParams(window.location.href);
      if (nextUrl) window.history.replaceState(window.history.state, "", nextUrl);
    }
    setConsent(value);
    setSettingsOpen(false);
    if (reload) {
      window.location.reload();
      return;
    }
    returnFocusRef.current?.focus();
  }

  const showChoice = consent === null || settingsOpen;

  return (
    <>
      {showChoice ? <ConsentChoice onChoose={choose} declineRef={declineRef} /> : null}
      {consent === "granted" ? (
        <>
          <Script id="outdoor-haus-ga-config" strategy="afterInteractive" onReady={() => setConfigReady(true)}>
            {googleTagBootstrap(id)}
          </Script>
          <Script
            id="outdoor-haus-ga"
            src={`https://www.googletagmanager.com/gtag/js?id=${id}`}
            strategy="afterInteractive"
            onLoad={() => setLibraryReady(true)}
          />
        </>
      ) : null}
    </>
  );
}
