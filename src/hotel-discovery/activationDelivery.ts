import { normalizedArticleUrl } from "./awardedActivationModel.ts";
import { previewPublishers, type ContentState } from "./contentModel.ts";

// Delivery is additive: old planning/history fields remain intact. The preview
// treats existing unfinished pieces as awarded work without rerunning old type rules.
function findPiece(state: ContentState, id: string, publisherId: string) {
  const piece = [...state.projects, ...state.drafts].find(item => item.id === id);
  if (!previewPublishers.some(item => item.id === publisherId) || !piece ||
      (piece.publisherId && piece.publisherId !== publisherId)) {
    throw new Error("This activation is not available for your publisher profile.");
  }
  return piece;
}
function checkedUrl(state: ContentState, id: string, value: string) {
  const url = normalizedArticleUrl(value);
  if ([...state.projects, ...state.drafts].some(piece => {
    if (piece.id === id) return false;
    const saved = piece.delivery?.url ?? state.projects.find(project => project.id === piece.id)?.publication?.url;
    return saved && normalizedArticleUrl(saved) === url;
  })) throw new Error("This article URL is already recorded for another activation.");
  return url;
}
export function recordLegacyDelivery(state: ContentState, id: string, publisherId: string, value: string, at = new Date().toISOString()): ContentState {
  const piece = findPiece(state, id, publisherId);
  if (piece.delivery || ("status" in piece && piece.status === "finished")) throw new Error("This activation is already published. Use Edit URL to correct its link.");
  const delivery = { url: checkedUrl(state, id, value), recordedAt: at };
  return {
    ...state,
    projects: state.projects.map(item => item.id === id ? { ...item, delivery } : item),
    drafts: state.drafts.map(item => item.id === id ? { ...item, delivery } : item),
  };
}
export function correctLegacyPublicationUrl(state: ContentState, id: string, publisherId: string, value: string): ContentState {
  const piece = findPiece(state, id, publisherId);
  if (!piece.delivery && !("status" in piece && piece.status === "finished")) throw new Error("Only a published activation has a URL to correct.");
  const url = checkedUrl(state, id, value);
  return {
    ...state,
    projects: state.projects.map(item => item.id !== id ? item : item.delivery
      ? { ...item, delivery: { ...item.delivery, url } }
      : { ...item, publication: { ...item.publication!, url } }),
    drafts: state.drafts.map(item => item.id === id && item.delivery ? { ...item, delivery: { ...item.delivery, url } } : item),
  };
}
