import fs from "node:fs";
import path from "node:path";

/**
 * Use an approved file in /public when it exists. Otherwise keep the
 * local placeholder so the page never requests a missing image.
 */
export function resolvePublicImage(preferred: string, fallback: string) {
  const relative = preferred.replace(/^\/+/, "");
  const filePath = path.join(process.cwd(), "public", relative);

  if (fs.existsSync(filePath)) {
    return { src: preferred, isPlaceholder: false };
  }

  return { src: fallback, isPlaceholder: true };
}
