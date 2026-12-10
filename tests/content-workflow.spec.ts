import { expect, test, type Page } from "@playwright/test";

const key = "curacity-content-projects-v1";
const savedKey = "curacity-discovery-saved-hotels";
async function store(page: Page) {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), key);
}
async function setup(page: Page) {
  await page.addInitScript(() => sessionStorage.setItem("curacity-preview-publisher", "afar"));
  await page.goto("/content/new");
  await page.getByRole("radio", { name: /^Hotel Review/ }).check();
  await page.getByRole("button", { name: "Create piece idea" }).click();
  await page.getByText("Add a working title (optional)", { exact: true }).click();
  await page.getByLabel("Project title", { exact: true }).fill("Browser workflow test");
  await page.getByLabel(/^Expected publication date/).fill("2020-01-01");
}
async function findHotel(page: Page, name: string) {
  await page.getByRole("combobox", { name: "Search hotels, topics, or destinations" }).fill(name);
  await page.getByRole("button", { name: "Explore", exact: true }).click();
}
async function addHotel(page: Page, name: string) {
  await findHotel(page, name);
  await page.getByRole("button", { name: "Add to project", exact: true }).click();
}

test("eight purposes, selection rules, search/details/saves and reloadable draft", async ({ page }) => {
  await setup(page);
  const names = ["Hotel Review", "Comparison", "Curated List", "Destination Guide", "News", "Feature/Profile", "Practical Guide/FAQ", "Other (specify)"];
  for (const name of names) {
    const radio = page.getByRole("radio", { name, exact: false });
    await radio.check();
    await expect(radio).toBeChecked();
  }
  await page.getByRole("textbox", { name: "Describe the main purpose", exact: true }).fill("1234567");
  await addHotel(page, "The Mercer House");
  await page.getByRole("button", { name: "Start drafting" }).click();
  await expect(page).toHaveURL(/\/content\/new/);
  await expect(page.getByText(/meaningful word/).first()).toBeVisible();
  await page.getByRole("textbox", { name: "Describe the main purpose", exact: true }).fill("Personal travel essay");
  await page.getByRole("button", { name: "View hotel", exact: false }).click();
  await expect(page.getByRole("heading", { name: "Overview", exact: true })).toBeVisible();
  await expect(page.getByText(/eight-seat chef/).first()).toBeVisible();
  await page.getByRole("button", { name: "Save The Mercer House", exact: true }).click();
  await expect(page.getByRole("button", { name: "Remove The Mercer House from saved hotels" })).toHaveAttribute("aria-pressed", "true");
  await page.getByLabel("Browse saved hotels only").check();
  await expect(page.locator(".hd-picker-result")).toHaveCount(1);
  await page.getByLabel("Browse saved hotels only").uncheck();
  await findHotel(page, "");
  await page.getByRole("combobox", { name: "Topic", exact: true }).selectOption("fine-dining");
  await page.getByRole("combobox", { name: "Destination", exact: true }).selectOption("miami");
  await expect(page.locator(".hd-picker-result")).toHaveCount(2);
  await page.getByRole("button", { name: "Clear topic", exact: true }).click();
  await expect(page.locator(".hd-picker-result")).toHaveCount(3);
  await expect(page.getByRole("combobox", { name: "Destination", exact: true })).toHaveValue("miami");
  await addHotel(page, "Tideglass Miami");
  await page.getByRole("radio", { name: /^Hotel Review/ }).check();
  await expect(page.getByText("A Hotel Review requires exactly one hotel.").first()).toBeVisible();
  await page.getByRole("radio", { name: /^Comparison/ }).check();
  const before = await store(page);
   expect(before.drafts[0].hotelIds).toEqual(["mercer-house", "tideglass"]);
  await page.reload();
  await expect(page.getByLabel("Project title", { exact: true })).toHaveValue("Browser workflow test");
   expect((await store(page)).drafts).toEqual(before.drafts);
  await page.getByRole("button", { name: "Discover", exact: true }).click();
  await page.goto("/hotels/mercer-house?topic=wellness");
  await expect(page.getByRole("heading", { name: "The Mercer House" })).toBeVisible();
   await page.goto(`/content/new?draft=${before.drafts[0].id}`);
   expect((await store(page)).drafts[0].hotelIds).toEqual(["mercer-house", "tideglass"]);
  await expect(page.getByRole("radio", { name: /^Comparison/ })).toBeChecked();
});

