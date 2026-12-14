import { randomUUID } from "node:crypto";
import { del, get, put } from "@vercel/blob";
import { getVercelOidcToken } from "@vercel/oidc";
import sharp from "sharp";
import { JournalError } from "./store";

const variants = ["mobile", "full"] as const;
type Variant = typeof variants[number];
const path = (id: string, variant: Variant) => `journal/${id}/${variant}.webp`;
const storeIdPattern = /^(?:store_)?[A-Za-z0-9][A-Za-z0-9_-]{7,127}$/;

function journalStagingStoreId(env: NodeJS.ProcessEnv) {
  const value = env.JOURNAL_BLOB_READ_WRITE_TOKEN_STORE_ID?.trim() ?? "";
  if (!value || value.startsWith("vercel_blob_") || !storeIdPattern.test(value)) return null;
  return value;
}

async function journalBlobAuth(env: NodeJS.ProcessEnv = process.env) {
  if (env.VERCEL_TARGET_ENV !== "staging") return null;
  const storeId = journalStagingStoreId(env);
  if (!storeId) {
    console.error("[journal] blob_not_configured");
    throw new JournalError("Image storage is unavailable. Try again shortly.");
  }
  let oidcToken = "";
  try {
    oidcToken = (await getVercelOidcToken()).trim();
  } catch {
    oidcToken = "";
  }
  if (!oidcToken) {
    console.error("[journal] blob_auth_unavailable");
    throw new JournalError("Image storage is unavailable. Try again shortly.");
  }
  return { storeId, oidcToken };
}

function authOptions(auth: { storeId: string; oidcToken: string } | null) {
  return auth ? { storeId: auth.storeId, oidcToken: auth.oidcToken } : {};
}

export async function uploadMedia(file: File) {
  if (!file.size || file.size > 2_000_000) throw new JournalError("Choose an image up to 2 MB.");
  let images: Buffer[];
  try {
    const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 25_000_000, failOn: "warning" });
    const info = await image.metadata();
    if (!["jpeg", "png", "webp"].includes(info.format) || (info.pages ?? 1) > 1) throw new Error("Invalid format");
    images = await Promise.all([720, 1600].map((width) => image.clone().rotate()
      .resize({ width, height: width, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 78 }).toBuffer()));
  } catch {
    throw new JournalError("Choose a static JPEG, PNG or WebP up to 25 megapixels.");
  }
  if (images.reduce((size, image) => size + image.length, 0) > 750_000) throw new JournalError("The optimized image is too large.");
  const id = randomUUID();
  const auth = await journalBlobAuth();
  try {
    await Promise.allSettled(variants.map((variant, index) => put(path(id, variant), images[index], {
      access: "private",
      contentType: "image/webp",
      abortSignal: AbortSignal.timeout(8000),
      ...authOptions(auth),
    }))).then((results) => {
      if (results.some((result) => result.status === "rejected")) throw new Error("Image storage write failed");
    });
  } catch {
    await deleteMedia(id);
    throw new JournalError("Image storage is unavailable. Try again shortly.");
  }
  return id;
}

export async function deleteMedia(id: string) {
  try {
    const auth = await journalBlobAuth();
    await del(variants.map((variant) => path(id, variant)), {
      abortSignal: AbortSignal.timeout(5000),
      ...authOptions(auth),
    });
  } catch {
    console.warn("Journal media cleanup needs retry", { id });
  }
}

export async function readMedia(id: string, variant: Variant) {
  const auth = await journalBlobAuth();
  const result = await get(path(id, variant), {
    access: "private",
    abortSignal: AbortSignal.timeout(8000),
    ...authOptions(auth),
  });
  return result?.stream ?? null;
}
