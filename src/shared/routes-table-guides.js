// The pages that answer a question players search, part of the table of the pages (routes-table.js): the counters of a
// hero and the patch notes of a season. The server names the hero or the season in their title and
// writes their description (server/platform/http/page-handler-guides.js): the browser has no use for it.
import { message } from "./routes-shared.js";

export const GUIDE_ROUTES = [
  {
    // "/heroes" is the folder, "/arli/counters" the section: the address of the hero, then the word players search
    pattern: /^\/heroes(\/[a-z0-9-]{1,60}\/counters)$/,
    view: "counters",
    index: true,
    param: "section",
    title: message("HOK counters — who beats each Honor of Kings hero | {site}")
  },
  {
    pattern: /^\/patch-notes(\/s\d{1,3})?$/,
    view: "patch-notes",
    index: true,
    param: "section",
    title: message("HOK patch notes — Honor of Kings buffs and nerfs | {site}")
  }
];
