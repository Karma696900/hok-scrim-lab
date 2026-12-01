// A picture whose name is not written beside it carries the name in its alt (owner, 2026-12-01, SEO step 4): Google
// Images reads the alt, not the tooltip or the label of the button around it. A picture with its name written beside it
// keeps an empty alt, or a screen reader would say the name twice.
import assert from "node:assert/strict";
import { test } from "node:test";
import { installFakeDom } from "../../../testing/fake-dom.js";

installFakeDom({ pathname: "/popular" });
const { avatar } = await import("./hero-stats-pieces.js");
const { slotButton, pieceImage } = await import("../build-lab/build-lab-view.js");
const { portrait } = await import("../popular/popular-page-markup.js");
const { slotImage } = await import("../../lib/dom.js");

const escapeHtml = value =>
  String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const HERO = { id: "533", name: "Agudo", image: "https://camp.honorofkings.com/agudo.png" };
const ITEM = { id: "7", name: "Boots of Dexterity", imageId: "abc" };
const altOf = html => /<img\b[^>]*\balt="([^"]*)"/.exec(html)?.[1];

test("a hero's avatar alone (counters, matchups) is named in its alt", () => {
  assert.equal(altOf(avatar(HERO, { escapeHtml })), "Agudo");
  assert.equal(altOf(avatar(HERO, { escapeHtml, action: false })), "Agudo");
});

test("an item alone in its slot is named in its alt", () => {
  assert.equal(altOf(slotButton("item", ITEM, { escapeHtml })), "Boots of Dexterity");
});

test("a hero's portrait in a draft lineup is named in its alt", () => {
  const view = { heroOf: () => HERO, nameOf: () => "Agudo", esc: escapeHtml };
  assert.equal(altOf(portrait(view, "533", 32)), "Agudo");
});

test("the name in the alt is escaped", () => {
  assert.equal(altOf(slotImage({ ...HERO, name: 'A"B' }, 'A"B')), "A&quot;B");
});

test("a picture with its name written beside it keeps an empty alt", () => {
  assert.equal(altOf(slotImage(HERO)), "");
  assert.equal(altOf(pieceImage(ITEM, 48, escapeHtml)), "");
});

test("the big picture of a hero's page says whose it is, for Google Images", async () => {
  const { sceneMarkup } = await import("./hero-sheet-scene.js");
  const html = sceneMarkup({
    hero: HERO,
    sheet: null,
    details: { art: { cover: "https://camp.honorofkings.com/agudo-cover.jpg" } },
    ctx: {},
    isAdmin: false,
    roster: [HERO],
    canTrain: false
  });
  assert.match(html, /<img class="hs-scene__art" [^>]*alt="Agudo, Honor of Kings hero"/);
});

test("the hero's page says the other names the staff entered, and nothing when there is none", async () => {
  const { sceneMarkup } = await import("./hero-sheet-scene.js");
  const scene = hero =>
    sceneMarkup({
      hero,
      sheet: null,
      details: {},
      ctx: {},
      isAdmin: false,
      roster: [hero],
      canTrain: false
    });
  assert.match(
    scene({ ...HERO, aliases: ["Agu", "The <Hunter>"] }),
    /<p class="hs-scene__official">Also known as: Agu, The &lt;Hunter&gt;<\/p>/
  );
  assert.doesNotMatch(scene({ ...HERO, aliases: [] }), /Also known as/);
  assert.doesNotMatch(scene(HERO), /Also known as/);
});
