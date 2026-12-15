import assert from "node:assert/strict";
import { test } from "node:test";
import { assetHref, documentHref, readDocuments, storeUrl } from "./documents.ts";

const valid = { title: "A", file: "a.pdf", year: 2026 };

test("readDocuments returns valid records with legacy paths", () => {
  const errors: string[] = [];
  const records = readDocuments({ a: { ...valid, legacy: ["/wp-content/uploads/a.pdf"] } }, errors);
  assert.deepEqual(errors, []);
  assert.deepEqual(records, [{ id: "a", ...valid, legacy: ["/wp-content/uploads/a.pdf"] }]);
});

test("readDocuments reports missing fields, bad ids and URLs as keys", () => {
  const errors: string[] = [];
  const records = readDocuments(
    { "Bad Id": valid, b: { file: "https://store/b.pdf" }, c: { ...valid, legacy: "x" } },
    errors,
  );
  assert.equal(records.length, 0);
  const text = errors.join("\n");
  for (const part of [
    "Bad Id: id must be",
    'b: missing "title"',
    'b: missing "year"',
    "not a URL",
    '"legacy" must be',
  ]) {
    assert.ok(text.includes(part), `expected "${part}" in:\n${text}`);
  }
});

test("readDocuments rejects a legacy path with a space", () => {
  const errors: string[] = [];
  readDocuments({ a: { ...valid, legacy: ["/wp-content/uploads/My File.pdf"] } }, errors);
  assert.match(errors.join("\n"), /spaces as %20/);
});

test("readDocuments reports a legacy path listed twice", () => {
  const errors: string[] = [];
  readDocuments(
    { a: { ...valid, legacy: ["/old.pdf"] }, b: { ...valid, legacy: ["/old.pdf"] } },
    errors,
  );
  assert.match(errors.join("\n"), /legacy path \/old\.pdf is already listed under a/);
});

test("URLs: the site path, the store URL with encoded segments, asset hrefs", () => {
  assert.equal(documentHref("a"), "/documents/a.pdf");
  assert.equal(
    storeUrl("https://s.example/docs/", "/2024/My File.pdf"),
    "https://s.example/docs/2024/My%20File.pdf",
  );
  assert.equal(assetHref({ document: { id: "a" } }), "/documents/a.pdf");
  assert.equal(assetHref({ url: "https://example.com/x" }), "https://example.com/x");
});
