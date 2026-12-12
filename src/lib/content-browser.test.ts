import assert from "node:assert/strict";
import { test } from "node:test";
import { cellText, flatten } from "./content-browser.ts";

const origin = "https://images.example.com";

test("cellText hides the image origin, also inside arrays and objects", () => {
  assert.equal(cellText(`${origin}/a.jpg`, origin), "[image origin]/a.jpg");
  const nested = cellText([`${origin}/a.jpg`, { src: `${origin}/b.jpg` }], origin);
  assert.ok(!nested.includes(origin));
});

test("cellText leaves text alone when no image origin is set", () => {
  assert.equal(cellText("plain", ""), "plain");
});

test("cellText shows dates as days and references as their id", () => {
  assert.equal(cellText(new Date("2026-12-13T10:00:00Z"), origin), "2026-12-13");
  assert.equal(cellText({ collection: "people", id: "ada" }, origin), "ada");
});

test("flatten dots nested objects and keeps references and arrays whole", () => {
  const ref = { collection: "people", id: "ada" };
  assert.deepEqual(flatten({ a: { b: 1 }, author: ref, tags: ["x"] }), {
    "a.b": 1,
    author: ref,
    tags: ["x"],
  });
});
