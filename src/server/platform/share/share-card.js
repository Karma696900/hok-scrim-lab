// The picture a link shows when it is shared (Discord, X, WhatsApp, a search result): one card per page, drawn by
// Chromium from this HTML in the site's own fonts and colours (navy ground, blue accent, Barlow Condensed titles),
// unslop like the site: no glow, no blur, no tracked capitals. The words come from the page's own data (share-data.js).

export const SHARE_WIDTH = 1200;
export const SHARE_HEIGHT = 630;

const TIERS = ["SS", "S", "A", "B", "C", "D"];

const esc = text =>
  String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/** The class of a tier chip: only a tier the site knows gives a colour (never a class made from free text). */
const tierClass = label => (TIERS.includes(label) ? ` tier-${label.toLowerCase()}` : "");

const STYLE = `
* { box-sizing: border-box; margin: 0; }
body { position: relative; width: ${SHARE_WIDTH}px; height: ${SHARE_HEIGHT}px; overflow: hidden; background: #0a111a; color: #e9eef8; font: 400 28px/1.3 Barlow, sans-serif; }
body::before { content: ""; position: absolute; inset-block: 0; inset-inline-start: 0; width: 8px; background: #5b9bff; z-index: 3; }
.art { position: absolute; inset-block: 0; inset-inline-end: 0; width: 760px; height: ${SHARE_HEIGHT}px; object-fit: cover; object-position: 50% 20%; }
.fade { position: absolute; inset: 0; background: linear-gradient(90deg, #0a111a 0%, #0a111a 38%, rgba(10, 17, 26, 0.55) 62%, rgba(10, 17, 26, 0) 100%), linear-gradient(0deg, rgba(10, 17, 26, 0.9) 0%, rgba(10, 17, 26, 0) 30%); }
[dir="rtl"] .fade { transform: scaleX(-1); }
.brand { position: absolute; z-index: 2; inset-inline-start: 64px; top: 48px; display: flex; align-items: center; gap: 12px; font: 700 30px/1 "Barlow Condensed", sans-serif; text-transform: uppercase; }
.brand img { width: 34px; height: 44px; }
.where { position: absolute; z-index: 2; inset-inline-start: 64px; bottom: 44px; font: 400 24px/1 Barlow, sans-serif; color: #93a2ba; direction: ltr; }
.body { position: absolute; z-index: 2; inset-inline-start: 64px; top: 112px; bottom: 96px; width: 620px; display: flex; flex-direction: column; justify-content: center; gap: 12px; overflow: hidden; }
.body--wide { width: 1080px; }
.kicker { font: 600 28px/1.2 Barlow, sans-serif; color: #9cc2ff; }
h1 { font: 700 140px/0.86 "Barlow Condensed", sans-serif; text-transform: uppercase; overflow-wrap: break-word; word-break: keep-all; }
h1.long { font-size: 104px; line-height: 0.9; }
h1.longer { font-size: 80px; line-height: 0.92; }
h1.longest { font-size: 64px; line-height: 0.95; display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; }
.sub { color: #93a2ba; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.lines { display: grid; gap: 4px; font: 600 30px/1.2 Barlow, sans-serif; }
.row { display: flex; align-items: center; gap: 16px; margin-top: 8px; }
.row small { display: block; color: #93a2ba; font-size: 24px; }
.chip { display: inline-grid; place-items: center; min-width: 52px; height: 44px; padding: 0 12px; border-radius: 4px; background: #15233a; color: #e9eef8; font: 700 30px/1 "Barlow Condensed", sans-serif; }
.tier-ss { background: #e879f9; color: #08090c; } .tier-s { background: #f0555a; color: #08090c; } .tier-a { background: #f79b4a; color: #08090c; }
.tier-b { background: #f5cf4a; color: #08090c; } .tier-c { background: #5fd27f; color: #08090c; } .tier-d { background: #5aa8ee; color: #08090c; }
.heads { display: flex; gap: 16px; margin-top: 20px; }
.head { position: relative; width: 136px; display: flex; flex-direction: column; align-items: center; gap: 12px; font: 700 28px/1 "Barlow Condensed", sans-serif; text-transform: uppercase; }
.head img { width: 136px; height: 136px; border-radius: 4px; object-fit: cover; border: 2px solid rgba(233, 238, 248, 0.12); }
.head .chip { position: absolute; inset-inline-end: -4px; top: 100px; height: 36px; min-width: 44px; font-size: 26px; }
.head > span:not(.chip) { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.head small { margin-top: -6px; color: #93a2ba; font: 400 22px/1 Barlow, sans-serif; text-transform: none; white-space: nowrap; }
.body--wide h1:not(.longer, .longest) { font-size: 104px; line-height: 0.9; }
.heads--few .head, .heads--few .head img { width: 160px; }
.heads--few .head img { height: 160px; }
.heads--few .head .chip { top: 124px; }
.piece { position: absolute; z-index: 2; inset-inline-end: 128px; top: 50%; translate: 0 -50%; width: 264px; height: 264px; border-radius: 8px; object-fit: contain; }
.emblem { position: absolute; z-index: 2; inset-inline-end: 120px; top: 50%; translate: 0 -50%; width: 320px; height: 320px; border-radius: 16px; display: grid; place-items: center; overflow: hidden; background: #15233a; font: 700 150px/1 "Barlow Condensed", sans-serif; color: #9cc2ff; text-transform: uppercase; }
.emblem img { width: 100%; height: 100%; object-fit: cover; }
`;

