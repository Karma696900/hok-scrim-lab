// The text of /llms.txt: a plain description of the site for language models that read it (llmstxt.org), what it is and
// where its public pages are.
import { SITE_NAME } from "../../../shared/routes.js";

export const llmsText = base =>
  [
    `# ${SITE_NAME}`,
    "",
    "> Free tools for Honor of Kings Global players and teams: scrim drafts with bans and picks, tier lists, hero guides with skills, videos and patch history, a build lab, game data (items, arcana, spells) and statistics of tournament drafts. Written for players; the data comes from the official game pages.",
    "",
    "## Public pages",
    `- [Heroes](${base}/heroes): every hero of the Global version with lane, class, skills, artwork and patch history`,
    `- [Counters of a hero](${base}/heroes/arli/counters): who beats a hero, whom it beats and who it wins with, from tournament games (one page per hero played enough: ${base}/heroes/<name>/counters)`,
    `- [Patch notes](${base}/patch-notes): the balance changes of the season, hero by hero, with the numbers before and after (one page per season: ${base}/patch-notes/s15)`,
    `- [Tier list](${base}/tier-list): the heroes of every lane from SS to D, ranked by hand by the site's editors (one page per lane: ${base}/tier-list/clash, /jungle, /mid, /farm, /roam)`,
    `- [Tier list maker](${base}/tier-lists): make and share your own tier list`,
    `- [Build lab](${base}/build-lab): try a build, items and arcana with the computed stats`,
    `- [Items](${base}/items), [Arcana](${base}/arcana), [Spells](${base}/spells): the game data, one page per piece (${base}/items/<id>)`,
    `- [Popular drafts](${base}/popular) and [popular heroes](${base}/popular/heroes): what wins most in tournaments`,
    `- [HOK draft simulator and scrims](${base}/scrims): a free Honor of Kings draft simulator (Global Ban & Pick, Classic, Free For All), with or without a timer, no account, for scrim series`,
    `- [Training](${base}/training): combos, [reflex drills](${base}/training/reflex) and [map situations](${base}/training/scenarios)`,
    `- [Game Simulation](${base}/simulation): play a whole match as one hero and take its macro decisions, graded at the end`,
    `- [Teams](${base}/teams) and [find a scrim](${base}/find): team rosters and scrim announcements`,
    `- [HOK API](${base}/developers): read the heroes, items, arcana, spells, tier list and tournament drafts from a program or an AI assistant (read-only, with a free key)`,
    "",
    "## For machines",
    `- [Sitemap](${base}/sitemap.xml): every public address, one page per hero`,
    `- [OpenAPI description](${base}/api/v1/openapi.json): every address of the API (OpenAPI 3.1, no key needed to read it)`,
    `- [MCP server](${base}/api/v1/mcp): the same addresses as tools for an AI assistant (Streamable HTTP, bearer key)`,
    "",
    "## Not for indexing",
    "Accounts, the series of a team, history, the training notebook and the data of the API (/api/, read with a key) are private to their owners.",
    ""
  ].join("\n");
