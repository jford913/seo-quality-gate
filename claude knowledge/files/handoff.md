# SearchSEOul 2026 Talk — Project Handoff

**Talk title:** "SEO Needs Quality Gates, Not Audits: Engineering SEO Into the Dev Pipeline"
**Format:** 30-minute session (~26-28 min + 4-5 min Q&A)
**Speaker:** Marketing & Growth Consultant — web, conversion & technical SEO

This doc exists so a new chat has everything it needs without replaying the
full build history. Two deliverables: an 18-slide deck, and a small working
code demo that the deck's POC section references.

---

## 1. The deck

**File:** `seo-quality-gates.pptx` (attach the latest copy to the project)

### Structure (18 slides)
1. Title
2. The story — a fix that worked, a site that didn't (4 numbered beats + before/after terminal)
3. Punchline bridge — "The code was correct. The DOM was broken."
4. This isn't a Google problem (universal crawler contract)
5. Audit vs. Quality Gate (comparison + center pipeline visual)
6. Borrowed From Software Engineering (3-card mechanism breakdown)
7. Small Fix. Big Break. (frame for the 4 failure-point deep dives)
8. Failure point 1/4 — Title Tag Placement
9. Failure point 2/4 — Layout Shift Isn't Just a UX Metric
10. Failure point 3/4 — Schema Markup
11. Failure point 4/4 — Canonical Tags & Meta Robots
12. POC intro — recording placeholder frame
13. Notification card (static) — "The Gate Doesn't Just Block the Dev"
14. Notification card (AI-enhanced) — "Same Card, With a Diagnosis Attached"
15. The Gate That Learns Over Time (compounding/flywheel layer)
16. The Tool Landscape (reference table — meant to be screenshotted)
17. What to Do Monday (close/CTA by org size)
18. Q&A

### Design system (locked in after iteration — don't regenerate from scratch)
- **Palette:** monochrome base — `INK #0A0A0A`, `PAPER #FAFAF8`, `GRAY #6B6B6B`
  (on paper) / `GRAY_DARK #9A9A9A` (on ink). **One accent color: navy blue
  `#1F4E9C`**, used sparingly and consistently (never a rainbow of
  per-slide colors).
- **Terminal/code panels are the one exception**: they keep rounded
  corners (`rectRadius: 0.08`) and their own internal functional coloring
  — red/amber/green traffic dots, and red-for-broken/green-for-correct
  diff highlighting inside code. That's a real convention (git diff,
  macOS window chrome), not decoration, and stays untouched by the
  monochrome rule.
- **Everything else is flat**: sharp corners, no drop shadows, light-grey
  hairline borders (`#D8D5CE`, ~0.75pt) instead of heavy black outlines.
- **No circle-icon badges** except numbered markers (story beats on
  slide 2, failure-point numbers on slide 7), which are circles by
  request. Other markers (bullets, "!", "?", play button) are squares.
- **Typography:** Arial Black for headings, Arial for body, Consolas for
  code.
- **Headers:** eyebrow (small caps, gray) + bold title. No decorative
  square/marker in front of the eyebrow — that was tried and explicitly
  removed.
- Slides 7, 12, 17 went through a background back-and-forth: dark ink →
  navy blue → **back to white/paper**, now in full light-mode styling
  consistent with the rest of the deck. Slide 12's recording-placeholder
  frame stays dark intentionally (reads as an actual screen).
- Build script lives at `/home/claude/deck/build.js` in this session's
  sandbox (pptxgenjs). If continuing in a new chat/project without
  filesystem continuity, the compiled `.pptx` is the source of truth —
  re-derive structure from it rather than assuming the script persists.

