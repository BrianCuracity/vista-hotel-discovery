import { expect, test } from "@playwright/test";

const preview = "/__mockup/preview/curated-results/";

test("curated design: direct entry, independent interest, hotel-wide saving, optional AND filters", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(`${preview}Curated`);
  const cards = page.locator(".cr-card");
  await expect(cards).toHaveCount(4);
  await expect(page.getByText(/Fixed calendar windows, 2–3 weeks/)).toBeVisible();
  await expect(page.getByText(/Whether timing should instead/)).toBeVisible();
  const mercer = cards.filter({ has: page.getByRole("heading", { name: "The Mercer House", exact: true }) });
  await expect(mercer).toHaveCount(2);
  await expect(mercer.nth(0).locator(".cr-claim-date")).not.toHaveText(await mercer.nth(1).locator(".cr-claim-date").innerText());
  await expect(mercer.nth(0).locator(".cr-pub-date")).not.toHaveText(await mercer.nth(1).locator(".cr-pub-date").innerText());
  await mercer.first().getByRole("button", { name: "Save The Mercer House for later" }).click();
  await expect(mercer.locator(".cr-save[aria-pressed=true]")).toHaveCount(2);
  await mercer.first().getByRole("button", { name: "Claim interest" }).click();
  await expect(mercer.first().locator(".cr-interest")).toHaveAttribute("aria-pressed", "true");
  await expect(mercer.nth(1).locator(".cr-interest")).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByRole("status")).toContainText("only a prototype signal");
  await mercer.first().getByRole("button", { name: "Interest noted" }).click();
  await expect(mercer.first().locator(".cr-interest")).toHaveAttribute("aria-pressed", "false");
  await expect(mercer.first().locator(".cr-save")).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("combobox", { name: "Filter by topic" }).selectOption("architecture");
  await expect(cards).toHaveCount(1);
  await page.getByRole("combobox", { name: "Filter by destination" }).selectOption("Big Sur");
  await expect(cards).toHaveCount(0);
  await page.getByRole("button", { name: "Show all opportunities" }).click();
  await expect(cards).toHaveCount(4);
  expect(await page.evaluate(() => Object.keys(localStorage).filter((key) => /curacity/.test(key)))).toEqual([]);
  await page.reload();
  await expect(page.locator(".cr-save[aria-pressed=true]")).toHaveCount(0);
  await expect(page.locator(".cr-interest[aria-pressed=true]")).toHaveCount(0);
  expect(errors).toEqual([]);
});

for (const width of [320, 375, 390, 768, 1280]) {
  test(`curated design is readable and has no overflow at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`${preview}Curated`);
    await expect(page.locator(".cr-card")).toHaveCount(4);
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    for (const timing of await page.locator(".cr-timing").all()) {
      await timing.scrollIntoViewIfNeeded();
      await expect(timing).toBeVisible();
      expect(await timing.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
      expect(await timing.locator("strong").first().evaluate((element) => parseFloat(getComputedStyle(element).fontSize))).toBeGreaterThanOrEqual(14);
    }
    for (const image of await page.locator(".cr-image-frame img").all()) {
      await image.scrollIntoViewIfNeeded();
      await expect.poll(() => image.evaluate((element) => (element as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    }
    await page.getByRole("combobox", { name: "Filter by topic" }).focus();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("combobox", { name: "Filter by destination" })).toBeFocused();
  });
}

test("extracted reference mounts actual result cards with sandbox-only navigation", async ({ page }) => {
  await page.goto(`${preview}Reference`);
  await expect(page.locator(".hd-result")).toHaveCount(3);
  await page.getByRole("button", { name: "View hotel ↗" }).first().click();
  await expect(page.getByText("Reference only · navigation stays in this extracted snapshot.")).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`${preview}Reference$`));
});
