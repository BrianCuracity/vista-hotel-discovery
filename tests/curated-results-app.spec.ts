import { test, expect } from "@playwright/test";
import { curatedOpportunities } from "../src/hotel-discovery/curatedOpportunities";
import { readFile } from "node:fs/promises";
import { buildFactSheet, getPropertyReference, practicalFacts, referenceSources } from "../src/hotel-discovery/propertyReference";

// These checks exercise the four historical curated offers, not the independently
// generated monthly marketplace. Keep their data deterministic as the demo grows.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem("curacity-mission-planning-v1")) {
      localStorage.setItem("curacity-mission-planning-v1", JSON.stringify({
        version: 1, revision: 1, hotelSetupVersion: 1, exampleTimelineVersion: 1, pastPublicationExamplesVersion: 1,
        definitions: [], periods: [], slots: [],
      }));
    }
  });
});

async function selectCalendarDate(page: import("@playwright/test").Page, isoDate: string) {
  const targetDate = new Date(`${isoDate}T00:00:00`);
  const targetMonth = targetDate.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  for (let attempt = 0; attempt < 24; attempt++) {
    const heading = page.locator(".crp-monthbar h3");
    const currentMonth = await heading.innerText();
    if (currentMonth === targetMonth) break;
    const monthValue = await heading.getAttribute("data-month");
    const [currentYear, currentMonthNumber] = (monthValue ?? "1970-01").split("-").map(Number);
    const currentDate = new Date(currentYear, currentMonthNumber - 1, 1);
    const monthDistance = (targetDate.getFullYear() - currentDate.getFullYear()) * 12 + targetDate.getMonth() - currentDate.getMonth();
    await page.getByRole("button", { name: monthDistance > 0 ? "Next month" : "Previous month" }).click();
  }
  await page.getByRole("button", { name: new RegExp(`^Select ${isoDate},`) }).click();
}

function isoDate(offset: number) {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + offset);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

