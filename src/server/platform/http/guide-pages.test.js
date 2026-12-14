// The pages that answer a question players search: the counters of a hero (/heroes/arli/counters) and the patch notes of
// a season (/patch-notes/s15). Each has its own title and description, a hero played too little or an unknown season is a
// real 404, the old address of a hero is sent on, and the sitemap only lists the pages that exist.
import assert from "node:assert/strict";
import { after, describe, test } from "node:test";
import { matchRoute } from "../../../shared/routes.js";
import { DESCRIPTION_ROOM } from "./page-description.js";
import { describeCounters, describePatchNotes, guideUrls } from "./page-handler-guides.js";
import { localized } from "./page-handler-parts.js";
import { sampleHeroes, startTestServer } from "../../../testing/test-app.js";

const id = number => `h${String(number).padStart(2, "0")}`;
const NAMES = [
  ...["Arli", "Liang", "Yuhuan", "Dharma", "Fuzi"],
  ...["Bai Qi", "Allain", "Mozi", "Daji", "Lam"],
  ...["Luna", "Angela", "Heino", "Nezha", "Ying"]
];
const heroes = NAMES.map((name, index) => ({
  id: id(index + 1),
  name,
  lanes: ["Farm Lane"],
  image: ""
}));
const [blue, beaten, strong] = [0, 5, 10].map(from =>
  heroes.slice(from, from + 5).map(hero => hero.id)
);
/** `count` games of Arli's side: it beats the second five heroes and loses to the last five, in turn. */
const gamesOf = count =>
  Array.from({ length: count }, (_, index) => ({
    playedOn: "2026-10-01",
    blueTeam: "A",
    redTeam: "B",
    winner: index % 2 ? "B" : "A",
    picks: { blue, red: index % 2 ? strong : beaten }
  }));
const change = (day, seasonName) => ({
  seasonName,
  publishedAt: `${day}T01:00:00Z`,
  tag: { text: "Stat Buffs" },
  summary: "Stats Buffed",
  changes: []
});
const storeOf = ({ games = [], adjustments = {} } = {}) => ({
  readHeroes: async () => heroes,
  competitiveGames: async () => games,
  heroAdjustments: async () => adjustments,
  rememberCompetitive: async (_key, make) => make()
});
const ctxOf = data => ({ store: storeOf(data), bannerSrcset: async () => "" });
const counters = (data, name = "arli", language = "en") =>
  describeCounters(ctxOf(data), matchRoute(`/heroes/${name}/counters`), language);
const patch = (data, address = "/patch-notes") =>
  describePatchNotes(ctxOf(data), matchRoute(address), "en", localized);

describe("the page of the counters of a hero", () => {
  test("has its own title and a description that answers, whole in a search result", async () => {
    const info = await counters({ games: gamesOf(30) });
    assert.equal(info.status, 200);
    assert.match(info.title, /^Arli counters — HOK Honor of Kings matchups/);
    assert.match(
      info.description,
      /^Who counters Arli in Honor of Kings: .*(Luna|Angela|Heino|Nezha|Ying)/
    );
    assert.ok(info.description.length <= DESCRIPTION_ROOM, info.description);
    const french = await counters({ games: gamesOf(30) }, "arli", "fr");
    assert.match(french.title, /^Counters Arli/);
  });

  test("a hero played too little, or that does not exist, is a 404", async () => {
    assert.equal(await counters({ games: gamesOf(6) }), null);
    assert.equal(await counters({ games: gamesOf(30) }, "nobody"), null);
  });

  test("the old address with the number of the hero is sent to the one with its name", async () => {
    const moved = await counters({ games: gamesOf(30) }, "h01");
    assert.deepEqual([moved.status, moved.redirect], [301, "/heroes/arli/counters"]);
  });
});

describe("the page of the patch notes", () => {
  const adjustments = {
    h01: [change("2026-12-03", "S16"), change("2026-08-20", "S15")],
    h02: [change("2026-11-05", "S16")]
  };

  test("the hub is the latest season; an older one has its own address", async () => {
    const hub = await patch({ adjustments });
    assert.match(hub.title, /^HOK patch notes Season 16 — Honor of Kings changes/);
    assert.match(hub.description, /2 hero changes/);
    assert.match(hub.description, /December 3, 2026/);
    const older = await patch({ adjustments }, "/patch-notes/s15");
    assert.match(older.title, /Season 15/);
    assert.equal(older.own, undefined);
    assert.ok(hub.description.length <= DESCRIPTION_ROOM, hub.description);
  });

  test("the latest season's own address points to the hub, so that the two are one page", async () => {
    assert.equal((await patch({ adjustments }, "/patch-notes/s16")).own, "/patch-notes");
  });

  test("a season without any change is a 404; the hub stays open on an empty site", async () => {
    assert.equal(await patch({ adjustments }, "/patch-notes/s3"), null);
    const empty = await patch({});
    assert.equal(empty.status, 200);
    assert.match(empty.title, /^HOK patch notes — Honor of Kings buffs and nerfs/);
  });

  test("the sitemap lists the heroes that have a page and each season once", async () => {
    const urls = await guideUrls(storeOf({ games: gamesOf(30), adjustments }), heroes);
    assert.ok(urls.includes("/heroes/arli/counters"));
    assert.ok(urls.includes("/patch-notes") && urls.includes("/patch-notes/s15"));
    assert.ok(!urls.includes("/patch-notes/s16"), "it is /patch-notes");
    const quiet = await guideUrls(storeOf({ games: gamesOf(6) }), heroes);
    assert.deepEqual(quiet, ["/patch-notes"], "no page that would answer 404");
  });
});

const app = await startTestServer({ seedHeroes: false });
if (app) {
  await app.store.saveHeroes(
    sampleHeroes(15).map((hero, index) => ({ ...hero, ...heroes[index], image: hero.image })),
    "20261214"
  );
}
after(async () => {
  await app?.close();
});
const skip = app ? false : "MySQL is not reachable (docker compose up -d mysql)";

describe("these pages over HTTP", { skip }, () => {
  test("a hero nobody played has no page of counters, the API says so, and the patch notes are open", async () => {
    assert.equal((await fetch(`${app.baseUrl}/heroes/arli/counters`)).status, 404);
    const matchups = await fetch(`${app.baseUrl}/api/heroes/arli/matchups`);
    assert.equal(matchups.status, 200);
    assert.equal((await matchups.json()).enough, false);
    assert.equal((await fetch(`${app.baseUrl}/patch-notes`)).status, 200);
    assert.equal((await fetch(`${app.baseUrl}/fr/patch-notes`)).status, 200);
    assert.equal((await fetch(`${app.baseUrl}/patch-notes/s2`)).status, 404);
    const xml = await (await fetch(`${app.baseUrl}/sitemap.xml`)).text();
    assert.match(xml, /\/patch-notes<\/loc>/);
    assert.doesNotMatch(xml, /\/counters<\/loc>/);
  });

  test("which heroes use each piece is open to everybody", async () => {
    const uses = await fetch(`${app.baseUrl}/api/catalog/uses`);
    assert.equal(uses.status, 200);
    assert.deepEqual(await uses.json(), { items: {}, arcana: {}, spells: {} });
  });
});
