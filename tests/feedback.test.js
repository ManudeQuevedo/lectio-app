import test from "node:test";
import assert from "node:assert/strict";
import { parseFeedbackKind, detectImageMime, normalizePageUrl, normalizeViewport, stripHtml } from "../lib/feedback.js";

test("feedback helpers validate kinds, magic bytes, URLs and viewports", () => {
  assert.equal(parseFeedbackKind("problem"), "problem");
  assert.equal(parseFeedbackKind("unknown"), null);
  assert.equal(detectImageMime(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0])), "image/png");
  assert.equal(detectImageMime(new Uint8Array([0xff, 0xd8, 0xff, 0xe0])), "image/jpeg");
  assert.equal(detectImageMime(new Uint8Array([1, 2, 3, 4])), null);
  assert.equal(normalizePageUrl("https://evil.test/foo?a=1#hash"), "/foo?a=1");
  assert.equal(normalizeViewport("1440x900"), "1440x900");
  assert.equal(normalizeViewport("bad"), null);
  assert.equal(stripHtml("<b>hola</b>"), "hola");
});
