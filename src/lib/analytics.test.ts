import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ANALYTICS_CONSENT_KEY,
  analyticsEventForClick,
  clearAnalyticsCookies,
  flushAnalyticsQueue,
  installDataLayerGuard,
  measurementIdFrom,
  onConsentChanged,
  pageViewPayload,
  parseConsent,
  resetAnalyticsStateForTests,
  sanitizePath,
  shouldReloadAfterDecline,
  trackGenerateLead,
  trackPageView,
} from "@/lib/analytics";

function queuedCommands(dataLayer: unknown[]) {
  return dataLayer.map((entry) => Array.from(entry as ArrayLike<unknown>));
}

afterEach(() => {
  resetAnalyticsStateForTests();
  vi.unstubAllGlobals();
});

describe("measurement id", () => {
  it("accepts a GA4 measurement id", () => {
    expect(measurementIdFrom(" G-29E2BTSRST ")).toBe("G-29E2BTSRST");
  });

  it("rejects empty, partial, and injected values", () => {
    expect(measurementIdFrom("")).toBeNull();
    expect(measurementIdFrom("G-")).toBeNull();
    expect(measurementIdFrom("G-29E2BTSRST';alert(1)")).toBeNull();
    expect(measurementIdFrom(undefined)).toBeNull();
  });
});

describe("page location", () => {
  it("removes query strings and hashes before a page view", () => {
    expect(sanitizePath("/contact?email=ada@example.com#note")).toBe("/contact");
    expect(pageViewPayload("https://outdoorhaus.ae", "/services/pergolas?phone=971500000000")).toEqual({
      page_path: "/services/pergolas",
      page_location: "https://outdoorhaus.ae/services/pergolas",
    });
    expect(
      pageViewPayload(
        "https://outdoorhaus.ae",
        "/contact",
        "https://outdoorhaus.ae/?email=ada@example.com&phone=971500000000",
      ),
    ).toEqual({
      page_path: "/contact",
      page_location: "https://outdoorhaus.ae/contact",
      page_referrer: "https://outdoorhaus.ae/",
    });
    expect(JSON.stringify(pageViewPayload("https://outdoorhaus.ae", "/services/pergolas?phone=971500000000"))).not.toContain(
      "971",
    );
  });

  it("drops a path that still contains an email", () => {
    expect(sanitizePath("/ada@example.com")).toBeNull();
  });
});

describe("click events", () => {
  it("names a WhatsApp click without returning the link or its message", () => {
    const href = "https://wa.me/971585758644?text=Hello%20there";
    expect(analyticsEventForClick(href, "WhatsApp")).toBe("whatsapp_click");
    expect(JSON.stringify(analyticsEventForClick(href, "WhatsApp"))).not.toContain("971");
    expect(JSON.stringify(analyticsEventForClick(href, "WhatsApp"))).not.toContain("text");
  });

  it("names the consultation link and ignores other contact links", () => {
    expect(analyticsEventForClick("/contact", "Request a Consultation")).toBe("consultation_click");
    expect(analyticsEventForClick("/contact", "Contact")).toBeNull();
    expect(analyticsEventForClick("https://www.instagram.com/outdoor.haus/", "Instagram")).toBeNull();
  });
});

describe("consent", () => {
  it("accepts only granted or denied", () => {
    expect(parseConsent("granted")).toBe("granted");
    expect(parseConsent("denied")).toBe("denied");
    expect(parseConsent("yes")).toBeNull();
  });
});

