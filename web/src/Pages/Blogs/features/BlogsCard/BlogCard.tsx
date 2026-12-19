import "./BlogCard.scss";

import {
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  Chip,
  Typography,
} from "@mui/material";

import { ArrowRightAltOutlined } from "@mui/icons-material";
// import { ArticleOutlined } from "@mui/icons-material";
import { Blog } from "src/Pages/Blog/store/state";
import { CSSProperties } from "react";
import { Languages } from "src/shared/languages";
// import RandomImage from "src/components/shared/RandomImage/RandomImage";
import { routes } from "src/application/routes";
import useDeviceSize from "src/shared/hooks/useDeviceSize";
import { useNavigate } from "react-router-dom";
import { trackEvent } from "src/shared/utils/ga4";
import { useTranslation } from "react-i18next";

interface BlogCard {
  blog: Blog;
  page?: string;
  image?: string;
  loading?: boolean;
  style?: CSSProperties;
  isStoryLocked?: boolean;
  classNames?: string | string[];
}

const StoryCard = (props: BlogCard) => {
  const { t } = useTranslation("blog");
  const navigate = useNavigate();
  const { isDesktop } = useDeviceSize();
  const hasDirectionRtl = props.blog.language === "ar";

  const handleOnCardClick = () => {
    trackEvent("blog_card_click", { blog_slug: props.blog.slug });
    navigate(routes.blog(props.blog.slug), { replace: false });
  };

  return (
    <Card
      className="blog-card"
      sx={{
        mb: 2,
        ":hover": {
          boxShadow: (theme) => `2px 2px 3px ${theme.vars.palette.primary.main}`,
          transform: "scale(1.01)",
          transition: "200ms",
        },
      }}
      onClick={props.isStoryLocked ? undefined : handleOnCardClick}
    >
      <CardContent
        className="blog-card-content"
        sx={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        {/* {!isMobile && (
          <Box className="blog-card-content-image" sx={{ width: "10%", mr: 1 }}>
            <ArticleOutlined color="primary" sx={{ fontSize: "3rem" }} />
          </Box>
        )} */}

        <Box className="blog-card-content-text">
          <Typography
            gutterBottom
            variant="h6"
            component="div"
            className={`blog-card-title ${!isDesktop ? "ellipsis" : ""} ${
              hasDirectionRtl ? "direction-rtl" : ""
            }`}
          >
            {props.blog.title}
          </Typography>

          <Typography
            variant="body2"
            className={`blog-card-summary ${
              hasDirectionRtl ? "direction-rtl" : ""
            }`}
            sx={{
              color: "text.secondary"
            }}
          >
            {props.blog.introduction}
          </Typography>
        </Box>
      </CardContent>
      <CardActions>
        <Box
          className="blog-card-tags"
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            pl: 1,
            pr: 1,
            width: "100%",
            color: (theme) => theme.vars.palette.secondary.main
          }}>
          <Box
            className="story-card-tags-wrapper"
            sx={{
              display: "flex",
              justifyContent: "space-between",
              mr: 2
            }}>
            {props.blog.language && (
              <Chip
                size="small"
                variant="outlined"
                label={
                  Languages.find((lang) => props.blog.language === lang.value)
                    ?.name
                }
                color="secondary"
              />
            )}
          </Box>

          <Button
            size="medium"
            type="button"
            color="primary"
            aria-label={t("card.readMoreAria")}
            variant="text"
            endIcon={<ArrowRightAltOutlined />}
          >
            {t("card.readMore")}
          </Button>
        </Box>
      </CardActions>
    </Card>
  );
};

export default StoryCard;
