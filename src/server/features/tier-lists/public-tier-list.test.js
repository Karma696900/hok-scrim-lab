// The public tier list is the editors' one (/ratings), as they placed it: their tier and their order within a tier.
// Tournament games never move a hero (owner, 2026-12-15); a hero of the lane they did not place is not ranked yet.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { LANE_SLUGS, publicTierList } from "./public-tier-list.js";

const heroes = ids => ids.map(([id, lanes, name]) => ({ id, name: name ?? id, lanes }));
const official = (lane, tiers) => ({
  [lane]: { tiers: Object.entries(tiers).map(([label, ids]) => ({ label, heroes: ids })) }
});
const clashOf = result => result.lanes.find(item => item.lane === "Clash Lane");
const tierOfHero = (result, heroId) =>
  clashOf(result).tiers.find(tier => tier.heroes.some(hero => hero.heroId === heroId))?.label ??
  null;

describe("the public tier list", () => {
  test("each hero has the tier the editors gave it, and nothing else decides", () => {
    const result = publicTierList({
      official: official("Clash Lane", { D: ["a"], SS: ["c"], B: ["b"] }),
      heroes: heroes([
        ["a", ["Clash Lane"]],
        ["b", ["Clash Lane"]],
        ["c", ["Clash Lane"]]
      ])
    });
    assert.deepEqual(
      ["a", "b", "c"].map(id => tierOfHero(result, id)),
      ["D", "B", "SS"]
    );
    assert.equal(clashOf(result).slug, LANE_SLUGS["Clash Lane"]);
    assert.deepEqual(clashOf(result).tiers[0].heroes, [{ heroId: "c", source: "editors" }]);
  });

  test("within a tier, the editors' order is kept", () => {
    const result = publicTierList({
      official: official("Clash Lane", { S: ["z", "x", "y"] }),
      heroes: heroes([
        ["x", ["Clash Lane"], "Alpha"],
        ["y", ["Clash Lane"], "Beta"],
        ["z", ["Clash Lane"], "Gamma"]
      ])
    });
    assert.deepEqual(
      clashOf(result).tiers[1].heroes.map(hero => hero.heroId),
      ["z", "x", "y"]
    );
  });

  test("a hero of the lane the editors did not place waits under not ranked yet, by name", () => {
    const result = publicTierList({
      official: official("Clash Lane", { A: ["rated"] }),
      heroes: heroes([
        ["rated", ["Clash Lane"]],
        ["new", ["Clash Lane"], "Zed"],
        ["old", ["Clash Lane"], "Abe"]
      ])
    });
    assert.equal(tierOfHero(result, "rated"), "A");
    assert.deepEqual(clashOf(result).unranked, ["old", "new"]);
  });

  test("five lanes of six tiers, even with nothing rated; a tier name it does not know is left out", () => {
    const result = publicTierList({
      official: official("Clash Lane", { Z: ["a"] }),
      heroes: heroes([["a", ["Clash Lane"]]]),
      updatedAt: "2026-12-15"
    });
    assert.equal(result.lanes.length, 5);
    assert.ok(
      result.lanes.every(lane => lane.tiers.map(tier => tier.label).join() === "SS,S,A,B,C,D")
    );
    assert.deepEqual(clashOf(result).unranked, ["a"]);
    assert.equal(result.updatedAt, "2026-12-15");
  });
});
