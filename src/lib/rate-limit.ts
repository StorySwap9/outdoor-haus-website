/**
 * Production rate limiting uses Upstash Redis over HTTPS so it works across
 * Vercel serverless instances. An in-memory limiter is intentionally not used:
 * each serverless instance has its own memory, so it would not enforce a shared limit.
 *
 * Production and local development use UPSTASH_REDIS_REST_URL and
 * UPSTASH_REDIS_REST_TOKEN. Ordinary Preview uses JOURNAL_PREVIEW_REDIS_URL and
 * JOURNAL_PREVIEW_REDIS_TOKEN. Journal storage uses that same selection.
 *
 * The custom staging environment uses only RATELIMIT_KV_REST_API_URL and
 * RATELIMIT_KV_REST_API_TOKEN. A missing or non-HTTPS pair fails closed and does
 * not read the Journal or production credentials.
 *
 * Outside production, a missing Upstash configuration skips limiting and logs a warning.
 * In production, and on staging, a missing or failing limiter rejects the request.
 */

const WINDOW_SECONDS = 600;
const MAX_REQUESTS = 5;
let warnedAboutMissingLimiter = false;

export type RateLimitResult =
  | { ok: true; skipped?: boolean }
  | { ok: false; reason: "limited"; retryAfter: number }
  | { ok: false; reason: "unconfigured" }
  | { ok: false; reason: "unavailable" };

type UpstashConfig = {
  url: string;
  token: string;
};

function httpsRestConfig(urlValue: string | undefined, tokenValue: string | undefined): UpstashConfig | null {
  const url = urlValue?.trim() ?? "";
  const token = tokenValue?.trim() ?? "";
  if (!url || !token || !url.startsWith("https://")) return null;
  return { url: url.replace(/\/$/, ""), token };
}

export function readUpstashConfig(env: NodeJS.ProcessEnv = process.env): UpstashConfig | null {
  const preview = env.VERCEL_ENV === "preview";
  return httpsRestConfig(
    preview ? env.JOURNAL_PREVIEW_REDIS_URL : env.UPSTASH_REDIS_REST_URL,
    preview ? env.JOURNAL_PREVIEW_REDIS_TOKEN : env.UPSTASH_REDIS_REST_TOKEN,
  );
}

export function readRateLimitConfig(env: NodeJS.ProcessEnv = process.env): UpstashConfig | null {
  if (env.VERCEL_TARGET_ENV === "staging") {
    return httpsRestConfig(env.RATELIMIT_KV_REST_API_URL, env.RATELIMIT_KV_REST_API_TOKEN);
  }
  return readUpstashConfig(env);
}

function clientAddress(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
  const realIp = request.headers.get("x-real-ip")?.trim() ?? "";
  const address = (forwarded || realIp || "unknown").replace(/[^\w.:-]/g, "").slice(0, 64);
  return address || "unknown";
}

export async function limitEnquiry(
  request: Request,
  fetchImpl: typeof fetch = fetch,
  env: NodeJS.ProcessEnv = process.env,
  scope: "enquiry" | "kitchen-admin" | "consultation" = "enquiry",
): Promise<RateLimitResult> {
  const config = readRateLimitConfig(env);

  if (!config) {
    if (env.NODE_ENV === "production" || env.VERCEL_TARGET_ENV === "staging") {
      console.error("[enquiry] rate_limit_not_configured");
      return { ok: false, reason: "unconfigured" };
    }

    if (!warnedAboutMissingLimiter) {
      warnedAboutMissingLimiter = true;
      console.warn(
        "[enquiry] Upstash rate limiting is not configured. Requests are not rate limited outside production.",
      );
    }
    return { ok: true, skipped: true };
  }

  const bucket = Math.floor(Date.now() / (WINDOW_SECONDS * 1000));
  const key = `${scope}:${clientAddress(request)}:${bucket}`;

  try {
    const response = await fetchImpl(`${config.url}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        ["INCR", key],
        ["EXPIRE", key, String(WINDOW_SECONDS), "NX"],
      ]),
      cache: "no-store",
    });

    if (!response.ok) {
      console.error("[enquiry] rate_limit_http", { status: response.status });
      return { ok: false, reason: "unavailable" };
    }

    const body = (await response.json()) as Array<{ result?: unknown }>;
    const count = Number(body[0]?.result);

    if (!Number.isFinite(count)) {
      console.error("[enquiry] rate_limit_parse");
      return { ok: false, reason: "unavailable" };
    }

    if (count > MAX_REQUESTS) {
      return { ok: false, reason: "limited", retryAfter: WINDOW_SECONDS };
    }

    return { ok: true };
  } catch (error) {
    console.error("[enquiry] rate_limit_error", {
      message: error instanceof Error ? error.message : "unknown",
    });
    return { ok: false, reason: "unavailable" };
  }
}
