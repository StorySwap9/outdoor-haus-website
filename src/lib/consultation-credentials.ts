export type ConsultationCredentialProblem =
  | "missing_redis_url"
  | "invalid_redis_url"
  | "missing_redis_token"
  | "invalid_redis_token"
  | "missing_blob_token"
  | "invalid_blob_token";

export function inspectConsultationCredentials(env: NodeJS.ProcessEnv = process.env) {
  const url = env.KITCHEN_REDIS_REST_URL?.trim() ?? "";
  const token = env.KITCHEN_REDIS_REST_TOKEN?.trim() ?? "";
  const blob = env.KITCHEN_BLOB_READ_WRITE_TOKEN?.trim() ?? "";
  const problems: ConsultationCredentialProblem[] = [];
  if (!url) problems.push("missing_redis_url");
  else if (!url.startsWith("https://") || url.includes("@")) problems.push("invalid_redis_url");
  if (!token) problems.push("missing_redis_token");
  else if (token.length < 16) problems.push("invalid_redis_token");
  if (!blob) problems.push("missing_blob_token");
  else if (blob.length < 16) problems.push("invalid_blob_token");
  return { ready: problems.length === 0, problems };
}
