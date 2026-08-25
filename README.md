# SEO Quality Gate — demo

A working proof of concept for the talk "SEO Needs Quality Gates, Not
Audits." A small Next.js product page reproduces a real DOM regression, a
Playwright-based CI check catches it before merge, and a notification
step turns the failure into a plain-English Slack message.

## What's here

- **`pages/index.js`** — a product page template with a `DEFAULT_VARIANT`
  constant. Flipping it between `"stable"` and `"refactored"` is the
  one-line change that simulates a PR shipping the regression.
- **`components/HeroModule.js`** + **`components/syncBreadcrumbTitle.mjs`**
  — the CMS "hero" module. The `refactored` variant contains a real bug: a
  CLS fix that calls `appendChild(document.querySelector('title'))`
  instead of copying the title's text. `appendChild` on a node already in
  the document *moves* it — this physically relocates `<title>` out of
  `<head>` into the hero container in `<body>`. Standard, spec-accurate
  DOM behavior, not a simulated fault.
- **`checks/syncBreadcrumbTitle.test.mjs`** — a fast unit test (via jsdom)
  proving the real component logic reproduces the bug.
- **`checks/title-in-head.js`** — the actual quality gate. Loads the page
  in a real browser, waits for hydration, and asserts the rendered DOM
  (not the server HTML, not `document.title`) has exactly one `<title>`,
  inside `<head>`. Writes `gate-result.json` either way.
- **`checks/notify.js`** — reads `gate-result.json` and, only when the
  gate is `"flagged"`, builds the plain-English Slack notification. Posts
  to `SLACK_WEBHOOK_URL` if set; otherwise prints the message (dry run).
- **`.github/workflows/seo-quality-gate.yml`** — runs the whole thing on
  every PR: build, start, wait for ready, run the gate, upload the result,
  notify. No `?variant` query param is passed to the check — it tests
  whatever the PR's code renders by default.

## Running it locally

```bash
npm install
npm run dev            # starts on http://localhost:3311
```

Open the page and use the on-page toggle to switch between `stable` and
`refactored` for the recording — DevTools → Elements will show `<title>`
physically move from `<head>` to `<body>` when you switch.

To run the actual gate (requires `npx playwright install chromium` once):

```bash
node checks/title-in-head.js http://localhost:3311
node checks/notify.js
```

## Recording the CI failure for real

1. Open a PR that changes `DEFAULT_VARIANT` from `"stable"` to
   `"refactored"` in `pages/index.js` — that's the whole "regression."
2. The `SEO Quality Gate` check runs automatically and fails.
3. Download the `gate-result` artifact or watch the `Notify SEO on
   failure` step output — that's the Slack card.
4. Revert (or fix) the line, push again, watch the gate go green.

## Wiring it into branch protection

Once the workflow has run at least once on the repo, add **Title tag
placement** as a required status check under Settings → Branches → branch
protection rules for `main`. That's what actually blocks the merge — the
workflow alone only reports status.

## Configuring real Slack notifications

Add a repo secret named `SLACK_WEBHOOK_URL` (Settings → Secrets and
variables → Actions) pointing at an incoming webhook for whatever channel
your SEO lives in. Without it, `notify.js` prints the message instead of
sending it, so the workflow is safe to run as-is.
