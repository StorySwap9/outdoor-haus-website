import sharp from "sharp";
import { sniffImageType, MAX_ENQUIRY_PHOTO_BYTES, MAX_ENQUIRY_PHOTOS } from "@/lib/enquiry-photos";
import type { NewKitchenPhoto } from "@/lib/kitchen-record";

export async function consultationPhotosFromFiles(files: readonly File[]) {
  const present = files.filter((file) => file.size > 0);
  if (present.length > MAX_ENQUIRY_PHOTOS) return { error: "Attach up to 4 photographs." as const };
  const photos: NewKitchenPhoto[] = [];
  const hashes: Uint8Array[] = [];
  for (const file of present) {
    if (file.size > MAX_ENQUIRY_PHOTO_BYTES) return { error: "Each photograph must be 900 KB or smaller." as const };
    const bytes = new Uint8Array(await file.arrayBuffer());
    hashes.push(bytes);
    if (!sniffImageType(bytes)) return { error: "Use JPEG, PNG, or WebP photographs." as const };
    try {
      const source = sharp(bytes, { limitInputPixels: 25_000_000, failOn: "warning" });
      const metadata = await source.metadata();
      if ((metadata.pages ?? 1) !== 1) throw new Error("Animated image");
      const smaller = await source.rotate().resize({
        width: 1600, height: 1600, fit: "inside", withoutEnlargement: true,
      }).webp({ quality: 78 }).toBuffer();
      photos.push({ bytes: smaller, contentType: "image/webp" });
    } catch {
      return { error: "Choose a readable JPEG, PNG, or WebP photograph up to 25 megapixels." as const };
    }
  }
  return { photos, hashes };
}
