import { destinations, hotels, hotelTopics, topics } from "./catalog.ts";
import type { Hotel, HotelTopic, SearchCriteria, Topic } from "./catalog.ts";
import { hotelScopeError, requiresScope, requiresTopic, type RulePlan } from "./contentRules.ts";
import { destinationContext } from "./geography.ts";

export type SearchResult = { hotel: Hotel; topic: Topic; association: HotelTopic; score: number };
export type SearchSuggestion = {
  id: string;
  label: string;
  group: "Topics" | "Destinations" | "Hotels" | "Suggested combined searches";
  description: string;
  criteria: SearchCriteria;
};

export const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

const aliases: Record<string, string[]> = {
  "fine-dining": ["fine dining", "dining", "food", "culinary"],
  wellness: ["wellness", "wellness and spa", "wellness spa", "spa"],
  architecture: ["architecture", "architecture and design", "architecture design", "design"],
  adventure: ["adventure", "outdoors", "hiking"],
  "arts-culture": ["arts culture", "arts and culture", "arts", "culture"],
  sustainability: ["sustainability", "sustainable", "eco"],
  "new-york-city": ["new york city", "new york", "nyc"],
  miami: ["miami"],
  "napa-valley": ["napa valley", "napa"],
  california: ["california"],
  caribbean: ["caribbean"],
  europe: ["europe"],
};

const namesFor = (id: string, name: string) => [normalize(name), normalize(id), ...(aliases[id] ?? [])];
const containsPhrase = (text: string, phrase: string) => (` ${text} `).includes(` ${phrase} `);
const entityInText = <T extends { id: string; name: string }>(items: T[], text: string): T | undefined =>
  items.flatMap((item) => namesFor(item.id, item.name).map((name) => ({ item, name })))
    .sort((a, b) => b.name.length - a.name.length)
    .find(({ name }) => containsPhrase(text, name))?.item;

export function parseSearch(input: string): SearchCriteria {
  const text = normalize(input);
  if (!text) return {};
  const exactHotel = hotels.find((hotel) => normalize(hotel.name) === text || normalize(hotel.id) === text);
  if (exactHotel) return { hotelId: exactHotel.id };
  const topic = entityInText(topics, text);
  const destination = entityInText(destinations, text);
  // Keep unrecognized words as a real query; never quietly discard them.
  let remaining = text;
  for (const item of [topic, destination]) {
    if (item) for (const name of namesFor(item.id, item.name).sort((a, b) => b.length - a.length)) {
      remaining = (` ${remaining} `).replace(` ${name} `, " ").trim();
    }
  }
  remaining = remaining.replace(/\b(in|and|at|near|hotels|hotel|with|for)\b/g, " ").replace(/\s+/g, " ").trim();
  return {
    ...(topic ? { topic: topic.id } : {}),
    ...(destination ? { destination: destination.id } : {}),
    ...(remaining ? { query: remaining } : {}),
  };
}

/** Isolated MVP scoring: replace here when verified evidence/backend ranking exists. */
export function associationScore(association: HotelTopic): number {
  return association.relevanceScore * 0.45
    + association.distinctivenessScore * 0.30
    + association.evidenceQuality * 0.15
    + (association.featuredImage ? association.imageQuality : 0) * 0.10;
}

export function primaryAssociation(hotelId: string, topicId?: string): HotelTopic | undefined {
  return hotelTopics.filter((item) => item.hotelId === hotelId && (!topicId || item.topicId === topicId))
    .sort((a, b) => associationScore(b) - associationScore(a) || a.topicId.localeCompare(b.topicId))[0];
}

export function searchHotels(criteria: SearchCriteria): SearchResult[] {
  if (criteria.topic && !topics.some((topic) => topic.id === criteria.topic)) return [];
  if (criteria.destination && !destinations.some((destination) => destination.id === criteria.destination)) return [];
  const query = normalize(criteria.query ?? "");
  return hotels.flatMap((hotel): SearchResult[] => {
    if (criteria.hotelId && criteria.hotelId !== hotel.id) return [];
    if (criteria.destination && !hotel.destinationIds.includes(criteria.destination)) return [];
    if (query && !normalize(`${hotel.name} ${hotel.city} ${hotel.region} ${hotel.country}`).includes(query)) return [];
    const association = primaryAssociation(hotel.id, criteria.topic);
    if (!association) return [];
    const topic = topics.find((item) => item.id === association.topicId);
    if (!topic) throw new Error(`Missing topic for ${hotel.id}`);
    return [{ hotel, topic, association, score: associationScore(association) }];
  }).sort((a, b) => b.score - a.score || a.hotel.id.localeCompare(b.hotel.id));
}

