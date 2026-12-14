// The counters of a hero (/heroes/arli/counters): who beats it, whom it beats, who it wins with, from every tournament
// game that was entered (server/features/tournaments/matchups.js). Players search "arli counters": the page answers in
// its first sentence, then in lists, then in the questions people type.
import { icon } from "../../../shared/icons.js";
import { wide } from "../../../shared/media.js";
import { SITE_NAME } from "../../../shared/routes.js";
import { fitTitle } from "../../../shared/page-title.js";
import { heroIdOf } from "../../../shared/hero-slug.js";
import { list, number, percentage, t } from "../../app/browser-i18n.js";
import { pageRoot } from "../../app/view-wrapper.js";
import { heroHref } from "../../domain/hero-links.js";
import { laneName } from "../../domain/lanes.js";
import { escapeHtml, slotImage } from "../../lib/dom.js";
import { formatDate } from "../../lib/format.js";
import { foldAttributes, foldButton } from "../../lib/fold.js";

/** The heroes a sentence names, and the lines of a list a phone shows first. */
const NAMED = 3;
const FIRST = 5;

const nameOf = hero => hero?.displayName || hero?.name || "";

/** The address of the counters of a hero that has such a page, else its sheet. */
const linkTo = (view, id) => `${heroHref(id)}${view.data.pages.includes(id) ? "/counters" : ""}`;

/** One hero of a list: its portrait, its name, the rate that the list is about and the games behind it. */
function row(view, entry, rate, label) {
  const hero = view.heroOf(entry.heroId);
  const name = escapeHtml(nameOf(hero));
  return `<li><a class="gp-row" href="${escapeHtml(linkTo(view, entry.heroId))}"><span class="pt s-56">${slotImage(hero)}</span><b class="gp-row__name">${name}</b><span class="gp-row__rate">${percentage(rate, 0)}<small>${label}</small></span><small class="gp-row__games">${t("{count, plural, one {# game} other {# games}}", { count: entry.games })}</small></a></li>`;
}

function section(view, { key, title, text, entries, rateOf, label }) {
  const known = entries.filter(entry => view.heroOf(entry.heroId));
  if (!known.length) {
    return "";
  }
  const fold = foldAttributes(`${view.heroId}-${key}`, FIRST, known.length);
  return `<section class="gp-block gp-block--${key} card"><h2>${title}</h2><p>${text}</p><ol class="gp-list${fold.cls}"${fold.data}>${known.map(entry => row(view, entry, rateOf(entry), label)).join("")}</ol>${foldButton(`${view.heroId}-${key}`, FIRST, known.length)}</section>`;
}

const names = (view, entries) =>
  list(
    entries
      .slice(0, NAMED)
      .map(entry => nameOf(view.heroOf(entry.heroId)))
      .filter(Boolean)
  );

const question = (asked, answer) => `<h3>${escapeHtml(asked)}</h3><p>${escapeHtml(answer)}</p>`;

function questions(view, name) {
  const { counters, beats, partners } = view.data;
  const worst = counters[0];
  return `<section class="gp-faq card"><h2>${t("Questions")}</h2>${question(
    t("Who counters {name} in Honor of Kings?", { name }),
    `${names(view, counters)}. ${t("{enemy} wins {rate} of its tournament games against {name}.", {
      enemy: nameOf(view.heroOf(worst.heroId)),
      rate: percentage((worst.games - worst.wins) / worst.games, 0),
      name
    })}`
  )}${question(t("Who is {name} strong against?", { name }), `${names(view, beats)}.`)}${
    partners.length
      ? question(t("Who plays well with {name}?", { name }), `${names(view, partners)}.`)
      : ""
  }</section>`;
}

/** The other heroes of the same lanes that have their own page: the way from one answer to the next. */
function others(view, hero) {
  const same = view.state.heroes.filter(
    other =>
      other.id !== hero.id &&
      view.data.pages.includes(other.id) &&
      other.lanes?.some(lane => hero.lanes?.includes(lane))
  );
  return same.length
    ? `<section class="gp-others card"><h2>${t("Counters of the other heroes")}</h2><p class="muted">${escapeHtml((hero.lanes ?? []).map(laneName).join(" / "))}</p><ul>${same.map(other => `<li><a href="${escapeHtml(linkTo(view, other.id))}">${escapeHtml(t("{name} counters", { name: nameOf(other) }))}</a></li>`).join("")}</ul></section>`
    : "";
}

