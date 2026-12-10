import { expect, test, type Page } from "@playwright/test";

const key = "curacity-content-projects-v1";
const read = (page: Page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), key);
type Seed = { type?: string; ids?: string[]; topic?: string; destination?: string; intent?: Record<string, string>; status?: string; draft?: boolean; other?: string };
async function seed(page: Page, options: Seed = {}) {
  await page.goto("/");
  await page.evaluate(({ key, options }) => {
    sessionStorage.setItem("curacity-preview-publisher", "afar");
    const purpose = { type: options.type ?? "review", other: options.other ?? "" };
    const hotelIds = options.ids ?? ["vale-estate"];
    const piece = {
      id: "rules-piece", publisherId: "afar", title: "", purpose, hotelIds, expectedDate: "2027-01-01",
      ...(options.topic ? { topicId: options.topic } : {}),
      ...(options.destination ? { destinationId: options.destination } : {}),
      ...(options.intent ? { intent: options.intent } : {}),
    };
    const status = options.status ?? "claimed";
    const project = { ...piece, claimedPurpose: purpose, claimedHotelIds: hotelIds, status,
      history: [{ status: "claimed", at: "2020-01-01T00:00:00Z" }, ...(status !== "claimed" ? [{ status: "in-progress", at: "2020-01-02T00:00:00Z" }] : []),
        ...(status === "finished" ? [{ status: "finished", at: "2020-01-03T00:00:00Z" }] : [])],
      ...(status === "finished" ? { publication: { purpose, hotelIds, url: "https://example.com/legacy", actualDate: "2020-01-03" } } : {}),
    };
    localStorage.setItem(key, JSON.stringify({ version: 2, projects: options.draft ? [] : [project], drafts: options.draft ? [piece] : [] }));
  }, { key, options });
  await page.goto(options.draft ? "/content/new?draft=rules-piece" : "/content/rules-piece");
}
const typeSelect = (page: Page) => page.getByRole("combobox", { name: "Content type", exact: true });
const topicSelect = (page: Page) => page.getByRole("combobox", { name: /^Topic for this piece/ });
const destinationSelect = (page: Page) => page.getByRole("combobox", { name: /^(Destination focus|Destination for this guide)/ });
const save = (page: Page) => page.getByRole("button", { name: "Save changes", exact: true }).click();
const discover = (page: Page) => page.getByRole("tab", { name: /Find hotels/ }).click();
const resume = (page: Page) => page.getByRole("button", { name: "Return to In progress", exact: true });

test("comparison counts 1, 2, 3 and required shared topic guide correction without dropping hotels", async ({ page }) => {
  await seed(page, { type: "comparison", draft: true });
  await expect(page.getByRole("button", { name: /^Start drafting/ })).toBeDisabled();
  await expect(page.getByRole("status")).toContainText("exactly two");
  await expect(page.getByRole("status")).toContainText("comparison topic");
  await topicSelect(page).selectOption("fine-dining");
  await discover(page);
  await page.getByRole("button", { name: "Add Juniper Farm Lodge to piece", exact: true }).click();
  await expect(page.getByRole("button", { name: "Add Paloma House to piece", exact: true })).toBeDisabled();
  await expect(page.getByText("The 2-hotel limit is reached.", { exact: false }).first()).toBeVisible();
  await save(page);
  await page.getByRole("button", { name: /^Start drafting/ }).click();
  expect((await read(page)).projects[0].hotelIds).toEqual(["vale-estate", "juniper-farm"]);
  await seed(page, { type: "comparison", ids: ["vale-estate", "juniper-farm", "paloma-miami"], topic: "fine-dining" });
  await expect(page.getByTestId("included-hotel")).toHaveCount(3);
  await expect(resume(page)).toBeDisabled();
  await page.getByRole("button", { name: "Remove Paloma House from piece", exact: true }).click();
  await save(page);
  await resume(page).click();
});

