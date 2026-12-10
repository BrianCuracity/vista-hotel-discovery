import { useEffect, useMemo, useRef, useState } from "react";
import { destinations, hotels, hotelTopics, illustrativeNotice, topics, heroImage, type SearchCriteria } from "./catalog";
import { criteriaToParams, primaryAssociation, searchHotels } from "./search";
import { useDiscovery } from "./useDiscovery";
import { DestinationDoor, DiscoveryImage, Header, PhotoSaveButton, ResultCard, UniversalSearch } from "./DiscoveryComponents";
import SavedPage from "./SavedPage";
import { safeSavedReturn } from "./savedGroups";
import ContentPages from "./ContentWorkspaceRoutes";
import { readPublisherProfile } from "./publisherProfile";
import { publisherHotelHistory, type CoverageHistory } from "./contentModel";
import { activationPresentation } from "./activationPresentation";
import { useContentProjects } from "./useContentProjects";
import { CoverageFilter, CoverageNotice } from "./Coverage";
import CollectionFilterRail from "./CollectionFilterRail";
import { browseDestinations, filterCollection, regionFilters, topicCategoryFilters } from "./collectionFilters";
import { destinationContext, fallbackDestinationIds, geographies, geographyAncestors } from "./geography";
import DestinationOptions from "./DestinationOptions";
import DiscoveryBrowse from "./DiscoveryBrowse";
import CuratedPropertyDetail, { isCuratedHotel } from "./CuratedPropertyDetail";
import { CuratedInterestProvider } from "./CuratedInterest";
import { AwardedActivationsProvider, useAwardedActivations } from "./AwardedActivationsStore";
import AwardedActivationPages, { type LegacyActivationItem } from "./AwardedActivationPages";
import { activationCollections } from "./activationCollections";
import MissionControlPages from "./MissionControlPages";
import { MissionControlProvider, useMissionControl } from "./MissionControlStore";
import { activationManagementId, managementHotels } from "./missionControlModel";
import "./discovery.css";
import "./content.css";
import "./mission-control.css";
import { PlanningProvider } from "./PlanningStore";

let savePromptSeenWithoutSessionStorage = false;

export default function DiscoveryApp() {
  return <PlanningProvider><CuratedInterestProvider><AwardedActivationsProvider><MissionControlProvider><DiscoveryExperience /></MissionControlProvider></AwardedActivationsProvider></CuratedInterestProvider></PlanningProvider>;
}