test("claim, edit, start, final-type validation and publication survive reload", async ({ page }) => {
  await setup(page);
  await page.getByRole("radio", { name: /^Curated List/ }).check();
  await addHotel(page, "The Mercer House");
  await page.getByRole("button", { name: "Start drafting" }).click();
  await expect(page).toHaveURL(/\/content\/new/);
  await expect(page.getByText(/require at least two hotels/).first()).toBeVisible();
  await addHotel(page, "Tideglass Miami");
   const draftId = (await store(page)).drafts[0].id;
  await page.getByRole("button", { name: "Start drafting" }).evaluate((button: HTMLButtonElement) => { button.click(); button.click(); });
  await expect(page).toHaveURL(new RegExp(`/content/${draftId}$`));
  await expect(page.locator(".hd-content-stages [aria-current=step]")).toContainText("In progress");
  await expect(page.getByText(/date passed/)).toBeVisible();
  await page.getByRole("button", { name: "My Activations", exact: true }).click();
  await expect(page.locator(".hd-project-row")).toContainText("The Mercer House");
  await expect(page.locator(".hd-project-row")).toContainText("AFAR");
  await page.locator(".hd-project-row").click();
  await page.getByRole("button", { name: "Edit unfinished plan" }).click();
  await page.getByLabel("Project title", { exact: true }).fill("An edited travel piece");
  await page.getByLabel(/^Expected publication date/).fill("2020-02-02");
  await page.getByRole("radio", { name: /^Other \(specify\)/ }).check();
  await page.getByRole("textbox", { name: "Describe the main purpose", exact: true }).fill("An editorial travel essay");
  await page.getByRole("button", { name: "Remove Tideglass Miami from project", exact: true }).click();
  await addHotel(page, "Paloma House");
  await page.getByRole("button", { name: "Save plan changes" }).click();
  expect((await store(page)).projects[0].claimedPurpose.type).toBe("list");
  expect((await store(page)).projects[0].status).toBe("in-progress");
  await page.getByRole("button", { name: "Record publication" }).click();
  await expect(page.getByRole("button", { name: "Start drafting" })).toHaveCount(0);
  await expect(page.locator(".hd-finish-panel .hd-selection-summary")).toContainText("Paloma House");
  const finish = page.getByRole("button", { name: "Mark as published" });
  await expect(finish).toBeEnabled();
  await expect(page.locator(".hd-publication-type-summary")).toContainText("Other (specify): An editorial travel essay");
  await expect(page.getByRole("radio")).toHaveCount(0);
  await page.getByRole("button", { name: "Change content type", exact: true }).click();
  await page.getByRole("radio", { name: /^Hotel Review/ }).check();
  await page.getByLabel("Published-content URL").fill("https://example.com/story");
  await page.getByLabel("Actual publication date").fill("2020-01-02");
  await finish.click();
  await expect(page.getByText(/requires exactly one hotel/).last()).toBeVisible();
  await page.getByRole("radio", { name: /^Feature\/Profile/ }).check();
  await expect(finish).toBeEnabled();
  await page.getByLabel("Published-content URL").fill("javascript:alert(1)");
  await page.getByLabel("Actual publication date").fill("2020-01-02");
  await finish.click();
  await expect(page.locator(".hd-content-validation").last()).toContainText("HTTP(S)");
  await page.getByLabel("Published-content URL").fill("https://example.com/published-story");
  await page.getByLabel("Actual publication date").fill("9999-01-01");
  await finish.click();
  await expect(page.locator(".hd-content-validation").last()).toContainText("not in the future");
  await page.getByLabel("Actual publication date").fill("2020-01-02");
  await finish.click();
  await expect(page.locator(".hd-published-panel")).toBeVisible();
  await expect(page.getByRole("link", { name: "Open final published content" })).toHaveAttribute("href", "https://example.com/published-story");
  await expect(page.getByRole("button", { name: "Edit unfinished plan" })).toHaveCount(0);
  await expect(page.locator(".hd-status").first()).toHaveText("Published");
  const finished = await store(page);
  expect(finished.projects).toHaveLength(1);
  expect(finished.projects[0].history.map((e: { status: string }) => e.status)).toEqual(["claimed", "in-progress", "finished"]);
  expect(finished.projects[0].purpose.other).toBe("An editorial travel essay");
  expect(finished.projects[0].publication.purpose.type).toBe("feature");
  await page.reload();
  expect(await store(page)).toEqual(finished);
  await expect(page.locator(".hd-published-panel")).toBeVisible();
});

