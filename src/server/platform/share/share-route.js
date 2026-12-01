// /share-image/{language}/{page}.jpg: the picture a link to a page shows when it is shared (og:image), drawn by
// share-image.js. A page with no picture of its own (or a server without Chromium) sends the site's own one.
import { isLanguage } from "../../../shared/i18n.js";
import { localePath, splitLanguage } from "../../../shared/locale-path.js";

const PAGE = /^(?:\/[a-z0-9-]{1,64}){1,3}$/i;
const FALLBACK = "/og-image.png";
const DAY = 86400;

/** The address of the picture of the page at `pagePath` (with or without its language prefix) in `language`. */
export function shareImagePath(pagePath, language) {
  const bare = splitLanguage(pagePath).path.replace(/(.)\/+$/, "$1");
  return `/share-image/${language}${bare === "/" ? "/index" : bare}.jpg`;
}

export function registerShareRoute(app, { shareImages, limiters }) {
  app.get("/share-image/:language/*page", limiters.media, async (request, response, next) => {
    try {
      const { language } = request.params;
      const rest = `/${[].concat(request.params.page).join("/")}`;
      const page = rest.endsWith(".jpg") ? rest.slice(0, -4) : "";
      if (!isLanguage(language) || !PAGE.test(page)) {
        return response.status(404).end();
      }
      const picture = shareImages
        ? await shareImages.get(localePath(page === "/index" ? "/" : page, language), language)
        : null;
      if (!picture) {
        return response.redirect(302, FALLBACK);
      }
      response.set({ "Content-Type": "image/jpeg", "Cache-Control": `public, max-age=${DAY}` });
      response.send(picture);
    } catch (error) {
      next(error);
    }
  });
}
