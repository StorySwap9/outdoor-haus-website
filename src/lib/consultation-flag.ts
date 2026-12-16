export function isConsultationStorageEnabled(env: NodeJS.ProcessEnv = process.env) {
  return env.CONSULTATION_STORAGE_ENABLED === "true";
}
