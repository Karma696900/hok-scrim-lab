import { test } from "node:test";
import assert from "node:assert/strict";
import { SHARE_HEIGHT, SHARE_WIDTH, shareCardHtml } from "./share-card.js";

const assets = { fonts: "", logo: "data:image/svg+xml;base64,AA==" };

test("a share picture is 1200 x 630, the size every network shows large", () => {
  assert.equal(SHARE_WIDTH, 1200);
  assert.equal(SHARE_HEIGHT, 630);
  const html = shareCardHtml(
    { title: "Devara", address: "hok-scrim-lab.com/heroes/devara" },
    assets
  );
  assert.match(html, /width: 1200px; height: 630px/);
});

test("every word of the card is escaped: a name cannot become markup", () => {
  const html = shareCardHtml(
    {
      kicker: "<b>x</b>",
      title: '<img src=x onerror="alert(1)">',
      sub: "a & b",
      lines: ["<i>line</i>"],
      address: "hok-scrim-lab.com/teams/<x>"
    },
    assets
  );
  assert.doesNotMatch(html, /<img src=x/);
  assert.doesNotMatch(html, /<b>x<\/b>|<i>line<\/i>/);
  assert.match(html, /&lt;img src=x onerror=&quot;alert\(1\)&quot;&gt;/);
  assert.match(html, /a &amp; b/);
});

test("the card carries the title, the kicker, the sub line and the address", () => {
  const html = shareCardHtml(
    {
      kicker: "Fighter · Mage",
      title: "Devara",
      sub: "Clash Lane · Jungle",
      address: "hok-scrim-lab.com/heroes/devara"
    },
    assets
  );
  for (const words of [
    "Fighter · Mage",
    ">Devara<",
    "Clash Lane · Jungle",
    "hok-scrim-lab.com/heroes/devara"
  ]) {
    assert.ok(html.includes(words), words);
  }
});

test("the longer the title, the smaller it is set, so it always holds in its box", () => {
  const size = title =>
    /<h1(?: class="([a-z]+)")?>/.exec(shareCardHtml({ title, address: "a" }, assets))[1] ?? "big";
  assert.equal(size("Devara"), "big");
  assert.equal(size("Amble - Winter"), "long");
  assert.equal(size("HOK reflex training drills"), "longer");
  assert.equal(size("HOK Honor of Kings draft simulator, scrims and tier list"), "longest");
  // a Chinese, Japanese or Korean sign is about twice as wide as a letter of the condensed face
  assert.equal(size("ミッドレーン ティアリスト"), "longer");
});

test("the text sits in a box between the brand and the address: nothing can run over them", () => {
  const html = shareCardHtml({ title: "x", address: "a" }, assets);
  assert.match(html, /\.body \{[^}]*top: 112px; bottom: 96px;[^}]*overflow: hidden;/);
});

test("with a row of heads under it, a title is never set at its biggest (the row needs the room)", () => {
  const html = shareCardHtml({ title: "x", address: "a" }, assets);
  assert.match(
    html,
    /\.body--wide h1:not\(\.longer, \.longest\) \{ font-size: 104px; line-height: 0\.9; \}/
  );
  assert.match(html, /\.heads--few \.head img \{ height: 160px; \}/);
});

test("a head can carry a note under its name (the lane, on the whole tier list)", () => {
  const html = shareCardHtml(
    {
      title: "Tier list",
      heads: [{ src: "https://a.example/x.png", name: "Jing", label: "SS", note: "Jungle" }],
      address: "a"
    },
    assets
  );
  assert.match(html, /<span>Jing<\/span><small>Jungle<\/small>/);
});

test("the art, the picture of a piece, the heads and the tier chip are drawn only when the card has them", () => {
  const bare = shareCardHtml({ title: "Teams", address: "a" }, assets);
  assert.doesNotMatch(bare, /class="art"|class="piece"|class="heads"|class="chip"/);
  const full = shareCardHtml(
    {
      title: "Jungle tier list",
      art: "https://camp.example/cover.jpg",
      piece: "data:image/webp;base64,AA==",
      chip: { label: "SS", text: "Clash Lane tier list", note: "67% win rate" },
      heads: [{ src: "https://camp.example/jing.jpg", name: "Jing", label: "S" }],
      address: "a"
    },
    assets
  );
  assert.match(full, /class="art" src="https:\/\/camp.example\/cover.jpg"/);
  assert.match(full, /class="piece" src="data:image\/webp;base64,AA=="/);
  assert.match(full, /class="heads[ "]/);
  assert.match(full, /class="chip tier-ss"/);
  assert.match(full, />Jing</);
});

test("a tier the card does not know gets no colour of its own (no class made from free text)", () => {
  const html = shareCardHtml(
    { title: "x", chip: { label: '"><script>', text: "t" }, address: "a" },
    assets
  );
  assert.match(html, /class="chip"/);
  assert.doesNotMatch(html, /<script>/);
});

test("a right-to-left language turns the card around", () => {
  assert.match(
    shareCardHtml({ title: "x", address: "a", lang: "ar", dir: "rtl" }, assets),
    /<html lang="ar" dir="rtl">/
  );
  assert.match(shareCardHtml({ title: "x", address: "a" }, assets), /<html lang="en" dir="ltr">/);
});

test("the card is unslop: no glow, no blur, no tracked capitals", () => {
  const html = shareCardHtml({ title: "x", address: "a" }, assets);
  assert.doesNotMatch(html, /backdrop-filter|letter-spacing|radial-gradient|drop-shadow/);
});

test("the card forbids every script and loads only pictures and its own faces", () => {
  const html = shareCardHtml({ title: "x", address: "a" }, assets);
  assert.match(
    html,
    /<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src https: data:; font-src data:; style-src 'unsafe-inline'">/
  );
});
