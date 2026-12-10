import type { Draft, Project } from "./contentModel.ts";

/** Missing profile means unavailable, never an all-publisher collection. */
export function activationCollections(projects: Project[], drafts: Draft[], publisherId: string | null) {
  const own = publisherId ? projects.filter((piece) => piece.publisherId === publisherId) : [];
  return {
    published: own.filter((piece) => piece.status === "finished").sort((a, b) =>
      (b.publication?.actualDate ?? "").localeCompare(a.publication?.actualDate ?? "") || a.id.localeCompare(b.id)),
    active: own.filter((piece) => piece.status !== "finished"),
    drafts: publisherId ? drafts.filter((piece) => piece.publisherId === publisherId) : [],
    // Preserve pre-profile ideas without pretending their ownership is known.
    legacyIdeas: publisherId ? drafts.filter((piece) => !piece.publisherId) : [],
  };
}
