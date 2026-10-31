export type EnquiryMailConfig = {
  apiKey: string;
  to: string;
  from: string;
};

const plainEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function emailFromHeader(value: string) {
  const wrapped = value.match(/<([^<>\s]+)>/);
  return (wrapped?.[1] ?? value).trim();
}

/**
 * Reads server-only Resend settings. Returns null when any value is missing
 * or malformed so the route can say email delivery is not configured.
 */
export function readEnquiryMailConfig(
  env: NodeJS.ProcessEnv = process.env,
): EnquiryMailConfig | null {
  const apiKey = env.RESEND_API_KEY?.trim() ?? "";
  const to = env.ENQUIRY_TO_EMAIL?.trim() ?? "";
  const from = env.ENQUIRY_FROM_EMAIL?.trim() ?? "";

  if (!apiKey || !to || !from) {
    return null;
  }

  if (apiKey.startsWith("NEXT_PUBLIC_") || !plainEmail.test(to) || !plainEmail.test(emailFromHeader(from))) {
    return null;
  }

  return { apiKey, to, from };
}
