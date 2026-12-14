// What search engines and assistants read: structured data, robots.txt, the sitemap, llms.txt.
import { SITE_NAME, pathFor } from "../../../shared/routes.js";
import { safeJson } from "./first-paint.js";
import { escapeHtml } from "./page-handler-shared.js";
import { pieceUrls } from "./page-handler-pieces.js";
import { guideUrls } from "./page-handler-guides.js";
import { alternates } from "../../../shared/locale-path.js";
import { heroPath } from "../../../shared/hero-slug.js";
import { llmsText } from "./page-handler-llms.js";
import { sitemapDates } from "./sitemap-dates.js";
import { imageTags, sitemapImages } from "./sitemap-images.js";
import { currentTierList } from "../../features/tier-lists/public-tier-list-service.js";

/**
 * The same page in every language (shared/locale-path.js), English as the default: in the head of a page
 * (`link`) and in the sitemap (`xhtml:link`).
 */
export function alternateLinks(base, path, tag = "link") {
  const link = (language, href) =>
    `<${tag} rel="alternate" hreflang="${language}" href="${escapeHtml(base + href)}"/>`;
  return [
    ...alternates(path).map(({ language, path: href }) => link(language, href)),
    link("x-default", path)
  ].join("");
}

/**
 * What a search engine reads about a page that may be indexed, as schema.org data in a JSON-LD block (a data block:
 * the browser never runs it, so the content policy has nothing to say about it). The home page says what the site is,
 * a hero sheet says what the page is about and where it sits.
 */
export function structuredData({ matched, info, base, language }) {
  if (!info.index || info.status !== 200) {
    return "";
  }
  let data = null;
  if (matched.view === "home") {
    data = {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: SITE_NAME,
      url: `${base}/`,
      description: info.description,
      inLanguage: language
    };
  } else if (matched.view === "hero") {
    data = {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: info.title,
      description: info.description,
      url: `${base}/heroes/${matched.heroId}`,
      inLanguage: language,
      ...(info.image ? { primaryImageOfPage: info.image } : {}),
      // the other names the staff entered: a search for one of them finds the page
      ...(info.aliases?.length
        ? { about: { "@type": "Thing", name: info.heroName, alternateName: info.aliases } }
        : {}),
      isPartOf: { "@type": "WebSite", name: SITE_NAME, url: `${base}/` },
      breadcrumb: {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: `${base}/` },
          { "@type": "ListItem", position: 2, name: "Heroes", item: `${base}/heroes` },
          {
            "@type": "ListItem",
            position: 3,
            name: info.title,
            item: `${base}/heroes/${matched.heroId}`
          }
        ]
      }
    };
  }
  if (matched.view === "tier-list" && info.tierList) {
    return tierListData({ info, base, language });
  }
  if (!data && (COLLECTIONS.has(matched.view) || TOOLS.has(matched.view))) {
    data = pageData({ matched, info, base, language });
  }
  return data ? `<script type="application/ld+json">${safeJson(data)}</script>` : "";
}

/** Pages that list things (heroes, items...) and pages that are tools (the build lab, scrims, training). */
const COLLECTIONS = new Set([
  "heroes",
  "counters",
  "patch-notes",
  "items",
  "arcana",
  "spells",
  "popular",
  "teams",
  "find"
]);
const TOOLS = new Set(["build-lab", "scrims", "training", "tier-lists"]);

/** A list or a tool: what it is, and where it sits (the home, then the page). */
function pageData({ matched, info, base, language }) {
  const url = `${base}${info.own ?? pathFor({ view: matched.view, section: matched.section ?? "" })}`;
  const page = {
    "@context": "https://schema.org",
    "@type": TOOLS.has(matched.view) ? "WebApplication" : "CollectionPage",
    name: info.title,
    description: info.description,
    url,
    inLanguage: language,
    isPartOf: { "@type": "WebSite", name: SITE_NAME, url: `${base}/` },
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: SITE_NAME, item: `${base}/` },
        { "@type": "ListItem", position: 2, name: info.title, item: url }
      ]
    }
  };
  return TOOLS.has(matched.view)
    ? {
        ...page,
        applicationCategory: "GameApplication",
        operatingSystem: "Any",
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" }
      }
    : page;
}