test("write failures never commit claims or discard the visible draft; corrupt data is protected", async ({ page }) => {
  await setup(page);
  await page.getByRole("radio", { name: /^Hotel Review/ }).check();
  await addHotel(page, "The Mercer House");
  const before = await store(page);
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    (window as unknown as { restore: () => void }).restore = () => { Storage.prototype.setItem = original; };
    Storage.prototype.setItem = () => { throw new DOMException("Test storage full", "QuotaExceededError"); };
  });
  await page.getByLabel("Project title", { exact: true }).fill("Unsaved title stays visible");
  await expect(page.getByLabel("Project title", { exact: true })).toHaveValue("Unsaved title stays visible");
  await expect(page.locator(".hd-content-error")).toContainText("not committed");
  await page.getByRole("button", { name: "Start drafting" }).click();
  await expect(page).toHaveURL(/\/content\/new/);
  expect(await store(page)).toEqual(before);
  await page.evaluate(() => (window as unknown as { restore: () => void }).restore());
  await page.getByRole("button", { name: "Start drafting" }).click();
  await expect(page).not.toHaveURL(/\/content\/new/);
  expect((await store(page)).projects[0].title).toBe("Unsaved title stays visible");
  await page.evaluate((key) => localStorage.setItem(key, "{broken"), key);
  await page.goto("/content/new");
  await expect(page.locator(".hd-content-error")).toContainText("invalid");
   await expect(page.getByRole("button", { name: "Create piece idea" })).toBeDisabled();
  expect(await page.evaluate((key) => localStorage.getItem(key), key)).toBe("{broken");
});

test("storage read denial is explicit", async ({ page }) => {
  await page.addInitScript(() => {
    const original = Storage.prototype.getItem;
    Storage.prototype.getItem = function (key) {
      if (key === "curacity-content-projects-v1") throw new DOMException("Denied", "SecurityError");
      return original.call(this, key);
    };
  });
  await page.goto("/content/new");
  await expect(page.locator(".hd-content-error")).toContainText("unavailable");
   await expect(page.getByRole("button", { name: "Create piece idea" })).toBeDisabled();
});

test("a draft claimed in another tab cannot be restored or overwrite newer projects", async ({ page, context }) => {
  await setup(page);
  await page.getByRole("radio", { name: /^Hotel Review/ }).check();
  await addHotel(page, "The Mercer House");
   const claimedId = (await store(page)).drafts[0].id;
  const staleTab = await context.newPage();
  // Suppress events to cover edits before the browser delivers its storage event.
  await staleTab.addInitScript(() => window.addEventListener("storage", (event) => event.stopImmediatePropagation()));
   await staleTab.goto(`/content/new?draft=${claimedId}`);
   await staleTab.getByText("Add a working title (optional)", { exact: true }).click();
  await expect(staleTab.getByLabel("Project title", { exact: true })).toHaveValue("Browser workflow test");
  const watchingTab = await context.newPage();
   await watchingTab.goto(`/content/new?draft=${claimedId}`);
  await page.getByRole("button", { name: "Start drafting" }).click();
  await expect(page).toHaveURL(new RegExp(`/content/${claimedId}$`));
  await expect(watchingTab.getByText("This piece has already moved on.")).toBeVisible();
  await expect(watchingTab.getByRole("button", { name: "Start drafting" })).toHaveCount(0);
  await staleTab.getByLabel("Project title", { exact: true }).fill("Stale edit must not overwrite claim");
  await expect(staleTab.getByText("This piece has already moved on.")).toBeVisible();
  await expect(staleTab.locator(".hd-content-error")).toContainText("another tab");
  const state = await store(page);
  expect(state.projects).toHaveLength(1);
  expect(state.projects[0].id).toBe(claimedId);
  expect(state.projects[0].title).toBe("Browser workflow test");
   expect(state.drafts).toEqual([]);
  await staleTab.goto(`/content/${claimedId}`);
  await staleTab.reload();
  await expect(staleTab.getByRole("heading", { name: "Browser workflow test", exact: true })).toBeVisible();
  await expect(staleTab.locator(".hd-content-error")).toHaveCount(0);
  expect(await store(staleTab)).toEqual(state);
});

