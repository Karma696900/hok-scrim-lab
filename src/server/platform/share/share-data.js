// What the share picture of a page says (share-card.js draws it): the hero, the lane of the tier list, the piece of the
// catalogue, the team or the series the address names, read from the same data as the page; any other page gets the
// short form of its own title and description over the art of the hero of the day. Only what a visitor may see: a
// series is read as a visitor reads it, and nothing of a signed-in page is used but its public title.
import { SITE_NAME, matchRoute, routeTexts } from "../../../shared/routes.js";
import { directionOf } from "../../../shared/i18n.js";
import { heroIdOf } from "../../../shared/hero-slug.js";
import { getSeriesScore } from "../../../shared/draft-model.js";
import { tr } from "../server-i18n.js";
import { currentTierList, heroTiers } from "../../features/tier-lists/public-tier-list-service.js";
import { tournamentRecord } from "../http/page-handler-hero.js";
import { PIECE_VIEWS, statsLine } from "../http/page-handler-pieces.js";
import { LANE_NAMES } from "../http/page-handler-tier-list.js";

/** The heads a lane's card shows: as many as its width holds. */
const LANE_HEADS = 7;
const LINES = 4;
const SUB_ROOM = 140;

const say = (language, key, params) => tr(language, key, { site: SITE_NAME, ...params });
const onRoster = hero => hero.availableGlobal !== false;
/** "Flowborn (Marksman)" is "Flowborn" where room is short. */
const shortName = name => name.replace(/\s*\(.*\)$/, "");
const dataUri = file => `data:${file.mime};base64,${Buffer.from(file.data).toString("base64")}`;
const cut = text => {
  const plain = String(text ?? "")
    .replace(/\s+/g, " ")
    .trim();
  return plain.length > SUB_ROOM ? `${plain.slice(0, SUB_ROOM).replace(/\s+\S*$/, "")}…` : plain;
};

/** The cover art of a hero (an https picture of Camp), in the language of the page when Camp has one. */
async function coverOf(store, heroId, language) {
  try {
    const stored =
      (language !== "en" && (await store.getHeroDetails(heroId, language))) ||
      (await store.getHeroDetails(heroId, "en"));
    const cover = stored?.details?.art?.cover;
    return typeof cover === "string" && cover.startsWith("https://") ? cover : null;
  } catch {
    return null;
  }
}

async function heroCard(store, matched, language, deps) {
  const heroes = await store.readHeroes();
  const id = heroIdOf(heroes, matched.heroId);
  const hero = heroes.find(item => item.id === id && onRoster(item));
  if (!hero) {
    return null;
  }
  const [games, list, art] = await Promise.all([
    store.competitiveGames(null).catch(() => []),
    deps.tierList(store).catch(() => null),
    coverOf(store, hero.id, language)
  ]);
  const record = tournamentRecord(games, hero.id);
  const [lane, tier] =
    Object.entries(list ? heroTiers(list, hero.id, hero.lanes).ratings : {})[0] ?? [];
  const rate = record.picks
    ? tr(language, "Tournament win rate: {rate} % over {count} games.", {
        rate: Math.round((record.wins / record.picks) * 100),
        count: record.picks
      }).replace(/\.$/, "")
    : null;
  return {
    kicker: hero.roles.map(role => say(language, role)).join(" · "),
    title: /^Flowborn/i.test(hero.name) ? "Flowborn" : hero.name,
    sub: hero.lanes.map(name => say(language, name)).join(" · "),
    art,
    chip: tier
      ? {
          label: tier,
          text: tr(language, "{lane} tier list", { lane: say(language, lane) }),
          note: rate
        }
      : null,
    lines: !tier && rate ? [rate] : []
  };
}

async function tierCard(store, matched, language, deps) {
  const lane = LANE_NAMES[(matched.section ?? "").slice(1)] ?? null;
  const [list, heroes] = await Promise.all([deps.tierList(store), store.readHeroes()]);
  const known = new Map(heroes.filter(onRoster).map(hero => [hero.id, hero]));
  const ranked = item =>
    item.tiers.flatMap(tier =>
      tier.heroes
        .filter(entry => known.has(entry.heroId))
        .map(entry => ({ ...entry, label: tier.label }))
    );
  const picked = lane
    ? ranked(list.lanes.find(item => item.lane === lane) ?? { tiers: [] }).slice(0, LANE_HEADS)
    : list.lanes
        .map(item => ranked(item)[0] && { ...ranked(item)[0], lane: item.lane })
        .filter(Boolean);
  return {
    kicker: list.season ? tr(language, "Season {number}", { number: list.season }) : "",
    title: lane
      ? tr(language, "{lane} tier list", { lane: say(language, lane) })
      : tr(language, "Tier list"),
    heads: picked.map(entry => {
      const hero = known.get(entry.heroId);
      return {
        src: hero.image,
        name: shortName(hero.name),
        label: entry.label,
        ...(entry.lane ? { note: say(language, entry.lane) } : {})
      };
    })
  };
}