function DiscoveryExperience() {
  const discovery = useDiscovery();
  const contentStore = useContentProjects();
  const awards = useAwardedActivations();
  const management = useMissionControl();
  const { route, criteria, results, savedIds, storageError, loading } = discovery;
  const [profile, setProfile] = useState(readPublisherProfile);
  useEffect(() => {
    const refresh = () => setProfile(readPublisherProfile());
    refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener("pageshow", refresh);
    window.addEventListener("storage", refresh);
    return () => { window.removeEventListener("focus", refresh); window.removeEventListener("pageshow", refresh); window.removeEventListener("storage", refresh); };
  }, [route.page, route.hotelId, route.draftId]);
  const history = useMemo(() => publisherHotelHistory(contentStore, profile.publisher?.id ?? null), [contentStore.state, contentStore.blocked, profile.publisher?.id]);
  const goSearch = (next: SearchCriteria) => discovery.runSearch(next);
  const topicName = topics.find((item) => item.id === criteria.topic)?.name;
  const destinationName = destinations.find((item) => item.id === criteria.destination)?.name;
  const awardedPage = route.page === "content" || route.page === "content-new" || route.page === "content-detail";
  const awardDetail = route.page === "content-detail" && (route.projectId?.startsWith("award-") ||
    awards.records.some(record => record.id === route.projectId));
  const legacy = activationCollections(contentStore.state.projects, contentStore.state.drafts, profile.publisher?.id ?? null);
  const legacyItems: LegacyActivationItem[] = [
    ...[...legacy.drafts, ...legacy.legacyIdeas].map(draft => {
      const override = management.state.overrides[activationManagementId("legacy", draft.id)];
      const base = activationPresentation(draft, draft.expectedDate);
      const replacedHotel = override?.hotelId ? managementHotels.find(hotel => hotel.id === override.hotelId) : undefined;
      return {
      id: draft.id, ...base, ...(override?.dueDate ? { dueDate: override.dueDate } : {}),
      ...(replacedHotel ? { hotels: replacedHotel.name, hotelTopicTitle: `${replacedHotel.name} · ${base.topic}`, city: replacedHotel.city, region: replacedHotel.region, country: replacedHotel.country, standout: undefined } : {}),
      status: draft.delivery ? "published" as const : "in-progress" as const,
      href: `/content/new?draft=${encodeURIComponent(draft.id)}`,
      url: draft.delivery?.url, date: draft.delivery?.recordedAt.slice(0, 10),
    }; }),
    ...[...legacy.active, ...legacy.published].map(project => {
      const override = management.state.overrides[activationManagementId("legacy", project.id)];
      const base = activationPresentation(project.publication ?? project, project.expectedDate);
      const replacedHotel = override?.hotelId ? managementHotels.find(hotel => hotel.id === override.hotelId) : undefined;
      return {
      id: project.id, ...base, ...(override?.dueDate ? { dueDate: override.dueDate } : {}),
      ...(replacedHotel ? { hotels: replacedHotel.name, hotelTopicTitle: `${replacedHotel.name} · ${base.topic}`, city: replacedHotel.city, region: replacedHotel.region, country: replacedHotel.country, standout: undefined } : {}),
      status: project.status === "finished" || project.delivery ? "published" as const : "in-progress" as const,
      href: `/content/${encodeURIComponent(project.id)}`, url: project.delivery?.url ?? project.publication?.url,
      date: project.publication?.actualDate ?? project.delivery?.recordedAt.slice(0, 10),
    }; }),
  ];

  const content = () => {
    if (route.page === "interested") return <>
      {contentStore.error && <p className="hd-storage-alert" role="alert">{contentStore.error} Earlier content records are unavailable; they have not been changed.</p>}
      <AwardedActivationPages navigate={discovery.navigate} legacyItems={legacyItems} selectedTab="in-progress" />
    </>;
    if (route.page === "mission-control") return <MissionControlPages activationId={route.projectId} navigate={discovery.navigate} />;
    if (route.page === "home" || (route.page === "discover" && !window.location.search)) return <DiscoveryBrowse navigate={discovery.navigate} />;
    if (route.page === "discovery-reference") return <Home onSearch={goSearch} navigate={discovery.navigate} />;
    if (route.page === "discover") return <ResultsPage
      criteria={criteria}
      results={results}
      history={history}
      hideCovered={discovery.hideCovered}
      setHideCovered={discovery.setHideCovered}
      loading={loading}
      savedIds={savedIds}
      onSave={discovery.toggleSave}
      onSearch={goSearch}
      onOpen={discovery.navigate}
      onFilter={discovery.updateFilters}
      navigate={discovery.navigate}
      topicName={topicName}
      destinationName={destinationName}
    />;
    if (route.page === "topics") return <CollectionPage
      key="topics"
      kind="topics"
      title="Find your point of view."
      intro="Exceptional stays reveal themselves through the details: a kitchen with a point of view, a restorative ritual, a remarkable building."
      navigate={discovery.navigate}
      onSearch={goSearch}
    />;
    if (route.page === "destinations") return <CollectionPage
      key="destinations"
      kind="destinations"
      title="Let place lead."
      intro="Browse cities, coastlines, wine country and wider regions through the independent hotels that give each a sense of character."
      navigate={discovery.navigate}
      onSearch={goSearch}
    />;
    if (route.page === "hotel" && isCuratedHotel(route.hotelId)) return <CuratedPropertyDetail key={`${route.hotelId}:${window.location.search}`} hotelId={route.hotelId} navigate={discovery.navigate} />;
    if (route.page === "hotel") return <HotelDetail
      key={route.hotelId}
      hotelId={route.hotelId}
      saved={route.hotelId ? savedIds.includes(route.hotelId) : false}
      savedIds={savedIds}
      onSave={discovery.toggleSave}
      navigate={discovery.navigate}
      criteria={criteria}
      hideCovered={discovery.hideCovered}
      history={history}
    />;
    if (route.page === "saved") return <SavedPage savedIds={savedIds} history={history} onSave={discovery.toggleSave} navigate={discovery.navigate} replace={discovery.replace} />;
    if (route.page === "profile") return <ProfilePage />;
    if (route.page === "content" || (route.page === "content-new" && !route.draftId) ||
        awardDetail) return <>
      {contentStore.error && <p className="hd-storage-alert" role="alert">{contentStore.error} Earlier content records are unavailable; they have not been changed.</p>}
      <AwardedActivationPages navigate={discovery.navigate}
        activationId={route.page === "content-detail" ? route.projectId : undefined}
        entry={route.page === "content-new"} legacyItems={legacyItems} selectedTab={route.activationTab} />
    </>;
    if (route.page === "content-new" || route.page === "content-detail") return <ContentPages
      page={route.page}
      store={contentStore}
      projectId={route.projectId}
      draftId={route.draftId}
      navigate={discovery.navigate}
    />;
    return <NotFound navigate={discovery.navigate} />;
  };

  return <div className="hd-app">
      <Header navigate={discovery.navigate} admin={route.page === "mission-control"} />
    {storageError && <div className="hd-storage-alert" role="alert">{storageError}</div>}
    {contentStore.error && route.page !== "content" && route.page !== "content-new" && route.page !== "content-detail" && <div className="hd-storage-alert" role="alert">{contentStore.error}</div>}
    {profile.error && <div className="hd-storage-alert" role="alert">{profile.error} Coverage history cannot be checked.</div>}
    {content()}
    {!awardedPage && route.page !== "home" && route.page !== "interested" && !(route.page === "hotel" && isCuratedHotel(route.hotelId)) && !(route.page === "discover" && !window.location.search) && <footer className="hd-shell hd-notice">{illustrativeNotice}</footer>}
  </div>;
}

