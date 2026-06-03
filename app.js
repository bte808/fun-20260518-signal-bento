const DIRECTIONS = {
  N: { row: -1, col: 0, glyph: "↑", name: "up" },
  E: { row: 0, col: 1, glyph: "→", name: "right" },
  S: { row: 1, col: 0, glyph: "↓", name: "down" },
  W: { row: 0, col: -1, glyph: "←", name: "left" }
};

const BEST_SCORE_STORAGE_KEY = "signal-bento-best-scores-v1";
const SIGNAL_BENTO_DEMO_URL = "https://bte808.github.io/fun-20260518-signal-bento/";

const KEYBOARD_TOOL_MAP = {
  ArrowUp: "N",
  ArrowRight: "E",
  ArrowDown: "S",
  ArrowLeft: "W",
  Backspace: "erase",
  Delete: "erase"
};

const KEYBOARD_ACTION_MAP = {
  Enter: "run",
  " ": "run",
  h: "hint",
  H: "hint",
  r: "reset",
  R: "reset",
  z: "undo",
  Z: "undo",
  c: "share",
  C: "share",
  n: "next",
  N: "next"
};

const levels = [
  {
    name: "Lunch Line",
    size: 6,
    start: { row: 0, col: 0, dir: "E" },
    gate: { row: 3, col: 1 },
    goals: [
      { row: 0, col: 3, label: "Rice" },
      { row: 3, col: 3, label: "Tea" }
    ],
    blocks: [
      { row: 1, col: 1 },
      { row: 2, col: 1 },
      { row: 4, col: 3 }
    ],
    solution: {
      "0,3": "S",
      "3,3": "W"
    }
  },
  {
    name: "Night Market",
    size: 6,
    start: { row: 5, col: 0, dir: "E" },
    gate: { row: 2, col: 1 },
    goals: [
      { row: 5, col: 4, label: "Dumpling" },
      { row: 2, col: 4, label: "Steam" }
    ],
    blocks: [
      { row: 4, col: 2 },
      { row: 3, col: 2 },
      { row: 1, col: 3 },
      { row: 1, col: 4 }
    ],
    solution: {
      "5,4": "N",
      "2,4": "W"
    }
  },
  {
    name: "Rooftop Run",
    size: 6,
    start: { row: 0, col: 5, dir: "W" },
    gate: { row: 2, col: 5 },
    goals: [
      { row: 0, col: 2, label: "Lantern" },
      { row: 4, col: 2, label: "Noodle" },
      { row: 4, col: 5, label: "Bell" }
    ],
    blocks: [
      { row: 1, col: 1 },
      { row: 2, col: 1 },
      { row: 2, col: 3 },
      { row: 3, col: 3 }
    ],
    solution: {
      "0,2": "S",
      "4,2": "E",
      "4,5": "N"
    }
  }
];

function keyOf(row, col) {
  return `${row},${col}`;
}

function sameCell(a, b) {
  return a.row === b.row && a.col === b.col;
}

function makeCellSet(cells) {
  return new Set(cells.map((cell) => keyOf(cell.row, cell.col)));
}

function isInside(level, row, col) {
  return row >= 0 && col >= 0 && row < level.size && col < level.size;
}

function simulateRoute(level, placements = {}) {
  const blockSet = makeCellSet(level.blocks);
  const goalSet = makeCellSet(level.goals);
  const gateKey = keyOf(level.gate.row, level.gate.col);
  const collected = new Set();
  const seenStates = new Set();
  const path = [];
  let row = level.start.row;
  let col = level.start.col;
  let direction = level.start.dir;
  const maxSteps = level.size * level.size * 3;

  for (let step = 0; step < maxSteps; step += 1) {
    const cellKey = keyOf(row, col);
    path.push({ row, col, key: cellKey });

    if (goalSet.has(cellKey)) {
      collected.add(cellKey);
    }

    if (cellKey === gateKey) {
      return {
        ok: collected.size === goalSet.size,
        reason: collected.size === goalSet.size ? "delivered" : "missing",
        path,
        collected: [...collected],
        missing: [...goalSet].filter((key) => !collected.has(key))
      };
    }

    if (placements[cellKey] && DIRECTIONS[placements[cellKey]]) {
      direction = placements[cellKey];
    }

    const stateKey = `${cellKey}:${direction}`;
    if (seenStates.has(stateKey)) {
      return {
        ok: false,
        reason: "loop",
        path,
        collected: [...collected],
        missing: [...goalSet].filter((key) => !collected.has(key))
      };
    }
    seenStates.add(stateKey);

    const vector = DIRECTIONS[direction];
    const nextRow = row + vector.row;
    const nextCol = col + vector.col;
    const nextKey = keyOf(nextRow, nextCol);

    if (!isInside(level, nextRow, nextCol)) {
      return {
        ok: false,
        reason: "offboard",
        path,
        collected: [...collected],
        missing: [...goalSet].filter((key) => !collected.has(key))
      };
    }

    if (blockSet.has(nextKey)) {
      return {
        ok: false,
        reason: "block",
        path,
        collected: [...collected],
        missing: [...goalSet].filter((key) => !collected.has(key)),
        crash: nextKey
      };
    }

    row = nextRow;
    col = nextCol;
  }

  return {
    ok: false,
    reason: "tired",
    path,
    collected: [...collected],
    missing: [...goalSet].filter((key) => !collected.has(key))
  };
}

