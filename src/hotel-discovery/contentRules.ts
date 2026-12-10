import { destinations, hotels, hotelTopics, topics } from "./catalog.ts";
import type { ContentType, Purpose } from "./contentModel.ts";

export const announcementCategories = [
  { id: "opening", name: "Opening" }, { id: "renovation", name: "Renovation" },
  { id: "event", name: "Event" }, { id: "new-offering", name: "New offering" },
  { id: "other", name: "Other announcement" },
] as const;
export type ContentIntent = {
  announcementCategory?: string; announcementOther?: string; newsHook?: string;
  storyAngle?: string; question?: string;
};
export type RulePlan = {
  purpose: Purpose; hotelIds: string[]; topicId?: string; destinationId?: string; intent?: ContentIntent;
};
export const typeRules: Record<ContentType, { min: number; max?: number; instruction: string }> = {
  review: { min: 1, max: 1, instruction: "Choose exactly one hotel. Topic and destination are optional; when chosen, the hotel must match both." },
  destination: { min: 1, instruction: "Choose a destination and at least one hotel within it. An optional topic also applies to every hotel." },
  comparison: { min: 2, max: 2, instruction: "Choose exactly two distinct hotels and a shared comparison topic. An optional destination applies to both." },
  list: { min: 2, instruction: "Choose at least two hotels and a topic, destination, or both. Every hotel must match every chosen scope." },
  news: { min: 1, max: 1, instruction: "Choose exactly one hotel, an announcement category, and a meaningful news hook. Describe Other announcements." },
  feature: { min: 1, instruction: "Choose at least one hotel and a meaningful story angle. Multiple hotels require a shared topic." },
  practical: { min: 1, instruction: "Choose at least one hotel and the question you will answer. Multiple hotels require a topic, destination, or both." },
  other: { min: 1, instruction: "Describe a meaningful purpose and choose at least one hotel. Multiple hotels require a topic, destination, or both." },
};
export const meaningful = (value = "") => value.trim().length >= 5 && /\p{L}{3}/u.test(value);
export const ruleInstruction = (type: Purpose["type"]) => type ? typeRules[type].instruction : "Choose a content type to see its requirements.";
export const requiresTopic = (plan: RulePlan) => plan.purpose.type === "comparison" || plan.purpose.type === "feature" && plan.hotelIds.length > 1;
export const requiresScope = (plan: RulePlan) => plan.purpose.type === "list" || ["practical", "other"].includes(plan.purpose.type) && plan.hotelIds.length > 1;
export function selectionFeedback(plan: RulePlan): string {
  const rule = plan.purpose.type ? typeRules[plan.purpose.type] : undefined;
  return rule?.max ? `Choose ${rule.max} ${rule.max === 1 ? "hotel" : "hotels"} · ${plan.hotelIds.length} of ${rule.max} selected`
    : `Choose at least ${rule?.min ?? 1} ${rule?.min === 1 ? "hotel" : "hotels"} · ${plan.hotelIds.length} selected`;
}
export function hotelScopeError(plan: RulePlan, id: string): string {
  const hotel = hotels.find((item) => item.id === id);
  if (!hotel) return "This hotel is not in the discovery collection.";
  if (plan.destinationId && !hotel.destinationIds.includes(plan.destinationId)) return `This hotel is outside ${destinations.find((item) => item.id === plan.destinationId)?.name ?? "the selected destination"}.`;
  if (plan.topicId && !hotelTopics.some((item) => item.hotelId === id && item.topicId === plan.topicId)) return `This hotel does not match ${topics.find((item) => item.id === plan.topicId)?.name ?? "the selected topic"}.`;
  return "";
}
export function countError(purpose: Purpose, ids: string[]): string {
  if (ids.some((id) => !hotels.some((hotel) => hotel.id === id))) return "Choose hotels from the discovery collection.";
  if (new Set(ids).size !== ids.length) return "Choose distinct hotels; a hotel cannot be included twice.";
  const rule = purpose.type ? typeRules[purpose.type] : undefined;
  if (!rule) return "";
  if (rule.max && (ids.length < rule.min || ids.length > rule.max)) return `${purpose.type === "comparison" ? "A Comparison" : purpose.type === "news" ? "News" : "A Hotel Review"} requires exactly ${rule.max === 1 ? "one hotel" : "two distinct hotels"}.`;
  return ids.length < rule.min ? `Select at least ${rule.min === 1 ? "one hotel" : "two distinct hotels"}.` : "";
}
export function scopeErrors(plan: RulePlan): string[] {
  const issues: string[] = [];
  if (requiresTopic(plan) && !plan.topicId) issues.push(plan.purpose.type === "comparison" ? "Choose a comparison topic shared by both hotels." : "Choose a shared topic for a multi-hotel feature.");
  if (plan.purpose.type === "destination" && !plan.destinationId) issues.push("Choose a destination for this guide.");
  if (requiresScope(plan) && !plan.topicId && !plan.destinationId) issues.push("Choose a topic, a destination, or both for this collection.");
  if (plan.topicId && !topics.some((item) => item.id === plan.topicId)) issues.push("Choose a topic from the collection.");
  if (plan.destinationId && !destinations.some((item) => item.id === plan.destinationId)) issues.push("Choose a destination from the collection.");
  for (const id of plan.hotelIds) {
    const issue = hotelScopeError(plan, id);
    if (issue) issues.push(`${hotels.find((item) => item.id === id)?.name ?? id}: ${issue}`);
  }
  return issues;
}
export function intentErrors(plan: RulePlan): string[] {
  const intent = plan.intent ?? {};
  const issues: string[] = [];
  if (plan.purpose.type === "news") {
    if (!announcementCategories.some((item) => item.id === intent.announcementCategory)) issues.push("Choose an announcement category.");
    if (intent.announcementCategory === "other" && !meaningful(intent.announcementOther)) issues.push("Describe the Other announcement with at least 5 characters and a meaningful word.");
    if (!meaningful(intent.newsHook)) issues.push("Enter a meaningful news hook with at least 5 characters and a meaningful word.");
  }
  if (plan.purpose.type === "feature" && !meaningful(intent.storyAngle)) issues.push("Enter a meaningful story angle with at least 5 characters and a meaningful word.");
  if (plan.purpose.type === "practical" && !meaningful(intent.question)) issues.push("Enter the question this piece will answer with at least 5 characters and a meaningful word.");
  return issues;
}
export function additionError(plan: RulePlan, id: string, replace = false): string {
  if (plan.hotelIds.includes(id)) return "This hotel is already selected.";
  const scopeIssue = hotelScopeError(plan, id);
  if (scopeIssue) return scopeIssue;
  const max = plan.purpose.type ? typeRules[plan.purpose.type].max : undefined;
  if (max && plan.hotelIds.length >= max && !(replace && max === 1)) return `The ${max}-hotel limit is reached. ${max === 1 ? "Explicitly replace the selected hotel" : "Remove a hotel"} before adding another.`;
  return "";
}