function Home({ onSearch, navigate }: { onSearch: (criteria: SearchCriteria) => void; navigate: (path: string) => void }) {
  const topicDoors = topics.slice(0, 6);
  const destinationDoors = browseDestinations(destinations).slice(0, 6);
  return <main>
    <section className="hd-hero">
      <div className="hd-hero-inner">
        <p className="hd-eyebrow">A field guide to exceptional stays</p>
        <h1>Discover a <em>topic</em> for your next hotel story</h1>
        <p className="hd-hero-copy">Explore topics worth covering and the hotels that bring them to life. Start with an interest or a destination.</p>
        <UniversalSearch onSearch={onSearch} />
      </div>
    </section>
    <section className="hd-shell hd-doors" aria-label="Choose how to explore">
      <button className="hd-door" onClick={() => navigate("/topics")}>
        <DiscoveryImage src={topics[0]?.image ?? heroImage} alt="Illustrative hotel dining experience" />
        <span className="hd-door-copy"><span className="hd-door-kicker">01 / Topic</span><h2>Explore by topic</h2><p>Find hotels through dining, wellness, architecture, and adventure.</p><span className="hd-door-action">Browse topics <span aria-hidden="true">↗</span></span></span>
        <span className="hd-door-arrow" aria-hidden="true">↗</span>
      </button>
      <button className="hd-door" onClick={() => navigate("/destinations")}>
        <DiscoveryImage src={destinations[0]?.image ?? heroImage} alt="Illustrative destination landscape" />
        <span className="hd-door-copy"><span className="hd-door-kicker">02 / Place</span><h2>Explore by destination</h2><p>Discover hotels across cities, regions, and countries.</p><span className="hd-door-action">Browse destinations <span aria-hidden="true">↗</span></span></span>
        <span className="hd-door-arrow" aria-hidden="true">↗</span>
      </button>
    </section>
    <section className="hd-shell hd-section">
      <div className="hd-section-head">
        <div><p className="hd-eyebrow">A closer look</p><h2>Explore by topic</h2></div>
        <p>Distinctive details make a stay.</p>
      </div>
      <div className="hd-discovery-grid">
        {topicDoors.map((topic) => <button className="hd-collection-card" key={topic.id} onClick={() => onSearch({ topic: topic.id })}>
          <DiscoveryImage src={topic.image} alt={`Illustrative ${topic.name} hotel experience`} />
          <span className="hd-collection-copy"><h2>{topic.name}</h2><p>{topic.description}</p></span>
        </button>)}
      </div>
    </section>
    <section className="hd-shell hd-section">
      <div className="hd-section-head">
        <div><p className="hd-eyebrow">Places with character</p><h2>Explore by destination</h2></div>
        <p>From a single city to a whole coast.</p>
      </div>
      <div className="hd-discovery-grid">
        {destinationDoors.map((destination) => <DestinationDoor key={destination.id} destination={destination} onClick={() => onSearch({ destination: destination.id })} />)}
      </div>
    </section>
  </main>;
}

function historyFilterParams(hideCovered: boolean) {
  const params = new URLSearchParams();
  if (hideCovered) params.set("hideCovered", "1");
  const value = params.toString();
  return value ? `&${value}` : "";
}

function filteredByHistory<T extends { hotel: { id: string } }>(results: T[], history: CoverageHistory, hideCovered: boolean) {
  if (!history.available || !hideCovered) return results;
  return results.filter(({ hotel }) => {
    const entry = history.byHotel[hotel.id];
    return !entry?.published.length && !entry?.active.length;
  });
}

