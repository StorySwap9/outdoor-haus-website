import { timingSafeEqual } from "node:crypto";
import { deliverKitchenNotification } from "@/lib/kitchen-notifications";

function acceptedSecret(presented: string, secret: string | undefined) {
  const configured = secret?.trim() ?? "";
  if (configured.length < 32) return false;
  const authorization = Buffer.from(presented);
  const expected = Buffer.from(`Bearer ${configured}`);
  return authorization.length === expected.length && timingSafeEqual(authorization, expected);
}

function authorized(request: Request) {
  const presented = request.headers.get("authorization") ?? "";
  return acceptedSecret(presented, process.env.KITCHEN_NOTIFICATION_WORKER_SECRET)
    || acceptedSecret(presented, process.env.CRON_SECRET);
}

async function handle(request: Request) {
  const headers = { "cache-control": "no-store" };
  if (!authorized(request)) return Response.json({ ok: false }, { status: 401, headers });

  let processed = 0;
  try {
    while (processed < 3 && await deliverKitchenNotification()) processed += 1;
    return Response.json({ ok: true, processed }, { headers });
  } catch {
    console.error("[kitchen-enquiry] notification_worker_failed");
    return Response.json({ ok: false }, { status: 503, headers });
  }
}

export function GET(request: Request) {
  return handle(request);
}

export function POST(request: Request) {
  return handle(request);
}
