// The public tier list as the site shows it: the editors' ratings (/ratings) and the roster, read from the database. The
// same answer feeds the /tier-list page, the hero page and the API, so a hero has one tier everywhere, and a saved
// rating shows at once (nothing is kept between two calls: two small reads).
import { publicTierList } from "./public-tier-list.js";

const dayOf = time => new Date(time).toISOString().slice(0, 10);

/** The tier list of today: { lanes, updatedAt (the day of the last saved rating), season }. */
export async function currentTierList(store) {
  const [official, heroes, season] = await Promise.all([
    store.listOfficialTierLists(),
    store.readHeroes(),
    store.currentSeason?.() ?? null
  ]);
  const updatedAt =
    [...official.values()]
      .map(list => list.updatedAt && dayOf(list.updatedAt))
      .filter(Boolean)
      .sort()
      .at(-1) ?? null;
  return {
    // the season of the game (15), named by the title and the heading of the page; null when unknown
    season: season ?? null,
    ...publicTierList({ official, heroes, updatedAt })
  };
}

/** Where a hero stands in the lanes it plays: { ratings: { lane: "A" }, sources: { lane: "editors" } }. */
export function heroTiers(list, heroId, lanesOfHero) {
  const ratings = {};
  const sources = {};
  for (const lane of list.lanes) {
    if (!lanesOfHero.includes(lane.lane)) {
      continue;
    }
    for (const tier of lane.tiers) {
      const hero = tier.heroes.find(item => item.heroId === heroId);
      if (hero) {
        ratings[lane.lane] = tier.label;
        sources[lane.lane] = hero.source;
      }
    }
  }
  return { ratings, sources };
}
