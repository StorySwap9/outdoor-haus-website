"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import {
  ANALYTICS_CONSENT_KEY,
  COOKIE_SETTINGS_EVENT,
  analyticsEventForClick,
  flushAnalyticsQueue,
  installDataLayerGuard,
  measurementIdFrom,
  onConsentChanged,
  parseConsent,
  trackClick,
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
      role="region"
      aria-label="Cookie settings"
      className="fixed inset-x-0 bottom-20 z-20 border-t border-charcoal/10 bg-sand md:bottom-0"
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-4 md:flex-row md:items-center md:justify-between md:px-10 md:pr-28">
        <p id="analytics-consent-copy" className="max-w-3xl text-sm leading-relaxed text-charcoal">
          Google Analytics is optional. If you allow it, Outdoor Haus records page visits and whether
          you open WhatsApp, request a consultation, or send an enquiry. Your name, email, phone
          number, and message are not included.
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

export function CookieSettingsButton() {
  return (
    <button
      type="button"
      className="text-sm text-charcoal underline-offset-4 hover:underline"
      onClick={() => window.dispatchEvent(new Event(COOKIE_SETTINGS_EVENT))}
    >
      Cookie settings
    </button>
  );
}

export function Analytics({ measurementId }: { measurementId?: string }) {
  const id = measurementIdFrom(measurementId);
  const pathname = usePathname();
  const declineRef = useRef<HTMLButtonElement>(null);
  const [consent, setConsent] = useState<AnalyticsConsent | null | "unknown">("unknown");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [configReady, setConfigReady] = useState(false);
  const [libraryReady, setLibraryReady] = useState(false);

  useEffect(() => {
    let stored: AnalyticsConsent | null = null;
    try {
      stored = parseConsent(window.localStorage.getItem(ANALYTICS_CONSENT_KEY));
    } catch {
      stored = null;
    }
    // The saved choice exists only in the browser, so it cannot be read during server render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setConsent(stored);
  }, []);

  useEffect(() => {
    function openSettings() {
      setSettingsOpen(true);
    }

    window.addEventListener(COOKIE_SETTINGS_EVENT, openSettings);
    return () => window.removeEventListener(COOKIE_SETTINGS_EVENT, openSettings);
  }, []);

  useEffect(() => {
    if (!settingsOpen) return;
    declineRef.current?.focus();
  }, [settingsOpen]);

  useLayoutEffect(() => {
    if (consent === "granted") installDataLayerGuard();
  }, [consent]);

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
    trackPageView(pathname);
    flushAnalyticsQueue();
  }, [consent, configReady, libraryReady, pathname]);

  if (!id) return null;

  function choose(value: AnalyticsConsent) {
    if (!rememberConsent(value)) return;
    onConsentChanged(value, id);
    setConsent(value);
    setSettingsOpen(false);
  }

  const showChoice = consent === null || settingsOpen;

  return (
    <>
      {showChoice ? <ConsentChoice onChoose={choose} declineRef={declineRef} /> : null}
      {consent === "granted" ? (
        <>
          <Script id="outdoor-haus-ga-config" strategy="afterInteractive" onReady={() => setConfigReady(true)}>
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${id}',{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false});`}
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
