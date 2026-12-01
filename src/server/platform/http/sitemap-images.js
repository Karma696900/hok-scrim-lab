// The pictures of the sitemap: a hero page names its cover art, at the address the page draws it (wide() in the hero
// scene puts resized(cover, 960) in the src), so that Google Images finds the picture whose alt says whose it is.
import { heroPath } from "../../../shared/hero-slug.js";
import { resized } from "../../../shared/media.js";
import { escapeHtml } from "./page-handler-shared.js";

/** address -> [absolute picture URL], for the hero pages whose cover is a Camp picture. */
export function sitemapImages({ heroes, covers, base }) {
  const images = new Map();
  for (const hero of heroes) {
    const cover = covers?.[hero.id];
    if (typeof cover === "string" && cover.startsWith("https://")) {
      images.set(heroPath(heroes, hero.id), [`${base}${resized(cover, 960)}`]);
    }
  }
  return images;
}

/** The <image:image> entries of one page of the sitemap ("" for a page without pictures). */
export const imageTags = urls =>
  (urls ?? [])
    .map(url => `<image:image><image:loc>${escapeHtml(url)}</image:loc></image:image>`)
    .join("");
