// The description of a page as a search result shows it: about 158 characters, the rest is cut. The sentences are
// given in the order of what matters to the person who searches; the ones that do not fit are left out.

/** What a search result shows of a description. */
export const DESCRIPTION_ROOM = 158;

/** Some room is worth a cut sentence; less is not. */
const CUT_MIN = 40;

/**
 * Sentences joined until a search result has no room left: the first one that does not fit is cut at a word
 * (with "…") when enough room is left, and the ones after it are left out.
 */
export function fitSentences(sentences) {
  let text = "";
  for (const sentence of sentences.filter(Boolean)) {
    const next = text ? `${text} ${sentence}` : sentence;
    if (next.length <= DESCRIPTION_ROOM) {
      text = next;
      continue;
    }
    const room = DESCRIPTION_ROOM - text.length - (text ? 2 : 1);
    if (room >= CUT_MIN) {
      const cut = sentence.slice(0, room).replace(/[\s,;:.]+\S*$/, "");
      text = `${text ? `${text} ` : ""}${cut}…`;
    }
    break;
  }
  return text;
}

/** Whole sentences only: the first one whatever its length, then each one that still fits. */
export function wholeSentences([first, ...others]) {
  return others
    .filter(Boolean)
    .reduce(
      (text, sentence) =>
        `${text} ${sentence}`.length <= DESCRIPTION_ROOM ? `${text} ${sentence}` : text,
      first
    );
}
