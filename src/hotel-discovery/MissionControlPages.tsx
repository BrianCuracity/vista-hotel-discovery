import { useMemo } from "react";
import { useAwardedActivations } from "./AwardedActivationsStore";
import { useContentProjects } from "./useContentProjects";
import { useMissionControl } from "./MissionControlStore";
import { adminArticles } from "./adminArticleProjection";
import ActivationsWorkspace from "./ActivationsWorkspace";
import type { Fulfillment } from "./planningModel";
import "./mission-control.css";
import "./mission-planning.css";
import "./activations-workspace.css";

export default function MissionControlPages({ navigate }: { activationId?: string; navigate: (path: string) => void }) {
  const awards = useAwardedActivations();
  const content = useContentProjects();
  const management = useMissionControl();
  const rows = useMemo(() => adminArticles(awards.allRecords, content.state, management.state), [awards.allRecords, content.state, management.state]);
  const articles = useMemo<Fulfillment[]>(() => rows.filter(r => r.planningEligible).map(r => ({
    id: r.key, hotelId: r.hotelId, date: r.published ? r.actualDate : r.dueDate,
    published: r.published, url: r.url, ...(r.slotId ? { slotId: r.slotId } : {}),
  })), [rows]);
  return <ActivationsWorkspace rows={rows} articles={articles} navigate={navigate}
    error={awards.error || content.error || management.error} blocked={awards.blocked || content.blocked || management.blocked} />;
}
