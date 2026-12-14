// Who uses each piece of the catalogue: the heroes whose recommended builds hold the item, the arcana or the spell.
// Pure: the store gives it the builds the editors wrote.
import { SLOTS, shapeBuild } from "../../../shared/build-model.js";

/** The ids of a build by section: { items: [12], arcana: [3], spells: [5] }. */
function piecesOf(raw) {
  const build = shapeBuild(raw);
  return {
    items: Object.keys(SLOTS).flatMap(group => build[group]),
    arcana: Object.values(build.arcana).flatMap(entries => entries.map(entry => entry.id)),
    spells: build.spells
  };
}

/** { items: { 12: ["h01", "h07"] }, arcana: {…}, spells: {…} }: each hero once, however many of its builds hold it. */
export function pieceUses(builds) {
  const uses = { items: {}, arcana: {}, spells: {} };
  for (const { heroId, build } of builds) {
    for (const [section, ids] of Object.entries(piecesOf(build))) {
      for (const id of ids) {
        const heroes = (uses[section][id] ??= []);
        if (!heroes.includes(heroId)) {
          heroes.push(heroId);
        }
      }
    }
  }
  return uses;
}
