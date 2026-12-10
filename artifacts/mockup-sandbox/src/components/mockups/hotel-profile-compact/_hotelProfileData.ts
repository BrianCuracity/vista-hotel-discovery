import type { ReferenceOpportunity } from "./_propertyReference";

/**
 * A single fixture copied from curatedOpportunities for the Aman New York
 * detail branch. The local image URL points to its existing sandbox copy.
 */
export const hotelProfileOpportunity: ReferenceOpportunity & {
  type: string;
  image: string;
  standout: string;
  claimBy: string;
  publication: string;
  publicationStart: string;
  publicationEnd: string;
} = {
  id: "aman-new-york:architecture",
  hotel: "Aman New York",
  city: "New York City",
  region: "New York",
  type: "Luxury hotel",
  topicId: "architecture",
  topic: "Architecture & Design",
  image: "/__mockup/images/curated-results/architecture.jpg",
  standout: "Aman New York occupies the Crown Building from the seventh floor up, behind a Neo-Classical façade with French Renaissance detailing.",
  source: {
    title: "Aman New York · The Story",
    url: "https://www.aman.com/hotels/aman-new-york/story",
    checkedOn: "2026-10-30",
    evidence: "The Crown Building has a Neo-Classical façade and French Renaissance detailing; from the seventh floor up it houses the 83-suite Aman New York hotel, with Aman Residences at the pinnacle.",
  },
  claimBy: "Nov 3, 2026",
  publication: "Nov 7–13, 2026",
  publicationStart: "2026-11-07",
  publicationEnd: "2026-11-13",
};

export const hotelProfileBrand = {
  id: "luxury-columnist",
  name: "Luxury Columnist",
  focus: "City stays, thoughtful design, and memorable dining.",
  topics: ["fine-dining", "architecture", "wellness"],
};

export const hotelProfileTopicData = {
  topicId: hotelProfileOpportunity.topicId,
  topic: hotelProfileOpportunity.topic,
  type: hotelProfileOpportunity.type,
  source: hotelProfileOpportunity.source,
  standout: hotelProfileOpportunity.standout,
  claimBy: hotelProfileOpportunity.claimBy,
  publication: hotelProfileOpportunity.publication,
};
