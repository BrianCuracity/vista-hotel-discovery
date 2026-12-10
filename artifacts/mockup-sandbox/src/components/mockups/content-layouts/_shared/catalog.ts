import { prototypeHotelFacts, type HotelFacts } from "./hotelFacts.ts";

export type SearchCriteria = {
  topic?: string;
  destination?: string;
  hotelId?: string;
  query?: string;
};
export type Topic = { id: string; name: string; description: string; image: string };
export type Destination = Topic;
export type Hotel = {
  id: string;
  name: string;
  city: string;
  region: string;
  country: string;
  primaryImage: string;
  overview: string;
  destinationIds: string[];
  facts: HotelFacts;
};
export type HotelTopic = {
  hotelId: string;
  topicId: string;
  relevanceScore: number;
  distinctivenessScore: number;
  evidenceQuality: number;
  imageQuality: number;
  featuredImage: string;
  differentiatingFact: string;
  source: { label: string; verificationStatus: "illustrative"; note: string };
};

const photography = {
  hero: "/__mockup/images/content-layouts/hero.jpg",
  dining: "/__mockup/images/content-layouts/dining.jpg",
  diningGarden: "/__mockup/images/content-layouts/dining-garden.jpg",
  diningTable: "/__mockup/images/content-layouts/dining-table.jpg",
  wellness: "/__mockup/images/content-layouts/wellness-pool.jpg",
  wellnessRitual: "/__mockup/images/content-layouts/wellness.jpg",
  wellnessTreatment: "/__mockup/images/content-layouts/wellness-treatment.jpg",
  architecture: "/__mockup/images/content-layouts/architecture.jpg",
  architectureExterior: "/__mockup/images/content-layouts/architecture-exterior.jpg",
  adventure: "/__mockup/images/content-layouts/adventure.jpg",
  adventureForest: "/__mockup/images/content-layouts/adventure-forest.jpg",
  culture: "/__mockup/images/content-layouts/culture.jpg",
  cultureArt: "/__mockup/images/content-layouts/culture-gallery.jpg",
  sustainability: "/__mockup/images/content-layouts/sustainability.jpg",
  sustainabilityLandscape: "/__mockup/images/content-layouts/sustainability-landscape.jpg",
  newYork: "/__mockup/images/content-layouts/new-york.jpg",
  miami: "/__mockup/images/content-layouts/miami.jpg",
  napa: "/__mockup/images/content-layouts/napa.jpg",
  california: "/__mockup/images/content-layouts/california.jpg",
  caribbean: "/__mockup/images/content-layouts/caribbean.jpg",
  europe: "/__mockup/images/content-layouts/europe.jpg",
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

export const destinations: Destination[] = [
  { id: "new-york-city", name: "New York City", description: "A city of bold architecture and unexpected quiet corners.", image: photography.newYork },
  { id: "miami", name: "Miami", description: "Coastal light, expressive design, and a vibrant dining scene.", image: photography.miami },
  { id: "napa-valley", name: "Napa Valley", description: "Discover slower days among vineyards and working farms.", image: photography.napa },
  { id: "california", name: "California", description: "From Pacific coastlines to sunlit valleys.", image: photography.california },
  { id: "caribbean", name: "Caribbean", description: "Island landscapes, warm waters, and a gentler pace.", image: photography.caribbean },
  { id: "europe", name: "Europe", description: "Historic places and a new generation of distinctive stays.", image: photography.europe },
];

type HotelSeed = [id: string, name: string, city: string, region: string, country: string, destinationIds: string[], overview: string];
const hotelSeeds: HotelSeed[] = [
  ["mercer-house", "The Mercer House", "New York City", "New York", "United States", ["new-york-city"], "A fictional townhouse retreat where an intimate kitchen and restored craft details shape the stay."],
  ["atelier-no-8", "Atelier No. 8", "New York City", "New York", "United States", ["new-york-city"], "A fictional design-led hotel built around studios, a courtyard, and the work of local makers."],
  ["hudson-sanctuary", "Hudson Sanctuary", "New York City", "New York", "United States", ["new-york-city"], "A fictional riverside hideaway with restorative bathing spaces and a plant-forward kitchen."],
  ["bowery-archive", "The Bowery Archive", "New York City", "New York", "United States", ["new-york-city"], "A fictional former printworks that brings neighborhood arts and adaptive reuse together."],
  ["paloma-miami", "Paloma House", "Miami", "Florida", "United States", ["miami"], "A fictional coastal hotel centered on a produce-led restaurant and a shaded garden courtyard."],
  ["tideglass", "Tideglass Miami", "Miami", "Florida", "United States", ["miami"], "A fictional oceanfront retreat where bathing rituals meet a distinctive coastal design."],
  ["coral-atelier", "Coral Atelier", "Miami", "Florida", "United States", ["miami"], "A fictional artist-run stay that connects guests with the city's studios and waterways."],
  ["vale-estate", "The Vale Estate", "Napa", "California", "United States", ["napa-valley", "california"], "A fictional estate where a working farm supplies an intimate seasonal restaurant."],
  ["juniper-farm", "Juniper Farm Lodge", "St. Helena", "California", "United States", ["napa-valley", "california"], "A fictional small farm lodge with orchard dining and a considered approach to growing."],
  ["oak-rill", "Oak & Rill", "Calistoga", "California", "United States", ["napa-valley", "california"], "A fictional valley retreat built around mineral bathing and quiet trails through oak woodland."],
  ["pacific-form", "Pacific Form", "San Francisco", "California", "United States", ["california"], "A fictional urban stay that pairs a light-filled adaptive-reuse building with local art."],
  ["cypress-overlook", "Cypress Overlook", "Big Sur", "California", "United States", ["california"], "A fictional coastal lodge with cliffside trails and buildings designed around existing trees."],
  ["seafern-house", "Seafern House", "Soufrière", "Saint Lucia", "Saint Lucia", ["caribbean"], "A fictional island retreat with a botanical kitchen and open-air wellness spaces."],
  ["salt-cove", "Salt Cove Lodge", "Bridgetown", "Barbados", "Barbados", ["caribbean"], "A fictional island lodge shaped by local fishing traditions and reef-conscious exploration."],
  ["mangrove-rooms", "Mangrove Rooms", "Port Antonio", "Portland", "Jamaica", ["caribbean"], "A fictional waterside retreat that combines habitat restoration with guided outdoor discovery."],
  ["isla-linen", "Isla Linen", "San Juan", "Puerto Rico", "United States", ["caribbean"], "A fictional courtyard hotel celebrating island makers and restored architectural details."],
  ["casa-lume", "Casa Lume", "Florence", "Tuscany", "Italy", ["europe"], "A fictional restored palazzo with a maker-led art collection and a regional kitchen."],
  ["maison-argile", "Maison Argile", "Lyon", "Auvergne-Rhône-Alpes", "France", ["europe"], "A fictional riverside house where a small restaurant and ceramic studios share a courtyard."],
  ["alpine-still", "Alpine Still", "Innsbruck", "Tyrol", "Austria", ["europe"], "A fictional mountain retreat pairing a restorative bathhouse with guided alpine walks."],
  ["quinta-sol", "Quinta Sol", "Évora", "Alentejo", "Portugal", ["europe"], "A fictional rural estate built around orchard dining and a water-conscious landscape."],
];

// Explicit synthetic fixtures, never claims about real properties or organizations.
type AssociationSeed = [hotelId: string, topicId: string, relevance: number, distinctiveness: number, fact: string];
const associationSeeds: AssociationSeed[] = [
  ["mercer-house", "fine-dining", 98, 96, "An eight-seat chef's counter develops its tasting menu around a different Hudson Valley grower each week."],
  ["mercer-house", "architecture", 89, 88, "A restored townhouse retains its original staircases alongside a contemporary glass courtyard."],
  ["mercer-house", "wellness", 85, 86, "A private bathing suite combines a cedar sauna, a cool plunge, and a quiet recovery room."],
  ["atelier-no-8", "architecture", 97, 96, "Guest rooms are arranged around a skylit courtyard inside a converted furniture workshop."],
  ["atelier-no-8", "arts-culture", 96, 94, "A rotating residency gives local ceramicists a working studio and space to exhibit new pieces."],
  ["hudson-sanctuary", "wellness", 98, 97, "A hydrotherapy circuit moves through warm soaking pools, steam rooms, and a river-facing relaxation space."],
  ["hudson-sanctuary", "fine-dining", 91, 89, "The kitchen serves a plant-forward tasting menu with a dedicated fermentation course."],
  ["bowery-archive", "arts-culture", 97, 95, "Its former print room hosts a permanent collection of neighborhood artists' original works."],
  ["bowery-archive", "sustainability", 90, 93, "The conversion preserves the building's structural timber and uses reclaimed fixtures throughout."],
  ["bowery-archive", "architecture", 94, 92, "A former printworks is organized around restored brick vaults and an open central staircase."],
  ["paloma-miami", "fine-dining", 97, 98, "The restaurant's seasonal menu is built around a rooftop growing garden and nearby citrus farms."],
  ["paloma-miami", "sustainability", 91, 90, "Kitchen scraps are composted for the growing garden, which uses captured rainwater for irrigation."],
  ["paloma-miami", "architecture", 89, 88, "A shaded courtyard links low-rise pavilions through a sequence of open-air passages."],
  ["tideglass", "wellness", 97, 94, "An ocean-facing bathhouse pairs saltwater soaking with guided breathwork at sunrise."],
  ["tideglass", "architecture", 96, 93, "Curved terraces and adjustable screens bring coastal light into every shared space."],
  ["tideglass", "fine-dining", 91, 92, "A twelve-seat dining room pairs a seafood tasting menu with house-made botanical infusions."],
  ["coral-atelier", "arts-culture", 98, 96, "Each room features a commissioned work by a Miami artist, with studio visits arranged by the resident curator."],
  ["coral-atelier", "adventure", 90, 88, "Small-group paddling routes explore the bay's quieter mangrove channels."],
  ["vale-estate", "fine-dining", 99, 98, "The restaurant's seasonal tasting menu features ingredients grown on the estate's working farm."],
  ["vale-estate", "sustainability", 95, 95, "The estate's demonstration orchard uses cover crops and a closed-loop irrigation system."],
  ["vale-estate", "wellness", 87, 88, "Garden treatment rooms offer botanical bathing rituals using herbs from the estate."],
  ["juniper-farm", "fine-dining", 95, 94, "Dinner is served at one communal orchard table, with a menu that changes with the morning harvest."],
  ["juniper-farm", "sustainability", 98, 96, "A regenerative demonstration farm supplies the lodge kitchen and teaches guests about soil health."],
  ["oak-rill", "wellness", 98, 96, "A sequence of mineral soaking pools is set within a sheltered garden of native planting."],
  ["oak-rill", "adventure", 92, 91, "Guided walks follow private woodland trails, with dusk outings focused on local wildlife."],
  ["pacific-form", "architecture", 98, 95, "A converted industrial building features a suspended timber staircase and a daylight-filled atrium."],
  ["pacific-form", "arts-culture", 94, 95, "The lobby gallery commissions a new installation from a Bay Area artist every season."],
  ["cypress-overlook", "adventure", 99, 97, "A resident naturalist leads small-group walks along coastal trails and through redwood groves."],
  ["cypress-overlook", "sustainability", 97, 95, "Elevated cabins preserve existing root systems and are built with reclaimed local timber."],
  ["cypress-overlook", "architecture", 95, 94, "Low-profile cabins are positioned around mature cypress trees instead of clearing the site."],
  ["seafern-house", "wellness", 97, 96, "Open-air treatment pavilions sit in a botanical garden, with rituals centered on rest and gentle movement."],
  ["seafern-house", "fine-dining", 95, 94, "A botanical tasting menu uses estate-grown herbs, island produce, and house-fermented condiments."],
  ["salt-cove", "fine-dining", 96, 95, "The daily menu is developed with a local fishing cooperative and changes with the morning catch."],
  ["salt-cove", "adventure", 96, 93, "Guided snorkeling outings introduce reef habitats in small groups without feeding marine wildlife."],
  ["mangrove-rooms", "sustainability", 98, 98, "A guest-supported restoration nursery grows native mangroves for the adjacent lagoon."],
  ["mangrove-rooms", "adventure", 97, 94, "Guided kayaking routes explore a lagoon and coastal forest with a resident nature guide."],
  ["isla-linen", "arts-culture", 97, 96, "Guest rooms showcase commissioned textiles and ceramics made by island artisans."],
  ["isla-linen", "architecture", 96, 95, "Restored stone arches and a rain-catching courtyard define a former merchant's house."],
  ["casa-lume", "architecture", 98, 97, "A restored palazzo preserves frescoed ceilings while introducing freestanding contemporary room partitions."],
  ["casa-lume", "arts-culture", 97, 95, "A resident conservator leads visits through a collection of works by local contemporary makers."],
  ["casa-lume", "fine-dining", 94, 93, "The kitchen's small tasting menu follows the produce calendar of three nearby Tuscan farms."],
  ["maison-argile", "fine-dining", 98, 97, "A six-table restaurant serves one seasonal menu on ceramics made in the hotel's own studio."],
  ["maison-argile", "arts-culture", 95, 96, "The working ceramic studio offers small-group sessions led by its resident makers."],
  ["alpine-still", "wellness", 98, 97, "A timber bathhouse combines outdoor warm-water soaking with a glacier-water cold plunge."],
  ["alpine-still", "adventure", 98, 96, "A resident mountain guide plans small-group alpine routes according to conditions and walking ability."],
  ["quinta-sol", "sustainability", 98, 97, "A restored orchard uses rainwater capture and drought-tolerant planting across its guest landscape."],
  ["quinta-sol", "fine-dining", 96, 95, "A wood-fired orchard kitchen builds its menu around the estate's vegetables and regional grains."],
];

export const hotels: Hotel[] = hotelSeeds.map(([id, name, city, region, country, destinationIds, overview]) => ({
  id, name, city, region, country, destinationIds, overview,
  primaryImage: photography.hero,
  facts: prototypeHotelFacts(id),
}));

// Deliberate, stable topic illustrations, not random choices or property photos.
const associationImages: Record<string, Record<string, string>> = {
  "mercer-house": { wellness: photography.wellnessTreatment },
  "atelier-no-8": { architecture: photography.architectureExterior, "arts-culture": photography.cultureArt },
  "hudson-sanctuary": { "fine-dining": photography.diningTable },
  "bowery-archive": { architecture: photography.architectureExterior, "arts-culture": photography.cultureArt },
  "tideglass": { "fine-dining": photography.diningGarden },
  "coral-atelier": { "arts-culture": photography.cultureArt },
  "vale-estate": { "fine-dining": photography.diningTable, wellness: photography.wellnessRitual, sustainability: photography.sustainabilityLandscape },
  "juniper-farm": { "fine-dining": photography.diningGarden, sustainability: photography.sustainabilityLandscape },
  "cypress-overlook": { adventure: photography.adventureForest, architecture: photography.architectureExterior },
  "seafern-house": { "fine-dining": photography.diningGarden, wellness: photography.wellnessTreatment },
  "salt-cove": { "fine-dining": photography.diningTable },
  "mangrove-rooms": { adventure: photography.adventureForest },
  "isla-linen": { "arts-culture": photography.cultureArt },
  "casa-lume": { "fine-dining": photography.diningTable, architecture: photography.architectureExterior },
  "maison-argile": { "arts-culture": photography.cultureArt },
  "quinta-sol": { "fine-dining": photography.diningGarden, sustainability: photography.sustainabilityLandscape },
};

export const hotelTopics: HotelTopic[] = associationSeeds.map(([hotelId, topicId, relevanceScore, distinctivenessScore, differentiatingFact]) => {
  const topic = topics.find((item) => item.id === topicId);
  if (!topic) throw new Error(`Unknown fixture topic: ${topicId}`);
  return {
    hotelId, topicId, relevanceScore, distinctivenessScore, differentiatingFact,
    // No fabricated verification: synthetic claims have no verified evidence.
    evidenceQuality: 0,
    imageQuality: 90,
    featuredImage: associationImages[hotelId]?.[topicId] ?? topic.image,
    source: {
      label: "Curacity fictional demo fixture",
      verificationStatus: "illustrative",
      note: "Invented to demonstrate topic-aware discovery. Not a verified property claim. Stock photography is illustrative.",
    },
  };
});
