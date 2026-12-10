import type { Project } from "./contentModel";

/**
 * Provenance: project and publisher state are local visual fixtures, not account data.
 * Catalog hotel names and all hotel details are fictional; accompanying photography is
 * illustrative stock imagery and does not depict these invented properties.
 */
export const contentLayoutProvenance =
  "Local preview fixture; publisher data is illustrative and hotel names and property facts are fictional.";

export const napaDestinationGuide: Project = {
  id: "fixture-napa-destination-guide",
  publisherId: "cnt",
  title: "",
  purpose: { type: "destination", other: "" },
  hotelIds: ["vale-estate", "juniper-farm"],
  expectedDate: "2026-10-30",
  claimedPurpose: { type: "destination", other: "" },
  claimedHotelIds: ["vale-estate", "juniper-farm"],
  status: "in-progress",
  history: [
    { status: "claimed", at: "2026-06-15T09:00:00.000Z" },
    { status: "in-progress", at: "2026-06-15T09:15:00.000Z" },
  ],
};