function normalizeBestScores(scores = []) {
  const list = Array.isArray(scores) ? scores : [];
  return levels.map((_, index) => Math.max(0, Number(list[index]) || 0));
}

function recordBestScore(scores, levelIndex, score) {
  const nextScores = normalizeBestScores(scores);
  nextScores[levelIndex] = Math.max(nextScores[levelIndex], Math.max(0, Number(score) || 0));
  return nextScores;
}

function formatScore(value) {
  return String(Math.max(0, value)).padStart(3, "0");
}

function formatCount(value, singular, plural = `${singular}s`) {
  const count = Math.max(0, Number(value) || 0);
  return `${count} ${count === 1 ? singular : plural}`;
}

function formatRouteTurns(placements = {}) {
  const entries = Object.entries(placements)
    .filter(([, direction]) => DIRECTIONS[direction])
    .sort(([a], [b]) => {
      const [aRow, aCol] = a.split(",").map(Number);
      const [bRow, bCol] = b.split(",").map(Number);
      return aRow - bRow || aCol - bCol;
    });

  if (entries.length === 0) {
    return "no custom turns";
  }

  return entries
    .map(([cellKey, direction]) => `${cellKey} ${DIRECTIONS[direction].name}`)
    .join("; ");
}

function formatScoreCard({
  level,
  levelIndex,
  score,
  bestScore,
  turnCount,
  runCount,
  hintCount,
  placements,
  url = SIGNAL_BENTO_DEMO_URL
}) {
  return [
    "Signal Bento score card",
    `Board: ${levelIndex + 1}. ${level.name}`,
    `Score: ${formatScore(score)} (best ${formatScore(bestScore)})`,
    `Stats: ${formatCount(turnCount, "turn")}, ${formatCount(runCount, "run")}, ${formatCount(hintCount, "hint")}`,
    `Route: ${formatRouteTurns(placements)}`,
    `Demo: ${url}`
  ].join("\n");
}

function getKeyboardCommand(key) {
  if (KEYBOARD_TOOL_MAP[key]) {
    return { type: "tool", value: KEYBOARD_TOOL_MAP[key] };
  }
  if (KEYBOARD_ACTION_MAP[key]) {
    return { type: "action", value: KEYBOARD_ACTION_MAP[key] };
  }
  return null;
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    DIRECTIONS,
    KEYBOARD_ACTION_MAP,
    KEYBOARD_TOOL_MAP,
    levels,
    simulateRoute,
    getKeyboardCommand,
    keyOf,
    normalizeBestScores,
    recordBestScore,
    SIGNAL_BENTO_DEMO_URL,
    formatRouteTurns,
    formatScoreCard
  };
}

