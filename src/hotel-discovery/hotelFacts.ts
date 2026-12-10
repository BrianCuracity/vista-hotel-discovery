export type HotelFacts = {
  propertyType: string;
  roomCount: number;
  checkIn: string;
  checkOut: string;
  amenities: string[];
};

// Entirely synthetic prototype inventory, not facts about real properties.
// Keep the illustrative label visible wherever these fixtures are displayed.
const inventory: Record<string, [string, number, string[]]> = {
  "mercer-house": ["Townhouse hotel", 32, ["Chef's counter", "Courtyard", "Private bathing suite"]],
  "atelier-no-8": ["Design hotel", 48, ["Art collection", "Makers' studio", "Guest lounge"]],
  "hudson-sanctuary": ["Urban wellness retreat", 40, ["Bathhouse", "Treatment rooms", "Seasonal restaurant"]],
  "bowery-archive": ["Historic city hotel", 58, ["Art collection", "Library", "Courtyard"]],
  "paloma-miami": ["Coastal courtyard hotel", 42, ["Produce-led restaurant", "Garden courtyard", "Guest lounge"]],
  "tideglass": ["Coastal hotel", 36, ["Restaurant", "Wellness spaces", "Ocean-facing terraces"]],
  "coral-atelier": ["Art-led beach hotel", 44, ["Art collection", "Guest studio", "Coastal access"]],
  "vale-estate": ["Country estate", 28, ["Estate kitchen", "Wellness spaces", "Gardens"]],
  "juniper-farm": ["Farm lodge", 18, ["Orchard", "Farm kitchen", "Garden walks"]],
  "oak-rill": ["Valley retreat", 24, ["Mineral bathing", "Walking trails", "Guest lounge"]],
  "pacific-form": ["Urban design hotel", 64, ["Art collection", "Guest lounge", "Courtyard"]],
  "cypress-overlook": ["Coastal lodge", 22, ["Walking trails", "Cliffside outlooks", "Guest lounge"]],
  "seafern-house": ["Island retreat", 26, ["Botanical kitchen", "Open-air wellness spaces", "Gardens"]],
  "salt-cove": ["Coastal lodge", 30, ["Restaurant", "Outdoor excursions", "Guest lounge"]],
  "mangrove-rooms": ["Waterside retreat", 20, ["Guided excursions", "Waterside terraces", "Gardens"]],
  "isla-linen": ["Courtyard hotel", 34, ["Artisan collection", "Courtyard", "Guest lounge"]],
  "casa-lume": ["Restored palazzo", 38, ["Art collection", "Regional kitchen", "Guest lounge"]],
  "maison-argile": ["Riverside house hotel", 16, ["Restaurant", "Ceramic studio", "Courtyard"]],
  "alpine-still": ["Mountain retreat", 30, ["Bathhouse", "Guided walks", "Outdoor soaking"]],
  "quinta-sol": ["Rural estate", 24, ["Orchard kitchen", "Gardens", "Guest lounge"]],
  "rowan-london": ["Restored townhouse", 32, ["Seasonal restaurant", "Garden", "Reading room"]],
  "cour-atelier": ["Courtyard art hotel", 22, ["Printmaking studio", "Seasonal restaurant", "Courtyard"]],
  "tejo-terrace": ["Hillside hotel", 36, ["Rooftop bar", "Art collection", "Private dining"]],
  "patio-forma": ["Urban design hotel", 58, ["Rooftop pool", "Rooftop bar", "Courtyard"]],
  "lake-and-line": ["Lakefront hotel", 72, ["Drinks terrace", "Guest lounge", "Waterfront access"]],
  "copper-courtyard": ["Historic courtyard hotel", 26, ["Music room", "Library", "Garden courtyard"]],
  "marsh-garden": ["Garden hotel", 30, ["Seasonal kitchen", "Private garden dining", "Reading veranda"]],
  "sound-workshop": ["Converted workshop hotel", 48, ["Restaurant", "Art collection", "Waterside terrace"]],
};

export function prototypeHotelFacts(id: string): HotelFacts {
  const seed = inventory[id];
  if (!seed) throw new Error(`Missing illustrative hotel facts for ${id}`);
  return { propertyType: seed[0], roomCount: seed[1], checkIn: "3:00 PM", checkOut: "11:00 AM", amenities: seed[2] };
}
