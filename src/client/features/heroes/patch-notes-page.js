// The patch notes (/patch-notes, /patch-notes/s15): the balance changes of a season, day by day and hero by hero, with
// the numbers before and after (server/features/heroes/patch-notes.js).
import { SITE_NAME } from "../../../shared/routes.js";
import { fitTitle } from "../../../shared/page-title.js";
import { currentLanguage, number, t } from "../../app/browser-i18n.js";
import { pageRoot } from "../../app/view-wrapper.js";
import { heroHref } from "../../domain/hero-links.js";
import { fillSceneArt, sceneArtSlot } from "../../domain/scene-art.js";
import { escapeHtml, slotImage } from "../../lib/dom.js";
import { foldAttributes, foldButton } from "../../lib/fold.js";
import { patchChanges } from "./hero-panels-shared.js";
import { applyTones } from "./hero-sheet-parts.js";

/** The changes of a day that a phone shows first. */
const FIRST = 5;

const nameOf = hero => hero.displayName || hero.name;
const longDay = day =>
  new Intl.DateTimeFormat(currentLanguage(), { dateStyle: "long", timeZone: "UTC" }).format(
    new Date(`${day}T00:00:00Z`)
  );
/** The latest season lives at /patch-notes, the others at their own address. */
const addressOf = (data, season) =>
  season === data.seasons[0] ? "/patch-notes" : `/patch-notes/s${season}`;

/** The days of the data with the heroes the roster knows, each with its hero. */
const daysOf = view =>
  (view.data?.days ?? [])
    .map(({ day, heroes }) => ({
      day,
      entries: heroes
        .map(entry => ({ ...entry, hero: view.heroOf(entry.heroId) }))
        .filter(entry => entry.hero)
        .sort((a, b) => nameOf(a.hero).localeCompare(nameOf(b.hero)))
    }))
    .filter(({ entries }) => entries.length);

const change = ({ hero, tag, summary, changes }) =>
  `<li class="pn-change card"><div class="pn-change__head"><a class="pn-hero" href="${escapeHtml(heroHref(hero.id))}"><span class="pt s-56">${slotImage(hero)}</span><b>${escapeHtml(nameOf(hero))}</b></a>${tag?.text ? `<span class="stag" data-tone="${escapeHtml(tag.color || "")}">${escapeHtml(tag.text)}</span>` : ""}</div>${summary ? `<p class="patch-summary">${escapeHtml(summary)}</p>` : ""}${patchChanges({ changes })}</li>`;

function dayBlock(view, { day, entries }) {
  const fold = foldAttributes(`patch-${day}`, FIRST, entries.length);
  return `<section class="pn-day"><h2>${escapeHtml(longDay(day))}<small>${t("{count, plural, one {# hero} other {# heroes}}", { count: entries.length })}</small></h2><ul class="pn-list${fold.cls}"${fold.data}>${entries.map(change).join("")}</ul>${foldButton(`patch-${day}`, FIRST, entries.length)}</section>`;
}

/** How many changes of each kind the season had: the words are the ones of the game (Camp). */
function kinds(days) {
  const counts = new Map();
  for (const { tag } of days.flatMap(({ entries }) => entries)) {
    if (tag?.text) {
      counts.set(tag.text, (counts.get(tag.text) ?? 0) + 1);
    }
  }
  return [...counts]
    .sort(([, a], [, b]) => b - a)
    .slice(0, 4)
    .map(([text, count]) => `<div><b>${number(count)}</b><span>${escapeHtml(text)}</span></div>`)
    .join("");
}

function stage(view, days) {
  const { data } = view;
  const season = data ? t("Season {number}", { number: data.season }) : "";
  const lead = days[0]?.entries[0]?.hero ?? null;
  const tabs = data
    ? `<nav class="pn-seasons" aria-label="${t("Seasons")}">${data.seasons
        .map(
          item =>
            `<a href="${addressOf(data, item)}"${item === data.season ? ' aria-current="page"' : ""}>${t("Season {number}", { number: item })}</a>`
        )
        .join("")}</nav>`
    : "";
  return `<header class="page-head gp-stage keep-dark">${lead ? sceneArtSlot("gp-stage__art", lead) : ""}<div class="gp-stage__text"><h1>${data ? escapeHtml(t("HOK patch notes {season}", { season })) : t("HOK patch notes")}</h1><p>${t("The balance changes of Honor of Kings Global, hero by hero: what was buffed or nerfed, with the numbers before and after.")}</p>${days.length ? `<div class="gp-figures">${kinds(days)}</div>` : ""}${tabs}</div></header>`;
}

function paint(view) {
  const days = daysOf(view);
  view.root.innerHTML = `${stage(view, days)}${
    view.problem
      ? `<p class="form-error" role="alert">${escapeHtml(view.problem)}</p>`
      : view.data
        ? days.map(day => dayBlock(view, day)).join("")
        : `<div class="gp-loading skeleton" aria-busy="true"></div>`
  }`;
  applyTones(view.root);
  fillSceneArt(view.root.querySelector(".gp-stage__art"), days[0]?.entries[0]?.hero);
  if (view.data) {
    document.title = fitTitle(
      t("HOK patch notes {season} — Honor of Kings changes | {site}", {
        season: t("Season {number}", { number: view.data.season }),
        site: SITE_NAME
      })
    );
  }
}

export function createPatchNotesPage({ hydration, api, tell, state }) {
  const view = { state, root: null, data: null, section: null, problem: "" };
  view.heroOf = id => state.heroes.find(hero => hero.id === id) ?? null;
  return {
    /** Draws the season that the section names ("/s15"), the latest one without a section. */
    async show(app, section = "") {
      view.root = pageRoot(app, hydration, "patch-notes-root");
      if (view.section === section && view.data) {
        paint(view);
        return;
      }
      Object.assign(view, { section, data: null, problem: "" });
      try {
        const data = await api(`/api/patch-notes${section ? `?season=${section.slice(2)}` : ""}`);
        if (view.section !== section) {
          return;
        }
        view.data = data;
      } catch (error) {
        view.problem = error.message;
        tell(error.message);
      }
      if (view.root?.isConnected && view.section === section) {
        paint(view);
      }
    }
  };
}
