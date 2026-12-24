import { User } from "src/shared/types/user";

export interface DashboardUserState {
  isFetching: boolean;
  user: User | null;
  /** Null until loaded. */
  storiesCount: number | null;
}

export const getDashboardUserInitialState = (): DashboardUserState => {
  return {
    isFetching: false,
    user: null,
    storiesCount: null,
  };
};