const head = item =>
  `<span class="head"><img src="${esc(item.src)}" alt="">${item.label ? `<span class="chip${tierClass(item.label)}">${esc(item.label)}</span>` : ""}<span>${esc(item.name)}</span>${item.note ? `<small>${esc(item.note)}</small>` : ""}</span>`;

/** How wide a title runs: a Chinese, Japanese or Korean sign is about two letters of the condensed face. */
const width = text =>
  [...String(text ?? "")].reduce((sum, sign) => sum + (/[⺀-퟿豈-ￜ]/.test(sign) ? 2 : 1), 0);

/** The size of a title: the longer it runs, the smaller it is set, so it holds in its box. */
const titleClass = text => {
  const run = width(text);
  return run <= 12 ? "" : run <= 22 ? "long" : run <= 40 ? "longer" : "longest";
};

/** Up to five heads are drawn larger (the whole tier list: the best of each lane). */
const FEW_HEADS = 5;

/**
 * The HTML of one card. `card`: { title, address, kicker?, sub?, lines?, chip?: { label, text, note? }, heads?: [{ src,
 * name, label }], art?, piece?, emblem?: { src? , initials? }, lang?, dir? }; every picture is an address Chromium may
 * load (an https picture of the game's site, or a data: URI). `assets`: the @font-face rules and the logo (a data: URI).
 */
export function shareCardHtml(card, { fonts, logo }) {
  const lang = /^[a-z]{2}$/.test(card.lang ?? "") ? card.lang : "en";
  const dir = card.dir === "rtl" ? "rtl" : "ltr";
  const wide = Boolean(card.heads?.length);
  const parts = [
    card.kicker ? `<span class="kicker">${esc(card.kicker)}</span>` : "",
    `<h1${titleClass(card.title) ? ` class="${titleClass(card.title)}"` : ""}>${esc(card.title)}</h1>`,
    card.sub ? `<span class="sub">${esc(card.sub)}</span>` : "",
    card.lines?.length
      ? `<div class="lines">${card.lines.map(line => `<span>${esc(line)}</span>`).join("")}</div>`
      : "",
    card.chip
      ? `<span class="row"><span class="chip${tierClass(card.chip.label)}">${esc(card.chip.label)}</span><span>${esc(card.chip.text)}${card.chip.note ? `<small>${esc(card.chip.note)}</small>` : ""}</span></span>`
      : "",
    wide
      ? `<div class="heads${card.heads.length <= FEW_HEADS ? " heads--few" : ""}">${card.heads.map(head).join("")}</div>`
      : ""
  ].join("");
  const art = card.art
    ? `<img class="art" src="${esc(card.art)}" alt=""><div class="fade"></div>`
    : "";
  const piece = card.piece ? `<img class="piece" src="${esc(card.piece)}" alt="">` : "";
  const emblem = card.emblem
    ? `<div class="emblem">${card.emblem.src ? `<img src="${esc(card.emblem.src)}" alt="">` : esc(card.emblem.initials)}</div>`
    : "";
  return `<!DOCTYPE html><html lang="${lang}" dir="${dir}"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src https: data:; font-src data:; style-src 'unsafe-inline'"><style>${fonts}${STYLE}</style></head><body>${art}<div class="brand"><img src="${esc(logo)}" alt="">HOK Global Scrim Lab</div><div class="body${wide ? " body--wide" : ""}">${parts}</div>${piece}${emblem}<div class="where">${esc(card.address)}</div></body></html>`;
}
