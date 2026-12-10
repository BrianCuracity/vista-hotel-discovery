import { Hotel, TopicImage } from "./data";

export type Pairing = {
  id: string;
  hotel: Hotel;
  topic: { name: string };
  image: TopicImage | null;
  explanation: string;
};

export function buildDeck(hotels: Hotel[]): Pairing[] {
  const orderedHotels = [...hotels].sort((a, b) => a.name.localeCompare(b.name));
  const mostTopics = Math.max(0, ...orderedHotels.map((hotel) => hotel.topics.length));

  // Rotate through hotels before returning to another topic from the same one.
  return Array.from({ length: mostTopics }, (_, topicIndex) =>
    orderedHotels.flatMap((hotel) => {
      const name = hotel.topics[topicIndex];
      return name ? [{
        id: `${hotel.id}-${name}`,
        hotel,
        topic: { name },
        image: hotel.topicImages[name],
        explanation: `Explore a possible ${name} story at ${hotel.name}. This is a starting point for research, not a verified property claim.`,
      }] : [];
    }),
  ).flat();
}