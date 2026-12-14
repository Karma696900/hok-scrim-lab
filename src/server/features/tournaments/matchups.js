// The counters of one hero (/heroes/arli/counters): the heroes that beat it, the ones it beats and its best partners,
// read from every tournament game that was entered. Pure: a list of games in, three lists out.
import { confidenceOf } from "./popular-shared.js";

/**
 * `minPicks`: a hero picked less than this has no counters page (an empty page says nothing to anybody).
 * `minGames`: two heroes met less than this say nothing about each other. `limit`: the heroes of one list.
 */
export const MATCHUPS = { minPicks: 20, minGames: 5, minListed: 3, limit: 10 };

const bump = (records, id, won) => {
  const record = records.get(id) ?? { games: 0, wins: 0 };
  record.games += 1;
  record.wins += won ? 1 : 0;
  records.set(id, record);
};

/**
 * The heroes met at least `minGames` times over which the asked hero won ("wins") or lost ("losses") more than half of
 * the games, the most reliable rate first (the lower end of the Wilson interval, see confidenceOf).
 */
const ranked = (records, score) => {
  const count = record => (score === "wins" ? record.wins : record.games - record.wins);
  return [...records]
    .filter(([, record]) => record.games >= MATCHUPS.minGames && count(record) * 2 > record.games)
    .sort(
      ([idA, a], [idB, b]) =>
        confidenceOf(count(b), b.games) - confidenceOf(count(a), a.games) ||
        b.games - a.games ||
        idA.localeCompare(idB)
    )
    .slice(0, MATCHUPS.limit)
    .map(([heroId, { games, wins }]) => ({ heroId, games, wins }));
};

/**
 * What the games say about `heroId`: `counters` (the heroes that beat it), `beats` (the ones it beats), `partners`
 * (the ones it wins with); every `wins` is the wins of the asked hero. `enough`: there is enough to make a page of it.
 */
export function heroMatchups(games, heroId) {
  const allies = new Map();
  const enemies = new Map();
  let picks = 0;
  let wins = 0;
  let first = null;
  let last = null;
  for (const game of games) {
    // one side, or both in an Ultimate Battle where both teams took the hero
    for (const mine of ["blue", "red"].filter(team => game.picks[team].includes(heroId))) {
      const won = (mine === "blue" ? game.blueTeam : game.redTeam) === game.winner;
      picks += 1;
      wins += won ? 1 : 0;
      first = !first || game.playedOn < first ? game.playedOn : first;
      last = !last || game.playedOn > last ? game.playedOn : last;
      for (const id of game.picks[mine].filter(id => id !== heroId)) {
        bump(allies, id, won);
      }
      for (const id of game.picks[mine === "blue" ? "red" : "blue"].filter(id => id !== heroId)) {
        bump(enemies, id, won);
      }
    }
  }
  const counters = ranked(enemies, "losses");
  const beats = ranked(enemies, "wins");
  return {
    heroId,
    games: picks,
    wins,
    first,
    last,
    minGames: MATCHUPS.minGames,
    counters,
    beats,
    partners: ranked(allies, "wins"),
    enough:
      picks >= MATCHUPS.minPicks &&
      counters.length >= MATCHUPS.minListed &&
      beats.length >= MATCHUPS.minListed
  };
}

/** The heroes of `heroes` that have a counters page, the answer kept with the other aggregations of the games. */
export function heroesWithCounters(store, heroes) {
  return store.rememberCompetitive("heroes-with-counters", async () => {
    const games = await store.competitiveGames(null);
    return heroes.filter(hero => heroMatchups(games, hero.id).enough).map(hero => hero.id);
  });
}
