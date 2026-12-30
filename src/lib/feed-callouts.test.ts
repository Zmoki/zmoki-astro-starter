import assert from "node:assert/strict";
import { test } from "node:test";
import { calloutsToMarkdown } from "./feed-callouts.ts";

const lines = (mdx: string) =>
  calloutsToMarkdown(mdx)
    .split("\n")
    .filter((line) => line.trim());

test("a callout keeps its title, or its type's name", () => {
  assert.deepEqual(lines('<Callout type="tip">\n  Text.\n</Callout>'), ["**Tip**", "  Text."]);
  assert.deepEqual(lines("<Callout>Text.</Callout>"), ["**Note**", "Text."]);
  assert.deepEqual(lines('<Callout type="warning" title="INP > 200 ms">Text.</Callout>'), [
    "**INP > 200 ms**",
    "Text.",
  ]);
  assert.deepEqual(lines("<Callout title='Say \"hi\"'>Text.</Callout>"), ['**Say "hi"**', "Text."]);
});

test("a callout shown as code stays as written", () => {
  const mdx = 'Write `<Callout>`.\n\n```mdx\n<Callout title="Hi">\n  Text\n</Callout>\n```\n';
  assert.equal(calloutsToMarkdown(mdx), mdx);
});
