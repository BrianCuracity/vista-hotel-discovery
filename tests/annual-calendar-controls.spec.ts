import { test, expect } from "@playwright/test";
import { chooseOption } from "./helpers/picklist";

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-11-01T15:00:00Z"));
  await page.addInitScript(() => { Math.random = () => .25; });
  await page.goto("/mission-control?section=annual");
  await expect(page.getByRole("columnheader", { name: "Nov 2026", exact: true })).toBeVisible();
});

test("hotel/month filters cross years and scrolling extends the future", async ({ page }) => {
  await chooseOption(page.getByLabel("Hotel", { exact: true }), "mercer-house");
  await expect(page.locator(".aam-grid tbody tr")).toHaveCount(1);
  await page.getByLabel("From month", { exact: true }).fill("2027-01");
  await page.getByLabel("Through month", { exact: true }).fill("2027-12");
  await expect(page.getByRole("columnheader", { name: "Jan 2027", exact: true })).toBeVisible();
  const scroller = page.locator(".aam-scroll");
  await scroller.evaluate(el => { el.scrollLeft = el.scrollWidth; });
  await expect(page.getByLabel("Through month", { exact: true })).toHaveValue("2027-12");
  await page.getByRole("button", { name: "Load 12 more months", exact: false }).click();
  await expect(page.getByLabel("Through month", { exact: true })).toHaveValue("2028-12");
  await expect(page.getByRole("columnheader", { name: "Jan 2028", exact: true })).toBeAttached();
  await scroller.evaluate(el => { el.scrollLeft = el.scrollWidth; });
  await expect(page.getByLabel("Through month", { exact: true })).toHaveValue("2029-12");
  const cell = page.getByRole("cell", { name: "The Mercer House, Jan 2028, 0 activations", exact: true });
  await cell.click();
  const drawer = page.getByRole("dialog");
  await expect(drawer.getByRole("heading", { name: "The Mercer House", exact: true })).toBeVisible();
  await expect(drawer).toContainText("Delivery month · Jan 2028");
  await expect(drawer.getByRole("button", { name: "Add bonus article", exact: true })).toHaveCount(0);
  await page.keyboard.press("Escape");
});

test("top bonus dialog creates additional capacity in the selected hotel/month", async ({ page }) => {
  const open = page.getByRole("button", { name: "Add bonus article", exact: true });
  await expect(open).toHaveCount(1);
  await open.click();
  const dialog = page.getByRole("dialog", { name: "Add bonus article", exact: true });
  await chooseOption(dialog.getByLabel("Hotel", { exact: true }), "mercer-house");
  await dialog.getByLabel("Delivery month", { exact: true }).fill("2028-01");
  await expect(dialog).toContainText("No annual subscription period covers this month");
  await expect(dialog.getByRole("button", { name: "Add bonus article", exact: true })).toBeDisabled();
  await dialog.getByLabel("Delivery month", { exact: true }).fill("2027-01");
  await dialog.getByLabel("Bonus reason").fill("Additional editorial opportunity");
  await page.screenshot({ path: "generated-artifacts/bonus-article-dialog.jpg" });
  await dialog.getByRole("button", { name: "Add bonus article", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole("status").filter({ hasText: "Bonus article added" })).toBeVisible();
  const cell = page.getByRole("cell", { name: "The Mercer House, Jan 2027, 2 activations", exact: true });
  await expect(cell.locator(".aam-slot-chip.bonus")).toHaveCount(1);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("curacity-mission-planning-v1")!));
  expect(saved.slots.filter((s: { allocation: string }) => s.allocation === "bonus")).toHaveLength(1);
  expect(saved.periods.find((p: { hotelId: string }) => p.hotelId === "mercer-house").bonuses.at(-1).reason).toBe("Additional editorial opportunity");
  await page.reload();
  await expect(page.getByRole("cell", { name: "The Mercer House, Jan 2027, 2 activations", exact: true })).toBeAttached();
});

test("historical demo reservations are published with fictitious dates and unique URLs", async ({ page }) => {
  await page.getByRole("button", { name: "Full year", exact: true }).click();
  const records = await page.evaluate(() => JSON.parse(localStorage.getItem("curacity-awarded-activations-v1")!).articles);
  const history = records.filter((a: { id: string }) => a.id.startsWith("sample-history-"));
  expect(history.length).toBeGreaterThan(2);
  expect(new Set(history.map((a: { publication: { url: string } }) => a.publication.url)).size).toBe(history.length);
  for (const record of history) {
    expect(record.status).toBe("published");
    expect(record.publication.url).toMatch(/^https:\/\/example\.com\/articles\//);
    expect(record.publication.launchDate < "2026-11-01").toBeTruthy();
  }
  await page.locator('.aam-slot-chip[aria-label*="Published"]').first().click();
  const drawer = page.getByRole("dialog");
  await expect(drawer.getByRole("link", { name: /^https:\/\/example\.com\/articles\// })).toBeVisible();
   await expect(drawer.getByText("Not recorded", { exact: true })).toHaveCount(1);
   await expect(drawer.locator(".aam-delivery")).toContainText("Original actual publication date");
  await page.screenshot({ path: "generated-artifacts/published-history-drawer.jpg" });
});
