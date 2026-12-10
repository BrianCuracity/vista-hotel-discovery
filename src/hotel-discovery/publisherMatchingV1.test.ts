import assert from "node:assert/strict";
import test from "node:test";
import {
  evaluatePublisherMatchV1,
  fictionalPublisherProfiles,
  subtractCalendarMonths,
  type CoverageHistoryRecord,
  type ActiveCommitmentRecord,
} from "./publisherMatchingV1.ts";

const evalDate = "2026-12-07";

function byBrand(
  results: ReturnType<typeof evaluatePublisherMatchV1>,
  brandId: string,
) {
  const match = results.find(r => r.publisherBrandId === brandId);
  assert.ok(match, `Missing evaluation for ${brandId}`);
  return match;
}

test("subtractCalendarMonths clamps month-end dates once without drift", () => {
  assert.equal(subtractCalendarMonths("2026-12-07", 6), "2026-06-07");
  assert.equal(subtractCalendarMonths("2026-08-31", 6), "2026-02-28");
  assert.equal(subtractCalendarMonths("2028-08-31", 6), "2028-02-29");
  assert.equal(subtractCalendarMonths("2026-03-31", 1), "2026-02-28");
  assert.equal(subtractCalendarMonths("2026-12-07", 12), "2025-12-07");
  assert.equal(subtractCalendarMonths("2026-12-07", 3), "2026-09-07");
});

test("worked examples: geography, category, focus, and tone context", () => {
  const results = evaluatePublisherMatchV1({
    hotelId: "mercer-house",
    topicId: "architecture",
    topicName: "Architecture & Design",
    isPlannedActiveTopic: true,
    hotelCategoryId: "upscale",
    evaluationDate: evalDate,
    publishedCoverage: [],
    activeCommitments: [],
  });

  // Design Dispatch: worldwide, Upscale selected, Design focus -> Recommend
  assert.equal(byBrand(results, "design-dispatch").decision, "recommend");
  // City Weekender: NYC, Upscale, Design focus, tones are contextual only -> Recommend
  assert.equal(byBrand(results, "city-weekender").decision, "recommend");
  // Luxury Columnist: Upscale outside its 3 selected categories -> Not eligible
  assert.equal(byBrand(results, "luxury-columnist").decision, "not-eligible");
  // Slow Stays: NYC outside Europe/Caribbean and wrong focus -> Not eligible
  assert.equal(byBrand(results, "slow-stays").decision, "not-eligible");
  // Wellness Notes: architecture does not map to Wellness & Retreats -> Not eligible
  assert.equal(byBrand(results, "wellness-notes").decision, "not-eligible");

  // Alphabetical ordering within Recommend group
  const recommendedNames = results
    .filter(r => r.decision === "recommend")
    .map(r => r.publisherName);
  assert.deepEqual(recommendedNames, ["City Weekender", "Design Dispatch"]);
});

test("cross-topic 6-month repeat coverage blocks same brand only, with open-left cutoff", () => {
  const makeCoverage = (date: string): CoverageHistoryRecord[] => [
    {
      id: "cov-1",
      publisherBrandId: "design-dispatch",
      hotelId: "mercer-house",
      topicName: "Boutique Hotels",
      originalPublishedDate: date,
    },
  ];

  // Published on 2026-06-07 (exact cutoff) -> passes
  const atCutoff = evaluatePublisherMatchV1({
    hotelId: "mercer-house",
    topicId: "architecture",
    isPlannedActiveTopic: true,
    hotelCategoryId: "upscale",
    evaluationDate: evalDate,
    publishedCoverage: makeCoverage("2026-06-07"),
    activeCommitments: [],
  });
  assert.equal(byBrand(atCutoff, "design-dispatch").decision, "recommend");

  // Published on 2026-06-08 (inside open-left window) -> Not eligible
  const insideWindow = evaluatePublisherMatchV1({
    hotelId: "mercer-house",
    topicId: "architecture",
    isPlannedActiveTopic: true,
    hotelCategoryId: "upscale",
    evaluationDate: evalDate,
    publishedCoverage: makeCoverage("2026-06-08"),
    activeCommitments: [],
  });
  assert.equal(byBrand(insideWindow, "design-dispatch").decision, "not-eligible");
  // Different brand is unaffected
  assert.equal(byBrand(insideWindow, "city-weekender").decision, "recommend");

  // Published on evaluation date (today) -> Not eligible
  const todayCoverage = evaluatePublisherMatchV1({
    hotelId: "mercer-house",
    topicId: "architecture",
    isPlannedActiveTopic: true,
    hotelCategoryId: "upscale",
    evaluationDate: evalDate,
    publishedCoverage: makeCoverage("2026-12-07"),
    activeCommitments: [],
  });
  assert.equal(byBrand(todayCoverage, "design-dispatch").decision, "not-eligible");
});

