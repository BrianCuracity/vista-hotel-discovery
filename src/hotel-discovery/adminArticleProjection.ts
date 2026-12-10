import { managementHotels, activationManagementId, type MissionControlState } from "./missionControlModel.ts";
import { publishingBrands } from "./curatedOpportunities.ts";
import { previewPublishers, type ContentState } from "./contentModel.ts";
import { activationPresentation } from "./activationPresentation.ts";
import { hotelIdFor, opportunityFor, requirementTiming, type AwardedActivation } from "./awardedActivationModel.ts";

export type AdminArticle = {
  key: string; id: string; source: "award" | "legacy"; hotelId: string; hotel: string;
  topic: string; topicId: string; publisher: string; publisherId: string; dueDate?: string;
  actualDate?: string; url?: string; published: boolean; slotId?: string; planningEligible: boolean;
  original: AwardedActivation | null;
};
export function adminArticles(awards: AwardedActivation[], content: ContentState, management: MissionControlState): AdminArticle[] {
  const awarded = awards.flatMap<AdminArticle>(record => {
    const opportunity = opportunityFor(record);
    if (!opportunity) return [];
    const key = activationManagementId("award", record.id);
    const override = management.overrides[key];
    const hotelId = override?.hotelId ?? hotelIdFor(record.opportunityId);
    return [{
      key, id: record.id, source: "award", hotelId,
      hotel: managementHotels.find(h => h.id === hotelId)?.name ?? opportunity.hotel,
      topic: opportunity.topic, topicId: opportunity.topicId,
      publisher: publishingBrands.find(b => b.id === record.brandId)?.name ?? record.brandId, publisherId: record.brandId,
      dueDate: override?.dueDate ?? requirementTiming({ publication: record.publicationWindow, publicationStart: record.publicationStart, publicationEnd: record.publicationEnd })?.publicationEnd,
      actualDate: record.publication?.launchDate, url: record.publication?.url, published: record.status === "published",
      slotId: record.opportunitySnapshot?.plannedSlotId, planningEligible: true, original: record,
    }];
  });
  const projects = content.projects.map<AdminArticle>(project => {
    const scope = project.publication ?? project;
    const presentation = activationPresentation(scope, project.expectedDate);
    const key = activationManagementId("legacy", project.id);
    const baseHotel = managementHotels.find(h => h.name === presentation.hotels) ?? managementHotels.find(h => h.id === scope.hotelIds[0]);
    const hotelId = management.overrides[key]?.hotelId ?? baseHotel?.id ?? "";
    return {
      key, id: project.id, source: "legacy", hotelId, hotel: managementHotels.find(h => h.id === hotelId)?.name ?? presentation.hotels,
      topic: presentation.topic, topicId: scope.topicId ?? "",
      publisher: previewPublishers.find(p => p.id === project.publisherId)?.name ?? project.publisherId, publisherId: project.publisherId,
      dueDate: management.overrides[key]?.dueDate ?? presentation.dueDate,
      actualDate: project.publication?.actualDate, url: project.delivery?.url ?? project.publication?.url,
      published: project.status === "finished" || !!project.delivery, planningEligible: scope.hotelIds.length === 1, original: null,
    };
  });
  // Unclaimed gathering drafts are not awards. Preserve delivered legacy drafts only.
  const delivered = content.drafts.filter(d => !!d.delivery).map<AdminArticle>(draft => {
    const presentation = activationPresentation(draft, draft.expectedDate);
    const key = activationManagementId("legacy", draft.id);
    const hotelId = management.overrides[key]?.hotelId ?? draft.hotelIds[0] ?? "";
    return {
      key, id: draft.id, source: "legacy", hotelId, hotel: managementHotels.find(h => h.id === hotelId)?.name ?? presentation.hotels,
      topic: presentation.topic, topicId: draft.topicId ?? "", publisher: previewPublishers.find(p => p.id === draft.publisherId)?.name ?? draft.publisherId ?? "Not recorded",
      publisherId: draft.publisherId ?? "", dueDate: management.overrides[key]?.dueDate ?? presentation.dueDate,
      url: draft.delivery?.url, published: true, planningEligible: draft.hotelIds.length === 1, original: null,
    };
  });
  return [...awarded, ...projects, ...delivered];
}
