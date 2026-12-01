import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { registerShareRoute, shareImagePath } from "./share-route.js";

test("the address of a page's picture: its language, then its own path, ending in .jpg", () => {
  assert.equal(shareImagePath("/heroes/devara", "en"), "/share-image/en/heroes/devara.jpg");
  assert.equal(shareImagePath("/fr/heroes/devara", "fr"), "/share-image/fr/heroes/devara.jpg");
  assert.equal(shareImagePath("/", "en"), "/share-image/en/index.jpg");
  assert.equal(shareImagePath("/ja", "ja"), "/share-image/ja/index.jpg");
  assert.equal(shareImagePath("/tier-list/jungle/", "en"), "/share-image/en/tier-list/jungle.jpg");
});

const asked = [];
let server;
let base;
const pass = (_request, _response, next) => next();

before(async () => {
  const app = express();
  registerShareRoute(app, {
    limiters: { media: pass },
    shareImages: {
      get: async (path, language) => {
        asked.push([path, language]);
        return path === "/nothing" || path === "/fr/nothing" ? null : Buffer.from("jpeg");
      }
    }
  });
  const bare = express();
  registerShareRoute(bare, { limiters: { media: pass }, shareImages: null });
  app.use("/bare", bare);
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => server.close());

test("a page's picture is sent as a JPEG that every network may keep for a day", async () => {
  const response = await fetch(`${base}/share-image/en/heroes/devara.jpg`);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "image/jpeg");
  assert.equal(response.headers.get("cache-control"), "public, max-age=86400");
  assert.equal(Buffer.from(await response.arrayBuffer()).toString(), "jpeg");
  assert.deepEqual(asked.at(-1), ["/heroes/devara", "en"]);
});

test("the page is asked for at its own address in the language of the picture", async () => {
  await fetch(`${base}/share-image/fr/heroes/devara.jpg`);
  assert.deepEqual(asked.at(-1), ["/fr/heroes/devara", "fr"]);
  await fetch(`${base}/share-image/fr/index.jpg`);
  assert.deepEqual(asked.at(-1), ["/fr", "fr"]);
  await fetch(`${base}/share-image/en/index.jpg`);
  assert.deepEqual(asked.at(-1), ["/", "en"]);
});

test("no picture for the page (or no Chromium): the site's own picture instead", async () => {
  for (const address of [
    `${base}/share-image/en/nothing.jpg`,
    `${base}/bare/share-image/en/heroes/devara.jpg`
  ]) {
    const response = await fetch(address, { redirect: "manual" });
    assert.equal(response.status, 302, address);
    assert.equal(response.headers.get("location"), "/og-image.png");
  }
});

test("an unknown language, a strange path or another ending is not found, and nothing is drawn", async () => {
  const before = asked.length;
  for (const path of [
    "/share-image/xx/heroes/devara.jpg",
    "/share-image/en/heroes/devara.png",
    "/share-image/en/heroes/%3Cscript%3E.jpg",
    `/share-image/en/${"a".repeat(200)}.jpg`
  ]) {
    const response = await fetch(base + path, { redirect: "manual" });
    assert.equal(response.status, 404, path);
  }
  assert.equal(asked.length, before);
});
