import { curatedOpportunities, publishingBrands } from "./curatedOpportunities.ts";
import type { ManagedOpportunity } from "./planningOpportunities.ts";
import { marketplaceToday } from "./marketplaceCalendar.ts";

export const awardStorageKey = "curacity-awarded-activations-v1";
export type AwardedActivation = {
  id: string;
  brandId: string;
  opportunityId: string;
  awardedAt: string;
  seenAt?: string;
  status: "in-progress" | "published";
  // Snapshot the requirement, not the publisher's interest/award date.
  publicationWindow: string;
  publicationStart: string;
  publicationEnd: string;
  supportingHotelIds: string[];
  publication?: { url: string; recordedAt: string; launchDate?: string };
  opportunitySnapshot?: ManagedOpportunity;
};
export type AwardState = { version: 1; articles: AwardedActivation[] };
export const emptyAwards = (): AwardState => ({ version: 1, articles: [] });
export const opportunityFor = (article: AwardedActivation) => article.opportunitySnapshot ?? curatedOpportunities.find(item => item.id === article.opportunityId);
export const hotelIdFor = (id: string) => id.split(":")[0];
const validTimestamp = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}T/.test(value) && Number.isFinite(Date.parse(value));
export const validRequirementDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value)
  && !Number.isNaN(Date.parse(`${value}T12:00:00Z`))
  && new Date(`${value}T12:00:00Z`).toISOString().slice(0, 10) === value;
