// page handler, small helpers: shell, origin, say, localized, and 4 more.
import { NOT_FOUND, SITE_NAME, matchRoute, routeTexts } from "../../../shared/routes.js";
import { loadFirstPaintCss } from "./page-handler-assets.js";
import path from "node:path";
import { readFile } from "node:fs/promises";
import { tr } from "../server-i18n.js";
import { wide } from "../../../shared/media.js";
import { describeTierList } from "./page-handler-tier-list.js";
import { describeHero } from "./page-handler-hero.js";
import { describeCounters, describePatchNotes } from "./page-handler-guides.js";
import { PIECE_VIEWS, describePiece } from "./page-handler-pieces.js";
import { fitTitle } from "../../../shared/page-title.js";
import { heroIdOf, heroPath } from "../../../shared/hero-slug.js";

export const shell = async ctx =>
  (ctx.template ??= await readFile(path.join(ctx.web.client, "index.html"), "utf8"));

export const origin = (ctx, request) =>
  ctx.config.appOrigin || `${request.protocol}://${request.get("host")}`;

export const say = (language, key, params) => tr(language, key, { site: SITE_NAME, ...params });

export const localized = (language, route) => ({
  ...route,
  title: say(language, route.title),
  description: say(language, route.description)
});

/**
 * The banner of a hero sheet is the largest picture of the page: it starts loading with the HTML
 * instead of after the data.
 */
export async function bannerSrcset(ctx, heroId, language) {
  try {
    const stored =
      (language !== "en" && (await ctx.store.getHeroDetails(heroId, language))) ||
      (await ctx.store.getHeroDetails(heroId, "en"));
    const cover = stored?.details?.art?.cover;
    if (typeof cover !== "string" || !cover.startsWith("https://")) {
      return "";
    }
    return /srcset="([^"]*)"/.exec(wide(cover, [640, 960, 1280]))?.[1] ?? "";
  } catch {
    return "";
  }
}

const missing = language => ({ status: 404, ...localized(language, NOT_FOUND) });

/** What the page is (status, title, description...), its title fitted to what a search result shows. */
export async function describe(ctx, request, language) {
  const info = await describePage(ctx, request, language);
  return info.redirect ? info : { ...info, title: fitTitle(info.title) };
}

async function describePage(ctx, request, language) {
  const matched = matchRoute(request.path);
  if (matched.view === "not-found") {
    return missing(language);
  }
  if (matched.view === "team") {
    // a team that was deleted (or never was) is a real 404 for a search engine, not a page that the browser then calls empty
    return (await ctx.store.getTeam(matched.teamId))
      ? { status: 200, ...localized(language, matched.route) }
      : missing(language);
  }
  if (PIECE_VIEWS.includes(matched.view) && matched.section) {
    return (await describePiece(ctx, matched, language, localized)) ?? missing(language);
  }
  if (matched.view === "tier-list") {
    return describeTierList(ctx, matched, language, say, localized);
  }
  if (matched.view === "patch-notes") {
    return (await describePatchNotes(ctx, matched, language, localized)) ?? missing(language);
  }
  if (matched.view === "counters") {
    return (await describeCounters(ctx, matched, language)) ?? missing(language);
  }
  if (matched.view !== "hero") {
    // a section of a page (/popular/heroes, /training/reflex) has its own title
    return { status: 200, ...localized(language, { ...matched.route, ...routeTexts(matched) }) };
  }
  const heroes = await ctx.store.readHeroes();
  const id = heroIdOf(heroes, matched.heroId);
  const hero = heroes.find(item => item.id === id && item.availableGlobal !== false);
  if (!hero) {
    return missing(language);
  }
  // the old address (/heroes/533), or a name that changed: the page lives at the address of its name, for good
  const own = heroPath(heroes, hero.id);
  if (own !== `/heroes/${matched.heroId}`) {
    return { status: 301, redirect: own };
  }
  return describeHero(ctx, hero, language, say);
}

/**
 * Whether the page the person opens is a series whose game is being drafted (or played): it can show the room
 * before the series arrives. The address of a series, or "Live draft" (the first series in progress of the person).
 */
export async function draftInProgress(ctx, userId, matched) {
  try {
    if (matched.view === "live") {
      const { items } = await ctx.store.listSeries(userId, {
        limit: 1,
        filters: { status: "active" }
      });
      return Boolean(items[0]?.series.currentGame);
    }
    const found = await ctx.store.getSeries(matched.seriesId, userId);
    return found?.series.status === "active" && Boolean(found.series.currentGame);
  } catch {
    return false;
  }
}

export const inlineCss = (ctx, view) => {
  if (!ctx.firstPaint.has(view)) {
    ctx.firstPaint.set(view, loadFirstPaintCss(view, ctx.web));
  }
  return ctx.firstPaint.get(view);
};

/** What this file does on the page: bindTo registers them on the view, so that the other files call them as view.name(...). */
export const onView = { shell, origin, bannerSrcset, describe, draftInProgress, inlineCss };
