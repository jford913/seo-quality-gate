/**
 * notify.js
 * ---------
 * Turns the JSON card written by checks/title-in-head.js into a plain-
 * English Slack notification — the piece that closes the loop to SEO.
 *
 * A failed CI check is a developer-native signal: it means nothing to an
 * SEO who isn't in GitHub daily. This forks the same failure event into a
 * second notification wherever SEOs actually live.
 *
 * Usage:
 *   node checks/notify.js [path-to-gate-result.json]
 *
 * If SLACK_WEBHOOK_URL is set, posts the message there. Otherwise prints
 * the formatted message to the console (dry run) — useful for the demo
 * recording when you don't want to wire a live webhook.
 */
const fs = require("fs");
const path = require("path");

const resultPath = process.argv[2] || path.join(__dirname, "..", "gate-result.json");

if (!fs.existsSync(resultPath)) {
  console.error(`No gate result found at ${resultPath}. Run checks/title-in-head.js first.`);
  process.exit(1);
}

const card = JSON.parse(fs.readFileSync(resultPath, "utf8"));

if (card.status !== "flagged") {
  console.log(`Gate status is "${card.status}" — nothing to notify. (Only "flagged" results page an SEO.)`);
  process.exit(0);
}

function prLink() {
  if (card.where.repo && card.where.pr) {
    return `https://github.com/${card.where.repo}/pull/${card.where.pr}`;
  }
  return null;
}

function buildSlackPayload() {
  const link = prLink();
  const whereLine = [
    card.where.branch,
    card.where.pr ? `PR #${card.where.pr}` : null,
    card.where.template,
  ]
    .filter(Boolean)
    .join("  →  ");

  const blocks = [
    {
      type: "header",
      text: { type: "plain_text", text: "🚦 SEO Quality Gate Failed", emoji: true },
    },
    {
      type: "section",
      text: { type: "mrkdwn", text: `*What broke:*\n${card.what_broke}` },
    },
    {
      type: "section",
      text: { type: "mrkdwn", text: `*Where:*\n${whereLine}` },
    },
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: "```" + `expected:  ${card.expected}\nfound:     ${card.found}` + "```",
      },
    },
    {
      type: "section",
      text: { type: "mrkdwn", text: `*Impact if merged:*\n${card.impact_if_merged}` },
    },
    {
      type: "context",
      elements: [
        {
          type: "mrkdwn",
          text: `🔴 *Flagged — awaiting dev*${link ? `  ·  <${link}|View PR>` : ""}  ·  ${card.timestamp}`,
        },
      ],
    },
  ];

  return {
    text: `SEO Quality Gate Failed — ${card.where.template}`, // fallback for notification previews
    blocks,
  };
}

function printDryRun(payload) {
  console.log("=".repeat(60));
  console.log("[dry run — SLACK_WEBHOOK_URL not set, printing instead]");
  console.log("=".repeat(60));
  console.log(`SEO Quality Gate Failed  —  ${card.where.template}`);
  console.log("");
  console.log(`What broke:  ${card.what_broke}`);
  console.log(
    `Where:       ${[card.where.branch, card.where.pr ? `PR #${card.where.pr}` : null, card.where.template]
      .filter(Boolean)
      .join("  →  ")}`
  );
  console.log("");
  console.log(`  expected:  ${card.expected}`);
  console.log(`  found:     ${card.found}`);
  console.log("");
  console.log(`Impact if merged:  ${card.impact_if_merged}`);
  console.log("");
  console.log(`Status:  ● Flagged — awaiting dev`);
  const link = prLink();
  if (link) console.log(`PR:      ${link}`);
  console.log("=".repeat(60));
  console.log("\nFull Slack Block Kit payload:");
  console.log(JSON.stringify(payload, null, 2));
}

(async () => {
  const payload = buildSlackPayload();
  const webhook = process.env.SLACK_WEBHOOK_URL;

  if (!webhook) {
    printDryRun(payload);
    return;
  }

  try {
    const res = await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      console.error(`Slack webhook responded ${res.status} ${res.statusText}`);
      process.exit(1);
    }
    console.log("Notification posted to Slack.");
  } catch (err) {
    console.error("Failed to post to Slack webhook:", err.message);
    process.exit(1);
  }
})();
