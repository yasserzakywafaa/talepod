import {
  ProfileInfo,
  StoryCreatorInitialState,
  StoryFormat,
  StoryParams,
  getStoryCreatorInitialState,
} from "./state";

import { useEffect, useRef, useState } from "react";
import { routes } from "src/application/routes";
import { consumeCreateDraft } from "src/shared/utils/authReturn";

export interface StoryCreatorStore {
  state: StoryCreatorInitialState;
  updateState: (newState: StoryCreatorInitialState) => void;
  toggleStorySettings: (isStorySettingsExpanded: boolean) => void;
}

type CreateDraft = Partial<{
  profileInfo: Partial<ProfileInfo>;
  storyParams: Partial<StoryParams>;
  format: StoryFormat;
  artStyle: string;
  avatarId: string;
}>;

const useStoryCreatorStore = (): StoryCreatorStore => {
  // Same values on the server and the first client render (hydration-safe).
  const [state, setState] = useState<StoryCreatorInitialState>(() =>
    getStoryCreatorInitialState({ deterministic: true }),
  );
  const appliedClientDefaultsRef = useRef(false);

  // After mount: random defaults, ?style=, and the saved draft (client only).
  useEffect(() => {
    if (appliedClientDefaultsRef.current) return;
    appliedClientDefaultsRef.current = true;

    const initial = getStoryCreatorInitialState();
    // Only the page-scoped provider on /create restores a saved draft; the
    // app-global provider also mounts on "/" (where OAuth lands) and would
    // otherwise consume it first. consumeCreateDraft() removes it once read.
    const draft =
      window.location.pathname === routes.create
        ? (consumeCreateDraft() as CreateDraft | null)
        : null;

    setState((prev) => ({
      ...prev,
      format: draft?.format ?? initial.format,
      artStyle: draft?.artStyle ?? prev.artStyle,
      avatarId: draft?.avatarId ?? prev.avatarId,
      profileInfo: { ...initial.profileInfo, ...draft?.profileInfo },
      storyParams: { ...initial.storyParams, ...draft?.storyParams },
    }));
  }, []);

  const updateState = (newState: StoryCreatorInitialState) => {
    setState(newState);
  };

  const toggleStorySettings = (isStorySettingsExpanded: boolean) => {
    setState((prev) => ({
      ...prev,
      isStorySettingsExpanded: !prev.isStorySettingsExpanded,
    }));
  };

  return {
    state,
    updateState,
    toggleStorySettings,
  };
};

export default useStoryCreatorStore;
