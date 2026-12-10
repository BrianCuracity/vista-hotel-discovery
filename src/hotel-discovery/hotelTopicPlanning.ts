import { hotelTopics } from "./catalog.ts";
import { publishingBrands } from "./curatedOpportunities.ts";

/** Replace this adapter with authoritative property configuration/analytics when supplied.
 * Discovery associations below are explicitly illustrative, never inferred analytics.
 */
export type HotelTopicPlan = {
  topicId: string;
  rank?: number;
  competitiveSetSize?: number;
  recommendationRate?: number;
  performance: "needs-attention" | "performing-well" | "unavailable";
  source: "illustrative";
};
export type HotelPlanningConfiguration = {
  hotelId: string;
  topics: HotelTopicPlan[];
  recommendations: Record<string, string[]>;
};
const exampleMetrics: Record<string, Omit<HotelTopicPlan, "topicId" | "source">> = {
  "mercer-house:fine-dining": { rank: 4, competitiveSetSize: 10, recommendationRate: 13, performance: "needs-attention" },
  "mercer-house:architecture": { rank: 2, competitiveSetSize: 10, recommendationRate: 38, performance: "performing-well" },
};
// These orders are authored examples for these exact pairs, not a matching algorithm.
const exampleRecommendations: Record<string, string[]> = {
  "mercer-house:fine-dining": ["luxury-columnist", "table-notebook", "city-weekender", "design-dispatch", "slow-stays"],
  "mercer-house:architecture": ["design-dispatch", "city-weekender", "luxury-columnist"],
  "mercer-house:wellness": ["slow-stays", "wellness-notes", "luxury-columnist"],
  "walker-hotel-greenwich-village:fine-dining": ["table-notebook", "luxury-columnist", "city-weekender"],
};
// Stable, wholly fictitious fixtures for every configured pair. These are not
// analytics, a performance threshold, or a publisher-matching algorithm.
const sampleMetrics: Omit<HotelTopicPlan, "topicId" | "source">[] = [
  { rank: 5, competitiveSetSize: 10, recommendationRate: 13, performance: "needs-attention" },
  { rank: 7, competitiveSetSize: 9, recommendationRate: 16, performance: "needs-attention" },
  { rank: 4, competitiveSetSize: 7, recommendationRate: 8, performance: "needs-attention" },
  { rank: 3, competitiveSetSize: 12, recommendationRate: 24, performance: "needs-attention" },
  { rank: 2, competitiveSetSize: 8, recommendationRate: 34, performance: "performing-well" },
  { rank: 6, competitiveSetSize: 11, recommendationRate: 11, performance: "needs-attention" },
];
const sampleIndex = (value: string) => [...value].reduce((hash, character) => (hash * 31 + character.charCodeAt(0)) >>> 0, 7);
const sampleSuggestions = (hotelId: string, topicId: string) => {
  const preferred = /art|architect|design|historic/.test(topicId)
    ? ["design-dispatch", "city-weekender", "luxury-columnist"]
    : /dining|food|farm|bar/.test(topicId)
      ? ["table-notebook", "luxury-columnist", "city-weekender"]
      : /wellness|spa|romantic/.test(topicId)
        ? ["wellness-notes", "slow-stays", "luxury-columnist"]
        : ["open-air-journal", "slow-stays", "city-weekender"];
  const all = [...new Set([...preferred, ...publishingBrands.map(brand => brand.id)])];
  const offset = sampleIndex(`${hotelId}:${topicId}`) % preferred.length;
  return [...preferred.slice(offset), ...preferred.slice(0, offset), ...all.filter(id => !preferred.includes(id))].slice(0, 5);
};
export const illustrativeHotelPlanning: HotelPlanningConfiguration[] = [
  ...new Set(hotelTopics.map(item => item.hotelId)),
  "walker-hotel-greenwich-village",
].map(hotelId => ({
  hotelId,
  topics: (hotelId === "walker-hotel-greenwich-village" ? ["fine-dining"] :
    hotelTopics.filter(item => item.hotelId === hotelId).map(item => item.topicId)).map(topicId => ({
      topicId, source: "illustrative" as const,
      ...(exampleMetrics[`${hotelId}:${topicId}`] ?? sampleMetrics[sampleIndex(`${hotelId}:${topicId}`) % sampleMetrics.length]),
    })),
  recommendations: Object.fromEntries((hotelId === "walker-hotel-greenwich-village" ? ["fine-dining"] :
    hotelTopics.filter(item => item.hotelId === hotelId).map(item => item.topicId))
    .map(topicId => [topicId, exampleRecommendations[`${hotelId}:${topicId}`] ?? sampleSuggestions(hotelId, topicId)])),
}));
export function validateHotelPlanning(config: HotelPlanningConfiguration) {
  if (!config.hotelId || config.topics.length > 6 || new Set(config.topics.map(t => t.topicId)).size !== config.topics.length)
    throw new Error("Configure up to six unique property topics.");
  for (const topic of config.topics) {
    if (!topic.topicId || !["needs-attention", "performing-well", "unavailable"].includes(topic.performance) ||
      (topic.rank !== undefined && (!Number.isSafeInteger(topic.rank) || topic.rank < 1)) ||
      (topic.competitiveSetSize !== undefined && (!Number.isSafeInteger(topic.competitiveSetSize) || topic.competitiveSetSize < 1)) ||
      (topic.rank !== undefined && topic.competitiveSetSize !== undefined && topic.rank > topic.competitiveSetSize) ||
      (topic.recommendationRate !== undefined && (!Number.isFinite(topic.recommendationRate) || topic.recommendationRate < 0 || topic.recommendationRate > 100)))
      throw new Error("Invalid property-topic performance data.");
  }
  for (const [topic, ids] of Object.entries(config.recommendations)) {
    if (!config.topics.some(t => t.topicId === topic) || ids.length > 5 || new Set(ids).size !== ids.length ||
      ids.some(id => !publishingBrands.some(b => b.id === id))) throw new Error("Invalid property-topic brand recommendations.");
  }
  return config;
}
illustrativeHotelPlanning.forEach(validateHotelPlanning);
export const configuredTopics = (hotelId: string) => [...(illustrativeHotelPlanning.find(c => c.hotelId === hotelId)?.topics ?? [])]
  .sort((a, b) => Number(a.performance === "performing-well") - Number(b.performance === "performing-well") ||
    (b.rank !== undefined && b.competitiveSetSize && a.rank !== undefined && a.competitiveSetSize
      ? b.rank / b.competitiveSetSize - a.rank / a.competitiveSetSize : 0) ||
    (a.recommendationRate ?? Infinity) - (b.recommendationRate ?? Infinity));
export const defaultTopicCandidates = (hotelId: string) => {
  const configured = configuredTopics(hotelId);
  const attention = configured.filter(t => t.performance === "needs-attention");
  return attention.length ? attention : configured.filter(t => t.performance === "performing-well").slice(0, 1);
};
export const suggestedBrands = (hotelId: string, topicId: string) =>
  [...(illustrativeHotelPlanning.find(c => c.hotelId === hotelId)?.recommendations[topicId] ?? [])];
const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th"}`;
export const performanceLabel = (topic: HotelTopicPlan) => topic.rank !== undefined && topic.competitiveSetSize !== undefined
  ? `${ordinal(topic.rank)} of ${topic.competitiveSetSize}` : "Competitive position unavailable";
export const recommendationLabel = (topic: HotelTopicPlan) => topic.recommendationRate !== undefined
  ? `${topic.recommendationRate}% recommendation rate` : "Recommendation rate unavailable";