test("per-brand repeat overrides: 3 months, 12 months, and 0 months", () => {
  // Table Notebook (3-month override): 2026-08-15 is outside C=2026-09-07 -> Recommend
  const tableRes = evaluatePublisherMatchV1({
    hotelId: "mercer-house",
    topicId: "fine-dining",
    isPlannedActiveTopic: true,
    hotelCategoryId: "upscale",
    evaluationDate: evalDate,
    publishedCoverage: [
      {
        id: "cov-tn",
        publisherBrandId: "table-notebook",
        hotelId: "mercer-house",
        topicName: "Fine Dining",
        originalPublishedDate: "2026-08-15",
      },
    ],
    activeCommitments: [],
  });
  assert.equal(byBrand(tableRes, "table-notebook").decision, "recommend");

  // Slow Stays (12-month override): Florence hotel, 2026-02-10 is inside C=2025-12-07 -> Not eligible
  const slowRes = evaluatePublisherMatchV1({
    hotelId: "casa-lume",
    topicId: "wellness",
    isPlannedActiveTopic: true,
    hotelCategoryId: "upscale",
    evaluationDate: evalDate,
    publishedCoverage: [
      {
        id: "cov-ss",
        publisherBrandId: "slow-stays",
        hotelId: "casa-lume",
        topicName: "Wellness & Spa",
        originalPublishedDate: "2026-02-10",
      },
    ],
    activeCommitments: [],
  });
  assert.equal(byBrand(slowRes, "slow-stays").decision, "not-eligible");

  // Wellness Notes (0-month override): 2026-12-06 still passes when history is clean
  const wnRes = evaluatePublisherMatchV1({
    hotelId: "mercer-house",
    topicId: "wellness",
    isPlannedActiveTopic: true,
    hotelCategoryId: "upscale",
    evaluationDate: evalDate,
    publishedCoverage: [
      {
        id: "cov-wn",
        publisherBrandId: "wellness-notes",
        hotelId: "mercer-house",
        topicName: "Wellness & Spa",
        originalPublishedDate: "2026-12-06",
      },
    ],
    activeCommitments: [],
  });
  assert.equal(byBrand(wnRes, "wellness-notes").decision, "recommend");
});

test("unknown category, undated publication, future date, and active commitments yield Needs review", () => {
  // Unknown category on Aman New York: Design Dispatch -> Needs review, Slow Stays -> Not eligible (wrong geo + focus)
  const unknownClass = evaluatePublisherMatchV1({
    hotelId: "aman-new-york",
    topicId: "architecture",
    isPlannedActiveTopic: true,
    hotelCategoryId: null,
    evaluationDate: evalDate,
    publishedCoverage: [],
    activeCommitments: [],
  });
  assert.equal(byBrand(unknownClass, "design-dispatch").decision, "needs-review");
  assert.equal(byBrand(unknownClass, "slow-stays").decision, "not-eligible");

  // Undated publication -> Needs review
  const undated = evaluatePublisherMatchV1({
    hotelId: "mercer-house",
    topicId: "architecture",
    isPlannedActiveTopic: true,
    hotelCategoryId: "upscale",
    evaluationDate: evalDate,
    publishedCoverage: [
      {
        id: "cov-undated",
        publisherBrandId: "design-dispatch",
        hotelId: "mercer-house",
        originalPublishedDate: null,
      },
    ],
    activeCommitments: [],
  });
  assert.equal(byBrand(undated, "design-dispatch").decision, "needs-review");

  // Active commitment on another topic -> Needs review, separately listed
  const commitments: ActiveCommitmentRecord[] = [
    {
      id: "award-1",
      publisherBrandId: "design-dispatch",
      hotelId: "mercer-house",
      topicName: "Boutique Hotels",
      dueDate: "2027-01-15",
    },
  ];
  const withCommitment = evaluatePublisherMatchV1({
    hotelId: "mercer-house",
    topicId: "architecture",
    isPlannedActiveTopic: true,
    hotelCategoryId: "upscale",
    evaluationDate: evalDate,
    publishedCoverage: [],
    activeCommitments: commitments,
  });
  const dd = byBrand(withCommitment, "design-dispatch");
  assert.equal(dd.decision, "needs-review");
  assert.equal(dd.activeCommitments.length, 1);

  // One undated row + one confirmed recent row -> Not eligible AND preserves undated warning
  const bothRows = evaluatePublisherMatchV1({
    hotelId: "mercer-house",
    topicId: "architecture",
    isPlannedActiveTopic: true,
    hotelCategoryId: "upscale",
    evaluationDate: evalDate,
    publishedCoverage: [
      {
        id: "cov-undated",
        publisherBrandId: "design-dispatch",
        hotelId: "mercer-house",
        originalPublishedDate: null,
      },
      {
        id: "cov-recent",
        publisherBrandId: "design-dispatch",
        hotelId: "mercer-house",
        topicName: "Boutique Hotels",
        originalPublishedDate: "2026-10-12",
      },
    ],
    activeCommitments: [],
  });
  const ddBoth = byBrand(bothRows, "design-dispatch");
  assert.equal(ddBoth.decision, "not-eligible");
  assert.ok(ddBoth.reasons.some(r => r.outcome === "exclude" && r.dimension === "repeat-coverage"));
  assert.ok(ddBoth.reasons.some(r => r.outcome === "review" && r.dimension === "repeat-coverage"));

  // Future publication date -> Needs review even with N = 0
  const futureRow = evaluatePublisherMatchV1({
    hotelId: "mercer-house",
    topicId: "wellness",
    isPlannedActiveTopic: true,
    hotelCategoryId: "upscale",
    evaluationDate: evalDate,
    publishedCoverage: [
      {
        id: "cov-future",
        publisherBrandId: "wellness-notes",
        hotelId: "mercer-house",
        originalPublishedDate: "2026-12-08",
      },
    ],
    activeCommitments: [],
    profiles: fictionalPublisherProfiles,
  });
  assert.equal(byBrand(futureRow, "wellness-notes").decision, "needs-review");
});
