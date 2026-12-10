export type SearchCriteria = { topic?: string; destination?: string };
export type Topic = { id: string; name: string; description: string; image: string };
const photography = {
  hero: new URL("./assets/hero.jpg", import.meta.url).href,
  dining: new URL("./assets/dining.jpg", import.meta.url).href,
  wellness: new URL("./assets/wellness-pool.jpg", import.meta.url).href,
  architecture: new URL("./assets/architecture.jpg", import.meta.url).href,
  adventure: new URL("./assets/adventure.jpg", import.meta.url).href,
  culture: new URL("./assets/culture.jpg", import.meta.url).href,
  sustainability: new URL("./assets/sustainability.jpg", import.meta.url).href,
};

export const heroImage = photography.hero;
export const illustrativeNotice = "Demo collection: all hotel identities and distinguishing facts are fictional. Photography is illustrative, not a depiction of these properties.";

export const topics: Topic[] = [
  { id: "fine-dining", name: "Fine Dining", description: "Exceptional kitchens, local ingredients, and meals worth remembering.", image: photography.dining },
  { id: "wellness", name: "Wellness & Spa", description: "Restorative spaces and thoughtful rituals for slowing down.", image: photography.wellness },
  { id: "architecture", name: "Architecture & Design", description: "Remarkable buildings with a distinct sense of place.", image: photography.architecture },
  { id: "adventure", name: "Adventure", description: "Discover the outdoors from a different perspective.", image: photography.adventure },
  { id: "arts-culture", name: "Arts & Culture", description: "Connect with the artists, traditions, and stories of a place.", image: photography.culture },
  { id: "sustainability", name: "Sustainability", description: "Considered approaches to landscapes, materials, and resources.", image: photography.sustainability },
];

export const destinations: Topic[] = [];