function ResultsPage({ criteria, results, history, hideCovered, setHideCovered, loading, savedIds, onSave, onOpen, onFilter, onSearch, navigate, topicName, destinationName }: {
  criteria: SearchCriteria;
  results: ReturnType<typeof searchHotels>;
  history: CoverageHistory; hideCovered: boolean; setHideCovered: (checked: boolean) => void;
  loading: boolean;
  savedIds: string[];
  onSave: (id: string) => void;
  onOpen: (path: string) => void;
  onFilter: (changes: Partial<SearchCriteria>) => void;
  onSearch: (criteria: SearchCriteria) => void;
  navigate: (path: string) => void;
  topicName?: string;
  destinationName?: string;
}) {
  const title = [topicName, destinationName].filter(Boolean).join(" in ") || (criteria.hotelId ? hotels.find((hotel) => hotel.id === criteria.hotelId)?.name : "") || criteria.query || "Discover exceptional hotels";
  const visible = filteredByHistory(results, history, hideCovered);
  const activeHistoryFilter = history.available && hideCovered;
  const filterQuery = historyFilterParams(hideCovered);
  return <main className="hd-shell">
    <header className="hd-page-head">
      <button className="hd-breadcrumb" onClick={() => navigate("/")}>← Back to discovery</button>
      <p className="hd-eyebrow">The Curacity field guide</p>
      <h1>{title}</h1>
      {criteria.destination && <div className="hd-result-destination-context">
        <span>{destinationContext(criteria.destination) || "Destination"}</span>
        {geographies.some((place) => place.id === criteria.destination && ["region", "country", "territory", "state"].includes(place.kind)) &&
          <button className="hd-text-link" onClick={() => navigate(`/destinations?within=${encodeURIComponent(criteria.destination!)}`)}>Browse places within {destinationName ?? criteria.destination}</button>}
      </div>}
    </header>
    <div className="hd-results-search"><UniversalSearch onSearch={onSearch} initialValue={[topicName, destinationName].filter(Boolean).join(" in ") || criteria.query || (criteria.hotelId ? title : "")} /></div>
    <div className="hd-filterbar" aria-label="Refine your search">
      <span className="hd-filter-label">Refine</span>
      <select className="hd-filter-select" aria-label="Filter by topic" value={criteria.topic ?? ""} onChange={(event) => onFilter({ topic: event.target.value || undefined })}>
        <option value="">All topics</option>
        {criteria.topic && !topics.some((topic) => topic.id === criteria.topic) && <option value={criteria.topic}>{criteria.topic}</option>}
        {topics.map((topic) => <option key={topic.id} value={topic.id}>{topic.name}</option>)}
      </select>
      {criteria.topic && <button className="hd-filter-clear" onClick={() => onFilter({ topic: undefined })}>Clear topic ×</button>}
      <DestinationOptions className="hd-filter-select" value={criteria.destination ?? ""} onChange={(destination) => onFilter({ destination: destination || undefined })} />
      {criteria.destination && <button className="hd-filter-clear" onClick={() => onFilter({ destination: undefined })}>Clear destination ×</button>}
      {criteria.hotelId && <button className="hd-filter-clear" onClick={() => onFilter({ hotelId: undefined })}>Clear hotel search ×</button>}
      {criteria.query && <button className="hd-filter-clear" onClick={() => onFilter({ query: undefined })}>Clear text search ×</button>}
      <CoverageFilter checked={hideCovered} onChange={setHideCovered} unavailable={!history.available} />
    </div>
    <div className="hd-results-meta" role="status" aria-live="polite"><strong>{loading ? "Finding stays…" : `${visible.length} ${visible.length === 1 ? "hotel" : "hotels"} to explore${activeHistoryFilter ? ` · ${results.length - visible.length} hidden` : ""}`}</strong><span>Editorial discovery · no booking listings</span></div>
    {loading ? <div className="hd-skeleton-grid" aria-label="Loading hotels">{[0, 1, 2, 3].map((item) => <div className="hd-skeleton" key={item} />)}</div> : visible.length ? (
      <div className="hd-results">
        {visible.map((result) => <ResultCard key={result.hotel.id} result={result} history={history} saved={savedIds.includes(result.hotel.id)} onSave={() => onSave(result.hotel.id)} onOpen={() => onOpen(`/hotels/${result.hotel.id}?${criteriaToParams(criteria)}${filterQuery}`)} />)}
      </div>
    ) : <div className="hd-empty">
      <span className="hd-empty-mark" aria-hidden="true">＋</span>
      <h2>No hotels on this trail yet.</h2>
      <p>Try clearing one of the filters, or explore another topic or destination. Your remaining filter will stay in place.</p>
      {history.available && hideCovered && <button className="hd-secondary-button" onClick={() => setHideCovered(false)}>Show all hotels</button>}
      <button className="hd-primary-button" onClick={() => navigate("/topics")}>Browse topics</button>
    </div>}
  </main>;
}

