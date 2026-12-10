import { prototypeHotelFacts, type HotelFacts } from "./hotelFacts.ts";
import { geographyAncestors } from "./geography.ts";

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
  hero: new URL("../../attached_assets/discovery/hero.jpg", import.meta.url).href,
  dining: new URL("../../attached_assets/discovery/dining.jpg", import.meta.url).href,
  diningGarden: new URL("../../attached_assets/discovery/dining-garden.jpg", import.meta.url).href,
  diningTable: new URL("../../attached_assets/discovery/dining-table.jpg", import.meta.url).href,
  wellness: new URL("../../attached_assets/discovery/wellness-pool.jpg", import.meta.url).href,
  wellnessRitual: new URL("../../attached_assets/discovery/wellness.jpg", import.meta.url).href,
  wellnessTreatment: new URL("../../attached_assets/discovery/wellness-treatment.jpg", import.meta.url).href,
  architecture: new URL("../../attached_assets/discovery/architecture.jpg", import.meta.url).href,
  architectureExterior: new URL("../../attached_assets/discovery/architecture-exterior.jpg", import.meta.url).href,
  adventure: new URL("../../attached_assets/discovery/adventure.jpg", import.meta.url).href,
  adventureForest: new URL("../../attached_assets/discovery/adventure-forest.jpg", import.meta.url).href,
  culture: new URL("../../attached_assets/discovery/culture.jpg", import.meta.url).href,
  cultureArt: new URL("../../attached_assets/discovery/culture-gallery.jpg", import.meta.url).href,
  sustainability: new URL("../../attached_assets/discovery/sustainability.jpg", import.meta.url).href,
  sustainabilityLandscape: new URL("../../attached_assets/discovery/sustainability-landscape.jpg", import.meta.url).href,
  newYork: new URL("../../attached_assets/discovery/new-york.jpg", import.meta.url).href,
  miami: new URL("../../attached_assets/discovery/miami.jpg", import.meta.url).href,
  napa: new URL("../../attached_assets/discovery/napa.jpg", import.meta.url).href,
  california: new URL("../../attached_assets/discovery/california.jpg", import.meta.url).href,
  caribbean: new URL("../../attached_assets/discovery/caribbean.jpg", import.meta.url).href,
  europe: new URL("../../attached_assets/discovery/europe.jpg", import.meta.url).href,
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
  { id: "boutique", name: "Boutique Hotels", description: "Small-scale stays with a distinct personality and thoughtful details.", image: photography.architectureExterior },
  { id: "historic", name: "Historic Hotels", description: "Restored buildings that make their past part of the stay.", image: photography.architecture },
  { id: "rooftop-bars", name: "Rooftop Bars", description: "Skyline views, intimate terraces, and drinks with a sense of place.", image: photography.diningTable },
  { id: "beachfront", name: "Beachfront Stays", description: "Hotels where the shoreline is part of everyday life.", image: photography.caribbean },
  { id: "notable-pools", name: "Notable Pools", description: "Swimming spaces shaped by their architecture and surroundings.", image: photography.wellness },
  { id: "farm-to-table", name: "Farm-to-Table Dining", description: "Follow the connection between the garden, the grower, and the plate.", image: photography.diningGarden },
  { id: "wine-country", name: "Wine Country Stays", description: "Vineyard landscapes, regional cellars, and slower days.", image: photography.napa },
  { id: "romantic", name: "Romantic Retreats", description: "Intimate dining, private spaces, and time to spend together.", image: photography.wellnessRitual },
  { id: "art-hotels", name: "Art-Led Hotels", description: "Collections, working studios, and encounters with local makers.", image: photography.cultureArt },
  { id: "urban-retreats", name: "Urban Retreats", description: "Quiet courtyards and restorative spaces within a busy city.", image: photography.architectureExterior },
  { id: "mountain-retreats", name: "Mountain Retreats", description: "Alpine walks, fresh air, and welcoming places to return to.", image: photography.adventure },
  { id: "waterfront", name: "Waterfront Hotels", description: "Riverbanks, lagoons, and coastal stays shaped by the water.", image: photography.miami },
];