test("guide search cannot bypass destination or topic and scope changes preserve mismatches and dates", async ({ page }) => {
  await seed(page, { type: "destination", ids: ["vale-estate"], destination: "napa-valley", topic: "fine-dining" });
  await discover(page);
  await expect(page.getByTestId("candidate-hotel")).toHaveCount(1);
  for (const query of ["Paloma House", "Miami", "wellness in Napa"]) {
    await page.getByLabel("Search hotels, destinations or ideas").fill(query);
    await expect(page.getByTestId("candidate-hotel")).toHaveCount(0);
  }
  await page.getByRole("button", { name: "Clear search filters" }).click();
  await expect(page.getByTestId("candidate-hotel")).toHaveCount(1);
  await destinationSelect(page).selectOption("miami");
  await page.getByRole("tab", { name: /Your hotels/ }).click();
  await expect(page.getByTestId("included-hotel")).toHaveCount(1);
  await expect(page.getByTestId("included-hotel")).toContainText("outside Miami");
  await expect(page.getByRole("button", { name: "Save changes", exact: true })).toBeDisabled();
  await expect(page.getByLabel("Expected publication date", { exact: true })).toHaveValue("2027-01-01");
  expect((await read(page)).projects[0].destinationId).toBe("napa-valley");
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(destinationSelect(page)).toHaveValue("napa-valley");
});

for (const scope of ["topic", "destination", "both", "neither"] as const) {
  test(`Curated List supports ${scope} scope and uses AND when both are chosen`, async ({ page }) => {
    await seed(page, { type: "list", ids: ["vale-estate", scope === "destination" ? "oak-rill" : "juniper-farm"],
      ...(scope === "topic" || scope === "both" ? { topic: "fine-dining" } : {}),
      ...(scope === "destination" || scope === "both" ? { destination: "napa-valley" } : {}) });
    if (scope === "neither") await expect(resume(page)).toBeDisabled();
    else await expect(resume(page)).toBeEnabled();
    await discover(page);
    if (scope === "neither") await expect(page.getByTestId("candidate-hotel")).toHaveCount(0);
    if (scope === "both") {
      await expect(page.getByTestId("candidate-hotel")).toHaveCount(0);
      await page.getByLabel("Search hotels, destinations or ideas").fill("Paloma House");
      await expect(page.getByTestId("candidate-hotel")).toHaveCount(0);
    }
    if (scope === "destination") {
      await expect(page.getByTestId("candidate-hotel")).toHaveCount(1);
      await expect(page.getByTestId("candidate-hotel")).toHaveAttribute("data-hotel-id", "juniper-farm");
    }
    if (scope === "topic") await expect(page.getByRole("button", { name: "Add Paloma House to piece", exact: true })).toBeEnabled();
  });
}

test("single-hotel replacement is explicit and cancellable, preserves intent and bookmarks", async ({ page }) => {
  await seed(page, { type: "news", intent: { announcementCategory: "opening", newsHook: "An orchard kitchen opens in December" } });
  await discover(page);
  page.once("dialog", (dialog) => dialog.dismiss());
  await page.getByRole("button", { name: "Replace with Juniper Farm Lodge", exact: true }).click();
  await expect(page.getByRole("button", { name: "Save changes", exact: true })).toHaveCount(0);
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Replace with Juniper Farm Lodge", exact: true }).click();
  await save(page);
  await page.reload();
  expect((await read(page)).projects[0].hotelIds).toEqual(["juniper-farm"]);
  await expect(page.getByLabel("News hook (required)")).toHaveValue("An orchard kitchen opens in December");
  await expect(page.getByLabel("Expected publication date")).toHaveValue("2027-01-01");
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("curacity-discovery-saved-hotels") ?? "[]"))).toEqual([]);
});

