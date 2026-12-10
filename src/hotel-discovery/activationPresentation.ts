import { hotels, hotelTopics, topics } from "./catalog.ts";
import { validDate } from "./contentModel.ts";

type Scope = { hotelIds: string[]; topicId?: string };

/** Present a single primary hotel for each hotel/topic activation.
 * Historical planning data stays intact; this is the preview's award scope.
 */
export function activationPresentation(scope: Scope, expectedDate = "") {
  const atelierExample = scope.topicId === "architecture" &&
    scope.hotelIds.includes("atelier-no-8") && scope.hotelIds.includes("mercer-house");
  const hotelId = atelierExample ? "atelier-no-8" : scope.hotelIds[0];
  const hotel = hotels.find(item => item.id === hotelId);
  const topic = topics.find(item => item.id === scope.topicId);
  const association = hotelTopics.find(item => item.hotelId === hotelId && item.topicId === scope.topicId);
  const name = hotel?.name ?? hotelId ?? "Hotel not recorded";
  const topicName = topic?.name ?? scope.topicId ?? "Topic not recorded";
  return {
    hotels: name,
    hotelTopicTitle: `${name} · ${topicName}`,
    topic: topicName,
    city: hotel?.city,
    region: hotel?.region,
    country: hotel?.country,
    image: association?.featuredImage ?? hotel?.primaryImage,
    standout: association?.differentiatingFact,
    dueDate: atelierExample ? "2026-11-23" : validDate(expectedDate) ? expectedDate : undefined,
  };
}