if (typeof document !== "undefined") {
  function loadBestScores() {
    try {
      return normalizeBestScores(JSON.parse(window.localStorage.getItem(BEST_SCORE_STORAGE_KEY)));
    } catch {
      return normalizeBestScores();
    }
  }

  function saveBestScores(scores) {
    try {
      window.localStorage.setItem(BEST_SCORE_STORAGE_KEY, JSON.stringify(scores));
    } catch {
      // Private browsing or locked-down embeds can reject localStorage writes.
    }
  }

  const state = {
    levelIndex: 0,
    selectedTool: "E",
    placements: {},
    running: false,
    runs: 0,
    hints: 0,
    score: 0,
    history: [],
    lastScoreCard: "",
    shareFallbackVisible: false,
    bestScores: loadBestScores(),
    pulseKey: "",
    pathKeys: new Set(),
    collectedKeys: new Set(),
    message: "Place a turn, run the pulse, deliver every bowl."
  };

  const board = document.querySelector("#board");
  const levelTabs = document.querySelector("#levelTabs");
  const toolButtons = [...document.querySelectorAll("[data-tool]")];
  const runButton = document.querySelector("#runButton");
  const undoButton = document.querySelector("#undoButton");
  const resetButton = document.querySelector("#resetButton");
  const hintButton = document.querySelector("#hintButton");
  const nextButton = document.querySelector("#nextButton");
  const shareButton = document.querySelector("#shareButton");
  const shareOutputWrap = document.querySelector("#shareOutputWrap");
  const shareOutput = document.querySelector("#shareOutput");
  const statusLine = document.querySelector("#statusLine");
  const scorePill = document.querySelector("#scorePill");
  const recipeList = document.querySelector("#recipeList");
  const turnCount = document.querySelector("#turnCount");
  const runCount = document.querySelector("#runCount");
  const hintCount = document.querySelector("#hintCount");
  const bestScore = document.querySelector("#bestScore");

  function currentLevel() {
    return levels[state.levelIndex];
  }

  function cellKind(level, row, col) {
    if (sameCell(level.start, { row, col })) return "start";
    if (sameCell(level.gate, { row, col })) return "gate";
    if (level.blocks.some((cell) => sameCell(cell, { row, col }))) return "block";
    if (level.goals.some((cell) => sameCell(cell, { row, col }))) return "goal";
    return "open";
  }

  function canPlace(level, row, col) {
    const kind = cellKind(level, row, col);
    return kind !== "start" && kind !== "gate" && kind !== "block";
  }

  function calculateScore(result) {
    const turnCost = Object.keys(state.placements).length * 11;
    const pathCost = result.path.length * 4;
    const runCost = state.runs * 35;
    const hintCost = state.hints * 90;
    const base = result.ok ? 900 : result.collected.length * 100;
    return Math.max(0, base - turnCost - pathCost - runCost - hintCost);
  }

  function describeOutcome(result) {
    if (result.ok) {
      return "Packed cleanly. Next board is ready.";
    }
    if (result.reason === "missing") {
      return "The gate opened, but a bowl was missed.";
    }
    if (result.reason === "block") {
      return "The pulse bumped into a blocked counter.";
    }
    if (result.reason === "offboard") {
      return "The pulse left the tray.";
    }
    if (result.reason === "loop") {
      return "The pulse is looping. Flip one turn.";
    }
    return "The pulse ran out of energy.";
  }

  function resetBoard(keepLevel = true) {
    state.placements = {};
    state.running = false;
    state.runs = 0;
    state.hints = 0;
    state.score = 0;
    state.history = [];
    state.lastScoreCard = "";
    state.shareFallbackVisible = false;
    state.pulseKey = "";
    state.pathKeys = new Set();
    state.collectedKeys = new Set();
    state.message = keepLevel
      ? "Place a turn, run the pulse, deliver every bowl."
      : "Fresh board loaded.";
    render();
  }

  function selectLevel(index) {
    state.levelIndex = index;
    resetBoard(false);
  }

  function rememberTurnChange(cellKey, previousTurn, nextTurn) {
    if (previousTurn === nextTurn) return false;
    state.history.push({ cellKey, previousTurn, nextTurn });
    return true;
  }

  function clearRouteFeedback() {
    state.pathKeys = new Set();
    state.collectedKeys = new Set();
    state.pulseKey = "";
    state.lastScoreCard = "";
    state.shareFallbackVisible = false;
  }

  function placeTurn(row, col) {
    if (state.running) return;
    const level = currentLevel();
    if (!canPlace(level, row, col)) {
      state.message = "That tile is fixed.";
      render();
      return;
    }

    const cellKey = keyOf(row, col);
    const previousTurn = state.placements[cellKey] || null;
    if (state.selectedTool === "erase") {
      if (!previousTurn) {
        state.message = "That tile has no turn to erase.";
        render();
        return;
      }
      delete state.placements[cellKey];
      rememberTurnChange(cellKey, previousTurn, null);
      state.message = "Turn erased.";
    } else {
      if (previousTurn === state.selectedTool) {
        state.message = `That tile already turns ${DIRECTIONS[state.selectedTool].name}.`;
        render();
        return;
      }
      state.placements[cellKey] = state.selectedTool;
      rememberTurnChange(cellKey, previousTurn, state.selectedTool);
      state.message = `Placed ${DIRECTIONS[state.selectedTool].name}.`;
    }
    clearRouteFeedback();
    render();
  }

  function describeTool(tool) {
    return tool === "erase" ? "erase mode" : `${DIRECTIONS[tool].name} turn`;
  }

  function selectTool(tool) {
    if (state.running) return;
    state.selectedTool = tool;
    state.message = `Selected ${describeTool(tool)}.`;
    renderTools();
    renderStats();
  }

  function dropHint() {
    if (state.running) return;
    const level = currentLevel();
    const missingEntry = Object.entries(level.solution).find(
      ([cellKey, direction]) => state.placements[cellKey] !== direction
    );

    if (!missingEntry) {
      state.message = "Every planned turn is already in place.";
      render();
      return;
    }

    const [cellKey, direction] = missingEntry;
    const previousTurn = state.placements[cellKey] || null;
    state.placements[cellKey] = direction;
    rememberTurnChange(cellKey, previousTurn, direction);
    state.hints += 1;
    state.message = `Hint placed ${DIRECTIONS[direction].glyph} at ${cellKey}.`;
    clearRouteFeedback();
    render();
  }

  function undoLastTurn() {
    if (state.running) return;
    const lastChange = state.history.pop();
    if (!lastChange) {
      state.message = "No turn to undo yet.";
      renderStats();
      return;
    }

    if (lastChange.previousTurn) {
      state.placements[lastChange.cellKey] = lastChange.previousTurn;
    } else {
      delete state.placements[lastChange.cellKey];
    }
    clearRouteFeedback();
    state.message = `Undid ${lastChange.cellKey}.`;
    render();
  }

  function runPulse() {
    if (state.running) return;
    state.running = true;
    state.runs += 1;
    state.lastScoreCard = "";
    state.shareFallbackVisible = false;
    state.pathKeys = new Set();
    state.collectedKeys = new Set();
    const result = simulateRoute(currentLevel(), state.placements);
    const path = result.path;
    let index = 0;

    function step() {
      if (index < path.length) {
        const cellKey = path[index].key;
        state.pulseKey = cellKey;
        state.pathKeys.add(cellKey);
        if (currentLevel().goals.some((goal) => keyOf(goal.row, goal.col) === cellKey)) {
          state.collectedKeys.add(cellKey);
        }
        render();
        index += 1;
        window.setTimeout(step, 130);
        return;
      }

      state.running = false;
      state.pulseKey = "";
      state.collectedKeys = new Set(result.collected);
      state.score = calculateScore(result);
      state.message = describeOutcome(result);
      if (result.ok) {
        const previousBest = state.bestScores[state.levelIndex];
        state.bestScores = recordBestScore(state.bestScores, state.levelIndex, state.score);
        saveBestScores(state.bestScores);
        state.lastScoreCard = formatScoreCard({
          level: currentLevel(),
          levelIndex: state.levelIndex,
          score: state.score,
          bestScore: state.bestScores[state.levelIndex],
          turnCount: Object.keys(state.placements).length,
          runCount: state.runs,
          hintCount: state.hints,
          placements: state.placements
        });
        state.message =
          state.score > previousBest
            ? `Packed cleanly. New best ${formatScore(state.score)}.`
            : `Packed cleanly. Best ${formatScore(state.bestScores[state.levelIndex])}.`;
      }
      render();
    }

    step();
  }

  function renderLevelTabs() {
    levelTabs.replaceChildren(
      ...levels.map((level, index) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = `level-button${index === state.levelIndex ? " is-active" : ""}`;
        button.textContent = `${index + 1}. ${level.name}`;
        button.addEventListener("click", () => selectLevel(index));
        return button;
      })
    );
  }

  function renderTools() {
    toolButtons.forEach((button) => {
      const isActive = button.dataset.tool === state.selectedTool;
      button.classList.toggle("is-active", isActive);
      button.disabled = state.running;
    });
  }

  function renderBoard() {
    const level = currentLevel();
    const blockSet = makeCellSet(level.blocks);
    board.style.gridTemplateColumns = `repeat(${level.size}, minmax(0, 1fr))`;
    const cells = [];

    for (let row = 0; row < level.size; row += 1) {
      for (let col = 0; col < level.size; col += 1) {
        const cellKey = keyOf(row, col);
        const button = document.createElement("button");
        const kind = cellKind(level, row, col);
        button.type = "button";
        button.className = `cell is-${kind}`;
        button.setAttribute("role", "gridcell");
        button.setAttribute("aria-label", `${kind} tile ${row + 1}, ${col + 1}`);
        button.disabled = state.running || blockSet.has(cellKey);
        button.addEventListener("click", () => placeTurn(row, col));

        if (state.pathKeys.has(cellKey)) button.classList.add("is-path");
        if (state.pulseKey === cellKey) button.classList.add("is-pulse");
        if (state.collectedKeys.has(cellKey)) button.classList.add("is-collected");

        const mark = document.createElement("span");
        mark.className = "cell-mark";
        if (kind === "start") {
          mark.classList.add("start-mark");
          mark.textContent = "▶";
        } else if (kind === "gate") {
          mark.classList.add("gate-mark");
          mark.textContent = "✓";
        } else if (kind === "goal") {
          mark.textContent = "●";
        } else if (kind === "block") {
          mark.classList.add("block-mark");
          mark.textContent = "×";
        }

        const glyph = document.createElement("span");
        glyph.className = "glyph";
        if (kind === "start") {
          glyph.textContent = DIRECTIONS[level.start.dir].glyph;
        } else if (state.placements[cellKey]) {
          glyph.textContent = DIRECTIONS[state.placements[cellKey]].glyph;
        } else if (kind === "gate") {
          glyph.textContent = "OUT";
        } else if (kind === "goal") {
          glyph.textContent = "◎";
        } else {
          glyph.textContent = "";
        }

        button.append(mark, glyph);
        cells.push(button);
      }
    }

    board.replaceChildren(...cells);
  }

  function renderRecipe() {
    recipeList.replaceChildren(
      ...currentLevel().goals.map((goal) => {
        const item = document.createElement("div");
        const cellKey = keyOf(goal.row, goal.col);
        const isDone = state.collectedKeys.has(cellKey);
        item.className = `recipe-item${isDone ? " is-done" : ""}`;
        item.innerHTML = `<span>${goal.label}</span><strong>${isDone ? "done" : cellKey}</strong>`;
        return item;
      })
    );
  }

  async function copyScoreCard() {
    if (state.running) return;
    if (!state.lastScoreCard) {
      state.message = "Finish a board before copying a score.";
      renderStats();
      return;
    }

    try {
      await navigator.clipboard.writeText(state.lastScoreCard);
      state.shareFallbackVisible = false;
      state.message = "Score card copied.";
    } catch {
      state.shareFallbackVisible = true;
      state.message = "Score card ready to copy.";
    }

    renderStats();
    if (state.shareFallbackVisible) {
      shareOutput.focus();
      shareOutput.select();
    }
  }

  function renderStats() {
    const turnTotal = Object.keys(state.placements).length;
    scorePill.textContent = `Score ${formatScore(state.score)}`;
    turnCount.textContent = String(turnTotal);
    runCount.textContent = String(state.runs);
    hintCount.textContent = String(state.hints);
    bestScore.textContent = formatScore(state.bestScores[state.levelIndex]);
    statusLine.textContent = state.message;
    runButton.disabled = state.running;
    hintButton.disabled = state.running;
    undoButton.disabled = state.running || state.history.length === 0;
    resetButton.disabled = state.running;
    nextButton.disabled = state.running;
    shareButton.disabled = state.running || !state.lastScoreCard;
    shareOutputWrap.hidden = !state.shareFallbackVisible;
    shareOutput.value = state.lastScoreCard;
  }

  function render() {
    renderLevelTabs();
    renderTools();
    renderBoard();
    renderRecipe();
    renderStats();
  }

  function isTypingTarget(target) {
    return (
      target?.isContentEditable ||
      ["INPUT", "TEXTAREA", "SELECT"].includes(target?.tagName)
    );
  }

  function shouldLetFocusedControlHandleKey(target, key) {
    return (
      (key === "Enter" || key === " ") &&
      target?.closest?.("button, a, [role='button']")
    );
  }

  function runKeyboardAction(action) {
    if (action === "run") runPulse();
    if (action === "hint") dropHint();
    if (action === "undo") undoLastTurn();
    if (action === "reset") resetBoard(true);
    if (action === "share") copyScoreCard();
    if (action === "next") selectLevel((state.levelIndex + 1) % levels.length);
  }

  function handleKeydown(event) {
    if (state.running || isTypingTarget(event.target)) return;

    const command = getKeyboardCommand(event.key);
    if (!command) return;
    if (command.type === "action" && shouldLetFocusedControlHandleKey(event.target, event.key)) {
      return;
    }

    event.preventDefault();
    if (command.type === "tool") {
      selectTool(command.value);
      return;
    }
    runKeyboardAction(command.value);
  }

  runButton.addEventListener("click", runPulse);
  undoButton.addEventListener("click", undoLastTurn);
  resetButton.addEventListener("click", () => resetBoard(true));
  hintButton.addEventListener("click", dropHint);
  nextButton.addEventListener("click", () => selectLevel((state.levelIndex + 1) % levels.length));
  shareButton.addEventListener("click", copyScoreCard);
  toolButtons.forEach((button) => {
    button.addEventListener("click", () => selectTool(button.dataset.tool));
  });
  window.addEventListener("keydown", handleKeydown);

  render();
  window.__SIGNAL_BENTO_DEBUG__ = { levels, simulateRoute, state };
}