export function requirementTiming(opportunity: { publication?: string; publicationStart?: string; publicationEnd?: string }) {
  const { publication, publicationStart, publicationEnd } = opportunity;
  if (!publication?.trim() || !publicationStart || !publicationEnd || !validRequirementDate(publicationStart) ||
      !validRequirementDate(publicationEnd) || publicationStart > publicationEnd) return null;
  return { publicationWindow: publication, publicationStart, publicationEnd };
}
export function normalizedArticleUrl(value: string): string {
  let url: URL;
  try { url = new URL(value.trim()); } catch { throw new Error("Enter the full published article URL, starting with https:// or http://."); }
  const host = url.hostname.toLowerCase();
  if (!["https:", "http:"].includes(url.protocol) || url.username || url.password || !host.includes(".") ||
      host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".test") ||
      host.endsWith(".internal") || /^\d+\.\d+\.\d+\.\d+$/.test(host) || host.includes(":")) {
    throw new Error("Enter a public HTTP(S) article URL, not a local address or a URL containing credentials.");
  }
  url.hash = "";
  url.hostname = host.replace(/^www\./, "");
  url.pathname = url.pathname.replace(/\/+$/, "") || "/";
  return url.href;
}
export function decodeAwards(raw: string | null): AwardState {
  if (raw === null) return emptyAwards();
  const state = JSON.parse(raw) as AwardState;
  if (!state || state.version !== 1 || !Array.isArray(state.articles)) throw new Error("Invalid award data");
  const ids = new Set<string>(), pairs = new Set<string>(), urls = new Set<string>(), slots = new Set<string>();
  for (const article of state.articles) {
    const opportunity = article && opportunityFor(article);
    const brand = article && publishingBrands.find(item => item.id === article.brandId);
    if (article?.opportunitySnapshot) {
      const snapshot = article.opportunitySnapshot;
      if (slots.has(snapshot.plannedSlotId!)) throw new Error("Duplicate article reservation");
      slots.add(snapshot.plannedSlotId!);
      if (snapshot.boundaryConfirmed !== undefined && typeof snapshot.boundaryConfirmed !== "boolean") throw new Error("Invalid annual boundary confirmation");
      if (!snapshot || snapshot.id !== article.opportunityId || typeof snapshot.plannedSlotId !== "string" ||
          ["id", "hotel", "city", "region", "topicId", "topic", "image", "standout", "type", "claimBy", "publication", "publicationStart", "publicationEnd"].some(key => typeof snapshot[key as keyof ManagedOpportunity] !== "string") ||
          !snapshot.source || ["title", "url", "checkedOn", "evidence"].some(key => typeof snapshot.source[key as keyof typeof snapshot.source] !== "string")) throw new Error("Invalid planning award snapshot");
      if (snapshot.planningMonth !== undefined && (typeof snapshot.planningMonth !== "string" ||
        !/^\d{4}-(0[1-9]|1[0-2])$/.test(snapshot.planningMonth) ||
        !snapshot.annualStart || !snapshot.annualEnd || !validRequirementDate(snapshot.annualStart) ||
        !validRequirementDate(snapshot.annualEnd) || snapshot.annualStart > snapshot.annualEnd ||
        (snapshot.boundaryReview !== undefined && typeof snapshot.boundaryReview !== "boolean")))
        throw new Error("Invalid month-level planning award snapshot");
    }
    if (!article || typeof article.id !== "string" || !article.id || ids.has(article.id) || !opportunity ||
        !brand || (!article.opportunitySnapshot && !brand.topics.includes(opportunity.topicId)) || !["in-progress", "published"].includes(article.status) ||
        !validTimestamp(article.awardedAt) || (article.seenAt !== undefined && !validTimestamp(article.seenAt)) ||
        typeof article.publicationWindow !== "string" || typeof article.publicationStart !== "string" || typeof article.publicationEnd !== "string" ||
        !Array.isArray(article.supportingHotelIds) || new Set(article.supportingHotelIds).size !== article.supportingHotelIds.length ||
        article.supportingHotelIds.some(id => typeof id !== "string" || id === hotelIdFor(article.opportunityId) ||
          !curatedOpportunities.some(item => hotelIdFor(item.id) === id))) throw new Error("Invalid award data");
    // Empty timing is allowed: the UI must flag it rather than invent a deadline.
    if ((article.publicationStart || article.publicationEnd || article.publicationWindow) &&
        !requirementTiming({ publication: article.publicationWindow, publicationStart: article.publicationStart, publicationEnd: article.publicationEnd })) throw new Error("Invalid requirement timing");
    const pair = `${article.brandId}:${article.opportunityId}`;
    if (pairs.has(pair)) throw new Error("Duplicate award");
    ids.add(article.id); pairs.add(pair);
    if (article.status === "published") {
      if (!article.publication || !validTimestamp(article.publication.recordedAt)) throw new Error("Invalid publication");
      if (article.publication.launchDate !== undefined && !validRequirementDate(article.publication.launchDate)) throw new Error("Invalid launch date");
      const url = normalizedArticleUrl(article.publication.url);
      if (urls.has(url)) throw new Error("Duplicate article URL");
      urls.add(url);
    } else if (article.publication) throw new Error("Invalid publication status");
  }
  return state;
}
export function awardOpportunity(state: AwardState, brandId: string, opportunityId: string, at: string, id: string, managed?: ManagedOpportunity, dueDate?: string): AwardState {
  const opportunity = managed ?? curatedOpportunities.find(item => item.id === opportunityId);
  const brand = publishingBrands.find(item => item.id === brandId);
  if (!opportunity || !brand || (!managed?.plannedSlotId && !brand.topics.includes(opportunity.topicId)) || opportunity.id !== opportunityId) throw new Error("This hotel topic is not available for this publishing brand.");
  if (state.articles.some(item => item.brandId === brandId && item.opportunityId === opportunityId)) throw new Error("This hotel topic already has an activation. No duplicate was created.");
  if (managed?.plannedSlotId && state.articles.some(item => item.opportunitySnapshot?.plannedSlotId === managed.plannedSlotId))
    throw new Error("This planned activation has already been awarded to a publisher. One planned slot can have only one awarded publisher.");
  let timing = requirementTiming(opportunity) ?? { publicationWindow: "", publicationStart: "", publicationEnd: "" };
  if (managed?.planningMonth) {
    if (!dueDate || !validRequirementDate(dueDate)) throw new Error("An exact publication due date is required to commit this article.");
    if (dueDate < marketplaceToday(new Date(at))) throw new Error("The publication due date cannot be before the claim.");
    if (dueDate.slice(0, 7) !== managed.planningMonth || !managed.annualStart || !managed.annualEnd ||
      dueDate < managed.annualStart || dueDate > managed.annualEnd)
      throw new Error("Choose a due date within the planning month and the hotel's subscription year. Reschedule the plan first if needed.");
    timing = { publicationWindow: `Publication due ${dueDate}`, publicationStart: dueDate, publicationEnd: dueDate };
  }
  return { version: 1, articles: [...state.articles, { id, brandId, opportunityId, awardedAt: at, status: "in-progress", ...timing, supportingHotelIds: [], ...(managed?.plannedSlotId ? { opportunitySnapshot: managed } : {}) }] };
}
export function recordPublication(state: AwardState, brandId: string, id: string, value: string, at: string, launchDate?: string): AwardState {
  if (launchDate !== undefined && (!validRequirementDate(launchDate) || launchDate > at.slice(0, 10))) throw new Error("Enter a valid launch date that is not in the future.");
  const article = state.articles.find(item => item.id === id && item.brandId === brandId);
  if (!article) throw new Error("This activation is not available for this publishing brand.");
  if (article.status === "published") throw new Error("This article is already recorded as published.");
  const url = normalizedArticleUrl(value);
  if (state.articles.some(item => item.publication && normalizedArticleUrl(item.publication.url) === url))
    throw new Error("This article URL is already recorded. One article is one payable deliverable, even when it covers several hotels.");
  return { ...state, articles: state.articles.map(item => item.id === id ? { ...item, status: "published", seenAt: item.seenAt ?? at, publication: { url, recordedAt: at, ...(launchDate ? { launchDate } : {}) } } : item) };
}
export function correctPublicationUrl(state: AwardState, brandId: string, id: string, value: string): AwardState {
  const article = state.articles.find(item => item.id === id && item.brandId === brandId);
  if (!article || article.status !== "published" || !article.publication) throw new Error("Only a published activation for this brand can have its URL corrected.");
  const url = normalizedArticleUrl(value);
  if (state.articles.some(item => item.id !== id && item.publication && normalizedArticleUrl(item.publication.url) === url))
    throw new Error("This article URL is already recorded for another activation.");
  return { ...state, articles: state.articles.map(item => item.id === id ? { ...item, publication: { ...item.publication!, url } } : item) };
}
