import assert from "node:assert/strict";
import { test } from "node:test";
import { blockId, headingTag, setTitleLevel, tabPanels } from "./blocks.ts";

test("headingTag takes 2 to 6, as a number or a string", () => {
  assert.equal(headingTag(3), "h3");
  assert.equal(headingTag("4"), "h4");
  assert.throws(() => headingTag(1 as never), /2 to 6/);
  assert.throws(() => headingTag("x" as never), /2 to 6/);
});

test("setTitleLevel turns titles into headings and leaves a nested block's alone", () => {
  assert.equal(
    setTitleLevel('<block-title class="a">T</block-title><h4>Nested</h4>', 3),
    '<h3 class="a">T</h3><h4>Nested</h4>',
  );
});

test("tabPanels links each panel to its tab and hides all but the first", () => {
  const { tabs, html } = tabPanels(
    '<block-tab data-label="npm">A</block-tab><block-tab data-label="a &#38; b">B</block-tab>',
    "tabs-1",
  );
  assert.deepEqual(
    tabs.map((tab) => tab.label),
    ["npm", "a &#38; b"],
  );
  assert.equal(
    html,
    '<div role="tabpanel" id="tabs-1-panel-1" aria-labelledby="tabs-1-tab-1" tabindex="0">A</div>' +
      '<div role="tabpanel" id="tabs-1-panel-2" aria-labelledby="tabs-1-tab-2" tabindex="0" hidden="until-found">B</div>',
  );
});

test("tabPanels reads the label among the attributes astro dev adds", () => {
  const { tabs } = tabPanels(
    '<block-tab data-label="npm" data-astro-source-file="/a.astro" data-astro-source-loc="1:2">A</block-tab>',
    "tabs-1",
  );
  assert.equal(tabs[0].label, "npm");
});

test("blockId counts per page", () => {
  const page = new Request("https://example.com/");
  assert.equal(blockId(page, "tabs"), "tabs-1");
  assert.equal(blockId(page, "tabs"), "tabs-2");
  assert.equal(blockId(new Request("https://example.com/b/"), "tabs"), "tabs-1");
});
