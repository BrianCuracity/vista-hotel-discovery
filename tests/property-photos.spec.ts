import { test, expect } from "@playwright/test";

test("official property photos load in search results and all five detail tiles", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.clear();
    localStorage.setItem("curacity-mission-planning-v1", JSON.stringify({
      version: 1, revision: 1, hotelSetupVersion: 1, exampleTimelineVersion: 1,
      pastPublicationExamplesVersion: 1, sharedInterestExamplesVersion: 1,
      definitions: [], periods: [], slots: [],
    }));
  });
  const hotels = [
    ["Walker Hotel Greenwich Village", "walker-hotel-greenwich-village", "walker"],
    ["Aman New York", "aman-new-york", "aman"],
    ["Lotte New York Palace", "lotte-new-york-palace", "lotte"],
  ];
  for (const [hotel, id, prefix] of hotels) {
    await page.goto("/?browse=hotels&brand=luxury-columnist");
    const card = page.locator(".db-card").filter({ has: page.getByRole("heading", { name: hotel, exact: true }) });
    const image = card.locator("img");
    await expect(image).toHaveAttribute("src", new RegExp(`property-photos/${prefix}-1.webp`));
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
    await card.getByRole("link", { name: hotel, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`hotel=${id}`));
    const collage = page.getByRole("region", { name: `Property five-image collage for ${hotel}`, exact: true });
    await expect(collage.locator("img")).toHaveCount(5);
    for (const photo of await collage.locator("img").all()) {
      await photo.scrollIntoViewIfNeeded();
      await expect(photo).toHaveAttribute("alt", new RegExp(`^${hotel} —`));
      await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
    }
    await expect(collage).not.toContainText("Illustrative");
    await expect(page.locator(".db-collage-note a")).toHaveAttribute("href", /^https:\/\//);
    for (const width of [390, 768, 1440]) {
      await page.setViewportSize({ width, height: 960 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    }
  }
});
