import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useAwardedActivations } from "./AwardedActivationsStore";
import { useCuratedInterest, type ProposedRange } from "./CuratedInterest";
import { usePlanning } from "./PlanningStore";
import { curatedOpportunities, publishingBrands } from "./curatedOpportunities";
import { hotelIdFor, opportunityFor, requirementTiming, type AwardedActivation } from "./awardedActivationModel";
import { opportunitiesForBrand, type ManagedOpportunity } from "./planningOpportunities";
import { propertyResultPhoto } from "./propertyPhotos";
import { marketplaceToday } from "./marketplaceCalendar";
import { monthBounds } from "./planningModel";
import { expressPublisherInterest } from "./publisherAssignmentModel";
import PublicationUrlForm from "./PublicationUrlForm";
import "./awarded-activations.css";
import { useMissionControl } from "./MissionControlStore";
import { activationManagementId, managementHotels } from "./missionControlModel";

export type LegacyActivationItem = {
  id: string; hotels: string; status: "draft" | "in-progress" | "published";
  href: string; url?: string; date?: string;
  topic?: string; hotelTopicTitle: string; dueDate?: string;
  city?: string; region?: string; country?: string; image?: string; standout?: string;
};
type ActivationTab = "in-progress" | "past";
export type AwardedActivationPagesProps = {
  navigate: (path: string, options?: { scroll?: boolean }) => void;
  activationId?: string;
  entry?: boolean;
  legacyItems?: LegacyActivationItem[];
  selectedTab?: ActivationTab;
};

const dateLabel = (value?: string) => {
  if (!value || !Number.isFinite(Date.parse(value))) return "Date not recorded";
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" }).format(
    new Date(value.length === 10 ? `${value}T12:00:00Z` : value),
  );
};

const shortDateLabel = (value?: string) => {
  if (!value || !Number.isFinite(Date.parse(value))) return "";
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(
    new Date(value.length === 10 ? `${value}T12:00:00Z` : value),
  );
};

const rangeLabel = (range?: ProposedRange, singleDate?: string) => {
  if (range?.startDate && range?.endDate) {
    if (range.startDate === range.endDate) return shortDateLabel(range.startDate);
    return `${shortDateLabel(range.startDate)} – ${shortDateLabel(range.endDate)}`;
  }
  if (singleDate) return shortDateLabel(singleDate);
  return "Flexible timing";
};

const realHotelNames = new Set(curatedOpportunities.map(o => o.hotel));

function realHotelForDemo(hotel: string, brandId: string, usedNames: Set<string>): { hotel: string; hotelId: string; city: string; region: string } | null {
  if (realHotelNames.has(hotel)) return null;
  const preferredByFake: Record<string, string[]> = {
    "The Mercer House": ["The Kahala Hotel & Resort", "Walker Hotel Greenwich Village", "Omni Fort Lauderdale"],
    "Atelier No. 8": ["1 Hotel Central Park", "Hotel Marcel", "Aman New York", "Treehouse Hotel Manchester"],
  };
  const brandReal = curatedOpportunities.filter(o => !o.brandIds || o.brandIds.includes(brandId));
  const pool = [...brandReal, ...curatedOpportunities];
  const preferred = preferredByFake[hotel] ?? [];
  for (const candidateName of preferred) {
    if (usedNames.has(candidateName)) continue;
    const match = pool.find(o => o.hotel === candidateName);
    if (match) {
      usedNames.add(match.hotel);
      return { hotel: match.hotel, hotelId: match.id.split(":")[0], city: match.city, region: match.region };
    }
  }
  const fallback = pool.find(o => !usedNames.has(o.hotel)) ?? curatedOpportunities[0];
  if (!fallback) return null;
  usedNames.add(fallback.hotel);
  return { hotel: fallback.hotel, hotelId: fallback.id.split(":")[0], city: fallback.city, region: fallback.region };
}

const detailPath = (id: string) => `/content/${encodeURIComponent(id)}`;

const topicPalette = ["#4857cc", "#2f9873", "#df9952", "#9a6fb6", "#146082", "#c85b6a"];
function colorForTopic(topic: string, index: number) {
  const fixed: Record<string, string> = {
    "Architecture & Design": "#4857cc",
    "Wellness & Spa": "#2f9873",
    "Fine Dining": "#df9952",
    "Arts & Culture": "#9a6fb6",
    Adventure: "#146082",
  };
  return fixed[topic] ?? topicPalette[index % topicPalette.length];
}

function Icon({ name, size = 18 }: { name: "search" | "arrow" | "external" | "calendar" | "chart"; size?: number }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };
  if (name === "search") return <svg {...common}><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>;
  if (name === "arrow") return <svg {...common}><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
  if (name === "external") return <svg {...common}><path d="M14 4h6v6M20 4l-9 9" /><path d="M18 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h6" /></svg>;
  if (name === "calendar") return <svg {...common}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></svg>;
  return <svg {...common}><path d="M4 19V5M4 19h17M8 15l4-4 3 2 5-6" /></svg>;
}

type ShortlistItem = {
  id: string;
  hotelId: string;
  hotel: string;
  city: string;
  region: string;
  topicId: string;
  topic: string;
  image?: string;
  kind: "curated" | "marketplace";
  range?: ProposedRange;
  proposedDate?: string;
  planningMonth?: string;
  opportunity?: ManagedOpportunity;
};

type PublishedArchiveItem = {
  key: string;
  hotel: string;
  city: string;
  topic: string;
  dateText: string;
  url?: string;
  image?: string;
  href: string;
  isAward: boolean;
};