describe("sending", () => {
  it("does not send a lead or page view without consent and gtag", () => {
    expect(trackGenerateLead()).toBe(false);
    expect(trackPageView("/contact")).toBe(false);
  });

  it("sends a successful lead with no personal fields and strips the page query", async () => {
    const calls: unknown[][] = [];
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => (key === ANALYTICS_CONSENT_KEY ? "granted" : null),
      },
      location: {
        origin: "https://outdoorhaus.ae",
        pathname: "/contact?email=ada@example.com&phone=971500000000",
      },
      document: { title: "Consultation" },
      gtag: (...args: unknown[]) => {
        calls.push(args);
      },
    });

    expect(trackGenerateLead()).toBe(true);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(calls).toEqual([
      [
        "event",
        "generate_lead",
        {
          page_path: "/contact",
          page_location: "https://outdoorhaus.ae/contact",
          transport_type: "beacon",
        },
      ],
    ]);
    expect(JSON.stringify(calls)).not.toContain("ada@");
    expect(JSON.stringify(calls)).not.toContain("971");

    vi.unstubAllGlobals();
  });

  it("holds a lead until analytics is ready, then sends it once", async () => {
    const calls: unknown[][] = [];
    const windowValue: {
      localStorage: { getItem: (key: string) => string | null };
      location: { origin: string; pathname: string };
      document: { title: string };
      gtag?: (...args: unknown[]) => void;
    } = {
      localStorage: {
        getItem: (key: string) => (key === ANALYTICS_CONSENT_KEY ? "granted" : null),
      },
      location: { origin: "https://outdoorhaus.ae", pathname: "/contact" },
      document: { title: "Consultation" },
    };
    vi.stubGlobal("window", windowValue);

    expect(trackGenerateLead()).toBe(false);
    windowValue.gtag = (...args: unknown[]) => {
      calls.push(args);
    };
    expect(flushAnalyticsQueue()).toBe(true);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(flushAnalyticsQueue()).toBe(false);
    expect(calls).toEqual([
      [
        "event",
        "generate_lead",
        {
          page_path: "/contact",
          page_location: "https://outdoorhaus.ae/contact",
          transport_type: "beacon",
        },
      ],
    ]);

    vi.unstubAllGlobals();
  });

  it("records one page view per path", async () => {
    const calls: unknown[][] = [];
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => (key === ANALYTICS_CONSENT_KEY ? "granted" : null),
      },
      location: { origin: "https://outdoorhaus.ae", pathname: "/services/pergolas" },
      document: { title: "Pergolas" },
      gtag: (...args: unknown[]) => {
        calls.push(args);
      },
    });

    expect(trackPageView("/services/pergolas?utm_email=ada@example.com")).toBe(true);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(trackPageView("/services/pergolas")).toBe(false);
    expect(calls).toEqual([
      [
        "event",
        "page_view",
        {
          page_path: "/services/pergolas",
          page_location: "https://outdoorhaus.ae/services/pergolas",
          transport_type: "beacon",
        },
      ],
    ]);

    vi.unstubAllGlobals();
  });
});

function installStubGtag(dataLayer: unknown[]) {
  function gtag(this: unknown, ...args: unknown[]) {
    dataLayer.push(args);
  }
  vi.stubGlobal("window", { dataLayer, gtag });
}

