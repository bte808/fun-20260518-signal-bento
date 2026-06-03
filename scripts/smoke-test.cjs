const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");

const root = path.resolve(__dirname, "..");
const requiredFiles = [
  "index.html",
  "styles.css",
  "app.js",
  "README.md",
  "assets/signal-bento-icon.svg"
];

for (const file of requiredFiles) {
  const fullPath = path.join(root, file);
  assert.ok(fs.existsSync(fullPath), `${file} is missing`);
  assert.ok(fs.statSync(fullPath).size > 80, `${file} looks empty`);
}

const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
assert.match(html, /<script src="app\.js" defer><\/script>/, "app script is not loaded");
assert.match(html, /id="board"/, "board mount is missing");
assert.match(html, /id="bestScore"/, "best score display is missing");
assert.match(html, /id="undoButton"/, "undo button is missing");
assert.match(html, /id="shareButton"/, "copy score button is missing");
assert.match(html, /aria-keyshortcuts="ArrowUp"/, "up turn shortcut is missing");
assert.match(html, /aria-keyshortcuts="Enter Space"/, "run shortcut is missing");
assert.match(html, /aria-keyshortcuts="Z"/, "undo shortcut is missing");
assert.match(html, /aria-keyshortcuts="C"/, "copy score shortcut is missing");
assert.doesNotMatch(html, /API_KEY|SECRET|TOKEN|gho_/i, "public HTML contains secret-like text");

const styles = fs.readFileSync(path.join(root, "styles.css"), "utf8");
assert.match(styles, /@media \(max-width: 860px\)/, "mobile layout media query is missing");
assert.match(styles, /\.share-output/, "share fallback styling is missing");

const {
  levels,
  simulateRoute,
  getKeyboardCommand,
  normalizeBestScores,
  recordBestScore,
  SIGNAL_BENTO_DEMO_URL,
  formatRouteTurns,
  formatScoreCard
} = require(path.join(root, "app.js"));
assert.equal(levels.length, 3, "expected three playable levels");
assert.deepEqual(
  getKeyboardCommand("ArrowLeft"),
  { type: "tool", value: "W" },
  "left arrow should select a left turn"
);
assert.deepEqual(
  getKeyboardCommand("Delete"),
  { type: "tool", value: "erase" },
  "delete should select erase mode"
);
assert.deepEqual(
  getKeyboardCommand(" "),
  { type: "action", value: "run" },
  "space should run the pulse"
);
assert.deepEqual(
  getKeyboardCommand("h"),
  { type: "action", value: "hint" },
  "h should trigger a hint"
);
assert.deepEqual(
  getKeyboardCommand("z"),
  { type: "action", value: "undo" },
  "z should undo the last turn"
);
assert.deepEqual(
  getKeyboardCommand("c"),
  { type: "action", value: "share" },
  "c should copy the score card"
);
assert.equal(getKeyboardCommand("x"), null, "unmapped keys should be ignored");
assert.deepEqual(
  normalizeBestScores([120, "45", -10, 99]),
  [120, 45, 0],
  "best score normalization should match the level count"
);
assert.deepEqual(
  recordBestScore([120, 45, 0], 1, 300),
  [120, 300, 0],
  "best score recording should only improve the active level"
);
assert.equal(
  formatRouteTurns({ "3,3": "W", "0,3": "S" }),
  "0,3 down; 3,3 left",
  "route turns should be sorted into a readable card"
);

const sampleScoreCard = formatScoreCard({
  level: levels[0],
  levelIndex: 0,
  score: 802,
  bestScore: 802,
  turnCount: 2,
  runCount: 1,
  hintCount: 0,
  placements: levels[0].solution
});
assert.match(sampleScoreCard, /Signal Bento score card/, "score card title is missing");
assert.match(sampleScoreCard, /Board: 1\. Lunch Line/, "score card board is missing");
assert.match(sampleScoreCard, /Score: 802 \(best 802\)/, "score card score is missing");
assert.match(sampleScoreCard, /Stats: 2 turns, 1 run, 0 hints/, "score card stats are missing");
assert.match(sampleScoreCard, /Route: 0,3 down; 3,3 left/, "score card route is missing");
assert.ok(
  sampleScoreCard.includes(`Demo: ${SIGNAL_BENTO_DEMO_URL}`),
  "score card demo URL is missing"
);

for (const level of levels) {
  const solved = simulateRoute(level, level.solution);
  assert.equal(solved.ok, true, `${level.name} solution should deliver`);
  assert.equal(
    solved.collected.length,
    level.goals.length,
    `${level.name} should collect every goal`
  );

  const empty = simulateRoute(level, {});
  assert.equal(typeof empty.reason, "string", `${level.name} empty route should produce feedback`);
  assert.ok(empty.path.length > 1, `${level.name} empty route should still animate`);
}

console.log("Signal Bento smoke test passed: files exist, levels solve, keyboard shortcuts work.");
