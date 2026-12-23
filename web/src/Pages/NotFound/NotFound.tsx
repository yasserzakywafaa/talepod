import { Box } from "@mui/material";
import { NotFound } from "@yasserzakywafaa/client-core/web/errors";
import { useLocalizedPath } from "@yasserzakywafaa/client-core/web/i18n";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { routes } from "src/application/routes";
import confusedBunny from "src/assets/images/not_found_404/confused_bunny_with_magnifier.webp";
import Page from "src/components/shared/Page/Page";

/** client-core's 404 page with the TalePod bunny and the storybook title font. */
const NotFoundPage = () => {
  const { t } = useTranslation("page");
  const localizedPath = useLocalizedPath();

  return (
    <Page title={t("notFound.pageTitle")} noIndex>
      <NotFound
        text={{
          title: t("notFound.title"),
          body: t("notFound.body"),
          home: t("notFound.goToMain"),
        }}
        buttonLook="theme"
        illustration={
          <Box
            component="img"
            src={confusedBunny}
            alt=""
            width={300}
            height={300}
            sx={{ width: { xs: 220, sm: 300 }, height: "auto" }}
          />
        }
        slotProps={{
          kicker: { sx: { color: "text.secondary" } },
          title: { sx: { fontFamily: "var(--font-display)" } },
          homeButton: {
            component: Link,
            to: localizedPath(routes.features),
            size: "large",
          },
        }}
      />
    </Page>
  );
};

export default NotFoundPage;
