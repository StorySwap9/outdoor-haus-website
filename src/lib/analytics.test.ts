import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ANALYTICS_CONSENT_KEY,
  analyticsEventForClick,
  clearAnalyticsCookies,
  consentState,
  flushAnalyticsQueue,
  googleTagBootstrap,
  installDataLayerGuard,
  measurementIdFrom,
  noteAutomaticPageView,
  sanitizeKitchenParams,
  trackKitchenEvent,
  onConsentChanged,
  pageViewPayload,
  parseClickIds,
  parseConsent,
  rememberClickIds,
  resetAnalyticsStateForTests,
  sanitizePath,
  shouldReloadAfterDecline,
  trackGenerateLead,
  trackPageView,
  urlForGoogleTag,
  urlWithoutTrackingParams,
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

  it("counts the tag's load page view once and sends one for every later path, including a return", () => {
    const calls: unknown[][] = [];
    vi.stubGlobal("window", {
      localStorage: { getItem: () => "granted" },
      location: { origin: "https://outdoorhaus.ae", pathname: "/outdoor-kitchens", search: "" },
      document: { referrer: "", querySelector: () => null },
      gtag: (...args: unknown[]) => {
        calls.push(args);
      },
    });

    expect(noteAutomaticPageView("/outdoor-kitchens")).toBe(true);
    expect(trackPageView("/outdoor-kitchens")).toBe(false);
    expect(trackPageView("/outdoor-kitchens/essential")).toBe(true);
    expect(trackPageView("/outdoor-kitchens/essential")).toBe(false);
    expect(trackPageView("/outdoor-kitchens")).toBe(true);
    expect(calls.map((call) => (call[2] as { page_path?: string }).page_path)).toEqual([
      "/outdoor-kitchens/essential",
      "/outdoor-kitchens",
    ]);
    expect(JSON.stringify(calls)).not.toContain("@");
  });

  it("leaves campaign ids on the tag landing view and off the next application view", () => {
    const calls: unknown[][] = [];
    vi.stubGlobal("window", {
      localStorage: { getItem: () => "granted" },
      location: {
        origin: "https://outdoorhaus.ae",
        pathname: "/",
        search: "?gclid=CjwKCAjwtest&email=ada@example.com",
      },
      document: { referrer: "https://ads.example/?email=ada@example.com", querySelector: () => null },
      gtag: (...args: unknown[]) => {
        calls.push(args);
      },
    });

    rememberClickIds("?gclid=CjwKCAjwtest&email=ada@example.com");
    expect(noteAutomaticPageView("/")).toBe(true);
    expect(calls).toEqual([]);
    window.location.pathname = "/outdoor-kitchens";
    window.location.search = "";
    expect(trackPageView("/outdoor-kitchens")).toBe(true);
    expect(JSON.stringify(calls)).not.toContain("gclid");
    expect(JSON.stringify(calls)).not.toContain("ada@");
  });

  it("sends journal fields on a later article visit, not on the direct landing", () => {
    const calls: unknown[][] = [];
    const pathname = "/journal/planning-shade";
    vi.stubGlobal("window", {
      localStorage: { getItem: () => "granted" },
      location: { origin: "https://outdoorhaus.ae", pathname: "/", search: "" },
      document: {
        referrer: "",
        querySelector: () => ({ dataset: { journalSlug: "planning-shade", journalCategory: "Technical Guides" } }),
      },
      gtag: (...args: unknown[]) => {
        calls.push(args);
      },
    });

    expect(noteAutomaticPageView(pathname)).toBe(true);
    expect(calls).toEqual([]);
    window.location.pathname = "/";
    expect(trackPageView("/")).toBe(true);
    window.location.pathname = pathname;
    expect(trackPageView(pathname)).toBe(true);
    expect(calls).toEqual([
      [
        "event",
        "page_view",
        {
          page_path: "/",
          page_location: "https://outdoorhaus.ae/",
          transport_type: "beacon",
        },
      ],
      [
        "event",
        "page_view",
        {
          page_path: pathname,
          page_location: `https://outdoorhaus.ae${pathname}`,
          article_slug: "planning-shade",
          article_category: "Technical Guides",
          transport_type: "beacon",
        },
      ],
    ]);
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
    let cookie = "_ga=GA1.1.111; _ga_29E2BTSRST=GS1.1; _gid=GA1.1; _gcl_aw=GCL.1; _gcl_au=1.1; theme=sand";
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

describe("Google Ads attribution", () => {
  it("keeps allowlisted click ids and drops personal query values", () => {
    const search = "?gclid=CjwKCAjwtest&gbraid=gbraidTest1&wbraid=wbraidTest1&email=ada@example.com&phone=971500000000&text=Hello";
    expect(parseClickIds(search)).toBe("gclid=CjwKCAjwtest&gbraid=gbraidTest1&wbraid=wbraidTest1");
    expect(parseClickIds("?gclid=971585758644")).toBe("");
    expect(parseClickIds("?gclid=ada@example.com")).toBe("");
    expect(urlWithoutTrackingParams(`https://outdoorhaus.ae/contact${search}&utm_source=google`)).toBe(
      "/contact?utm_source=google",
    );
    rememberClickIds(search);
    expect(urlForGoogleTag(`https://outdoorhaus.ae/contact${search}&utm_source=google`)).toBe(
      "/contact?gclid=CjwKCAjwtest&gbraid=gbraidTest1&wbraid=wbraidTest1&utm_source=google",
    );
    expect(urlForGoogleTag("https://outdoorhaus.ae/services/pergolas")).toBe(
      "/services/pergolas?gclid=CjwKCAjwtest&gbraid=gbraidTest1&wbraid=wbraidTest1",
    );
  });

  it("does not enable advertising storage or send a click id before consent", () => {
    expect(consentState("denied").ad_storage).toBe("denied");
    expect(consentState("granted")).toMatchObject({
      analytics_storage: "granted",
      ad_storage: "granted",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });
    const script = googleTagBootstrap("G-29E2BTSRST");
    expect(script.indexOf('"ad_storage":"denied"')).toBeLessThan(script.indexOf('"ad_storage":"granted"'));
    expect(script).not.toContain('"ad_user_data":"granted"');
    expect(script).not.toContain('"ad_personalization":"granted"');
    expect(script).toContain("send_page_view:false");
    expect(script).not.toContain("gclid");
    expect(script).not.toContain("page_location");
    expect(script.indexOf("gtag('consent','default'")).toBeLessThan(script.indexOf("gtag('consent','update'"));
    expect(script.indexOf("gtag('consent','update'")).toBeLessThan(script.indexOf("gtag('config'"));
    expect(googleTagBootstrap("not-an-id")).toBe("");

    const writes: string[] = [];
    vi.stubGlobal("window", {
      localStorage: {
        getItem: () => null,
        setItem: (key: string) => {
          writes.push(key);
        },
      },
      location: { origin: "https://outdoorhaus.ae", pathname: "/", search: "?gclid=CjwKCAjwtest" },
      document: { title: "Home", referrer: "" },
      gtag: () => {
        throw new Error("analytics should not load before consent");
      },
    });

    expect(rememberClickIds("?gclid=CjwKCAjwtest&email=ada@example.com")).toBe("gclid=CjwKCAjwtest");
    expect(trackPageView("/")).toBe(false);
    expect(trackGenerateLead()).toBe(false);
    expect(writes).toEqual([]);
  });

  it("attaches click ids to the first page view only and sends one lead without them", async () => {
    const calls: unknown[][] = [];
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => (key === ANALYTICS_CONSENT_KEY ? "granted" : null),
      },
      location: {
        origin: "https://outdoorhaus.ae",
        pathname: "/contact",
        search: "?gclid=CjwKCAjwtest&email=ada@example.com",
      },
      document: { title: "Consultation", referrer: "https://outdoorhaus.ae/?gclid=CjwKCAjwtest&email=ada@example.com" },
      gtag: (...args: unknown[]) => {
        calls.push(args);
      },
    });

    rememberClickIds("?gclid=CjwKCAjwtest&email=ada@example.com&phone=971500000000");
    expect(trackPageView("/")).toBe(true);
    expect(trackPageView("/contact")).toBe(true);
    expect(trackGenerateLead()).toBe(true);
    expect(trackGenerateLead()).toBe(false);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(trackGenerateLead()).toBe(true);

    const events = calls.filter((call) => call[0] === "event");
    expect(events).toEqual([
      [
        "event",
        "page_view",
        {
          page_path: "/",
          page_location: "https://outdoorhaus.ae/?gclid=CjwKCAjwtest",
          page_referrer: "https://outdoorhaus.ae/",
          transport_type: "beacon",
        },
      ],
      [
        "event",
        "page_view",
        {
          page_path: "/contact",
          page_location: "https://outdoorhaus.ae/contact",
          page_referrer: "https://outdoorhaus.ae/",
          transport_type: "beacon",
        },
      ],
      [
        "event",
        "generate_lead",
        {
          page_path: "/contact",
          page_location: "https://outdoorhaus.ae/contact",
          page_referrer: "https://outdoorhaus.ae/",
          transport_type: "beacon",
        },
      ],
      [
        "event",
        "generate_lead",
        {
          page_path: "/contact",
          page_location: "https://outdoorhaus.ae/contact",
          page_referrer: "https://outdoorhaus.ae/",
          transport_type: "beacon",
        },
      ],
    ]);
    expect(JSON.stringify(events.slice(1))).not.toContain("gclid");
    expect(JSON.stringify(events)).not.toContain("ada@");
    expect(JSON.stringify(events)).not.toContain("971");
  });

  it("does not copy a remembered click id onto a page that no longer has one", async () => {
    const calls: unknown[][] = [];
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => (key === ANALYTICS_CONSENT_KEY ? "granted" : null),
      },
      location: { origin: "https://outdoorhaus.ae", pathname: "/contact", search: "" },
      document: { title: "Consultation", referrer: "" },
      gtag: (...args: unknown[]) => {
        calls.push(args);
      },
    });

    rememberClickIds("?gclid=CjwKCAjwtest&email=ada@example.com");
    expect(trackPageView("/contact")).toBe(true);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(JSON.stringify(calls)).not.toContain("gclid");
    expect(JSON.stringify(calls)).not.toContain("ada@");
  });
});