for (const type of ["news", "feature", "practical", "other"] as const) {
  test(`${type} incomplete intent can be saved and resumed, but cannot advance until valid`, async ({ page }) => {
    await page.goto("/content/new?hotel=vale-estate");
    await page.getByRole("radio", { name: type === "news" ? /^News/ : type === "feature" ? /^Feature/ : type === "practical" ? /^Practical/ : /^Other/ }).check();
    await page.getByRole("button", { name: "Create piece idea", exact: true }).click();
    await expect(page.getByRole("button", { name: /^Start drafting/ })).toBeDisabled();
    if (type === "news") {
      await page.getByLabel("Announcement category (required)").selectOption("other");
      await page.getByLabel("News hook (required)").fill("123456");
      await save(page);
      await page.reload();
      await expect(page.getByLabel("News hook (required)")).toHaveValue("123456");
      await expect(page.getByRole("button", { name: /^Start drafting/ })).toBeDisabled();
      await page.getByLabel("News hook (required)").fill("An orchard kitchen opens this winter");
      await page.getByLabel("Specific announcement (required)").fill("A seasonal chef residency");
    }
    if (type === "feature") await page.getByLabel("Story angle (required)").fill("The designers behind the hotel");
    if (type === "practical") await page.getByLabel("Question this piece will answer (required)").fill("How can readers book a stay?");
    if (type === "other") await page.getByLabel("Describe the purpose (required)").fill("A personal travel essay");
    await page.getByLabel("Expected publication date").fill("2027-01-01");
    await save(page);
    await page.reload();
    await page.getByRole("button", { name: /^Start drafting/ }).click();
    await expect(page.getByRole("button", { name: "Mark as published", exact: true })).toBeEnabled();
  });
}

test("type changes preserve old intent for explicit correction and restoration", async ({ page }) => {
  await seed(page, { type: "news", ids: ["vale-estate"], intent: { announcementCategory: "opening", newsHook: "A new orchard kitchen" } });
  await typeSelect(page).selectOption("feature");
  await expect(page.getByTestId("included-hotel")).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Save changes", exact: true })).toBeDisabled();
  await page.getByLabel("Story angle (required)").fill("The people behind the kitchen");
  await save(page);
  await typeSelect(page).selectOption("news");
  await expect(page.getByLabel("News hook (required)")).toHaveValue("A new orchard kitchen");
  await save(page);
  const piece = (await read(page)).projects[0];
  expect(piece.intent.storyAngle).toBe("The people behind the kitchen");
  expect(piece.hotelIds).toEqual(["vale-estate"]);
  expect(piece.expectedDate).toBe("2027-01-01");
});

test("multi-hotel feature needs a topic; practical and Other can use geography alone", async ({ page }) => {
  await seed(page, { type: "feature", ids: ["vale-estate", "juniper-farm"], intent: { storyAngle: "The orchard kitchen founders" } });
  await expect(resume(page)).toBeDisabled();
  await topicSelect(page).selectOption("fine-dining");
  await save(page);
  await expect(resume(page)).toBeEnabled();
  await typeSelect(page).selectOption("practical");
  await topicSelect(page).selectOption("");
  await destinationSelect(page).selectOption("napa-valley");
  await page.getByLabel("Question this piece will answer (required)").fill("How can readers book these hotels?");
  await save(page);
  await expect(resume(page)).toBeEnabled();
  await typeSelect(page).selectOption("other");
  await page.getByLabel("Describe the purpose (required)").fill("A personal travel essay");
  await save(page);
  await expect(resume(page)).toBeEnabled();
});