test("all four pairings show the same sourced facts in results and topic details", async ({ page }) => {
  await page.goto("/");
  expect(curatedOpportunities).toHaveLength(4);
  const differentiators = [
    "Union Square Greenmarket",
    "French Renaissance detailing",
    "sound-healing treatment rooms",
    "local foraging expert",
  ];
  for (const [index, item] of curatedOpportunities.entries()) {
    await page.getByLabel("Switch publishing brand").selectOption(item.topicId === "adventure" ? "open-air-journal" : "luxury-columnist");
    const card = page.locator(".co-card").filter({ has: page.getByRole("heading", { name: item.hotel, exact: true }) });
    await expect(card.locator(".co-topic")).toHaveText(item.topic);
    await expect(card.locator(".co-standout p")).toHaveText(item.standout);
    expect(item.standout).toContain(differentiators[index]);
    expect(item.standout).not.toMatch(/possible|story:|explore how|examine how/i);
    expect(item.source.url).toMatch(/^https:\/\//);
    expect(item.source.title).toBeTruthy();
    expect(item.source.checkedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(item.source.evidence).toBeTruthy();
    await expect(card.getByRole("img")).toHaveAttribute("alt", `Illustrative ${item.topic.toLowerCase()} scene, not a photograph of ${item.hotel}`);
    await expect(card.locator(".co-dates")).toContainText(item.claimBy);
    await expect(card.locator(".co-dates")).not.toContainText("Expected publication");
    await expect(card.locator(".co-dates")).not.toContainText(item.publication);
    await card.getByRole("link", { name: "View hotel & topic" }).click();
    await expect(page).toHaveURL(new RegExp(`/hotels/${item.id.split(":")[0]}\\?topic=${item.topicId}&brand=`));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(item.hotel);
    await expect(page.locator(".co-property")).not.toContainText("Expected publication");
    await expect(page.locator(".co-property-standout")).toHaveText(item.standout);
    await expect(page.getByRole("link", { name: "Read the official property source" })).toHaveAttribute("href", item.source.url);
    await expect(page.getByRole("heading", { name: "At a glance" })).toBeVisible();
    const reference = getPropertyReference(item.id.split(":")[0]);
    const facts = page.locator(".co-reference__facts");
    await expect(facts.locator("dt")).toHaveText(practicalFacts(reference).map(fact => fact.label));
    await expect(facts.locator(".co-reference__fact > dd:first-of-type")).toHaveText(practicalFacts(reference).map(fact => fact.value));
    const contact = page.locator(".co-reference__contact");
    await expect(contact).toContainText(reference.contact!.department);
    await expect(contact).toContainText(reference.contact!.name);
    await expect(contact).not.toContainText(/fictional|demo/i);
    await expect(contact.getByRole("link", { name: reference.contact!.email, exact: true })).toHaveAttribute("href", `mailto:${reference.contact!.email}`);
    for (const source of referenceSources(item)) {
      const row = page.locator(".co-reference__source-list li").filter({ has: page.getByRole("link", { name: source.title, exact: false }) });
      await expect(row.getByRole("link")).toHaveAttribute("href", source.url);
      await expect(row).toContainText(`Checked ${source.checkedOn}`);
    }
    const downloadEvent = page.waitForEvent("download");
    await page.getByRole("link", { name: "Download fact sheet" }).click();
    const download = await downloadEvent;
    expect(download.suggestedFilename()).toBe(`${item.id.split(":")[0]}-${item.topicId}-fact-sheet.txt`);
    expect(await download.failure()).toBeNull();
    const downloaded = await readFile((await download.path())!, "utf8");
    expect(downloaded).toBe(buildFactSheet(item));
    expect(downloaded).not.toContain(item.image);
    await expect(page.locator(".co-property")).not.toContainText("Fictional hotel concept");
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(item.hotel);
    await page.getByRole("button", { name: "Back to curated opportunities" }).click();
    await expect(page.getByLabel("Switch publishing brand")).toHaveValue(item.topicId === "adventure" ? "open-air-journal" : "luxury-columnist");
  }
  await expect(page.locator(".co-footnote")).toContainText("Photography is illustrative");
});

test("curated results open first with the existing navigation and reference experiences", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Curated for Luxury Columnist");
  await expect(page.locator(".co-card")).toHaveCount(3);
  const nav = page.getByRole("navigation", { name: "Main navigation" });
  for (const name of ["Discover", "Interested hotel topics", "My Activations", "User Profile"]) {
    await expect(nav.getByRole("button", { name: new RegExp(name) })).toBeVisible();
  }
  await expect(nav.getByRole("link", { name: "Original experience" })).toHaveCount(0);
  await page.getByRole("button", { name: "Earlier discovery experience" }).click();
  await expect(page).toHaveURL(/\/discovery-reference$/);
  await expect(page.locator(".hd-hero")).toBeVisible();
  await nav.getByRole("button", { name: "Discover", exact: true }).click();
  await expect(page.locator(".co-card")).toHaveCount(3);
  await page.goto("/discover");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Curated for Luxury Columnist");
  await page.goto("/discover?topic=fine-dining");
  await expect(page.locator(".co-page")).toHaveCount(0);
});

test("filters, details, brand switching and brand-scoped saved interest work", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Filter by topic").selectOption("architecture");
  await expect(page.locator(".co-card")).toHaveCount(1);
  await expect(page.locator(".co-card h2")).toHaveText("Aman New York");
  await page.getByRole("link", { name: "View hotel & topic" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Aman New York");
  await page.getByRole("button", { name: "Express interest in Architecture & Design at Aman New York" }).click();
  const proposedStart = isoDate(0);
  const proposedEnd = isoDate(4);
  await selectCalendarDate(page, proposedStart);
  await selectCalendarDate(page, proposedEnd);
  await page.getByRole("button", { name: "Save interest" }).click();
  await expect(page.getByRole("button", { name: "Edit interest in Architecture & Design at Aman New York" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByLabel("Proposed publication time range")).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("curacity-curated-interest-v1") ?? "{}").proposals["luxury-columnist"]["aman-new-york:architecture"]))
    .toEqual({ startDate: proposedStart, endDate: proposedEnd });
  await expect(page.locator(".co-dates")).not.toContainText("Expected publication");
  await expect(page.locator(".co-property")).not.toContainText("Expected publication");
  await page.reload();
  await expect(page.getByRole("button", { name: "Edit interest in Architecture & Design at Aman New York" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByLabel("Proposed publication time range")).toBeVisible();
  await page.getByRole("button", { name: "Back to curated opportunities" }).click();
  await expect(page.getByLabel("Filter by topic")).toHaveValue("architecture");
  await expect(page.getByRole("button", { name: "Edit interest in Architecture & Design at Aman New York" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByLabel("Proposed publication time range")).toBeVisible();
  await page.getByLabel("Filter by topic").selectOption("architecture");
  await page.getByLabel("Switch publishing brand").selectOption("open-air-journal");
  await expect(page.getByLabel("Filter by topic")).toHaveValue("");
  await expect(page.locator(".co-card")).toHaveCount(1);
  await expect(page.locator(".co-card h2")).toHaveText("Ventana Big Sur");
  await page.getByLabel("Switch publishing brand").selectOption("luxury-columnist");
  await expect(page.getByRole("button", { name: "Edit interest in Architecture & Design at Aman New York" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Edit interest in Architecture & Design at Aman New York" }).click();
  await selectCalendarDate(page, isoDate(9));
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByLabel("Proposed publication time range")).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("curacity-curated-interest-v1") ?? "{}").proposals["luxury-columnist"]["aman-new-york:architecture"]))
    .toEqual({ startDate: proposedStart, endDate: proposedEnd });
  await page.getByRole("button", { name: "Remove interest in Architecture & Design at Aman New York" }).click();
  await expect(page.getByRole("button", { name: "Express interest in Architecture & Design at Aman New York" })).toHaveAttribute("aria-pressed", "false");
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("curacity-curated-interest-v1") ?? "{}").proposals["luxury-columnist"]?.["aman-new-york:architecture"])).toBeUndefined();
});

test("interest range form supports cancel, optional dates, validation, persistence, brand scope and legacy interests", async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem("curacity-curated-interest-v1")) {
      localStorage.setItem("curacity-curated-interest-v1", JSON.stringify({
        "luxury-columnist": ["aman-new-york:architecture"],
      }));
    }
  });
  await page.goto("/");
  const amanCard = page.locator(".co-card").filter({ has: page.getByRole("heading", { name: "Aman New York", exact: true }) });
  await expect(amanCard.getByRole("button", { name: "Edit interest in Architecture & Design at Aman New York" })).toBeVisible();
  await expect(amanCard).not.toContainText("Proposed timing");
  await expect(page.getByLabel("Switch publishing brand")).toHaveValue("luxury-columnist");
  await page.getByLabel("Switch publishing brand").selectOption("open-air-journal");
  await expect(page.locator(".co-card")).toHaveCount(1);
  const ventana = page.locator(".co-card");
  await expect(ventana.getByRole("button", { name: "Express interest in Adventure at Ventana Big Sur" })).toBeVisible();
  await ventana.getByRole("button", { name: "Express interest in Adventure at Ventana Big Sur" }).click();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(ventana.getByRole("button", { name: "Express interest in Adventure at Ventana Big Sur" })).toBeVisible();
  await ventana.getByRole("button", { name: "Express interest in Adventure at Ventana Big Sur" }).click();
  const todayString = isoDate(0);
  const tomorrowString = isoDate(1);
  await selectCalendarDate(page, todayString);
  await page.getByRole("button", { name: "Save interest" }).click();
  await expect(page.getByRole("alert")).toContainText("Choose both a start date");
  await page.getByRole("button", { name: "Clear dates" }).click();
  await page.getByRole("button", { name: "Save interest" }).click();
  await expect(page.getByRole("button", { name: "Edit interest in Adventure at Ventana Big Sur" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "Remove interest in Adventure at Ventana Big Sur" })).toBeVisible();
  await page.getByLabel("Switch publishing brand").selectOption("luxury-columnist");
  await expect(page.locator(".co-card").filter({ has: page.getByRole("heading", { name: "Aman New York", exact: true }) }).getByRole("button", { name: "Edit interest in Architecture & Design at Aman New York" })).toBeVisible();
  await page.getByRole("button", { name: "Edit interest in Architecture & Design at Aman New York" }).click();
  await selectCalendarDate(page, tomorrowString);
  await selectCalendarDate(page, tomorrowString);
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByLabel("Proposed publication time range")).toHaveCount(0);
  await page.getByRole("button", { name: "Edit interest in Architecture & Design at Aman New York" }).click();
  await selectCalendarDate(page, tomorrowString);
  await selectCalendarDate(page, tomorrowString);
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByLabel("Proposed publication time range")).toContainText(tomorrowString.slice(0, 4));
  await page.reload();
  await expect(page.getByLabel("Proposed publication time range")).toContainText(tomorrowString.slice(0, 4));
  const raw = await page.evaluate(() => localStorage.getItem("curacity-curated-interest-v1"));
  expect(JSON.parse(raw ?? "{}").version).toBe(2);
  expect(JSON.parse(raw ?? "{}").interests["luxury-columnist"]).toContain("aman-new-york:architecture");
  expect(JSON.parse(raw ?? "{}").interests["open-air-journal"]).toContain("ventana-big-sur:adventure");
});

