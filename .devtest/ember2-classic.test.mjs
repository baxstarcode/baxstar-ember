// The way back must stay a true copy of Ember 1.0.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ORIGINAL_SHA256, BASE, TAB, sha, strip } from "../scripts/make-classic.mjs";
const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
test("classic/index.html is Ember 1.0 plus a base tag and a tab back", () => {
  const page = read("../classic/index.html");
  assert.ok(page.includes(BASE) && page.includes(TAB));
  assert.equal(sha(strip(page)), ORIGINAL_SHA256);
});
test("it is deployed", () => assert.match(read("../scripts/stage-pages.mjs"), /"classic\/index\.html"/));
