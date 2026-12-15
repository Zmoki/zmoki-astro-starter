import assert from "node:assert/strict";
import { test } from "node:test";
import { isoDuration, parseVideoUrl } from "./video.ts";

test("parseVideoUrl reads YouTube and Vimeo URL shapes", () => {
  const yt = { host: "youtube", id: "vfGGiFQbb7A" };
  assert.deepEqual(parseVideoUrl("https://www.youtube.com/watch?v=vfGGiFQbb7A&t=10"), yt);
  assert.deepEqual(parseVideoUrl("https://youtu.be/vfGGiFQbb7A"), yt);
  assert.deepEqual(parseVideoUrl("https://www.youtube.com/embed/vfGGiFQbb7A"), yt);
  assert.deepEqual(parseVideoUrl("https://www.youtube.com/shorts/vfGGiFQbb7A"), yt);
  assert.deepEqual(parseVideoUrl("https://vimeo.com/76979871"), { host: "vimeo", id: "76979871" });
  assert.deepEqual(parseVideoUrl("https://player.vimeo.com/video/76979871"), {
    host: "vimeo",
    id: "76979871",
  });
});

test("parseVideoUrl rejects other URLs", () => {
  assert.equal(parseVideoUrl("https://example.com/watch?v=x"), undefined);
  assert.equal(parseVideoUrl("https://www.youtube.com/"), undefined);
  assert.equal(parseVideoUrl("not a url"), undefined);
});

test("isoDuration", () => {
  assert.equal(isoDuration(62), "PT1M2S");
  assert.equal(isoDuration(3600), "PT1H");
  assert.equal(isoDuration(0), "PT0S");
  assert.equal(isoDuration(3725), "PT1H2M5S");
});
