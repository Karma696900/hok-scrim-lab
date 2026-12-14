// The heroes that use a piece of the catalogue: read from the recommended builds, each hero once.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { pieceUses } from "./piece-uses.js";

const build = (items, more = {}) => ({ items, utility: [], late: [], core: [], ...more });

describe("who uses a piece", () => {
  test("an item, an arcana and a spell list the heroes whose builds hold them", () => {
    const uses = pieceUses([
      {
        heroId: "h01",
        build: build([12, 13], {
          late: [14],
          spells: [5],
          arcana: { red: [{ id: 3, count: 10 }], blue: [], green: [] }
        })
      },
      { heroId: "h02", build: build([13]) }
    ]);
    assert.deepEqual(uses.items, { 12: ["h01"], 13: ["h01", "h02"], 14: ["h01"] });
    assert.deepEqual(uses.arcana, { 3: ["h01"] });
    assert.deepEqual(uses.spells, { 5: ["h01"] });
  });

  test("a hero with two builds around the same item counts once", () => {
    const uses = pieceUses([
      { heroId: "h01", build: build([12]) },
      { heroId: "h01", build: build([12, 13]) }
    ]);
    assert.deepEqual(uses.items, { 12: ["h01"], 13: ["h01"] });
  });

  test("no build, or a build that cannot be read: nobody, and no failure", () => {
    const none = { items: {}, arcana: {}, spells: {} };
    assert.deepEqual(pieceUses([]), none);
    assert.deepEqual(pieceUses([{ heroId: "h01", build: null }]), none);
  });
});