export default function AwardedActivationPages({
  navigate,
  activationId,
  entry = false,
  legacyItems = [],
  selectedTab = "in-progress",
}: AwardedActivationPagesProps) {
  const activations = useAwardedActivations();
  const management = useMissionControl();
  const planning = usePlanning();
  const interest = useCuratedInterest();
  const currentBrand = publishingBrands.find(item => item.id === interest.activeBrandId) ?? publishingBrands[0];
  const { selected: curatedSelectedIds, proposals, saveInterest, removeInterest } = useCuratedInterest(currentBrand.id);

  const [topicFilter, setTopicFilter] = useState("All topics");
  const [archiveQuery, setArchiveQuery] = useState("");
  const [editingItem, setEditingItem] = useState<ShortlistItem | null>(null);
  const [editStart, setEditStart] = useState("");
  const [editEnd, setEditEnd] = useState("");
  const [editSingleDate, setEditSingleDate] = useState("");
  const [editError, setEditError] = useState("");
  const [savingTiming, setSavingTiming] = useState(false);
  const [removedCurated, setRemovedCurated] = useState<ShortlistItem | null>(null);
  const [submittingAward, setSubmittingAward] = useState<{ id: string; hotel: string; topic: string } | null>(null);
  const [liveUrl, setLiveUrl] = useState("");
  const [publishedDate, setPublishedDate] = useState("");
  const [liveUrlError, setLiveUrlError] = useState("");
  const [savingLiveUrl, setSavingLiveUrl] = useState(false);

  const record = activations.records.find(item => item.id === activationId);
  const openRecord = (item: AwardedActivation) => {
    navigate(detailPath(item.id));
  };
  const openLiveUrlModal = (item: AwardedActivation, hotel: string, topic: string) => {
    if (!item.seenAt) activations.markSeen(item.id);
    setLiveUrl("");
    setPublishedDate("");
    setLiveUrlError("");
    setSubmittingAward({ id: item.id, hotel, topic });
  };
  async function handleSaveLiveUrl(event: FormEvent) {
    event.preventDefault();
    if (!submittingAward || savingLiveUrl) return;
    const cleanUrl = liveUrl.trim();
    try {
      const parsed = new URL(cleanUrl);
      if (!["http:", "https:"].includes(parsed.protocol) || !parsed.hostname || parsed.username || parsed.password) throw new Error();
    } catch {
      setLiveUrlError("Enter a valid public HTTP(S) article URL.");
      return;
    }
    const todayIso = new Date().toISOString().slice(0, 10);
    if (publishedDate && publishedDate > todayIso) {
      setLiveUrlError("Published date cannot be in the future.");
      return;
    }
    setLiveUrlError("");
    setSavingLiveUrl(true);
    let ok = false;
    try {
      ok = await activations.publish(submittingAward.id, cleanUrl, publishedDate || undefined);
    } finally {
      setSavingLiveUrl(false);
    }
    if (!ok) {
      setLiveUrlError(activations.error || "Could not save this URL. Check that it is not already used on another activation.");
      return;
    }
    setSubmittingAward(null);
    selectTab("past");
  }
  const fullError = activations.error || (interest.error ? `${interest.error} Award actions are disabled.` : "");
  const legacyActive = legacyItems.filter(item => item.status !== "published");
  const legacyPast = legacyItems.filter(item => item.status === "published");
  const activeAwards = activations.records.filter(item => item.status === "in-progress");
  const pastAwards = activations.records.filter(item => item.status === "published");
  const activeCount = activeAwards.length + legacyActive.length;
  const pastCount = pastAwards.length + legacyPast.length;

  const tabs = [
    { id: "in-progress" as const, label: "In progress", count: activeCount },
    { id: "past" as const, label: "Past activations", count: pastCount },
  ];

  const selectTab = (tab: ActivationTab) => {
    if (tab === selectedTab) return;
    const params = new URLSearchParams(window.location.search);
    params.set("tab", tab);
    navigate(`${window.location.pathname}?${params}`, { scroll: false });
  };

  // Unify both curated browser-local interests and planned marketplace slot interests for this brand.
  const shortlistItems = useMemo<ShortlistItem[]>(() => {
    if (planning.blocked || activations.blocked) return [];
    const retainedIds = [...curatedSelectedIds, ...activations.records.map(r => r.opportunityId)];
    const available = opportunitiesForBrand(planning.state, currentBrand.id, retainedIds, activations.allRecords);
    const items: ShortlistItem[] = [];
    const seen = new Set<string>();

    // 1. Curated interests
    for (const id of curatedSelectedIds) {
      const opp = available.find(o => o.id === id);
      if (!opp || opp.plannedSlotId) continue;
      if (activations.records.some(r => r.opportunityId === id)) continue;
      seen.add(id);
      items.push({
        id,
        hotelId: id.split(":")[0],
        hotel: opp.hotel,
        city: opp.city,
        region: opp.region,
        topicId: opp.topicId,
        topic: opp.topic,
        image: opp.image,
        kind: "curated",
        range: proposals[currentBrand.id]?.[id],
        opportunity: opp,
      });
    }

    // 2. Scheduled marketplace interests stored on planning slots
    for (const opp of available) {
      if (!opp.plannedSlotId || opp.closed || seen.has(opp.id)) continue;
      const slot = planning.state.slots.find(s => s.id === opp.plannedSlotId);
      const slotInterest = slot?.interests?.find(i => i.brandId === currentBrand.id && i.topicId === opp.topicId);
      if (!slotInterest) continue;
      seen.add(opp.id);
      items.push({
        id: opp.id,
        hotelId: opp.id.split(":")[0],
        hotel: opp.hotel,
        city: opp.city,
        region: opp.region,
        topicId: opp.topicId,
        topic: opp.topic,
        image: opp.image,
        kind: "marketplace",
        proposedDate: slotInterest.proposedDate,
        planningMonth: opp.planningMonth,
        opportunity: opp,
      });
    }
    return items;
  }, [planning.blocked, planning.state, activations.blocked, activations.records, activations.allRecords, curatedSelectedIds, currentBrand.id, proposals]);

  // Unified published archive items (awarded + legacy)
  const publishedArchive = useMemo<PublishedArchiveItem[]>(() => {
    const awardedItems: PublishedArchiveItem[] = pastAwards.map(item => {
      const opp = opportunityFor(item);
      const override = management.state.overrides[activationManagementId("award", item.id)];
      const reassignedHotel = managementHotels.find(h => h.id === override?.hotelId);
      const hotel = reassignedHotel?.name ?? opp?.hotel ?? "Awarded activation";
      const city = reassignedHotel
        ? [reassignedHotel.city, reassignedHotel.region].filter(Boolean).join(", ")
        : [opp?.city, opp?.region].filter(Boolean).join(", ");
      const topic = opp?.topic ?? "Topic not recorded";
      const photo = propertyResultPhoto(hotel, opp?.image ?? "", topic);
      return {
        key: `award:${item.id}`,
        hotel,
        city,
        topic,
        dateText: item.publication?.launchDate ? dateLabel(item.publication.launchDate) : "Date not recorded",
        url: item.publication?.url,
        image: photo.src || opp?.image,
        href: detailPath(item.id),
        isAward: true,
      };
    });
    const legacyPublished: PublishedArchiveItem[] = legacyPast.map(item => {
      const hotel = item.hotels || "Hotel details unavailable";
      const topic = item.topic || "Topic not recorded";
      const photo = propertyResultPhoto(hotel, item.image ?? "", topic);
      return {
        key: `legacy:${item.id}`,
        hotel,
        city: [item.city, item.region].filter(Boolean).join(", "),
        topic,
        dateText: item.date ? dateLabel(item.date) : "Date not recorded",
        url: item.url,
        image: photo.src || item.image,
        href: item.href,
        isAward: false,
      };
    });
    return [...awardedItems, ...legacyPublished];
  }, [pastAwards, legacyPast, management.state.overrides]);

  const archiveTopics = useMemo(
    () => ["All topics", ...new Set(publishedArchive.map(i => i.topic).filter(Boolean))],
    [publishedArchive],
  );

  const topicCounts = useMemo(
    () =>
      publishedArchive.reduce<Record<string, number>>((acc, item) => {
        acc[item.topic] = (acc[item.topic] || 0) + 1;
        return acc;
      }, {}),
    [publishedArchive],
  );

  const filteredArchive = useMemo(() => {
    const q = archiveQuery.trim().toLowerCase();
    return publishedArchive.filter(item => {
      const matchesTopic = topicFilter === "All topics" || item.topic === topicFilter;
      const matchesQuery = !q || `${item.hotel} ${item.topic} ${item.city}`.toLowerCase().includes(q);
      return matchesTopic && matchesQuery;
    });
  }, [publishedArchive, topicFilter, archiveQuery]);

  function openTimingEditor(item: ShortlistItem) {
    setEditError("");
    setEditingItem(item);
    if (item.kind === "curated") {
      setEditStart(item.range?.startDate ?? "");
      setEditEnd(item.range?.endDate ?? "");
    } else {
      setEditSingleDate(item.proposedDate ?? "");
    }
  }

  async function saveTimingEdit(event: FormEvent) {
    event.preventDefault();
    if (!editingItem || savingTiming) return;
    setEditError("");
    if (editingItem.kind === "curated") {
      if (!!editStart !== !!editEnd) {
        setEditError("Choose both a start date and an end date, or leave both blank.");
        return;
      }
      if (editStart && editEnd && editEnd < editStart) {
        setEditError("End date must be on or after the start date.");
        return;
      }
      const range = editStart && editEnd ? { startDate: editStart, endDate: editEnd } : undefined;
      const ok = saveInterest(currentBrand.id, editingItem.id, editingItem.hotel, range);
      if (ok) setEditingItem(null);
      else setEditError("Could not update timing. Check your dates and browser storage.");
    } else {
      if (!editSingleDate) {
        setEditError("Choose a proposed publication date.");
        return;
      }
      setSavingTiming(true);
      const ok = await planning.commit(
        state => expressPublisherInterest(state, { version: 1, articles: activations.allRecords }, currentBrand.id, editingItem.id, editSingleDate),
        planning.state.revision,
        activations.allRecords,
      );
      setSavingTiming(false);
      if (ok) setEditingItem(null);
      else setEditError(planning.error || "Could not update proposed date.");
    }
  }

  function handleRemoveCurated(item: ShortlistItem) {
    if (item.kind !== "curated") return;
    const ok = removeInterest(currentBrand.id, item.id, item.hotel);
    if (ok) setRemovedCurated(item);
  }

  function handleUndoRemove() {
    if (!removedCurated) return;
    saveInterest(currentBrand.id, removedCurated.id, removedCurated.hotel, removedCurated.range);
    setRemovedCurated(null);
  }

  if (activationId) {
    if (!record) return <main className="aa-page"><button className="aa-back" onClick={() => navigate("/content")}>← My Activations</button>
      <div className="aa-alert error" role="alert">This activation is not available for the selected publishing brand. Switch to the brand associated with it, or return to My Activations.</div>
      {fullError && <div className="aa-alert error" role="alert">{fullError}</div>}
    </main>;
    const override = management.state.overrides[activationManagementId("award", record.id)];
    return <ActivationDetail key={record.id} record={record} navigate={navigate} brandName={currentBrand.name} error={fullError} blocked={activations.blocked || !!interest.error}
      hotelIdOverride={override?.hotelId} dueDateOverride={override?.dueDate}
      publish={activations.publish} correctUrl={activations.correctUrl} markSeen={activations.markSeen} />;
  }

  const activeDeskHeadline =
    activeCount === 0
      ? "No hotel activations committed yet"
      : activeCount === 1
        ? "One hotel activation committed to your publication"
        : `${activeCount} hotel activations committed to your publication`;

  const marketplaceBounds = editingItem?.planningMonth ? monthBounds(editingItem.planningMonth) : undefined;

  return (
    <main className="aa-page aa-workspace">
      <div className="aa-container">
        <header className="aa-head aa-head--editorial">
          <p className="aa-breadcrumb">Publisher workspace <span aria-hidden="true">/</span> My Activations</p>
          <h1>My Activations</h1>
          <p>{entry
            ? "Committed work and the hotels you’re hoping to cover, together. Expressing interest alone never creates an assignment."
            : "Committed work and the hotels you’re hoping to cover, together."}</p>
        </header>

        {interest.brandNotice && <div className="aa-alert" role="status">{interest.brandNotice}</div>}
        {fullError && <div className="aa-alert error" role="alert">{fullError}</div>}

        <div className="aa-segmented-tabs" role="tablist" aria-label="Activation status">
          {tabs.map((tab, index) => (
            <button
              key={tab.id}
              id={`aa-tab-${tab.id}`}
              role="tab"
              aria-selected={selectedTab === tab.id}
              aria-controls={`aa-panel-${tab.id}`}
              tabIndex={selectedTab === tab.id ? 0 : -1}
              onClick={() => selectTab(tab.id)}
              onKeyDown={event => {
                let next: number;
                if (event.key === "ArrowRight" || event.key === "ArrowLeft") next = (index + 1) % tabs.length;
                else if (event.key === "Home") next = 0;
                else if (event.key === "End") next = tabs.length - 1;
                else return;
                event.preventDefault();
                document.getElementById(`aa-tab-${tabs[next].id}`)?.focus();
                selectTab(tabs[next].id);
              }}
            >
              {tab.label} <span className="aa-tab-count">{tab.count}</span>
            </button>
          ))}
        </div>

        {/* IN PROGRESS TAB: Active Desk + Interested Hotels Shortlist */}
        <section
          className="aa-panel"
          id="aa-panel-in-progress"
          role="tabpanel"
          aria-labelledby="aa-tab-in-progress"
          hidden={selectedTab !== "in-progress"}
          tabIndex={0}
        >
          <section className="aa-active-desk" aria-label="Active desk">
            <div className="aa-desk-ring" aria-hidden="true" />
            <div className="aa-desk-header">
              <div>
                <div className="aa-desk-kicker">
                  <span className="aa-desk-dot" aria-hidden="true" /> Active desk
                </div>
                <h2>{activeDeskHeadline}</h2>
              </div>
              <span className="aa-desk-pill">In progress · {activeCount}</span>
            </div>

            {activations.blocked ? (
              <div className="aa-alert error" role="alert">
                Awarded activations are unavailable because browser data could not be read. No empty state is being shown; existing data has not been changed.
              </div>
            ) : activeCount > 0 ? (
              <div className="aa-desk-grid">
                {(() => {
                  const usedRealHotels = new Set<string>();
                  return (
                    <>
                      {activeAwards.map(item => {
                        const opp = opportunityFor(item);
                        const override = management.state.overrides[activationManagementId("award", item.id)];
                        const reassigned = managementHotels.find(h => h.id === override?.hotelId);
                        const rawHotel = reassigned?.name ?? opp?.hotel ?? "Awarded activation";
                        const mapped = !reassigned ? realHotelForDemo(rawHotel, currentBrand.id, usedRealHotels) : null;
                        const hotel = mapped?.hotel ?? rawHotel;
                        if (!mapped && realHotelNames.has(hotel)) usedRealHotels.add(hotel);
                        const topic = opp?.topic ?? "Awarded activation";
                        const timing = requirementTiming({
                          publication: item.publicationWindow,
                          publicationStart: item.publicationStart,
                          publicationEnd: item.publicationEnd,
                        });
                        const dueDate = override?.dueDate ?? timing?.publicationEnd;
                        const photo = propertyResultPhoto(hotel, opp?.image ?? "", topic);
                        return (
                          <article className="aa-desk-card" key={item.id}>
                            {photo.src ? (
                              <img className="aa-desk-thumb" src={photo.src} alt="" />
                            ) : (
                              <span className="aa-desk-thumb aa-desk-thumb--fallback" aria-hidden="true">Curacity</span>
                            )}
                            <div className="aa-desk-card-body">
                              <div className="aa-desk-meta-row">
                                <span>{topic}</span>
                                <span aria-hidden="true">·</span>
                                <span>Assigned</span>
                                {!item.seenAt && <span className="aa-desk-new">New award</span>}
                              </div>
                              <h3 aria-label={`${hotel} · ${topic}`}>
                                <a href={detailPath(item.id)} onClick={e => { e.preventDefault(); openRecord(item); }} style={{ color: "inherit", textDecoration: "none" }}>
                                  {hotel}
                                </a>
                              </h3>
                              <div className="aa-desk-due">
                                <Icon name="calendar" size={15} />
                                <span>Due {dueDate ? dateLabel(dueDate) : "Unavailable"}</span>
                              </div>
                            </div>
                            <button type="button" className="aa-desk-cta" onClick={() => openLiveUrlModal(item, hotel, topic)}>
                              Add Live URL
                            </button>
                          </article>
                        );
                      })}
                      {legacyActive.map(item => {
                        const rawHotel = item.hotels || "Hotel details unavailable";
                        const mapped = realHotelForDemo(rawHotel, currentBrand.id, usedRealHotels);
                        const hotel = mapped?.hotel ?? rawHotel;
                        if (!mapped && realHotelNames.has(hotel)) usedRealHotels.add(hotel);
                        const topic = item.topic || "In progress";
                        const photo = propertyResultPhoto(hotel, item.image ?? "", topic);
                        return (
                          <article className="aa-desk-card" key={item.id}>
                            {photo.src ? (
                              <img className="aa-desk-thumb" src={photo.src} alt="" />
                            ) : (
                              <span className="aa-desk-thumb aa-desk-thumb--fallback" aria-hidden="true">Curacity</span>
                            )}
                            <div className="aa-desk-card-body">
                              <div className="aa-desk-meta-row">
                                <span>{topic}</span>
                                <span aria-hidden="true">·</span>
                                <span>In progress</span>
                              </div>
                              <h3 aria-label={`${hotel} · ${topic}`}>{hotel}</h3>
                              <div className="aa-desk-due">
                                <Icon name="calendar" size={15} />
                                <span>Due {item.dueDate ? dateLabel(item.dueDate) : "Not specified"}</span>
                              </div>
                            </div>
                            <button type="button" className="aa-desk-cta" onClick={() => navigate(item.href)}>
                              Open activation
                            </button>
                          </article>
                        );
                      })}
                    </>
                  );
                })()}
              </div>
            ) : (
              <div className="aa-desk-empty">
                <p>When Curacity assigns a hotel opportunity to {currentBrand.name}, it will appear here with its due date and live URL submission.</p>
              </div>
            )}

            <p className="aa-desk-footnote">
              Each awarded activation is one payable article deliverable. Submit the live article URL by its due date.
            </p>
          </section>

          {/* HOTEL-FIRST INTERESTED HOTELS SHORTLIST */}
          <section className="aa-shortlist" id="interested-hotels" aria-labelledby="aa-interested-heading">
            <header className="aa-shortlist-header">
              <div>
                <div className="aa-shortlist-kicker">
                  <span className="aa-shortlist-dot" aria-hidden="true" /> Your shortlist
                </div>
                <h2 id="aa-interested-heading">
                  Interested hotels <span className="aa-shortlist-count">{shortlistItems.length}</span>
                </h2>
                <p>These are interests you’ve expressed—not assignments. Curacity confirms activations separately.</p>
              </div>
              <button type="button" className="aa-shortlist-discover" onClick={() => navigate(`/?brand=${currentBrand.id}`)}>
                Find more topics <Icon name="arrow" size={15} />
              </button>
            </header>

            {shortlistItems.length > 0 ? (
              <div className="aa-shortlist-rows">
                {shortlistItems.map(item => {
                  const photo = propertyResultPhoto(item.hotel, item.image ?? "", item.topic);
                  const hotelHref = `/?browse=hotels&brand=${encodeURIComponent(currentBrand.id)}&hotel=${encodeURIComponent(item.hotelId)}`;
                  return (
                    <article key={item.id} className="aa-shortlist-row">
                      {photo.src ? (
                        <img className="aa-shortlist-thumb" src={photo.src} alt="" />
                      ) : (
                        <span className="aa-shortlist-thumb aa-shortlist-thumb--fallback" aria-hidden="true" />
                      )}
                      <div className="aa-shortlist-copy">
                        <h3>
                          <a
                            href={hotelHref}
                            onClick={event => {
                              event.preventDefault();
                              navigate(hotelHref);
                            }}
                          >
                            {item.hotel}
                          </a>
                        </h3>
                        <div className="aa-shortlist-city">{[item.city, item.region].filter(Boolean).join(", ")}</div>
                        <div className="aa-shortlist-topic-line">
                          <span className="aa-shortlist-topic">{item.topic}</span>
                          <span aria-hidden="true">·</span>
                          <span className="aa-shortlist-awaiting">Awaiting assignment</span>
                        </div>
                      </div>
                      <div className="aa-shortlist-actions">
                        <div className="aa-shortlist-timing">
                          <span>Proposed timing</span>
                          <strong>{rangeLabel(item.range, item.proposedDate)}</strong>
                        </div>
                        <button
                          type="button"
                          className="aa-shortlist-edit"
                          aria-label={`Edit timing for ${item.hotel} · ${item.topic}`}
                          disabled={!!interest.error || planning.blocked}
                          onClick={() => openTimingEditor(item)}
                        >
                          Edit timing
                        </button>
                        {item.kind === "curated" && (
                          <button
                            type="button"
                            className="aa-shortlist-remove"
                            aria-label={`Remove interest for ${item.hotel} · ${item.topic}`}
                            disabled={!!interest.error}
                            onClick={() => handleRemoveCurated(item)}
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="aa-shortlist-empty">
                <strong>Your shortlist is clear.</strong>
                <p>Express interest in a hotel from Discover and it will appear here while awaiting Curacity assignment.</p>
              </div>
            )}

            {removedCurated && (
              <div className="aa-shortlist-undo" role="status">
                <span>Removed {removedCurated.hotel} · {removedCurated.topic}</span>
                <button type="button" onClick={handleUndoRemove}>Undo</button>
              </div>
            )}
          </section>
        </section>

        {/* PAST ACTIVATIONS TAB: Summary Stats + Editorial Archive */}
        <section
          className="aa-panel"
          id="aa-panel-past"
          role="tabpanel"
          aria-labelledby="aa-tab-past"
          hidden={selectedTab !== "past"}
          tabIndex={0}
        >
          {activations.blocked ? (
            <div className="aa-alert error" role="alert">
              Awarded activations are unavailable because browser data could not be read. No empty state is being shown; existing data has not been changed.
            </div>
          ) : (
            <>
              <section className="aa-stats-grid" aria-label="Published coverage summary">
                <div className="aa-stat-card">
                  <div>
                    <div className="aa-stat-label">Published articles</div>
                    <div className="aa-stat-value">
                      {String(publishedArchive.length).padStart(2, "0")}{" "}
                      <span>{publishedArchive.length === 1 ? "article" : "articles"}</span>
                    </div>
                  </div>
                  <div className="aa-stat-icon" aria-hidden="true">
                    <Icon name="chart" size={21} />
                  </div>
                </div>
                <div className="aa-stat-card aa-stat-card--topics">
                  <div className="aa-stat-topics-head">
                    <strong>Coverage by topic</strong>
                    <span>{currentBrand.name}</span>
                  </div>
                  {publishedArchive.length > 0 ? (
                    <>
                      <div className="aa-topic-bar" aria-hidden="true">
                        {Object.entries(topicCounts).map(([topic, count], index) => (
                          <div
                            key={topic}
                            title={`${topic}: ${count}`}
                            style={{
                              width: `${(count / publishedArchive.length) * 100}%`,
                              background: colorForTopic(topic, index),
                            }}
                          />
                        ))}
                      </div>
                      <div className="aa-topic-legend">
                        {Object.entries(topicCounts).map(([topic, count], index) => (
                          <span key={topic} className="aa-topic-legend-item">
                            <i style={{ background: colorForTopic(topic, index) }} aria-hidden="true" />
                            {topic} <strong>{count}</strong>
                          </span>
                        ))}
                      </div>
                    </>
                  ) : (
                    <p className="aa-stat-empty">Topic breakdown will appear once your first article is published.</p>
                  )}
                </div>
              </section>

              <section className="aa-archive" aria-labelledby="aa-archive-heading">
                <header className="aa-archive-header">
                  <div>
                    <div className="aa-archive-kicker">
                      <span className="aa-archive-dot" aria-hidden="true" /> Editorial archive
                    </div>
                    <h2 id="aa-archive-heading">Published articles</h2>
                    <p>Your live coverage, collected and ready to revisit.</p>
                  </div>
                  <div className="aa-archive-search">
                    <span className="aa-archive-search-icon" aria-hidden="true"><Icon name="search" size={17} /></span>
                    <input
                      type="search"
                      value={archiveQuery}
                      onChange={e => setArchiveQuery(e.target.value)}
                      placeholder="Search hotel or topic"
                      aria-label="Search published articles"
                    />
                  </div>
                </header>

                {publishedArchive.length > 0 && (
                  <div className="aa-archive-filters">
                    <div className="aa-archive-pills" role="group" aria-label="Filter published articles by topic">
                      <span className="aa-archive-filter-label">Topic</span>
                      {archiveTopics.map(topic => (
                        <button
                          key={topic}
                          type="button"
                          aria-pressed={topicFilter === topic}
                          className={topicFilter === topic ? "is-active" : ""}
                          onClick={() => setTopicFilter(topic)}
                        >
                          {topic}
                        </button>
                      ))}
                    </div>
                    <span className="aa-archive-count">
                      {filteredArchive.length} of {publishedArchive.length} {publishedArchive.length === 1 ? "article" : "articles"}
                    </span>
                  </div>
                )}

                {filteredArchive.length > 0 ? (
                  <div className="aa-published-grid">
                    {filteredArchive.map(item => (
                      <article key={item.key} className="aa-published-card">
                        <div className="aa-published-media">
                          {item.image ? (
                            <img src={item.image} alt={item.hotel} />
                          ) : (
                            <span className="aa-image-placeholder" aria-hidden="true">Curacity<br />article</span>
                          )}
                        </div>
                        <div className="aa-published-body">
                          <div className="aa-published-top">
                            <span className="aa-published-pill">Published</span>
                            <span className="aa-published-date">{item.dateText}</span>
                          </div>
                          <h3>{item.hotel}</h3>
                          {item.city && <div className="aa-published-city">{item.city}</div>}
                          <div className="aa-published-meta">
                            <span>{item.topic}</span>
                            {item.url && (
                              <a className="aa-published-live-link" href={item.url} target="_blank" rel="noopener noreferrer">
                                View live article <Icon name="external" size={14} />
                              </a>
                            )}
                          </div>
                          <button type="button" className="aa-published-record-link" onClick={() => navigate(item.href)}>
                            {item.isAward ? "Open activation / Correct URL" : "Open record"}
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : publishedArchive.length === 0 ? (
                  <div className="aa-archive-empty">
                    <h3>No published activations yet.</h3>
                    <p>Once you record a live article URL for an awarded assignment, the activation will be kept here for reference.</p>
                  </div>
                ) : (
                  <div className="aa-archive-empty">
                    <h3>No matching articles</h3>
                    <p>Try a different search or topic filter.</p>
                    <button type="button" className="aa-secondary" onClick={() => { setTopicFilter("All topics"); setArchiveQuery(""); }}>
                      Clear filters
                    </button>
                  </div>
                )}

                <footer className="aa-archive-footer">
                  <span>One published article represents one completed activation deliverable.</span>
                  <span>Showing {filteredArchive.length} of {publishedArchive.length}</span>
                </footer>
              </section>
            </>
          )}
        </section>
      </div>

      {/* Add Live URL Modal */}
      {submittingAward && (
        <div
          className="aa-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`Add live URL for ${submittingAward.hotel}`}
          onClick={() => !savingLiveUrl && setSubmittingAward(null)}
        >
          <form className="aa-modal-card" onSubmit={handleSaveLiveUrl} onClick={e => e.stopPropagation()}>
            <div className="aa-modal-kicker">Active desk</div>
            <h2>Add live URL</h2>
            <p className="aa-modal-sub">{submittingAward.hotel} · {submittingAward.topic}</p>
            <div className="aa-modal-fields">
              <label>
                Published article URL
                <input
                  type="url"
                  inputMode="url"
                  required
                  placeholder="https://publication.com/article"
                  value={liveUrl}
                  onChange={e => { setLiveUrl(e.target.value); setLiveUrlError(""); }}
                />
              </label>
              <label>
                Published date
                <input
                  type="date"
                  value={publishedDate}
                  max={new Date().toISOString().slice(0, 10)}
                  onChange={e => { setPublishedDate(e.target.value); setLiveUrlError(""); }}
                />
              </label>
            </div>
            {liveUrlError && <p className="aa-alert error" role="alert">{liveUrlError}</p>}
            <div className="aa-modal-actions">
              <button type="button" className="aa-secondary" disabled={savingLiveUrl} onClick={() => setSubmittingAward(null)}>Cancel</button>
              <button type="submit" className="aa-action" disabled={savingLiveUrl || !liveUrl.trim()}>
                {savingLiveUrl ? "Saving…" : "Save live URL"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Timing Editor Dialog */}
      {editingItem && (
        <div
          className="aa-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`Edit proposed timing for ${editingItem.hotel}`}
          onClick={() => !savingTiming && setEditingItem(null)}
        >
          <form className="aa-modal-card" onSubmit={saveTimingEdit} onClick={e => e.stopPropagation()}>
            <div className="aa-modal-kicker">Interested hotel</div>
            <h2>Edit proposed timing</h2>
            <p className="aa-modal-sub">
              {editingItem.hotel} · {editingItem.topic}. This is a planning preference, not a confirmed publication date.
            </p>
            {editingItem.kind === "curated" ? (
              <div className="aa-modal-fields">
                <label>
                  Earliest proposed date
                  <input type="date" value={editStart} min={marketplaceToday()} onChange={e => setEditStart(e.target.value)} />
                </label>
                <label>
                  Latest proposed date
                  <input type="date" value={editEnd} min={editStart || marketplaceToday()} onChange={e => setEditEnd(e.target.value)} />
                </label>
              </div>
            ) : (
              <div className="aa-modal-fields">
                <label>
                  Proposed publication date
                  <input
                    type="date"
                    required
                    value={editSingleDate}
                    min={marketplaceBounds ? [marketplaceBounds.start, marketplaceToday()].sort().at(-1) : marketplaceToday()}
                    max={marketplaceBounds?.end}
                    onChange={e => setEditSingleDate(e.target.value)}
                  />
                </label>
              </div>
            )}
            {editError && <p className="aa-alert error" role="alert">{editError}</p>}
            <div className="aa-modal-actions">
              <button type="button" className="aa-secondary" disabled={savingTiming} onClick={() => setEditingItem(null)}>Cancel</button>
              <button type="submit" className="aa-action" disabled={savingTiming}>{savingTiming ? "Saving…" : "Save timing"}</button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}

function ActivationDetail({ record, navigate, brandName, error, blocked, publish, correctUrl, markSeen, hotelIdOverride, dueDateOverride }: {
  record: AwardedActivation; navigate: (path: string) => void; brandName: string; error: string; blocked: boolean;
  hotelIdOverride?: string; dueDateOverride?: string;
  publish: (id: string, url: string, launchDate?: string) => Promise<boolean>;
  correctUrl: (id: string, url: string) => Promise<boolean>;
  markSeen: (id: string) => Promise<boolean>;
}) {
  const seenAttemptedFor = useRef<string | null>(null);
  useEffect(() => {
    if (record.status === "in-progress" && !record.seenAt && seenAttemptedFor.current !== record.id) {
      seenAttemptedFor.current = record.id;
      markSeen(record.id);
    }
  }, [record.id, record.seenAt, record.status, markSeen]);
  const opportunity = opportunityFor(record);
  const timing = requirementTiming({ publication: record.publicationWindow, publicationStart: record.publicationStart, publicationEnd: record.publicationEnd });
  const primaryHotelId = hotelIdOverride ?? hotelIdFor(record.opportunityId);
  const displayHotel = managementHotels.find(item => item.id === hotelIdOverride);
  const dueDate = dueDateOverride ?? timing?.publicationEnd;
  const profilePath = `/hotels/${encodeURIComponent(primaryHotelId)}?${new URLSearchParams({ topic: opportunity?.topicId ?? "", brand: record.brandId }).toString()}`;
  const submit = (url: string, launchDate?: string) => {
    return publish(record.id, url, launchDate);
  };
  return <main className="aa-page">
    <div className="aa-detail-top"><button className="aa-back" onClick={() => navigate(record.status === "published" ? "/content?tab=past" : "/content")}>← My Activations</button></div>
    {error && <div className="aa-alert error" role="alert">{error}</div>}
    {!opportunity ? <div className="aa-alert error" role="alert">The awarded opportunity details are unavailable. No scope or deadline has been inferred.</div> :
      <div className="aa-detail">
        <article className="aa-detail-main">
          <div className="aa-detail-body">
            <p className="aa-kicker">{brandName} · Awarded work</p>
            <span className={`aa-badge ${record.status === "published" ? "published" : record.seenAt ? "progress" : "new"}`}>{record.status === "published" ? "Published" : record.seenAt ? "Assigned" : "New assignment"}</span>
            <h1>{displayHotel?.name ?? opportunity.hotel}<span className="aa-title-topic"> · {opportunity.topic}</span></h1>
            <p className="aa-location">{displayHotel ? [displayHotel.city, displayHotel.region, displayHotel.country].filter(Boolean).join(" · ") : `${opportunity.city} · ${opportunity.region}`}</p>
            <a className="aa-profile-link" href={profilePath} onClick={event => { event.preventDefault(); navigate(profilePath); }}>Open full hotel profile</a>
          </div>
        </article>
        <aside className="aa-detail-side"><div className="aa-side-inner">
          <p className="aa-kicker">Publication requirement</p><h2>Due date</h2>
          <div className="aa-timing">{timing || dueDate ? <><strong>{dateLabel(dueDate)}</strong><p>Publication window: {timing?.publicationWindow ?? `Extended to ${dueDate}`}</p></> :
            <><strong>Unavailable</strong><p>No requirement date is recorded for this award. Confirm timing with Curacity; no replacement deadline has been inferred.</p></>}</div>
          <PublicationUrlForm key={record.id} collectLaunchDate url={record.publication?.url} recordedAt={record.publication?.recordedAt}
            blocked={blocked} onSubmit={submit} onCorrect={correctUrl ? url => correctUrl(record.id, url) : undefined}
            onSuccess={() => navigate("/content?tab=past")} />
        </div></aside>
      </div>}
  </main>;
}

export function FactualCheckDemo({ opportunity, showDraft = true }: { opportunity?: NonNullable<ReturnType<typeof opportunityFor>>; showDraft?: boolean }) {
  const [draft, setDraft] = useState("");
  const [checkedDraft, setCheckedDraft] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const checkTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (checkTimer.current) clearTimeout(checkTimer.current);
  }, []);
  const checkFacts = () => {
    if (!draft.trim() || checking) return;
    if (checkTimer.current) clearTimeout(checkTimer.current);
    setChecking(true);
    setCheckedDraft(null);
    checkTimer.current = setTimeout(() => {
      setCheckedDraft(draft);
      setChecking(false);
      checkTimer.current = null;
    }, 450);
  };
  const clearDraft = () => {
    if (checkTimer.current) clearTimeout(checkTimer.current);
    checkTimer.current = null;
    setDraft("");
    setCheckedDraft(null);
    setChecking(false);
  };
  const findings = checkedDraft === null ? [] : (() => {
    const names = checkedDraft.match(/\b[A-Z][A-Za-z0-9’'-]*(?:\s+[A-Z][A-Za-z0-9’'-]*){0,3}\b/g) ?? [];
    const dates = checkedDraft.match(/\b(?:\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|\d{4}|(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2}(?:,\s*\d{4})?)\b/gi) ?? [];
    const numbers = checkedDraft.match(/\b\d+(?:[,.]\d+)*(?:%|[-–]\d+)?\b/g) ?? [];
    const candidates = [...new Set([...names, ...dates, ...numbers])].filter(value => value.length > 1);
    const excerpts = candidates.length ? candidates.slice(0, 5) : [checkedDraft.trim().replace(/\s+/g, " ").slice(0, 150)];
    return excerpts;
  })();
  return <section className="aa-factual" aria-labelledby="aa-factual-title">
    <p className="aa-kicker">Optional</p><h2 id="aa-factual-title">Check factual accuracy of your draft</h2>
    {showDraft && <>
      <label htmlFor="aa-draft">Optional private draft text</label>
      <textarea id="aa-draft" value={draft} onChange={event => {
        if (checkTimer.current) clearTimeout(checkTimer.current);
        checkTimer.current = null;
        setDraft(event.target.value);
        setCheckedDraft(null);
        setChecking(false);
      }} placeholder="Paste draft text to identify details worth confirming." />
      <div className="aa-factual-actions">
        <button className="aa-action" type="button" onClick={checkFacts} disabled={!draft.trim() || checking}>
          {checking ? "Checking…" : "Check facts"}
        </button>
        {draft && <button className="aa-secondary" type="button" onClick={clearDraft}>Clear</button>}
      </div>
    </>}
    {checking && <p className="aa-factual-status" role="status">Reviewing details in your draft…</p>}
    {checkedDraft !== null && <div className="aa-factual-results" aria-live="polite">
      <h3>Details to confirm</h3>
      <p>These are items to verify against reliable references; they have not been confirmed as true or false.</p>
      <ul>{findings.map((item, index) => <li key={`${item}-${index}`}><span>“{item}”</span><span>Confirm this name, date, number, or detail.</span></li>)}</ul>
      {opportunity?.source && <div className="aa-factual-reference">
        <strong>Available hotel reference</strong>
        <p>{opportunity.source.title} can be consulted for hotel details; it does not verify the draft as a whole.</p>
        <a className="aa-source" href={opportunity.source.url} target="_blank" rel="noopener noreferrer">Review hotel reference</a>
      </div>}
    </div>}
  </section>;
}
