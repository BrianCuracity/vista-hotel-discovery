import type { AdminArticle } from "./adminArticleProjection.ts";
import { hotels } from "./catalog.ts";
import { curatedOpportunities } from "./curatedOpportunities.ts";
import { geographies, geographyAncestors } from "./geography.ts";
import { marketplaceToday } from "./marketplaceCalendar.ts";
import { managementHotels } from "./missionControlModel.ts";
import { slotActive, slotMonth, slotOffers, type Fulfillment, type PlanningState } from "./planningModel.ts";

export const DEFAULT_REPEAT_COVERAGE_MONTHS = 6;

export type HotelCategoryId =
  | "ultra-luxury"
  | "luxury"
  | "premium-upper-upscale"
  | "upscale"
  | "select-service-value";

export type FocusAreaId =
  | "food-drink-nightlife"
  | "wellness-retreats"
  | "outdoor-adventure-sports"
  | "design-culture-unique-stays"
  | "luxury-travel"
  | "affordable-travel-value"
  | "family-multigenerational-travel"
  | "romance-celebrations"
  | "beaches-resorts-secluded-escapes"
  | "business-travel-meetings-groups"
  | "cruises-yachting";

export type ToneId =
  | "authoritative"
  | "witty"
  | "aspirational"
  | "practical"
  | "personal"
  | "local-insider";

export const hotelCategoryVocabulary: { id: HotelCategoryId; label: string }[] = [
  { id: "ultra-luxury", label: "Ultra-Luxury" },
  { id: "luxury", label: "Luxury" },
  { id: "premium-upper-upscale", label: "Premium / Upper Upscale" },
  { id: "upscale", label: "Upscale" },
  { id: "select-service-value", label: "Select-Service / Value" },
];

export const focusAreaVocabulary: { id: FocusAreaId; label: string }[] = [
  { id: "food-drink-nightlife", label: "Food, Drink & Nightlife" },
  { id: "wellness-retreats", label: "Wellness & Retreats" },
  { id: "outdoor-adventure-sports", label: "Outdoor Adventure & Sports" },
  { id: "design-culture-unique-stays", label: "Design, Culture & Unique Stays" },
  { id: "luxury-travel", label: "Luxury Travel" },
  { id: "affordable-travel-value", label: "Affordable Travel & Value" },
  { id: "family-multigenerational-travel", label: "Family & Multigenerational Travel" },
  { id: "romance-celebrations", label: "Romance & Celebrations" },
  { id: "beaches-resorts-secluded-escapes", label: "Beaches, Resorts & Secluded Escapes" },
  { id: "business-travel-meetings-groups", label: "Business Travel, Meetings & Groups" },
  { id: "cruises-yachting", label: "Cruises & Yachting" },
];

export const toneVocabulary: { id: ToneId; label: string }[] = [
  { id: "authoritative", label: "Authoritative" },
  { id: "witty", label: "Witty" },
  { id: "aspirational", label: "Aspirational" },
  { id: "practical", label: "Practical" },
  { id: "personal", label: "Personal" },
  { id: "local-insider", label: "Local insider" },
];

export type PublisherEditorialProfile = {
  publisherBrandId: string;
  name: string;
  fictional: boolean;
  preferenceVersion: string;
  geography: { mode: "worldwide" | "selected"; placeIds: string[] };
  hotelCategories: { mode: "all" | "selected"; ids: HotelCategoryId[] };
  focusAreaIds: FocusAreaId[];
  toneIds: ToneId[];
  /** Null inherits the 6-month default; 0 explicitly disables dated repeat exclusion. */
  repeatCoverageMonths: number | null;
  otherCategory?: string | null;
  otherInterests?: string | null;
};

