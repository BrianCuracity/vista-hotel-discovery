import { test, expect } from "@playwright/test";

const key = "curacity-mission-planning-v1";
test("demo hotels arrive with subscription metadata and a compact, populated annual matrix", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/mission-control?section=annual");
  const first = await page.evaluate(key => localStorage.getItem(key)!, key);
  const state = JSON.parse(first);
  expect(state.hotelSetupVersion).toBe(1);
  expect(state.periods.length).toBeGreaterThan(10);
  expect(state.slots.length).toBeGreaterThan(30);
  expect(state.periods.every((p: { tier: string; start: string }) => ["Select", "Premier", "Elite"].includes(p.tier) && /^\d{4}-\d{2}-\d{2}$/.test(p.start))).toBe(true);
  expect(state.slots.every((slot: { status: string }) => ["draft", "visible", "withdrawn"].includes(slot.status))).toBe(true);
  await expect(page.locator(".aam-setup")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Schedule an activation for/ })).toHaveCount(0);
  await expect(page.locator(".aam-grid thead th")).toHaveCount(13);
  for (const [selector, minimum] of [[".aam-hotel-name", 15], [".aam-remaining", 12], [".aam-period-date", 12], [".aam-legend", 14], [".aam-grid thead th", 14]] as const) {
    expect(await page.locator(selector).first().evaluate(el => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(minimum);
  }
  expect(await page.locator(".aam-grid tbody tr").first().evaluate(el => el.getBoundingClientRect().height)).toBeLessThan(85);
  // Rolling future months intentionally scroll inside the matrix, never the page.
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await page.reload();
  expect(await page.evaluate(key => localStorage.getItem(key), key)).toBe(first);
  await page.screenshot({ path: "generated-artifacts/annual-reference-desktop.jpg", animations: "disabled" });
});

for (const width of [820, 390]) {
  test(`compact seeded matrix and cell panel fit ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/mission-control?section=annual");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    expect(await page.locator(".aam-hotel-name").first().evaluate(el => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(15);
    await page.locator(".aam-slot-chip").first().click();
    await expect(page.getByRole("dialog")).toBeVisible();
    expect(await page.getByRole("dialog").evaluate(el => el.contains(document.activeElement))).toBe(true);
    expect(await page.getByRole("dialog").locator("h2").evaluate(el => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(14);
    await page.screenshot({ path: `generated-artifacts/annual-reference-panel-${width}.jpg`, animations: "disabled" });
    await page.keyboard.press("Escape");
    await expect(page.locator(".aam-slot-chip").first()).toBeFocused();
  });
}

test("failed onboarding saves preserve existing subscriptions and do not display unsaved random records", async ({ page }) => {
  const original = { version: 1, revision: 7, definitions: [], slots: [], periods: [
    { id: "keep", hotelId: "mercer-house", start: "2026-01-01", end: "2026-12-31", tier: "Premier", bonuses: [], history: [] },
  ] };
  await page.addInitScript(({ key, original }) => {
    localStorage.setItem(key, JSON.stringify(original));
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function(k, v) {
      if (k === key) throw new DOMException("Storage denied", "QuotaExceededError");
      return write.call(this, k, v);
    };
  }, { key, original });
  await page.goto("/mission-control?section=annual");
  await expect(page.getByRole("alert").filter({ hasText: "Hotel subscription setup could not be completed safely" })).toBeVisible();
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), key)).toEqual(original);
  await expect(page.locator(".aam-tier-badge")).toHaveCount(1);
});