test("publication changes reveal required fields and cannot publish an invalid type or count", async ({ page }) => {
  await seed(page, { type: "destination", ids: ["vale-estate", "juniper-farm"], destination: "napa-valley", status: "in-progress" });
  await page.getByRole("button", { name: "Mark as published", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("combobox")).toHaveCount(0);
  await dialog.getByLabel("Public article URL").fill("https://example.com/live");
  await dialog.getByLabel("Actual publication date").fill("2020-01-03");
  await dialog.getByText("Adjust publication details (optional)", { exact: true }).click();
  await dialog.getByLabel("Published content type").selectOption("news");
  await expect(dialog.getByRole("alert")).toContainText("exactly one");
  await expect(dialog.getByRole("button", { name: "Confirm publication" })).toBeDisabled();
  await dialog.getByLabel("Juniper Farm Lodge", { exact: true }).uncheck();
  await dialog.getByLabel("Announcement category (required)").selectOption("opening");
  await dialog.getByLabel("News hook (required)").fill("A new orchard kitchen opens");
  await dialog.getByRole("button", { name: "Confirm publication" }).click();
  const piece = (await read(page)).projects[0];
  expect(piece.publication.purpose.type).toBe("news");
  expect(piece.publication.destinationId).toBe("napa-valley");
  expect(piece.publication.intent.newsHook).toBe("A new orchard kitchen opens");
  expect(piece.hotelIds).toEqual(["vale-estate", "juniper-farm"]);
  await page.reload();
  await expect(page.getByRole("region", { name: "Saved editorial intent" })).toContainText("A new orchard kitchen opens");
});

test("a publication changed to Comparison requires a shared topic without changing the plan", async ({ page }) => {
  await seed(page, { type: "destination", ids: ["vale-estate", "juniper-farm"], destination: "napa-valley", status: "in-progress" });
  await page.getByRole("button", { name: "Mark as published", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Public article URL").fill("https://example.com/comparison");
  await dialog.getByLabel("Actual publication date").fill("2020-01-03");
  await dialog.getByText("Adjust publication details (optional)", { exact: true }).click();
  await dialog.getByLabel("Published content type").selectOption("comparison");
  await expect(dialog.getByRole("alert")).toContainText("comparison topic");
  await expect(dialog.getByRole("button", { name: "Confirm publication" })).toBeDisabled();
  await dialog.getByLabel("Topic for this piece (required)").selectOption("fine-dining");
  await dialog.getByRole("button", { name: "Confirm publication" }).click();
  const piece = (await read(page)).projects[0];
  expect(piece.publication.purpose.type).toBe("comparison");
  expect(piece.publication.topicId).toBe("fine-dining");
  expect(piece.purpose.type).toBe("destination");
  expect(piece.topicId).toBeUndefined();
});

for (const type of ["review", "comparison", "destination", "list", "news", "feature", "practical", "other"]) {
  test(`${type} publishes with saved scope and intent, without selecting its type again`, async ({ page }) => {
    await seed(page, { type, status: "in-progress", ids: ["comparison", "list"].includes(type) ? ["vale-estate", "juniper-farm"] : ["vale-estate"],
      ...(type === "comparison" ? { topic: "fine-dining" } : {}),
      ...(["destination", "list"].includes(type) ? { destination: "napa-valley" } : {}),
      ...(type === "other" ? { other: "A personal travel essay" } : {}),
      ...(type === "news" ? { intent: { announcementCategory: "opening", newsHook: "The orchard kitchen opens this winter" } } : {}),
      ...(type === "feature" ? { intent: { storyAngle: "The orchard kitchen founders" } } : {}),
      ...(type === "practical" ? { intent: { question: "How should readers book this stay?" } } : {}),
    });
    const before = (await read(page)).projects[0];
    await page.getByRole("button", { name: "Mark as published", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("combobox")).toHaveCount(0);
    await expect(dialog.locator('input:not([type="checkbox"])')).toHaveCount(2);
    await expect(dialog.locator("textarea")).toHaveCount(0);
    await dialog.getByLabel("Public article URL").fill("https://example.com/live");
    await dialog.getByLabel("Actual publication date").fill("2020-01-03");
    await dialog.getByRole("button", { name: "Confirm publication" }).click();
    await expect(dialog).toHaveCount(0);
    await page.reload();
    const after = (await read(page)).projects[0];
    expect(after.status).toBe("finished");
    expect(after.publication.purpose).toEqual(before.purpose);
    expect(after.publication.hotelIds).toEqual(before.hotelIds);
    expect(after.publication.topicId).toEqual(before.topicId);
    expect(after.publication.destinationId).toEqual(before.destinationId);
    expect(after.publication.intent).toEqual(before.intent);
    expect(after.claimedHotelIds).toEqual(before.claimedHotelIds);
  });
}

test("legacy published comparisons with three hotels remain visible and unfinished ones repair explicitly", async ({ page }) => {
  const options: Seed = { type: "comparison", ids: ["vale-estate", "juniper-farm", "paloma-miami"], status: "finished" };
  await seed(page, options);
  await expect(page.getByTestId("included-hotel")).toHaveCount(3);
  await expect(page.getByRole("link", { name: "https://example.com/legacy" })).toBeVisible();
  const original = (await read(page)).projects[0];
  await page.reload();
  expect((await read(page)).projects[0]).toEqual(original);
  await seed(page, { ...options, status: "in-progress" });
  await expect(page.getByRole("button", { name: "Mark as published", exact: true })).toBeDisabled();
  await expect(page.getByRole("status")).toContainText("older plan needs repair");
  await page.getByRole("button", { name: "Back to Gathering hotels", exact: true }).click();
  await topicSelect(page).selectOption("fine-dining");
  await page.getByRole("button", { name: "Remove Paloma House from piece", exact: true }).click();
  await save(page);
  await resume(page).click();
  expect((await read(page)).projects[0].claimedHotelIds).toHaveLength(3);
});

test("storage and unavailable profile block mutations without losing incomplete drafts", async ({ page }) => {
  await seed(page, { type: "news", draft: true });
  const before = await read(page);
  await page.evaluate(() => sessionStorage.setItem("curacity-preview-publisher", "unavailable"));
  await page.reload();
  await expect(page.getByRole("alert").first()).toContainText("profile");
  await expect(page.getByLabel("News hook (required)")).toBeDisabled();
  expect(await read(page)).toEqual(before);
  await page.evaluate(() => sessionStorage.setItem("curacity-preview-publisher", "afar"));
  await page.reload();
  await page.getByLabel("News hook (required)").fill("A new orchard kitchen");
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === "curacity-content-projects-v1") throw new DOMException("Full", "QuotaExceededError");
      return original.call(this, key, value);
    };
  });
  await save(page);
  await expect(page.getByRole("alert").last()).toContainText("not saved");
  await expect(page.getByLabel("News hook (required)")).toHaveValue("A new orchard kitchen");
  expect(await read(page)).toEqual(before);
});

