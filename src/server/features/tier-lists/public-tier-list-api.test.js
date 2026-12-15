// The public tier list through the API: open to everybody, exactly the editors' ratings (tournament games never move a
// hero), the same tier on the hero page, and a saved rating showing at once.
import assert from "node:assert/strict";
import { after, describe, test } from "node:test";
import { addDays } from "../../../shared/period.js";
import { startTestServer } from "../../../testing/test-app.js";

const app = await startTestServer();
after(async () => {
  await app?.close();
});
const skip = app ? false : "MySQL is not reachable (docker compose up -d mysql)";

const LANES = ["Clash Lane", "Jungle", "Mid Lane", "Farm Lane", "Roamer"];
const id = number => `h${String(number).padStart(2, "0")}`;
const five = start => Array.from({ length: 5 }, (_, index) => id(start + index));
const today = new Date().toISOString().slice(0, 10);
const series = (playedOn, winner) => ({
  event: `Cup ${playedOn} ${winner}`,
  stage: "Final",
  teamA: "Alpha",
  teamB: "Beta",
  bestOf: 1,
  playedOn,
  patch: "",
  sourceUrl: "https://example.test/vod",
  note: "",
  games: [
    {
      blueTeam: "Alpha",
      redTeam: "Beta",
      winner,
      durationSeconds: 900,
      bans: { blue: [], red: [] },
      picks: { blue: five(1), red: five(11) },
      pickLanes: { blue: LANES, red: LANES }
    }
  ]
});

describe("the public tier list API", { skip }, () => {
  const tierOf = (lane, heroId) =>
    lane.tiers.find(tier => tier.heroes.some(hero => hero.heroId === heroId));

  test("the editors' ratings and nothing else, the same tier everywhere, a change shown at once", async () => {
    const admin = await app.signIn("Ranker", { admin: true });
    const visitor = app.browser();
    // h01 (blue, Clash Lane) wins 7 of 10 tournament games, h11 (red, Clash Lane) 3 of 10: it changes nothing
    for (let index = 0; index < 10; index += 1) {
      const saved = await admin.browser.post(
        "/api/admin/tournaments",
        series(addDays(today, -1 - index), index < 7 ? "Alpha" : "Beta")
      );
      assert.equal(saved.status, 200, saved.text);
    }
    const rate = tiers =>
      admin.browser.put("/api/official-tiers/Clash%20Lane", {
        tiers,
        expectedVersion: null
      });
    const rated = await rate([
      { label: "A", heroes: ["h06"] },
      { label: "D", heroes: ["h01"] }
    ]);
    assert.equal(rated.status, 200, rated.text);
    assert.equal(rated.body.computed, undefined, "the tournaments no longer rank anybody");

    const answer = await visitor.get("/api/tier-list");
    assert.equal(answer.status, 200, "no account is needed");
    assert.deepEqual(Object.keys(answer.body).sort(), ["lanes", "season", "updatedAt"]);
    assert.equal(answer.body.updatedAt, today);
    assert.equal(answer.body.lanes.length, 5);
    const clash = answer.body.lanes.find(lane => lane.lane === "Clash Lane");
    assert.equal(clash.slug, "clash");
    assert.equal(tierOf(clash, "h01").label, "D", "won 7 of 10, but the editors said D");
    assert.equal(tierOf(clash, "h06").label, "A");
    assert.equal(tierOf(clash, "h11"), undefined, "played, not rated: not ranked yet");
    assert.deepEqual(clash.unranked, ["h11", "h16", "h21", "h26"]);

    // the hero page says the same
    const h01 = (await visitor.get("/api/heroes/h01")).body;
    assert.deepEqual(
      [h01.ratings, h01.ratingSources],
      [{ "Clash Lane": "D" }, { "Clash Lane": "editors" }]
    );

    // the editors' page has nothing of the tournaments either
    const opened = (await admin.browser.get("/api/official-tiers")).body;
    assert.equal(opened.lanes.find(lane => lane.lane === "Clash Lane").computed, undefined);

    // a new rating shows at once, a new tournament series changes nothing
    const moved = await admin.browser.put("/api/official-tiers/Clash%20Lane", {
      tiers: [{ label: "SS", heroes: ["h01"] }],
      expectedVersion: rated.body.version
    });
    assert.equal(moved.status, 200, moved.text);
    const more = await admin.browser.post("/api/admin/tournaments", series(today, "Beta"));
    assert.equal(more.status, 200, more.text);
    const later = (await visitor.get("/api/tier-list")).body.lanes.find(
      lane => lane.lane === "Clash Lane"
    );
    assert.equal(tierOf(later, "h01").label, "SS");
    assert.equal(tierOf(later, "h06"), undefined, "taken out of the list by the editors");
  });
});