/** Fictional editorial preference profiles from docs/publisher-matching-v1.samples.json. */
export const fictionalPublisherProfiles: PublisherEditorialProfile[] = [
  {
    publisherBrandId: "luxury-columnist",
    name: "Luxury Columnist",
    fictional: true,
    preferenceVersion: "fictional-v1",
    geography: { mode: "worldwide", placeIds: [] },
    hotelCategories: { mode: "selected", ids: ["ultra-luxury", "luxury", "premium-upper-upscale"] },
    focusAreaIds: ["luxury-travel", "food-drink-nightlife", "design-culture-unique-stays", "wellness-retreats"],
    toneIds: ["authoritative", "aspirational"],
    repeatCoverageMonths: null,
  },
  {
    publisherBrandId: "open-air-journal",
    name: "Open Air Journal",
    fictional: true,
    preferenceVersion: "fictional-v1",
    geography: { mode: "selected", placeIds: ["north-america", "europe"] },
    hotelCategories: { mode: "all", ids: [] },
    focusAreaIds: ["outdoor-adventure-sports", "beaches-resorts-secluded-escapes"],
    toneIds: ["practical", "personal"],
    repeatCoverageMonths: null,
  },
  {
    publisherBrandId: "table-notebook",
    name: "Table Notebook",
    fictional: true,
    preferenceVersion: "fictional-v1",
    geography: { mode: "selected", placeIds: ["united-states", "france", "italy", "spain"] },
    hotelCategories: { mode: "all", ids: [] },
    focusAreaIds: ["food-drink-nightlife"],
    toneIds: ["local-insider", "authoritative"],
    repeatCoverageMonths: 3,
  },
  {
    publisherBrandId: "design-dispatch",
    name: "Design Dispatch",
    fictional: true,
    preferenceVersion: "fictional-v1",
    geography: { mode: "worldwide", placeIds: [] },
    hotelCategories: { mode: "selected", ids: ["luxury", "premium-upper-upscale", "upscale"] },
    focusAreaIds: ["design-culture-unique-stays"],
    toneIds: ["authoritative", "personal"],
    repeatCoverageMonths: null,
  },
  {
    publisherBrandId: "city-weekender",
    name: "City Weekender",
    fictional: true,
    preferenceVersion: "fictional-v1",
    geography: { mode: "selected", placeIds: ["new-york-city", "london", "barcelona"] },
    hotelCategories: { mode: "selected", ids: ["premium-upper-upscale", "upscale", "select-service-value"] },
    focusAreaIds: ["design-culture-unique-stays", "food-drink-nightlife", "affordable-travel-value", "business-travel-meetings-groups"],
    toneIds: ["witty", "practical", "local-insider"],
    repeatCoverageMonths: null,
  },
  {
    publisherBrandId: "slow-stays",
    name: "Slow Stays",
    fictional: true,
    preferenceVersion: "fictional-v1",
    geography: { mode: "selected", placeIds: ["europe", "caribbean"] },
    hotelCategories: { mode: "selected", ids: ["luxury", "premium-upper-upscale", "upscale"] },
    focusAreaIds: ["wellness-retreats", "romance-celebrations", "beaches-resorts-secluded-escapes"],
    toneIds: ["personal", "aspirational"],
    repeatCoverageMonths: 12,
  },
  {
    publisherBrandId: "wellness-notes",
    name: "Wellness Notes",
    fictional: true,
    preferenceVersion: "fictional-v1",
    geography: { mode: "worldwide", placeIds: [] },
    hotelCategories: { mode: "selected", ids: ["luxury", "premium-upper-upscale", "upscale"] },
    focusAreaIds: ["wellness-retreats"],
    toneIds: ["practical", "authoritative"],
    repeatCoverageMonths: 0,
  },
];

/** Explicit draft mapping from existing catalog topic IDs to screenshot focus areas. */
export const draftTopicFocusMap: Record<string, FocusAreaId[]> = {
  "fine-dining": ["food-drink-nightlife"],
  "rooftop-bars": ["food-drink-nightlife"],
  "farm-to-table": ["food-drink-nightlife"],
  "wine-country": ["food-drink-nightlife"],
  wellness: ["wellness-retreats"],
  "urban-retreats": ["wellness-retreats"],
  adventure: ["outdoor-adventure-sports"],
  "mountain-retreats": ["outdoor-adventure-sports"],
  sustainability: ["outdoor-adventure-sports"],
  architecture: ["design-culture-unique-stays"],
  "arts-culture": ["design-culture-unique-stays"],
  boutique: ["design-culture-unique-stays"],
  historic: ["design-culture-unique-stays"],
  "art-hotels": ["design-culture-unique-stays"],
  romantic: ["romance-celebrations"],
  beachfront: ["beaches-resorts-secluded-escapes"],
  "notable-pools": ["beaches-resorts-secluded-escapes"],
  waterfront: ["beaches-resorts-secluded-escapes"],
};

