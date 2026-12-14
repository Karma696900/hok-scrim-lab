// The title of the public tier list, the same from the server and in the browser: the season first (players search
// "tier list season 15", owner 2026-11-16), each lane with its own title. Without the second one, the browser put the
// general title back on the six pages as soon as its script ran, and search engines read that one.
import { message } from "./routes-shared.js";

/** The title key of /tier-list, or of one lane (to translate with { lane, when, site }). */
export const tierListTitleKey = lane =>
  lane
    ? message("HOK {lane} Tier List {when} — Honor of Kings | {site}")
    : message("HOK Tier List {when} — Honor of Kings | {site}");

/** What `when` says: "Season 16 (December 2026)", the season alone on a lane (its name takes the room), else the month. */
export function tierListWhen({ lane, season, language, today = new Date() }) {
  const month = new Intl.DateTimeFormat(language, { month: "long", year: "numeric" }).format(today);
  if (!season) {
    return month;
  }
  return lane ? season : `${season} (${month})`;
}
