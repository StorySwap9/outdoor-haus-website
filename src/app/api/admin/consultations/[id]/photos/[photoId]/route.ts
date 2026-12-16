import { sessionFromRequest } from "@/lib/admin-guard";
import { readConsultationPhoto } from "@/lib/consultation-store";

export async function GET(request: Request, context: { params: Promise<{ id: string; photoId: string }> }) {
  if (!await sessionFromRequest(request)) {
    return new Response(null, { status: 401, headers: { "cache-control": "no-store" } });
  }

  const { id, photoId } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id) || !/^[0-9a-f-]{36}$/i.test(photoId)) {
    return new Response(null, { status: 404, headers: { "cache-control": "no-store" } });
  }

  let photo: Awaited<ReturnType<typeof readConsultationPhoto>>;
  try {
    photo = await readConsultationPhoto(id, photoId);
  } catch {
    return new Response(null, { status: 503, headers: { "cache-control": "no-store" } });
  }
  if (!photo) return new Response(null, { status: 404, headers: { "cache-control": "no-store" } });
  if (photo.contentType !== "image/jpeg" && photo.contentType !== "image/png" && photo.contentType !== "image/webp") {
    return new Response(null, { status: 404, headers: { "cache-control": "no-store" } });
  }

  return new Response(new Uint8Array(photo.bytes), {
    headers: {
      "content-type": photo.contentType,
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
      "content-disposition": "inline; filename=\"site-photograph\"",
    },
  });
}
