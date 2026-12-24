import "./ViewStory.scss";

import {
  Alert,
  Card,
  CardContent,
  CircularProgress,
  Container,
} from "@mui/material";
import {
  Notify,
  ToastTypes,
} from "src/components/shared/Notification/Notification";

import APP_CONSTANTS from "src/application/shared/app_constants";
import Box from "@mui/material/Box";
import ComicReader from "./features/ComicReader";
import { LoaderComponentNameEnum } from "src/components/shared/Loader/LoaderSpinner";
import LongStoryBody from "./features/LongStoryBody";
import StoryHeader from "./features/StoryHeader";
import Page from "src/components/shared/Page/Page";
import RandomImage from "src/components/shared/RandomImage/RandomImage";
import Share from "../../components/shared/Share/Share";
import { ShareFloating } from "src/components/shared/Share/ShareFloating";
import { Story } from "src/components/StoryCreator/store/state";
import StoryAudio from "./features/StoryAudio";
import StoryExportActions from "./features/StoryExportActions";
import StoryNotFound from "./features/StoryNotFound";
import ViewStoryAuthorInfo from "./features/ViewStoryAuthorInfo";
import ViewStoryInfo from "./features/ViewStoryInfo";
import ViewStorySEO from "./features/ViewStorySEO";
import { getAxiosError } from "src/shared/utils/getAxiosError";
import { buildStoryMetaDescription } from "src/shared/utils/storyMetaDescription";
import {
  createBreadcrumbSchema,
  useSchemaOrg,
} from "src/shared/utils/schemaOrg";
import { routes } from "src/application/routes";
import { useLocalizedPath } from "@yasserzakywafaa/client-core/web/i18n";
import { useApplicationContext } from "src/application/store/Provider";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useParams } from "react-router-dom";
import { useMorph } from "@yasserzakywafaa/client-core/web/motion";
import {
  getStoryPreview,
  isRtlStory,
  type StoryPreview,
} from "./storyPreview";
import { useViewStoryContext } from "./store/Provider";
import { trackEvent } from "src/shared/utils/ga4";
import { useTranslation } from "react-i18next";

