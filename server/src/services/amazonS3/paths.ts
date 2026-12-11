import CONFIG from "../../config";

const LEGACY_ASSETS_PREFIX = "assets/";

/** AWS region of the bucket. Falls back to Frankfurt (eu-central-1). */
export const getRegion = (): string => CONFIG.HOST_AWS_REGION || "eu-central-1";

/** One bucket per product; falls back to the legacy per-env bucket names. */
export const getBucket = (): string =>
  CONFIG.HOST_AWS_S3_BUCKET_NAME ||
  (CONFIG.IS_DEV
    ? (CONFIG.HOST_AWS_S3_BUCKET_NAME_DEV ?? "")
    : (CONFIG.HOST_AWS_S3_BUCKET_NAME_PROD ?? ""));

/** Env folder inside the bucket, e.g. "talepod/talepod-dev". Empty = legacy layout. */
export const getEnvKeyPrefix = (): string =>
  ((CONFIG.IS_DEV
    ? CONFIG.HOST_AWS_S3_KEY_PREFIX_DEV
    : CONFIG.HOST_AWS_S3_KEY_PREFIX_PROD) ?? "")
    .trim()
    .replace(/^\/+|\/+$/g, "");

/**
 * Builds the object key. With an env prefix set, "assets/audio" becomes
 * "<envPrefix>/audio"; without one the legacy "assets/audio/<file>" key is kept.
 */
export const resolveKey = (keyPrefix: string, fileName: string): string => {
  const envPrefix = getEnvKeyPrefix();
  const folder = keyPrefix.replace(/^\/+|\/+$/g, "");
  if (!envPrefix) return `${folder}/${fileName}`;
  const sub = folder.startsWith(LEGACY_ASSETS_PREFIX)
    ? folder.slice(LEGACY_ASSETS_PREFIX.length)
    : folder;
  return `${envPrefix}/${sub}/${fileName}`;
};

/** Returns the key for a URL that points at the current bucket, else null. */
export const extractS3KeyFromUrl = (url: string): string | null => {
  try {
    const parsed = new URL(url);
    const bucket = getBucket();
    if (!bucket || !parsed.hostname.startsWith(`${bucket}.s3.`)) {
      return null;
    }
    return decodeURIComponent(parsed.pathname.replace(/^\//, ""));
  } catch {
    return null;
  }
};
