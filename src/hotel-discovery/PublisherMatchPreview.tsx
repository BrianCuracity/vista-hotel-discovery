import { useMemo, useState } from "react";
import type { AdminArticle } from "./adminArticleProjection";
import { marketplaceToday } from "./marketplaceCalendar";
import type { Fulfillment, PlanningState } from "./planningModel";
import {
  categoryLabel,
  draftTopicFocusMap,
  evaluatePublisherMatchV1,
  fictionalPreviewDefaultCategories,
  focusAreaLabel,
  hotelAncestrySummary,
  hotelCategoryVocabulary,
  ledgerHistoryForMatching,
  placeLabel,
  plannedHotelTopicOptions,
  toneLabel,
  type HotelCategoryId,
  type MatchCheckOutcome,
  type MatchDecision,
  type PublisherMatchEvaluation,
} from "./publisherMatchingV1";
import "./publisher-match-preview.css";

type Props = {
  planning: PlanningState;
  articles: Fulfillment[];
  rows: AdminArticle[];
};

const decisionMeta: Record<MatchDecision, { title: string; badge: string; toneClass: string }> = {
  recommend: { title: "Recommend", badge: "Recommend", toneClass: "pmp-decision-recommend" },
  "needs-review": { title: "Needs review", badge: "Needs review", toneClass: "pmp-decision-review" },
  "not-eligible": { title: "Not eligible", badge: "Not eligible", toneClass: "pmp-decision-excluded" },
};

const outcomeLabels: Record<MatchCheckOutcome, string> = {
  pass: "Pass",
  exclude: "Excluded",
  review: "Review",
  context: "Context",
};

function repeatWindowLabel(evaluation: PublisherMatchEvaluation): string {
  if (evaluation.effectiveRepeatMonths === null) return "Invalid repeat window";
  if (evaluation.repeatMonthsSource === "default") return `${evaluation.effectiveRepeatMonths}-mo default`;
  return `${evaluation.effectiveRepeatMonths}-mo override`;
}