describe("kitchen analytics", () => {
  it("sends catalog ids and drops contact details", () => {
    const dataLayer: unknown[] = [];
    installStubGtag(dataLayer);
    installDataLayerGuard();
    window.gtag?.("event", "submit_kitchen_enquiry", {
      kitchen_model: "essential",
      email: "amina@example.com",
      phone: "+971501234567",
      requirements: "A door on the left",
      page_path: "/outdoor-kitchens/configure",
    });
    window.gtag?.("event", "purchase", { kitchen_model: "essential" });
    expect(queuedCommands(dataLayer)).toEqual([
      [
        "event",
        "submit_kitchen_enquiry",
        { kitchen_model: "essential", page_path: "/outdoor-kitchens/configure" },
      ],
    ]);
    expect(sanitizeKitchenParams({ email: "amina@example.com", equipment: "reserve" })).toEqual({
      equipment: "reserve",
    });
  });

  it("does not send a kitchen event before consent", () => {
    vi.stubGlobal("window", {
      localStorage: { getItem: () => null },
      location: { pathname: "/outdoor-kitchens" },
      gtag: vi.fn(),
    });
    expect(trackKitchenEvent("view_kitchen_collection")).toBe(false);
    expect(window.gtag).not.toHaveBeenCalled();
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

it("attributes the existing page view and lead events to a journal article once", () => {
  const gtag = vi.fn();
  const pathname = "/journal/planning-shade";
  vi.stubGlobal("window", {
    localStorage: { getItem: () => "granted" },
    location: { origin: "https://outdoorhaus.ae", pathname },
    document: { querySelector: () => ({ dataset: { journalSlug: "planning-shade", journalCategory: "Technical Guides" } }) },
    gtag,
  });

  expect(trackPageView(pathname)).toBe(true);
  expect(trackPageView(pathname)).toBe(false);
  expect(trackGenerateLead()).toBe(true);
  expect(trackGenerateLead()).toBe(false);
  expect(gtag.mock.calls.map(([command, event, params]) => [command, event, params.article_slug, params.article_category]))
    .toEqual([
      ["event", "page_view", "planning-shade", "Technical Guides"],
      ["event", "generate_lead", "planning-shade", "Technical Guides"],
    ]);
});
