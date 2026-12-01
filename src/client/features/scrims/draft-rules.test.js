// The words of /scrims that search engines read (owner, 2026-12-01: the page must come up on "hok draft simulator"): how
// the three rules draft, the competitive order drawn from the real one, and the questions players type.
import assert from "node:assert/strict";
import { test } from "node:test";
import { draftRulesHtml } from "./draft-rules.js";
import { DRAFT_STEPS, PICK_ONLY_ORDER } from "../../../shared/draft-model.js";

const html = draftRulesHtml();

test("the block says how the HOK draft works, under its own heading", () => {
  assert.match(html, /<section class="card sc-guide[^"]*" aria-labelledby="guide-title">/);
  assert.match(html, /<h2 id="guide-title">How the HOK draft works<\/h2>/);
});

test("each of the three rules has its own heading and its own sentence", () => {
  for (const rule of ["Global Ban &amp; Pick", "Free For All", "Classic"]) {
    assert.match(html, new RegExp(`<h3>${rule}</h3><p>[^<]{40,}</p>`), rule);
  }
});

test("the drawing of the competitive order is the real one: 20 actions, side and kind of each in turn", () => {
  const steps = [
    ...html.matchAll(
      /<li class="sc-guide__step sc-guide__step--(blue|red) sc-guide__step--(ban|pick)"/g
    )
  ].map(match => `${match[1]} ${match[2]}`);
  assert.deepEqual(
    steps,
    DRAFT_STEPS.map(step => `${step.team} ${step.action}`)
  );
});

test("each action of the drawing is said in words too (a reader without colours, a search engine)", () => {
  assert.match(html, /<ol class="sc-guide__order" aria-label="[^"]+">/);
  assert.match(
    html,
    /<li class="sc-guide__step sc-guide__step--blue sc-guide__step--ban"><span>1<\/span><b>Blue<\/b> <i>Ban<\/i><\/li>/
  );
});

test("the pick order of the rules without bans is said as it is drafted", () => {
  assert.equal(PICK_ONLY_ORDER.join(" "), "blue red red blue blue red red blue blue red");
  assert.match(html, /1 Blue, 2 Red, 2 Blue, 2 Red, 2 Blue, 1 Red/);
});

test("the four questions players type, each answered", () => {
  const asked = [...html.matchAll(/<h3>([^<]+\?)<\/h3><p>[^<]{20,}<\/p>/g)].map(match => match[1]);
  assert.deepEqual(asked, [
    "Is the HOK draft simulator free?",
    "Do I need an account?",
    "Does it follow the competitive order?",
    "Can two teams draft online?"
  ]);
});
