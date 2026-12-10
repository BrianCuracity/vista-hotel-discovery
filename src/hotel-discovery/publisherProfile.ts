import { previewPublishers } from "./contentModel.ts";

export const publisherProfileKey = "curacity-preview-publisher";

// Shares the reference experience's preview context. This is not authentication:
// its default publisher represents the demo profile, never a signed-in identity.
export function readPublisherProfile(storage?: Pick<Storage, "getItem">): {
  publisher: { id: string; name: string } | null;
  error: string;
} {
  try {
    const id = (storage ?? window.sessionStorage).getItem(publisherProfileKey);
    const publisher = id === null ? previewPublishers[0] : previewPublishers.find((item) => item.id === id);
    return publisher
      ? { publisher, error: "" }
      : { publisher: null, error: "The publisher profile is unavailable. Restore a valid publisher preview to access earlier records." };
  } catch {
    return { publisher: null, error: "The browser could not read your publisher profile. Earlier records are unavailable; their ownership has not been changed." };
  }
}