/** Discovery filters may narrow a declared plan, never broaden it. */
export function searchForPiece(plan: RulePlan, criteria: SearchCriteria): SearchResult[] {
  if (requiresTopic(plan) && !plan.topicId || requiresScope(plan) && !plan.topicId && !plan.destinationId || plan.purpose.type === "destination" && !plan.destinationId) return [];
  if (criteria.topic && plan.topicId && criteria.topic !== plan.topicId) return [];
  return searchHotels({ ...criteria, topic: plan.topicId || criteria.topic })
    .filter((result) => !plan.hotelIds.includes(result.hotel.id) && !hotelScopeError(plan, result.hotel.id));
}

export function getSuggestions(input: string): SearchSuggestion[] {
  const text = normalize(input);
  const matches = (id: string, name: string) => !text || namesFor(id, name).some((value) => value.includes(text) || containsPhrase(text, value));
  const topicSuggestions: SearchSuggestion[] = topics.filter((item) => matches(item.id, item.name)).slice(0, 4).map((topic) => ({
    id: `topic-${topic.id}`, label: topic.name, group: "Topics", description: "Explore hotels by topic", criteria: { topic: topic.id },
  }));
  const destinationSuggestions: SearchSuggestion[] = destinations.filter((item) => matches(item.id, item.name)).slice(0, 4).map((destination) => ({
    id: `destination-${destination.id}`, label: destination.name, group: "Destinations", description: destinationContext(destination.id), criteria: { destination: destination.id },
  }));
  const hotelSuggestions: SearchSuggestion[] = text.length >= 2 ? hotels.filter((hotel) => normalize(hotel.name).includes(text)).slice(0, 4).map((hotel) => ({
    id: `hotel-${hotel.id}`, label: hotel.name, group: "Hotels", description: `${hotel.city}, ${hotel.country}`, criteria: { hotelId: hotel.id },
  })) : [];
  const parsed = parseSearch(input);
  const combinations = topics.flatMap((topic) => destinations.map((destination) => ({ topic, destination })))
    .filter(({ topic, destination }) => searchHotels({ topic: topic.id, destination: destination.id }).length > 0)
    .filter(({ topic, destination }) => {
      if (!text) return topic.id === "fine-dining" && destination.id === "miami";
      if (parsed.topic || parsed.destination) return (!parsed.topic || parsed.topic === topic.id) && (!parsed.destination || parsed.destination === destination.id);
      return normalize(`${topic.name} in ${destination.name}`).includes(text);
    })
    .slice(0, 3).map(({ topic, destination }): SearchSuggestion => ({
      id: `combined-${topic.id}-${destination.id}`,
      label: `${topic.name} in ${destination.name}`,
      group: "Suggested combined searches",
      description: "Topic + destination",
      criteria: { topic: topic.id, destination: destination.id },
    }));
  return [...topicSuggestions, ...destinationSuggestions, ...hotelSuggestions, ...combinations];
}

export function criteriaToParams(criteria: SearchCriteria): string {
  const params = new URLSearchParams();
  if (criteria.topic) params.set("topic", criteria.topic);
  if (criteria.destination) params.set("destination", criteria.destination);
  if (criteria.hotelId) params.set("hotel", criteria.hotelId);
  if (criteria.query?.trim()) params.set("q", criteria.query.trim());
  return params.toString();
}

export function criteriaFromParams(params: URLSearchParams): SearchCriteria {
  const criteria: SearchCriteria = {};
  for (const [key, param] of [["topic", "topic"], ["destination", "destination"], ["hotelId", "hotel"], ["query", "q"]] as const) {
    const value = params.get(param)?.trim();
    if (value) criteria[key] = value;
  }
  return criteria;
}
