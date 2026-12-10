import { test, expect } from "@playwright/test";

for (const width of [390, 820, 1440]) {
  test(`calendar starts in the current month with distinct status symbols at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.clock.setFixedTime(new Date("2026-11-01T15:00:00Z"));
    await page.addInitScript(() => { Math.random = () => .25; });
    await page.goto("/mission-control?section=annual");
    await expect(page.getByRole("columnheader", { name: "Nov 2026", exact: true })).toBeVisible();
    const headers = page.locator(".aam-grid thead th");
    await expect(headers).toHaveCount(13);
    await expect(headers.nth(1)).toHaveAttribute("aria-label", "Nov 2026");
    await expect(headers.nth(1)).toHaveAttribute("aria-current", "date");
    await expect(headers.nth(1)).toContainText("This month");
    await expect(page.locator(".aam-slot-count")).toHaveCount(0);
    await page.getByRole("button", { name: "Full year", exact: true }).click();
    await expect(headers).toHaveCount(13);
    await expect(page.getByRole("columnheader", { name: "Nov 2026", exact: true })).toHaveClass(/aam-current-month/);
    const claimed = page.locator('.aam-slot-chip[aria-label*="Claimed"]').first();
    const published = page.locator('.aam-slot-chip[aria-label*="Published"]').first();
    await expect(claimed.locator(".aam-slot-marker")).toHaveText("◆");
    await expect(published.locator(".aam-slot-marker")).toHaveText("✓");
    await page.getByRole("button", { name: "This month", exact: true }).click();
    await expect(headers).toHaveCount(13);
    await page.getByLabel("From month", { exact: true }).fill("2027-01");
    await page.getByLabel("Through month", { exact: true }).fill("2027-12");
    await expect(headers).toHaveCount(13);
    await expect(page.locator(".aam-grid thead [aria-current]")).toHaveCount(0);
    await page.getByRole("button", { name: "This month", exact: true }).click();
    await expect(page.getByLabel("From month", { exact: true })).toHaveValue("2026-11");
    await expect(headers).toHaveCount(13);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
    await page.screenshot({ path: `generated-artifacts/current-month-calendar-${width}.jpg`, animations: "disabled" });
  });
}

test("calendar retains all sample stages without the example timeline strip", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-11-01T15:00:00Z"));
  await page.addInitScript(() => { Math.random = () => .25; });
  await page.goto("/mission-control?section=annual");
  const timeline = page.getByRole("region", { name: "Example activation timeline" });
  await expect(page.getByRole("columnheader", { name: "Nov 2026", exact: true })).toBeVisible();
  await expect(timeline).toHaveCount(0);
  const slots = await page.evaluate(() => JSON.parse(localStorage.getItem("curacity-mission-planning-v1")!).slots as { id: string; sampleStage?: string }[]);
  const openStage = async (stage: string) => {
    await page.getByLabel("From month", { exact: true }).fill("2026-10");
    await page.getByLabel("Through month", { exact: true }).fill("2027-01");
    await page.locator(`[id="aam-slot-${slots.find(s => s.sampleStage === stage)!.id}"]`).click();
  };
  const records = await page.evaluate(() => JSON.parse(localStorage.getItem("curacity-awarded-activations-v1")!).articles);
  expect(records.filter((a: { id: string }) => a.id.startsWith("sample-timeline-"))).toHaveLength(4);
  for (const [stage, status] of [
    ["published", "Published"], ["claimed", "Claimed"],
    ["available", "Available to publishers"], ["unassigned", "Unassigned"],
  ]) {
    await openStage(stage);
    const drawer = page.getByRole("dialog");
    await expect(drawer.locator('.aam-lifecycle [aria-current="step"]')).toHaveText(status);
    if (status === "Claimed") {
      await expect(drawer).toContainText("Nov 23, 2026");
      await expect(drawer).toContainText("Luxury Columnist");
    }
    if (status === "Published") {
      await expect(drawer).toContainText("Oct 23, 2026");
      await expect(drawer.locator(".aam-delivery a")).toHaveAttribute("href", /example.com\/articles\//);
    }
    if (status === "Available to publishers")
      await expect(drawer.getByRole("button", { name: "Offer to publishers", exact: true })).toHaveCount(0);
    if (status === "Unassigned") await expect(drawer).toContainText("Jan 2027");
    await drawer.getByRole("button", { name: "Close schedule panel" }).click();
  }
  await page.reload();
  await expect(page.getByRole("columnheader", { name: "Nov 2026", exact: true })).toBeVisible();
  await expect(timeline).toHaveCount(0);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("curacity-awarded-activations-v1")!).articles)).toEqual(records);
  await openStage("claimed");
  await page.screenshot({ path: "generated-artifacts/clickable-sample-timeline.jpg", animations: "disabled" });
});
