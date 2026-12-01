// The share picture of a page, drawn by headless Chromium from its card (share-data.js + share-card.js) and kept in
// memory by what it shows: a card that did not change is never drawn again. One drawing at a time, a short queue (past
// it the page keeps the site's own picture), one shared browser that closes itself when idle. Without Chromium there is
// no picture and nothing breaks: the route then sends the site's own one.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { WEB } from "../http/web-root.js";
import { SHARE_HEIGHT, SHARE_WIDTH, shareCardHtml } from "./share-card.js";
import { shareCard } from "./share-data.js";

const dataUri = (file, mime) => `data:${mime};base64,${readFileSync(file).toString("base64")}`;

/** The site's faces as data: URIs (the drawing page loads nothing from the site), and its logo. */
export function loadShareAssets(web = WEB) {
  const fonts = path.join(web.public, "fonts");
  return {
    fonts: readFileSync(path.join(fonts, "fonts.css"), "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(
        /url\("\/fonts\/([a-z0-9-]+\.woff2)"\)/g,
        (_all, name) => `url("${dataUri(path.join(fonts, name), "font/woff2")}")`
      )
      // the picture is taken once: the faces must be there when it is
      .replace(/font-display:\s*optional/g, "font-display: block"),
    logo: dataUri(path.join(web.public, "logo.svg"), "image/svg+xml")
  };
}

/** Pictures only, from https addresses with a name (never an address of the server's own network), and data: URIs. */
const allowed = request =>
  request.url().startsWith("data:") ||
  (request.resourceType() === "image" &&
    /^https:\/\/(?![\d.]+(?::\d+)?\/|\[)[^/]+\//.test(request.url()));

export function createShareImages({
  launch,
  store,
  host,
  logger,
  tierList,
  assets = null,
  maxEntries = 300,
  maxQueued = 24,
  idleMs = 2 * 60 * 1000,
  timeoutMs = 8000
}) {
  const kept = new Map(); // key -> Promise<Buffer|null>, oldest first
  let chain = Promise.resolve();
  let queued = 0;
  let browser = null;
  let idleTimer = null;
  let shared = assets;

  const remember = (key, picture) => {
    kept.set(key, picture);
    if (kept.size > maxEntries) {
      kept.delete(kept.keys().next().value);
    }
  };

  async function draw(html) {
    clearTimeout(idleTimer);
    browser ??= await launch();
    const context = await browser.newContext({
      viewport: { width: SHARE_WIDTH, height: SHARE_HEIGHT },
      deviceScaleFactor: 1
    });
    try {
      await context.route("**/*", route =>
        allowed(route.request()) ? route.continue() : route.abort()
      );
      const page = await context.newPage();
      await page.setContent(html, { waitUntil: "load", timeout: timeoutMs });
      await page.evaluate(() => document.fonts.ready.then(() => true));
      return await page.screenshot({ type: "jpeg", quality: 84 });
    } finally {
      await context.close().catch(() => {});
      idleTimer = setTimeout(() => {
        const old = browser;
        browser = null;
        old?.close().catch(() => {});
      }, idleMs);
      idleTimer.unref?.();
    }
  }

  function queue(html) {
    if (queued >= maxQueued) {
      return null;
    }
    queued += 1;
    const job = chain.then(() => draw(html));
    chain = job.catch(() => {}).finally(() => (queued -= 1));
    return job;
  }

  return {
    /** The JPEG of the page at `pagePath` in `language`, or null (no such page, no Chromium, too busy). */
    async get(pagePath, language) {
      const card = await shareCard(store, pagePath, language, {
        host,
        ...(tierList ? { tierList } : {})
      }).catch(error => {
        logger.warn("share card failed", { path: pagePath, error: error.message });
        return null;
      });
      if (!card) {
        return null;
      }
      shared ??= loadShareAssets();
      const html = shareCardHtml(card, shared);
      const key = createHash("sha1").update(html).digest("hex");
      if (kept.has(key)) {
        return kept.get(key);
      }
      const job = queue(html);
      if (!job) {
        return null;
      }
      const picture = job.catch(error => {
        logger.warn("share picture failed", { path: pagePath, error: error.message });
        kept.delete(key); // tried again at the next asking
        return null;
      });
      remember(key, picture);
      return picture;
    },
    close() {
      clearTimeout(idleTimer);
      browser?.close().catch(() => {});
      browser = null;
    }
  };
}
