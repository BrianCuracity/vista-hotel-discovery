// Exact synthetic catalog fixtures, with sandbox-local topic image URLs.
export const fixtures = [
  {
    "hotel": {
      "id": "mercer-house",
      "name": "The Mercer House",
      "city": "New York City",
      "region": "New York",
      "country": "United States",
      "destinationIds": [
        "new-york-city"
      ],
      "overview": "A fictional townhouse retreat where an intimate kitchen and restored craft details shape the stay.",
      "primaryImage": "/__mockup/images/curated-results/dining.jpg",
      "facts": {
        "propertyType": "Townhouse hotel",
        "roomCount": 32,
        "checkIn": "3:00 PM",
        "checkOut": "11:00 AM",
        "amenities": [
          "Chef's counter",
          "Courtyard",
          "Private bathing suite"
        ]
      }
    },
    "topic": {
      "id": "fine-dining",
      "name": "Fine Dining",
      "description": "Exceptional kitchens, local ingredients, and meals worth remembering.",
      "image": "/__mockup/images/curated-results/dining.jpg"
    },
    "association": {
      "hotelId": "mercer-house",
      "topicId": "fine-dining",
      "relevanceScore": 98,
      "distinctivenessScore": 96,
      "differentiatingFact": "An eight-seat chef's counter develops its tasting menu around a different Hudson Valley grower each week.",
      "evidenceQuality": 0,
      "imageQuality": 90,
      "featuredImage": "/__mockup/images/curated-results/dining.jpg",
      "source": {
        "label": "Curacity fictional demo fixture",
        "verificationStatus": "illustrative",
        "note": "Invented to demonstrate topic-aware discovery. Not a verified property claim. Stock photography is illustrative."
      }
    },
    "score": 0
  },
  {
    "hotel": {
      "id": "mercer-house",
      "name": "The Mercer House",
      "city": "New York City",
      "region": "New York",
      "country": "United States",
      "destinationIds": [
        "new-york-city"
      ],
      "overview": "A fictional townhouse retreat where an intimate kitchen and restored craft details shape the stay.",
      "primaryImage": "/__mockup/images/curated-results/architecture.jpg",
      "facts": {
        "propertyType": "Townhouse hotel",
        "roomCount": 32,
        "checkIn": "3:00 PM",
        "checkOut": "11:00 AM",
        "amenities": [
          "Chef's counter",
          "Courtyard",
          "Private bathing suite"
        ]
      }
    },
    "topic": {
      "id": "architecture",
      "name": "Architecture & Design",
      "description": "Remarkable buildings with a distinct sense of place.",
      "image": "/__mockup/images/curated-results/architecture.jpg"
    },
    "association": {
      "hotelId": "mercer-house",
      "topicId": "architecture",
      "relevanceScore": 89,
      "distinctivenessScore": 88,
      "differentiatingFact": "A restored townhouse retains its original staircases alongside a contemporary glass courtyard.",
      "evidenceQuality": 0,
      "imageQuality": 90,
      "featuredImage": "/__mockup/images/curated-results/architecture.jpg",
      "source": {
        "label": "Curacity fictional demo fixture",
        "verificationStatus": "illustrative",
        "note": "Invented to demonstrate topic-aware discovery. Not a verified property claim. Stock photography is illustrative."
      }
    },
    "score": 0
  },
  {
    "hotel": {
      "id": "hudson-sanctuary",
      "name": "Hudson Sanctuary",
      "city": "New York City",
      "region": "New York",
      "country": "United States",
      "destinationIds": [
        "new-york-city"
      ],
      "overview": "A fictional riverside hideaway with restorative bathing spaces and a plant-forward kitchen.",
      "primaryImage": "/__mockup/images/curated-results/wellness-pool.jpg",
      "facts": {
        "propertyType": "Urban wellness retreat",
        "roomCount": 40,
        "checkIn": "3:00 PM",
        "checkOut": "11:00 AM",
        "amenities": [
          "Bathhouse",
          "Treatment rooms",
          "Seasonal restaurant"
        ]
      }
    },
    "topic": {
      "id": "wellness",
      "name": "Wellness & Spa",
      "description": "Restorative spaces and thoughtful rituals for slowing down.",
      "image": "/__mockup/images/curated-results/wellness-pool.jpg"
    },
    "association": {
      "hotelId": "hudson-sanctuary",
      "topicId": "wellness",
      "relevanceScore": 98,
      "distinctivenessScore": 97,
      "differentiatingFact": "A hydrotherapy circuit moves through warm soaking pools, steam rooms, and a river-facing relaxation space.",
      "evidenceQuality": 0,
      "imageQuality": 90,
      "featuredImage": "/__mockup/images/curated-results/wellness-pool.jpg",
      "source": {
        "label": "Curacity fictional demo fixture",
        "verificationStatus": "illustrative",
        "note": "Invented to demonstrate topic-aware discovery. Not a verified property claim. Stock photography is illustrative."
      }
    },
    "score": 0
  },
  {
    "hotel": {
      "id": "cypress-overlook",
      "name": "Cypress Overlook",
      "city": "Big Sur",
      "region": "California",
      "country": "United States",
      "destinationIds": [
        "california",
        "big-sur"
      ],
      "overview": "A fictional coastal lodge with cliffside trails and buildings designed around existing trees.",
      "primaryImage": "/__mockup/images/curated-results/adventure-forest.jpg",
      "facts": {
        "propertyType": "Coastal lodge",
        "roomCount": 22,
        "checkIn": "3:00 PM",
        "checkOut": "11:00 AM",
        "amenities": [
          "Walking trails",
          "Cliffside outlooks",
          "Guest lounge"
        ]
      }
    },
    "topic": {
      "id": "adventure",
      "name": "Adventure",
      "description": "Discover the outdoors from a different perspective.",
      "image": "/__mockup/images/curated-results/adventure-forest.jpg"
    },
    "association": {
      "hotelId": "cypress-overlook",
      "topicId": "adventure",
      "relevanceScore": 99,
      "distinctivenessScore": 97,
      "differentiatingFact": "A resident naturalist leads small-group walks along coastal trails and through redwood groves.",
      "evidenceQuality": 0,
      "imageQuality": 90,
      "featuredImage": "/__mockup/images/curated-results/adventure-forest.jpg",
      "source": {
        "label": "Curacity fictional demo fixture",
        "verificationStatus": "illustrative",
        "note": "Invented to demonstrate topic-aware discovery. Not a verified property claim. Stock photography is illustrative."
      }
    },
    "score": 0
  }
];
export type SearchResult = typeof fixtures[number];
