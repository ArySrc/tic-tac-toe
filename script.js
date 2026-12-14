// =========================================================
// 1. GAME STATE & DOM ELEMENTS
// =========================================================
const WIN_PATTERNS = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6]
];

const cells = Array.from(document.querySelectorAll(".cell"));
const statusText = document.getElementById("status-text");
const newRoundBtn = document.getElementById("new-round-btn");
const resetScoreBtn = document.getElementById("reset-score-btn");
const modeButtons = document.querySelectorAll(".mode-btn");
const scoreXEl = document.getElementById("score-x");
const scoreOEl = document.getElementById("score-o");
const scoreDrawEl = document.getElementById("score-draw");
const labelOEl = document.getElementById("label-o");
const themeToggle = document.getElementById("theme-toggle");

let board = Array(9).fill("");
let currentPlayer = "X";
let gameOver = false;
let gameMode = "pvp"; // "pvp" or "cpu"
let scores = { X: 0, O: 0, draw: 0 };

// =========================================================
// 2. CORE GAME LOGIC
// =========================================================
function findWinner(state) {
  for (const pattern of WIN_PATTERNS) {
    const [a, b, c] = pattern;
    if (state[a] && state[a] === state[b] && state[a] === state[c]) {
      return { winner: state[a], line: pattern };
    }
  }
  return null;
}

function updateCellLabel(cell, index, value) {
  const row = Math.floor(index / 3) + 1;
  const col = (index % 3) + 1;
  const stateLabel = value ? `marked ${value}` : "empty";
  cell.setAttribute("aria-label", `Row ${row}, Column ${col}, ${stateLabel}`);
}

function renderScores() {
  scoreXEl.textContent = String(scores.X);
  scoreOEl.textContent = String(scores.O);
  scoreDrawEl.textContent = String(scores.draw);
}

function makeMove(index) {
  if (gameOver || board[index]) return;

  board[index] = currentPlayer;
  const cell = cells[index];
  cell.textContent = currentPlayer;
  cell.classList.add(currentPlayer === "X" ? "is-x" : "is-o");
  cell.disabled = true;
  updateCellLabel(cell, index, currentPlayer);

  const result = findWinner(board);
  if (result) {
    gameOver = true;
    result.line.forEach((winIndex) => cells[winIndex].classList.add("is-win"));
    cells.forEach((btn) => { btn.disabled = true; });
    scores[result.winner] += 1;
    renderScores();
    const isCpuMode = gameMode === "cpu" || gameMode === "unbeatable";
    const winnerName =
      isCpuMode && result.winner === "O" ? "Computer (O)" : `Player ${result.winner}`;
    statusText.textContent = `${winnerName} wins!`;
    return;
  }

  if (board.every((value) => value !== "")) {
    gameOver = true;
    scores.draw += 1;
    renderScores();
    statusText.textContent = "It's a draw!";
    return;
  }

  currentPlayer = currentPlayer === "X" ? "O" : "X";
  const isCpuTurn = (gameMode === "cpu" || gameMode === "unbeatable") && currentPlayer === "O";
  const nextName = isCpuTurn ? "Computer's" : `Player ${currentPlayer}'s`;
  statusText.textContent = `${nextName} turn`;
}

// =========================================================
// 3. COMPUTER OPPONENTS (PLAY AS O)
// =========================================================
function pickComputerMove() {
  const emptyIndices = board
    .map((value, idx) => (value === "" ? idx : -1))
    .filter((idx) => idx !== -1);

  if (emptyIndices.length === 0) return -1;

  // 1. Take a winning move if available, 2. Block X's winning move
  for (const mark of ["O", "X"]) {
    for (const idx of emptyIndices) {
      const copy = [...board];
      copy[idx] = mark;
      if (findWinner(copy)) return idx;
    }
  }

  // 3. Otherwise prefer center, then any open cell
  if (board[4] === "") return 4;
  return emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
}

function minimax(state, depth, isMaximizing) {
  const result = findWinner(state);
  if (result) {
    return result.winner === "O" ? 10 - depth : depth - 10;
  }
  if (state.every((value) => value !== "")) {
    return 0;
  }

  let bestScore = isMaximizing ? -Infinity : Infinity;
  for (let i = 0; i < 9; i++) {
    if (state[i] !== "") continue;
    state[i] = isMaximizing ? "O" : "X";
    const score = minimax(state, depth + 1, !isMaximizing);
    state[i] = "";
    bestScore = isMaximizing ? Math.max(bestScore, score) : Math.min(bestScore, score);
  }
  return bestScore;
}

function pickBestMove() {
  let bestScore = -Infinity;
  let bestIndex = -1;

  for (let i = 0; i < 9; i++) {
    if (board[i] !== "") continue;
    board[i] = "O";
    const score = minimax(board, 0, false);
    board[i] = "";
    if (score > bestScore) {
      bestScore = score;
      bestIndex = i;
    }
  }
  return bestIndex;
}

function handleCellClick(index) {
  const isCpuMode = gameMode === "cpu" || gameMode === "unbeatable";
  if (gameOver || board[index]) return;
  if (isCpuMode && currentPlayer === "O") return;

  makeMove(index);

  if (!gameOver && isCpuMode && currentPlayer === "O") {
    setTimeout(() => {
      const cpuIndex = gameMode === "unbeatable" ? pickBestMove() : pickComputerMove();
      if (cpuIndex !== -1) makeMove(cpuIndex);
    }, 220);
  }
}

function startNewRound() {
  board = Array(9).fill("");
  currentPlayer = "X";
  gameOver = false;

  cells.forEach((cell, index) => {
    cell.textContent = "";
    cell.className = "cell";
    cell.disabled = false;
    updateCellLabel(cell, index, "");
  });

  statusText.textContent = "Player X's turn";
}

// =========================================================
// 4. EVENT LISTENERS & THEME TOGGLE
// =========================================================
cells.forEach((cell, index) => {
  cell.addEventListener("click", () => handleCellClick(index));
});

newRoundBtn.addEventListener("click", startNewRound);

resetScoreBtn.addEventListener("click", () => {
  scores = { X: 0, O: 0, draw: 0 };
  renderScores();
  startNewRound();
});

modeButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const selectedMode = button.dataset.mode;
    if (selectedMode === gameMode) return;

    gameMode = selectedMode;
    modeButtons.forEach((btn) => {
      const active = btn.dataset.mode === gameMode;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    labelOEl.textContent =
      gameMode === "cpu" || gameMode === "unbeatable" ? "Computer O" : "Player O";
    scores = { X: 0, O: 0, draw: 0 };
    renderScores();
    startNewRound();
  });
});

if (themeToggle) {
  const THEME_KEY = "tictactoe-theme";
  const applyTheme = (theme) => {
    document.documentElement.setAttribute("data-theme", theme);
    const isDark = theme === "dark";
    themeToggle.setAttribute("aria-pressed", String(isDark));
    themeToggle.setAttribute("aria-label", isDark ? "Switch to light theme" : "Switch to dark theme");
  };

  const saved = localStorage.getItem(THEME_KEY);
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  applyTheme(saved || (prefersDark ? "dark" : "light"));

  themeToggle.addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next);
    localStorage.setItem(THEME_KEY, next);
  });
}
