// The patch notes (/patch-notes, /patch-notes/s15): the balance changes of every hero, put together by season and by day
// from the Camp sheets (`adjustments`), which the site already showed hero by hero. Pure: the sheets in, the notes out.

const dayOf = adjustment => String(adjustment.publishedAt ?? "").slice(0, 10);
const numberOf = adjustment => Number(/^S(\d{1,3})$/i.exec(adjustment.seasonName ?? "")?.[1] ?? 0);

/** The seasons that have changes up to `today`, the latest first: [16, 15...]. */
export function patchSeasons(sheets, today) {
  const numbers = Object.values(sheets).flatMap(adjustments =>
    adjustments.filter(entry => dayOf(entry) && dayOf(entry) <= today).map(numberOf)
  );
  return [...new Set(numbers)].filter(Boolean).sort((a, b) => b - a);
}

/**
 * The changes of one season: { season, seasons, days: [{ day, heroes: [{ heroId, tag, summary, changes }] }] }, the
 * latest day first; null when no hero changed in that season. Without `season`, the latest one. A change dated after
 * `today` is not told yet.
 */
export function patchNotes(sheets, { season = null, today }) {
  const seasons = patchSeasons(sheets, today);
  const wanted = season ?? seasons[0] ?? null;
  if (!seasons.includes(wanted)) {
    return null;
  }
  const byDay = new Map();
  for (const [heroId, adjustments] of Object.entries(sheets)) {
    for (const entry of adjustments) {
      const day = dayOf(entry);
      if (numberOf(entry) !== wanted || !day || day > today) {
        continue;
      }
      const { tag = {}, summary = "", changes = [] } = entry;
      byDay.set(day, [...(byDay.get(day) ?? []), { heroId, tag, summary, changes }]);
    }
  }
  return {
    season: wanted,
    seasons,
    days: [...byDay]
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([day, heroes]) => ({ day, heroes }))
  };
}
