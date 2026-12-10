import { activationCollections } from "./activationCollections";
import { validDate } from "./contentModel";
import { activationPresentation } from "./activationPresentation";
import { readPublisherProfile } from "./publisherProfile";
import type { useContentProjects } from "./useContentProjects";
import { recordLegacyDelivery, correctLegacyPublicationUrl } from "./activationDelivery";
import PublicationUrlForm from "./PublicationUrlForm";
import "./awarded-activations.css";
import { useMissionControl } from "./MissionControlStore";
import { activationManagementId } from "./missionControlModel";
import { managementHotels } from "./missionControlModel";

type Props = {
  store: ReturnType<typeof useContentProjects>;
  page: "content-new" | "content-detail";
  projectId?: string;
  draftId?: string;
  navigate: (path: string) => void;
};

const displayDate = (date: string) => new Intl.DateTimeFormat("en", {
  dateStyle: "medium", timeZone: "UTC",
}).format(new Date(`${date}T12:00:00Z`));

export default function LegacyContentRecord({ store, page, projectId, draftId, navigate }: Props) {
  const profile = readPublisherProfile();
  const management = useMissionControl();
  const publisherId = profile.publisher?.id;
  const collection = activationCollections(store.state.projects, store.state.drafts, publisherId ?? null);
  const id = page === "content-detail" ? projectId : draftId;
  const project = [...collection.active, ...collection.published].find(item => item.id === id);
  const piece = project ?? [...collection.drafts, ...collection.legacyIdeas].find(item => item.id === id);
  const originalPublication = project?.status === "finished" ? project.publication : undefined;
  const publishedUrl = originalPublication?.url ?? piece?.delivery?.url;
  const recordedAt = originalPublication ? undefined : piece?.delivery?.recordedAt;
  const isPublished = !!publishedUrl;
  const scope = originalPublication ?? piece;
  const rawPresentation = scope ? activationPresentation(scope, piece?.expectedDate) : undefined;
  const override = id ? management.state.overrides[activationManagementId("legacy", id)] : undefined;
  const reassignedHotel = override?.hotelId ? managementHotels.find(hotel => hotel.id === override.hotelId) : undefined;
  const presentation = rawPresentation ? {
    ...rawPresentation,
    ...(override?.dueDate ? { dueDate: override.dueDate } : {}),
    ...(reassignedHotel ? { hotels: reassignedHotel.name, hotelTopicTitle: `${reassignedHotel.name} · ${rawPresentation.topic}` } : {}),
  } : undefined;
  const dueDate = presentation?.dueDate;
  const error = profile.error || store.error;
  const returnPath = isPublished ? "/content?tab=past" : "/content?tab=in-progress";

  const savePublication = (url: string) => {
    if (!id || !publisherId) return false;
    return store.commit(state => recordLegacyDelivery(state, id, publisherId, url));
  };
  const correctUrl = (url: string) => {
    if (!id || !publisherId) return false;
    return store.commit(state => correctLegacyPublicationUrl(state, id, publisherId, url));
  };

  return <main className="aa-page">
    <button className="aa-back" onClick={() => navigate(returnPath)}>← My Activations</button>
    {error && <div className="aa-alert error" role="alert">{error}</div>}
    {!piece ? <header className="aa-head">
      <p className="aa-kicker">Activation unavailable</p><h1>This activation is unavailable.</h1>
      <p>It may not be stored in this browser or accessible to your publisher profile.</p>
    </header> : <article className="aa-detail-main aa-record">
      <div className="aa-detail-body">
        <p className="aa-kicker">Awarded work · publisher workspace</p>
        <span className={`aa-badge ${isPublished ? "published" : "progress"}`}>{isPublished ? "Published" : "In progress"}</span>
        <h1>{presentation?.hotels}<span className="aa-title-topic"> · {presentation?.topic}</span></h1>
        <p className="aa-due-date"><strong>Due date: {dueDate ? displayDate(dueDate) : "Not specified"}</strong></p>
        <h2>Activation details</h2>
        <p><strong>Hotel:</strong> {presentation?.hotels}</p>
        <p><strong>Topic:</strong> {presentation?.topic}</p>
        {originalPublication?.actualDate && validDate(originalPublication.actualDate) && <p>Published {displayDate(originalPublication.actualDate)}</p>}
        <section className="aa-legacy-publication" aria-label="Article publication">
          <PublicationUrlForm key={id} url={publishedUrl} recordedAt={recordedAt} blocked={store.blocked || !publisherId}
            onSubmit={savePublication} onCorrect={isPublished ? correctUrl : undefined}
            onSuccess={() => navigate("/content?tab=past")} />
        </section>
      </div>
    </article>}
  </main>;
}
