import { enquiryBlobStoreId } from "@/lib/enquiry-blob";

export type ConsultationCredentialProblem =
  | "missing_redis_url"
  | "invalid_redis_url"
  | "missing_redis_token"
  | "invalid_redis_token"
  | "missing_blob_store_id"
  | "invalid_blob_store_id";

export function inspectConsultationCredentials(env: NodeJS.ProcessEnv = process.env) {
  const url = env.KITCHEN_REDIS_REST_URL?.trim() ?? "";
  const token = env.KITCHEN_REDIS_REST_TOKEN?.trim() ?? "";
  const rawStoreId = env.KITCHEN_BLOB_READ_WRITE_TOKEN_STORE_ID?.trim() ?? "";
  const problems: ConsultationCredentialProblem[] = [];
  if (!url) problems.push("missing_redis_url");
  else if (!url.startsWith("https://") || url.includes("@")) problems.push("invalid_redis_url");
  if (!token) problems.push("missing_redis_token");
  else if (token.length < 16) problems.push("invalid_redis_token");
  if (!rawStoreId) problems.push("missing_blob_store_id");
  else if (!enquiryBlobStoreId(env)) problems.push("invalid_blob_store_id");
  return { ready: problems.length === 0, problems };
}
