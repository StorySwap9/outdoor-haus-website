import { createHmac, timingSafeEqual } from "node:crypto";
export const runtime = "nodejs";
export const maxDuration = 30;
const reply = (text: string, status = 200) => new Response(text, { status, headers: { "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8" } });
function equal(a: string, b: string) {
  const left = Buffer.from(a), right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}
// Choose a random verify token. It is not the Meta app secret.
export async function GET(request: Request) {
  const token = process.env.META_WHATSAPP_VERIFY_TOKEN;
  if (!token) return reply("Not configured", 503);
  const q = new URL(request.url).searchParams;
  const challenge = q.get("hub.challenge") ?? "";
  if (q.get("hub.mode") !== "subscribe" || !/^\d{1,40}$/.test(challenge) || !equal(q.get("hub.verify_token") ?? "", token)) return reply("Forbidden", 403);
  return reply(challenge);
}
// Receive-only: authenticate Meta, forward exact signed bytes to private Project
// Desk, and acknowledge only when its persistent inbox has accepted the event.
export async function POST(request: Request) {
  const secret = process.env.META_WHATSAPP_APP_SECRET;
  const endpoint = process.env.PROJECT_DESK_WHATSAPP_RECEIVER_URL;
  const authorization = process.env.PROJECT_DESK_SERVICE_TOKEN;
  if (!secret || !endpoint || !authorization) return reply("Not configured", 503);
  let target: URL;
  try { target = new URL(endpoint); } catch { return reply("Not configured", 503); }
  if (target.protocol !== "https:" || !target.hostname.endsWith(".chatgpt.site") || target.pathname !== "/api/whatsapp/receive" || target.username || target.password || target.search || target.hash || target.port) return reply("Not configured", 503);
  if (Number(request.headers.get("content-length") || "0") > 1048576) return reply("Too large", 413);
  const raw = Buffer.from(await request.arrayBuffer());
  if (raw.length > 1048576) return reply("Too large", 413);
  const signature = request.headers.get("x-hub-signature-256") || "";
  const expected = "sha256=" + createHmac("sha256", secret).update(raw).digest("hex");
  if (!equal(signature, expected)) return reply("Forbidden", 403);
  try {
    const payload = JSON.parse(raw.toString("utf8"));
    if (payload?.object !== "whatsapp_business_account") return reply("Ignored");
  } catch { return reply("Invalid JSON", 400); }
  try {
    const result = await fetch(target, {
      method: "POST", redirect: "error", cache: "no-store",
      headers: { "Content-Type": "application/json", "X-Hub-Signature-256": signature, "OAI-Sites-Authorization": "Bearer " + authorization },
      body: new Uint8Array(raw),
      signal: AbortSignal.timeout(10000),
    });
    if (!result.ok) return reply("Receiver unavailable", 503);
    // Require explicit acknowledgement, not a generic HTML page or redirect.
    const ack = await result.json();
    return ack?.accepted === true ? reply("EVENT_RECEIVED") : reply("Receiver unavailable", 503);
  } catch { return reply("Receiver unavailable", 503); }
}