/** Real reference properties must keep unknown official class by default in preview. */
export const realReferenceHotelIds = new Set(
  curatedOpportunities.map(o => o.id.split(":")[0]),
);

const referenceHotelDestinationIds: Record<string, string[]> = {
  "walker-hotel-greenwich-village": ["new-york-city"],
  "aman-new-york": ["new-york-city"],
  "lotte-new-york-palace": ["new-york-city"],
  "ventana-big-sur": ["big-sur"],
};

/** Fictional preview-only default category for the worked proposal example hotel. */
export const fictionalPreviewDefaultCategories: Record<string, HotelCategoryId> = {
  "mercer-house": "upscale",
};

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE_RE.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const check = new Date(Date.UTC(year, month - 1, day));
  return (
    check.getUTCFullYear() === year &&
    check.getUTCMonth() === month - 1 &&
    check.getUTCDate() === day
  );
}

/**
 * Subtract whole calendar months directly from a valid YYYY-MM-DD date,
 * clamping once to the last valid day of the target Gregorian month.
 */
export function subtractCalendarMonths(dateStr: string, months: number): string {
  if (!isValidIsoDate(dateStr) || !Number.isSafeInteger(months) || months < 0) {
    throw new Error(`Invalid month subtraction inputs: ${dateStr}, ${months}`);
  }
  const [year, month, day] = dateStr.split("-").map(Number);
  const zeroBasedMonth = year * 12 + (month - 1) - months;
  const targetYear = Math.floor(zeroBasedMonth / 12);
  const targetMonthIndex = ((zeroBasedMonth % 12) + 12) % 12;
  const lastDay = new Date(Date.UTC(targetYear, targetMonthIndex + 1, 0)).getUTCDate();
  const clampedDay = Math.min(day, lastDay);
  const mm = String(targetMonthIndex + 1).padStart(2, "0");
  const dd = String(clampedDay).padStart(2, "0");
  return `${targetYear}-${mm}-${dd}`;
}

export function calendarDateInNewYork(instant: Date | string): string | null {
  const date = typeof instant === "string" ? new Date(instant) : instant;
  if (!Number.isFinite(date.getTime())) return null;
  return marketplaceToday(date);
}

export function placeLabel(placeId: string): string {
  return geographies.find(g => g.id === placeId)?.name ?? placeId;
}

export function categoryLabel(categoryId: HotelCategoryId | null): string {
  if (!categoryId) return "Unknown (unverified)";
  return hotelCategoryVocabulary.find(c => c.id === categoryId)?.label ?? categoryId;
}

export function focusAreaLabel(focusId: FocusAreaId): string {
  return focusAreaVocabulary.find(f => f.id === focusId)?.label ?? focusId;
}

export function toneLabel(toneId: ToneId): string {
  return toneVocabulary.find(t => t.id === toneId)?.label ?? toneId;
}

export function hotelDestinationIds(hotelId: string): string[] {
  const catalogHotel = hotels.find(h => h.id === hotelId);
  if (catalogHotel) return [...catalogHotel.destinationIds];
  return referenceHotelDestinationIds[hotelId] ? [...referenceHotelDestinationIds[hotelId]] : [];
}

export function hotelAncestryIds(hotelId: string): string[] {
  const roots = hotelDestinationIds(hotelId);
  const all = new Set<string>();
  for (const id of roots) {
    for (const ancestor of geographyAncestors(id)) {
      all.add(ancestor.id);
    }
  }
  return [...all];
}

export function hotelAncestrySummary(hotelId: string): string {
  const roots = hotelDestinationIds(hotelId);
  if (!roots.length) return "Location unverified";
  const primary = geographyAncestors(roots[0]);
  if (!primary.length) return "Location unverified";
  return primary.map(g => g.name).join(" · ");
}

export type CoverageHistoryRecord = {
  id: string;
  publisherBrandId: string;
  hotelId: string;
  topicName?: string;
  /** Canonical YYYY-MM-DD original publication date in America/New_York, or null if unknown/undated. */
  originalPublishedDate: string | null;
  url?: string;
};

export type ActiveCommitmentRecord = {
  id: string;
  publisherBrandId: string;
  hotelId: string;
  topicName: string;
  dueDate?: string;
  slotId?: string;
};

