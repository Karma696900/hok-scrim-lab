// The counters of a hero: who beats it, whom it beats, whom it wins with, and when there is too little to say.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { MATCHUPS, heroMatchups } from "./matchups.js";

const game = (blue, red, winner, playedOn = "2026-09-01") => ({
  blueTeam: "A",
  redTeam: "B",
  winner,
  playedOn,
  picks: { blue, red }
});
const times = (count, make) => Array.from({ length: count }, (_, index) => make(index));

describe("the counters of a hero", () => {
  const games = [
    // "x" loses 6 of its 8 games against "bane", wins 7 of 8 against "prey", with "pal" on its side when it wins
    ...times(8, index => game(["x", index < 2 ? "pal" : "n1"], ["bane"], index < 2 ? "A" : "B")),
    ...times(8, index => game(["prey"], ["x", index < 7 ? "pal" : "n2"], index < 7 ? "B" : "A")),
    ...times(4, () => game(["x"], ["rare"], "B", "2026-10-02"))
  ];
  const found = heroMatchups(games, "x");

  test("the heroes that beat it, with ITS wins", () => {
    assert.deepEqual(found.counters, [{ heroId: "bane", games: 8, wins: 2 }]);
  });
  test("the heroes it beats and the ones it wins with", () => {
    assert.deepEqual(found.beats, [{ heroId: "prey", games: 8, wins: 7 }]);
    assert.deepEqual(found.partners, [{ heroId: "pal", games: 9, wins: 9 }]);
  });
  test("a hero met too little is in no list", () => {
    assert.equal(
      [...found.counters, ...found.beats].some(entry => entry.heroId === "rare"),
      false
    );
  });
  test("the games it counted, and their days", () => {
    assert.deepEqual(
      [found.games, found.wins, found.first, found.last],
      [20, 9, "2026-09-01", "2026-10-02"]
    );
  });
  test("a half of the games is neither a win nor a loss", () => {
    const even = times(6, index => game(["x"], ["even"], index % 2 ? "A" : "B"));
    const { counters, beats } = heroMatchups(even, "x");
    assert.deepEqual([counters, beats], [[], []]);
  });
  test("fewer than three heroes in a list, or too few games: not enough for a page", () => {
    assert.equal(found.enough, false);
    const rich = [
      ...["a", "b", "c"].flatMap(id => times(6, () => game(["x"], [id], "B"))),
      ...["d", "e", "f"].flatMap(id => times(6, () => game(["x"], [id], "A")))
    ];
    assert.equal(heroMatchups(rich, "x").enough, true);
    assert.equal(rich.length >= MATCHUPS.minPicks, true);
    assert.equal(heroMatchups(games, "nobody").enough, false);
  });
  test("the more certain of two equal rates comes first", () => {
    const list = [
      ...times(5, () => game(["x"], ["few"], "B")),
      ...times(9, () => game(["x"], ["many"], "B"))
    ];
    assert.deepEqual(
      heroMatchups(list, "x").counters.map(entry => entry.heroId),
      ["many", "few"]
    );
  });
});
