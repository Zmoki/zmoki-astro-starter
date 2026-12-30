import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { componentGroups, componentsWithoutStories } from "./component-guide.ts";

const components = new URL("../../components/", import.meta.url);
const listed = componentGroups.flatMap((group) => group.components);
const storyId = (exportName: string) =>
  exportName.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();

test("the components page lists every component once", () => {
  const files = [components, new URL("blocks/", components)]
    .flatMap((dir) => readdirSync(dir))
    .filter((file) => file.endsWith(".astro"))
    .map((file) => file.replace(".astro", ""));
  const names = [
    ...listed.flatMap(({ name, parts = [] }) => [name, ...parts]),
    ...componentsWithoutStories.map(({ name }) => name),
  ];
  assert.deepEqual(names.sort(), files.sort());
});

test("each listed component links to a story that exists", () => {
  for (const { name, story } of listed) {
    const source = readFileSync(new URL(`./${name}.stories.ts`, import.meta.url), "utf8");
    const stories = [...source.matchAll(/^export const (\w+)/gm)].map((match) => storyId(match[1]));
    assert.match(source, new RegExp(`title: "Components/${name}"`));
    assert.ok(stories.includes(story), `${name} has no "${story}" story, only ${stories}`);
  }
});

test("components listed as having no story have none", () => {
  for (const { name } of componentsWithoutStories) {
    assert.ok(
      !existsSync(new URL(`./${name}.stories.ts`, import.meta.url)),
      `${name} has a story: move it up`,
    );
  }
});
