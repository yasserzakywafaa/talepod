import END_POINTS from "../models/endpoints";
import OpenAIController from "../controllers/OpenAIController";
import { Router } from "express";
import {
  aiCreateLimiter,
  validateCreateBlog,
  validateCreateImages,
  validateCreateStory,
  validateCreateStoryAudio,
  validateCreateStorySeo,
} from "../middleware/createValidation";
import { requireOwnStoryInBody } from "../middleware/ownership";

// Auth (and admin for blog) is enforced for these paths by `apiGuard` in
// server.ts; these add input checks, ownership and a per-user rate limit.
const createRouter = Router();

const mountCreate = (pathStory: string, pathSeo: string, pathAudio: string, pathImages: string, pathBlog: string) => {
  createRouter.post(pathStory, validateCreateStory, aiCreateLimiter, OpenAIController.createStory);
  createRouter.post(
    pathSeo,
    validateCreateStorySeo,
    requireOwnStoryInBody("storyId"),
    aiCreateLimiter,
    OpenAIController.createStorySeo,
  );
  createRouter.post(
    pathAudio,
    validateCreateStoryAudio,
    requireOwnStoryInBody("storyId"),
    aiCreateLimiter,
    OpenAIController.createStoryAudio,
  );
  createRouter.post(pathImages, validateCreateImages, aiCreateLimiter, OpenAIController.createImages);
  createRouter.post(pathBlog, validateCreateBlog, aiCreateLimiter, OpenAIController.createBlog);
};

mountCreate(
  END_POINTS.CREATE.STORY,
  END_POINTS.CREATE.STORY_SEO,
  END_POINTS.CREATE.STORY_AUDIO,
  END_POINTS.CREATE.IMAGES,
  END_POINTS.CREATE.BLOG,
);

// Lightweight status poll for the docked generation chip (GET, keyed by id).
createRouter.get(
  END_POINTS.CREATE.STORY_STATUS(":storyId"),
  OpenAIController.getStoryGenerationStatus,
);

mountCreate(
  END_POINTS.LEGACY_OPENAI.STORY,
  END_POINTS.LEGACY_OPENAI.STORY_SEO,
  END_POINTS.LEGACY_OPENAI.STORY_AUDIO,
  END_POINTS.LEGACY_OPENAI.IMAGES,
  END_POINTS.LEGACY_OPENAI.BLOG,
);

export default createRouter;
