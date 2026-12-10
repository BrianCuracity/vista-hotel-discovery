import type { ContentState } from "./contentModel";

/** Sandbox-only state interface. Implementations must remain in React state, never browser storage. */
export type LocalContentStore = {
  state: ContentState;
  error: string;
  blocked: boolean;
  commit: (change: (state: ContentState) => ContentState) => boolean;
  refresh: () => LocalContentStore;
};
