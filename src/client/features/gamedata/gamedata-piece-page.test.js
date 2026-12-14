// The page of one item says in sentences what it costs, what it gives, what it goes into and who uses it; it never
// says what is not known, and its neighbours exist for the small items too.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { installFakeDom } from "../../../testing/fake-dom.js";

installFakeDom({ pathname: "/items/2" });
const { escapeHtml } = await import("../../lib/escape.js");
const { about, neighbours, users } = await import("./gamedata-piece-page.js");
const { mainStats } = await import("./gamedata-page-parts.js");

const items = [
  { id: 1, name: "Cloak", tier: "basic", price: 275, components: [], stats: [] },
  { id: 2, name: "Great Cloak", tier: "final", shopCategory: "defense", components: [1] },
  { id: 3, name: "Ring", tier: "basic", components: [] },
  { id: 4, name: "Shield", tier: "final", shopCategory: "defense", components: [] }
];
const heroes = [1, 2, 3, 4, 5, 6, 7].map(n => ({ id: `h${n}`, name: `Hero ${n}`, lanes: [] }));
const viewOf = uses => {
  const view = { section: "items", catalog: { items, stats: [] }, state: { heroes }, uses };
  view.esc = escapeHtml;
  view.all = () => items;
  view.mainStats = piece => mainStats(view, piece);
  return view;
};

describe("the page of one item", () => {
  test("a part says its price and what it builds into", () => {
    const words = about(viewOf(null), items[0]);
    assert.equal(words, "Cloak costs 275 gold in Honor of Kings. It builds into Great Cloak.");
  });

  test("the heroes whose recommended build holds it, all of them when they are few", () => {
    const view = viewOf({ items: { 2: ["h2", "h1", "gone"] } });
    assert.equal(about(view, items[1]), "In the recommended build of Hero 1 and Hero 2.");
    assert.match(users(view, items[1]), /Heroes who use Great Cloak/);
    assert.equal(users(view, items[1]).match(/<li>/g).length, 2, "an unknown hero is left out");
  });

  test("many heroes: how many, and the first ones", () => {
    const view = viewOf({ items: { 2: heroes.map(hero => hero.id) } });
    assert.match(about(view, items[1]), /build of 7 heroes, such as Hero 1, .*Hero 5\.$/);
  });

  test("nothing known: no sentence, no list", () => {
    assert.equal(about(viewOf(null), items[2]), "");
    assert.equal(users(viewOf(null), items[2]), "");
  });

  test("the pieces next to it: its category of the shop, else its level", () => {
    const near = piece => neighbours(viewOf(null), piece).map(item => item.name);
    assert.deepEqual(near(items[1]), ["Shield"]);
    assert.deepEqual(near(items[0]), ["Ring"]);
  });
});
