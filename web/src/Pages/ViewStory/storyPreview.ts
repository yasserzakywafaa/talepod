import type { MorphLinkState } from "@yasserzakywafaa/client-core/web/motion/grid";
import type { Story } from "src/components/StoryCreator/store/state";

/** What a story card hands to the story's page, shown until the story is loaded. */
export interface StoryPreview extends MorphLinkState {
  summary?: string;
  coverImageUrl?: string;
  isRtl?: boolean;
}

export const isRtlStory = (story: Story): boolean =>
  story.profileInfo.language.value === "ar";

/** The picture above the title. A comic has none: its pages are the pictures. */
export const getStoryHero = (story: Story): string | undefined =>
  story.format === "comic" && story.pages?.length
    ? undefined
    : story.coverImageUrl || undefined;

export const getStoryPreview = (story: Story): StoryPreview => ({
  name: story.title,
  summary: story.summary,
  coverImageUrl: getStoryHero(story),
  isRtl: isRtlStory(story),
});
