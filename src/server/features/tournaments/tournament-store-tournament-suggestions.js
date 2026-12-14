// tournament store, tournament suggestions: tournamentSuggestions, competitiveGames, competitiveSummary, rememberCompetitive, heroChangeDays, currentSeason.
import { day, presentGame } from "./tournament-store-parse.js";
import { latestSeason } from "../tier-lists/season.js";

/** Event names and team names already used (to complete the fields). */
export async function tournamentSuggestions(ctx) {
  const [events] = await ctx.pool.query(
    "SELECT event, MAX(played_on) AS last FROM competitive_series GROUP BY event ORDER BY last DESC LIMIT 50"
  );
  const [teams] = await ctx.pool.query(
    "SELECT name, MAX(played_on) AS last FROM (SELECT team_a AS name, played_on FROM competitive_series UNION ALL SELECT team_b, played_on FROM competitive_series) t GROUP BY name ORDER BY last DESC LIMIT 100"
  );
  return { events: events.map(row => row.event), teams: teams.map(row => row.name) };
}

/**
 * Every game played on or after `since` (YYYY-MM-DD, or null for all), with its date. Cached
 * for 30 s, dropped on any write. The visitor picks the date: the games are loaded from the first
 * day of its month and cut at the date itself, so that a loop over the calendar cannot fill the
 * memory with copies of the table (and cost a query each): there is one entry per month.
 */
export async function competitiveGames(ctx, since = null) {
  const month = since ? `${since.slice(0, 7)}-01` : null;
  const games = await ctx.cache.remember(`games|${month ?? "all"}`, async () => {
    const [rows] = await ctx.pool.query(
      `SELECT g.*, s.played_on, s.rule AS series_rule, s.pick_order_known FROM competitive_games g JOIN competitive_series s ON s.id = g.series_id ${month ? "WHERE s.played_on >= ?" : ""}`,
      month ? [month] : []
    );
    return rows.map(row => {
      const game = presentGame(row);
      return {
        ...game,
        playedOn: day(row.played_on),
        // the Ultimate Battle is played with the classic rules, whatever the series was
        rule: game.ultimateBattle ? "classic" : row.series_rule,
        pickOrderKnown: Boolean(row.pick_order_known)
      };
    });
  });
  return since ? games.filter(game => game.playedOn >= since) : games;
}

export function competitiveSummary(ctx) {
  return ctx.cache.remember("summary", async () => {
    const [[row]] = await ctx.pool.query(
      "SELECT COUNT(DISTINCT s.id) AS series, COUNT(g.id) AS games, MIN(s.played_on) AS first, MAX(s.played_on) AS last FROM competitive_series s LEFT JOIN competitive_games g ON g.series_id = s.id"
    );
    const [kinds] = await ctx.pool.query(
      "SELECT verification, COUNT(*) AS n FROM competitive_series GROUP BY verification"
    );
    return {
      series: Number(row.series),
      games: Number(row.games),
      first: row.first ? day(row.first) : null,
      last: row.last ? day(row.last) : null,
      verifications: Object.fromEntries(kinds.map(kind => [kind.verification, Number(kind.n)]))
    };
  });
}

/**
 * Something computed from the tournament games (an aggregation), kept for 30 s like the games
 * themselves and dropped by any write. The key must name everything the result depends on.
 */
export function rememberCompetitive(ctx, key, compute) {
  return ctx.cache.remember(`memo|${key}`, compute);
}

/**
 * The days of the balance changes of each hero, from its Camp sheet (`adjustments`): { heroId: [YYYY-MM-DD...] }.
 * Kept 30 s like the games.
 */
export function heroChangeDays(ctx) {
  return ctx.cache.remember("hero-change-days", async () => {
    const [rows] = await ctx.pool.query(
      "SELECT hero_id, JSON_EXTRACT(data_json, '$.adjustments[*].publishedAt') AS days FROM hero_details"
    );
    const out = {};
    for (const row of rows) {
      const days = typeof row.days === "string" ? JSON.parse(row.days) : row.days;
      out[row.hero_id] = Array.isArray(days) ? days.map(day => String(day).slice(0, 10)) : [];
    }
    return out;
  });
}

/**
 * The balance changes of every hero, from its Camp sheet: { heroId: adjustments }. In the language asked for when Camp's
 * copy has been fetched for the hero, else in English. Kept 30 s like the games.
 */
export function heroAdjustments(ctx, lang = "en") {
  return ctx.cache.remember(`hero-adjustments|${lang}`, async () => {
    const out = {};
    const collect = rows => {
      for (const row of rows) {
        const list = typeof row.changes === "string" ? JSON.parse(row.changes) : row.changes;
        if (Array.isArray(list) && (list.length || !out[row.hero_id])) {
          out[row.hero_id] = list;
        }
      }
    };
    collect(
      (
        await ctx.pool.query(
          "SELECT hero_id, JSON_EXTRACT(data_json, '$.adjustments') AS changes FROM hero_details"
        )
      )[0]
    );
    if (lang !== "en") {
      collect(
        (
          await ctx.pool.execute(
            "SELECT hero_id, JSON_EXTRACT(data_json, '$.adjustments') AS changes FROM hero_details_i18n WHERE lang = ?",
            [lang]
          )
        )[0]
      );
    }
    return out;
  });
}

/**
 * The season of the game today (15 for "S15"), from the seasons the Camp sheets give their balance changes; null when
 * none is known. Kept 30 s like the games.
 */
export function currentSeason(ctx, today = new Date().toISOString().slice(0, 10)) {
  return ctx.cache.remember("current-season", async () => {
    const [rows] = await ctx.pool.query(
      "SELECT JSON_EXTRACT(data_json, '$.adjustments[*].seasonName') AS names, JSON_EXTRACT(data_json, '$.adjustments[*].publishedAt') AS days FROM hero_details"
    );
    const read = value => (typeof value === "string" ? JSON.parse(value) : value) ?? [];
    const changes = rows.flatMap(row => {
      const days = read(row.days);
      return read(row.names).map((seasonName, index) => ({ seasonName, publishedAt: days[index] }));
    });
    return latestSeason(changes, today);
  });
}

/** What this file does on the page: bindTo registers them on the view, so that the other files call them as view.name(...). */
export const onView = {
  tournamentSuggestions,
  competitiveGames,
  competitiveSummary,
  rememberCompetitive,
  heroChangeDays,
  heroAdjustments,
  currentSeason
};
