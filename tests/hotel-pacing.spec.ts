import { test, expect } from "@playwright/test";

test("pacing summary shows commitments and opens the Plan tab without a duplicate hotel list", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-07-02T16:00:00Z"));
  await page.goto("/");
  const hotels = await page.evaluate(async () => {
    // @ts-expect-error Vite browser module
    const { managementHotels } = await import("/src/hotel-discovery/missionControlModel.ts");
    // @ts-expect-error Vite browser module
    const { claimReservation } = await import("/src/hotel-discovery/marketplaceClaim.ts");
    // @ts-expect-error Vite browser module
    const { configuredTopics } = await import("/src/hotel-discovery/hotelTopicPlanning.ts");
    localStorage.clear();
    const hotels = managementHotels.filter((h: { id: string }) => configuredTopics(h.id).some((t: { topicId: string }) => t.topicId === "fine-dining")).slice(0, 4);
    const planning = {
      version: 1, revision: 1, hotelSetupVersion: 1, exampleTimelineVersion: 1,
      pastPublicationExamplesVersion: 1, sharedInterestExamplesVersion: 1,
      definitions: [{ id: "fine-dining", kind: "topic", name: "Fine Dining", description: "", relatedIds: [], retired: false, source: "Fixture" }],
      periods: hotels.map((h: { id: string }) => ({ id: h.id, hotelId: h.id, start: "2026-01-01", end: "2026-12-31",
        tier: "Select", reservationsInitialized: true, bonuses: [], history: [] })),
      slots: hotels.flatMap((h: { id: string }) => Array.from({ length: 4 }, (_, i) => ({
        id: `${h.id}-${i}`, hotelId: h.id, periodId: h.id, topicId: "fine-dining",
        target: "", planningMonth: "2026-08", interestBy: "2026-08-17",
        allocation: "base", status: "visible", recipients: ["luxury-columnist"],
      }))),
    };
    let awards = { version: 1, articles: [] };
    const counts = [0, 1, 2, 4];
    for (let h = 0; h < hotels.length; h++) {
      for (let i = 0; i < counts[h]; i++) {
        awards = claimReservation(planning, awards, "luxury-columnist", `${hotels[h].id}:fine-dining:${hotels[h].id}-${i}`,
          "2026-08-20", new Date("2026-07-02T16:00:00Z"), `${h}-${i}`);
      }
    }
    localStorage.setItem("curacity-mission-planning-v1", JSON.stringify(planning));
    localStorage.setItem("curacity-awarded-activations-v1", JSON.stringify(awards));
    localStorage.setItem("curacity-content-projects-v1", JSON.stringify({ version: 2, projects: [], drafts: [] }));
    return hotels;
  });
  await page.goto("/mission-control?section=activations&view=overview");
  const pacing = page.getByRole("region", { name: "Hotel pacing", exact: true });
  await expect(pacing).toBeVisible();
  for (const label of ["On pace", "Behind", "Watch", "Fully scheduled"]) {
    await expect(pacing.locator(".hp-legend-item").filter({ hasText: label })).toContainText("25%");
  }
  await expect(pacing.locator(".hp-list-panel")).toHaveCount(0);
  await expect(pacing.getByRole("button", { name: /Hide hotel list/ })).toHaveCount(0);
  await expect(pacing.getByRole("img", { name: /Hotel pacing breakdown/ })).toBeVisible();
  for (const width of [390, 768, 1440]) {
    await page.setViewportSize({ width, height: 960 });
    await expect(pacing.locator(".hp-donut")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  }
  await page.getByRole("searchbox", { name: "Search", exact: true }).fill("no-matching-hotel-for-pacing");
  await expect(pacing.locator(".hp-empty-summary")).toBeVisible();
  await expect(pacing.locator(".hp-donut-segment")).toHaveCount(0);
  await expect(pacing.locator(".hp-review")).toHaveCount(0);
  await page.getByRole("searchbox", { name: "Search", exact: true }).fill("");
  await pacing.getByRole("button", { name: "View hotel list", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/view=plan/);
  await expect(page.locator(".hotel-pacing")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Hotel × month", exact: true })).toBeVisible();
  await expect(page.getByRole("columnheader", { name: "Vista pacing", exact: true })).toBeVisible();
  for (const [index, label] of ["Behind pace", "Watch", "On pace", "Fully scheduled"].entries()) {
    const hotelField = page.locator("tbody .aam-hotel").filter({ hasText: hotels[index].name });
    const pacingCell = hotelField.locator("..").locator("td.aam-pacing-column");
    await expect(hotelField.locator(".aam-pace")).toHaveCount(0);
    await expect(pacingCell.locator(".aam-pace")).toHaveText(label);
    await expect(hotelField.locator(".aam-tier-badge")).toContainText("Select");
    await expect(pacingCell.locator(".aam-pace")).toHaveAttribute("title", /2026-07-02.*contracted/);
    expect(await hotelField.locator("..").locator("th, td").count()).toBe(await page.locator(".aam-grid thead th").count());
  }
  for (const width of [390, 768, 1440]) {
    await page.setViewportSize({ width, height: 960 });
    await expect(page.locator(".aam-pace").first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  }
  await page.goto(`/mission-control?section=activations&view=overview&hotel=${hotels[0].id}`);
  await pacing.getByRole("button", { name: "View hotel list", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`hotel=${hotels[0].id}`));
  await expect(page).toHaveURL(/view=plan/);
  await expect(page.locator("tbody .aam-hotel")).toHaveCount(1);
  await expect(page.locator("tbody .aam-hotel")).toContainText(hotels[0].name);
  await page.goto("/mission-control?section=activations&view=overview");
  await pacing.getByRole("button", { name: "Review in Plan →", exact: true }).click();
  await expect(page).toHaveURL(/view=plan/);
});
