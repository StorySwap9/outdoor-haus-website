/**
 * Production rate limiting uses Upstash Redis over HTTPS so it works across
 * Vercel serverless instances. An in-memory limiter is intentionally not used:
 * each serverless instance has its own memory, so it would not enforce a shared limit.
 *
 * Required in production:
 * - UPSTASH_REDIS_REST_URL
 * - UPSTASH_REDIS_REST_TOKEN
 *
 * Outside production, a missing Upstash configuration skips limiting and logs a warning.
 * In production, a missing or failing limiter rejects the request.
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

export function readUpstashConfig(env: NodeJS.ProcessEnv = process.env): UpstashConfig | null {
  const preview = env.VERCEL_ENV === "preview";
  const url = (preview ? env.JOURNAL_PREVIEW_REDIS_URL : env.UPSTASH_REDIS_REST_URL)?.trim() ?? "";
  const token = (preview ? env.JOURNAL_PREVIEW_REDIS_TOKEN : env.UPSTASH_REDIS_REST_TOKEN)?.trim() ?? "";

  if (!url || !token || !url.startsWith("https://")) {
    return null;
  }

  return { url: url.replace(/\/$/, ""), token };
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
  const config = readUpstashConfig(env);

  if (!config) {
    if (env.NODE_ENV === "production") {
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
