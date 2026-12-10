import { expect, test, type Page } from "@playwright/test";
const storageKey = "curacity-content-projects-v1";
async function seed(page: Page, purpose = "destination", topic = true) {
  await page.goto("/");
  await page.evaluate(({ storageKey, purpose, topic }) => {
    sessionStorage.setItem("curacity-preview-publisher", "afar");
    const selection = purpose === "comparison" || purpose === "list" ? ["vale-estate", "juniper-farm"] : ["vale-estate"];
    const plan = {
      id: "focused-live-piece", publisherId: "afar", title: "", purpose: { type: purpose, other: "" },
      hotelIds: selection, expectedDate: "2027-01-01", ...(topic ? { topicId: "fine-dining", destinationId: "napa-valley" } : {}),
      claimedPurpose: { type: purpose, other: "" }, claimedHotelIds: selection, status: "in-progress",
      history: [{ status: "claimed", at: "2020-01-01T00:00:00Z" }, { status: "in-progress", at: "2020-01-02T00:00:00Z" }],
    };
    localStorage.setItem(storageKey, JSON.stringify({ version: 2, projects: [plan], drafts: [] }));
  }, { storageKey, purpose, topic });
  await page.goto("/content/focused-live-piece");
}
const readProject = (page: Page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)!).projects[0], storageKey);