async function pieceCard(store, matched, language) {
  const id = Number((matched.section ?? "").slice(1));
  const catalog = await store.readCatalog();
  const piece = catalog[matched.view]?.find(entry => entry.id === id);
  if (!piece) {
    return null;
  }
  const image = piece.imageId ? await store.getImage(piece.imageId).catch(() => null) : null;
  // tr with a literal key each time (the key tool reads them)
  const kicker =
    matched.view === "items"
      ? tr(language, "Item")
      : matched.view === "arcana"
        ? tr(language, "Arcana")
        : tr(language, "Spell");
  const stats = statsLine(piece, catalog);
  return {
    kicker,
    title: piece.name,
    sub:
      matched.view === "items" && Number.isFinite(piece.price)
        ? tr(language, "{price} gold", { price: piece.price })
        : cut(piece.description),
    lines: stats ? stats.split(", ").slice(0, LINES) : [],
    piece: image ? dataUri(image) : null
  };
}

async function teamCard(store, matched, language) {
  const team = await store.getTeam(matched.teamId);
  if (!team) {
    return null;
  }
  const logo = await store.getTeamLogo(team.id).catch(() => null);
  return {
    kicker: [tr(language, "Team"), team.region].filter(Boolean).join(" · "),
    title: team.name,
    sub: cut(team.description),
    lines: [
      tr(language, "{count} of {max} members", {
        count: team.members?.length ?? 0,
        max: team.maxMembers
      })
    ],
    emblem: logo ? { src: dataUri(logo) } : { initials: team.tag || team.name.slice(0, 2) }
  };
}

/** The cover art of the hero of the day (the same all day, as on the overview). */
async function artOfTheDay(store, language, deps) {
  const heroes = (await store.readHeroes()).filter(hero => onRoster(hero) && !hero.isFlowborn);
  const day = deps.day ?? Math.floor(Date.now() / 86400000);
  return heroes.length ? coverOf(store, heroes[day % heroes.length].id, language) : null;
}

async function seriesCard(store, matched, language, deps) {
  // as a visitor sees it: a series that is not open to everybody gives no card
  const found = await store.getSeries(matched.seriesId, null);
  if (!found) {
    return null;
  }
  const { series } = found;
  const score = getSeriesScore(series);
  return {
    kicker: tr(language, "Best of {count}", { count: series.bestOf }),
    title: `${score.teamA} – ${score.teamB}`,
    sub: `${series.teamA.name} ${tr(language, "vs")} ${series.teamB.name}`,
    art: await artOfTheDay(store, language, deps)
  };
}

/** "HOK Draft Simulator" from "HOK Draft Simulator — free Honor of Kings ban and pick, scrims | HOK Global Scrim Lab". */
function shortTitle(title) {
  const parts = title
    .split(" | ")[0]
    .split(" — ")
    .map(part => part.trim())
    .filter(part => part && part !== SITE_NAME);
  return parts[0] ?? SITE_NAME;
}

async function pageCard(store, matched, language, deps) {
  const texts = routeTexts(matched);
  return {
    title: shortTitle(say(language, texts.title)),
    sub: cut(say(language, texts.description)),
    art: await artOfTheDay(store, language, deps)
  };
}

function cardOf(store, matched, language, deps) {
  if (matched.view === "hero") {
    return heroCard(store, matched, language, deps);
  }
  if (matched.view === "tier-list") {
    return tierCard(store, matched, language, deps);
  }
  if (PIECE_VIEWS.includes(matched.view) && matched.section) {
    return pieceCard(store, matched, language);
  }
  if (matched.view === "team") {
    return teamCard(store, matched, language);
  }
  if (matched.view === "scrims" && matched.seriesId) {
    return seriesCard(store, matched, language, deps);
  }
  return pageCard(store, matched, language, deps);
}

/**
 * The card of the page at `path` (with its language prefix, if any), or null when there is no such page.
 * `deps`: { host (the site's name in the address line), tierList? (the public tier list), day? (for tests) }.
 */
export async function shareCard(store, path, language, deps = {}) {
  const matched = matchRoute(path);
  if (matched.view === "not-found") {
    return null;
  }
  const card = await cardOf(store, matched, language, { tierList: currentTierList, ...deps });
  if (!card) {
    return null;
  }
  return {
    ...card,
    lang: language,
    dir: directionOf(language),
    address: `${deps.host ?? ""}${path === "/" ? "" : path}`
  };
}
