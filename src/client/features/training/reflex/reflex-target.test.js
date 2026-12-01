// What a player must see to play an exercise is painted. The aim trainer's target once lost its paint in a design pass
// (2026-12-01, "background: none"): the button was still there and could be clicked, but nobody could see it.
import assert from "node:assert/strict";
import { test } from "node:test";
import { clientStyles } from "../../../../testing/sources.js";

const css = clientStyles().replace(/\r\n/g, "\n");

/** The last `background` given to exactly `selector` (a rule whose selector list names it alone or among others). */
function lastBackground(selector) {
  let value = null;
  for (const [, selectors, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const named = selectors
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .split(",")
      .map(part => part.trim());
    if (!named.includes(selector)) {
      continue;
    }
    for (const [, background] of body.matchAll(/(?:^|;)\s*background:\s*([^;]+)/g)) {
      value = background.trim();
    }
  }
  return value;
}

test("the aim trainer's target is painted: a red and white bullseye that stands out from the dark arena", () => {
  const background = lastBackground(".rx-target");
  assert.ok(background, "the target has a background");
  assert.doesNotMatch(background, /^(none|transparent)$/, `the target is invisible: ${background}`);
  assert.match(background, /var\(--team-red\)/, "the target is red, like an enemy");
  assert.match(background, /#fff/, "with white rings");
});
