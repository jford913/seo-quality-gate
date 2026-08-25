/**
 * Quality gate: title tag placement
 * ----------------------------------
 * Loads the target page in a real browser, waits for hydration to settle,
 * then inspects the RENDERED DOM (not the server-sent HTML, not
 * document.title) to confirm exactly one <title> element exists and it
 * lives inside <head>.
 *
 * This intentionally checks post-hydration DOM structure because the
 * failure mode this catches (client-side JS relocating the title node)
 * is invisible in server-rendered source and invisible to document.title.
 *
 * Usage:
 *   node checks/title-in-head.js <url>
 *   node checks/title-in-head.js http://localhost:3311
 *
 * No ?variant query param is passed here on purpose — the gate tests
 * whatever the page renders by default, the same way a real crawler
 * would hit it. See DEFAULT_VARIANT in pages/index.js.
 *
 * Exit code 0 = pass, 1 = fail. Always writes the result card to
 * gate-result.json (in the repo root) so a later CI step can turn it
 * into a plain-English notification without re-running the check.
 */
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const url = process.argv[2] || "http://localhost:3311";
const TEMPLATE_NAME = "Product Detail Page template";
const OUTPUT_PATH = path.join(__dirname, "..", "gate-result.json");

function getCIContext() {
  const repo = process.env.GITHUB_REPOSITORY || null;
  const branch = process.env.GITHUB_HEAD_REF || process.env.GITHUB_REF_NAME || "local";

  let pr = null;
  if (process.env.GITHUB_EVENT_NAME === "pull_request" && process.env.GITHUB_EVENT_PATH) {
    try {
      const event = JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH, "utf8"));
      pr = event.pull_request ? event.pull_request.number : null;
    } catch {
      pr = null;
    }
  }

  return { repo, branch, pr };
}

function buildCard({ status, details }) {
  const ci = getCIContext();
  return {
    check: "title-tag-placement",
    what_broke:
      status === "fail"
        ? "Title tag detected outside <head> — search engines will not see this page's title if it ships."
        : null,
    where: {
      repo: ci.repo,
      branch: ci.branch,
      pr: ci.pr,
      template: TEMPLATE_NAME,
      url,
    },
    expected: "<head><title>...</title></head>",
    found: details.foundSummary,
    impact_if_merged:
      status === "fail"
        ? "Page indexes with a blank or fallback title, on every engine that crawls it."
        : null,
    status: status === "fail" ? "flagged" : "passed",
    timestamp: new Date().toISOString(),
  };
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();

  await page.goto(url, { waitUntil: "networkidle" });
  // Give any post-load client-side DOM mutations (like this bug) a moment
  // to run, since they're wired to the hero image's load event.
  await page.waitForTimeout(500);

  const result = await page.evaluate(() => {
    const inHead = document.head.querySelectorAll("title");
    const inBody = document.body.querySelectorAll("title");
    return {
      countInHead: inHead.length,
      countInBody: inBody.length,
      headText: inHead.length ? inHead[0].textContent : null,
      bodyText: inBody.length ? inBody[0].textContent : null,
    };
  });

  await browser.close();

  const pass = result.countInHead === 1 && result.countInBody === 0;

  const card = buildCard({
    status: pass ? "pass" : "fail",
    details: {
      foundSummary: pass
        ? "<head><title>...</title></head>"
        : `<body>...<title>...</title></body>  (found in head: ${result.countInHead}, found in body: ${result.countInBody})`,
    },
  });

  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(card, null, 2));
  console.log(JSON.stringify(card, null, 2));
  console.log(`\nWrote ${OUTPUT_PATH}`);
  process.exit(pass ? 0 : 1);
})();