function CollectionPage({ kind, title, intro, navigate, onSearch }: {
  kind: "topics" | "destinations";
  title: string;
  intro: string;
  navigate: (path: string) => void;
  onSearch: (criteria: SearchCriteria) => void;
}) {
  const isTopic = kind === "topics";
  const browseParams = new URLSearchParams(window.location.search);
  const requestedWithin = kind === "destinations" ? browseParams.get("within") ?? "" : "";
  const initialWithin = destinations.some((place) => place.id === requestedWithin) && geographies.some((place) => place.id === requestedWithin && ["region", "country", "territory", "state"].includes(place.kind)) ? requestedWithin : "";
  const initialAncestors = geographyAncestors(initialWithin);
  const initialRegion = regionFilters.find((filter) => initialAncestors.some((place) => place.id === filter.id))?.id
    ?? regionFilters.find((filter) => filter.id === browseParams.get("region"))?.id ?? "";
  const [selectedFilter, setSelectedFilter] = useState(initialRegion);
  const [parentId, setParentId] = useState(() => geographies.some((place) => place.id === initialWithin) ? initialWithin : "");
  useEffect(() => {
    if (isTopic) return;
    setSelectedFilter(initialRegion);
    setParentId(initialWithin);
  }, [isTopic, initialRegion, initialWithin]);
  const filters = isTopic ? topicCategoryFilters : regionFilters;
  const visibleTopics = filterCollection(topics, filters, selectedFilter);
  const visibleDestinations = browseDestinations(destinations, selectedFilter, parentId);
  const parent = geographies.find((place) => place.id === parentId);
  const selectedLabel = filters.find((filter) => filter.id === selectedFilter)?.label;
  const collectionHeading = isTopic
    ? selectedLabel ?? "Featured topics"
    : parent ? `Destinations in ${parent.name}`
    : selectedLabel ? `Destinations in ${selectedLabel}` : "Featured destinations";
  const parentChoices = geographies.filter((place) =>
    fallbackDestinationIds.includes(place.id as typeof fallbackDestinationIds[number]) || place.id === "california"
  ).filter((place) => !selectedFilter || geographyAncestors(place.id).some((ancestor) => ancestor.id === selectedFilter));
  const setRegion = (id: string) => {
    setSelectedFilter(id);
    setParentId("");
    if (!isTopic) navigate(id ? `/destinations?region=${encodeURIComponent(id)}` : "/destinations");
  };
  const chooseParent = (id: string) => {
    setParentId(id);
    const region = regionFilters.find((filter) => geographyAncestors(id).some((place) => place.id === filter.id));
    if (region) setSelectedFilter(region.id);
    const params = new URLSearchParams();
    if (region?.id || selectedFilter) params.set("region", region?.id ?? selectedFilter);
    if (id) params.set("within", id);
    navigate(`/destinations${params.size ? `?${params}` : ""}`);
  };
  return <main className="hd-shell">
    <header className="hd-page-head">
      <button className="hd-breadcrumb" onClick={() => navigate("/")}>← Back to discovery</button>
      <p className="hd-eyebrow">{isTopic ? "Choose a lens" : "Choose a place"}</p>
      <h1>{title}</h1><p>{intro}</p>
    </header>
    <div className="hd-collection-layout">
      <CollectionFilterRail
        title={isTopic ? "Explore by category" : "Explore by region"}
        allLabel={isTopic ? "All topics" : "All destinations"}
        filters={filters}
        selectedId={selectedFilter}
        onSelect={setRegion}
      />
      {!isTopic && <section className="hd-destination-browse" aria-label="Browse within a destination">
        <label htmlFor="hd-browse-within">Browse within</label>
        <select id="hd-browse-within" className="hd-filter-select" value={parentId} onChange={(event) => chooseParent(event.target.value)}>
          <option value="">All places</option>
           {parent && !parentChoices.some((place) => place.id === parentId) && <option value={parentId}>{parent.name}</option>}
          {parentChoices.map((place) => <option value={place.id} key={place.id}>{place.name}</option>)}
        </select>
        {parent && <div className="hd-destination-parent">
          <p><strong>{parent.name}</strong><span>{destinationContext(parent.id)}</span></p>
          <button className="hd-text-link" onClick={() => onSearch({ destination: parent.id })}>Search all {parent.name}</button>
           <button className="hd-filter-clear" onClick={() => chooseParent("")}>Back to {selectedFilter ? regionFilters.find((filter) => filter.id === selectedFilter)?.label : "all places"} ×</button>
        </div>}
      </section>}
    <div className="hd-collection" id="discovery-collection" role="region" aria-labelledby="discovery-collection-heading">
      <h2 className="hd-collection-heading" id="discovery-collection-heading">{collectionHeading}</h2>
      {isTopic ? visibleTopics.map((topic) => <button className="hd-collection-card" key={topic.id} onClick={() => onSearch({ topic: topic.id })}>
        <DiscoveryImage src={topic.image} alt={`Illustrative ${topic.name} experience`} />
        <span className="hd-collection-copy"><h2>{topic.name}</h2><p>{topic.description}</p></span>
      </button>) : visibleDestinations.map((destination) => <DestinationDoor key={destination.id} destination={destination} onClick={() => onSearch({ destination: destination.id })} />)}
    </div>
    </div>
  </main>;
}

