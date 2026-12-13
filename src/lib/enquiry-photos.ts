export const MAX_ENQUIRY_PHOTOS = 4;
export const MAX_ENQUIRY_PHOTO_BYTES = 900_000;
export const MAX_ENQUIRY_UPLOAD_BYTES = MAX_ENQUIRY_PHOTOS * MAX_ENQUIRY_PHOTO_BYTES + 20_000;

export type EnquiryPhotoType = "image/jpeg" | "image/png" | "image/webp";

export type EnquiryAttachment = {
  filename: string;
  contentType: EnquiryPhotoType;
  content: Buffer;
};

const extensions: Record<EnquiryPhotoType, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export function sniffImageType(bytes: Uint8Array): EnquiryPhotoType | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
}

export async function attachmentsFromFiles(files: readonly File[]): Promise<EnquiryAttachment[] | string> {
  const present = files.filter((file) => file.size > 0);
  if (present.length > MAX_ENQUIRY_PHOTOS) {
    return "Attach up to 4 photographs.";
  }

  const attachments: EnquiryAttachment[] = [];
  for (const [index, file] of present.entries()) {
    if (file.size > MAX_ENQUIRY_PHOTO_BYTES) {
      return "Each photograph must be 900 KB or smaller.";
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    const contentType = sniffImageType(bytes);
    if (!contentType) {
      return "Use JPEG, PNG, or WebP photographs.";
    }
    attachments.push({
      filename: `site-photograph-${index + 1}.${extensions[contentType]}`,
      contentType,
      content: Buffer.from(bytes),
    });
  }
  return attachments;
}
