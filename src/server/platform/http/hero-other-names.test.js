// The other names of a hero, entered by the staff (owner, 2026-12-01, SEO step 4): given to search engines as the
// alternateName of what the page is about, so that a search for the other name finds the page.
import assert from "node:assert/strict";
import { test } from "node:test";
import { structuredData } from "./page-handler-seo.js";

const page = aliases =>
  structuredData({
    matched: { view: "hero", heroId: "lian-po" },
    info: {
      status: 200,
      index: true,
      title: "Lian Po",
      description: "d",
      heroName: "Lian Po",
      aliases
    },
    base: "https://hok-scrim-lab.com",
    language: "en"
  });
const data = html =>
  JSON.parse(/<script type="application\/ld\+json">(.*)<\/script>/s.exec(html)[1]);

test("a hero with other names: the page is about the hero, known by those names too", () => {
  assert.deepEqual(data(page(["Lianpo", "The Rock"])).about, {
    "@type": "Thing",
    name: "Lian Po",
    alternateName: ["Lianpo", "The Rock"]
  });
});

test("a hero without other names: nothing is added", () => {
  assert.equal(data(page([])).about, undefined);
  assert.equal(data(page(undefined)).about, undefined);
});
