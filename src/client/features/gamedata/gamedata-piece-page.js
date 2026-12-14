// gamedata page, the page of one piece (/items/12, /arcana/3, /spells/5), opened from its address: its sheet, large,
// then a few pieces of the same category and the way to the whole list (owner, 2026-11-15). The list with its filters
// stays on /items, /arcana and /spells: 145 pages that each showed the whole catalogue were read as copies of one
// another by search engines.
import { icon } from "../../../shared/icons.js";
import { list, number, t } from "../../app/browser-i18n.js";
import { heroHref } from "../../domain/hero-links.js";
import { slotImage } from "../../lib/dom.js";
import { foldAttributes, foldButton } from "../../lib/fold.js";
import { nameOf } from "./gamedata-page-parts.js";
import { arcanaInOrder, itemsInOrder, piecesByName } from "../../domain/catalog-display.js";

/** The pieces a page shows under its sheet. */
const MORE = 6;
/** The heroes a sentence names. */
const NAMED = 5;
/** The heroes a phone shows before the button (lib/fold.js). */
const PHONE_USERS = 8;

const heroName = hero => hero.displayName || hero.name;

/** Pieces of the same category (items) or colour (arcana), or the other spells: the nearest first. */
export function neighbours(view, piece) {
  const others = view.all().filter(other => other.id !== piece.id);
  if (view.section === "items") {
    // an item that has no category of the shop (the small ones, the parts) is next to the items of its level
    const same = others.filter(other =>
      piece.shopCategory
        ? other.shopCategory === piece.shopCategory
        : piece.tier && other.tier === piece.tier
    );
    return itemsInOrder(same, piece.shopCategory);
  }
  if (view.section === "arcana") {
    return arcanaInOrder(others.filter(other => other.color === piece.color));
  }
  return piecesByName(others);
}

/** The heroes whose recommended builds hold `piece`, known ones only, in name order. */
export function usersOf(view, piece) {
  const ids = view.uses?.[view.section]?.[piece.id] ?? [];
  return ids
    .map(id => (view.state?.heroes ?? []).find(hero => hero.id === id))
    .filter(Boolean)
    .sort((a, b) => heroName(a).localeCompare(heroName(b)));
}

/** What the piece is, in sentences: its price and numbers, what it goes into, who uses it. Only what is known. */
export function about(view, piece) {
  const name = nameOf(piece);
  const stats = view.section === "spells" ? [] : view.mainStats(piece);
  const users = usersOf(view, piece);
  const into =
    view.section === "items"
      ? view.all().filter(item => item.id !== piece.id && item.components?.includes(piece.id))
      : [];
  return [
    piece.price && view.section === "items"
      ? t("{name} costs {price} gold in Honor of Kings.", { name, price: number(piece.price) })
      : "",
    stats.length ? t("It gives {stats}.", { stats: list(stats) }) : "",
    into.length ? t("It builds into {items}.", { items: list(into.map(nameOf)) }) : "",
    !users.length
      ? ""
      : users.length > NAMED
        ? t("In the recommended build of {count} heroes, such as {heroes}.", {
            count: users.length,
            heroes: list(users.slice(0, NAMED).map(heroName))
          })
        : t("In the recommended build of {heroes}.", { heroes: list(users.map(heroName)) })
  ]
    .filter(Boolean)
    .join(" ");
}

/** The heroes that use the piece, each a link to its sheet, where the build is. */
export function users(view, piece) {
  const heroes = usersOf(view, piece);
  if (!heroes.length) {
    return "";
  }
  const key = `users-${view.section}-${piece.id}`;
  const fold = foldAttributes(key, PHONE_USERS, heroes.length);
  return `<section class="gd-users card" aria-labelledby="gd-users-title"><h2 id="gd-users-title">${view.esc(t("Heroes who use {name}", { name: nameOf(piece) }))}</h2><ul class="${fold.cls.trim()}"${fold.data}>${heroes
    .map(
      hero =>
        `<li><a href="${view.esc(heroHref(hero.id))}#builds"><span class="pt s-56">${slotImage(hero)}</span><b>${view.esc(heroName(hero))}</b></a></li>`
    )
    .join("")}</ul>${foldButton(key, PHONE_USERS, heroes.length)}</section>`;
}

/** The whole page of `piece`: what paint() draws under the stage when the address names a piece. */
export function piecePage(view, piece) {
  const more = neighbours(view, piece).slice(0, MORE);
  // t with a literal key each time (the key tool reads them)
  const heading = view.section === "spells" ? t("Other spells") : t("In the same category");
  const every =
    view.section === "items"
      ? t("See every item")
      : view.section === "arcana"
        ? t("See every arcana")
        : t("See every spell");
  return `<div class="gd-page rise d-1"><article class="gd-detail gd-detail--page card card--feature is-open" id="gd-detail">${view.detail()}</article><div class="gd-side">${users(view, piece)}<section class="gd-more" aria-labelledby="gd-more-title"><h2 id="gd-more-title">${view.esc(heading)}</h2>${more.length ? `<div class="gd-grid gd-grid--more">${more.map(view.tile).join("")}</div>` : ""}<a class="btn btn--lg gd-all" href="/${view.section}">${view.esc(every)}${icon("arrow", "i--sm")}</a></section></div></div>`;
}

/** What this file does on the page: bindTo registers them on the view, so that the other files call them as view.name(...). */
export const onView = { neighbours, about, piecePage };