export type MatchDecision = "recommend" | "needs-review" | "not-eligible";

export type MatchCheckDimension =
  | "plan"
  | "geography"
  | "category"
  | "focus"
  | "repeat-coverage"
  | "commitments"
  | "tone";

export type MatchCheckOutcome = "pass" | "exclude" | "review" | "context";

export type MatchCheckReason = {
  dimension: MatchCheckDimension;
  label: string;
  outcome: MatchCheckOutcome;
  message: string;
};

export type PublisherMatchEvaluation = {
  publisherBrandId: string;
  publisherName: string;
  decision: MatchDecision;
  effectiveRepeatMonths: number | null;
  repeatMonthsSource: "default" | "override" | "invalid";
  cutoffDate: string | null;
  reasons: MatchCheckReason[];
  recentCoverage: CoverageHistoryRecord[];
  activeCommitments: ActiveCommitmentRecord[];
  profile: PublisherEditorialProfile;
};

export type MatchEvaluationInput = {
  hotelId: string;
  topicId: string;
  topicName?: string;
  /** Whether this topic is confirmed active and already planned for the hotel. */
  isPlannedActiveTopic: boolean;
  /** Normalized hotel category, or null when official classification is unknown. */
  hotelCategoryId: HotelCategoryId | null;
  /** Evaluation calendar date in America/New_York (YYYY-MM-DD). */
  evaluationDate: string;
  /** Published coverage records for the preview ledger. */
  publishedCoverage: CoverageHistoryRecord[];
  /** Active (assigned, unpublished) commitments for the preview ledger. */
  activeCommitments: ActiveCommitmentRecord[];
  /** Whether the supplied history is certified complete for this preview evaluation. */
  historyComplete?: boolean;
  profiles?: PublisherEditorialProfile[];
};

const decisionGroupOrder: Record<MatchDecision, number> = {
  recommend: 0,
  "needs-review": 1,
  "not-eligible": 2,
};

