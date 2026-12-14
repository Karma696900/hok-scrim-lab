// What the server says about the pages that answer a question (shared/routes-table-guides.js) before any script runs:
// the counters of a hero, the patch notes of a season. A hero played too little, or a season without any change, is a
// real 404: a page that has nothing to say would only weigh on the others.
import { heroIdOf, heroPath } from "../../../shared/hero-slug.js";
import { SITE_NAME } from "../../../shared/routes.js";
import { heroMatchups, heroesWithCounters } from "../../features/tournaments/matchups.js";
import { patchNotes, patchSeasons } from "../../features/heroes/patch-notes.js";
import { formatList } from "../../../shared/i18n.js";
import { tr } from "../server-i18n.js";
import { wholeSentences } from "./page-description.js";
import { message } from "../../../shared/routes-shared.js";

/** The heroes a description names in each of its lists. */
const NAMED = 3;
const todayText = () => new Date().toISOString().slice(0, 10);

/** Title and description of /heroes/<name>/counters; null when the hero is unknown or was played too little. */
export async function describeCounters(ctx, matched, language) {
  const segment = matched.section.split("/")[1];
  const heroes = await ctx.store.readHeroes();
  const id = heroIdOf(heroes, segment);
  const hero = heroes.find(item => item.id === id && item.availableGlobal !== false);
  if (!hero) {
    return null;
  }
  const own = heroPath(heroes, hero.id);
  if (own !== `/heroes/${segment}`) {
    return { status: 301, redirect: `${own}/counters` };
  }
  const found = heroMatchups(await ctx.store.competitiveGames(null), hero.id);
  if (!found.enough) {
    return null;
  }
  const names = new Map(heroes.map(item => [item.id, item.name]));
  const best = list =>
    formatList(
      language,
      list.slice(0, NAMED).map(entry => names.get(entry.heroId) ?? entry.heroId)
    );
  return {
    status: 200,
    ...matched.route,
    banner: await ctx.bannerSrcset(hero.id, language),
    image: hero.image,
    title: tr(language, "{name} counters — HOK Honor of Kings matchups | {site}", {
      name: hero.name,
      site: SITE_NAME
    }),
    description: wholeSentences([
      tr(language, "Who counters {name} in Honor of Kings: {counters}.", {
        name: hero.name,
        counters: best(found.counters)
      }),
      tr(language, "{name} is strong against {beats}.", {
        name: hero.name,
        beats: best(found.beats)
      }),
      tr(language, "From {count} tournament games.", { count: found.games })
    ])
  };
}

/** What /patch-notes says while the site has no balance change to show. */
const EMPTY_HUB = {
  index: true,
  title: message("HOK patch notes — Honor of Kings buffs and nerfs | {site}"),
  description: message(
    "The balance changes of every Honor of Kings Global season, hero by hero: buffs, nerfs and reworks with the numbers before and after."
  )
};

/** Title and description of /patch-notes and /patch-notes/s15; null when the season has no change. */
export async function describePatchNotes(ctx, matched, language, localized) {
  const asked = matched.section ? Number(matched.section.slice(2)) : null;
  const notes = patchNotes(await ctx.store.heroAdjustments("en"), {
    season: asked,
    today: todayText()
  });
  if (!notes) {
    // the hub stays open on a site that has no Camp sheet yet
    return asked === null ? { status: 200, ...localized(language, EMPTY_HUB) } : null;
  }
  const season = tr(language, "Season {number}", { number: notes.season });
  return {
    status: 200,
    ...matched.route,
    // the latest season lives at /patch-notes: its own address opens the same page and points there
    own: notes.season === notes.seasons[0] ? "/patch-notes" : undefined,
    title: tr(language, "HOK patch notes {season} — Honor of Kings changes | {site}", {
      season,
      site: SITE_NAME
    }),
    description: tr(
      language,
      "Honor of Kings {season} patch notes: {count, plural, one {# hero change} other {# hero changes}}, buffs and nerfs with the numbers before and after. Last one: {date}.",
      {
        season,
        count: notes.days.reduce((total, { heroes }) => total + heroes.length, 0),
        date: new Intl.DateTimeFormat(language, { dateStyle: "long", timeZone: "UTC" }).format(
          new Date(`${notes.days[0].day}T00:00:00Z`)
        )
      }
    )
  };
}

/** The addresses of these pages, for the sitemap: the latest season once, at /patch-notes. */
export async function guideUrls(store, roster) {
  const heroes = roster.filter(hero => hero.availableGlobal !== false);
  const [counters, sheets] = await Promise.all([
    heroesWithCounters(store, heroes).catch(() => []),
    store.heroAdjustments?.("en").catch(() => ({})) ?? {}
  ]);
  return [
    ...counters.map(id => `${heroPath(roster, id)}/counters`),
    "/patch-notes",
    ...patchSeasons(sheets, todayText())
      .slice(1)
      .map(number => `/patch-notes/s${number}`)
  ];
}