test("homepage exploration choices are clear, unclipped and keyboard accessible at every size", async ({ page }) => {
  for (const width of [320, 390, 820, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const doors = page.getByRole("region", { name: "Choose how to explore" });
    await expect(doors.locator(".hd-door")).toHaveCount(2);
    for (const [index, kind, action, path, title] of [
      [0, "topic", "Browse topics", "/topics", "Find your point of view."],
      [1, "destination", "Browse destinations", "/destinations", "Let place lead."],
    ] as const) {
      const card = doors.locator(".hd-door").nth(index);
      await expect(card.locator("h2")).toHaveText(`Explore by ${kind}`);
      await expect(card.locator(".hd-door-action")).toBeVisible();
      await expect(card.locator(".hd-door-action")).toContainText(action);
      await expect(card.locator("p")).toContainText(kind === "topic"
        ? /dining, wellness, architecture, and adventure/
        : /cities, regions, and countries/);
      await expect(card.locator("button, a, input, select, [tabindex]")).toHaveCount(0);
      await expect(card.locator("img")).toBeVisible();
      await card.scrollIntoViewIfNeeded();
      expect(await card.evaluate((el) => {
        const bounds = el.getBoundingClientRect();
        return [...el.querySelectorAll("h2, p, .hd-door-action")].every((child) => {
          const box = child.getBoundingClientRect();
          return box.left >= bounds.left && box.right <= bounds.right
            && box.top >= bounds.top && box.bottom <= bounds.bottom;
        });
      })).toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await card.focus();
      await page.keyboard.press("Tab");
      await page.keyboard.press("Shift+Tab");
      await expect(card).toBeFocused();
      expect(await card.evaluate((el) => getComputedStyle(el).outlineWidth)).toBe("3px");
      await page.keyboard.press(index === 0 ? "Enter" : "Space");
      await expect(page).toHaveURL(new RegExp(`${path}$`));
      await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
      await page.goBack();
      await expect(page).toHaveURL(/\/$/);
    }
  }
});

test("homepage search and collections keep their existing search routes", async ({ page }) => {
  await page.goto("/");
  await findHotel(page, "fine dining in Miami");
  await expect(page).toHaveURL(/topic=fine-dining/);
  await expect(page).toHaveURL(/destination=miami/);
  await expect(page.locator(".hd-result")).toHaveCount(2);
  for (const [index, param] of [[0, "topic"], [1, "destination"]] as const) {
    await page.goto("/");
    const collection = page.locator(".hd-discovery-grid").nth(index);
    await expect(collection.locator(".hd-collection-card")).toHaveCount(6);
    await collection.locator(".hd-collection-card").first().click();
    await expect(page).toHaveURL(new RegExp(`/discover\\?${param}=`));
    await expect(page.locator(".hd-result").first()).toBeVisible();
  }
  await page.goto("/");
  await page.getByRole("link", { name: /Original experience/ }).click();
  await expect(page).toHaveURL(/\/reference$/);
  await expect(page.locator("h1").first()).toBeVisible();
});

test("the entire exploration cards respond to touch outside their labels", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, hasTouch: true, viewport: { width: 390, height: 900 } });
  const page = await context.newPage();
  try {
    for (const [index, path] of [[0, "/topics"], [1, "/destinations"]] as const) {
      await page.goto("/");
      await page.locator(".hd-door").nth(index).tap({ position: { x: 12, y: 12 } });
      await expect(page).toHaveURL(new RegExp(`${path}$`));
    }
  } finally {
    await context.close();
  }
});