function stage(view, hero, name) {
  const { data } = view;
  const cover = data?.cover
    ? `<div class="gp-stage__art is-on"><img ${wide(data.cover, [640, 960, 1280, 1920], "100vw")} alt="" decoding="async" fetchpriority="high"></div>`
    : "";
  const figures = data?.games
    ? `<div class="gp-figures"><div><b>${percentage(data.wins / data.games, 0)}</b><span>${t("Win rate")}</span></div><div><b>${number(data.games)}</b><span>${t("Tournament games")}</span></div></div>`
    : "";
  return `<header class="page-head gp-stage keep-dark">${cover}<div class="gp-stage__text"><h1>${escapeHtml(t("{name} counters", { name }))}</h1><p>${escapeHtml(
    data?.enough
      ? t("{counters} beat {name} most. {name} is strong against {beats}.", {
          name,
          counters: names(view, data.counters),
          beats: names(view, data.beats)
        })
      : t("Who beats {name}, whom it beats and who it wins with, from tournament games.", { name })
  )}</p>${figures}<div class="gp-stage__actions"><a class="btn btn--primary btn--lg" href="${escapeHtml(heroHref(hero.id))}">${icon("swords", "i--sm")}${escapeHtml(t("{name}: skills and builds", { name }))}</a><a class="btn btn--lg" href="/tier-list">${icon("crown", "i--sm")}${t("Tier list")}</a></div></div></header>`;
}

function body(view, name) {
  const { data } = view;
  if (view.problem) {
    return `<p class="form-error" role="alert">${escapeHtml(view.problem)}</p>`;
  }
  if (!data) {
    return `<div class="gp-loading skeleton" aria-busy="true"></div>`;
  }
  if (!data.enough) {
    return `<p class="card muted">${escapeHtml(t("{name} was not played enough in tournaments to say who counters it.", { name }))}</p>`;
  }
  return `<div class="gp-pair">${section(view, {
    key: "counters",
    title: escapeHtml(t("Who beats {name}", { name })),
    text: escapeHtml(t("The heroes to pick against {name}: how often each one won.", { name })),
    entries: data.counters,
    rateOf: entry => (entry.games - entry.wins) / entry.games,
    label: t("of the games won")
  })}${section(view, {
    key: "beats",
    title: escapeHtml(t("Who {name} beats", { name })),
    text: escapeHtml(t("The heroes {name} is picked against: how often {name} won.", { name })),
    entries: data.beats,
    rateOf: entry => entry.wins / entry.games,
    label: t("of the games won")
  })}</div>${section(view, {
    key: "partners",
    title: escapeHtml(t("The best partners of {name}", { name })),
    text: escapeHtml(t("On the same side as {name}: how often they won together.", { name })),
    entries: data.partners,
    rateOf: entry => entry.wins / entry.games,
    label: t("of the games won")
  })}${questions(view, name)}${others(view, view.hero)}<p class="gp-note muted">${t(
    "Every tournament game entered on the site from {from} to {to}. A hero met fewer than {count} times is left out, and the surest rates come first.",
    { from: formatDate(data.first), to: formatDate(data.last), count: data.minGames }
  )}</p>`;
}

function paint(view) {
  const { hero } = view;
  const name = nameOf(hero);
  view.root.innerHTML = `${stage(view, hero, name)}${body(view, name)}`;
  document.title = fitTitle(
    t("{name} counters — HOK Honor of Kings matchups | {site}", { name, site: SITE_NAME })
  );
}

export function createCountersPage({ hydration, api, tell, state }) {
  const view = { state, root: null, data: null, heroId: null, hero: null, problem: "" };
  view.heroOf = id => state.heroes.find(hero => hero.id === id) ?? null;
  return {
    /** Draws the counters of the hero that the section names ("/arli/counters"). */
    async show(app, section) {
      const segment = section.split("/")[1];
      const id = heroIdOf(state.heroes, segment);
      view.root = pageRoot(app, hydration, "counters-root");
      if (view.heroId !== id) {
        Object.assign(view, { heroId: id, hero: view.heroOf(id), data: null, problem: "" });
      }
      if (!view.hero) {
        view.root.innerHTML = `<p class="form-error" role="alert">${t("Hero not found.")}</p>`;
        return;
      }
      if (view.data) {
        paint(view);
        return;
      }
      view.root.paintFrame(`${stage(view, view.hero, nameOf(view.hero))}${body(view, "")}`);
      try {
        // the name of the address, as the server preloads it
        const data = await api(`/api/heroes/${encodeURIComponent(segment)}/matchups`);
        if (view.heroId !== id) {
          return;
        }
        view.data = data;
      } catch (error) {
        view.problem = error.message;
        tell(error.message);
      }
      if (view.root?.isConnected && view.heroId === id) {
        paint(view);
      }
    }
  };
}
