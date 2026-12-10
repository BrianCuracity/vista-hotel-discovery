import { test, expect } from "@playwright/test";

const navName = /Interested hotel topics/;
const express = "Express interest in Architecture & Design at Aman New York";
const remove = "Remove interest in Architecture & Design at Aman New York";
const edit = "Edit interest in Architecture & Design at Aman New York";

async function expressAndConfirm(page: import("@playwright/test").Page) {
  await page.getByRole("button", { name: express }).click();
  await page.getByRole("button", { name: "Save interest" }).click();
}

test("the whole placard opens the PDP while interest remains an independent action", async ({ page }) => {
  await page.goto("/");
  const card = page.locator(".co-card").filter({ has: page.getByRole("heading", { name: "Aman New York", exact: true }) });
  await expect(card.getByRole("button", { name: "View hotel & topic" })).toHaveCount(0);
  await expect(card.locator(".co-view")).toHaveCount(0);
  await expressAndConfirm(page);
  await expect(page).toHaveURL(/\/$/);
  await expect(card.getByRole("button", { name: edit })).toHaveAttribute("aria-pressed", "true");
  // The top-left of the card is its photograph, not the title link.
  await card.click({ position: { x: 20, y: 20 } });
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Aman New York");
  await expect(page).toHaveURL(/\/hotels\/aman-new-york\?topic=architecture&brand=luxury-columnist/);
  await page.getByRole("button", { name: "Back to curated opportunities" }).click();
  const link = card.getByRole("link", { name: /View hotel & topic/ });
  await link.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Aman New York");
  await page.getByRole("button", { name: navName }).click();
  await page.locator(".co-card").click({ position: { x: 20, y: 20 } });
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Aman New York");
  await expect(page.getByRole("button", { name: "Back to interested hotel topics" })).toBeVisible();
});

test("interest appears immediately in the nav and collection, with full PDP and withdrawal", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: navName })).toContainText("0");
  await expressAndConfirm(page);
  await expect(page.getByRole("button", { name: navName })).toContainText("1");
  await page.getByRole("button", { name: navName }).click();
  await expect(page).toHaveURL(/\/interested$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Interested hotel topics");
  await expect(page.locator(".co-card")).toHaveCount(1);
  await expect(page.locator(".co-card h2")).toHaveText("Aman New York");
  await expect(page.locator(".co-card")).toContainText("not assigned by Curacity");
  await page.reload();
  await expect(page.locator(".co-card")).toHaveCount(1);
  await page.getByRole("link", { name: "View hotel & topic" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Aman New York");
  await expect(page.getByRole("button", { name: edit })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: remove }).click();
  await expect(page.getByRole("button", { name: navName })).toContainText("0");
  await page.getByRole("button", { name: "Back to interested hotel topics" }).click();
  await expect(page.getByRole("heading", { name: "No interested hotel topics yet." })).toBeVisible();
  await page.getByRole("button", { name: "Explore opportunities" }).click();
  await expect(page.getByRole("button", { name: express })).toHaveAttribute("aria-pressed", "false");
});

test("existing browser selections are retained, and brands have independent collections and counts", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => {
    localStorage.setItem("curacity-curated-interest-v1", JSON.stringify({
      "luxury-columnist": ["aman-new-york:architecture"],
      "open-air-journal": ["ventana-big-sur:adventure"],
    }));
    localStorage.setItem("curacity-discovery-saved-hotels", JSON.stringify(["mercer-house"]));
  });
  await page.reload();
  await page.getByRole("button", { name: navName }).click();
  await expect(page.locator(".co-card h2")).toHaveText("Aman New York");
  await page.getByLabel("Switch publishing brand").selectOption("open-air-journal");
  await expect(page.locator(".co-card h2")).toHaveText("Ventana Big Sur");
  await expect(page.getByRole("button", { name: navName })).toContainText("1");
  await page.reload();
  await expect(page.getByLabel("Switch publishing brand")).toHaveValue("open-air-journal");
  await expect(page.locator(".co-card h2")).toHaveText("Ventana Big Sur");
  await page.getByRole("button", { name: "Remove interest in Adventure at Ventana Big Sur" }).click();
  await expect(page.locator(".co-card")).toHaveCount(0);
  await expect(page.getByRole("button", { name: navName })).toContainText("0");
  await page.getByLabel("Switch publishing brand").selectOption("luxury-columnist");
  await expect(page.locator(".co-card h2")).toHaveText("Aman New York");
  await expect(page.getByRole("button", { name: navName })).toContainText("1");
});

test("unreadable interest data is not overwritten or reported as an empty collection", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("curacity-curated-interest-v1", "{invalid"));
  await page.goto("/interested");
  await expect(page.getByRole("alert")).toContainText("Existing browser data has not been changed");
  await expect(page.getByRole("heading", { name: "No interested hotel topics yet." })).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem("curacity-curated-interest-v1"))).toBe("{invalid");
  await page.getByRole("button", { name: "Discover", exact: true }).click();
  await expect(page.getByRole("button", { name: express })).toBeDisabled();
});

test("a failed write does not show interest or increment the count", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key, value) {
      if (key === "curacity-curated-interest-v1") throw new DOMException("Blocked", "QuotaExceededError");
      return original.call(this, key, value);
    };
  });
  await page.getByRole("button", { name: express }).click();
  await page.getByRole("button", { name: "Save interest" }).click();
  await expect(page.locator(".co-feedback")).toContainText("could not be saved");
  await expect(page.getByRole("button", { name: "Save interest" })).toBeVisible();
  await expect(page.getByRole("button", { name: navName })).toContainText("0");
});

for (const width of [390, 768, 1280]) {
  test(`interest collection and badge work at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await expressAndConfirm(page);
    await page.getByRole("button", { name: navName }).click();
    await expect(page.locator(".co-card h2")).toHaveText("Aman New York");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.getByRole("button", { name: remove }).click();
    await expect(page.locator(".co-card")).toHaveCount(0);
  });
}
