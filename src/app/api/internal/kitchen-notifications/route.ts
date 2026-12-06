import { timingSafeEqual } from "node:crypto";
import { deliverKitchenNotification } from "@/lib/kitchen-notifications";

export async function POST(request: Request) {
  const secret = process.env.KITCHEN_NOTIFICATION_WORKER_SECRET?.trim();
  const authorization = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret ?? ""}`);
  const headers = { "cache-control": "no-store" };
  if (!secret || secret.length < 32 || authorization.length !== expected.length ||
      !timingSafeEqual(authorization, expected)) {
    return Response.json({ ok: false }, { status: 401, headers });
  }

  let processed = 0;
  try {
    while (processed < 3 && await deliverKitchenNotification()) processed += 1;
    return Response.json({ ok: true, processed }, { headers });
  } catch {
    console.error("[kitchen-enquiry] notification_worker_failed");
    return Response.json({ ok: false }, { status: 503, headers });
  }
}