test("calendar completes cross-month and same-day ranges, can clear, and fits open on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.locator(".co-card").first().getByRole("button", { name: /Express interest/ }).click();
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(25);
  start.setMonth(start.getMonth() + 1);
  const end = new Date(start.getFullYear(), start.getMonth() + 1, 3);
  const toIso = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  const startIso = toIso(start);
  const endIso = toIso(end);
  await selectCalendarDate(page, startIso);
  await selectCalendarDate(page, endIso);
  await expect(page.locator(".crp-summary")).not.toContainText("Choose an end date");
  await expect(page.locator(".crp-day.is-endpoint[aria-pressed='true']")).toHaveCount(1);
  await selectCalendarDate(page, endIso);
  await expect(page.locator(".crp-summary")).toContainText("Choose an end date");
  await selectCalendarDate(page, startIso);
  await expect(page.locator(".crp-summary")).toContainText("Choose an end date");
  await selectCalendarDate(page, endIso);
  await expect(page.locator(".crp-summary")).not.toContainText("Choose an end date");
  await selectCalendarDate(page, endIso);
  await expect(page.locator(".crp-summary")).toContainText("Choose an end date");
  await selectCalendarDate(page, endIso);
  await expect(page.locator(".crp-summary")).not.toContainText("Choose an end date");
  await page.getByRole("button", { name: "Clear dates" }).click();
  await expect(page.locator(".crp-summary")).toContainText("No dates selected");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("interest editor is a compact accessible modal that leaves result cards fixed", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  const card = page.locator(".co-card").filter({ has: page.getByRole("heading", { name: "Aman New York", exact: true }) });
  const trigger = card.getByRole("button", { name: /Express interest/ });
  const initialHeight = await card.evaluate(element => element.getBoundingClientRect().height);
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "Share a preferred publication window for Aman New York — Architecture & Design" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("Aman New York");
  await expect(dialog).toContainText("Architecture & Design");
  await expect(dialog.getByRole("button", { name: "Close without saving" })).toBeFocused();
  expect(await card.evaluate(element => element.getBoundingClientRect().height)).toBe(initialHeight);
  const desktopRect = await dialog.evaluate(element => {
    const rect = element.getBoundingClientRect();
    return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
  });
  expect(Math.abs(desktopRect.x + desktopRect.width / 2 - 640)).toBeLessThanOrEqual(2);
  expect(Math.abs(desktopRect.y + desktopRect.height / 2 - 450)).toBeLessThanOrEqual(2);
  await page.keyboard.press("Tab");
  await expect(dialog.getByRole("button", { name: "Next month" })).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(dialog.getByRole("button", { name: "Close without saving" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
  expect(await page.evaluate(() => document.body.style.overflow)).toBe("");
  expect(await page.evaluate(() => localStorage.getItem("curacity-curated-interest-v1"))).toBeNull();
  expect(await card.evaluate(element => element.getBoundingClientRect().height)).toBe(initialHeight);

  await trigger.click();
  const reopenedDialog = page.getByRole("dialog");
  await reopenedDialog.evaluate(element => element.dispatchEvent(new MouseEvent("click", { bubbles: true })));
  await expect(reopenedDialog).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem("curacity-curated-interest-v1"))).toBeNull();
  await expect(trigger).toBeFocused();
});

test("interest dialog becomes a safe-area bottom sheet on short mobile viewports", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 620 });
  await page.goto("/");
  const card = page.locator(".co-card").first();
  const trigger = card.getByRole("button", { name: /Express interest/ });
  const initialHeight = await card.evaluate(element => element.getBoundingClientRect().height);
  await trigger.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  const mobileRect = await dialog.evaluate(element => {
    const rect = element.getBoundingClientRect();
    return { x: rect.x, bottom: rect.bottom, width: rect.width, viewport: window.innerWidth, height: rect.height };
  });
  expect(mobileRect.x).toBe(0);
  expect(mobileRect.width).toBe(mobileRect.viewport);
  expect(mobileRect.bottom).toBeGreaterThanOrEqual(619);
  expect(mobileRect.height).toBeLessThanOrEqual(620);
  expect(await card.evaluate(element => element.getBoundingClientRect().height)).toBe(initialHeight);
  await expect(dialog.getByRole("button", { name: "Save interest" })).toBeVisible();
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toHaveCount(0);
  expect(await page.evaluate(() => document.body.style.overflow)).toBe("");
  expect(await page.evaluate(() => localStorage.getItem("curacity-curated-interest-v1"))).toBeNull();
});

