import { beforeEach, describe, expect, it, vi } from "vitest";

const config = vi.hoisted(() => ({}) as Record<string, unknown>);
vi.mock("../../../config", () => ({ default: config }));

import { createS3Storage } from "@yasserzakywafaa/server-core";

import { readTalepodS3Config, relativeKey } from "../paths";

const ENV_KEYS = [
  "HOST_AWS_S3_BUCKET_NAME",
  "HOST_AWS_S3_BUCKET_NAME_DEV",
  "HOST_AWS_S3_BUCKET_NAME_PROD",
  "HOST_AWS_S3_KEY_PREFIX_DEV",
  "HOST_AWS_S3_KEY_PREFIX_PROD",
] as const;

const set = (cfg: Record<string, unknown>, env: Partial<Record<(typeof ENV_KEYS)[number], string>> = {}) => {
  for (const key of Object.keys(config)) delete config[key];
  Object.assign(config, { HOST_AWS_REGION: "eu-central-1", ...cfg });
  for (const key of ENV_KEYS) delete process.env[key];
  Object.assign(process.env, env);
};

describe("amazonS3 paths", () => {
  beforeEach(() => set({ IS_DEV: true }));

  it("uses the configured region", () => {
    expect(readTalepodS3Config().region).toBe("eu-central-1");
  });

  it("prefers the single bucket and falls back to the legacy per-env names", () => {
    const legacy = { HOST_AWS_S3_BUCKET_NAME_DEV: "talepod-dev", HOST_AWS_S3_BUCKET_NAME_PROD: "talepod-prod" };
    set({ IS_DEV: true }, legacy);
    expect(readTalepodS3Config().bucket).toBe("talepod-dev");
    set({ IS_DEV: false }, legacy);
    expect(readTalepodS3Config().bucket).toBe("talepod-prod");
    set({ IS_DEV: false }, { ...legacy, HOST_AWS_S3_BUCKET_NAME: "swisslii-talepod" });
    expect(readTalepodS3Config().bucket).toBe("swisslii-talepod");
  });

  it("keeps the legacy assets/<sub> keys when no env prefix is set", () => {
    expect(relativeKey("assets/audio", "a.mp3", "")).toBe("assets/audio/a.mp3");
  });

  it("nests keys under the env prefix for the current stage", () => {
    const prefixes = { HOST_AWS_S3_KEY_PREFIX_DEV: "talepod/talepod-dev/", HOST_AWS_S3_KEY_PREFIX_PROD: "talepod/talepod-prod" };
    set({ IS_DEV: true }, { HOST_AWS_S3_BUCKET_NAME: "swisslii-talepod", ...prefixes });
    let s3 = createS3Storage(readTalepodS3Config());
    expect(s3.key(relativeKey("assets/images", "c.webp", s3.keyPrefix))).toBe("talepod/talepod-dev/images/c.webp");
    set({ IS_DEV: false }, { HOST_AWS_S3_BUCKET_NAME: "swisslii-talepod", ...prefixes });
    s3 = createS3Storage(readTalepodS3Config());
    expect(s3.key(relativeKey("assets/pdfs", "s.pdf", s3.keyPrefix))).toBe("talepod/talepod-prod/pdfs/s.pdf");
    expect(s3.publicUrl(s3.key("pdfs/s.pdf"))).toBe(
      "https://swisslii-talepod.s3.eu-central-1.amazonaws.com/talepod/talepod-prod/pdfs/s.pdf",
    );
  });

  it("only maps URLs on the current bucket to keys", () => {
    set({ IS_DEV: false }, { HOST_AWS_S3_BUCKET_NAME: "swisslii-talepod" });
    const s3 = createS3Storage(readTalepodS3Config());
    expect(s3.keyFromUrl("https://swisslii-talepod.s3.eu-central-1.amazonaws.com/talepod/talepod-prod/audio/x%20y")).toBe(
      "talepod/talepod-prod/audio/x y",
    );
    expect(s3.keyFromUrl("https://talepod-prod.s3.eu-west-2.amazonaws.com/assets/audio/x")).toBeNull();
    expect(s3.keyFromUrl("not a url")).toBeNull();
  });
});
