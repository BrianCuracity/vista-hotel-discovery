import { test, expect, type Page } from "@playwright/test";
const key = "curacity-mission-planning-v1";
const awardsKey = "curacity-awarded-activations-v1";
async function seed(page: Page, patch = {}, bonus = false) {
  await page.clock.setFixedTime(new Date("2026-11-04T15:00:00Z"));
  await page.goto("/");
  await page.evaluate(({ key, awardsKey, patch, bonus }) => {
    localStorage.clear();
    const slot = { id: "move-me", hotelId: "mercer-house", periodId: "p", topicId: "fine-dining", target: "",
      planningMonth: "2026-12", interestBy: "2026-12-17", status: "visible", allocation: bonus ? "bonus" : "base",
      ...(bonus ? { bonusId: "grant" } : {}), recipients: ["luxury-columnist"],
      offers: [{ topicId: "fine-dining", recipients: ["luxury-columnist"] }, { topicId: "architecture", recipients: ["design-dispatch"] }], ...patch };
    localStorage.setItem(key, JSON.stringify({ version: 1, revision: 1, hotelSetupVersion: 1, exampleTimelineVersion: 1, pastPublicationExamplesVersion: 1,
      definitions: [["fine-dining", "Fine Dining"], ["architecture", "Architecture & Design"]].map(([id, name]) => ({
        id, name, kind: "topic", description: "", relatedIds: [], retired: false, source: "Fixture" })),
      periods: [{ id: "p", hotelId: "mercer-house", start: "2026-11-01", end: "2027-10-31", tier: "Select", reservationsInitialized: true,
        bonuses: bonus ? [{ id: "grant", amount: 1, reason: "Launch", at: "2026-11-01T12:00:00Z" }] : [], history: [] }],
      slots: [slot, { ...slot, id: "occupied", allocation: "base", bonusId: undefined, planningMonth: "2027-03", status: "draft" }],
    }));
    localStorage.setItem(awardsKey, JSON.stringify({ version: 1, articles: [] }));
    localStorage.setItem("curacity-curated-interest-v1", JSON.stringify({ version: 2,
      interests: { "luxury-columnist": ["mercer-house:fine-dining:move-me"] }, proposals: {} }));
  }, { key, awardsKey, patch, bonus });
  await page.goto("/mission-control?section=annual&view=plan&reservation=move-me&planFrom=2026-11&planTo=2026-12");
  await expect(page.getByRole("dialog", { name: "The Mercer House", exact: true })).toBeVisible();
}
const stored = (page: Page) => page.evaluate(key => JSON.parse(localStorage.getItem(key)!), key);
const moveDialog = (page: Page) => page.getByRole("dialog", { name: "Move activation", exact: true });
async function openMove(page: Page, month = "2027-03") {
  await page.getByRole("button", { name: "Move to another month", exact: true }).click();
  const dialog = moveDialog(page);
  await expect(dialog).toBeVisible();
  await dialog.getByLabel("Move to delivery month").fill(month);
  return dialog;
}
for (const bonus of [false, true]) {
  test(`drag ${bonus ? "bonus" : "base"} activation directly into the next month without opening a panel`, async ({ page }) => {
    await seed(page, {}, bonus);
    await page.goto("/mission-control?section=annual&view=plan&planFrom=2026-11&planTo=2027-03");
    const before = await stored(page);
    const marker = page.locator("#aam-slot-move-me");
    await expect(marker).toHaveAttribute("draggable", "true");
    const target = page.locator('td[data-drop-hotel="mercer-house"][data-drop-month="2027-01"]');
    await marker.dragTo(target);
    await expect.poll(async () => (await stored(page)).slots.find((s: { id: string }) => s.id === "move-me").planningMonth).toBe("2027-01");
    await expect(target.locator("#aam-slot-move-me")).toBeVisible();
    await expect(page.locator(".aam-panel")).toHaveCount(0);
    const after = await stored(page);
    expect(after.slots).toHaveLength(before.slots.length);
    expect(after.periods).toEqual(before.periods);
    expect(after.slots[0].offers).toEqual(before.slots[0].offers);
    expect(after.slots[0].allocation).toBe(before.slots[0].allocation);
    expect(after.slots[0].interestBy).toBe("2027-01-17");
    await page.reload();
    await expect(target.locator("#aam-slot-move-me")).toBeVisible();
  });
}

