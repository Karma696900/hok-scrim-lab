// Every public page is aimed at what players type: "hok tier list", "hok items", "hok training"...
// Its title names HOK and Honor of Kings, sections of a page have their own title, a hero page
// says what it holds, and the sitemap lists every page that can be found.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { SITE_NAME, matchRoute, routeTexts } from "../../../shared/routes.js";
import { TITLE_ROOM, fitTitle } from "../../../shared/page-title.js";
import { tierListTitleKey, tierListWhen } from "../../../shared/tier-list-title.js";
import { tr as translate } from "../server-i18n.js";
import { DESCRIPTION_ROOM } from "./page-description.js";
import { heroTitleKey } from "../../../shared/hero-title.js";

const SEARCHED = [
  "/",
  "/heroes",
  "/tier-list",
  "/tier-list/jungle",
  "/tier-lists",
  "/scrims",
  "/training",
  "/training/reflex",
  "/training/scenarios",
  "/teams",
  "/find",
  "/build-lab",
  "/items",
  "/arcana",
  "/spells",
  "/popular",
  "/popular/heroes",
  "/simulation",
  "/developers"
];

describe("the titles of the public pages", () => {
  test("each names HOK and Honor of Kings, and has a description", () => {
    for (const address of SEARCHED) {
      const { title, description } = routeTexts(matchRoute(address));
      assert.match(title.replace("{site}", SITE_NAME), /\bHOK\b/, `${address}: ${title}`);
      assert.match(title, /Honor of Kings/, `${address}: ${title}`);
      assert.ok(description.length > 60, `${address}: a real description`);
    }
  });

  test("each title and each description fits what a search result shows", () => {
    for (const address of SEARCHED) {
      const { title, description } = routeTexts(matchRoute(address));
      const shown = fitTitle(title.replace("{site}", SITE_NAME));
      assert.ok(shown.length <= TITLE_ROOM, `${address}: ${shown.length} characters, ${shown}`);
      assert.ok(
        description.length <= DESCRIPTION_ROOM,
        `${address}: ${description.length} characters`
      );
    }
  });

  test("the tier list names the season, and each lane has a title that fits", () => {
    const today = new Date("2026-12-14T00:00:00Z");
    const titleOf = lane =>
      translate("en", tierListTitleKey(lane), {
        lane,
        when: tierListWhen({ lane, season: "Season 16", language: "en", today }),
        site: SITE_NAME
      });
    assert.equal(
      fitTitle(titleOf(null)),
      "HOK Tier List Season 16 (December 2026) — Honor of Kings"
    );
    assert.equal(
      fitTitle(titleOf("Clash Lane")),
      "HOK Clash Lane Tier List Season 16 — Honor of Kings"
    );
    assert.equal(
      tierListWhen({ lane: "Jungle", season: "", language: "en", today }),
      "December 2026"
    );
  });

  test("a section of a page has its own title", () => {
    const titleOf = address => routeTexts(matchRoute(address)).title;
    assert.notEqual(titleOf("/popular/heroes"), titleOf("/popular"));
    assert.notEqual(titleOf("/training/reflex"), titleOf("/training"));
    assert.notEqual(titleOf("/training/scenarios"), titleOf("/training"));
    assert.equal(titleOf("/training/notebook"), titleOf("/training"), "the notebook is private");
  });

  test("a hero title only promises what the page holds", () => {
    assert.match(heroTitleKey({ build: true, games: true }), /build, skills and counters/);
    assert.match(heroTitleKey({ build: true, games: false }), /build and skills/);
    assert.doesNotMatch(heroTitleKey({ build: false, games: true }), /build/);
    assert.doesNotMatch(heroTitleKey({ build: false, games: false }), /build|counters/);
    for (const build of [true, false]) {
      for (const games of [true, false]) {
        assert.match(heroTitleKey({ build, games }), /HOK Honor of Kings/);
      }
    }
  });
});
