import test from "node:test";
import assert from "node:assert/strict";
import { publishingBrandPath } from "./publishingBrandNavigation.ts";

test("global brand switches clear hotel, topic and filter context before showing the new results", () => {
  for (const path of ["/", "/hotels/aman-new-york", "/topics/wellness"]) {
    const result = new URL(publishingBrandPath(path, "?brand=luxury-columnist&hotel=aman-new-york&topic=architecture&q=palace&filterTopic=wellness&filterDestination=New+York", "open-air-journal"), "https://example.com");
    assert.equal(result.pathname, "/");
    assert.deepEqual([...result.searchParams.entries()], [["brand", "open-air-journal"], ["browse", "hotels"]]);
  }
  assert.match(publishingBrandPath("/hotels/aman-new-york", "?browse=combo", "open-air-journal"), /browse=combo/);
});
test("global brand switches preserve interested, profile and activation-list workspaces", () => {
  assert.equal(publishingBrandPath("/interested", "?brand=old&filterTopic=wellness", "open-air-journal"), "/interested?brand=open-air-journal");
  assert.equal(publishingBrandPath("/profile", "", "open-air-journal"), "/profile?brand=open-air-journal");
  assert.equal(publishingBrandPath("/content", "?tab=past", "open-air-journal"), "/content?brand=open-air-journal&tab=past");
  assert.equal(publishingBrandPath("/content/some-award", "", "open-air-journal"), "/content?brand=open-air-journal");
  assert.equal(publishingBrandPath("/content", "?tab=invalid", "open-air-journal"), "/content?brand=open-air-journal");
});