test("keyboard quick move works and invalid staff-deadline moves leave data intact", async ({ page }) => {
  await seed(page);
  await page.setViewportSize({ width: 768, height: 960 });
  await page.goto("/mission-control?section=annual&view=plan&planFrom=2026-11&planTo=2027-03");
  await page.locator("#aam-slot-move-me").press("Alt+ArrowRight");
  await expect.poll(async () => (await stored(page)).slots[0].planningMonth).toBe("2027-01");
  await expect(page.locator(".aam-panel")).toHaveCount(0);
  await seed(page, { claimDeadlineOverride: true, interestBy: "2026-12-31" });
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto("/mission-control?section=annual&view=plan&planFrom=2026-11&planTo=2027-03");
  const before = await stored(page);
  await page.locator("#aam-slot-move-me").press("Alt+ArrowLeft");
  await expect(page.locator(".aam-drag-message")).toContainText("Explicitly choose a valid replacement");
  expect(await stored(page)).toEqual(before);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});

test("dragging cannot change hotel or leave the subscription year", async ({ page }) => {
  await seed(page);
  await page.goto("/mission-control?section=annual&view=plan&planFrom=2026-12&planTo=2027-11");
  const before = await stored(page);
  const marker = page.locator("#aam-slot-move-me");
  const otherHotel = page.locator('td[data-drop-month="2026-12"]:not([data-drop-hotel="mercer-house"])').first();
  await marker.dragTo(otherHotel);
  expect(await stored(page)).toEqual(before);
  const outsideYear = page.locator('td[data-drop-hotel="mercer-house"][data-drop-month="2027-11"]');
  await marker.dragTo(outsideYear);
  expect(await stored(page)).toEqual(before);
  await expect(page.locator(".aam-panel")).toHaveCount(0);
});

