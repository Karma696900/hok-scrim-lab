// A description a search result shows whole: about 158 characters, the sentences that do not fit are left out.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { DESCRIPTION_ROOM, fitSentences, wholeSentences } from "./page-description.js";

const long = `${"word ".repeat(40).trim()}.`;

describe("the description of a page", () => {
  test("whole sentences: what fits is kept, what does not is left out, a shorter one after it still enters", () => {
    const first = "Arli in Honor of Kings: Marksman for Farm Lane.";
    assert.equal(wholeSentences([first, long, "", "Skills."]), `${first} Skills.`);
    assert.equal(wholeSentences([long, "Skills."]), long, "the first one always stays");
  });

  test("cut sentences: never longer than the room, cut at a word", () => {
    const text = fitSentences(["An item.", long]);
    assert.ok(text.length <= DESCRIPTION_ROOM, String(text.length));
    assert.match(text, /^An item\. word .*word…$/);
    assert.equal(fitSentences(["", null, "Alone."]), "Alone.");
  });
});
