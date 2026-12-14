// A page that is closed to the person, or that has nothing to show yet, is never a dead end: it says what the place is
// and opens three doors to what everybody can use (2026-12-14: six pages were a title and one line for a visitor).
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { installFakeDom } from "../../testing/fake-dom.js";

installFakeDom();
const { state } = await import("../app/app-state.js");
const { doorsHtml } = await import("./doors.js");
const { drawGate } = await import("../features/community/gate.js");
const { setFigure } = await import("../features/community/stage.js");

beforeEach(() => {
  state.auth = { user: null };
  state.heroes = Array.from({ length: 40 }, (_, index) => ({ id: `h${index}`, name: `H${index}` }));
});

const linksOf = html => [...html.matchAll(/class="door" href="([^"]+)"/g)].map(([, href]) => href);

test("the doors lead to the pages asked for, each with a hero of its own", () => {
  const html = doorsHtml(["heroes", "tierList", "meta"], 5);
  assert.deepEqual(linksOf(html), ["/heroes", "/tier-list", "/popular/heroes"]);
  const heroes = [...html.matchAll(/data-art="([^"]+)"/g)].map(([, id]) => id);
  assert.equal(new Set(heroes).size, 3);
});

test("a closed page says what it is, how to come in, and what is open", () => {
  const app = { innerHTML: "", querySelector: () => null, querySelectorAll: () => [] };
  drawGate(app, {
    title: "Hero guides",
    text: "How to play each hero.",
    message: "Sign in to write the guides of the heroes.",
    signedIn: false,
    next: "/guides/a b",
    doors: ["heroes", "tierList", "meta"]
  });
  assert.match(app.innerHTML, /<h1>Hero guides<\/h1><p>How to play each hero\.<\/p>/);
  assert.match(app.innerHTML, /href="\/login\?next=%2Fguides%2Fa%20b"/);
  assert.equal(linksOf(app.innerHTML).length, 3);
});

test("somebody who is signed in is not asked to sign in", () => {
  const app = { innerHTML: "", querySelector: () => null, querySelectorAll: () => [] };
  drawGate(app, {
    title: "T",
    text: "X",
    message: "M",
    signedIn: true,
    next: "/",
    doors: ["items"]
  });
  assert.doesNotMatch(app.innerHTML, /\/login/);
});

test("a figure of the community that is zero leaves the stage, one about the person stays", () => {
  const item = { hidden: false };
  const node = { textContent: "–", closest: () => item };
  const root = { querySelector: () => node };
  setFigure(root, "fig-open", "0", { hideZero: true });
  assert.equal(item.hidden, true);
  setFigure(root, "fig-open", "4", { hideZero: true });
  assert.equal(item.hidden, false);
  setFigure(root, "fig-answer", 0);
  assert.deepEqual([node.textContent, item.hidden], ["0", false]);
});
