import test from "node:test";
import assert from "node:assert/strict";
import {
  activationManagementId, decodeMissionControl, emptyMissionControl, extendActivationDeadline,
  reassignActivationHotel,
} from "./missionControlModel.ts";

test("deadline extension requires a later valid date and never changes published records", () => {
  const id = activationManagementId("award", "award-x");
  const base = emptyMissionControl();
  assert.throws(() => extendActivationDeadline(base, id, "2026-11-13", "2026-11-13", false, "2026-11-01T00:00:00Z"), /later/);
  assert.throws(() => extendActivationDeadline(base, id, "2026-11-13", "2026-02-30", false, "2026-11-01T00:00:00Z"), /valid date/);
  assert.throws(() => extendActivationDeadline(base, id, "2026-11-13", "2026-12-01", true, "2026-11-01T00:00:00Z"), /Published/);
  const updated = extendActivationDeadline(base, id, "2026-11-13", "2026-11-20", false, "2026-11-01T00:00:00Z");
  assert.equal(updated.overrides[id].dueDate, "2026-11-20");
  assert.deepEqual(updated.overrides[id].history[0], { kind: "deadline", from: "2026-11-13", to: "2026-11-20", at: "2026-11-01T00:00:00Z" });
});

test("hotel reassignment records history while retaining an existing deadline override", () => {
  const id = activationManagementId("legacy", "piece-x");
  const initial = extendActivationDeadline(emptyMissionControl(), id, "2026-11-13", "2026-11-20", false, "2026-11-01T00:00:00Z");
  const updated = reassignActivationHotel(initial, id, "atelier-no-8", "mercer-house", "2026-11-02T00:00:00Z");
  assert.equal(updated.overrides[id].hotelId, "mercer-house");
  assert.equal(updated.overrides[id].dueDate, "2026-11-20");
  assert.equal(updated.overrides[id].history.length, 2);
  assert.throws(() => reassignActivationHotel(updated, id, "atelier-no-8", "not-a-hotel", "2026-11-02T00:00:00Z"), /catalog/);
});

test("corrupt and stale-shaped management data is rejected instead of reset", () => {
  for (const raw of ["{broken", "{}", '{"version":1,"overrides":{"award:x":{"hotelId":"not-real","history":[]}}}']) {
    assert.throws(() => decodeMissionControl(raw));
  }
  assert.deepEqual(decodeMissionControl(null), emptyMissionControl());
});
