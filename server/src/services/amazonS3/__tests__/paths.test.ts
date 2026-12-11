import { beforeEach, describe, expect, it, vi } from "vitest";

const config = vi.hoisted(() => ({}) as Record<string, unknown>);
vi.mock("../../../config", () => ({ default: config }));

import { extractS3KeyFromUrl, getBucket, getRegion, resolveKey } from "../paths";

const set = (values: Record<string, unknown>) => {
  for (const key of Object.keys(config)) delete config[key];
  Object.assign(config, values);
};

describe("amazonS3 paths", () => {
  beforeEach(() => set({ IS_DEV: true }));

  it("defaults the region to eu-central-1", () => {
    expect(getRegion()).toBe("eu-central-1");
    set({ HOST_AWS_REGION: "eu-west-2" });
    expect(getRegion()).toBe("eu-west-2");
  });

  it("prefers the single bucket and falls back to the legacy per-env names", () => {
    set({ IS_DEV: true, HOST_AWS_S3_BUCKET_NAME_DEV: "talepod-dev", HOST_AWS_S3_BUCKET_NAME_PROD: "talepod-prod" });
    expect(getBucket()).toBe("talepod-dev");
    set({ IS_DEV: false, HOST_AWS_S3_BUCKET_NAME_DEV: "talepod-dev", HOST_AWS_S3_BUCKET_NAME_PROD: "talepod-prod" });
    expect(getBucket()).toBe("talepod-prod");
    set({ IS_DEV: false, HOST_AWS_S3_BUCKET_NAME: "swisslii-talepod", HOST_AWS_S3_BUCKET_NAME_PROD: "talepod-prod" });
    expect(getBucket()).toBe("swisslii-talepod");
  });

  it("keeps the legacy assets/<sub> keys when no env prefix is set", () => {
    expect(resolveKey("assets/audio", "a.mp3")).toBe("assets/audio/a.mp3");
  });

  it("nests keys under the env prefix", () => {
    set({ IS_DEV: true, HOST_AWS_S3_KEY_PREFIX_DEV: "talepod/talepod-dev/", HOST_AWS_S3_KEY_PREFIX_PROD: "talepod/talepod-prod" });
    expect(resolveKey("assets/images", "c.webp")).toBe("talepod/talepod-dev/images/c.webp");
    set({ IS_DEV: false, HOST_AWS_S3_KEY_PREFIX_DEV: "talepod/talepod-dev", HOST_AWS_S3_KEY_PREFIX_PROD: "talepod/talepod-prod" });
    expect(resolveKey("assets/pdfs", "s.pdf")).toBe("talepod/talepod-prod/pdfs/s.pdf");
  });

  it("only extracts keys for URLs on the current bucket", () => {
    set({ IS_DEV: false, HOST_AWS_S3_BUCKET_NAME: "swisslii-talepod" });
    expect(
      extractS3KeyFromUrl("https://swisslii-talepod.s3.eu-central-1.amazonaws.com/talepod/talepod-prod/audio/x%20y"),
    ).toBe("talepod/talepod-prod/audio/x y");
    expect(extractS3KeyFromUrl("https://talepod-prod.s3.eu-west-2.amazonaws.com/assets/audio/x")).toBeNull();
    expect(extractS3KeyFromUrl("not a url")).toBeNull();
  });
});
