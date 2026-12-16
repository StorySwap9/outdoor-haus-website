const enquiryId = /^\/admin\/(?:enquiries|consultations)\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const previewId = /^\/admin\/journal\/preview\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const sections = new Set(["/admin/journal", "/admin/enquiries", "/admin/consultations"]);

// Sign-in and sign-out may only return to an admin page on this site.
export function adminReturnPath(value: string | undefined, fallback = "/admin/journal") {
  if (!value || value.length > 200 || value !== value.trim()) return fallback;
  if (/[\u0000-\u0020\\]/.test(value) || value.startsWith("//") || value.includes("%")) return fallback;
  const pathname = value.split("?")[0]?.split("#")[0] ?? "";
  if (!pathname.startsWith("/") || pathname.startsWith("//") || pathname.includes("://") || pathname.includes("..")) return fallback;
  if (sections.has(pathname) || enquiryId.test(pathname) || previewId.test(pathname)) return pathname;
  return fallback;
}
