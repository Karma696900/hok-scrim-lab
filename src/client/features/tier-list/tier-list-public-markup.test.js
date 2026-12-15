// The words of the public tier list that search engines read: the season in the heading, the best heroes of each lane
// in a sentence, and the questions players type ("best hero honor of kings", "best jungle hero"). The list is the
// editors' one, ranked by hand (owner, 2026-12-15): the page never speaks of tournament games.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { installFakeDom } from "../../../testing/fake-dom.js";

installFakeDom({ pathname: "/tier-list" });
const { onView: markup } = await import("./tier-list-public-markup.js");
const { bindTo } = await import("../../../shared/bind-to.js");
const { escapeHtml } = await import("../../lib/escape.js");

const NAMES = { 1: "Dharma", 2: "Devara", 3: "Fuzi", 4: "Lam", 5: "Agudo" };
const lane = (name, slug, heroes) => ({
  lane: name,
  slug,
  tiers: [
    { label: "SS", heroes: heroes.slice(0, 1) },
    { label: "S", heroes: heroes.slice(1) },
    { label: "D", heroes: [] }
  ],
  unranked: []
});
const DATA = {
  season: 15,
  updatedAt: "2026-11-10",
  lanes: [
    lane("Clash Lane", "clash", [
      { heroId: "1", source: "editors" },
      { heroId: "2", source: "editors" },
      { heroId: "3", source: "editors" }
    ]),
    lane("Jungle", "jungle", [{ heroId: "4", source: "editors" }])
  ]
};
const view = (slug = "") => {
  const it = {
    esc: escapeHtml,
    slug,
    data: DATA,
    nameOf: id => NAMES[id] ?? id,
    heroOf: () => null
  };
  bindTo(it, markup);
  return it;
};
const text = html => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

describe("the public tier list says in words what it shows", () => {
  test("its heading names the season of the game", () => {
    const page = view();
    page.root = { innerHTML: "" };
    page.paint();
    assert.match(page.root.innerHTML, /<h1>Honor of Kings tier list — Season 15<\/h1>/);
    const jungle = view("jungle");
    jungle.root = { innerHTML: "" };
    jungle.paint();
    assert.match(jungle.root.innerHTML, /<h1>Honor of Kings Jungle tier list — Season 15<\/h1>/);
  });

  test("the tab keeps the title of the server: the season, and each lane its own", () => {
    for (const [slug, title] of [
      ["", /^HOK Tier List Season 15 \(\w+ \d{4}\) — Honor of Kings$/],
      ["jungle", /^HOK Jungle Tier List Season 15 — Honor of Kings/]
    ]) {
      const page = view(slug);
      page.root = { innerHTML: "" };
      page.paint();
      assert.match(document.title, title);
    }
  });

  test("it says the editors rank the heroes by hand, never a number of tournament games", () => {
    const page = view();
    page.root = { innerHTML: "" };
    page.paint();
    const words = text(page.root.innerHTML);
    assert.match(words, /ranked by hand/);
    assert.match(words, /Updated on November 10, 2026/);
    assert.doesNotMatch(words, /tournament/i);
    assert.doesNotMatch(page.root.innerHTML, /tlp-stale|<small>/);
  });

  test("each lane names its best heroes in the editors' order", () => {
    const words = text(view().laneSummary(DATA.lanes[0]));
    assert.match(words, /Best Clash Lane heroes right now: Dharma, Devara(,)? and Fuzi\./);
    assert.doesNotMatch(words, /has won/);
  });

  test("the questions answer the best hero of each lane, the version of the game and when it changes", () => {
    const words = text(view().questions());
    assert.match(words, /What is the best hero in Honor of Kings right now\?/);
    assert.match(words, /Clash Lane: Dharma/);
    assert.match(words, /Jungle: Lam/);
    assert.match(words, /Is this tier list for Honor of Kings Global\?/);
    assert.match(words, /How often does the tier list change\?/);
    assert.match(words, /November 10, 2026/);
    assert.match(words, /ranked by hand/);
    assert.doesNotMatch(words, /tournament games/);
  });

  test("on the page of a lane, the first question is about that lane", () => {
    const words = text(view("jungle").questions());
    assert.match(words, /Who is the best Jungle hero in Honor of Kings right now\?/);
    assert.match(words, /Lam/);
    assert.doesNotMatch(words, /Dharma/);
  });
});