test("an unsaved scoped plan rejects a newer tab's snapshot", async ({ page }) => {
  await seed(page, { type: "review", draft: true });
  await topicSelect(page).selectOption("fine-dining");
  await page.evaluate((key) => {
    const state = JSON.parse(localStorage.getItem(key)!);
    state.drafts[0].title = "Changed in another tab";
    localStorage.setItem(key, JSON.stringify(state));
    window.dispatchEvent(new StorageEvent("storage", { key }));
  }, key);
  await expect(topicSelect(page)).toHaveValue("fine-dining");
  await save(page);
  await expect(page.getByRole("alert")).toContainText("not saved");
  expect((await read(page)).drafts[0].topicId).toBeUndefined();
  expect((await read(page)).drafts[0].title).toBe("Changed in another tab");
});

for (const width of [390, 768, 1280]) {
  test(`conditional planning and publication inputs fit at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/content/new");
    await page.getByRole("radio", { name: /^News/ }).check();
    await page.getByLabel("Announcement category (required)").selectOption("other");
    await expect(page.getByLabel("Specific announcement (required)")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await seed(page, { type: "news", intent: { announcementCategory: "other", announcementOther: "A seasonal chef residency", newsHook: "A new orchard kitchen" } });
    await expect(page.getByLabel("News hook (required)")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await resume(page).click();
    await page.getByRole("button", { name: "Mark as published", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByText("Adjust publication details (optional)", { exact: true }).click();
    await dialog.getByLabel("Published content type").selectOption("practical");
    await expect(dialog.getByLabel("Question this piece will answer (required)")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await page.screenshot({ path: `generated-artifacts/type-rules-publication-${width}.jpg` });
  });
}