export function evaluatePublisherMatchV1(input: MatchEvaluationInput): PublisherMatchEvaluation[] {
  const profiles = input.profiles ?? fictionalPublisherProfiles;
  const historyComplete = input.historyComplete ?? true;
  const evaluationDateValid = isValidIsoDate(input.evaluationDate);
  const hotelExists = managementHotels.some(h => h.id === input.hotelId);
  const ancestryIds = hotelExists ? hotelAncestryIds(input.hotelId) : [];
  const topicFocusIds = draftTopicFocusMap[input.topicId];

  const results = profiles.map<PublisherMatchEvaluation>(profile => {
    const reasons: MatchCheckReason[] = [];
    let hasExclude = false;
    let hasReview = false;

    const addReason = (reason: MatchCheckReason) => {
      reasons.push(reason);
      if (reason.outcome === "exclude") hasExclude = true;
      if (reason.outcome === "review") hasReview = true;
    };

    // 1. Identity & plan
    if (!hotelExists || !profile.publisherBrandId) {
      addReason({
        dimension: "plan",
        label: "Plan & identity",
        outcome: "review",
        message: "Missing or unresolved hotel or publisher brand identity.",
      });
    } else if (!input.isPlannedActiveTopic) {
      addReason({
        dimension: "plan",
        label: "Plan & identity",
        outcome: "exclude",
        message: "This topic is not an active planned offer for this hotel.",
      });
    } else {
      addReason({
        dimension: "plan",
        label: "Plan & identity",
        outcome: "pass",
        message: `Active planned topic${input.topicName ? ` (${input.topicName})` : ""}.`,
      });
    }

    // 2. Geography
    if (!ancestryIds.length) {
      addReason({
        dimension: "geography",
        label: "Geography",
        outcome: "review",
        message: "Hotel location or geographic ancestry is unresolved.",
      });
    } else if (profile.geography.mode === "worldwide") {
      addReason({
        dimension: "geography",
        label: "Geography",
        outcome: "pass",
        message: "Worldwide coverage includes this hotel's location.",
      });
    } else if (!profile.geography.placeIds.length) {
      addReason({
        dimension: "geography",
        label: "Geography",
        outcome: "review",
        message: "Selected geography mode has no places configured.",
      });
    } else {
      const unknownPlace = profile.geography.placeIds.find(id => !geographies.some(g => g.id === id));
      if (unknownPlace) {
        addReason({
          dimension: "geography",
          label: "Geography",
          outcome: "review",
          message: `Unknown place ID in publisher profile (${unknownPlace}).`,
        });
      } else {
        const matched = profile.geography.placeIds.filter(id => ancestryIds.includes(id));
        if (matched.length) {
          addReason({
            dimension: "geography",
            label: "Geography",
            outcome: "pass",
            message: `Matches selected geography (${matched.map(placeLabel).join(", ")}).`,
          });
        } else {
          addReason({
            dimension: "geography",
            label: "Geography",
            outcome: "exclude",
            message: `Hotel is outside this brand's selected geographies (${profile.geography.placeIds.map(placeLabel).join(", ")}).`,
          });
        }
      }
    }

    // 3. Hotel category / class
    if (profile.otherCategory && profile.otherCategory.trim()) {
      addReason({
        dimension: "category",
        label: "Hotel category",
        outcome: "review",
        message: `Unreviewed "Other category" text in profile (${profile.otherCategory.trim()}).`,
      });
    } else if (!input.hotelCategoryId) {
      addReason({
        dimension: "category",
        label: "Hotel category",
        outcome: "review",
        message: "Official hotel classification is unknown; obtain verified class before recommending.",
      });
    } else if (profile.hotelCategories.mode === "all") {
      addReason({
        dimension: "category",
        label: "Hotel category",
        outcome: "pass",
        message: `All five categories selected (${categoryLabel(input.hotelCategoryId)} passes).`,
      });
    } else if (!profile.hotelCategories.ids.length) {
      addReason({
        dimension: "category",
        label: "Hotel category",
        outcome: "review",
        message: "Selected category mode has no categories configured.",
      });
    } else if (profile.hotelCategories.ids.includes(input.hotelCategoryId)) {
      addReason({
        dimension: "category",
        label: "Hotel category",
        outcome: "pass",
        message: `${categoryLabel(input.hotelCategoryId)} is within this brand's selected categories.`,
      });
    } else {
      addReason({
        dimension: "category",
        label: "Hotel category",
        outcome: "exclude",
        message: `Hotel category (${categoryLabel(input.hotelCategoryId)}) is not selected by this brand.`,
      });
    }

    // 4. Focus area for planned topic
    if (profile.otherInterests && profile.otherInterests.trim()) {
      addReason({
        dimension: "focus",
        label: "Focus area",
        outcome: "review",
        message: `Unreviewed "Other interests" text in profile (${profile.otherInterests.trim()}).`,
      });
    } else if (!profile.focusAreaIds.length) {
      addReason({
        dimension: "focus",
        label: "Focus area",
        outcome: "review",
        message: "No focus areas configured on this publisher profile.",
      });
    } else if (!topicFocusIds || !topicFocusIds.length) {
      addReason({
        dimension: "focus",
        label: "Focus area",
        outcome: "review",
        message: "This planned topic does not yet have a reviewed focus-area mapping.",
      });
    } else {
      const overlap = topicFocusIds.filter(f => profile.focusAreaIds.includes(f));
      if (overlap.length) {
        addReason({
          dimension: "focus",
          label: "Focus area",
          outcome: "pass",
          message: `Planned topic maps to ${overlap.map(focusAreaLabel).join(", ")}.`,
        });
      } else {
        addReason({
          dimension: "focus",
          label: "Focus area",
          outcome: "exclude",
          message: `This planned topic maps to ${topicFocusIds.map(focusAreaLabel).join(", ")}, which is not in this brand's focus areas.`,
        });
      }
    }

    // 5. Published repeat coverage (cross-topic, brand + hotel key)
    const rawN = profile.repeatCoverageMonths;
    const isDefaultN = rawN === null || rawN === undefined;
    const effectiveN = isDefaultN ? DEFAULT_REPEAT_COVERAGE_MONTHS : rawN;
    const validN = Number.isSafeInteger(effectiveN) && effectiveN >= 0;
    const repeatMonthsSource: PublisherMatchEvaluation["repeatMonthsSource"] = !validN
      ? "invalid"
      : isDefaultN
        ? "default"
        : "override";

    const brandHotelCoverage = input.publishedCoverage.filter(
      c => c.publisherBrandId === profile.publisherBrandId && c.hotelId === input.hotelId,
    );
    const cutoffDate = validN && evaluationDateValid && effectiveN > 0
      ? subtractCalendarMonths(input.evaluationDate, effectiveN)
      : null;

    const blockingCoverage: CoverageHistoryRecord[] = [];
    const undatedCoverage: CoverageHistoryRecord[] = [];
    const futureCoverage: CoverageHistoryRecord[] = [];

    for (const record of brandHotelCoverage) {
      if (!record.originalPublishedDate) {
        undatedCoverage.push(record);
      } else if (!isValidIsoDate(record.originalPublishedDate)) {
        undatedCoverage.push(record);
      } else if (evaluationDateValid && record.originalPublishedDate > input.evaluationDate) {
        futureCoverage.push(record);
      } else if (
        validN &&
        effectiveN > 0 &&
        cutoffDate &&
        evaluationDateValid &&
        record.originalPublishedDate > cutoffDate &&
        record.originalPublishedDate <= input.evaluationDate
      ) {
        blockingCoverage.push(record);
      }
    }

    if (!validN || !evaluationDateValid) {
      addReason({
        dimension: "repeat-coverage",
        label: "Repeat coverage",
        outcome: "review",
        message: !evaluationDateValid
          ? "Evaluation date is invalid."
          : "Repeat-coverage window must be a non-negative whole number of months.",
      });
    } else {
      if (blockingCoverage.length) {
        const latest = [...blockingCoverage].sort((a, b) =>
          (b.originalPublishedDate ?? "").localeCompare(a.originalPublishedDate ?? ""),
        )[0];
        addReason({
          dimension: "repeat-coverage",
          label: "Repeat coverage",
          outcome: "exclude",
          message: `This brand published this hotel on ${latest.originalPublishedDate} within its ${effectiveN}-month ${repeatMonthsSource} window (cutoff ${cutoffDate}), on ${latest.topicName || "topic not recorded"}.`,
        });
      }
      if (futureCoverage.length) {
        addReason({
          dimension: "repeat-coverage",
          label: "Repeat coverage",
          outcome: "review",
          message: `Published record dated ${futureCoverage[0].originalPublishedDate} is after evaluation date ${input.evaluationDate}; verify before recommending.`,
        });
      }
      if (undatedCoverage.length) {
        addReason({
          dimension: "repeat-coverage",
          label: "Repeat coverage",
          outcome: "review",
          message: "Confirmed publication lacks an original publication date; URL receipt or update dates cannot substitute.",
        });
      }
      if (!historyComplete) {
        addReason({
          dimension: "repeat-coverage",
          label: "Repeat coverage",
          outcome: "review",
          message: "Published coverage history is not certified complete for this brand and hotel.",
        });
      }
      if (!blockingCoverage.length && !futureCoverage.length && !undatedCoverage.length && historyComplete) {
        addReason({
          dimension: "repeat-coverage",
          label: "Repeat coverage",
          outcome: "pass",
          message:
            effectiveN === 0
              ? "0-month override disables dated repeat exclusion; no undated or future-date anomalies found."
              : `No confirmed published coverage after ${cutoffDate} (${effectiveN}-month ${repeatMonthsSource} window).`,
        });
      }
    }

    // 6. Active commitments (separate from published history)
    const brandCommitments = input.activeCommitments.filter(
      c => c.publisherBrandId === profile.publisherBrandId && c.hotelId === input.hotelId,
    );
    if (brandCommitments.length) {
      const summary = brandCommitments
        .map(c => `${c.topicName}${c.dueDate ? ` (due ${c.dueDate})` : ""}`)
        .join("; ");
      addReason({
        dimension: "commitments",
        label: "Active commitments",
        outcome: "review",
        message: `Already assigned: review the existing commitment before another recommendation (${summary}).`,
      });
    }

    // 7. Editorial voice / tone (contextual only, never an exclusion)
    const uniqueTones = [...new Set(profile.toneIds)];
    const validTones =
      uniqueTones.length >= 1 &&
      uniqueTones.length <= 3 &&
      uniqueTones.every(t => toneVocabulary.some(v => v.id === t));
    if (!validTones) {
      addReason({
        dimension: "tone",
        label: "Editorial voice",
        outcome: "review",
        message: "Editorial voice profile must select one to three valid tones.",
      });
    } else {
      addReason({
        dimension: "tone",
        label: "Editorial voice",
        outcome: "context",
        message: `${uniqueTones.map(toneLabel).join(", ")} — editorial framing context only; tone never excludes a hotel in v1.`,
      });
    }

    const decision: MatchDecision = hasExclude
      ? "not-eligible"
      : hasReview
        ? "needs-review"
        : "recommend";

    return {
      publisherBrandId: profile.publisherBrandId,
      publisherName: profile.name,
      decision,
      effectiveRepeatMonths: validN ? effectiveN : null,
      repeatMonthsSource,
      cutoffDate,
      reasons,
      recentCoverage: [...blockingCoverage, ...undatedCoverage, ...futureCoverage],
      activeCommitments: brandCommitments,
      profile,
    };
  });

  // Sort by decision group, then alphabetically by publisher name (no invented fit ranking).
  return results.sort(
    (a, b) =>
      decisionGroupOrder[a.decision] - decisionGroupOrder[b.decision] ||
      a.publisherName.localeCompare(b.publisherName),
  );
}

