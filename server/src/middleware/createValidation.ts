/**
 * Input checks for the AI create endpoints, so malformed requests get a 400
 * instead of crashing a handler (or the prompt builder) halfway through.
 */
import type { NextFunction, Request, RequestHandler, Response } from "express";
import rateLimit from "express-rate-limit";

import { userIdOf } from "./ownership";

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isNonEmptyString = (value: unknown, max: number): value is string =>
  typeof value === "string" && value.trim().length > 0 && value.length <= max;

const optionalString = (value: unknown, max: number) =>
  value === undefined || value === null || (typeof value === "string" && value.length <= max);

const reject = (response: Response, message: string) => {
  response.status(400).json({ message });
};

export const STORY_FORMATS = ["long", "comic"] as const;

/** Returns an error message, or null when the story request is usable. */
export const storyRequestError = (body: unknown): string | null => {
  if (!isPlainObject(body)) return "Request body is required";
  const { profileInfo, storyParams, format, storyPrompt, artStyle, avatarId } = body;

  if (!isPlainObject(profileInfo)) return "profileInfo is required";
  if (!isNonEmptyString(profileInfo.name, 100)) return "profileInfo.name is required";
  const age = Number(profileInfo.age);
  if (!Number.isFinite(age) || age < 0 || age > 120) return "profileInfo.age must be a number";
  if (profileInfo.language !== undefined && profileInfo.language !== null && !isPlainObject(profileInfo.language)) {
    return "profileInfo.language must be an object";
  }
  if (!isPlainObject(storyParams)) return "storyParams is required";
  if (format !== undefined && !STORY_FORMATS.includes(format as (typeof STORY_FORMATS)[number])) {
    return `format must be one of: ${STORY_FORMATS.join(", ")}`;
  }
  if (!optionalString(storyPrompt, 20_000)) return "storyPrompt must be a string";
  if (!optionalString(artStyle, 100)) return "artStyle must be a string";
  if (!optionalString(avatarId, 64)) return "avatarId must be a string";
  return null;
};

export const validateCreateStory: RequestHandler = (request, response, next) => {
  const error = storyRequestError(request.body);
  if (error) return reject(response, error);
  next();
};

export const validateCreateStorySeo: RequestHandler = (request, response, next) => {
  if (!isNonEmptyString(request.body?.userSeoPrompt, 10_000)) {
    return reject(response, "userSeoPrompt is required");
  }
  next();
};

/** Used as a file name on disk and in S3: no paths, no traversal. */
export const SAFE_FILE_NAME = /^[A-Za-z0-9][A-Za-z0-9_-]{0,119}$/;

/**
 * Clients build the name from the story title and child's name (accents,
 * punctuation, spaces): turn it into a safe one instead of refusing it.
 */
export const toSafeFileName = (input: string): string => {
  const cleaned = input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9_-]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^[^A-Za-z0-9]+/, "");
  // Clients end the name with a random suffix; keep the tail (not the head)
  // when shortening so two long titles cannot share a file / S3 key.
  const shortened =
    cleaned.length <= 120
      ? cleaned
      : `${cleaned.slice(0, 60).replace(/_+$/, "")}_${cleaned.slice(-59).replace(/^_+/, "")}`;
  return SAFE_FILE_NAME.test(shortened) ? shortened : `story_${Date.now().toString(36)}`;
};

export const validateCreateStoryAudio: RequestHandler = (request, response, next) => {
  const { storyText, fileName, audioFileVoice } = request.body ?? {};
  if (!isNonEmptyString(storyText, 60_000)) return reject(response, "storyText is required");
  if (typeof fileName !== "string" || fileName.length > 1_000) return reject(response, "fileName is required");
  request.body.fileName = toSafeFileName(fileName);
  if (!optionalString(audioFileVoice, 40)) return reject(response, "audioFileVoice must be a string");
  next();
};

export const MAX_IMAGES_PER_REQUEST = 4;

export const validateCreateImages: RequestHandler = (request, response, next) => {
  const { userPrompt, numImages } = request.body ?? {};
  if (!isNonEmptyString(userPrompt, 4_000)) return reject(response, "userPrompt is required");
  const count = numImages === undefined ? 1 : Number(numImages);
  if (!Number.isInteger(count) || count < 1 || count > MAX_IMAGES_PER_REQUEST) {
    return reject(response, `numImages must be 1-${MAX_IMAGES_PER_REQUEST}`);
  }
  request.body.numImages = count;
  next();
};

export const validateCreateBlog: RequestHandler = (request, response, next) => {
  if (!isNonEmptyString(request.body?.blogPrompt, 20_000)) {
    return reject(response, "blogPrompt is required");
  }
  next();
};

/**
 * Per-user limit on paid AI calls (same numbers as server-core's `aiCreate`
 * preset: 20 per 10 minutes). Keyed by user id; IP as a fallback.
 */
export const aiCreateLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: Number(process.env.AI_CREATE_LIMIT_PER_10_MIN ?? 20),
  standardHeaders: "draft-7",
  legacyHeaders: false,
  keyGenerator: (request: Request) => `user:${userIdOf(request) ?? request.ip}`,
  handler: (_request: Request, response: Response, _next: NextFunction) => {
    response.status(429).json({ message: "Too many requests, please try again later." });
  },
});
