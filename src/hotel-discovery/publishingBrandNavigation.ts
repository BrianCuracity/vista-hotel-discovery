/** A brand switch clears offer-specific context, not the reader's workspace. */
export function publishingBrandPath(pathname: string, search: string, brandId: string): string {
  const previous = new URLSearchParams(search);
  const next = new URLSearchParams({ brand: brandId });
  if (pathname === "/interested" || pathname === "/profile") return `${pathname}?${next}`;
  if (pathname === "/content" || pathname.startsWith("/content/")) {
    const tab = previous.get("tab");
    if (tab === "past" || tab === "in-progress") next.set("tab", tab);
    return `/content?${next}`;
  }
  next.set("browse", previous.get("browse") === "combo" ? "combo" : "hotels");
  return `/?${next}`;
}
