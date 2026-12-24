import { User } from "src/shared/types/user";

export interface DashboardOverviewState {
  isFetching: boolean;
  usersCount: number | null;
  storiesCount: number | null;
  /** Newest first. */
  newestUsers: User[];
}

export const getDashboardOverviewInitialState = (): DashboardOverviewState => {
  return {
    isFetching: false,
    usersCount: null,
    storiesCount: null,
    newestUsers: [],
  };
};