### Known placeholder
- **Slide 12** has a placeholder recording frame ("SCREEN RECORDING —
  insert here"). Once the demo repo (below) is pushed and recorded, this
  is where the actual video/GIF goes, and the repo URL should replace any
  placeholder link on this slide and on slide 17's close.

---

## 2. The code demo

**File:** `seo-gate-demo.tar.gz` (attach to the project, or push to GitHub
first and just link the repo)

### What it is
A real, working Next.js app that reproduces a genuine DOM regression, plus
a CI pipeline that catches it and notifies on failure. Built for
recording, not for a live demo.

### The bug (accurate, not simulated)
A CMS "Hero" module ships a CLS fix that, after the hero image loads, runs
`heroContainer.appendChild(document.querySelector('title'))` intending to
mirror the title into a breadcrumb. `appendChild` on a node **already in
the document moves it** rather than copying it — standard DOM/browser
behavior. This physically relocates the real `<title>` element out of
`<head>` into the hero container in `<body>`. Verified with jsdom
(`checks/syncBreadcrumbTitle.test.mjs`) and via a real Next.js dev server
render (SSR `<head>` confirmed correct pre-hydration).

### Structure
- `pages/index.js` — product page. Has a `DEFAULT_VARIANT` constant
  (`"stable"` or `"refactored"`) — flipping this one line *is* the
  simulated "PR that ships the regression." Also has an on-page toggle
  (uses a `?variant=` query param) for live DevTools inspection during
  the recording, independent of the CI default.
- `components/HeroModule.js` + `components/syncBreadcrumbTitle.mjs` — the
  component and the isolated, testable bug logic.
- `checks/title-in-head.js` — Playwright-based quality gate. Loads the
  page in a real browser, waits for hydration, asserts exactly one
  `<title>` exists and it's inside `<head>` (checks the **rendered DOM**,
  not `document.title`, which stays readable even after the bug — that's
  why a dev checking the console wouldn't catch this). Writes
  `gate-result.json` either way (pass or fail).
- `checks/notify.js` — reads `gate-result.json`, no-ops on a pass, and on
  a `"flagged"` result builds a plain-English Slack Block Kit message
  matching the deck's notification-card slides (What broke / Where /
  expected-vs-found / Impact / Status). Posts to `SLACK_WEBHOOK_URL` if
  set as a repo secret; otherwise dry-run prints the formatted message —
  safe to leave on with no webhook configured.
- `.github/workflows/seo-quality-gate.yml` — runs on every PR: checkout →
  install → Playwright browser install → `npm run build` → `next start`
  → wait for the server to respond → run the gate against the **default**
  render (no query param, so it tests exactly what the PR ships) →
  upload `gate-result.json` as an artifact → run the notify step
  regardless of pass/fail.
- `README.md` in the repo has full setup/run/record instructions —
  treat that as the canonical reference, this doc just summarizes it.

### Status as of handoff
- ✅ App scaffolded, builds cleanly (`npm run build` verified), starts in
  production mode, SSR title confirmed correct in `<head>`.
- ✅ Bug mechanism verified two ways: jsdom unit test, and manual DOM
  inspection logic.
- ✅ `notify.js` tested against both a sample failing and sample passing
  `gate-result.json` — correct behavior both times (dry-run prints on
  fail, silent no-op on pass).
- ✅ Git repo initialized locally, one commit, `main` branch, tarball
  built and verified to extract cleanly with history intact.
- ⚠️ **Never actually run**: the real Playwright browser check
  (`checks/title-in-head.js`) and the GitHub Actions workflow itself.
  Both are code-complete and reviewed, but the sandbox this was built in
  blocks downloading the Playwright/Chromium binary, so this couldn't be
  executed end-to-end. **This is the first thing to verify** once the
  repo is pushed somewhere with normal network access.
- ⬜ Not built: the AI-diagnosis layer (slide 14's "87% confidence" root
  cause suggestion) and the "Gate That Learns Over Time" digest (slide
  15) are conceptual/deck-only — no code behind them. Only mentioned here
  in case the recording or a follow-up wants to build them out too.

### Next steps (in order)
1. Push the repo to GitHub (`git remote add origin ... && git push -u
   origin main`).
2. Confirm the Actions workflow actually runs and passes on the
   `stable` default.
3. Open a throwaway PR flipping `DEFAULT_VARIANT` to `"refactored"` —
   confirm the gate fails and the notify step fires.
4. Set up a real Slack incoming webhook, add it as the `SLACK_WEBHOOK_URL`
   repo secret, re-run to confirm a real message lands in Slack (not just
   the dry-run print).
5. Record the pipeline run following the runbook below.
6. Drop the real repo URL into slide 12 and slide 17 in place of any
   placeholder.

---

## 3. Recording runbook

Pre-recorded, not live. Suggested cuts (matches slide 12's speaker notes):

| Beat | What's on screen | ~Time |
|---|---|---|
| 1 | PR opened — diff view showing the one-line `DEFAULT_VARIANT` change | 30s |
| 2 | Actions tab, gate running, then failing — click in, show the DOM assertion failure | 60s |
| 3 | Cut to Slack — the notification card lands in the channel | 60s |
| 4 | Revert the line, push, gate goes green — PR unblocks | 60s |
| 5 | Contrast cut: a normal passing PR, gate is just a quiet green check | 30s |

Record beats 2–4 as separate short clips rather than one continuous take
(waiting on live CI is dead air, harder to edit). Keep the terminal/browser
theme dark and monospace to match the deck's code panels visually.

---

## 4. Open questions / decisions still pending
- Real repo URL — not yet created. Needed for slides 12 and 17.
- Whether to build the AI-diagnosis and gate-learning features for real,
  or leave them as deck-only concepts (currently the latter).
- Whether the recording will show the toggle button (fast, visual, easy)
  or the actual PR-diff flow (slower, more "real") for the DOM
  before/after moment in beat 1/2.
