// Names as players type them (owner, 2026-12-01, SEO step 4): without the spaces ("lubu"), the number without its
// "No." ("luban 7"), with a letter wrong ("agudu"). The search of the site and the addresses of the hero pages find the
// hero all the same; nothing is made up, every form comes from the name itself or from a name the staff entered.
import assert from "node:assert/strict";
import { test } from "node:test";
import { compactName, nameKeys, typoDistance, searchEntries, closestName } from "./name-match.js";

test("a name is compared without case, accents, spaces or signs, in any alphabet", () => {
  assert.equal(compactName("Lu Bu"), "lubu");
  assert.equal(compactName("Luban No.7"), "lubanno7");
  assert.equal(compactName("Lí Bái"), "libai");
  assert.equal(compactName("Daji's"), "dajis");
  assert.equal(compactName("ルバン七号"), "ルバン七号");
  assert.equal(compactName("Люй Бу"), "люйбу");
});

test("the forms of a name: as written, and the number without its No.", () => {
  assert.deepEqual([...nameKeys(["Luban No.7"])].sort(), ["luban7", "lubanno7"]);
  assert.deepEqual([...nameKeys(["Lu Bu", "Lü Bu", ""])], ["lubu"]);
});

test("a typo is a letter wrong, missing, extra, or two letters swapped", () => {
  assert.equal(typoDistance("agudu", "agudo"), 1);
  assert.equal(typoDistance("agdo", "agudo"), 1);
  assert.equal(typoDistance("aguddo", "agudo"), 1);
  assert.equal(typoDistance("augdo", "agudo"), 1);
  assert.equal(typoDistance("zhugeliang", "zhugeliang"), 0);
  assert.equal(typoDistance("abcdef", "uvwxyz"), 6);
});

const ENTRIES = [
  { label: "Agudo", keys: nameKeys(["Agudo"]) },
  { label: "Lu Bu", keys: nameKeys(["Lu Bu"]) },
  { label: "Luban No.7", keys: nameKeys(["Luban No.7"]) },
  { label: "Arli", keys: nameKeys(["Arli"]) },
  { label: "Items", alt: "Objets" }
];
const labels = (query, entries = ENTRIES) =>
  searchEntries(entries, query).map(entry => entry.label);

test("the search finds a name typed without its spaces, or with its number alone", () => {
  assert.deepEqual(labels("lubu"), ["Lu Bu"]);
  assert.deepEqual(labels("luban 7"), ["Luban No.7"]);
  // typed with its space, the name written that way comes first; "lub" also begins Luban
  assert.deepEqual(labels("Lu B"), ["Lu Bu", "Luban No.7"]);
});

test("the search forgives one letter wrong from four letters typed, two from eight", () => {
  assert.deepEqual(labels("agudu"), ["Agudo"]);
  assert.deepEqual(labels("agu"), ["Agudo"]);
  assert.deepEqual(labels("agx"), []);
  const long = [{ label: "Zhuge Liang", keys: nameKeys(["Zhuge Liang"]) }];
  assert.deepEqual(labels("zhugelaing", long), ["Zhuge Liang"]);
  assert.deepEqual(labels("zugeliamg", long), ["Zhuge Liang"]);
});

test("what matches as typed comes before what matches with a typo", () => {
  const entries = [
    { label: "Arle", keys: nameKeys(["Arle"]) },
    { label: "Arli", keys: nameKeys(["Arli"]) }
  ];
  assert.deepEqual(labels("arli", entries), ["Arli", "Arle"]);
});

test("an entry without keys is found by its label and its other name, as before", () => {
  assert.deepEqual(labels("item"), ["Items"]);
  assert.deepEqual(labels("objets"), ["Items"]);
  assert.equal(searchEntries(ENTRIES, "").length, ENTRIES.length);
});

test("the closest name: the one hero a slightly wrong name can only mean", () => {
  const names = new Map([
    ["533", nameKeys(["Agudo"])],
    ["1", nameKeys(["Arli"])],
    ["2", nameKeys(["Arle"])],
    ["3", nameKeys(["Lu Bu"])]
  ]);
  assert.equal(closestName(names, "lubu"), "3");
  assert.equal(closestName(names, "agudu"), "533");
  assert.equal(closestName(names, "arlo"), null, "two heroes are one letter away: none is chosen");
  assert.equal(closestName(names, "abc"), null);
});
