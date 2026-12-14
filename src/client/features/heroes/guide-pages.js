// The pages that answer a question players search: the counters of a hero and the patch notes. One chunk for both.
import { createCountersPage } from "./counters-page.js";
import { createPatchNotesPage } from "./patch-notes-page.js";

export function createHeroGuides(parts) {
  const pages = {
    counters: createCountersPage(parts),
    "patch-notes": createPatchNotesPage(parts)
  };
  return { show: (app, view, section) => pages[view].show(app, section) };
}