describe("analytics payload guard", () => {
  it("drops WhatsApp URLs and strips personal query strings", () => {
    const dataLayer: unknown[] = [];
    installStubGtag(dataLayer);
    installDataLayerGuard();

    window.gtag?.(
      "event",
      "click",
      { link_url: "https://wa.me/971585758644?text=Hello%20there" },
    );
    window.gtag?.(
      "event",
      "page_view",
      {
        page_path: "/contact?email=ada@example.com",
        page_location: "https://outdoorhaus.ae/contact?email=ada@example.com&phone=971500000000",
      },
    );
    window.gtag?.("event", "whatsapp_click");

    expect(queuedCommands(dataLayer)).toEqual([
      [
        "event",
        "page_view",
        {
          page_path: "/contact",
          page_location: "https://outdoorhaus.ae/contact",
        },
      ],
      ["event", "whatsapp_click"],
    ]);
  });

  it("discards a queued lead when analytics is declined", () => {
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => (key === ANALYTICS_CONSENT_KEY ? "granted" : null),
      },
      location: { origin: "https://outdoorhaus.ae", pathname: "/contact" },
      document: { title: "Consultation" },
    });

    expect(trackGenerateLead()).toBe(false);
    onConsentChanged("denied", "G-29E2BTSRST");
    window.gtag = () => {
      throw new Error("declined analytics should not send");
    };
    expect(flushAnalyticsQueue()).toBe(false);
    expect((window as unknown as Record<string, unknown>)["ga-disable-G-29E2BTSRST"]).toBe(true);
  });

  it("stops later events after a withdrawal and does not emit another page view", async () => {
    const calls: unknown[][] = [];
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => (key === ANALYTICS_CONSENT_KEY ? "granted" : null),
      },
      location: {
        origin: "https://outdoorhaus.ae",
        pathname: "/contact",
        hostname: "outdoorhaus.ae",
        protocol: "https:",
      },
      document: { title: "Consultation" },
      gtag: (...args: unknown[]) => {
        calls.push(args);
      },
    });

    expect(trackPageView("/contact")).toBe(true);
    await new Promise((resolve) => setTimeout(resolve, 0));
    onConsentChanged("denied", "G-29E2BTSRST");
    expect(trackPageView("/services/pergolas")).toBe(false);
    expect(trackGenerateLead()).toBe(false);
    expect(calls.filter((call) => call[0] === "event")).toEqual([
      [
        "event",
        "page_view",
        {
          page_path: "/contact",
          page_location: "https://outdoorhaus.ae/contact",
          transport_type: "beacon",
        },
      ],
    ]);
    expect(calls.at(-1)?.[0]).toBe("consent");
    expect(JSON.stringify(calls.at(-1))).not.toContain("page_view");
  });

  it("keeps only approved events and strips personal parameters", () => {
    const dataLayer: unknown[] = [];
    installStubGtag(dataLayer);
    installDataLayerGuard();

    window.gtag?.("event", "scroll");
    window.gtag?.("event", "user_engagement");
    window.gtag?.("event", "click", { link_url: "https://wa.me/971585758644?text=Hello" });
    window.gtag?.("event", "generate_lead", {
      email: "ada@example.com",
      phone: "971500000000",
      message: "Terrace",
    });
    window.gtag?.("event", "consultation_click", {
      page_location: "https://outdoorhaus.ae/contact?name=Ada",
    });
    window.gtag?.("event", "whatsapp_click", {
      link_url: "https://wa.me/971585758644?text=Hello",
    });
    window.gtag?.("event", "page_view", {
      page_path: "/contact?email=ada@example.com",
      page_location: "https://outdoorhaus.ae/contact?email=ada@example.com",
      page_title: "Ada Example",
    });
    window.gtag?.("config", "G-29E2BTSRST", {
      send_page_view: true,
      page_location: "https://outdoorhaus.ae/?phone=971500000000",
      user_id: "ada@example.com",
    });

    expect(queuedCommands(dataLayer)).toEqual([
      ["event", "generate_lead"],
      [
        "event",
        "consultation_click",
        { page_location: "https://outdoorhaus.ae/contact" },
      ],
      ["event", "whatsapp_click"],
      [
        "event",
        "page_view",
        {
          page_path: "/contact",
          page_location: "https://outdoorhaus.ae/contact",
        },
      ],
      [
        "config",
        "G-29E2BTSRST",
        {
          send_page_view: false,
          allow_google_signals: false,
          allow_ad_personalization_signals: false,
          page_location: "https://outdoorhaus.ae/",
        },
      ],
    ]);
    expect(JSON.stringify(dataLayer)).not.toContain("ada@");
    expect(JSON.stringify(dataLayer)).not.toContain("971");
    expect(JSON.stringify(dataLayer)).not.toContain("wa.me");
    expect(JSON.stringify(dataLayer)).not.toContain("Terrace");
  });

  it("deletes Google Analytics cookies and leaves unrelated cookies", () => {
    let cookie = "_ga=GA1.1.111; _ga_29E2BTSRST=GS1.1; _gid=GA1.1; theme=sand";
    const documentStub = {
      get cookie() {
        return cookie;
      },
      set cookie(value: string) {
        const name = value.split("=")[0]?.trim() ?? "";
        cookie = cookie
          .split(";")
          .map((part) => part.trim())
          .filter((part) => part && !part.startsWith(`${name}=`))
          .join("; ");
      },
    };
    vi.stubGlobal("document", documentStub);
    vi.stubGlobal("window", {
      location: { hostname: "outdoorhaus.ae", protocol: "https:" },
    });

    clearAnalyticsCookies("G-29E2BTSRST");
    expect(cookie).toBe("theme=sand");
  });
});

describe("consent withdrawal", () => {
  it("reloads only when a visitor changes an existing allow decision to decline", () => {
    expect(shouldReloadAfterDecline("granted", "denied")).toBe(true);
    expect(shouldReloadAfterDecline("denied", "denied")).toBe(false);
    expect(shouldReloadAfterDecline(null, "denied")).toBe(false);
    expect(shouldReloadAfterDecline("denied", "granted")).toBe(false);
  });
});
