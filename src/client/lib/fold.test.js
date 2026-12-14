// A long list on a phone shows its first lines and a button (the popular drafts were 21,000 px tall). Every line stays in
// the page: a computer and the search engines see them all.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { foldAttributes, foldButton, unfold } from "./fold.js";

test("a short list has neither the mark nor the button", () => {
  assert.deepEqual(foldAttributes("short", 5, 5), { cls: "", data: "" });
  assert.equal(foldButton("short", 5, 5), "");
});

test("a long list is marked, and its button says how many lines there are", () => {
  assert.deepEqual(foldAttributes("long", 5, 20), { cls: " fold", data: ' data-fold="5"' });
  assert.match(foldButton("long", 5, 20), /data-unfold="long">Show all \(20\)</);
});

test("what was opened stays open when the page is drawn again, and the focus goes to the first new line", () => {
  const focused = [];
  const lines = Array.from({ length: 7 }, (_, index) => ({
    matches: () => true,
    focus: () => focused.push(index)
  }));
  const classes = new Set(["fold"]);
  const button = {
    dataset: { unfold: "kept" },
    previousElementSibling: {
      dataset: { fold: "5" },
      children: lines,
      classList: { remove: name => classes.delete(name) }
    },
    remove: () => focused.push("button removed")
  };
  unfold(button);
  assert.deepEqual([...classes], []);
  assert.deepEqual(focused, ["button removed", 5]);
  assert.deepEqual(foldAttributes("kept", 5, 7), { cls: "", data: "" });
  assert.equal(foldButton("kept", 5, 7), "");
});

test("the stylesheet knows every size the lists use, and no other is accepted", () => {
  const css = readFileSync(new URL("../styles/components/fold.css", import.meta.url), "utf8");
  for (const size of [5, 8, 20]) {
    assert.match(css, new RegExp(`data-fold="${size}"\\] > :nth-child\\(n \\+ ${size + 1}\\)`));
  }
  assert.throws(() => foldAttributes("odd", 7, 20), /fold: 7/);
});
