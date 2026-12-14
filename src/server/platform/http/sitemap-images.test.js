// The pictures of the sitemap (owner, 2026-12-01, SEO step 4): each hero page names its cover art, at the address the
// page itself shows it (the alt of that picture says whose it is), so that Google Images finds it.
import assert from "node:assert/strict";
import { test } from "node:test";
import { sitemapImages, imageTags } from "./sitemap-images.js";
import { resized } from "../../../shared/media.js";

const HEROES = [
  { id: "533", name: "Agudo" },
  { id: "105", name: "Lian Po" },
  { id: "999", name: "Nobody" }
];
const COVERS = {
  533: "https://camp.honorofkings.com/agudo.jpg",
  105: "https://camp.honorofkings.com/lianpo.jpg"
};

test("each hero page with a cover names it at the address its page draws it", () => {
  const images = sitemapImages({
    heroes: HEROES,
    covers: COVERS,
    base: "https://hok-scrim-lab.com"
  });
  assert.deepEqual(images.get("/heroes/agudo"), [
    `https://hok-scrim-lab.com${resized("https://camp.honorofkings.com/agudo.jpg", 960)}`
  ]);
  assert.ok(images.has("/heroes/lian-po"));
});

test("a hero without a cover, or a cover that is not a Camp picture, names nothing", () => {
  const images = sitemapImages({
    heroes: HEROES,
    covers: { ...COVERS, 999: "javascript:alert(1)" },
    base: "https://hok-scrim-lab.com"
  });
  assert.equal(images.has("/heroes/nobody"), false);
});

test("the tags are escaped image entries, and nothing for a page without pictures", () => {
  const tags = imageTags(["https://hok-scrim-lab.com/media/img?w=960&u=x"]);
  assert.equal(
    tags,
    "<image:image><image:loc>https://hok-scrim-lab.com/media/img?w=960&amp;u=x</image:loc></image:image>"
  );
  assert.equal(imageTags(undefined), "");
});

test("sitemap.xml declares the image namespace and the cover of each hero page", async () => {
  const { createSeoHandlers } = await import("./page-handler-seo.js");
  const store = {
    readHeroes: async () => HEROES,
    readCatalog: async () => ({}),
    competitiveSummary: async () => ({}),
    listOfficialTierLists: async () => [],
    heroChangeDays: async () => ({}),
    heroAdjustments: async () => ({}),
    rememberCompetitive: async () => [],
    heroCovers: async () => COVERS
  };
  const { sitemap } = createSeoHandlers({
    store,
    config: { appOrigin: "https://hok-scrim-lab.com" }
  });
  let body = "";
  const response = { type: () => response, set: () => response, send: text => (body = text) };
  await sitemap({ protocol: "https", get: () => "hok-scrim-lab.com" }, response, error => {
    throw error;
  });
  assert.match(body, /xmlns:image="http:\/\/www\.google\.com\/schemas\/sitemap-image\/1\.1"/);
  assert.match(
    body,
    /<loc>https:\/\/hok-scrim-lab\.com\/heroes\/agudo<\/loc>.*<image:image><image:loc>https:\/\/hok-scrim-lab\.com\/media\/img\?w=960&amp;u=https%3A%2F%2Fcamp\.honorofkings\.com%2Fagudo\.jpg&amp;v=\d+<\/image:loc><\/image:image><\/url>/
  );
  assert.doesNotMatch(body, /heroes\/nobody<\/loc>[^\n]*image:image/);
});
