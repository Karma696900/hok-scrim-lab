// The "doors": three illustrated links to the parts of the site that everybody can use, under a page that has nothing
// to show yet (a page that needs an account, an empty tier list maker, the simulation on a computer). Each door
// carries the cover of a hero, which changes with the day; the covers are read once the doors come on screen.
import { t } from "../app/browser-i18n.js";
import { escapeHtml } from "../lib/escape.js";
import { icon } from "../../shared/icons.js";
import { fillSceneArt, sceneArtSlot, sceneHero } from "./scene-art.js";

// the texts are functions: the language is known when a page is drawn, not when this file is read
const DOORS = {
  heroes: [
    "/heroes",
    () => t("Heroes & Builds"),
    () =>
      t(
        "Every Global hero with skills, patch history and artwork, and a build lab to try items and arcana."
      )
  ],
  tierList: [
    "/tier-list",
    () => t("HOK tier list"),
    () => t("Every hero of every lane, ranked from SS to D.")
  ],
  drafts: [
    "/popular",
    () => t("Popular drafts"),
    () =>
      t(
        "The five-hero drafts that win most and that are played most in tournaments, for each side."
      )
  ],
  meta: [
    "/popular/heroes",
    () => t("Popular heroes"),
    () => t("The heroes that win most and that are played most in tournaments, for each lane.")
  ],
  items: [
    "/items",
    () => t("Items"),
    () => t("Every item of the game, by slot and by shop category.")
  ],
  arcana: [
    "/arcana",
    () => t("Arcana"),
    () => t("The arcana of the game, red, blue and green, and what each one gives.")
  ],
  spells: [
    "/spells",
    () => t("Spells"),
    () => t("The spells a player takes into a match: what they do and when they come back.")
  ],
  scrims: [
    "/scrims",
    () => t("Scrims & Drafts"),
    () => t("Prepare a series, draft live and keep the history of every game.")
  ],
  reflex: [
    "/training/reflex",
    () => t("Reflex training"),
    () =>
      t(
        "Short exercises for your reflexes, memory and aim. They run in your browser and send nothing while you play."
      )
  ],
  situations: [
    "/training/scenarios",
    () => t("Training"),
    () =>
      t(
        "Choose the heroes you work on, keep a notebook of combos and mechanics, and study situations on the map."
      )
  ]
};

/** How wide a cover is cropped from: 210 px high on a computer, the height of a row on a phone (styles/components/doors.css). */
const ART_SIZES = "(max-width: 900px) 360px, 440px";

/** The doors `names` (keys of DOORS); `offset` makes the heroes of one page differ from another's. */
export function doorsHtml(names, offset = 0) {
  const links = names.map((name, index) => {
    const [href, title, text] = DOORS[name];
    return `<li><a class="door" href="${href}">${sceneArtSlot("door__art", sceneHero(offset + index * 11 + 3), ART_SIZES)}<span class="door__text"><b>${escapeHtml(title())}</b><span>${escapeHtml(text())}</span></span>${icon("right", "door__go")}</a></li>`;
  });
  return `<section class="doors" aria-label="${escapeHtml(t("Open to everyone"))}"><h2>${t("Open to everyone")}</h2><ul>${links.join("")}</ul></section>`;
}

/** Fills the covers of the doors in `root`, when they come near the screen. */
export function paintDoors(root, offset = 0) {
  const slots = [...root.querySelectorAll(".door__art")];
  const fill = slot =>
    fillSceneArt(slot, sceneHero(offset + slots.indexOf(slot) * 11 + 3), ART_SIZES);
  if (!("IntersectionObserver" in globalThis)) {
    slots.forEach(fill);
    return;
  }
  const watcher = new IntersectionObserver(
    entries => {
      for (const { isIntersecting, target } of entries) {
        if (isIntersecting) {
          watcher.unobserve(target);
          fill(target);
        }
      }
    },
    { rootMargin: "200px" }
  );
  slots.forEach(slot => watcher.observe(slot));
}
