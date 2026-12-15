import "./Blog.scss";

import { Box, Button, Card, CardContent, Container, Typography } from "@mui/material";

import NotFound from "../NotFound/NotFound";
import Page from "src/components/shared/Page/Page";
import RandomImage from "src/components/shared/RandomImage/RandomImage";
import ReactMarkdown from "react-markdown";
import { ShareFloating } from "src/components/shared/Share/ShareFloating";
import { useBlogContext } from "./store/Provider";
import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { routes } from "src/application/routes";
import { trackEvent } from "src/shared/utils/ga4";
import { useLocalizedPath } from "@yasserzakywafaa/client-core/web/i18n";
import { useTranslation } from "react-i18next";

const BlogPage = () => {
  const { t } = useTranslation("blog");
  const { slug } = useParams<{ slug: string }>();
  const localizedPath = useLocalizedPath();
  const {
    store: {
      state: { isFetching, blog },
    },
    manager: { setUp },
  } = useBlogContext();

  const hasDirectionRtl = blog && blog.language === "ar";

  useEffect(() => {
    if (slug) setUp(slug);
  }, [slug]);

  return (
    <Page
      title={blog ? t("page.detailTitle", { title: blog.title }) : undefined}
      className="contact-page"
      isLoading={isFetching}
    >
      <Container
        className="view-blog-container"
        sx={{
          pt: { xs: 1 },
          pb: 4,
        }}
      >
        {!isFetching && !blog && <NotFound />}

        {blog && (
          <>
            <Card
              className="view-blog-card"
              vocab="https://schema.org"
              typeof="ShortBlog"
            >
              <Box component="div" className="bg-image-character">
                <RandomImage />
              </Box>
              <CardContent className="view-blog-card-content">
                <Typography
                  gutterBottom
                  variant="h4"
                  component="h1"
                  color="primary"
                  property="name"
                  className={`view-blog-card-title ${
                    hasDirectionRtl ? "direction-rtl" : ""
                  }`}
                  sx={{ fontSize: { xs: "2rem", sm: "2.25rem" } }}
                >
                  {blog.title}
                </Typography>

                <Typography
                  variant="h5"
                  component="h2"
                  className={`view-blog-card-summary ${
                    hasDirectionRtl ? "direction-rtl" : ""
                  }`}
                  sx={{ fontSize: { xs: "1.2rem", sm: "1.5rem" }, marginY: 5 }}
                >
                  {blog.introduction}
                </Typography>

                <ShareFloating />

                <Box
                  component="article"
                  className={`view-blog-card-main-blog ${
                    hasDirectionRtl ? "direction-rtl" : ""
                  }`}
                  sx={{
                    marginY: 5
                  }}
                >
                  <ReactMarkdown>{blog.mainBlog}</ReactMarkdown>
                </Box>

                <Box
                  component="article"
                  className={`view-blog-card-conclusion ${
                    hasDirectionRtl ? "direction-rtl" : ""
                  }`}
                >
                  <ReactMarkdown>{blog.conclusion}</ReactMarkdown>
                </Box>

                <Box
                  component="article"
                  className={`bold view-blog-card-callToAction ${
                    hasDirectionRtl ? "direction-rtl" : ""
                  }`}
                  sx={{
                    marginY: 5
                  }}
                >
                  <ReactMarkdown>{blog.callToAction}</ReactMarkdown>
                </Box>

                <Box sx={{ textAlign: "center", mb: 2 }}>
                  <Button
                    component={Link}
                    to={localizedPath(routes.create)}
                    variant="contained"
                    size="large"
                    onClick={() =>
                      trackEvent("cta_click", {
                        cta_name: "story_create_your_own",
                        destination: routes.create,
                      })
                    }
                  >
                    {t("cta.createStory")}
                  </Button>
                </Box>

                {/* <pre className={` ${hasDirectionRtl ? "direction-rtl" : ""}`}>
                  {blog.conclusion}
                </pre> */}

                {/* <Share blog={blog} /> */}
              </CardContent>
            </Card>
          </>
        )}
      </Container>
    </Page>
  );
};

export default BlogPage;
