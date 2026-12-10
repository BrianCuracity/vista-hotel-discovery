import { expect, test } from "@playwright/test";

const awardKey = "curacity-awarded-activations-v1";
const contentKey = "curacity-content-projects-v1";
const managementKey = "curacity-mission-control-overrides-v1";

test("workspace switcher and Mission Control fit phone, tablet, and desktop", async ({ page }) => {
  for (const width of [390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await page.getByRole("button", { name: "Curacity Admin", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Mission Control", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Curacity Admin", exact: true })).toHaveAttribute("aria-pressed", "true");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
    await page.getByRole("button", { name: "Publisher", exact: true }).click();
    await expect(page.getByRole("heading", { name: "My Activations", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Publisher", exact: true })).toHaveAttribute("aria-pressed", "true");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  }
});

test("Mission Control includes every award brand and persists managed changes to the publisher view", async ({ page }) => {
  await page.addInitScript(({ awardKey, contentKey }) => {
    sessionStorage.setItem("curacity-preview-publisher", "afar");
    localStorage.setItem(awardKey, JSON.stringify({
      version: 1,
      articles: [
        {
          id: "award-control-walker", brandId: "luxury-columnist", opportunityId: "walker-hotel-greenwich-village:fine-dining",
          awardedAt: "2020-01-01T12:00:00.000Z", status: "in-progress", publicationWindow: "Jan 6–13, 2020",
          publicationStart: "2020-01-06", publicationEnd: "2020-01-13", supportingHotelIds: [],
        },
        {
          id: "award-control-ventana", brandId: "open-air-journal", opportunityId: "ventana-big-sur:adventure",
          awardedAt: "2020-01-02T12:00:00.000Z", seenAt: "2020-01-02T13:00:00.000Z", status: "published",
          publicationWindow: "Jan 9–13, 2020", publicationStart: "2020-01-09", publicationEnd: "2020-01-13",
          supportingHotelIds: [], publication: { url: "https://publisher.example/ventana", recordedAt: "2020-01-12T12:00:00.000Z" },
        },
      ],
    }));
    localStorage.setItem(contentKey, JSON.stringify({
      version: 2,
      drafts: [],
      projects: [{
        id: "legacy-control-project", publisherId: "afar", title: "Legacy assignment", purpose: { type: "review", other: "" },
        hotelIds: ["vale-estate"], expectedDate: "2020-01-13", topicId: "fine-dining", claimedPurpose: { type: "review", other: "" },
        claimedHotelIds: ["vale-estate"], status: "in-progress",
        history: [{ status: "claimed", at: "2020-01-01T12:00:00.000Z" }, { status: "in-progress", at: "2020-01-02T12:00:00.000Z" }],
      }],
    }));
  }, { awardKey, contentKey });
  await page.goto("/mission-control");
  await expect(page.getByRole("heading", { name: "Mission Control" })).toBeVisible();
  await expect(page.locator(".mc-row")).toHaveCount(3);
  await expect(page.locator(".mc-status.completed")).toBeVisible();

  await page.getByLabel("Search", { exact: true }).fill("Walker");
  await expect(page.locator(".mc-row")).toHaveCount(1);
  await page.locator(".mc-row").click();
  await expect(page.getByRole("heading", { name: /Walker Hotel Greenwich Village/ })).toBeVisible();
  page.on("dialog", dialog => dialog.accept());
  await page.getByLabel("Extended deadline").fill("2020-01-20");
  await page.getByRole("button", { name: "Extend date" }).click();
  await page.getByLabel("Reassign to hotel").selectOption("mercer-house");
  await page.getByRole("button", { name: "Reassign hotel" }).click();
  await expect(page.getByText(/Topic and deadline were preserved/)).toBeVisible();
  const change = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), managementKey);
  expect(change.overrides["award:award-control-walker"].hotelId).toBe("mercer-house");
  expect(change.overrides["award:award-control-walker"].dueDate).toBe("2020-01-20");

  await page.getByRole("button", { name: "Publisher", exact: true }).click();
  await expect(page).toHaveURL(/\/content$/);
  await expect(page.locator(".aa-card").filter({ hasText: "The Mercer House" })).toContainText("Jan 20, 2020");
  await page.reload();
  await expect(page.locator(".aa-card").filter({ hasText: "The Mercer House" })).toContainText("Jan 20, 2020");

  await page.getByRole("button", { name: "Curacity Admin", exact: true }).click();
  await expect(page).toHaveURL(/\/mission-control$/);
  await page.getByLabel("Search", { exact: true }).fill("");
  await page.getByRole("combobox", { name: "Publisher" }).selectOption({ label: "Open Air Journal" });
  await expect(page.locator(".mc-row")).toHaveCount(1);
  await expect(page.locator(".mc-row")).toContainText("Ventana Big Sur");
});

test("Mission Control protects unreadable management data and shows honest notification state", async ({ page }) => {
  await page.addInitScript(({ managementKey, awardKey }) => {
    localStorage.setItem(managementKey, "{broken");
    localStorage.setItem(awardKey, JSON.stringify({
      version: 1,
      articles: [{
        id: "award-notification-state", brandId: "luxury-columnist", opportunityId: "walker-hotel-greenwich-village:fine-dining",
        awardedAt: "2020-01-01T12:00:00.000Z", status: "in-progress", publicationWindow: "Jan 6–13, 2020",
        publicationStart: "2020-01-06", publicationEnd: "2020-01-13", supportingHotelIds: [],
      }],
    }));
  }, { managementKey, awardKey });
  await page.goto("/mission-control");
  await expect(page.locator(".mc-alert").filter({ hasText: "management actions are disabled" })).toBeVisible();
  await page.locator(".mc-row").click();
  await expect(page.getByText(/No sent reminder is recorded/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Extend date" })).toBeDisabled();
  expect(await page.evaluate(key => localStorage.getItem(key), managementKey)).toBe("{broken");
});
