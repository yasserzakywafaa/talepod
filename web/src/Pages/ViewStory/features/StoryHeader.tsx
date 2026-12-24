import { Box, Typography } from "@mui/material";
import { DecodeText } from "@yasserzakywafaa/client-core/web/motion";
import type { CSSProperties } from "react";

import type { StoryPreview } from "../storyPreview";

interface StoryHeaderProps extends StoryPreview {
  /** The story was just created: its title decodes. */
  isNew?: boolean;
  titleStyle?: CSSProperties;
}

/** Cover, title and summary of a story, from the story itself or from the card that opened it. */
const StoryHeader = ({
  name = "",
  summary,
  coverImageUrl,
  isRtl,
  isNew = false,
  titleStyle,
}: StoryHeaderProps) => {
  const direction = isRtl ? "direction-rtl" : "";

  return (
    <Box
      className={coverImageUrl ? "view-story-hero" : undefined}
      sx={{ mb: coverImageUrl ? 2 : 0 }}
    >
      {coverImageUrl && (
        <Box
          sx={{
            width: "100%",
            aspectRatio: "16 / 9",
            overflow: "hidden",
            borderRadius: "var(--r-xl)",
            boxShadow: "var(--shadow-md)",
            mb: 2,
          }}
        >
          <img
            src={coverImageUrl}
            alt={name}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              display: "block",
            }}
          />
        </Box>
      )}
      <Typography
        gutterBottom
        variant="h4"
        component="h1"
        color="primary"
        property="name"
        className={`view-story-card-title ${direction}`}
        sx={{ fontSize: { xs: "2rem", sm: "2.25rem" } }}
        style={titleStyle}
      >
        <DecodeText text={name} play={isNew} />
      </Typography>

      <Typography
        variant="h5"
        component="h2"
        className={`view-story-card-summary ${direction}`}
        sx={{ fontSize: { xs: "1.2rem", sm: "1.5rem" } }}
      >
        {summary}
      </Typography>
    </Box>
  );
};

export default StoryHeader;
