import {
  Box,
  ButtonBase,
  Card,
  CardActionArea,
  CardContent,
  Tooltip,
  Typography,
} from "@mui/material";
import {
  AnimatedNumber,
  AvatarStack,
} from "@yasserzakywafaa/client-core/web/motion";
import { Link, useNavigate } from "react-router-dom";
import { PeopleOutlined } from "@mui/icons-material";
import ProfileAvatar from "src/components/shared/ProfileAvatar";
import { User } from "src/shared/types/user";
import { getUserContact } from "src/shared/utils/getUserContact";
import { getUserFullName } from "src/shared/utils/getUserDisplayName";
import { routes } from "src/application/routes";
import { useTranslation } from "react-i18next";

const AVATAR_SIZE = 36;

interface NewestUsersCardProps {
  usersCount: number | null;
  /** Newest first. */
  users: User[];
}

/** How many users there are, and who joined last. */
const NewestUsersCard = ({ usersCount, users }: NewestUsersCardProps) => {
  const { t } = useTranslation("dashboard");
  const navigate = useNavigate();

  return (
    <Card sx={{ height: "100%" }}>
      <CardActionArea onClick={() => navigate(routes.dashboard.users)}>
        <CardContent sx={{ pb: 1 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
            <PeopleOutlined color="primary" />
            <Typography variant="h6">{t("overview.totalUsers")}</Typography>
          </Box>
          <Typography variant="h4" color="primary">
            {usersCount !== null ? (
              <AnimatedNumber value={usersCount} animateOnMount />
            ) : (
              "--"
            )}
          </Typography>
          <Typography variant="body2" sx={{ color: "text.secondary" }}>
            {t("overview.usersActive")}
          </Typography>
        </CardContent>
      </CardActionArea>
      {users.length > 0 && (
        <CardContent sx={{ pt: 0 }}>
          <Typography variant="body2" sx={{ color: "text.secondary", mb: 1 }}>
            {t("overview.newestUsers")}
          </Typography>
          <AvatarStack
            label={t("overview.newestUsers")}
            size={AVATAR_SIZE}
            overlap={0.2}
          >
            {users.map((user) => {
              const name = getUserFullName(user, getUserContact(user));
              return (
                <Tooltip key={user._id} title={name}>
                  <ButtonBase
                    component={Link}
                    to={routes.dashboard.viewUser(user._id)}
                    aria-label={name}
                    sx={{
                      "& .MuiAvatar-root": {
                        m: 0,
                        boxShadow: "none",
                        fontSize: 14,
                      },
                    }}
                  >
                    <ProfileAvatar
                      user={user}
                      avatarSize={{ width: AVATAR_SIZE, height: AVATAR_SIZE }}
                      verifiedBadgeSize={12}
                    />
                  </ButtonBase>
                </Tooltip>
              );
            })}
          </AvatarStack>
        </CardContent>
      )}
    </Card>
  );
};

export default NewestUsersCard;
