import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays, articleUrlKey, awardStorageKey, completeAward, deadlineLabel, decodeAwards, emptyAwards, normalizeArticleUrl, openAward, readAwards, simulateAward } from "./awardModel.ts";
import { contentStorageKey, decodeContent, emptyContent, newDraft } from "./contentModel.ts";

const scope = { publisherId: "cnt", brandId: "luxury-columnist" };
const opportunity = "walker-hotel-greenwich-village:fine-dining";
const secondOpportunity = "aman-new-york:architecture";
const create = () => simulateAward(emptyAwards(), scope, opportunity, [opportunity], "award-one", "2026-11-01");

test("interest is not an award; explicit demo creates independently scoped article", () => {
  assert.equal(emptyAwards().articles.length, 0);
  assert.throws(() => simulateAward(emptyAwards(), scope, opportunity, [], "id"), /interested collection/);
  assert.throws(() => simulateAward(emptyAwards(), { ...scope, brandId: "open-air-journal" }, opportunity, [opportunity], "id"), /interested/);
  const state = create();
  assert.deepEqual(state.articles[0], {
    id: "award-one", ...scope, opportunityIds: [opportunity], awardedOn: "2026-11-01",
    windowStart: "2026-11-15", dueOn: "2026-11-22", opened: false, status: "awarded",
  });
  assert.throws(() => simulateAward(state, scope, opportunity, [opportunity], "two"), /already/);
  const anotherPublisher = simulateAward(state, { ...scope, publisherId: "afar" }, opportunity, [opportunity], "award-two", "2026-11-02");
  assert.equal(anotherPublisher.articles.length, 2);
});

test("calendar boundaries include both window endpoints and survive reload without resetting", () => {
  const state = decodeAwards(JSON.stringify(create()));
  const article = state.articles[0];
  assert.equal(deadlineLabel(article, "2026-11-14"), "Publication window upcoming");
  assert.equal(deadlineLabel(article, "2026-11-15"), "Publication window open");
  assert.equal(deadlineLabel(article, "2026-11-21"), "Publication window open");
  assert.equal(deadlineLabel(article, "2026-11-22"), "Due today");
  assert.equal(deadlineLabel(article, "2026-11-23"), "Overdue");
  assert.equal(addDays("2026-12-20", 21), "2027-01-10");
  assert.equal(addDays("2028-02-20", 14), "2028-03-05");
  assert.equal(article.awardedOn, "2026-11-01");
});

test("opening persists notification acknowledgment and in-progress without changing deadlines", () => {
  const state = create();
  const article = state.articles[0];
  const opened = openAward(state, article, scope);
  assert.equal(opened.articles[0].opened, true);
  assert.equal(opened.articles[0].status, "in-progress");
  assert.equal(opened.articles[0].dueOn, article.dueOn);
  assert.deepEqual(decodeAwards(JSON.stringify(opened)), opened);
  assert.throws(() => openAward(opened, article, scope), /changed/);
  assert.throws(() => openAward(state, article, { ...scope, publisherId: "afar" }), /not available/);
  assert.throws(() => openAward(state, article, { ...scope, brandId: "open-air-journal" }), /not available/);
});

test("URL-only completion does not require draft, purpose, title, or type", () => {
  const state = create();
  const finished = completeAward(state, state.articles[0], scope, " https://publisher.com/story#hotel ", [], "2026-11-22");
  assert.equal(finished.articles[0].status, "published");
  assert.deepEqual(finished.articles[0].publication, { url: "https://publisher.com/story", recordedOn: "2026-11-22" });
  assert.equal(finished.articles[0].opened, true);
  assert.deepEqual(decodeAwards(JSON.stringify(finished)), finished);
  assert.throws(() => completeAward(finished, finished.articles[0], scope, "https://publisher.com/story"), /already recorded/);
  assert.throws(() => completeAward(state, state.articles[0], scope, "https://publisher.com/story", [], "2026-10-30"), /precede/);
  assert.equal(completeAward(state, state.articles[0], scope, "https://publisher.com/late", [], "2026-12-01").articles[0].status, "published");
});

test("reject non-public URL syntax and credentials, allow public HTTP and HTTPS", () => {
  for (const value of ["", "article", "ftp://publisher.com/a", "javascript:alert(1)", "https://me:secret@publisher.com/a", "http://localhost/a", "http://127.0.0.1/a",
    "http://2130706433/a", "http://10.0.0.1/a", "http://192.168.0.1/a", "http://172.20.0.1/a", "http://169.254.169.254/a", "https://server.local/a",
    "http://[::1]/a", "http://[::ffff:127.0.0.1]/a", "http://[fc00::1]/a", "http://[fe80::1]/a"]) {
    assert.throws(() => normalizeArticleUrl(value), /HTTP/);
  }
  assert.equal(normalizeArticleUrl("http://publisher.com/article"), "http://publisher.com/article");
  assert.equal(normalizeArticleUrl("https://publisher.com/article?q=1"), "https://publisher.com/article?q=1");
});

test("same article is never a second payable deliverable, including legacy and cross-brand URLs", () => {
  const state = create();
  const published = completeAward(state, state.articles[0], scope, "http://www.publisher.com/article/?utm_source=demo#h", [], "2026-11-01");
  const two = simulateAward(published, scope, secondOpportunity, [secondOpportunity], "award-two", "2026-11-01");
  assert.throws(() => completeAward(two, two.articles[1], scope, "https://publisher.com/article", [], "2026-11-03"), /already recorded/);
  assert.equal(two.articles[1].status, "awarded");
  assert.throws(() => completeAward(state, state.articles[0], scope, "https://publisher.com/old", ["http://www.publisher.com/old/"], "2026-11-02"), /already recorded/);
  const crossBrand = simulateAward(published, { ...scope, brandId: "open-air-journal" }, "ventana-big-sur:adventure", ["ventana-big-sur:adventure"], "award-three", "2026-11-01");
  assert.throws(() => completeAward(crossBrand, crossBrand.articles[1], { ...scope, brandId: "open-air-journal" }, "https://publisher.com/article", [], "2026-11-02"), /already recorded/);
  assert.equal(articleUrlKey("http://www.publisher.com/a/?utm_medium=x#h"), articleUrlKey("https://publisher.com/a"));
});

test("corrupt awards block mutation; legacy draft data stays independent and readable", () => {
  const invalid = { ...create(), articles: [{ ...create().articles[0], dueOn: "2026-12-01" }] };
  assert.throws(() => decodeAwards(JSON.stringify(invalid)), /Invalid/);
  assert.throws(() => decodeAwards(JSON.stringify({ ...create(), articles: [{ ...create().articles[0], opportunityIds: [opportunity, secondOpportunity] }] })), /Invalid/);
  const raw = JSON.stringify(invalid);
  const storage = { getItem: (key: string) => key === awardStorageKey ? raw : null };
  assert.equal(readAwards(storage).blocked, true);
  assert.equal(storage.getItem(awardStorageKey), raw);
  const legacy = { ...emptyContent(), drafts: [{ ...newDraft(), publisherId: "cnt" }] };
  const legacyRaw = JSON.stringify(legacy);
  create();
  assert.deepEqual(decodeContent(legacyRaw), legacy);
  assert.notEqual(awardStorageKey, contentStorageKey);
});
