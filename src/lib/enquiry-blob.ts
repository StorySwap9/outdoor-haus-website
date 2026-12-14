import { del, get, put } from "@vercel/blob";
import { getVercelOidcToken } from "@vercel/oidc";

const storeIdPattern = /^(?:store_)?[A-Za-z0-9][A-Za-z0-9_-]{7,127}$/;

export function enquiryBlobStoreId(env: NodeJS.ProcessEnv = process.env) {
  const value = env.KITCHEN_BLOB_READ_WRITE_TOKEN_STORE_ID?.trim() ?? "";
  if (!value || value.startsWith("vercel_blob_") || !storeIdPattern.test(value)) return null;
  return value;
}

async function oidcToken() {
  try {
    const token = (await getVercelOidcToken()).trim();
    return token || null;
  } catch {
    return null;
  }
}

export async function enquiryBlobAuth(env: NodeJS.ProcessEnv = process.env) {
  const storeId = enquiryBlobStoreId(env);
  if (!storeId) throw new Error("enquiry_blob_not_configured");
  const oidcTokenValue = await oidcToken();
  if (!oidcTokenValue) throw new Error("enquiry_blob_auth_unavailable");
  return { storeId, oidcToken: oidcTokenValue };
}

function privateAuth(auth: { storeId: string; oidcToken: string }) {
  return {
    access: "private" as const,
    storeId: auth.storeId,
    oidcToken: auth.oidcToken,
    abortSignal: AbortSignal.timeout(8000),
  };
}

export async function putEnquiryBlob(
  env: NodeJS.ProcessEnv,
  pathname: string,
  bytes: Uint8Array,
  contentType: string,
) {
  const auth = await enquiryBlobAuth(env);
  await put(pathname, Buffer.from(bytes), {
    ...privateAuth(auth),
    contentType,
    addRandomSuffix: false,
    cacheControlMaxAge: 60,
  });
}

export async function readEnquiryBlob(env: NodeJS.ProcessEnv, pathname: string) {
  const auth = await enquiryBlobAuth(env);
  return get(pathname, privateAuth(auth));
}

export async function deleteEnquiryBlobs(env: NodeJS.ProcessEnv, pathnames: string[]) {
  if (pathnames.length === 0) return;
  const auth = await enquiryBlobAuth(env);
  await del(pathnames, {
    storeId: auth.storeId,
    oidcToken: auth.oidcToken,
    abortSignal: AbortSignal.timeout(8000),
  });
}
