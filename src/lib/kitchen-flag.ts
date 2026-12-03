/**
 * Public Kitchen Collection pages stay unpublished until this is exactly "true".
 * The value is read on the server while pages, the sitemap, and navigation render.
 * Changing it on the host requires a new deployment.
 */
export function isKitchenCollectionEnabled(env: NodeJS.ProcessEnv = process.env) {
  return env.KITCHEN_COLLECTION_ENABLED === "true";
}
