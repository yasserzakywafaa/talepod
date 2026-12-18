import { headTag, type HeadTags } from "@yasserzakywafaa/client-core/web/framework";

const TITLE = "TalePod - AI-Powered Bedtime Story Creation in Seconds";
const DESCRIPTION =
  "Discover TalePod, where bedtime becomes magical with personalized, unique, enchanting bedtime stories crafted to your child's dreams and imagination.";
const SHARE_TITLE = "Talepod: AI-Powered Story Creation in Seconds";

/**
 * Default title and share tags (what index.html had). A page's own tags
 * replace these by key; the SPA fallback page keeps them.
 */
export const defaultHead = (): HeadTags =>
  new Map([
    headTag.title(TITLE),
    headTag.meta("name", "description", DESCRIPTION),
    headTag.meta("name", "robots", "index, follow"),
    headTag.meta("property", "og:url", "https://www.talepod.com/"),
    headTag.meta("property", "og:type", "website"),
    headTag.meta("property", "og:title", SHARE_TITLE),
    headTag.meta(
      "property",
      "og:description",
      "Personalize bedtime stories tailored to your child's dreams and imagination.",
    ),
    headTag.meta("property", "og:image", "/icons/icon_512x512.png"),
    headTag.meta("name", "twitter:card", "summary_large_image"),
    headTag.meta("name", "twitter:title", SHARE_TITLE),
    headTag.meta(
      "name",
      "twitter:description",
      "Create custom personalized bedtime stories tailored to your child's dreams and imagination.",
    ),
    headTag.meta("name", "twitter:image", "/icons/icon_512x512.png"),
    headTag.canonical("https://www.talepod.com/"),
  ]);