export type PlannedHotelTopicOption = {
  topicId: string;
  topicName: string;
  months: string[];
};

export type PlannedHotelOption = {
  hotelId: string;
  hotelName: string;
  city: string;
  isRealReference: boolean;
  topics: PlannedHotelTopicOption[];
};

/** Extract hotels and their already-planned active catalog topics from PlanningState. */
export function plannedHotelTopicOptions(
  state: PlanningState,
  articles: Fulfillment[],
): PlannedHotelOption[] {
  const byHotel = new Map<string, Map<string, { topicName: string; months: Set<string> }>>();
  const activeTopicDefs = new Map(
    state.definitions.filter(d => d.kind === "topic" && !d.retired).map(d => [d.id, d.name]),
  );

  for (const slot of state.slots) {
    if (!slotActive(slot, articles)) continue;
    const month = slotMonth(slot);
    for (const offer of slotOffers(slot)) {
      const topicName = activeTopicDefs.get(offer.topicId);
      if (!topicName) continue;
      let topicsForHotel = byHotel.get(slot.hotelId);
      if (!topicsForHotel) {
        topicsForHotel = new Map();
        byHotel.set(slot.hotelId, topicsForHotel);
      }
      let topicEntry = topicsForHotel.get(offer.topicId);
      if (!topicEntry) {
        topicEntry = { topicName, months: new Set() };
        topicsForHotel.set(offer.topicId, topicEntry);
      }
      if (month) topicEntry.months.add(month);
    }
  }

  const options: PlannedHotelOption[] = [];
  for (const hotel of managementHotels) {
    const topicsForHotel = byHotel.get(hotel.id);
    if (!topicsForHotel || !topicsForHotel.size) continue;
    options.push({
      hotelId: hotel.id,
      hotelName: hotel.name,
      city: hotel.city,
      isRealReference: realReferenceHotelIds.has(hotel.id),
      topics: [...topicsForHotel.entries()].map(([topicId, entry]) => ({
        topicId,
        topicName: entry.topicName,
        months: [...entry.months].sort(),
      })),
    });
  }
  return options;
}

/** Project browser-local AdminArticle rows into separate published-coverage and active-commitment inputs. */
export function ledgerHistoryForMatching(rows: AdminArticle[]): {
  publishedCoverage: CoverageHistoryRecord[];
  activeCommitments: ActiveCommitmentRecord[];
} {
  const publishedCoverage: CoverageHistoryRecord[] = [];
  const activeCommitments: ActiveCommitmentRecord[] = [];
  for (const row of rows) {
    if (!row.hotelId || !row.publisherId) continue;
    if (row.published) {
      publishedCoverage.push({
        id: row.key,
        publisherBrandId: row.publisherId,
        hotelId: row.hotelId,
        topicName: row.topic || undefined,
        originalPublishedDate: row.actualDate ?? null,
        url: row.url,
      });
    } else {
      activeCommitments.push({
        id: row.key,
        publisherBrandId: row.publisherId,
        hotelId: row.hotelId,
        topicName: row.topic || "Topic not recorded",
        dueDate: row.dueDate,
        slotId: row.slotId,
      });
    }
  }
  return { publishedCoverage, activeCommitments };
}
