// Names as players type them (owner, 2026-12-01, SEO step 4): "lubu" for Lu Bu, "luban 7" for Luban No.7, "agudu" for
// Agudo. The search of the site and the addresses of the hero pages find the hero all the same. Every form comes from
// the name itself (or from another name the staff entered): nothing is made up.

/** A name to compare: lowercase, no accent, no space or sign; the letters of every alphabet are kept. */
export function compactName(text) {
  return (
    String(text ?? "")
      .normalize("NFD")
      // the accents of Latin letters only: "й" stays a letter of its own, the marks of kana are put back by NFC
      .replace(/([a-z])[\u0300-\u036f]+/gi, "$1")
      .normalize("NFC")
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, "")
  );
}

/** The forms of some names: each as written, and with its number without "No." ("Luban No.7" -> "luban7"). */
export function nameKeys(names) {
  const keys = new Set();
  for (const name of names ?? []) {
    for (const form of [name, String(name ?? "").replace(/\bno\.?\s*(?=\d)/gi, "")]) {
      const key = compactName(form);
      if (key) {
        keys.add(key);
      }
    }
  }
  return keys;
}

/** How many typos apart two words are: a letter wrong, missing or extra, or two neighbours swapped, each count one. */
export function typoDistance(a, b) {
  const rows = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j += 1) {
    rows[0][j] = j;
  }
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
      }
    }
  }
  return rows[a.length][b.length];
}

/** The typos forgiven in a word of this length: none under four letters, one, two from eight. */
const forgiven = length => (length < 4 ? -1 : length >= 8 ? 2 : 1);

const keysOf = entry => entry.keys ?? nameKeys([entry.label, entry.alt]);

/**
 * The entries that answer `query`, best first: the label or other name as typed, then the same without spaces and
 * signs, then with a typo or two. An empty query answers every entry.
 */
export function searchEntries(entries, query) {
  const typed = String(query ?? "")
    .trim()
    .toLowerCase();
  if (!typed) {
    return [...entries];
  }
  const compact = compactName(typed);
  const allowed = forgiven(compact.length);
  const scored = [];
  for (const entry of entries) {
    const keys = [...keysOf(entry)];
    let score = null;
    if (entry.label.toLowerCase().includes(typed) || entry.alt?.toLowerCase().includes(typed)) {
      score = 0;
    } else if (compact && keys.some(key => key.includes(compact))) {
      score = 1;
    } else if (allowed > 0 && keys.some(key => typoDistance(compact, key) <= allowed)) {
      score = 2;
    }
    if (score !== null) {
      scored.push({ entry, score });
    }
  }
  return scored.sort((a, b) => a.score - b.score).map(({ entry }) => entry);
}

/**
 * The one id whose names `segment` means ("lu-bu", "lubu", "agudu"): the same name written another way, or one letter
 * off from five letters; null when no hero, or more than one, could be meant.
 */
export function closestName(names, segment) {
  const wanted = compactName(segment);
  if (!wanted) {
    return null;
  }
  const exact = [...names].filter(([, keys]) => keys.has(wanted)).map(([id]) => id);
  if (exact.length) {
    return exact.length === 1 ? exact[0] : null;
  }
  if (wanted.length < 5) {
    return null;
  }
  const near = [...names]
    .filter(([, keys]) => [...keys].some(key => typoDistance(wanted, key) <= 1))
    .map(([id]) => id);
  return near.length === 1 ? near[0] : null;
}
