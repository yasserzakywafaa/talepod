import { Box, Typography } from "@mui/material";
import { DataGrid, GridPaginationModel } from "@mui/x-data-grid";
import axios, { AxiosResponse } from "axios";
import {
  primaryColorOpaqueTen,
  primaryColorOpaqueThirty,
} from "src/application/shared/themes";

import { ApiResponseWithPaging } from "src/shared/types/types";
import END_POINTS from "src/application/shared/endpoints";
import { Story } from "src/components/StoryCreator/store/state";
import { StoryRow, getDashboardStoriesDataGridConfig } from "../../DashboardStories/features/dataGridConfig";
import { useDashboardUserContext } from "../store/Provider";
import { useEffect } from "react";
import { useParams } from "react-router-dom";
import { getUserContact } from "src/shared/utils/getUserContact";
import { getUserFullName } from "src/shared/utils/getUserDisplayName";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { localeFromLanguage } from "@yasserzakywafaa/client-core";

const UserStoriesPage = () => {
  const { t, i18n } = useTranslation("dashboard");
  const locale = localeFromLanguage(i18n.language);
  const { userId } = useParams<{ userId: string }>();
  const {
    store: {
      state: { user },
    },
    manager: { setUp },
  } = useDashboardUserContext();
  const [isFetching, setIsFetching] = useState(false);
  const [stories, setStories] = useState<Story[]>([]);
  const [paging, setPaging] = useState({
    pageNumber: 1,
    pageSize: 10,
    totalCount: 0,
  });

  const config = getDashboardStoriesDataGridConfig(stories, t, locale);

  const handleGetStoriesByPage = async (
    pageNumber: number = 1,
    pageSize: number = 10
  ) => {
    if (!userId) return;

    setIsFetching(true);
    try {
      const response: AxiosResponse<ApiResponseWithPaging<Story[]>> =
        await axios.get(END_POINTS.STORIES.GET_ALL_USER_STORIES, {
          params: {
            userId,
            pageNumber,
            pageSize,
            hasActiveFilters: false,
            filters: JSON.stringify({}),
          },
        });

      setStories(response.data.results as Story[]);
      setPaging({
        pageNumber: response.data.paging.pageNumber,
        pageSize,
        totalCount: response.data.paging.totalCount ?? 0,
      });
    } catch (error) {
      console.error("❌ Failed to get user stories:", error);
    } finally {
      setIsFetching(false);
    }
  };

  const handlePaginationModelChange = (model: GridPaginationModel) => {
    const pageNumber = model.page + 1;
    const pageSize = model.pageSize;
    handleGetStoriesByPage(pageNumber, pageSize);
  };

  useEffect(() => {
    if (userId) {
      setUp(userId);
      handleGetStoriesByPage();
    }
  }, [userId]);

  return (
    <Box>
      <Typography variant="h4" component="h1" color="primary" gutterBottom>
        {t("stories.userStoriesTitle", {
          name: user ? getUserFullName(user, getUserContact(user)) : "…",
        })}
      </Typography>
      <Typography
        variant="body1"
        sx={{
          color: "text.secondary",
          mb: 3
        }}>
        {paging.totalCount
          ? t("stories.userStoriesTotal", { count: paging.totalCount })
          : t("stories.userStoriesEmpty")}
      </Typography>
      <Box sx={{ overflowX: "auto", position: "relative", width: "100%" }}>
        <DataGrid
          slots={{ row: StoryRow }}
          rows={config.rows}
          columns={config.columns}
          paginationMode="server"
          rowCount={paging.totalCount || 0}
          paginationModel={{
            page: (paging.pageNumber || 1) - 1,
            pageSize: paging.pageSize || 10,
          }}
          onPaginationModelChange={handlePaginationModelChange}
          pageSizeOptions={[10, 20, 50, 100]}
          disableRowSelectionOnClick
          disableAutosize
          disableColumnResize
          loading={isFetching}
          sx={{
            "& .MuiDataGrid-row:nth-of-type(odd)": {
              backgroundColor: primaryColorOpaqueTen,
            },
            "& .MuiDataGrid-row:hover": {
              backgroundColor: primaryColorOpaqueThirty,
            },
          }}
        />
      </Box>
    </Box>
  );
};

export default UserStoriesPage;
