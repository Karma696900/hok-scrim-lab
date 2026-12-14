// The period of the tier list: the last three months while tournaments go on, the three months that end on the last
// game when nothing was entered for a month. The list never empties by itself.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { playedPeriod } from "./period.js";

const first = "2023-07-15";

describe("the period of the tier list", () => {
  test("tournaments go on: the last three months, and nothing to say", () => {
    assert.deepEqual(playedPeriod({ today: "2026-12-14", first, last: "2026-12-01" }), {
      from: "2026-09-15",
      to: "2026-12-14",
      stale: false
    });
  });

  test("a last game older than a month: the three months that end on it, and the page says so", () => {
    assert.deepEqual(playedPeriod({ today: "2026-12-14", first, last: "2026-10-15" }), {
      from: "2026-07-16",
      to: "2026-10-15",
      stale: true
    });
    const later = playedPeriod({ today: "2027-06-01", first, last: "2026-10-15" });
    assert.equal(later.from, "2026-07-16", "months later, the list still has its games");
  });

  test("a month to the day is not old yet", () => {
    assert.equal(playedPeriod({ today: "2026-12-14", first, last: "2026-11-14" }).stale, false);
    assert.equal(playedPeriod({ today: "2026-12-14", first, last: "2026-11-13" }).stale, true);
  });

  test("no game at all: today's period, and nothing to say", () => {
    const { stale, to } = playedPeriod({ today: "2026-12-14" });
    assert.equal(stale, false);
    assert.equal(to, "2026-12-14");
  });
});