test("phone/tablet/desktop keyboard controls and discovery/reference regressions", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const width of [390, 820, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/content/new");
    await page.getByRole("radio", { name: /^Hotel Review/ }).check();
    await page.getByRole("button", { name: "Create piece idea" }).click();
    await page.getByRole("radio", { name: /^Hotel Review/ }).focus();
    await page.keyboard.press("Space");
    await expect(page.getByRole("radio", { name: /^Hotel Review/ })).toBeChecked();
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("radio", { name: /^Comparison/ })).toBeChecked();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
     await page.getByText("Add a working title (optional)", { exact: true }).click();
     await page.getByLabel("Project title", { exact: true }).focus();
    expect(await page.getByLabel("Project title", { exact: true }).evaluate((el) => getComputedStyle(el).outlineWidth)).toBe("3px");
  }
  await page.goto("/discover?topic=fine-dining&destination=miami");
  await expect(page.locator(".hd-result")).toHaveCount(2);
  await page.getByRole("button", { name: /^Save Paloma House$/ }).click();
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), savedKey)).toContain("paloma-miami");
  await page.getByRole("button", { name: "Clear topic", exact: false }).click();
  await expect(page).toHaveURL(/destination=miami/);
  await expect(page.locator(".hd-result")).toHaveCount(3);
  await page.getByRole("button", { name: /^Paloma House$/ }).click();
  await expect(page.getByRole("heading", { name: "Paloma House", exact: true })).toBeVisible();
  await page.goBack();
  await expect(page.locator(".hd-result")).toHaveCount(3);
  await page.getByRole("button", { name: /^Saved Hotels/ }).click();
  await expect(page.getByRole("heading", { name: "Saved Hotels", exact: true })).toBeVisible();
  await expect(page.locator(".hd-result")).toHaveCount(1);
  for (const path of ["/reference", "/reference/admin", "/admin", "/", "/topics", "/destinations", "/profile"]) {
    await page.goto(path);
    await expect(page.locator("h1").first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
  expect(errors).toEqual([]);
});

test("an open stale plan editor cannot overwrite a newer edit after its storage event", async ({ page, context }) => {
  await setup(page);
  await page.getByRole("radio", { name: /^Hotel Review/ }).check();
  await addHotel(page, "The Mercer House");
  await page.getByRole("button", { name: "Start drafting" }).click();
  const projectPath = new URL(page.url()).pathname;
  await page.getByRole("button", { name: "Edit unfinished plan" }).click();
  await page.getByLabel("Project title", { exact: true }).fill("Stale open editor");
  const newerTab = await context.newPage();
  await newerTab.goto(projectPath);
  await newerTab.getByRole("button", { name: "Edit unfinished plan" }).click();
  await newerTab.getByLabel("Project title", { exact: true }).fill("Newer plan from another tab");
  await newerTab.getByRole("button", { name: "Save plan changes" }).click();
  // Wait for the storage event to refresh the first tab's project snapshot,
  // while leaving its old editor form open.
  await expect(page.getByRole("heading", { name: "Newer plan from another tab", exact: true })).toBeVisible();
  await expect(page.getByLabel("Project title", { exact: true })).toHaveValue("Stale open editor");
  await page.getByRole("button", { name: "Save plan changes" }).click();
  await expect(page.locator(".hd-content-error")).toContainText("Close the editor and review");
  expect((await store(page)).projects[0].title).toBe("Newer plan from another tab");
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await page.getByRole("button", { name: "Edit unfinished plan" }).click();
  await expect(page.getByLabel("Project title", { exact: true })).toHaveValue("Newer plan from another tab");
  await page.getByLabel("Project title", { exact: true }).fill("Reviewed and revised plan");
  await page.getByRole("button", { name: "Save plan changes" }).click();
  expect((await store(page)).projects[0].title).toBe("Reviewed and revised plan");
});