export const destinations: Destination[] = [
  { id: "new-york-city", name: "New York City", description: "A city of bold architecture and unexpected quiet corners.", image: photography.newYork },
  { id: "miami", name: "Miami", description: "Coastal light, expressive design, and a vibrant dining scene.", image: photography.miami },
  { id: "napa-valley", name: "Napa Valley", description: "Discover slower days among vineyards and working farms.", image: photography.napa },
  { id: "california", name: "California", description: "From Pacific coastlines to sunlit valleys.", image: photography.california },
  { id: "caribbean", name: "Caribbean", description: "Island landscapes, warm waters, and a gentler pace.", image: photography.caribbean },
  { id: "europe", name: "Europe", description: "Historic places and a new generation of distinctive stays.", image: photography.europe },
  { id: "san-francisco", name: "San Francisco", description: "Adaptive reuse, local art, and independent city stays.", image: photography.architectureExterior },
  { id: "big-sur", name: "Big Sur", description: "Coastal trails and cabins among mature trees.", image: photography.adventureForest },
  { id: "chicago", name: "Chicago", description: "Architectural character and lakefront city life.", image: photography.architecture },
  { id: "new-orleans", name: "New Orleans", description: "Courtyard stays, live music, and neighborhood kitchens.", image: photography.culture },
  { id: "charleston", name: "Charleston", description: "Restored houses, shaded gardens, and coastal cooking.", image: photography.diningGarden },
  { id: "seattle", name: "Seattle", description: "Waterfront outlooks and a creative, produce-led food scene.", image: photography.diningTable },
  { id: "san-juan", name: "San Juan", description: "Restored courtyards and a close connection to island makers.", image: photography.architectureExterior },
  { id: "soufriere", name: "Soufrière", description: "Botanical gardens and open-air island retreats.", image: photography.caribbean },
  { id: "bridgetown", name: "Bridgetown", description: "Island cooking, coastal lodges, and reef exploration.", image: photography.miami },
  { id: "port-antonio", name: "Port Antonio", description: "Lagoons, coastal forests, and nature-led stays.", image: photography.sustainabilityLandscape },
  { id: "florence", name: "Florence", description: "Restored palazzi and a living tradition of art and craft.", image: photography.europe },
  { id: "lyon", name: "Lyon", description: "Intimate restaurants and riverside creative spaces.", image: photography.dining },
  { id: "innsbruck", name: "Innsbruck", description: "Mountain walks and restorative alpine bathing.", image: photography.adventure },
  { id: "evora", name: "Évora", description: "Orchard landscapes and considered rural hospitality.", image: photography.sustainabilityLandscape },
  { id: "london", name: "London", description: "Townhouse hideaways and a new generation of local kitchens.", image: photography.architectureExterior },
  { id: "paris", name: "Paris", description: "Small neighborhood hotels with art and dining at their heart.", image: photography.cultureArt },
  { id: "lisbon", name: "Lisbon", description: "Hillside terraces, local craft, and river-facing stays.", image: photography.europe },
  { id: "barcelona", name: "Barcelona", description: "Expressive design, rooftop spaces, and Mediterranean cooking.", image: photography.diningGarden },
  { id: "italy", name: "Italy", description: "Explore the current fictional collection across Italy.", image: photography.europe },
  { id: "austria", name: "Austria", description: "Explore the current fictional collection across Austria.", image: photography.adventure },
  { id: "saint-lucia", name: "Saint Lucia", description: "Explore the current fictional collection across Saint Lucia.", image: photography.caribbean },
  { id: "barbados", name: "Barbados", description: "Explore the current fictional collection across Barbados.", image: photography.miami },
  { id: "jamaica", name: "Jamaica", description: "Explore the current fictional collection across Jamaica.", image: photography.sustainabilityLandscape },
  { id: "puerto-rico", name: "Puerto Rico", description: "Explore the current fictional collection across Puerto Rico.", image: photography.architectureExterior },
  { id: "france", name: "France", description: "Explore the current fictional collection across France.", image: photography.dining },
  { id: "portugal", name: "Portugal", description: "Explore the current fictional collection across Portugal.", image: photography.europe },
  { id: "united-kingdom", name: "United Kingdom", description: "Explore the current fictional collection across the United Kingdom.", image: photography.architectureExterior },
  { id: "spain", name: "Spain", description: "Explore the current fictional collection across Spain.", image: photography.diningGarden },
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
  ["rowan-london", "Rowan Townhouse", "London", "England", "United Kingdom", ["london", "europe"], "A fictional restored townhouse with a sheltered garden and an intimate neighborhood kitchen."],
  ["cour-atelier", "Cour Atelier", "Paris", "Île-de-France", "France", ["paris", "europe"], "A fictional courtyard hotel with a resident printmaker and a small seasonal dining room."],
  ["tejo-terrace", "Tejo Terrace House", "Lisbon", "Lisbon", "Portugal", ["lisbon", "europe"], "A fictional hillside hotel with a river-facing terrace and a collection of local ceramics."],
  ["patio-forma", "Patio Forma", "Barcelona", "Catalonia", "Spain", ["barcelona", "europe"], "A fictional design hotel centered on a planted courtyard and a rooftop swimming terrace."],
  ["lake-and-line", "Lake & Line", "Chicago", "Illinois", "United States", ["chicago"], "A fictional lakefront hotel pairing contemporary architecture with a skyline-facing drinks terrace."],
  ["copper-courtyard", "Copper Courtyard", "New Orleans", "Louisiana", "United States", ["new-orleans"], "A fictional restored courtyard house where a small music room and a regional kitchen bring guests together."],
  ["marsh-garden", "Marsh Garden House", "Charleston", "South Carolina", "United States", ["charleston"], "A fictional garden hotel with a seasonal kitchen and shaded spaces for quiet afternoons."],
  ["sound-workshop", "Sound Workshop Hotel", "Seattle", "Washington", "United States", ["seattle"], "A fictional waterside workshop conversion with a local art collection and an ingredient-led restaurant."],
];

