import assert from "node:assert";
import { JSDOM } from "jsdom";
import { syncBreadcrumbTitle } from "../components/syncBreadcrumbTitle.mjs";

function freshDocument(title) {
  const dom = new JSDOM(`<!DOCTYPE html>
<html>
  <head><title>${title}</title></head>
  <body><div id="breadcrumb"></div></body>
</html>`);
  return dom.window.document;
}

const TITLE = "Trailhead 3-Season Jacket | Northfield Outfitters";

// --- stable variant: title stays in head ---
{
  const doc = freshDocument(TITLE);
  const breadcrumb = doc.getElementById("breadcrumb");

  syncBreadcrumbTitle(doc, breadcrumb, "stable", "fallback");

  assert.strictEqual(doc.head.querySelectorAll("title").length, 1, "stable: title stays in head");
  assert.strictEqual(doc.body.querySelectorAll("title").length, 0, "stable: no title in body");
  assert.strictEqual(breadcrumb.textContent, TITLE, "stable: breadcrumb mirrors title text");
  console.log("PASS  stable variant keeps <title> in <head>");
}

// --- refactored variant: reproduces the real bug ---
{
  const doc = freshDocument(TITLE);
  const breadcrumb = doc.getElementById("breadcrumb");

  syncBreadcrumbTitle(doc, breadcrumb, "refactored", "fallback");

  assert.strictEqual(doc.head.querySelectorAll("title").length, 0, "refactored: title removed from head");
  assert.strictEqual(doc.body.querySelectorAll("title").length, 1, "refactored: title now in body");
  assert.strictEqual(
    breadcrumb.querySelector("title").textContent,
    TITLE,
    "refactored: the relocated node is the real title, same text"
  );
  console.log("PASS  refactored variant reproduces the title-out-of-head bug");
}

console.log("\nAll assertions passed — this is the real component logic, not a re-typed copy.");
