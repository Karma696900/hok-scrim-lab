// A long list folded on a phone (styles/components/fold.css): the first lines, then a button that shows the rest. The
// lines stay in the page, so search engines and a computer see them all. What was opened stays open when the page is
// drawn again (choosing a piece redraws its list).
import { number, t } from "../app/browser-i18n.js";
import { escapeHtml } from "./escape.js";

/** How many lines a phone shows first: the values that fold.css knows. */
const SIZES = [5, 8, 20];

const opened = new Set();

/** The attributes of a list of `total` lines that shows `first` of them on a phone; `key` names the list. */
export function foldAttributes(key, first, total) {
  if (!SIZES.includes(first)) {
    throw new Error(`fold: ${first} is not one of ${SIZES.join(", ")}`);
  }
  return total > first && !opened.has(key)
    ? { cls: " fold", data: ` data-fold="${first}"` }
    : { cls: "", data: "" };
}

/** The button to put right after the list; nothing when there is nothing more to show. */
export const foldButton = (key, first, total) =>
  total > first && !opened.has(key)
    ? `<button type="button" class="btn fold-more" data-unfold="${escapeHtml(key)}">${t("Show all ({count})", { count: number(total) })}</button>`
    : "";

/** Opens the list whose button was pressed, and gives the focus to its first new line when it can take it. */
export function unfold(button) {
  opened.add(button.dataset.unfold);
  const list = button.previousElementSibling;
  const first = list.children[Number(list.dataset.fold)];
  list.classList.remove("fold");
  button.remove();
  (first?.matches("a, button") ? first : first?.querySelector("a, button"))?.focus({
    preventScroll: true
  });
}

// One listener, set when the first page that folds a list is loaded: the first download of the site does not carry it.
globalThis.document?.addEventListener?.("click", event => {
  const button = event.target.closest?.("[data-unfold]");
  if (button) {
    unfold(button);
  }
});
