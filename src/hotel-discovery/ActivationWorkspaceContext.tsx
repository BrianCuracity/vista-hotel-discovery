import { createContext, useContext } from "react";
import type { ReactNode } from "react";
import type { AwardedActivation } from "./awardedActivationModel";
import type { ActivationView } from "./activationWorkspaceModel";

export type WorkspaceControls = {
  view: ActivationView; hotel: string; publisher: string; search: string;
  slotId: string; setHotel: (id: string) => void;
  openSlot: (id: string) => void; close: () => void;
  params: URLSearchParams; change: (values: Record<string, string>) => void;
  renderAward: (award: AwardedActivation) => ReactNode;
  link: (view: ActivationView, slotId: string, articleId?: string) => void;
};
export const ActivationWorkspaceContext = createContext<WorkspaceControls | null>(null);
export const useActivationWorkspace = () => useContext(ActivationWorkspaceContext);