/** The public tier list: the page (when it changed, where it sits) and its heroes as an ItemList. */
function tierListData({ info, base, language }) {
  const url = `${base}${info.tierList.path}`;
  const page = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: info.title,
    description: info.description,
    url,
    inLanguage: language,
    ...(info.tierList.updatedAt ? { dateModified: info.tierList.updatedAt } : {}),
    isPartOf: { "@type": "WebSite", name: SITE_NAME, url: `${base}/` },
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: SITE_NAME, item: `${base}/` },
        { "@type": "ListItem", position: 2, name: "Tier list", item: `${base}/tier-list` },
        ...(info.tierList.path === "/tier-list"
          ? []
          : [{ "@type": "ListItem", position: 3, name: info.title, item: url }])
      ]
    }
  };
  const list = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: info.title,
    url,
    itemListOrder: "https://schema.org/ItemListOrderDescending",
    numberOfItems: info.tierList.items.length,
    itemListElement: info.tierList.items.map((hero, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: hero.name,
      url: `${base}${hero.path}`
    }))
  };
  return [page, list]
    .map(data => `<script type="application/ld+json">${safeJson(data)}</script>`)
    .join("");
}

/** robots.txt, llms.txt and sitemap.xml: public pages only (the app, private data and accounts are excluded). */
export function createSeoHandlers({ store, config }) {
  const origin = request => config.appOrigin || `${request.protocol}://${request.get("host")}`;
  return {
    robots(request, response) {
      response
        .type("text/plain")
        .set("Cache-Control", "public, max-age=3600")
        .send(
          [
            "User-agent: *",
            "Allow: /",
            "Disallow: /api/",
            "Disallow: /auth/",
            "",
            `Sitemap: ${origin(request)}/sitemap.xml`,
            ""
          ].join("\n")
        );
    },
    /** A plain description of the site for language models that read it (llmstxt.org): what it is and where its public pages are. */
    llms(request, response) {
      const base = origin(request);
      response.type("text/plain").set("Cache-Control", "public, max-age=3600").send(llmsText(base));
    },
    async sitemap(request, response, next) {
      try {
        const base = origin(request);
        // the addresses come from the whole roster, like the pages and the browser (shared/hero-slug.js)
        const roster = await store.readHeroes();
        const heroes = roster.filter(hero => hero.availableGlobal !== false);
        const urls = [
          "/",
          "/heroes",
          "/tier-list",
          "/tier-list/clash",
          "/tier-list/jungle",
          "/tier-list/mid",
          "/tier-list/farm",
          "/tier-list/roam",
          "/tier-lists",
          "/items",
          "/arcana",
          "/spells",
          "/build-lab",
          "/scrims",
          "/training",
          "/training/reflex",
          "/training/scenarios",
          "/simulation",
          "/teams",
          "/find",
          "/popular",
          "/popular/heroes",
          "/developers",
          "/terms",
          "/privacy",
          "/cookies",
          "/legal",
          "/contact",
          ...heroes.map(hero => heroPath(roster, hero.id)),
          ...(await guideUrls(store, roster)),
          ...(await pieceUrls(store))
        ];
        // a date the sitemap cannot read is left out, the list of pages is still sent
        const [tierList, changes, covers] = await Promise.all([
          currentTierList(store).catch(() => null),
          store.heroChangeDays?.().catch(() => ({})) ?? {},
          store.heroCovers?.().catch(() => ({})) ?? {}
        ]);
        const images = sitemapImages({ heroes: roster, covers, base });
        const dates = sitemapDates({
          tierListDay: tierList?.updatedAt ?? null,
          changes,
          heroes: roster,
          today: new Date().toISOString().slice(0, 10)
        });
        const lastmod = url => (dates.has(url) ? `<lastmod>${dates.get(url)}</lastmod>` : "");
        response
          .type("application/xml")
          .set("Cache-Control", "public, max-age=3600")
          .send(
            `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.map(url => `  <url><loc>${escapeHtml(base + url)}</loc>${lastmod(url)}${alternateLinks(base, url, "xhtml:link")}${imageTags(images.get(url))}</url>`).join("\n")}\n</urlset>\n`
          );
      } catch (error) {
        next(error);
      }
    }
  };
}