test("regular and bonus moves keep identity, totals, selection, occupied target and topic rows in sync", async ({ page }) => {
  for (const bonus of [false, true]) {
    await seed(page, {}, bonus);
    const before = await stored(page);
    const interestBefore = await page.evaluate(() => localStorage.getItem("curacity-curated-interest-v1"));
    const dialog = await openMove(page);
    await expect(dialog).toContainText(bonus ? "Bonus article" : "Subscribed allocation");
    await expect(dialog).toContainText("removes the offer from current publisher availability");
    await expect(dialog).toContainText("March 17, 2027");
    await dialog.getByRole("button", { name: "Confirm move", exact: true }).click();
    await expect(dialog).toHaveCount(0);
    const after = await stored(page);
    expect(after.slots).toHaveLength(before.slots.length);
    expect(after.slots[0]).toMatchObject({ id: "move-me", planningMonth: "2027-03", allocation: bonus ? "bonus" : "base", interestBy: "2027-03-17" });
    expect(after.slots[1]).toEqual(before.slots[1]);
    expect(after.periods).toEqual(before.periods);
    expect(after.slots[0].offers).toEqual(before.slots[0].offers);
    expect(await page.evaluate(() => localStorage.getItem("curacity-curated-interest-v1"))).toBe(interestBefore);
    expect(after.slots[0].history.at(-1).text).toContain("2026-12 to 2027-03");
    await expect(page.locator(".aam-delivery-month")).toContainText("Mar 2027");
    await expect(page.getByLabel("From month", { exact: true })).toHaveValue("2027-03");
    const destination = page.getByRole("cell", { name: "The Mercer House, Mar 2027, 2 activations", exact: true });
    await expect(destination.locator("#aam-slot-move-me")).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("Escape");
    await expect(destination).toBeInViewport();
    await expect(page.locator(".aam-grid tfoot td").first()).toContainText("2");
    await page.clock.setFixedTime(new Date("2027-02-01T15:00:00Z"));
    await page.goto("/mission-control?section=activations&view=marketplace");
    const rows = page.locator(".aw-marketplace-table tbody tr").filter({ hasText: "2027-03" });
    await expect(rows).toHaveCount(2);
    await expect(rows.filter({ hasText: "Fine Dining" })).toContainText("Luxury Columnist");
    await expect(rows.filter({ hasText: "Architecture & Design" })).toContainText("Design Dispatch");
  }
});
test("cancel, same month, invalid month, keyboard and responsive focus never change storage", async ({ page }) => {
  await seed(page);
  for (const size of [{ width: 390, height: 844 }, { width: 820, height: 1180 }, { width: 1440, height: 900 }]) {
    await page.setViewportSize(size);
    const before = await stored(page);
    await page.getByRole("button", { name: "Move to another month", exact: true }).focus();
    await page.keyboard.press("Enter");
    const dialog = moveDialog(page);
    await expect(dialog.getByLabel("Move to delivery month")).toBeFocused();
    await expect(dialog.getByRole("button", { name: "Confirm move", exact: true })).toBeDisabled();
    await dialog.getByLabel("Move to delivery month").fill("2027-11");
    await expect(dialog.getByRole("button", { name: "Confirm move", exact: true })).toBeDisabled();
    await dialog.getByLabel("Move to delivery month").fill("2027-03");
    await dialog.getByRole("button", { name: "Cancel", exact: true }).focus();
    await page.keyboard.press("Tab");
    await expect(dialog.getByRole("button", { name: "Close move confirmation" })).toBeFocused();
    expect(await dialog.evaluate(el => el.getBoundingClientRect().width <= innerWidth)).toBe(true);
    await page.screenshot({ path: `generated-artifacts/move-dialog-${size.width}.jpg` });
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Move to another month", exact: true })).toBeFocused();
    expect(await stored(page)).toEqual(before);
  }
});
test("staff overrides remain visible, retain valid dates, and require invalid dates to be explicitly replaced", async ({ page }) => {
  await seed(page, { claimDeadlineOverride: true, interestBy: "2026-12-20" });
  const dialog = await openMove(page, "2026-11");
  await expect(dialog.getByLabel("Staff interest deadline")).toHaveValue("2026-12-20");
  await expect(dialog).toContainText("valid replacement is required");
  await expect(dialog.getByRole("button", { name: "Confirm move", exact: true })).toBeDisabled();
  await dialog.getByLabel("Move to delivery month").fill("2027-03");
  await expect(dialog.getByLabel("Staff interest deadline")).toHaveValue("2026-12-20");
  await dialog.getByLabel("Move to delivery month").fill("2026-11");
  await dialog.getByLabel("Staff interest deadline").fill("2026-11-20");
  await dialog.getByRole("button", { name: "Confirm move", exact: true }).click();
  expect((await stored(page)).slots[0]).toMatchObject({ claimDeadlineOverride: true, interestBy: "2026-11-20", planningMonth: "2026-11" });
});
test("unsaved edits require save or explicit discard; cancelling move keeps edits", async ({ page }) => {
  await seed(page, { status: "draft" });
  const notes = page.getByRole("textbox", { name: "Staff notes", exact: true });
  await notes.fill("Keep these editorial notes");
  await page.getByRole("button", { name: "Move to another month", exact: true }).click();
  await expect(moveDialog(page)).toHaveCount(0);
  await expect(page.getByText("You have unsaved article-plan edits.", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Keep editing without moving" }).click();
  await expect(notes).toHaveValue("Keep these editorial notes");
  await page.getByRole("button", { name: "Move to another month", exact: true }).click();
  await page.getByRole("button", { name: "Save edits and continue", exact: true }).click();
  await expect(moveDialog(page)).toBeVisible();
  await moveDialog(page).getByLabel("Move to delivery month").fill("2027-03");
  await moveDialog(page).getByRole("button", { name: "Confirm move", exact: true }).click();
  expect((await stored(page)).slots[0]).toMatchObject({ planningMonth: "2027-03", notes: "Keep these editorial notes", status: "draft" });
});
test("cross-tab claim rejects the move without month or history changes", async ({ page, context }) => {
  await seed(page);
  const dialog = await openMove(page);
  const other = await context.newPage();
  await other.clock.install({ time: new Date("2026-11-04T15:00:00Z") });
  await other.goto("/");
  await other.evaluate(async () => {
    // @ts-expect-error browser module served by Vite
    const { saveMarketplaceClaim } = await import("/src/hotel-discovery/marketplaceClaim.ts");
    await saveMarketplaceClaim(localStorage, navigator.locks, "luxury-columnist", "mercer-house:fine-dining:move-me", "2026-12-26");
  });
  const claimed = await stored(page);
  await dialog.getByRole("button", { name: "Confirm move", exact: true }).click();
  await expect(dialog.getByRole("alert")).toContainText(/claimed|Refresh|reopen/);
  expect(await stored(page)).toEqual(claimed);
  await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(page.getByRole("button", { name: "Move to another month", exact: true })).toHaveCount(0);
  await other.close();
});
test("discard is explicit and cancelling the move never applies discarded edits", async ({ page }) => {
  await seed(page);
  await page.getByRole("textbox", { name: "Staff notes", exact: true }).fill("Discard this note");
  const before = await stored(page);
  await page.getByRole("button", { name: "Move to another month", exact: true }).click();
  await page.getByRole("button", { name: "Discard edits and continue", exact: true }).click();
  await expect(moveDialog(page)).toBeVisible();
  await moveDialog(page).getByRole("button", { name: "Cancel", exact: true }).click();
  expect(await stored(page)).toEqual(before);
});
test("denied writes and cross-tab planning changes leave the move and history unapplied", async ({ page, context }) => {
  await seed(page);
  const dialog = await openMove(page);
  const before = await stored(page);
  await page.evaluate(key => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, value) {
      if (k === key) throw new DOMException("Denied", "QuotaExceededError");
      original.call(this, k, value);
    };
  }, key);
  await dialog.getByRole("button", { name: "Confirm move", exact: true }).click();
  await expect(dialog.getByRole("alert")).toContainText("Nothing was committed");
  expect(await stored(page)).toEqual(before);
  await page.reload();
  const retry = await openMove(page);
  const other = await context.newPage();
  await other.goto("/");
  await other.evaluate(key => {
    const state = JSON.parse(localStorage.getItem(key)!);
    state.slots[1].notes = "Another staff edit";
    state.revision++;
    localStorage.setItem(key, JSON.stringify(state));
  }, key);
  const concurrent = await stored(page);
  await retry.getByRole("button", { name: "Confirm move", exact: true }).click();
  await expect(retry.getByRole("alert")).toContainText("Planning data changed");
  expect(await stored(page)).toEqual(concurrent);
  await other.close();
});
test("cancelled, published and unresolved legacy allocations never offer the move action", async ({ page }) => {
  await seed(page, { status: "withdrawn" });
  await expect(page.getByRole("button", { name: "Move to another month", exact: true })).toHaveCount(0);
  await seed(page, { allocation: undefined });
  await expect(page.getByRole("button", { name: "Move to another month", exact: true })).toHaveCount(0);
  await seed(page);
  await page.evaluate(async () => {
    // @ts-expect-error browser module served by Vite
    const { saveMarketplaceClaim } = await import("/src/hotel-discovery/marketplaceClaim.ts");
    // @ts-expect-error browser module served by Vite
    const { recordPublication } = await import("/src/hotel-discovery/awardedActivationModel.ts");
    await saveMarketplaceClaim(localStorage, navigator.locks, "luxury-columnist", "mercer-house:fine-dining:move-me", "2026-12-26");
    const awards = JSON.parse(localStorage.getItem("curacity-awarded-activations-v1")!);
    localStorage.setItem("curacity-awarded-activations-v1", JSON.stringify(recordPublication(awards, "luxury-columnist", awards.articles[0].id, "https://example.com/published", new Date().toISOString())));
  });
  await page.reload();
  await expect(page.locator(".aam-lifecycle")).toContainText("Published");
  await expect(page.getByRole("button", { name: "Move to another month", exact: true })).toHaveCount(0);
});
