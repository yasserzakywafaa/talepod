import { useMorph } from "@yasserzakywafaa/client-core/web/motion";
import type { MorphLinkState } from "@yasserzakywafaa/client-core/web/motion/grid";
import { Box, CircularProgress, Grid, Typography } from "@mui/material";

import RoleSelector from "./features/RoleSelector";
import StoriesCard from "./features/StoriesCard";
import UserInfoCard from "./features/UserInfoCard";
import { useDashboardUserContext } from "./store/Provider";
import { getUserContact } from "src/shared/utils/getUserContact";
import { getUserFullName } from "src/shared/utils/getUserDisplayName";
import { routes } from "src/application/routes";
import { useEffect, useState } from "react";
import { useLocation, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";

const DashboardUser = () => {
  const { t } = useTranslation("dashboard");
  const { userId } = useParams<{ userId: string }>();
  const morph = useMorph(routes.dashboard.viewUser(userId ?? ""));
  const linkState = useLocation().state as MorphLinkState | null;
  /** The id whose answer has arrived, found or not. */
  const [answeredId, setAnsweredId] = useState<string>();
  const {
    store: {
      state: { user, storiesCount },
    },
    manager: { setUp, handleUpdateUserRole },
  } = useDashboardUserContext();

  useEffect(() => {
    if (userId) {
      setUp(userId).then(() => setAnsweredId(userId));
    }
  }, [userId]);

  /** Until the user is loaded: the name the list passed along. */
  const renderTitle = (name?: string) => (
    <Typography
      variant="h4"
      component="h1"
      color="primary"
      gutterBottom
      sx={{ width: "fit-content" }}
      style={morph("title")}
    >
      {name || t("admin.user.title")}
    </Typography>
  );

  // The store may still hold the previous user on the first render.
  if (answeredId !== userId && user?._id !== userId) {
    return (
      <Box sx={{ marginY: 3 }} style={morph("card")}>
        {renderTitle(linkState?.name)}
        <Box
          sx={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            minHeight: "400px",
          }}
        >
          <CircularProgress />
        </Box>
      </Box>
    );
  }

  if (!user) {
    return (
      <Box>
        <Typography variant="h4" component="h1" color="primary" gutterBottom>
          {t("admin.user.notFoundTitle")}
        </Typography>
        <Typography variant="body1" sx={{
          color: "text.secondary"
        }}>
          {t("admin.user.notFoundDescription")}
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ marginY: 3 }} style={morph("card")}>
      {renderTitle(getUserFullName(user, getUserContact(user)))}
      <Typography
        variant="body1"
        sx={{
          color: "text.secondary",
          mb: 3
        }}>
        {t("admin.user.subtitle")}
      </Typography>
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 6 }}>
          <UserInfoCard user={user} />
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <RoleSelector user={user} onRoleChange={handleUpdateUserRole} />
        </Grid>

        <Grid size={{ xs: 12, sm: 6 }}>
          <StoriesCard storiesCount={storiesCount} userId={user._id} />
        </Grid>
      </Grid>
    </Box>
  );
};

export default DashboardUser;