test("approved layout, responsive stages, and CTA hierarchy", async ({ page }) => {
  await seed(page);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Napa Valley");
  await expect(page.getByRole("region", { name: "Story topic" })).toContainText("Fine Dining");
  await expect(page.getByRole("tab", { name: /Find hotels/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Remove .* from piece/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Mark as published", exact: true })).toHaveCSS("background-color", "rgb(64, 82, 255)");
  await expect(page.getByRole("button", { name: "Back to Gathering hotels", exact: true })).toHaveCSS("background-color", "rgb(255, 255, 255)");
  for (const width of [402, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.getByRole("navigation", { name: "Piece progress" })).toContainText("Published");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  }
  await page.screenshot({ path: "generated-artifacts/focused-content-desktop.jpg", fullPage: true });
});

test("selection stage, scoped discovery, bookmarks, save/cancel and reload", async ({ page }) => {
  await seed(page);
  await page.getByRole("button", { name: "Back to Gathering hotels", exact: true }).click();
  expect((await readProject(page)).status).toBe("claimed");
  await page.getByRole("tab", { name: /Find hotels/ }).click();
  await expect(page.getByTestId("candidate-hotel")).toHaveCount(1);
  await expect(page.getByTestId("candidate-hotel")).toHaveAttribute("data-hotel-id", "juniper-farm");
  await page.getByRole("button", { name: "Save Juniper Farm Lodge", exact: true }).click();
  await expect(page.getByRole("button", { name: "Remove Juniper Farm Lodge from saved hotels", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Add Juniper Farm Lodge to piece", exact: true }).click();
  await expect(page.getByTestId("candidate-hotel")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Return to In progress", exact: true })).toBeDisabled();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(page.getByTestId("candidate-hotel")).toHaveCount(1);
  await page.getByRole("button", { name: "Add Juniper Farm Lodge to piece", exact: true }).click();
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await page.getByRole("button", { name: "Return to In progress", exact: true }).click();
  await page.reload();
  await expect(page.getByTestId("included-hotel")).toHaveCount(2);
  expect((await readProject(page)).history.map((item: { status: string }) => item.status)).toEqual(["claimed", "in-progress", "claimed", "in-progress"]);
});

test("publication inherits the type, validates HTTP(S), and persists completion", async ({ page }) => {
  await seed(page);
  await page.getByRole("button", { name: "Mark as published", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("combobox")).toHaveCount(0);
  await dialog.getByLabel("Public article URL").fill("ftp://example.com/story");
  await dialog.getByLabel("Actual publication date").fill("2020-01-03");
   await expect(dialog.getByRole("button", { name: "Confirm publication", exact: true })).toBeDisabled();
  await expect(dialog.getByRole("alert")).toContainText("HTTP(S)");
  await dialog.getByLabel("Public article URL").fill("https://example.com/napa-guide");
  await dialog.getByRole("button", { name: "Confirm publication", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.reload();
  const project = await readProject(page);
  expect(project.status).toBe("finished");
  expect(project.publication.purpose.type).toBe("destination");
  expect(project.publication.hotelIds).toEqual(["vale-estate"]);
  await expect(page.getByRole("link", { name: "https://example.com/napa-guide" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Back to Gathering hotels", exact: true })).toHaveCount(0);
  await expect(page.getByRole("navigation", { name: "Piece progress" }).getByRole("button", { name: "Gathering hotels", exact: true })).toHaveCount(0);
});

test("legacy guides require an explicit destination without losing existing data", async ({ page }) => {
  await seed(page, "destination", false);
  await expect(page.getByRole("button", { name: "Mark as published", exact: true })).toBeDisabled();
  await expect(page.getByRole("status")).toContainText("Choose a destination");
  await page.getByRole("button", { name: "Back to Gathering hotels", exact: true }).click();
  await page.getByRole("combobox", { name: "Destination for this guide (required)", exact: true }).selectOption("napa-valley");
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await page.getByRole("button", { name: "Return to In progress", exact: true }).click();
  expect((await readProject(page)).destinationId).toBe("napa-valley");
  expect((await readProject(page)).topicId).toBeUndefined();
  expect((await readProject(page)).claimedHotelIds).toEqual(["vale-estate"]);
});

test("new gathering ideas can save before setting their publication date", async ({ page }) => {
  await page.goto("/content/new?hotel=vale-estate");
  await page.getByRole("radio", { name: /^Hotel Review/ }).check();
  await page.getByRole("button", { name: "Create piece idea", exact: true }).click();
  await page.getByRole("combobox", { name: "Topic for this piece (optional)", exact: true }).selectOption("fine-dining");
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await expect(page.getByRole("button", { name: /^Start drafting/ })).toBeDisabled();
  await page.getByLabel("Expected publication date", { exact: true }).fill("2027-01-01");
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await page.getByRole("button", { name: /^Start drafting/ }).click();
  await expect(page).toHaveURL(/\/content\/[^/?]+$/);
  await expect(page.getByRole("button", { name: "Mark as published", exact: true })).toBeVisible();
});

test("comparison and list focus remain specific and publisher changes block writes", async ({ page }) => {
  await seed(page, "comparison");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("The Vale Estate vs. Juniper Farm Lodge");
  await page.evaluate(() => sessionStorage.setItem("curacity-preview-publisher", "cnt"));
  await page.getByRole("button", { name: "Back to Gathering hotels", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("publisher");
  expect((await readProject(page)).status).toBe("in-progress");
  await seed(page, "list");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Fine Dining · Napa Valley");
});

test("publication cannot confirm a stale plan after a browser refresh event", async ({ page }) => {
  await seed(page);
  await page.getByRole("button", { name: "Mark as published", exact: true }).click();
  await page.getByRole("dialog").getByLabel("Public article URL").fill("https://example.com/story");
  await page.getByRole("dialog").getByLabel("Actual publication date").fill("2020-01-03");
  await page.evaluate((key) => {
    const state = JSON.parse(localStorage.getItem(key)!);
    state.projects[0].title = "Changed in another tab";
    localStorage.setItem(key, JSON.stringify(state));
    window.dispatchEvent(new StorageEvent("storage", { key }));
  }, storageKey);
  await page.getByRole("dialog").getByRole("button", { name: "Confirm publication", exact: true }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText("not recorded");
  expect((await readProject(page)).status).toBe("in-progress");
  expect((await readProject(page)).title).toBe("Changed in another tab");
});

test("previous progress phase reopens hotels and content type, saves and resumes the same piece", async ({ page }) => {
  await seed(page, "review");
  await page.getByRole("navigation", { name: "Piece progress" }).getByRole("button", { name: "Gathering hotels", exact: true }).click();
  const type = page.getByRole("combobox", { name: "Content type", exact: true });
  await expect(type).toBeVisible();
  await expect(type).toBeFocused();
  expect((await readProject(page)).status).toBe("claimed");
  await page.screenshot({ path: "generated-artifacts/focused-content-gathering.jpg", fullPage: true });
  await page.reload();
  await type.selectOption("comparison");
  await expect(page.getByRole("button", { name: "Save changes", exact: true })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Return to In progress", exact: true })).toBeDisabled();
  await page.getByRole("tab", { name: /Find hotels/ }).click();
  await page.getByRole("button", { name: "Add Juniper Farm Lodge to piece", exact: true }).click();
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await page.getByRole("button", { name: "Return to In progress", exact: true }).click();
  await page.reload();
  const piece = await readProject(page);
  expect(piece.id).toBe("focused-live-piece");
  expect(piece.status).toBe("in-progress");
  expect(piece.purpose.type).toBe("comparison");
  expect(piece.hotelIds).toEqual(["vale-estate", "juniper-farm"]);
  expect(piece.claimedPurpose.type).toBe("review");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("The Vale Estate vs. Juniper Farm Lodge");
  await expect(type).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Remove .* from piece/ })).toHaveCount(0);
});

test("keyboard backward navigation supports cancellation of type changes", async ({ page }) => {
  await seed(page, "review");
  const step = page.getByRole("navigation", { name: "Piece progress" }).getByRole("button", { name: "Gathering hotels", exact: true });
  await step.focus();
  await step.press("Enter");
  const type = page.getByRole("combobox", { name: "Content type", exact: true });
  await type.selectOption("other");
  await expect(page.getByLabel("Describe the purpose (required)")).toBeVisible();
  await expect(page.getByRole("button", { name: "Save changes", exact: true })).toBeDisabled();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(type).toHaveValue("review");
  await page.getByRole("button", { name: "Return to In progress", exact: true }).click();
  expect((await readProject(page)).purpose.type).toBe("review");
});