test("PDP interest modal saves and edits the same proposed timing", async ({ page }) => {
  await page.goto("/hotels/aman-new-york?topic=architecture&brand=luxury-columnist");
  const hotel = "Aman New York";
  const topic = "Architecture & Design";
  const trigger = page.getByRole("button", { name: `Express interest in ${topic} at ${hotel}` });
  await trigger.click();
  await expect(page.getByRole("dialog")).toContainText(hotel);
  await page.getByRole("button", { name: "Save interest" }).click();
  await expect(page.getByRole("button", { name: `Edit interest in ${topic} at ${hotel}` })).toBeVisible();
  await expect(page.getByLabel("Proposed publication time range")).toHaveCount(0);
  const start = isoDate(2);
  const end = isoDate(5);
  await page.getByRole("button", { name: `Edit interest in ${topic} at ${hotel}` }).click();
  await selectCalendarDate(page, start);
  await selectCalendarDate(page, end);
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByLabel("Proposed publication time range")).toContainText(start.slice(0, 4));
  await page.getByRole("button", { name: `Edit interest in ${topic} at ${hotel}` }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.locator(".crp-summary")).toContainText(start.slice(0, 4));
  await page.getByRole("button", { name: "Cancel" }).click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("curacity-curated-interest-v1") ?? "{}").proposals["luxury-columnist"]["aman-new-york:architecture"]))
    .toEqual({ startDate: start, endDate: end });
});

