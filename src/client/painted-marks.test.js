// What a person must see to use a page is painted. A design pass (2026-12-01, unslop) replaced several drawings with
// "background: none": the aim trainer's target was still there and could be clicked, but nobody could see it, and the
// dot of a ticked choice, the default avatar's disc and the colours of the simulation's buttons went with it.
// Decoration may go; these may not.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { clientStyles } from "../testing/sources.js";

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

const painted = selector => {
  const background = lastBackground(selector);
  assert.ok(background, `${selector} has a background`);
  assert.doesNotMatch(
    background,
    /^(none|transparent)$/,
    `${selector} is not painted: ${background}`
  );
  return background;
};

describe("what must be seen is painted", () => {
  test("the aim trainer's target: a red and white bullseye that stands out from the dark arena", () => {
    const background = painted(".rx-target");
    assert.match(background, /var\(--team-red\)/, "the target is red, like an enemy");
    assert.match(background, /#fff/, "with white rings");
  });

  test("a ticked choice shows its dot (settings, the options of a new series)", () => {
    painted(".st-choice input:checked + .st-choice__box .st-choice__dot");
    painted('.sc-control[aria-pressed="true"]::before');
  });

  test("the default avatar is the mark on its blue disc", () => {
    painted(".pt.avatar");
  });

  test("the simulation's buttons and the Healing Dew keep their colour (each button is told apart by it)", () => {
    for (const selector of [
      ".sim-dew",
      ".sim-portal__go",
      ".sim-game--play .sim-aim--attack",
      ".sim-game--play .sim-aim:active",
      ".sim-game--play .sim-aim--attack:active",
      ".sim-game--play .sim-home--recall",
      ".sim-game--play .sim-home--recover",
      ".sim-game--play .sim-spell",
      ".sim-game--play .sim-call",
      ".sim-game--play .sim-stick__knob",
      ".sim-game--play .sim-stick.is-held .sim-stick__knob",
      ".sim-game--play .sim-hud__button"
    ]) {
      painted(selector);
    }
  });
});
