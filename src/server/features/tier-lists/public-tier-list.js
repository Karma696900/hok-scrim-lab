// The public tier list of each lane: the editors' ratings (/ratings) as they placed them, their tier and their order
// within a tier (owner, 2026-12-15: tournament games no longer rank anybody). A hero of the lane that is not placed is
// "not ranked yet".
import { TIERS } from "../../../shared/tier-names.js";

const LANES = ["Clash Lane", "Jungle", "Mid Lane", "Farm Lane", "Roamer"];

export const LANE_SLUGS = Object.freeze({
  "Clash Lane": "clash",
  Jungle: "jungle",
  "Mid Lane": "mid",
  "Farm Lane": "farm",
  Roamer: "roam"
});

/** The editors' list of a lane, from a Map or a plain object of official documents: [{ label, heroes }]. */
const editorsList = (official, lane) =>
  (official instanceof Map ? official.get(lane) : official?.[lane])?.tiers ?? [];

function laneTierList(lane, { official, heroes }) {
  const names = new Map(heroes.map(hero => [hero.id, hero.name ?? hero.id]));
  const nameOf = id => String(names.get(id) ?? id);
  const placed = new Set();
  const tiers = TIERS.map(label => ({ label, heroes: [] }));
  for (const tier of editorsList(official, lane)) {
    const target = tiers.find(item => item.label === tier.label);
    for (const heroId of target ? (tier.heroes ?? []) : []) {
      if (!placed.has(heroId)) {
        placed.add(heroId);
        target.heroes.push({ heroId, source: "editors" });
      }
    }
  }
  const unranked = heroes
    .filter(hero => (hero.lanes ?? []).includes(lane) && !placed.has(hero.id))
    .map(hero => hero.id)
    .sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
  return { lane, slug: LANE_SLUGS[lane], tiers, unranked };
}

/**
 * The public tier list of the five lanes. official: the editors' documents by lane (Map or object);
 * heroes: [{ id, name, lanes }]; updatedAt: the day of the last change of the editors.
 */
export function publicTierList({ official = {}, heroes = [], updatedAt = null }) {
  return {
    lanes: LANES.map(lane => laneTierList(lane, { official, heroes })),
    updatedAt
  };
}