// Add city-level browsing to existing fixtures without dropping their wider
// destination membership (e.g. Florence remains searchable within Europe).
const existingCityDestinations: Record<string, string> = {
  "pacific-form": "san-francisco", "cypress-overlook": "big-sur",
  "seafern-house": "soufriere", "salt-cove": "bridgetown",
  "mangrove-rooms": "port-antonio", "isla-linen": "san-juan",
  "casa-lume": "florence", "maison-argile": "lyon",
  "alpine-still": "innsbruck", "quinta-sol": "evora",
};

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
  ["rowan-london", "historic", 94, 92, "Restored staircases and original fireplaces anchor a townhouse conversion arranged around a sheltered garden."],
  ["rowan-london", "urban-retreats", 93, 91, "A planted rear garden and a book-lined quiet room provide spaces to pause away from the street."],
  ["rowan-london", "fine-dining", 91, 90, "An eight-table kitchen serves a seasonal menu centered on produce from a small network of growers."],
  ["cour-atelier", "art-hotels", 95, 93, "A resident printmaker works in the courtyard studio and creates a new edition for the hotel each season."],
  ["cour-atelier", "boutique", 92, 91, "Twenty-two individually arranged rooms surround a small courtyard shared with the working print studio."],
  ["cour-atelier", "fine-dining", 90, 89, "The dining room pairs a short seasonal menu with ceramics made by the hotel's visiting artists."],
  ["tejo-terrace", "rooftop-bars", 94, 93, "A hilltop drinks terrace faces the river and serves botanical cocktails alongside small regional plates."],
  ["tejo-terrace", "arts-culture", 93, 91, "Guest spaces feature commissioned ceramics with a maker-led walk through the hotel's collection."],
  ["tejo-terrace", "romantic", 92, 90, "A secluded terrace alcove offers a private two-person supper with a river-facing outlook."],
  ["patio-forma", "architecture", 96, 94, "A shaded central courtyard links rooms through open galleries with adjustable ceramic screens."],
  ["patio-forma", "notable-pools", 95, 93, "A rooftop lap pool is integrated into a planted terrace with shaded resting spaces."],
  ["patio-forma", "rooftop-bars", 92, 90, "The rooftop bar serves a changing menu of citrus-led drinks beside the swimming terrace."],
  ["lake-and-line", "architecture", 95, 94, "A double-height lake-facing lounge frames the waterfront through a sequence of deep-set windows."],
  ["lake-and-line", "rooftop-bars", 94, 92, "An upper-floor open-air terrace pairs skyline views with a small menu of locally distilled spirits."],
  ["lake-and-line", "waterfront", 93, 91, "The guest lounge opens onto a lakeside walking route with a dedicated space for returning walkers."],
  ["copper-courtyard", "historic", 95, 94, "A restored courtyard house retains original shutters, brick passages, and a timber gallery."],
  ["copper-courtyard", "arts-culture", 96, 94, "A small listening room hosts evening performances curated with independent neighborhood musicians."],
  ["copper-courtyard", "boutique", 92, 91, "Twenty-six rooms share a garden courtyard and a guest library dedicated to local music."],
  ["marsh-garden", "farm-to-table", 96, 94, "A seasonal kitchen develops its daily menu around the garden harvest and deliveries from nearby growers."],
  ["marsh-garden", "romantic", 94, 92, "Private garden supper settings are separated by native planting and sheltered from the shared courtyard."],
  ["marsh-garden", "urban-retreats", 91, 90, "A walled garden and shaded reading veranda create a quiet setting within the city."],
  ["sound-workshop", "waterfront", 95, 93, "A waterside guest terrace and covered viewing room overlook the working harbor."],
  ["sound-workshop", "art-hotels", 94, 92, "A rotating collection of local glass and textile works occupies the restored workshop's central hall."],
  ["sound-workshop", "fine-dining", 93, 91, "The restaurant builds its short menu around regional vegetables and the day's available seafood."],
  ["mercer-house", "boutique", 91, 89, "Forty-two rooms share an intimate townhouse layout, a private bathing suite, and a small chef's counter."],
  ["bowery-archive", "historic", 95, 93, "Restored brick vaults and structural timber preserve the character of the former neighborhood printworks."],
  ["tideglass", "beachfront", 96, 94, "An ocean-facing terrace connects the guest spaces to a coastal access path and shoreline resting area."],
  ["seafern-house", "beachfront", 94, 92, "A garden path links the open-air pavilions to a sheltered stretch of shoreline."],
  ["oak-rill", "notable-pools", 95, 93, "A series of mineral soaking pools follows a sheltered garden route through native planting."],
  ["vale-estate", "farm-to-table", 97, 95, "The estate's working farm grows ingredients specifically for the restaurant's changing tasting menu."],
  ["juniper-farm", "farm-to-table", 96, 94, "The morning orchard and garden harvest determines the menu served at a single communal dinner table."],
  ["vale-estate", "wine-country", 94, 92, "Set in Napa Valley, the estate offers regional wine pairings alongside dinners from its working farm."],
  ["juniper-farm", "wine-country", 92, 90, "An orchard table hosts small tastings that introduce the surrounding valley's growers and winemakers."],
  ["seafern-house", "romantic", 93, 91, "A secluded garden pavilion combines a two-person botanical supper with a private open-air bathing ritual."],
  ["atelier-no-8", "art-hotels", 96, 94, "The working ceramic studio and rotating artist residency make contemporary craft part of the guest experience."],
  ["isla-linen", "art-hotels", 95, 93, "Commissioned island textiles and ceramics connect each room with the work of a different artisan."],
  ["hudson-sanctuary", "urban-retreats", 95, 93, "A river-facing relaxation space and a dedicated quiet room sit beyond the city's busy streets."],
  ["alpine-still", "mountain-retreats", 97, 95, "A resident mountain guide pairs condition-led alpine routes with recovery in the timber bathhouse."],
  ["cypress-overlook", "mountain-retreats", 93, 91, "A naturalist leads ridge walks above the coast before guests return to cabins sheltered among mature trees."],
  ["mangrove-rooms", "waterfront", 96, 94, "Waterside terraces overlook a lagoon where guided kayaking connects the hotel to its restoration nursery."],
];

export const hotels: Hotel[] = hotelSeeds.map(([id, name, city, region, country, destinationIds, overview]) => ({
  id, name, city, region, country,
  destinationIds: [...new Set([
    ...[...destinationIds, ...(existingCityDestinations[id] ? [existingCityDestinations[id]] : [])]
      .flatMap((destination) => geographyAncestors(destination).map((place) => place.id))
      .filter((destination) => destinations.some((place) => place.id === destination)),
  ])],
  overview,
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
