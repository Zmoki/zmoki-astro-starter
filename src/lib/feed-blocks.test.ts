import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { test } from "node:test";
import { blocksToMarkdown, feedBlockNames } from "./feed-blocks.ts";

const lines = (mdx: string) =>
  blocksToMarkdown(mdx)
    .split("\n")
    .filter((line) => line.trim());

test("knows every block", () => {
  const files = readdirSync(new URL("../components/blocks/", import.meta.url));
  assert.deepEqual(
    feedBlockNames.toSorted(),
    files.map((file) => file.replace(".astro", "")).toSorted(),
  );
});

test("keeps a block's title and dedents its body", () => {
  assert.deepEqual(lines('<Callout type="tip">\n  Some **text**.\n</Callout>'), [
    "**Tip**",
    "Some **text**.",
  ]);
});

test("handles nested blocks, with no indentation left to read as code", () => {
  const mdx =
    '<Accordion level={4}>\n  <AccordionItem title="Why?" open>\n    Because.\n\n    - One\n      - Two\n  </AccordionItem>\n</Accordion>';
  assert.deepEqual(lines(mdx), ["**Why?**", "Because.", "- One", "  - Two"]);
});

test("writes a call to action and a source as links", () => {
  assert.deepEqual(lines('<CallToAction title="Try it" href="/blog/" action="Read" />'), [
    "**Try it**",
    "[Read](/blog/)",
  ]);
  assert.deepEqual(
    lines('<Stat value="200 ms" source="web.dev" href="https://web.dev/">Good INP.</Stat>'),
    ["**200 ms**", "Good INP.", "Source: [web.dev](https://web.dev/)"],
  );
});

test("leaves blocks shown as code alone", () => {
  const mdx = 'Write `<Callout>`.\n\n```mdx\n<Callout title="Hi">\n  Text\n</Callout>\n```\n';
  assert.equal(blocksToMarkdown(mdx), mdx);
});
