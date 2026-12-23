import { DBCollectionsEnum } from "../models/mongoDb";
import { UserStatus } from "../models/types/user";

/**
 * What a story response may show about its author. User documents also hold
 * emails, phone numbers, billing details and tokens: those must never leave the
 * database, so the join itself only reads these fields.
 */
export const AUTHOR_FIELDS = {
  _id: 1,
  name: 1,
  picture: 1,
  isPaidUser: 1,
} as const;

/**
 * Joins a story's author as `authorProfile`, public fields only. With
 * `activeOnly`, authors who are not active are not joined.
 */
export const authorLookup = ({ activeOnly = false } = {}) => ({
  $lookup: {
    from: DBCollectionsEnum.users,
    localField: "author",
    foreignField: "_id",
    pipeline: [
      ...(activeOnly ? [{ $match: { status: UserStatus.active } }] : []),
      { $project: AUTHOR_FIELDS },
    ],
    as: "authorProfile",
  },
});
