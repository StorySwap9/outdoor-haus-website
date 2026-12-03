import { isJournalAdmin } from "@/lib/journal/auth";
import { readKitchenPhoto } from "@/lib/kitchens/store";

const privateHeaders = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };

export async function GET(_request: Request, { params }: { params: Promise<{ reference: string; photo: string }> }) {
  if (!await isJournalAdmin()) return new Response(null, { status: 404, headers: privateHeaders });
  const { reference, photo } = await params;
  try {
    const image = await readKitchenPhoto(reference, photo);
    return image ? new Response(new Uint8Array(image), {
      headers: { ...privateHeaders, "Content-Type": "image/webp" },
    }) : new Response(null, { status: 404, headers: privateHeaders });
  } catch {
    return new Response(null, { status: 503, headers: privateHeaders });
  }
}
