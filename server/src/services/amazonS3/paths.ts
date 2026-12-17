import { readS3EnvConfig, type S3StorageConfig } from "@yasserzakywafaa/server-core";

import CONFIG from "../../config";

const LEGACY_ASSETS_PREFIX = "assets/";

/**
 * server-core S3 config from HOST_AWS_*. The stage follows CONFIG.IS_DEV, so the
 * dev/prod split stays as it was (server-core alone keys it off NODE_ENV=production).
 * Region falls back to CONFIG.HOST_AWS_REGION's existing default.
 */
export const readTalepodS3Config = (): S3StorageConfig => ({
  ...readS3EnvConfig(process.env, { stage: CONFIG.IS_DEV ? "dev" : "prod" }),
  region: CONFIG.HOST_AWS_REGION,
});

/**
 * Object key relative to the env prefix. With a prefix set (talepod/talepod-<env>),
 * "assets/audio" becomes "audio"; without one the legacy "assets/audio/<file>" key is kept.
 */
export const relativeKey = (keyPrefix: string, fileName: string, envPrefix: string): string => {
  const folder = keyPrefix.replace(/^\/+|\/+$/g, "");
  const sub = envPrefix && folder.startsWith(LEGACY_ASSETS_PREFIX) ? folder.slice(LEGACY_ASSETS_PREFIX.length) : folder;
  return `${sub}/${fileName}`;
};
