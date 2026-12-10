import { useMemo, useState } from "react";
import "./_group.css";
import ContentPages from "./_shared/ContentPages";
import { publisherHotelHistory, emptyContent } from "./_shared/contentModel";
import type { ContentState } from "./_shared/contentModel";
import { napaDestinationGuide } from "./_shared/fixtures";
import type { LocalContentStore } from "./_shared/localPreview";

export function Current() {
  const [state, setState] = useState<ContentState>(() => ({
    ...emptyContent(),
    projects: [napaDestinationGuide],
  }));
  const [error, setError] = useState("");
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [route, setRoute] = useState("/content/fixture-napa-destination-guide");

  const store: LocalContentStore = {
    state,
    error,
    blocked: false,
    commit: (change) => {
      try {
        setState(change(state));
        setError("");
        return true;
      } catch (issue) {
        setError(issue instanceof Error ? issue.message : "The local preview change could not be applied.");
        return false;
      }
    },
    refresh: () => ({ state, error, blocked: false, commit: store.commit, refresh: store.refresh }),
  };
  const history = useMemo(() => publisherHotelHistory(store, "cnt"), [state, error]);
  const projectId = route.split("/").filter(Boolean).at(-1);

  return <div className="content-layouts-group content-layout-current">
    <div className="hd-app">
      <ContentPages
        store={store}
        history={history}
        page={route === "/content" ? "content" : "content-detail"}
        projectId={projectId}
        replace={setRoute}
        savedIds={savedIds}
        onSave={(id) => setSavedIds((current) => current.includes(id) ? current.filter((saved) => saved !== id) : [...current, id])}
        navigate={setRoute}
      />
    </div>
  </div>;
}
