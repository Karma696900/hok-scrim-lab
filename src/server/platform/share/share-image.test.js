import { test } from "node:test";
import assert from "node:assert/strict";
import { createShareImages } from "./share-image.js";

const heroes = [
  {
    id: "199",
    name: "Devara",
    image: "https://camp.example/d.png",
    roles: ["Fighter"],
    lanes: ["Clash Lane"]
  }
];
const store = {
  readHeroes: async () => heroes,
  getHeroDetails: async () => null,
  competitiveGames: async () => []
};
const assets = { fonts: "", logo: "data:image/svg+xml;base64,AA==" };

/** A stand-in for Chromium: records what it is asked to draw, and how many draws run at once. */
function fakeChromium({ fail = false } = {}) {
  const seen = { launches: 0, drawn: [], running: 0, most: 0, routed: [] };
  const launch = async () => {
    seen.launches += 1;
    if (fail) {
      throw new Error("no chromium here");
    }
    return {
      newContext: async options => {
        seen.options = options;
        return {
          route: async (_pattern, handler) => seen.routed.push(handler),
          newPage: async () => ({
            setContent: async html => {
              seen.running += 1;
              seen.most = Math.max(seen.most, seen.running);
              await new Promise(resolve => setTimeout(resolve, 5));
              seen.drawn.push(html);
            },
            evaluate: async () => true,
            screenshot: async options => {
              seen.running -= 1;
              seen.screenshot = options;
              return Buffer.from("jpeg");
            }
          }),
          close: async () => {}
        };
      },
      close: async () => {}
    };
  };
  return { launch, seen };
}

const quiet = { warn: () => {}, info: () => {} };
const make = (chromium, options = {}) =>
  createShareImages({
    launch: chromium.launch,
    store,
    host: "hok-scrim-lab.com",
    logger: quiet,
    assets,
    tierList: async () => ({ lanes: [] }),
    ...options
  });

test("a page's picture is drawn by Chromium at 1200 x 630, as a JPEG, from the page's card", async () => {
  const chromium = fakeChromium();
  const images = make(chromium);
  const picture = await images.get("/heroes/devara", "en");
  assert.deepEqual(picture, Buffer.from("jpeg"));
  assert.deepEqual(chromium.seen.options.viewport, { width: 1200, height: 630 });
  assert.equal(chromium.seen.screenshot.type, "jpeg");
  assert.match(chromium.seen.drawn[0], />Devara</);
  images.close();
});

test("the same card is drawn once: the second asking gets the kept picture", async () => {
  const chromium = fakeChromium();
  const images = make(chromium);
  await images.get("/heroes/devara", "en");
  await images.get("/heroes/devara", "en");
  await Promise.all([images.get("/heroes/devara", "fr"), images.get("/heroes/devara", "fr")]);
  assert.equal(chromium.seen.drawn.length, 2, "one for English, one for French");
  images.close();
});

test("an address with no page gets no picture, and Chromium is not even started", async () => {
  const chromium = fakeChromium();
  const images = make(chromium);
  assert.equal(await images.get("/nothing/here", "en"), null);
  assert.equal(chromium.seen.launches, 0);
  images.close();
});

test("without Chromium there is no picture (the page keeps the site's own one), and nothing throws", async () => {
  const warnings = [];
  const images = make(fakeChromium({ fail: true }), {
    logger: { ...quiet, warn: (...args) => warnings.push(args) }
  });
  assert.equal(await images.get("/heroes/devara", "en"), null);
  assert.equal(warnings.length, 1);
  images.close();
});

test("pictures are drawn one at a time", async () => {
  const chromium = fakeChromium();
  const images = make(chromium);
  await Promise.all(
    ["/heroes/devara", "/scrims", "/teams", "/tier-lists"].map(path => images.get(path, "en"))
  );
  assert.equal(chromium.seen.most, 1);
  assert.equal(chromium.seen.drawn.length, 4);
  images.close();
});

test("past the queue's limit an asking gets no picture instead of waiting", async () => {
  const chromium = fakeChromium();
  const images = make(chromium, { maxQueued: 1 });
  const results = await Promise.all(
    ["/heroes/devara", "/scrims", "/teams"].map(path => images.get(path, "en"))
  );
  assert.ok(results.includes(null));
  images.close();
});

test("the drawing page may load pictures only: no script, no other request leaves the server", async () => {
  const chromium = fakeChromium();
  const images = make(chromium);
  await images.get("/heroes/devara", "en");
  const handler = chromium.seen.routed[0];
  const outcome = async (url, resourceType) => {
    let answer = null;
    await handler({
      request: () => ({ url: () => url, resourceType: () => resourceType }),
      continue: async () => (answer = "continue"),
      abort: async () => (answer = "abort")
    });
    return answer;
  };
  assert.equal(await outcome("https://camp.example/cover.jpg", "image"), "continue");
  assert.equal(await outcome("http://169.254.169.254/latest", "image"), "abort");
  assert.equal(await outcome("https://evil.example/x.js", "script"), "abort");
  assert.equal(await outcome("https://evil.example/", "fetch"), "abort");
  images.close();
});
