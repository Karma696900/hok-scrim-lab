// hero routes, heroes roster: registerHeroesRosterRoutes.
import { computeHeroScrimStats } from "../series/scrim-stats.js";
import { badRequest, describeError, notFound } from "../../platform/errors.js";
import { presentHero } from "./hero-domain.js";
import { requireAdmin, wrap } from "../../platform/http/async.js";
import { heroIdOf } from "../../../shared/hero-slug.js";
import { publicFor, revalidate } from "../../platform/http/cache-control.js";
import { heroMatchups, heroesWithCounters } from "../tournaments/matchups.js";
import { patchNotes } from "./patch-notes.js";

export function registerHeroesRosterRoutes(ctx) {
  registerGuideRoutes(ctx);

  // "Your scrims": computed from the viewer's own recorded games only, percentages withheld below
  // minGames.
  ctx.router.get(
    "/heroes/:id/scrims",
    wrap(async request => {
      const heroes = await ctx.store.readHeroes();
      const id = heroIdOf(heroes, request.params.id); // its number, or the name of its address
      const hero = heroes.find(item => item.id === id);
      if (!hero) {
        throw notFound("Hero not found.");
      }
      return computeHeroScrimStats(
        await ctx.store.listOwnScrims(request.user?.id ?? null),
        hero.id,
        {
          minGames: ctx.minGames(request)
        }
      );
    })
  );

  // Admin only: launches Chromium. Single flight + cooldown live in the roster sync service.
  ctx.router.post(
    "/roster/sync",
    ctx.limiters.rosterSync,
    wrap(async (request, response) => {
      requireAdmin(request);
      try {
        const result = await ctx.rosterSync.run({ manual: true });
        return {
          ...result,
          heroes: (await ctx.store.readHeroes()).map(presentHero),
          usingCache: false
        };
      } catch (error) {
        const { status, body } = describeError(error, request.language);
        // Cooldown and other typed errors keep their status; a failed sync reports the retained
        // cache.
        response.status(status === 500 ? 503 : status).json({
          ...body,
          ...(status === 500
            ? { error: "Roster sync failed; the last valid roster is still in use." }
            : {}),
          heroes: (await ctx.store.readHeroes()).map(presentHero),
          usingCache: true
        });
      }
    })
  );
}

/** The counters of a hero and the patch notes: public, the same answer for everybody in one language. */
function registerGuideRoutes(ctx) {
  ctx.router.get(
    "/heroes/:id/matchups",
    wrap(async (request, response) => {
      const heroes = await ctx.store.readHeroes();
      const id = heroIdOf(heroes, request.params.id);
      const hero = heroes.find(item => item.id === id);
      if (!hero) {
        throw notFound("Hero not found.");
      }
      const [games, pages, stored] = await Promise.all([
        ctx.store.competitiveGames(null),
        heroesWithCounters(ctx.store, heroes),
        ctx.store.getHeroDetails(hero.id, "en")
      ]);
      publicFor(response);
      return {
        ...heroMatchups(games, hero.id),
        cover: stored?.details?.art?.cover ?? null,
        pages // the heroes that have a page of counters: the ones a link can open
      };
    })
  );

  ctx.router.get(
    "/patch-notes",
    wrap(async (request, response) => {
      const asked = request.query.season;
      if (asked !== undefined && !/^\d{1,3}$/.test(String(asked))) {
        throw badRequest("The season must be a number.", "invalid_query");
      }
      const notes = patchNotes(await ctx.store.heroAdjustments(request.language ?? "en"), {
        season: asked === undefined ? null : Number(asked),
        today: new Date().toISOString().slice(0, 10)
      });
      if (!notes) {
        throw notFound("No balance change is known for this season.");
      }
      revalidate(response); // it varies with the language, so only the browser keeps it, and asks again
      return notes;
    })
  );
}

/** What this file does on the page: bindTo registers them on the view, so that the other files call them as view.name(...). */
export const onView = { registerHeroesRosterRoutes };
