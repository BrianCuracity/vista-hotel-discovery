import type { AwardedActivation } from "./awardedActivationModel.ts";
import { contentStorageKey, decodeContent, emptyContent } from "./contentModel.ts";
import { activationManagementId, decodeMissionControl, missionControlStorageKey } from "./missionControlModel.ts";
import type { Fulfillment } from "./planningModel.ts";

/** The same dates and corrected identities used by the staff ledger.
 * Undated or multi-hotel history prevents automatic backfilling for affected
 * hotels rather than inventing an allocation against their annual capacity.
 */
export function planningFulfillment(storage: Pick<Storage, "getItem">, awards: AwardedActivation[]): Fulfillment[] {
  const rawContent = storage.getItem(contentStorageKey);
  const content = rawContent === null ? emptyContent() : decodeContent(rawContent);
  const management = decodeMissionControl(storage.getItem(missionControlStorageKey));
  const articles: Fulfillment[] = awards.map(a => {
    const override = management.overrides[activationManagementId("award", a.id)];
    return { id: a.id, hotelId: override?.hotelId ?? a.opportunityId.split(":")[0], slotId: a.opportunitySnapshot?.plannedSlotId,
      published: a.status === "published", date: a.status === "published" ? a.publication?.launchDate : override?.dueDate ?? a.publicationEnd,
      url: a.publication?.url };
  });
  for (const project of content.projects) {
    const scope = project.publication ?? project;
    const override = management.overrides[activationManagementId("legacy", project.id)];
    const published = project.status === "finished" || !!project.delivery;
    for (const hotelId of scope.hotelIds) articles.push({ id: project.id, hotelId: override?.hotelId ?? hotelId, published,
      date: scope.hotelIds.length === 1 ? (published ? project.publication?.actualDate : override?.dueDate ?? project.expectedDate) : undefined,
      url: project.delivery?.url ?? project.publication?.url });
  }
  for (const draft of content.drafts.filter(d => d.delivery)) {
    const override = management.overrides[activationManagementId("legacy", draft.id)];
    for (const hotelId of draft.hotelIds) articles.push({ id: draft.id, hotelId: override?.hotelId ?? hotelId, published: true, url: draft.delivery?.url });
  }
  return articles;
}
