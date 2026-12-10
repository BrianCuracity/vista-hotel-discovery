import { expect, test } from "@playwright/test";

test("shared-interest examples appear for several publishers with shared hotel details", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-04T17:00:00Z"));
  await page.goto("/mission-control?section=publishers");
  await expect(page.getByText(/Includes fictional shared-interest examples/)).toBeVisible();
  const interestedCounts = page.locator(".pf-count-interested:not(:disabled)");
  expect(await interestedCounts.count()).toBeGreaterThanOrEqual(2);
  await interestedCounts.first().click();
  await expect(page.getByRole("dialog").getByText(/Also interested in the same topic:/).first()).toBeVisible();
  await page.keyboard.press("Escape");
  await page.reload();
  expect(await interestedCounts.count()).toBeGreaterThanOrEqual(2);
});

test("overdue hotels appear as a compact red note within Assigned", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-04T17:00:00Z"));
  await page.goto("/mission-control?section=publishers");
  const overdueSummary = page.locator(".pf-stage-overdue");
  await expect(overdueSummary).toHaveCSS("--pf-stage", "#b42318");
  const badge = page.locator(".pf-overdue-inline").first();
  await expect(badge).toBeVisible();
  await expect(badge).toHaveCSS("color", "rgb(180, 35, 24)");
  await expect(badge.locator("..")).toHaveClass(/pf-count-assigned/);
  await expect(page.getByRole("columnheader", { name: "Overdue", exact: true })).toHaveCount(0);
  await badge.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "Assigned", exact: true })).toBeVisible();
  await expect(dialog.locator(".pf-overdue-label").first()).toBeVisible();
});

test("publisher portfolio filters, count modal, and scheduler navigation", async ({ page }) => {
  await page.goto("/mission-control?section=publishers");
  await expect(page.getByRole("heading", { name: "Publisher detail", exact: true })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Mission Control", exact: true }).getByRole("button", { name: "Publisher portfolio", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Publisher detail", exact: true })).toHaveAttribute("aria-current", "page");
  const initialMonthOptions = page.getByLabel("Delivery month").locator("option");
  expect(await initialMonthOptions.count()).toBeGreaterThan(1);
  await page.getByLabel("Publisher", { exact: true }).selectOption("luxury-columnist");
  const table = page.getByRole("region", { name: "Publisher opportunities", exact: true });
  const row = table.getByRole("row").filter({ hasText: "Luxury Columnist" });
  await expect(row).toBeVisible();
  expect(await table.locator("tbody tr").count()).toBe(1);
  const countButton = row.getByRole("button").filter({ has: page.locator("strong") }).filter({ visible: true });
  const available = await countButton.all();
  const enabled = [];
  for (const button of available) if (await button.isEnabled()) enabled.push(button);
  expect(enabled.length).toBeGreaterThan(0);
  const expectedCount = Number(await enabled[0].locator("strong").innerText());
  await enabled[0].click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.locator("li")).toHaveCount(expectedCount);
  await expect(dialog.locator(".pf-note")).toHaveText(new RegExp(`^${expectedCount} hotels?`));
  const hotelNames = await dialog.locator("li strong").allTextContents();
  expect(new Set(hotelNames).size).toBe(expectedCount);
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  const value = await initialMonthOptions.nth(1).getAttribute("value");
  await page.getByLabel("Delivery month").selectOption(value!);
  await page.getByRole("button", { name: /^\d+ Eligible$/ }).click();
  await expect(page.getByRole("columnheader", { name: "Eligible", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: /^\d+ Eligible$/ })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Clear filters", exact: true }).click();
  await page.getByRole("button", { name: "Activation Scheduler", exact: true }).filter({ visible: true }).click();
  await expect(page.getByRole("navigation", { name: "Activation views" })).toBeVisible();
  await page.getByRole("button", { name: "Overview", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Activation overview", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Publisher detail", exact: true }).click();
  await expect(page).toHaveURL(/section=activations.*view=publishers/);
  await expect(page.getByRole("heading", { name: "Publisher detail", exact: true })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("heading", { name: "Activation overview", exact: true })).toBeVisible();
  await page.goForward();
  await expect(page.getByRole("heading", { name: "Publisher detail", exact: true })).toBeVisible();
});

for (const width of [390, 768, 1440]) {
  test(`publisher table stays inside the page at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 960 });
    await page.goto("/mission-control?section=publishers");
    await expect(page.getByRole("heading", { name: "Publisher detail", exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    const table = page.getByRole("region", { name: "Publisher opportunities", exact: true });
    const zero = table.locator(".pf-zero").first();
    await expect(zero).toBeVisible();
    await expect(zero.locator('[aria-hidden="true"]')).toHaveText("—");
    await expect(zero.locator("button")).toHaveCount(0);
    await expect(zero).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    const count = table.locator("button:not(:disabled)").first();
    await count.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    const box = await dialog.boundingBox();
    expect(box!.width).toBeLessThanOrEqual(width);
    await page.getByRole("button", { name: "Close opportunities" }).click();
    await expect(dialog).not.toBeVisible();
  });
}

test("version 1 match preview classifies publishers with reasons and respects unknown category", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-07T17:00:00Z"));
  await page.goto("/mission-control?section=publishers");
  const preview = page.getByRole("region", { name: "Version 1 match preview", exact: true });
  await expect(preview).toBeVisible();
  await expect(preview.getByRole("heading", { name: "Version 1 match preview", exact: true })).toBeVisible();

  // Hotel and planned topic selectors are populated from active planned topics
  const hotelSelect = preview.getByLabel("Preview hotel", { exact: true });
  const topicSelect = preview.getByLabel("Planned topic", { exact: true });
  const categorySelect = preview.getByLabel("Preview hotel category", { exact: true });
  expect(await hotelSelect.locator("option").count()).toBeGreaterThan(0);
  expect(await topicSelect.locator("option").count()).toBeGreaterThan(0);

  // Switch hotel category to Unknown -> no publisher should be in Recommend
  await categorySelect.selectOption("");
  await expect(preview.getByText(/Official hotel classification is unknown/).first()).toBeVisible();
  const recommendCard = preview.locator(".pmp-summary-card.pmp-decision-recommend strong");
  await expect(recommendCard).toHaveText("0");

  // Switch hotel category to Luxury -> at least one publisher should be recommended or reviewed with explicit reasons
  await categorySelect.selectOption("luxury");
  await expect(preview.locator(".pmp-card")).toHaveCount(7);
  await preview.locator(".pmp-profile-details summary").first().click();
  await expect(preview.locator(".pmp-profile-grid").first()).toBeVisible();
});
