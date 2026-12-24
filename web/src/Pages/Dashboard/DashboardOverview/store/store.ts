import {
  DashboardOverviewState,
  getDashboardOverviewInitialState,
} from "./state";

import { User } from "src/shared/types/user";
import { useState } from "react";

export interface DashboardOverviewStore {
  state: DashboardOverviewState;
  setIsFetching: (isFetching: boolean) => void;
  setUsersCount: (usersCount: number) => void;
  setStoriesCount: (storiesCount: number) => void;
  setNewestUsers: (newestUsers: User[]) => void;
}

const useDashboardOverviewStore = (): DashboardOverviewStore => {
  const initialState = getDashboardOverviewInitialState();
  const [state, setState] = useState<DashboardOverviewState>(initialState);

  const setIsFetching = (isFetching: boolean) => {
    setState((prev) => ({
      ...prev,
      isFetching,
    }));
  };

  const setUsersCount = (usersCount: number) => {
    setState((prev) => ({
      ...prev,
      usersCount,
    }));
  };

  const setStoriesCount = (storiesCount: number) => {
    setState((prev) => ({
      ...prev,
      storiesCount,
    }));
  };

  const setNewestUsers = (newestUsers: User[]) => {
    setState((prev) => ({
      ...prev,
      newestUsers,
    }));
  };

  return {
    state,
    setIsFetching,
    setUsersCount,
    setStoriesCount,
    setNewestUsers,
  };
};

export default useDashboardOverviewStore;