function HotelDetail({ hotelId, saved, savedIds, onSave, navigate, criteria, history, hideCovered }: { hotelId?: string; saved: boolean; savedIds: string[]; onSave: (id: string) => void; navigate: (path: string) => void; criteria: SearchCriteria; history: CoverageHistory; hideCovered: boolean }) {
  const hotel = hotels.find((item) => item.id === hotelId);
  const associations = useMemo(() => hotel ? hotelTopics.filter((association) => association.hotelId === hotel.id).map((association) => ({ association, topic: topics.find((item) => item.id === association.topicId) })).filter((item): item is { association: typeof hotelTopics[number]; topic: typeof topics[number] } => Boolean(item.topic)).sort((a, b) => b.association.relevanceScore - a.association.relevanceScore) : [], [hotel]);
  const requestedAssociation = criteria.topic ? associations.find(({ association }) => association.topicId === criteria.topic) : undefined;
  const leadAssociation = requestedAssociation ?? (!criteria.topic ? associations[0] : undefined);
  const otherAssociations = useMemo(() => associations.filter((item) => item !== leadAssociation), [associations, leadAssociation]);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [saveStatus, setSaveStatus] = useState("");
  const dialogRef = useRef<HTMLDivElement>(null);
  const keepExploringRef = useRef<HTMLButtonElement>(null);
  const saveButtonRef = useRef<HTMLButtonElement>(null);
  const relatedResults = useMemo(() => {
    if (!hotel) return [];
    const { topic, destination } = criteria;
    if (topic || destination) {
      return filteredByHistory(searchHotels({ topic, destination }).filter((result) => result.hotel.id !== hotel.id), history, hideCovered);
    }
    const sharedTopics = new Set(hotelTopics.filter((item) => item.hotelId === hotel.id).map((item) => item.topicId));
    const sharedDestinations = new Set(hotel.destinationIds);
    return filteredByHistory(searchHotels({}).filter((result) => result.hotel.id !== hotel.id && (
      hotelTopics.some((association) => association.hotelId === result.hotel.id && sharedTopics.has(association.topicId))
      || result.hotel.destinationIds.some((id) => sharedDestinations.has(id))
    )), history, hideCovered);
  }, [hotel, criteria.topic, criteria.destination, history, hideCovered]);
  useEffect(() => {
    if (!saveDialogOpen) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const main = dialogRef.current?.closest("main");
    const background = [...Array.from(main?.children ?? []), ...Array.from(document.querySelectorAll(".hd-header, .hd-notice, .hd-storage-alert"))]
      .filter((element): element is HTMLElement => element instanceof HTMLElement && !element.contains(dialogRef.current));
    const oldInert = background.map((element) => element.inert);
    background.forEach((element) => { element.inert = true; });
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    keepExploringRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setSaveDialogOpen(false);
      }
      if (event.key !== "Tab") return;
      const focusable = dialogRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])');
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!dialogRef.current?.contains(document.activeElement)) {
        event.preventDefault();
        first.focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      background.forEach((element, index) => { element.inert = oldInert[index]; });
      document.body.style.overflow = oldOverflow;
      previousFocus?.focus();
    };
  }, [saveDialogOpen]);

  if (!hotel) return <NotFound navigate={navigate} />;
  const selectedAssociation = leadAssociation ? primaryAssociation(hotel.id, leadAssociation.association.topicId) : undefined;
  const requestedTopicName = criteria.topic ? topics.find((topic) => topic.id === criteria.topic)?.name ?? criteria.topic : undefined;
  const location = [hotel.city, hotel.region, hotel.country].filter((part, index, all) => part && all.indexOf(part) === index).join(", ");
  const filterQuery = historyFilterParams(hideCovered);
  const savedReturn = safeSavedReturn(new URLSearchParams(window.location.search).get("savedReturn"));
  const relatedQuery = new URLSearchParams(criteriaToParams({ topic: criteria.topic, destination: criteria.destination }));
  if (hideCovered) relatedQuery.set("hideCovered", "1");
  if (savedReturn) relatedQuery.set("savedReturn", savedReturn);
  const relatedParams = relatedQuery.toString();

  const toggleHotelSave = () => {
    if (saved) {
      onSave(hotel.id);
      setSaveStatus("Hotel removed from your saved list.");
      return;
    }
    onSave(hotel.id);
    setSaveStatus("Hotel saved for later.");
    let firstSaveThisSession = true;
    try {
      firstSaveThisSession = sessionStorage.getItem("curacity:first-pdp-save-seen") !== "yes";
      if (firstSaveThisSession) sessionStorage.setItem("curacity:first-pdp-save-seen", "yes");
    } catch {
      firstSaveThisSession = !savePromptSeenWithoutSessionStorage;
      savePromptSeenWithoutSessionStorage = true;
    }
    if (firstSaveThisSession) setSaveDialogOpen(true);
  };
  return <main className="hd-shell">
      <button className="hd-breadcrumb" onClick={() => navigate(savedReturn ?? `/discover?${criteriaToParams(criteria)}${filterQuery}`)}>{savedReturn ? "← Back to Saved Hotels" : "← Back to hotels"}</button>
    <section className="hd-hotel-photo" aria-label={`Illustrative imagery for ${hotel.name}`}>
      <DiscoveryImage src={selectedAssociation?.featuredImage ?? hotel.primaryImage} alt={`Illustrative image representing ${hotel.name}; not a photograph of an actual property`} fallbackLabel="Illustrative hotel image unavailable" />
      <PhotoSaveButton buttonRef={saveButtonRef} className="hd-save-primary hd-hotel-photo-save" hotelName={hotel.name} saved={saved} onSave={toggleHotelSave} />
      <p className="hd-photo-caption">Illustrative photography · not a depiction of this fictional property</p>
    </section>
    <section className="hd-hotel-facts">
      <div className="hd-hotel-heading">
        <p className="hd-eyebrow">Fictional hotel concept</p>
        <h1>{hotel.name}</h1>
        <p className="hd-hotel-location">{location}</p>
        <CoverageNotice history={history} hotelId={hotel.id} />
      </div>
      {leadAssociation ? <section className="hd-lead-topic" aria-labelledby="lead-topic-title">
        <p className="hd-eyebrow">{requestedAssociation ? "Chosen topic" : "Featured topic"}</p>
        <h2 id="lead-topic-title">Why this hotel stands out for {leadAssociation.topic.name}</h2>
        <article className="hd-fact hd-fact-lead" id={`hotel-topic-${leadAssociation.association.topicId}`}>
          <div className="hd-fact-copy">
            <p className="hd-fact-topic">{leadAssociation.topic.name} · {requestedAssociation ? "chosen association" : "featured association"}</p>
            <p><strong>“{leadAssociation.association.differentiatingFact}”</strong></p>
            <p className="hd-source">{leadAssociation.association.source.label} · {leadAssociation.association.source.note} · Synthetic catalog fixture; not verified.</p>
          </div>
        </article>
      </section> : criteria.topic ? <section className="hd-lead-topic hd-lead-topic-unavailable" aria-labelledby="lead-topic-title">
        <p className="hd-eyebrow">Chosen topic</p>
        <h2 id="lead-topic-title">No recorded association for {requestedTopicName}</h2>
        <p className="hd-topic-unavailable">This hotel has no recorded association for the requested topic. Any topics listed below are separate editorial angles, not evidence for {requestedTopicName}.</p>
      </section> : null}
      <section className="hd-property-facts" aria-labelledby="property-facts-title">
        <div className="hd-property-facts-head"><p className="hd-eyebrow">Hotel facts</p><h2 id="property-facts-title">At a glance</h2><p>Fictional catalog fixture · synthetic details, not independently verified.</p></div>
        <dl className="hd-property-facts-grid">
          <div><dt>Location</dt><dd>{location}</dd></div>
          <div><dt>Property type</dt><dd>{hotel.facts.propertyType}</dd></div>
          <div><dt>Rooms</dt><dd>{hotel.facts.roomCount}</dd></div>
          <div><dt>Check-in</dt><dd>{hotel.facts.checkIn}</dd></div>
          <div><dt>Check-out</dt><dd>{hotel.facts.checkOut}</dd></div>
          <div className="hd-property-amenities"><dt>Amenities</dt><dd>{hotel.facts.amenities.join(" · ")}</dd></div>
        </dl>
      </section>
      <article className="hd-hotel-overview">
        <p className="hd-eyebrow">Overview</p>
        <h2>About the hotel</h2>
        <p>{hotel.overview}</p>
        <p className="hd-synthetic-note">Synthetic catalog copy — an invented editorial prompt, not a verified description or claim.</p>
      </article>
      {associations.length > 0 && <section className="hd-hotel-distinction" aria-labelledby="hotel-distinction-title">
        <div className="hd-section-head">
          <div><p className="hd-eyebrow">Separate associations</p><h2 id="hotel-distinction-title">Other topics at this hotel</h2></div>
          <p>These are separate story angles for broader review, not supporting evidence for {leadAssociation?.topic.name ?? requestedTopicName ?? "a lead topic"}. All topic facts are synthetic editorial fixtures, not verified property claims.</p>
        </div>
        <nav className="hd-topic-jumps" aria-label="Associated hotel topics">
          <span>Explore other angles</span>
          {otherAssociations.map(({ association, topic }) => <a key={association.topicId} className="hd-topic-chip" href={`#hotel-topic-${association.topicId}`}>{topic.name}</a>)}
        </nav>
        <div className="hd-fact-list">
          {otherAssociations.map(({ association, topic }) => <article className="hd-fact hd-fact-other" id={`hotel-topic-${association.topicId}`} key={association.topicId}>
            <div className="hd-fact-copy"><p className="hd-fact-topic">Other topic · {topic.name}</p><h3>{topic.name}</h3><p><strong>“{association.differentiatingFact}”</strong></p><p className="hd-source">{association.source.label} · {association.source.note} · Synthetic catalog fixture; not verified.</p></div>
          </article>)}
          {!otherAssociations.length && <p className="hd-topic-unavailable">No other topic associations are recorded for this hotel.</p>}
        </div>
      </section>}
      <div className="hd-hotel-actions">
        <p className="hd-hotel-action-note">Saving only bookmarks this fictional hotel in your browser. It does not create a piece, start drafting, set a deadline, or make a reservation.</p>
        <p className="hd-save-status" role="status" aria-live="polite">{saveStatus}</p>
        {saved && !saveDialogOpen && <button className="hd-text-link hd-start-inline" onClick={() => navigate("/content")}>View My Activations</button>}
      </div>
    </section>
    <section className="hd-related-section" aria-labelledby="related-hotels-title">
      <div className="hd-section-head">
        <div><p className="hd-eyebrow">Follow the thread</p><h2 id="related-hotels-title">{criteria.topic || criteria.destination ? `Other hotels${criteria.topic ? ` for ${topics.find((topic) => topic.id === criteria.topic)?.name ?? criteria.topic}` : ""}${criteria.destination ? ` in ${destinations.find((destination) => destination.id === criteria.destination)?.name ?? criteria.destination}` : ""}` : "Relevant recommendations"}</h2></div>
        <p>{criteria.topic || criteria.destination ? "Respecting all selected discovery filters." : "Related by shared topics or destination."}</p>
      </div>
      {relatedResults.length ? <div className="hd-results">
         {relatedResults.slice(0, 4).map((result) => <ResultCard key={result.hotel.id} result={result} history={history} saved={savedIds.includes(result.hotel.id)} onSave={() => onSave(result.hotel.id)} onOpen={() => navigate(`/hotels/${result.hotel.id}${relatedParams ? `?${relatedParams}` : ""}`)} />)}
      </div> : <div className="hd-related-empty"><h3>No relevant recommendations yet.</h3><p>{criteria.topic || criteria.destination ? "No other fictional hotels match both selected filters. Clear or change a filter to broaden the results." : "There are no other catalog entries sharing this hotel's topics or destinations yet."}</p></div>}
    </section>
    {saveDialogOpen && <div className="hd-dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setSaveDialogOpen(false); }}>
      <div ref={dialogRef} className="hd-saved-dialog" role="dialog" aria-modal="true" aria-labelledby="saved-dialog-title" aria-describedby="saved-dialog-description">
        <p className="hd-eyebrow">Your field guide</p>
        <h2 id="saved-dialog-title">Saved</h2>
        <p id="saved-dialog-description"><strong>{hotel.name}</strong> is now in your saved hotels. Your bookmark is not a draft or reservation.</p>
        <div className="hd-dialog-actions">
          <button className="hd-primary-button" onClick={() => navigate("/content")}>View My Activations</button>
          <button ref={keepExploringRef} className="hd-dialog-secondary" onClick={() => setSaveDialogOpen(false)}>Keep exploring</button>
        </div>
      </div>
    </div>}
  </main>;
}

function ProfilePage() {
  return <main className="hd-shell">
    <header className="hd-page-head"><p className="hd-eyebrow">Account</p><h1>User Profile</h1></header>
    <section className="hd-profile-panel">
      <h2>Placeholder · outside project scope</h2>
      <p>User profile information and functionality are outside the scope of this project.</p>
      <p>The information and functionality available here will depend on the user’s role within their organization.</p>
    </section>
  </main>;
}

function NotFound({ navigate }: { navigate: (path: string) => void }) {
  return <main className="hd-shell"><div className="hd-empty"><h2>This page is off the itinerary.</h2><p>The page may have moved, or there may not be a hotel with that identifier.</p><button className="hd-primary-button" onClick={() => navigate("/")}>Return to discovery</button></div></main>;
}
