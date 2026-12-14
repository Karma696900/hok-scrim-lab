// The patch notes: the changes of the heroes put together by season and by day.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { patchNotes, patchSeasons } from "./patch-notes.js";

const change = (seasonName, day, summary) => ({
  seasonName,
  publishedAt: `${day}T01:00:00Z`,
  summary,
  tag: { text: "Stat Buffs", color: "#30b13a" },
  changes: [{ title: "Skill", text: "Before: 1\nNow: 2" }]
});
const sheets = {
  1: [change("S16", "2026-11-05", "one"), change("S15", "2026-07-02", "old")],
  2: [change("S16", "2026-11-05", "two"), change("S16", "2026-12-03", "late")],
  3: [change("S17", "2027-01-10", "not yet")],
  4: []
};
const today = "2026-12-14";

describe("the patch notes", () => {
  test("the seasons that have changes, the latest first, none of the future", () => {
    assert.deepEqual(patchSeasons(sheets, today), [16, 15]);
  });
  test("the latest season by default, its latest day first, the heroes of a day together", () => {
    const notes = patchNotes(sheets, { today });
    assert.equal(notes.season, 16);
    assert.deepEqual(
      notes.days.map(({ day, heroes }) => [day, heroes.map(hero => hero.heroId)]),
      [
        ["2026-12-03", ["2"]],
        ["2026-11-05", ["1", "2"]]
      ]
    );
    assert.equal(notes.days[0].heroes[0].summary, "late");
    assert.equal(notes.days[0].heroes[0].changes.length, 1);
  });
  test("a season of one's choice, and null for one without any change", () => {
    assert.equal(patchNotes(sheets, { season: 15, today }).days.length, 1);
    assert.equal(patchNotes(sheets, { season: 17, today }), null);
    assert.equal(patchNotes(sheets, { season: 3, today }), null);
    assert.equal(patchNotes({}, { today }), null);
  });
});
