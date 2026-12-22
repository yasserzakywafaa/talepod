import type { NextFunction, Request, Response } from "express";
import { ObjectId } from "mongodb";

import { DBCollectionsEnum, getDocumentFromDb } from "../models/mongoDb";
import { UserRole } from "../models/types";

type AuthedUser = { _id?: unknown; role?: string };

const userOf = (request: Request): AuthedUser | undefined =>
  (request as Request & { user?: AuthedUser }).user;

export const userIdOf = (request: Request): string | undefined => {
  const id = userOf(request)?._id;
  return id === undefined || id === null ? undefined : String(id);
};

export const isAdminUser = (request: Request): boolean => {
  const role = userOf(request)?.role;
  return role === UserRole.admin || role === UserRole.super_admin;
};

/**
 * `?userId=` must be the signed-in user (admins may read anyone). A missing
 * value is filled with the caller's own id.
 */
export const requireSelfOrAdminQuery =
  (key = "userId") =>
  (request: Request, response: Response, next: NextFunction): void => {
    const own = userIdOf(request);
    if (!own) {
      response.status(401).json({ message: "Not signed in" });
      return;
    }
    const query = request.query as Record<string, unknown>;
    const requested = query[key];
    if (requested === undefined || requested === "") {
      query[key] = own;
      next();
      return;
    }
    if (typeof requested !== "string" || !ObjectId.isValid(requested)) {
      response.status(400).json({ message: `'${key}' is invalid` });
      return;
    }
    if (requested !== own && !isAdminUser(request)) {
      response.status(403).json({ message: "Forbidden" });
      return;
    }
    next();
  };

/**
 * `body[key]` story must be authored by the signed-in user (or caller is an
 * admin). 400 on a malformed id, 404 when missing or not theirs.
 */
export const requireOwnStoryInBody =
  (key = "storyId") =>
  async (request: Request, response: Response, next: NextFunction): Promise<void> => {
    const storyId = (request.body ?? {})[key];
    if (typeof storyId !== "string" || !ObjectId.isValid(storyId)) {
      response.status(400).json({ message: `'${key}' is required` });
      return;
    }
    if (isAdminUser(request)) {
      next();
      return;
    }
    try {
      const story = (await getDocumentFromDb(
        new ObjectId(storyId),
        DBCollectionsEnum.stories,
      )) as { author?: unknown } | null;
      if (!story || String(story.author) !== userIdOf(request)) {
        response.status(404).json({ message: "Story not found" });
        return;
      }
      next();
    } catch (error) {
      next(error);
    }
  };