export default function PublisherMatchPreview({ planning, articles, rows }: Props) {
  const hotelOptions = useMemo(
    () => plannedHotelTopicOptions(planning, articles),
    [planning, articles],
  );
  const defaultHotel = useMemo(
    () => hotelOptions.find(h => h.hotelId === "mercer-house") ?? hotelOptions[0] ?? null,
    [hotelOptions],
  );

  const [selectedHotelId, setSelectedHotelId] = useState<string>(defaultHotel?.hotelId ?? "");
  const activeHotel =
    hotelOptions.find(h => h.hotelId === selectedHotelId) ?? defaultHotel;

  const [selectedTopicId, setSelectedTopicId] = useState<string>(
    activeHotel?.topics[0]?.topicId ?? "",
  );
  const activeTopic =
    activeHotel?.topics.find(t => t.topicId === selectedTopicId) ?? activeHotel?.topics[0] ?? null;

  const [categoryInput, setCategoryInput] = useState<HotelCategoryId | "">(
    activeHotel ? fictionalPreviewDefaultCategories[activeHotel.hotelId] ?? "" : "",
  );
  const [evaluationDate, setEvaluationDate] = useState<string>(() => marketplaceToday());

  const history = useMemo(() => ledgerHistoryForMatching(rows), [rows]);

  const evaluations = useMemo(() => {
    if (!activeHotel || !activeTopic) return [];
    return evaluatePublisherMatchV1({
      hotelId: activeHotel.hotelId,
      topicId: activeTopic.topicId,
      topicName: activeTopic.topicName,
      isPlannedActiveTopic: true,
      hotelCategoryId: categoryInput || null,
      evaluationDate,
      publishedCoverage: history.publishedCoverage,
      activeCommitments: history.activeCommitments,
      historyComplete: true,
    });
  }, [activeHotel, activeTopic, categoryInput, evaluationDate, history]);

  const counts = useMemo(
    () => ({
      recommend: evaluations.filter(e => e.decision === "recommend").length,
      "needs-review": evaluations.filter(e => e.decision === "needs-review").length,
      "not-eligible": evaluations.filter(e => e.decision === "not-eligible").length,
    }),
    [evaluations],
  );

  const grouped = useMemo(
    () =>
      (["recommend", "needs-review", "not-eligible"] as const)
        .map(decision => ({
          decision,
          ...decisionMeta[decision],
          items: evaluations.filter(e => e.decision === decision),
        }))
        .filter(group => group.items.length > 0),
    [evaluations],
  );

  const handleHotelChange = (nextHotelId: string) => {
    setSelectedHotelId(nextHotelId);
    const nextHotel = hotelOptions.find(h => h.hotelId === nextHotelId);
    setSelectedTopicId(nextHotel?.topics[0]?.topicId ?? "");
    // Reset preview category when changing hotels so a fictional category never carries onto a real property.
    setCategoryInput(fictionalPreviewDefaultCategories[nextHotelId] ?? "");
  };

  if (!hotelOptions.length) {
    return (
      <section className="pmp-section" id="v1-match-preview" aria-label="Version 1 match preview">
        <header className="pmp-header">
          <div>
            <p className="pmp-kicker">Advisory preview · Fictional profiles</p>
            <h3>Version 1 match preview</h3>
          </div>
        </header>
        <p className="pmp-empty">No hotels currently have an active planned topic to preview.</p>
      </section>
    );
  }

  const mappedFocuses = activeTopic ? draftTopicFocusMap[activeTopic.topicId] ?? [] : [];

  return (
    <section className="pmp-section" id="v1-match-preview" aria-label="Version 1 match preview">
      <header className="pmp-header">
        <div>
          <p className="pmp-kicker">Advisory preview · Fictional publisher profiles · Read-only</p>
          <h3>Version 1 match preview</h3>
          <p className="pmp-subtitle">
            Select a hotel and one of its already-planned topics to see how the proposed v1 rules classify each publisher brand. Does not change curated recipients, allocations, or assignments.
          </p>
        </div>
      </header>

      <div className="pmp-controls">
        <label>
          Hotel
          <select
            aria-label="Preview hotel"
            value={activeHotel?.hotelId ?? ""}
            onChange={e => handleHotelChange(e.target.value)}
          >
            {hotelOptions.map(hotel => (
              <option key={hotel.hotelId} value={hotel.hotelId}>
                {hotel.hotelName} ({hotel.city})
              </option>
            ))}
          </select>
        </label>

        <label>
          Planned topic
          <select
            aria-label="Planned topic"
            value={activeTopic?.topicId ?? ""}
            onChange={e => setSelectedTopicId(e.target.value)}
          >
            {(activeHotel?.topics ?? []).map(topic => (
              <option key={topic.topicId} value={topic.topicId}>
                {topic.topicName}
              </option>
            ))}
          </select>
        </label>

        <label>
          Hotel category (preview input)
          <select
            aria-label="Preview hotel category"
            value={categoryInput}
            onChange={e => setCategoryInput(e.target.value as HotelCategoryId | "")}
          >
            <option value="">Unknown (official class not verified)</option>
            {hotelCategoryVocabulary.map(cat => (
              <option key={cat.id} value={cat.id}>
                {cat.label}
              </option>
            ))}
          </select>
        </label>

        <label>
          Evaluation date (ET)
          <input
            type="date"
            aria-label="Evaluation date"
            value={evaluationDate}
            onChange={e => setEvaluationDate(e.target.value)}
          />
        </label>
      </div>

      {activeHotel && activeTopic && (
        <div className="pmp-context" aria-label="Selected hotel and topic context">
          <div>
            <span>Location ancestry</span>
            <strong>{hotelAncestrySummary(activeHotel.hotelId)}</strong>
          </div>
          <div>
            <span>Draft focus mapping</span>
            <strong>
              {mappedFocuses.length
                ? `${activeTopic.topicName} → ${mappedFocuses.map(focusAreaLabel).join(", ")}`
                : `${activeTopic.topicName} → Unmapped (Needs review)`}
            </strong>
          </div>
          <div>
            <span>Category basis</span>
            <strong>
              {categoryInput
                ? `${categoryLabel(categoryInput)} (fictional preview input)`
                : "Unknown (official class not verified)"}
            </strong>
          </div>
          <div>
            <span>History basis</span>
            <strong>Browser-local activation history · America/New_York</strong>
          </div>
        </div>
      )}

      <div className="pmp-summary" aria-label="Version 1 match summary">
        {(["recommend", "needs-review", "not-eligible"] as const).map(decision => (
          <div key={decision} className={`pmp-summary-card ${decisionMeta[decision].toneClass}`}>
            <strong>{counts[decision]}</strong>
            <span>{decisionMeta[decision].title}</span>
          </div>
        ))}
      </div>

      <div className="pmp-groups">
        {grouped.map(group => (
          <div key={group.decision} className="pmp-group">
            <h4 className={`pmp-group-title ${group.toneClass}`}>
              <span>{group.title}</span>
              <span className="pmp-group-count">{group.items.length}</span>
            </h4>
            <div className="pmp-cards">
              {group.items.map(item => (
                <article key={item.publisherBrandId} className={`pmp-card ${group.toneClass}`}>
                  <header className="pmp-card-header">
                    <div className="pmp-card-identity">
                      <h5>{item.publisherName}</h5>
                      <span className="pmp-window-pill">{repeatWindowLabel(item)}</span>
                    </div>
                    <span className={`pmp-decision-pill ${group.toneClass}`}>{group.badge}</span>
                  </header>

                  <ul className="pmp-reasons">
                    {item.reasons.map((reason, idx) => (
                      <li key={`${reason.dimension}-${idx}`} className={`pmp-reason pmp-outcome-${reason.outcome}`}>
                        <span className="pmp-outcome-tag">{outcomeLabels[reason.outcome]}</span>
                        <span className="pmp-reason-body">
                          <strong>{reason.label}:</strong> {reason.message}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <details className="pmp-profile-details">
                    <summary>Fictional editorial preferences</summary>
                    <dl className="pmp-profile-grid">
                      <div>
                        <dt>Geography</dt>
                        <dd>
                          {item.profile.geography.mode === "worldwide"
                            ? "All destinations (worldwide)"
                            : item.profile.geography.placeIds.map(placeLabel).join(", ")}
                        </dd>
                      </div>
                      <div>
                        <dt>Hotel categories</dt>
                        <dd>
                          {item.profile.hotelCategories.mode === "all"
                            ? "All five categories"
                            : item.profile.hotelCategories.ids.map(id => categoryLabel(id)).join(", ")}
                        </dd>
                      </div>
                      <div>
                        <dt>Focus areas</dt>
                        <dd>{item.profile.focusAreaIds.map(focusAreaLabel).join(", ")}</dd>
                      </div>
                      <div>
                        <dt>Editorial voice</dt>
                        <dd>{item.profile.toneIds.map(toneLabel).join(", ")}</dd>
                      </div>
                      <div>
                        <dt>Repeat-coverage window</dt>
                        <dd>
                          {item.effectiveRepeatMonths === 0
                            ? "0 months (override — dated repeat check disabled)"
                            : `${item.effectiveRepeatMonths} months (${item.repeatMonthsSource}${item.cutoffDate ? ` · blocks after ${item.cutoffDate}` : ""})`}
                        </dd>
                      </div>
                    </dl>
                  </details>
                </article>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
