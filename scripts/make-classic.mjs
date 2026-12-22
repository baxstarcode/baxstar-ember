#!/usr/bin/env node
/**
 * /classic/ is Ember 1.0 exactly as it was served before Ember 2.0, kept so Brady can go
 * back with one tap. This wrote classic/index.html once, from the saved original:
 *
 *   git show snapshot/ember-1.0-original:index.html | node scripts/make-classic.mjs
 *
 * Two things are added and nothing is changed: a <base> so its files still load from the
 * site root, and a small tab at the left edge that leads back to Ember 2.0. Taking both
 * out gives the original file byte for byte; .devtest/ember2-classic.test.mjs proves it.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
export const ORIGINAL_SHA256 = "c012d6d36141a8c1722c2ed7f9c6a4c5abf2f797c3854ea3deb7eb4b09a46dab";
export const BASE = '<base href="/"/>\n';
export const TAB = '<a href="/" id="ember-2-tab" aria-label="Open Ember 2.0" style="position:fixed;left:0;top:50%;z-index:2147483000;writing-mode:vertical-rl;padding:12px 3px;background:#ff7a3d;color:#1d0a02;font:700 12px/1.2 system-ui,sans-serif;border-radius:0 6px 6px 0;text-decoration:none">2.0</a>\n';
export const strip = (html) => html.replace(BASE, "").replace(TAB, "");
export const sha = (text) => createHash("sha256").update(text).digest("hex");

if (process.argv[1]?.endsWith("make-classic.mjs")) {
  const original = readFileSync(0, "utf8");
  if (!sha(original).startsWith(ORIGINAL_SHA256)) throw new Error("that is not the saved Ember 1.0 page");
  const at = original.lastIndexOf("</body>");
  const page = (original.slice(0, at) + TAB + original.slice(at)).replace("<head>\n", () => "<head>\n" + BASE);
  if (strip(page) !== original) throw new Error("the kept copy would differ from the original");
  writeFileSync(new URL("../classic/index.html", import.meta.url), page);
  console.log(`classic/index.html written, ${page.length} characters`);
}
