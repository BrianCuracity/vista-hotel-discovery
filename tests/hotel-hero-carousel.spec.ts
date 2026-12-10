import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.getItem("hero-test-seeded")) return;
    localStorage.clear();
    localStorage.setItem("curacity-mission-planning-v1", JSON.stringify({
      version: 1, revision: 1, hotelSetupVersion: 1, exampleTimelineVersion: 1, pastPublicationExamplesVersion: 1,
      periods: [], slots: [], definitions: [
        ["wellness", "Wellness & Spa"], ["fine-dining", "Fine Dining"],
        ["architecture", "Architecture & Design"], ["adventure", "Adventure"],
      ].map(([id, name]) => ({ id, name, kind: "topic", description: "", relatedIds: [], retired: false, source: "Test fixture" })),
    }));
    localStorage.setItem("curacity-awarded-activations-v1", JSON.stringify({ version: 1, articles: [] }));
    localStorage.setItem("hero-test-seeded", "true");
  });
});

for (const width of [390, 768, 1280]) {
  test(`recorded interest hides the deadline until removed at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript(() => {
      if (localStorage.getItem("deadline-interest-seeded")) return;
      localStorage.setItem("curacity-curated-interest-v1", JSON.stringify({
        version: 2,
        interests: { "luxury-columnist": ["aman-new-york:architecture"] },
        proposals: { "luxury-columnist": { "aman-new-york:architecture": { startDate: "2026-12-22", endDate: "2026-12-30" } } },
      }));
      localStorage.setItem("deadline-interest-seeded", "true");
    });
    await page.goto("/?browse=hotels&hotel=aman-new-york&brand=luxury-columnist");
    const card = page.locator(".db-opportunity");
    await expect(card).toHaveClass(/db-opportunity--interested/);
    await expect(card.getByText("Interest expressed")).toBeVisible();
    await expect(card).toHaveCSS("background-color", "rgb(25, 25, 64)");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await expect(card.locator(".co-proposal-display span")).toHaveCSS("font-size", "14px");
    await expect(card.locator(".db-deadline")).toHaveCount(0);
    await expect(card.getByRole("button", { name: /Edit interest/ })).toBeVisible();
    await expect(card).toContainText("2026");
    await page.reload();
    await expect(card.locator(".db-deadline")).toHaveCount(0);
    page.once("dialog", dialog => dialog.accept());
    await card.getByRole("button", { name: /Remove interest/ }).click();
    await expect(card.locator(".db-deadline")).toBeVisible();
    await expect(card).not.toHaveClass(/db-opportunity--interested/);
    await expect(card.getByText("Interest expressed")).toHaveCount(0);
    await expect(card.getByRole("button", { name: /Express interest/ })).toBeVisible();
  });

  test(`hotel collage preserves identity, references and real interest flow at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/?browse=hotels&hotel=aman-new-york&brand=luxury-columnist");
    const header = page.locator(".db-detail-heading");
    await expect(header.getByRole("heading", { name: "Aman New York", exact: true })).toBeVisible();
    await expect(header).toContainText("New York City, New York");
    const collage = page.getByRole("region", { name: "Illustrative five-image collage for Aman New York" });
    await expect(collage.getByRole("img")).toHaveCount(5);
    await expect(collage).not.toContainText(/Aman New York|Architecture & Design|Luxury hotel/);
    const imageSources = new Set<string>();
    for (const image of await collage.getByRole("img").all()) {
      await expect(image).toHaveAttribute("alt", /Illustrative .*not a photograph of Aman New York/);
      await expect.poll(() => image.evaluate(el => (el as HTMLImageElement).complete && (el as HTMLImageElement).naturalWidth > 0)).toBe(true);
      imageSources.add((await image.getAttribute("src"))!);
    }
    expect(imageSources.size).toBe(5);
    expect((await header.boundingBox())!.y).toBeLessThan((await collage.boundingBox())!.y);
    const topics = page.getByRole("region", { name: "Matched hotel topics" });
    await expect(topics.getByRole("heading", { name: "Architecture & Design" })).toBeVisible();
    await expect(topics).toContainText("Crown Building");
    await expect(topics).not.toContainText(/Publication window|Property source|Topic source/);
    await topics.getByRole("button", { name: /Express interest/ }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await page.getByRole("link", { name: "Jump to resources" }).click();
    await expect(page.getByRole("heading", { name: "Asset Pack" })).toBeInViewport();
    await expect(page.getByRole("link", { name: "Download fact sheet" })).toHaveAttribute("download", /fact-sheet/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const smallText = await page.locator("main").evaluate(el => [...el.querySelectorAll("p,a,span,button,dt,dd,figcaption")].filter(node => node.textContent?.trim() && node.getBoundingClientRect().width > 0 && parseFloat(getComputedStyle(node).fontSize) < 14).map(node => node.className));
    expect(smallText).toEqual([]);
    await page.getByRole("link", { name: "Back to hotels", exact: false }).click();
    await expect(collage).toHaveCount(0);
    await page.locator(".db-card h2").getByRole("link", { name: "Aman New York", exact: true }).click();
    await expect(collage).toBeVisible();
  });

  test(`brand switching still clears hotel context at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/?browse=hotels&hotel=aman-new-york&brand=luxury-columnist");
    const picker = page.getByRole("combobox", { name: "Switch publishing brand", exact: true });
    await picker.selectOption("open-air-journal");
    expect(new URL(page.url()).searchParams.has("hotel")).toBe(false);
    await expect(page.locator(".db-card h2")).toHaveText([/Ventana Big Sur/]);
    await page.reload();
    await expect(picker).toHaveValue("open-air-journal");
    await expect(page.locator(".db-card h2")).toHaveText([/Ventana Big Sur/]);
  });
}
