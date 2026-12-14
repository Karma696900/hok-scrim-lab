// What a visitor sees on the overview: the four figures say what the site holds (a row of zeros reads as a broken
// page), and the rail of heroes shows different faces (a Flowborn has one form per lane with the same name). The note
// about the roster's cache speaks to the person who runs the site, so only that person reads it (2026-12-14).
import assert from "node:assert/strict";
import { beforeEach, describe, test } from "node:test";
import { installFakeDom } from "../../../testing/fake-dom.js";

installFakeDom();
const { state } = await import("../../app/app-state.js");
const { heroRail, statsStrip } = await import("./home-view.js");
const { dataNotice } = await import("../../lib/dom.js");

const hero = (id, more = {}) => ({
  id,
  name: id,
  image: `https://camp.honorofkings.com/${id}.png`,
  availableGlobal: true,
  lanes: ["Mid Lane"],
  ...more
});
const figuresOf = html =>
  [...html.matchAll(/<b>([^<]*)<\/b><span>([^<]*)<\/span><\/div>/g)].map(([, value, label]) => [
    label,
    value
  ]);
const counts = {
  heroes: 120,
  games: 0,
  tierLists: 0,
  series: 0,
  activeSeries: 0,
  tournamentGames: 1204
};

beforeEach(() => {
  state.overview = {
    counts,
    gameData: { items: { count: 115, images: [] } },
    active: [],
    recent: []
  };
  state.auth = { user: null };
});

describe("the figures of the overview", () => {
  test("a visitor reads what the site holds, never a zero", () => {
    assert.deepEqual(figuresOf(statsStrip(counts)), [
      ["Heroes", "120"],
      ["Items", "115"],
      ["Tournament games", "1,204"],
      ["Exercises", "8"]
    ]);
  });

  test("a person who has played reads their own figures, with the rule of the data", () => {
    const html = statsStrip({ ...counts, games: 3, tierLists: 1 });
    assert.deepEqual(
      figuresOf(html).map(([label]) => label),
      ["Heroes", "Games recorded", "Tier lists", "Active series"]
    );
    assert.match(html, /Global data only/);
  });
});

describe("the rail of heroes", () => {
  test("shows one form of the Flowborn when all the lanes are listed", () => {
    state.heroes = [
      ...["a", "b", "c", "d"].map(id => hero(`flow-${id}`, { name: "Flowborn", isFlowborn: true })),
      ...Array.from({ length: 12 }, (_, index) => hero(`h${index}`))
    ];
    const shown = [...heroRail("All").matchAll(/data-hero-id="([^"]+)"/g)].map(([, id]) => id);
    assert.equal(shown.filter(id => id.startsWith("flow-")).length <= 1, true);
    assert.equal(shown.length, 12);
  });
});

describe("the note about the roster's cache", () => {
  beforeEach(() => {
    state.roster = { heroes: [hero("a")], usingCache: true, sourceUpdated: "20261213" };
  });
  test("is not shown to a visitor nor to a player", () => {
    assert.equal(dataNotice(), "");
    state.auth = { user: { id: "1", isAdmin: false } };
    assert.equal(dataNotice(), "");
  });
  test("is shown to the administrator", () => {
    state.auth = { user: { id: "1", isAdmin: true } };
    assert.match(dataNotice(), /20261213/);
  });
  test("a missing roster is said to everybody", () => {
    state.roster = null;
    assert.match(dataNotice(), /No validated Global hero roster/);
  });
});
