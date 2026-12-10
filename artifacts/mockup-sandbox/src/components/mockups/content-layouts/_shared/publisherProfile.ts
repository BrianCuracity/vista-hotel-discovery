import { previewPublishers } from "./contentModel";

/** A local fixture replacing the app's browser profile lookup for this isolated preview. */
export function readPublisherProfile() {
  const publisher = previewPublishers.find((item) => item.id === "cnt");
  return publisher
    ? { publisher, error: "" }
    : { publisher: null, error: "The local preview publisher fixture is unavailable." };
}