const ViewStoryPage: React.FC = () => {
  const { t } = useTranslation("story");
  const { t: tCommon } = useTranslation("common");
  const localizedPath = useLocalizedPath();
  const { userId, slug = "" } = useParams<{ userId: string; slug: string }>();
  const morph = useMorph(
    userId ? routes.myStory(userId, slug) : routes.story(slug),
  );
  /** From the card that opened the page; a direct visit has none. */
  const preview = useLocation().state as StoryPreview | null;
  /** The slug whose answer has arrived, found or not. */
  const [answeredSlug, setAnsweredSlug] = useState<string>();
  /** The story that was created just now. */
  const [newStorySlug, setNewStorySlug] = useState<string>();
  const {
    store: {
      state: { isCreatingAudio, story: storedStory, storyAuthor },
      updateStoryAuthor,
    },
    manager: { setUp },
  } = useViewStoryContext();

  const {
    store: {
      state: { auth },
    },
    manager: { handleFetchUserById },
  } = useApplicationContext();

  // The store may still hold the previous story.
  const hasAnswer = answeredSlug === slug;
  const story = hasAnswer ? storedStory : undefined;

  const hasDirectionRtl = !!story && isRtlStory(story);
  const isComic = !!story && story.format === "comic" && !!story.pages?.length;
  const trackedStorySlugRef = useRef<string | null>(null);

  const breadcrumbSchema = useMemo(() => {
    if (!story || !story.slug) return null;

    const breadcrumbs = [
      {
        name: tCommon("nav.features"),
        url: localizedPath(routes.features),
      },
      {
        name: tCommon("nav.library"),
        url: localizedPath(routes.library),
      },
      {
        name: story.title,
        url: routes.story(story.slug),
      },
    ];
    return createBreadcrumbSchema(breadcrumbs);
  }, [localizedPath, story, t, tCommon]);

  useSchemaOrg(breadcrumbSchema, "view-story-breadcrumb-schema");

  const handleFetchStoryAuthorInfo = async (story: Story) => {
    try {
      const fetchedStoryAuthorInfo = await handleFetchUserById(story.author);
      updateStoryAuthor(fetchedStoryAuthorInfo ?? undefined);
    } catch (error) {
      getAxiosError(error);
    }
  };

  const handleUpdateMetaTags = (story: Story) => {
    const description = buildStoryMetaDescription(story);

    const metaTag = document
      .getElementsByTagName("meta")
      .namedItem("description");
    metaTag?.setAttribute("content", description);

    const setMeta = (selector: string, content: string) =>
      document.head.querySelector(selector)?.setAttribute("content", content);
    setMeta('meta[property="og:title"]', story.title);
    setMeta('meta[property="og:description"]', description);
    setMeta('meta[name="twitter:title"]', story.title);
    setMeta('meta[name="twitter:description"]', description);
  };

  useEffect(() => {
    if (slug) {
      trackedStorySlugRef.current = null;
      setUp(slug).then(() => setAnsweredSlug(slug));
    }
  }, [slug]);

  useEffect(() => {
    // If Current User is the author of this story, get User Info
    if (story && auth.user && story.author === auth.user._id) {
      updateStoryAuthor(auth.user);
    }
  }, [auth]);

  useEffect(() => {
    if (story && story._id) {
      handleUpdateMetaTags(story);
    }
  }, [
    story?._id,
    story?.slug,
    story?.title,
    story?.summary,
    story?.mainStory,
    story?.profileInfo?.name,
    story?.storyParams?.environment?.name,
  ]);

  useEffect(() => {
    if (story && story._id && story.slug !== trackedStorySlugRef.current) {
      trackedStorySlugRef.current = story.slug;
      trackEvent("story_view", {
        story_slug: story.slug,
        story_format: story.format,
        has_audio: Boolean(story.audioFile?.url),
        is_comic: story.format === "comic",
      });

      const isStoryGenerated =
        window.localStorage.getItem(
          APP_CONSTANTS.LOCAL_STORAGE.STORY_GENERATED,
        ) === "true";
      if (isStoryGenerated) {
        setNewStorySlug(story.slug);
        Notify({
          type: ToastTypes.Success,
          content: t("reader.toastCreated"),
        });
        window.localStorage.removeItem(
          APP_CONSTANTS.LOCAL_STORAGE.STORY_GENERATED,
        );
      }

      // Get story author Info
      if (!!story.author && !story.storyParams.createdByAdmin) {
        handleFetchStoryAuthorInfo(story);
      }
    }
  }, [story]);

  return (
    <Page
      // With a preview, the page itself shows that the story is loading.
      isLoading={(!hasAnswer && !preview?.name) || isCreatingAudio}
      className="view-story-page"
      title={
        story && story.title
          ? t("reader.pageTitle", { title: story.title })
          : undefined
      }
      loaderComponentName={
        isCreatingAudio
          ? LoaderComponentNameEnum.CreateAudio
          : LoaderComponentNameEnum.BedtimeStory
      }
    >
      <Container
        className="view-story-container"
        sx={{
          pt: { xs: 1 },
          pb: 4,
        }}
      >
        {hasAnswer && !story && <StoryNotFound />}

        {!hasAnswer && preview?.name && (
          <Card className="view-story-card" style={morph("card")}>
            <CardContent className="view-story-card-content">
              <StoryHeader {...preview} titleStyle={morph("title")} />
              <Box
                sx={{ display: "flex", justifyContent: "center", my: 6 }}
              >
                <CircularProgress />
              </Box>
            </CardContent>
          </Card>
        )}

        {story && (
          <>
            <ShareFloating />

            {story.imagesStatus === "pending" && (
              <Alert
                severity="info"
                icon={<CircularProgress color="primary" size={20} />}
                variant="outlined"
                sx={{
                  mb: 1,
                  borderRadius: "var(--r-lg)",
                  alignItems: "center",
                }}
              >
                {t("reader.imagesPending")}
              </Alert>
            )}

            <Card
              className="view-story-card"
              style={morph("card")}
              vocab="https://schema.org"
              typeof="ShortStory"
            >
              <Box component="div" className="bg-image-character">
                <RandomImage />
              </Box>

              <CardContent className="view-story-card-content">
                <StoryHeader
                  {...getStoryPreview(story)}
                  isNew={newStorySlug === story.slug}
                  titleStyle={morph("title")}
                />

                {isComic ? (
                  <>
                    <ComicReader story={story} />

                    <StoryAudio />
                  </>
                ) : (
                  <>
                    <StoryAudio />

                    <Box
                      component="article"
                      className={`view-story-card-main-story ${
                        hasDirectionRtl ? "direction-rtl" : ""
                      }`}
                    >
                      <LongStoryBody
                        mainStory={story.mainStory}
                        longStoryImages={story.longStoryImages}
                        className={
                          hasDirectionRtl ? "direction-rtl" : undefined
                        }
                      />
                    </Box>

                    <pre
                      className={`italics view-story-card-poem ${
                        hasDirectionRtl ? "direction-rtl" : ""
                      }`}
                    >
                      {story.poem}
                    </pre>
                  </>
                )}

                <StoryExportActions
                  story={story}
                  canEmail={!!auth.user?.email}
                />

                <ViewStoryInfo story={story} />

                {story.author && (
                  <ViewStoryAuthorInfo
                    story={story}
                    storyAuthor={storyAuthor}
                    handleUpdateStoryAuthor={updateStoryAuthor}
                  />
                )}

                <Share story={story} />
              </CardContent>
            </Card>

            <ViewStorySEO story={story} />
          </>
        )}
      </Container>
    </Page>
  );
};

export default ViewStoryPage;