for (const width of [390, 768, 1280]) {
  test(`curated results fit and remain usable at ${width}px`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await expect(page.locator(".co-card")).toHaveCount(3);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    const cards = await page.locator(".co-card").evaluateAll(nodes => nodes.map(node => ({
      height: node.getBoundingClientRect().height,
      fits: node.scrollHeight <= node.clientHeight + 1,
    })));
    expect(cards.every(card => card.fits)).toBe(true);
    if (width === 1280) expect(Math.max(...cards.map(c => c.height)) - Math.min(...cards.map(c => c.height))).toBeLessThanOrEqual(1);
    for (let index = 0; index < 3; index++) {
      await page.locator(".co-card").nth(index).getByRole("link", { name: "View hotel & topic" }).click();
      await expect(page.locator(".co-property")).toBeVisible();
      const cells = await page.locator(".co-reference__fact").evaluateAll(nodes => nodes.map(node => {
        const r = node.getBoundingClientRect();
        return { x: r.x, y: r.y, width: r.width, height: r.height, fits: node.scrollWidth <= node.clientWidth + 1 && node.scrollHeight <= node.clientHeight + 1 };
      }));
      expect(cells).toHaveLength(6);
      expect(cells.every(cell => cell.fits)).toBe(true);
      expect(Math.max(...cells.map(cell => cell.width)) - Math.min(...cells.map(cell => cell.width))).toBeLessThanOrEqual(1);
      const columns = width === 390 ? 1 : width === 768 ? 2 : 3;
      expect(cells.filter(cell => Math.abs(cell.y - cells[0].y) < 1)).toHaveLength(columns);
      for (let start = 0; start < 6; start += columns) {
        expect(new Set(cells.slice(start, start + columns).map(cell => Math.round(cell.y))).size).toBe(1);
        expect(new Set(cells.slice(start, start + columns).map(cell => Math.round(cell.height))).size).toBe(1);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await page.getByRole("button", { name: "Back to curated opportunities" }).click();
    }
    await page.getByLabel("Switch publishing brand").selectOption("open-air-journal");
    await expect(page.locator(".co-card h2")).toHaveText("Ventana Big Sur");
    await page.getByRole("link", { name: "View hotel & topic" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ventana Big Sur");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    expect(errors).toEqual([]);
  });
}

test("curated property URLs reject mismatched topics and brands without inventing facts", async ({ page }) => {
  await page.goto("/hotels/aman-new-york?topic=fine-dining&brand=luxury-columnist");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Hotel topic unavailable");
  await page.goto("/hotels/ventana-big-sur?topic=adventure&brand=luxury-columnist");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Hotel topic unavailable");
  await page.goto("/hotels/aman-new-york");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Aman New York");
});
