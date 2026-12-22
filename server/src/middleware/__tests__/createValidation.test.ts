import { describe, expect, it, vi } from "vitest";

import { SAFE_FILE_NAME, storyRequestError, toSafeFileName, validateCreateImages } from "../createValidation";
import { buildCreateStoryPrompt, StoryPromptInputError } from "../../services/create/storyPrompt";

const good = {
  profileInfo: { name: "Mia", age: 5, gender: "girl", interests: "space", language: { name: "English", value: "" } },
  storyParams: { moral: "kindness", tone: "calm", environment: "forest" },
  format: "long",
};

describe("storyRequestError", () => {
  it("accepts a well-formed request", () => {
    expect(storyRequestError(good)).toBeNull();
  });

  it.each([
    [undefined, "Request body is required"],
    [{ ...good, profileInfo: undefined }, "profileInfo is required"],
    [{ ...good, profileInfo: { ...good.profileInfo, name: "" } }, "profileInfo.name is required"],
    [{ ...good, profileInfo: { ...good.profileInfo, name: undefined } }, "profileInfo.name is required"],
    [{ ...good, profileInfo: { ...good.profileInfo, age: "old" } }, "profileInfo.age must be a number"],
    [{ ...good, storyParams: undefined }, "storyParams is required"],
    [{ ...good, format: "novel" }, "format must be one of: long, comic"],
  ])("rejects %j", (body, message) => {
    expect(storyRequestError(body)).toBe(message);
  });
});

describe("buildCreateStoryPrompt", () => {
  it("throws a 400-type error instead of a TypeError on missing profileInfo", () => {
    expect(() => buildCreateStoryPrompt({ storyParams: good.storyParams, format: "long" } as never)).toThrow(
      StoryPromptInputError,
    );
    expect(() =>
      buildCreateStoryPrompt({ profileInfo: { age: 5 }, storyParams: good.storyParams, format: "comic" } as never),
    ).toThrow("profileInfo.name is required");
  });

  it("builds without a language (defaults to English)", () => {
    const { language: _language, ...profileInfo } = good.profileInfo;
    expect(buildCreateStoryPrompt({ ...good, profileInfo } as never)).toContain("Mia");
  });
});

describe("audio file names are made safe, not refused", () => {
  it("keeps titles with accents, punctuation and spaces usable", () => {
    expect(toSafeFileName("la_fée_et_le_dragon!_Zoë Ann_x7k2")).toBe("la_fee_et_le_dragon_Zoe_Ann_x7k2");
    for (const bad of ["../etc/passwd", "a/b", ".hidden", "x".repeat(200), "你好"]) {
      expect(SAFE_FILE_NAME.test(toSafeFileName(bad))).toBe(true);
    }
    expect(toSafeFileName("../etc/passwd")).toBe("etc_passwd");
  });

  it("keeps the random suffix when shortening long names", () => {
    const title = "a_very_long_story_title_".repeat(8);
    const one = toSafeFileName(`${title}Mia_k3j9x1`);
    const two = toSafeFileName(`${title}Mia_p0q8z2`);
    expect(one.length).toBeLessThanOrEqual(120);
    expect(one.endsWith("k3j9x1")).toBe(true);
    expect(one).not.toBe(two);
  });
});

describe("audio file names", () => {
  it("only allows plain names", () => {
    expect(SAFE_FILE_NAME.test("story-123_abc")).toBe(true);
    for (const bad of ["../etc/passwd", "a/b", "", ".hidden", "x".repeat(200), "a b"]) {
      expect(SAFE_FILE_NAME.test(bad)).toBe(false);
    }
  });
});

describe("validateCreateImages", () => {
  const run = (body: unknown) => {
    const res = { status: vi.fn(() => res), json: vi.fn() };
    const next = vi.fn();
    validateCreateImages({ body } as never, res as never, next);
    return { res, next };
  };

  it("caps the number of images", () => {
    expect(run({ userPrompt: "cat", numImages: 1000 }).res.status).toHaveBeenCalledWith(400);
    expect(run({ userPrompt: "", numImages: 1 }).res.status).toHaveBeenCalledWith(400);
    expect(run({ userPrompt: "cat", numImages: 2 }).next).toHaveBeenCalled();
  });
});
