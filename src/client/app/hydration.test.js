// The page the server drew is reconciled with the first client render. The width of a bar travels as data-p and is
// written as --p through the style object (the content policy forbids style attributes): the reconciliation compares
// the attributes of both drawings, so it dropped that style and every bar of the page stayed empty (found on the live
// popular pages, 2026-12-14).
import assert from "node:assert/strict";
import { test } from "node:test";
import { installFakeDom } from "../../testing/fake-dom.js";

/** An element with what the reconciliation reads: attributes, children, a style object that lives in an attribute. */
function node(attributes = {}, children = []) {
  const held = new Map(Object.entries(attributes));
  const self = {
    nodeType: 1,
    nodeName: "I",
    childNodes: children,
    get attributes() {
      return [...held].map(([name, value]) => ({ name, value }));
    },
    hasAttribute: name => held.has(name),
    getAttribute: name => held.get(name) ?? null,
    setAttribute: (name, value) => held.set(name, value),
    removeAttribute: name => held.delete(name),
    get dataset() {
      return { p: held.get("data-p") };
    },
    style: {
      setProperty: (name, value) => held.set("style", `${name}: ${value};`)
    },
    matches: () => held.has("data-p"),
    isEqualNode: other =>
      JSON.stringify(self.attributes) === JSON.stringify(other.attributes) && !children.length,
    querySelectorAll: () =>
      children.flatMap(child => [
        ...(child.hasAttribute("data-p") ? [child] : []),
        ...child.querySelectorAll()
      ])
  };
  return self;
}

installFakeDom();
const { hydration } = await import("./hydration.js");

const morph = (page, next) => {
  document.createElement = () => ({ content: next });
  hydration.morph(page, "");
};

test("a bar the server drew keeps its width when the page is reconciled", () => {
  const bar = node({ "data-p": "44", style: "--p: 44;" });
  morph(
    node({}, [node({ class: "bar" }, [bar])]),
    node({}, [node({ class: "bar" }, [node({ "data-p": "44" })])])
  );
  assert.equal(bar.getAttribute("style"), "--p: 44;");
});

test("a bar whose value changed between the two drawings takes the new width", () => {
  const bar = node({ "data-p": "44", style: "--p: 44;" });
  morph(node({}, [bar]), node({}, [node({ "data-p": "67" })]));
  assert.equal(bar.getAttribute("style"), "--p: 67;");
});
