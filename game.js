// =========================================
// Cobalt Territory – Deep Mine Challenge
// 3-Level Arcade Game
// =========================================

// 1. HTML Elements
const startScreen = document.getElementById("startScreen");
const levelSelectScreen = document.getElementById("levelSelectScreen");
const gameScreen = document.getElementById("gameScreen");

const playButton = document.getElementById("playButton");
const backToStartBtn = document.getElementById("backToStartBtn");
const levelGrid = document.getElementById("levelGrid");

const levelNameDisplay = document.getElementById("levelNameDisplay");
const healthValue = document.getElementById("healthValue");
const territoryValue = document.getElementById("territoryValue");
const scoreValue = document.getElementById("scoreValue");
const pauseBtn = document.getElementById("pauseBtn");
const restartBtn = document.getElementById("restartBtn");
const levelsBtn = document.getElementById("levelsBtn");
const gameFooter = document.getElementById("gameFooter");

const pauseOverlay = document.getElementById("pauseOverlay");
const resumeBtn = document.getElementById("resumeBtn");
const pauseRestartBtn = document.getElementById("pauseRestartBtn");
const pauseLevelsBtn = document.getElementById("pauseLevelsBtn");

const levelCompleteOverlay = document.getElementById("levelCompleteOverlay");
const completeTitle = document.getElementById("completeTitle");
const completeStats = document.getElementById("completeStats");
const nextLevelBtn = document.getElementById("nextLevelBtn");
const replayLevelBtn = document.getElementById("replayLevelBtn");

const gameOverOverlay = document.getElementById("gameOverOverlay");
const gameOverStats = document.getElementById("gameOverStats");
const retryLevelBtn = document.getElementById("retryLevelBtn");
const gameOverLevelsBtn = document.getElementById("gameOverLevelsBtn");
const gameOverMenuBtn = document.getElementById("gameOverMenuBtn");

const victoryOverlay = document.getElementById("victoryOverlay");
const victoryStats = document.getElementById("victoryStats");
const playAgainBtn = document.getElementById("playAgainBtn");
const victoryLevelsBtn = document.getElementById("victoryLevelsBtn");

const levelTransitionOverlay = document.getElementById("levelTransitionOverlay");
const transitionBadge = document.getElementById("transitionBadge");
const transitionTitle = document.getElementById("transitionTitle");

const achievementToast = document.getElementById("achievementToast");
const achievementTitle = document.getElementById("achievementTitle");
const achievementDesc = document.getElementById("achievementDesc");

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// 2. Grid & Cell Constants
const GRID_COLS = 20;
const GRID_ROWS = 14;
const CELL_SIZE = 40; // 800 x 560 internal resolution

canvas.width = GRID_COLS * CELL_SIZE;
canvas.height = GRID_ROWS * CELL_SIZE;

// Cached background gradient (created once for performance)
const cachedBgGrad = ctx.createRadialGradient(
  canvas.width / 2,
  canvas.height / 2,
  40,
  canvas.width / 2,
  canvas.height / 2,
  canvas.width * 0.72
);
cachedBgGrad.addColorStop(0, "#0e244a");
cachedBgGrad.addColorStop(0.55, "#08142b");
cachedBgGrad.addColorStop(1, "#040814");

const EMPTY = 0;
const CAPTURED = 1;
const TRAIL = 2;
const BUMPER = 3;

// 3. Exact 3 Levels Configuration
const LEVELS = [
  {
    id: 1,
    name: "Mine Beginner",
    difficulty: "Easy",
    targetPercent: 30,
    description: "Basic grid movement and territory capture. Enclose 30% of the mine.",
    bumpers: [],
    tremors: [],
  },
  {
    id: 2,
    name: "Bumper Challenge",
    difficulty: "Medium",
    targetPercent: 50,
    description: "Angled bumper walls cause indirect rebounds. Enclose 50% of the mine.",
    bumpers: [
      { col: 6, row: 4, type: "/" },
      { col: 13, row: 4, type: "\\" },
      { col: 6, row: 9, type: "\\" },
      { col: 13, row: 9, type: "/" },
    ],
    tremors: [],
  },
  {
    id: 3,
    name: "Cobalt Master",
    difficulty: "Hard",
    targetPercent: 70,
    description: "Complex bumper walls and fast magnetic ore tremors. Enclose 70% of the mine.",
    tremorBaseInterval: 200,
    bumpers: [
      { col: 5, row: 3, type: "/" },
      { col: 14, row: 3, type: "\\" },
      { col: 10, row: 5, type: "/" },
      { col: 9, row: 6, type: "\\" },
      { col: 10, row: 8, type: "\\" },
      { col: 9, row: 9, type: "/" },
      { col: 5, row: 10, type: "\\" },
      { col: 14, row: 10, type: "/" },
    ],
    tremors: [
      { col: 4, row: 6, dx: 1, dy: 1 },
      { col: 15, row: 7, dx: -1, dy: -1 },
    ],
  },
];

// 4. Game State
let unlockedLevel = 1;
let currentLevelIndex = 0;
let grid = [];
let player = {
  col: 0,
  row: 0,
  renderX: 0,
  renderY: 0,
  moveBlend: 0,
  pulsePhase: 0,
  rotation: 0,
};
let activeBumpers = [];
let activeTremors = [];
let activeCoins = [];
let particles = [];
let floatingTexts = [];
let impactRings = [];
let shakeTime = 0;
let shakeIntensity = 0;
let bgParticles = Array.from({ length: 24 }, () => ({
  x: Math.random() * 800,
  y: Math.random() * 560,
  r: 1 + Math.random() * 2,
  vx: (Math.random() - 0.5) * 0.25,
  vy: -0.15 - Math.random() * 0.25,
  alpha: 0.15 + Math.random() * 0.3,
}));
let score = 0;
let displayedScore = 0;
let lastPoppedScore = 0;
let totalScore = 0;
let coinsCollectedTotal = 0;
const unlockedAchievements = new Set();
const ACHIEVEMENTS = {
  first_capture: { title: "Territory Tamer", desc: "Enclose your first cobalt territory (+50)", bonus: 50 },
  coin_collector: { title: "Gold Rush", desc: "Collect 3 Cobalt Coins (+50)", bonus: 50 },
  bumper_pro: { title: "Ricochet Master", desc: "Rebound off an angled bumper (+50)", bonus: 50 },
  cobalt_master: { title: "Cobalt Master", desc: "Complete all 3 mine levels (+100)", bonus: 100 },
};
let playerHealth = 3;
let invulnerableUntil = 0;
let isPlaying = false;
let isPaused = false;
let tremorTimer = null;

// Smooth movement & input state
const keysPressed = new Set();
let activeDir = { dx: 0, dy: 0 };
let lastMoveTime = 0;
const MOVE_INTERVAL = 110; // ms between grid steps when holding a key
let animationFrameId = null;

// 5. Screen Navigation
function showScreen(screen) {
  startScreen.classList.remove("active");
  levelSelectScreen.classList.remove("active");
  gameScreen.classList.remove("active");
  screen.classList.add("active");
}

function hideOverlays() {
  pauseOverlay.classList.add("hidden");
  levelCompleteOverlay.classList.add("hidden");
  gameOverOverlay.classList.add("hidden");
  victoryOverlay.classList.add("hidden");
}

playButton.addEventListener("click", () => {
  renderLevelSelect();
  showScreen(levelSelectScreen);
});

backToStartBtn.addEventListener("click", () => {
  showScreen(startScreen);
});

levelsBtn.addEventListener("click", () => {
  stopTremorLoop();
  isPlaying = false;
  keysPressed.clear();
  activeDir = { dx: 0, dy: 0 };
  renderLevelSelect();
  showScreen(levelSelectScreen);
});

pauseBtn.addEventListener("click", togglePause);
resumeBtn.addEventListener("click", togglePause);
pauseRestartBtn.addEventListener("click", () => transitionToLevel(currentLevelIndex));
pauseLevelsBtn.addEventListener("click", () => {
  isPaused = false;
  isPlaying = false;
  keysPressed.clear();
  activeDir = { dx: 0, dy: 0 };
  hideOverlays();
  renderLevelSelect();
  showScreen(levelSelectScreen);
});

restartBtn.addEventListener("click", () => transitionToLevel(currentLevelIndex));
replayLevelBtn.addEventListener("click", () => transitionToLevel(currentLevelIndex));
retryLevelBtn.addEventListener("click", () => transitionToLevel(currentLevelIndex));

nextLevelBtn.addEventListener("click", () => {
  if (currentLevelIndex + 1 < LEVELS.length) {
    transitionToLevel(currentLevelIndex + 1);
  }
});

gameOverLevelsBtn.addEventListener("click", () => {
  renderLevelSelect();
  showScreen(levelSelectScreen);
});

gameOverMenuBtn.addEventListener("click", () => {
  hideOverlays();
  showScreen(startScreen);
});

victoryLevelsBtn.addEventListener("click", () => {
  renderLevelSelect();
  showScreen(levelSelectScreen);
});

playAgainBtn.addEventListener("click", () => {
  totalScore = 0;
  transitionToLevel(0);
});

function transitionToLevel(index) {
  isPlaying = false;
  stopTremorLoop();
  hideOverlays();
  const nextLevel = LEVELS[index];
  transitionBadge.textContent = `ENTERING SECTOR 0${nextLevel.id}`;
  transitionTitle.textContent = `Level ${nextLevel.id} – ${nextLevel.name}`;

  levelTransitionOverlay.classList.remove("hidden");
  requestAnimationFrame(() => {
    levelTransitionOverlay.classList.add("visible");
  });

  setTimeout(() => {
    startLevel(index);
    levelTransitionOverlay.classList.remove("visible");
    setTimeout(() => {
      levelTransitionOverlay.classList.add("hidden");
    }, 280);
  }, 450);
}

// 6. Render Level Selection Screen
function renderLevelSelect() {
  levelGrid.innerHTML = "";

  LEVELS.forEach((lvl, index) => {
    const isUnlocked = lvl.id <= unlockedLevel;
    const card = document.createElement("div");
    card.className = `level-card ${isUnlocked ? "" : "locked"}`;

    card.innerHTML = `
      <div>
        <div class="level-header">
          <span class="level-num">LEVEL ${lvl.id}</span>
          <span class="level-diff">${lvl.difficulty}</span>
        </div>
        <h3 class="level-name">${lvl.name}</h3>
        <p class="level-desc">${lvl.description}</p>
      </div>
      <div>
        <div class="level-target">Target: ${lvl.targetPercent}% Territory</div>
        <button class="level-btn" ${isUnlocked ? "" : "disabled"}>
          ${isUnlocked ? "Start Level" : "Locked"}
        </button>
      </div>
    `;

    if (isUnlocked) {
      card.querySelector(".level-btn").addEventListener("click", () => {
        startLevel(index);
      });
    }

    levelGrid.appendChild(card);
  });
}

// 7. Start / Reset a Level
function startLevel(index) {
  currentLevelIndex = index;
  const level = LEVELS[currentLevelIndex];

  hideOverlays();
  showScreen(gameScreen);

  // Initialize grid with outer border captured
  grid = Array.from({ length: GRID_ROWS }, (_, r) =>
    Array.from({ length: GRID_COLS }, (_, c) => {
      if (r === 0 || r === GRID_ROWS - 1 || c === 0 || c === GRID_COLS - 1) {
        return CAPTURED;
      }
      return EMPTY;
    })
  );

  // Place angled bumpers
  activeBumpers = level.bumpers.map((b) => ({ ...b, hitFlash: 0 }));
  activeBumpers.forEach((b) => {
    grid[b.row][b.col] = BUMPER;
  });

  // Place magnetic ore tremors with level-scaled speeds & smooth render positions
  const baseInterval = level.tremorBaseInterval || 230;
  activeTremors = level.tremors.map((t, idx) => ({
    ...t,
    renderX: t.col * CELL_SIZE + CELL_SIZE / 2,
    renderY: t.row * CELL_SIZE + CELL_SIZE / 2,
    stepInterval: baseInterval + idx * 45 + Math.random() * 30,
    lastStepTime: 0,
  }));

  // Spawn collectible Cobalt Coins on open cells
  spawnCoins(3 + level.id);
  particles = [];
  floatingTexts = [];
  impactRings = [];
  shakeTime = 0;

  // Start player on top-left border
  player = {
    col: 0,
    row: 0,
    renderX: CELL_SIZE / 2,
    renderY: CELL_SIZE / 2,
    moveBlend: 0,
    pulsePhase: 0,
    rotation: 0,
  };
  keysPressed.clear();
  activeDir = { dx: 0, dy: 0 };
  lastMoveTime = 0;
  score = 0;
  displayedScore = 0;
  lastPoppedScore = 0;
  playerHealth = 3;
  invulnerableUntil = 0;
  isPaused = false;
  isPlaying = true;

  levelNameDisplay.textContent = `Level ${level.id} – ${level.name}`;
  gameFooter.innerHTML =
    level.id === 1
      ? "Use <strong>Arrow Keys</strong> or <strong>WASD</strong> to trace and enclose territory."
      : level.id === 2
      ? "Rebound off <strong>angled bumpers (/ \\)</strong> to steer your boundary wheel."
      : "Avoid <strong>magnetic ore tremors</strong> while enclosing 70% territory!";

  updateHUD();
  // Smoothly count up displayed score
  if (displayedScore < score) {
    displayedScore += Math.max(1, Math.ceil((score - displayedScore) * 0.2));
    if (displayedScore > score) displayedScore = score;
    scoreValue.textContent = displayedScore;
  }

  draw();

  stopTremorLoop();
  startGameLoop();
}

function stopTremorLoop() {
  if (tremorTimer) {
    clearInterval(tremorTimer);
    tremorTimer = null;
  }
}

function startGameLoop() {
  if (animationFrameId) cancelAnimationFrame(animationFrameId);
  animationFrameId = requestAnimationFrame(gameLoop);
}

function gameLoop(timestamp) {
  if (!isPlaying) return;

  // Continuous movement while a direction key is held
  if ((activeDir.dx !== 0 || activeDir.dy !== 0) && timestamp - lastMoveTime >= MOVE_INTERVAL) {
    movePlayer(activeDir.dx, activeDir.dy);
    lastMoveTime = timestamp;
  }

  // Smoothly interpolate visual position toward target grid cell
  const targetX = player.col * CELL_SIZE + CELL_SIZE / 2;
  const targetY = player.row * CELL_SIZE + CELL_SIZE / 2;
  const dxRender = targetX - player.renderX;
  const dyRender = targetY - player.renderY;
  player.renderX += dxRender * 0.35;
  player.renderY += dyRender * 0.35;

  // Smoothly blend between idle (0) and moving (1) animation states
  const isActivelyMoving =
    activeDir.dx !== 0 ||
    activeDir.dy !== 0 ||
    Math.hypot(dxRender, dyRender) > 1.2;
  const targetBlend = isActivelyMoving ? 1 : 0;
  player.moveBlend += (targetBlend - player.moveBlend) * 0.18;
  player.pulsePhase += 0.06;
  player.rotation += 0.02 + player.moveBlend * 0.12;

  // Update sparkle particles & floating reward text
  updateEffects();
  updateBackgroundParticles();
  activeBumpers.forEach((b) => {
    if (b.hitFlash > 0.01) b.hitFlash *= 0.85;
    else b.hitFlash = 0;
  });
  if (shakeTime > 0) shakeTime--;

  // Update magnetic ore tremors (individual speeds + smooth interpolation)
  updateTremors(timestamp);

  // Smoothly count up displayed score
  if (displayedScore < score) {
    displayedScore += Math.max(1, Math.ceil((score - displayedScore) * 0.2));
    if (displayedScore > score) displayedScore = score;
    scoreValue.textContent = displayedScore;
  }

  draw();
  animationFrameId = requestAnimationFrame(gameLoop);
}

// 8. Smooth Keyboard Controls (Arrow Keys & WASD)
function getDirectionFromKey(key) {
  if (key === "arrowup" || key === "w") return { dx: 0, dy: -1 };
  if (key === "arrowdown" || key === "s") return { dx: 0, dy: 1 };
  if (key === "arrowleft" || key === "a") return { dx: -1, dy: 0 };
  if (key === "arrowright" || key === "d") return { dx: 1, dy: 0 };
  return null;
}

function updateActiveDirection() {
  for (const key of Array.from(keysPressed).reverse()) {
    const dir = getDirectionFromKey(key);
    if (dir) {
      activeDir = dir;
      return;
    }
  }
  activeDir = { dx: 0, dy: 0 };
}

function togglePause() {
  if (!gameScreen.classList.contains("active")) return;
  if (!isPlaying && !isPaused) return;

  if (isPaused) {
    isPaused = false;
    isPlaying = true;
    pauseOverlay.classList.add("hidden");
    startGameLoop();
  } else {
    isPaused = true;
    isPlaying = false;
    keysPressed.clear();
    activeDir = { dx: 0, dy: 0 };
    pauseOverlay.classList.remove("hidden");
  }
}

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if ((key === "p" || key === "escape") && gameScreen.classList.contains("active")) {
    togglePause();
    return;
  }
  if (key === "r" && gameScreen.classList.contains("active")) {
    transitionToLevel(currentLevelIndex);
    return;
  }

  if (!isPlaying) return;

  const dir = getDirectionFromKey(key);
  if (!dir) return;

  event.preventDefault();
  if (!keysPressed.has(key)) {
    keysPressed.add(key);
    activeDir = dir;
    // Instant step on fresh key press for snappy responsiveness
    movePlayer(dir.dx, dir.dy);
    lastMoveTime = performance.now();
  }
});

window.addEventListener("keyup", (event) => {
  const key = event.key.toLowerCase();
  if (keysPressed.has(key)) {
    keysPressed.delete(key);
    updateActiveDirection();
  }
});

window.addEventListener("blur", () => {
  keysPressed.clear();
  activeDir = { dx: 0, dy: 0 };
});

function movePlayer(dx, dy) {
  let nextCol = player.col + dx;
  let nextRow = player.row + dy;

  if (nextCol < 0 || nextCol >= GRID_COLS || nextRow < 0 || nextRow >= GRID_ROWS) {
    return;
  }

  // Check for angled bumper rebound
  if (grid[nextRow][nextCol] === BUMPER) {
    const bumper = activeBumpers.find((b) => b.col === nextCol && b.row === nextRow);
    if (bumper) {
      bumper.hitFlash = 1;
      let rdx = dx;
      let rdy = dy;
      if (bumper.type === "/") {
        rdx = -dy;
        rdy = -dx;
      } else {
        rdx = dy;
        rdy = dx;
      }

      const bounceCol = nextCol + rdx;
      const bounceRow = nextRow + rdy;

      if (
        bounceCol >= 0 &&
        bounceCol < GRID_COLS &&
        bounceRow >= 0 &&
        bounceRow < GRID_ROWS &&
        grid[bounceRow][bounceCol] !== BUMPER
      ) {
        nextCol = bounceCol;
        nextRow = bounceRow;
        score += 15; // Bonus for indirect rebound
        triggerCollisionFeedback(nextCol, nextRow, "#00e5ff", 4, 8);
        playSound("bumper");
        unlockAchievement("bumper_pro");
      } else {
        triggerCollisionFeedback(nextCol, nextRow, "#00e5ff", 3, 6);
        playSound("bumper");
        return;
      }
    }
  }

  player.col = nextCol;
  player.row = nextRow;

  const cell = grid[player.row][player.col];

  if (cell === EMPTY) {
    grid[player.row][player.col] = TRAIL;
    score += 5;
    playSound("move");
  } else if (cell === CAPTURED) {
    captureEnclosedTerritory();
    playSound("move");
  }

  // Check coin collection
  const coinIndex = activeCoins.findIndex(
    (c) => c.col === player.col && c.row === player.row
  );
  if (coinIndex !== -1) {
    const coin = activeCoins[coinIndex];
    activeCoins.splice(coinIndex, 1);
    score += 25;
    coinsCollectedTotal += 1;
    spawnCoinEffects(coin.col, coin.row);
    playSound("coin");
    if (coinsCollectedTotal >= 3) {
      unlockAchievement("coin_collector");
    }
  }

  // Check if player stepped into a tremor
  if (activeTremors.some((t) => t.col === player.col && t.row === player.row)) {
    handlePlayerHit();
    return;
  }

  updateHUD();
  // Smoothly count up displayed score
  if (displayedScore < score) {
    displayedScore += Math.max(1, Math.ceil((score - displayedScore) * 0.2));
    if (displayedScore > score) displayedScore = score;
    scoreValue.textContent = displayedScore;
  }

  draw();
  checkLevelComplete();
}

// 9. Territory Capture (Flood-Fill)
function captureEnclosedTerritory() {
  let hadTrail = false;
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      if (grid[r][c] === TRAIL) {
        grid[r][c] = CAPTURED;
        hadTrail = true;
      }
    }
  }

  if (!hadTrail) return;

  // Find all connected components of EMPTY cells
  const visited = Array.from({ length: GRID_ROWS }, () => Array(GRID_COLS).fill(false));
  const components = [];

  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      if (grid[r][c] === EMPTY && !visited[r][c]) {
        const comp = [];
        const queue = [{ r, c }];
        visited[r][c] = true;

        while (queue.length > 0) {
          const curr = queue.shift();
          comp.push(curr);

          const dirs = [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ];
          for (const [dr, dc] of dirs) {
            const nr = curr.r + dr;
            const nc = curr.c + dc;
            if (
              nr >= 0 &&
              nr < GRID_ROWS &&
              nc >= 0 &&
              nc < GRID_COLS &&
              !visited[nr][nc] &&
              grid[nr][nc] === EMPTY
            ) {
              visited[nr][nc] = true;
              queue.push({ r: nr, c: nc });
            }
          }
        }
        components.push(comp);
      }
    }
  }

  if (components.length === 0) return;

  let capturedCells = 0;

  if (activeTremors.length > 0) {
    // Capture any empty region that does NOT contain a tremor
    components.forEach((comp) => {
      const hasTremor = comp.some((cell) =>
        activeTremors.some((t) => t.col === cell.c && t.row === cell.r)
      );
      if (!hasTremor) {
        comp.forEach((cell) => {
          grid[cell.r][cell.c] = CAPTURED;
          capturedCells++;
        });
      }
    });
  } else if (components.length > 1) {
    // Capture all smaller enclosed regions, keeping the largest open region
    components.sort((a, b) => b.length - a.length);
    for (let i = 1; i < components.length; i++) {
      components[i].forEach((cell) => {
        grid[cell.r][cell.c] = CAPTURED;
        capturedCells++;
      });
    }
  }

  score += capturedCells * 10;
  if (capturedCells > 0) {
    unlockAchievement("first_capture");
  }
}

// 10. Magnetic Ore Tremors (Level 3 - Smooth & Natural Movement)
function updateTremors(timestamp) {
  if (!isPlaying || activeTremors.length === 0) return;

  for (const t of activeTremors) {
    if (timestamp - t.lastStepTime >= t.stepInterval) {
      t.lastStepTime = timestamp;

      // Occasional slight natural direction variation
      if (Math.random() < 0.12) {
        const altDx = Math.random() < 0.5 ? t.dx : -t.dx;
        const altDy = Math.random() < 0.5 ? t.dy : -t.dy;
        if (altDx !== 0 || altDy !== 0) {
          t.dx = altDx;
          t.dy = altDy;
        }
      }

      let nextCol = t.col + t.dx;
      let nextRow = t.row + t.dy;

      if (
        nextCol <= 0 ||
        nextCol >= GRID_COLS - 1 ||
        grid[t.row][nextCol] === CAPTURED ||
        grid[t.row][nextCol] === BUMPER
      ) {
        t.dx *= -1;
        nextCol = t.col + t.dx;
      }

      if (
        nextRow <= 0 ||
        nextRow >= GRID_ROWS - 1 ||
        grid[nextRow][t.col] === CAPTURED ||
        grid[nextRow][t.col] === BUMPER
      ) {
        t.dy *= -1;
        nextRow = t.row + t.dy;
      }

      if (
        nextCol > 0 &&
        nextCol < GRID_COLS - 1 &&
        nextRow > 0 &&
        nextRow < GRID_ROWS - 1 &&
        grid[nextRow][nextCol] !== CAPTURED &&
        grid[nextRow][nextCol] !== BUMPER
      ) {
        t.col = nextCol;
        t.row = nextRow;
      }

      // Check collision with player or active trail
      if (
        (t.col === player.col && t.row === player.row) ||
        grid[t.row][t.col] === TRAIL
      ) {
        handlePlayerHit();
        return;
      }
    }

    // Smoothly interpolate tremor visual position
    const targetX = t.col * CELL_SIZE + CELL_SIZE / 2;
    const targetY = t.row * CELL_SIZE + CELL_SIZE / 2;
    t.renderX += (targetX - t.renderX) * 0.25;
    t.renderY += (targetY - t.renderY) * 0.25;
  }
}

// 11. Territory Percentage & Win/Loss Checks
function getTerritoryPercent() {
  const innerTotal = (GRID_COLS - 2) * (GRID_ROWS - 2) - activeBumpers.length;
  let capturedInner = 0;

  for (let r = 1; r < GRID_ROWS - 1; r++) {
    for (let c = 1; c < GRID_COLS - 1; c++) {
      if (grid[r][c] === CAPTURED) {
        capturedInner++;
      }
    }
  }

  return Math.min(100, Math.round((capturedInner / innerTotal) * 100));
}

function updateHUD() {
  const level = LEVELS[currentLevelIndex];
  const percent = getTerritoryPercent();
  territoryValue.textContent = `${percent}% / ${level.targetPercent}%`;
  healthValue.textContent = "♥".repeat(Math.max(0, playerHealth)) + "♡".repeat(Math.max(0, 3 - playerHealth));

  if (score > lastPoppedScore) {
    lastPoppedScore = score;
    scoreValue.classList.remove("score-pop");
    void scoreValue.offsetWidth;
    scoreValue.classList.add("score-pop");
    setTimeout(() => scoreValue.classList.remove("score-pop"), 200);
  }
  if (score === 0) {
    scoreValue.textContent = "0";
  }
}

function checkLevelComplete() {
  const level = LEVELS[currentLevelIndex];
  const percent = getTerritoryPercent();

  if (percent >= level.targetPercent) {
    isPlaying = false;
    stopTremorLoop();
    playSound("win");
    spawnCelebrationEffects();
    totalScore += score;

    if (level.id === 1 && unlockedLevel < 2) unlockedLevel = 2;
    if (level.id === 2 && unlockedLevel < 3) unlockedLevel = 3;

    if (level.id === LEVELS.length) {
      unlockAchievement("cobalt_master");
      victoryStats.textContent = `You conquered all 3 mine sectors with ${percent}% territory and a total score of ${totalScore}!`;
      victoryOverlay.classList.remove("hidden");
    } else {
      completeTitle.textContent = `Level ${level.id} Completed!`;
      completeStats.textContent = `Territory Enclosed: ${percent}% • Level Score: ${score}`;
      levelCompleteOverlay.classList.remove("hidden");
    }
  }
}

function handlePlayerHit() {
  const now = performance.now();
  if (now < invulnerableUntil) return;

  playerHealth -= 1;
  invulnerableUntil = now + 1200;
  playSound("hit");
  triggerCollisionFeedback(player.col, player.row, "#ff4d6d", 8, 14);

  // Visual feedback on health indicator
  healthValue.classList.remove("health-hit");
  void healthValue.offsetWidth;
  healthValue.classList.add("health-hit");
  setTimeout(() => healthValue.classList.remove("health-hit"), 250);

  if (playerHealth <= 0) {
    updateHUD();
    triggerGameOver();
    return;
  }

  // Clear active trail and return wheel safely to border
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      if (grid[r][c] === TRAIL) grid[r][c] = EMPTY;
    }
  }
  player.col = 0;
  player.row = 0;
  player.renderX = CELL_SIZE / 2;
  player.renderY = CELL_SIZE / 2;
  keysPressed.clear();
  activeDir = { dx: 0, dy: 0 };
  updateHUD();
}

function triggerGameOver() {
  isPlaying = false;
  stopTremorLoop();
  playSound("hit");
  triggerCollisionFeedback(player.col, player.row, "#ff4d6d", 8, 16);
  gameOverStats.textContent = `Score: ${score} • Territory: ${getTerritoryPercent()}%`;
  // Smoothly count up displayed score
  if (displayedScore < score) {
    displayedScore += Math.max(1, Math.ceil((score - displayedScore) * 0.2));
    if (displayedScore > score) displayedScore = score;
    scoreValue.textContent = displayedScore;
  }

  draw();
  gameOverOverlay.classList.remove("hidden");
}

// 12. Canvas Rendering
function draw() {
  ctx.save();
  if (shakeTime > 0) {
    const sx = (Math.random() - 0.5) * shakeIntensity;
    const sy = (Math.random() - 0.5) * shakeIntensity;
    ctx.translate(sx, sy);
  }

  // Deep underground cavern cached gradient background
  ctx.fillStyle = cachedBgGrad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle glowing cobalt-vein ambient light pools
  const ambientGlow = 0.08 + Math.sin(player.pulsePhase * 0.8) * 0.025;
  const veinSpots = [
    { x: 90, y: 80, r: 140, color: `rgba(0, 229, 255, ${ambientGlow})` },
    { x: canvas.width - 100, y: canvas.height - 90, r: 160, color: `rgba(30, 107, 255, ${ambientGlow * 1.3})` },
  ];
  veinSpots.forEach((spot) => {
    const g = ctx.createRadialGradient(spot.x, spot.y, 10, spot.x, spot.y, spot.r);
    g.addColorStop(0, spot.color);
    g.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  });

  // Subtle floating cobalt dust particles (batched without save/restore)
  ctx.fillStyle = "#00e5ff";
  bgParticles.forEach((bp) => {
    ctx.globalAlpha = bp.alpha;
    ctx.beginPath();
    ctx.arc(bp.x, bp.y, bp.r, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;

  // Detailed Mine Grid Tiles (Captured, Trail, and Unclaimed)
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const x = c * CELL_SIZE;
      const y = r * CELL_SIZE;
      const pad = 2;
      const inner = CELL_SIZE - pad * 2;

      if (grid[r][c] === CAPTURED) {
        // Glowing cobalt-alloy captured plate
        ctx.fillStyle = "rgba(30, 107, 255, 0.34)";
        ctx.fillRect(x + pad, y + pad, inner, inner);

        ctx.strokeStyle = "rgba(0, 229, 255, 0.35)";
        ctx.lineWidth = 1;
        ctx.strokeRect(x + pad + 0.5, y + pad + 0.5, inner - 1, inner - 1);
      } else if (grid[r][c] === TRAIL) {
        // Active energy trail tile
        ctx.fillStyle = "rgba(0, 229, 255, 0.42)";
        ctx.fillRect(x + 4, y + 4, CELL_SIZE - 8, CELL_SIZE - 8);

        ctx.strokeStyle = "#00e5ff";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x + 4, y + 4, CELL_SIZE - 8, CELL_SIZE - 8);
      } else {
        // Recessed mine chamber tile with subtle corner highlight
        ctx.fillStyle = "rgba(10, 22, 44, 0.35)";
        ctx.fillRect(x + pad, y + pad, inner, inner);

        ctx.fillStyle = "rgba(0, 229, 255, 0.14)";
        ctx.fillRect(x + pad + 2, y + pad + 2, 2, 2);
      }
    }
  }

  // Crisp grid lines (batched into a single draw call)
  ctx.strokeStyle = "rgba(0, 229, 255, 0.12)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let c = 0; c <= GRID_COLS; c++) {
    ctx.moveTo(c * CELL_SIZE, 0);
    ctx.lineTo(c * CELL_SIZE, canvas.height);
  }
  for (let r = 0; r <= GRID_ROWS; r++) {
    ctx.moveTo(0, r * CELL_SIZE);
    ctx.lineTo(canvas.width, r * CELL_SIZE);
  }
  ctx.stroke();

  // Angled Bumpers (with hit flash & glow)
  activeBumpers.forEach((b) => {
    const x = b.col * CELL_SIZE;
    const y = b.row * CELL_SIZE;
    const flash = b.hitFlash || 0;
    ctx.save();
    ctx.strokeStyle = flash > 0.2 ? "#ffffff" : "#00e5ff";
    ctx.shadowColor = "#00e5ff";
    ctx.shadowBlur = 12 + flash * 16;
    ctx.lineWidth = 5 + flash * 3;
    ctx.lineCap = "round";

    ctx.beginPath();
    if (b.type === "/") {
      ctx.moveTo(x + 8, y + CELL_SIZE - 8);
      ctx.lineTo(x + CELL_SIZE - 8, y + 8);
    } else {
      ctx.moveTo(x + 8, y + 8);
      ctx.lineTo(x + CELL_SIZE - 8, y + CELL_SIZE - 8);
    }
    ctx.stroke();
    ctx.restore();
  });

  // Magnetic Ore Tremors (glowing magnetic aura + pulsing core)
  activeTremors.forEach((t, idx) => {
    const cx = t.renderX;
    const cy = t.renderY;
    const pulse = Math.sin(player.pulsePhase * 1.6 + idx) * 1.5;

    ctx.save();
    // Outer magnetic field aura
    ctx.globalAlpha = 0.35 + Math.sin(player.pulsePhase * 2 + idx) * 0.15;
    ctx.strokeStyle = "#ff4d6d";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(cx, cy, CELL_SIZE * 0.46 + pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Glowing ore core
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#ff4d6d";
    ctx.shadowColor = "#ff4d6d";
    ctx.shadowBlur = 18 + pulse * 2;
    ctx.beginPath();
    ctx.arc(cx, cy, CELL_SIZE * 0.3 + pulse * 0.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#ffd6de";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Bright inner spark
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#fff0f3";
    ctx.beginPath();
    ctx.arc(cx, cy, CELL_SIZE * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Collectible Cobalt Coins
  activeCoins.forEach((coin) => {
    const cx = coin.col * CELL_SIZE + CELL_SIZE / 2;
    const bob = Math.sin(player.pulsePhase * 1.4 + coin.col) * 2.5;
    const cy = coin.row * CELL_SIZE + CELL_SIZE / 2 + bob;

    ctx.save();
    ctx.shadowColor = "#ffd166";
    ctx.shadowBlur = 14;
    ctx.fillStyle = "#ffd166";
    ctx.beginPath();
    ctx.arc(cx, cy, CELL_SIZE * 0.22, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = 2;
    ctx.strokeStyle = "#fff3b0";
    ctx.stroke();
    ctx.restore();
  });

  // Player Boundary Wheel (smooth rotation + idle/movement animation)
  const px = player.renderX;
  const py = player.renderY;
  const idlePulse = Math.sin(player.pulsePhase) * 1.2 * (1 - player.moveBlend);
  const moveScale = 1 + player.moveBlend * 0.08;
  const radius = CELL_SIZE * 0.34 * moveScale + idlePulse;

  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(player.rotation);

  ctx.shadowColor = "#00e5ff";
  ctx.shadowBlur = 14 + player.moveBlend * 10 + idlePulse * 2;
  ctx.fillStyle = "#1e6bff";
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.lineWidth = 2.8 + player.moveBlend * 0.8;
  ctx.strokeStyle = "#00e5ff";
  ctx.stroke();

  // Subtle rotating wheel spokes
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(230, 244, 255, 0.55)";
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 4; i++) {
    const angle = (Math.PI / 2) * i;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * (radius * 0.35), Math.sin(angle) * (radius * 0.35));
    ctx.lineTo(Math.cos(angle) * (radius * 0.85), Math.sin(angle) * (radius * 0.85));
    ctx.stroke();
  }

  ctx.fillStyle = "#e6f4ff";
  ctx.beginPath();
  ctx.arc(0, 0, radius * (0.32 + player.moveBlend * 0.08), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Sparkle particles
  particles.forEach((p) => {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Floating reward text (+25)
  floatingTexts.forEach((ft) => {
    ctx.save();
    ctx.globalAlpha = Math.max(0, ft.life);
    ctx.font = "bold 16px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffd166";
    ctx.shadowColor = "#000000";
    ctx.shadowBlur = 6;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  });

  // Glowing impact rings
  impactRings.forEach((ring) => {
    ctx.save();
    ctx.globalAlpha = Math.max(0, ring.life);
    ctx.strokeStyle = ring.color;
    ctx.shadowColor = ring.color;
    ctx.shadowBlur = 14;
    ctx.lineWidth = 3 * ring.life;
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  });

  ctx.restore();
}

// 13. Coin Spawning & Sparkle Effects
function spawnCoins(count) {
  activeCoins = [];
  let attempts = 0;
  while (activeCoins.length < count && attempts < 200) {
    attempts++;
    const col = 1 + Math.floor(Math.random() * (GRID_COLS - 2));
    const row = 1 + Math.floor(Math.random() * (GRID_ROWS - 2));
    const occupied =
      grid[row][col] !== EMPTY ||
      activeCoins.some((c) => c.col === col && c.row === row) ||
      activeTremors.some((t) => t.col === col && t.row === row);
    if (!occupied) {
      activeCoins.push({ col, row });
    }
  }
}

function spawnCoinEffects(col, row) {
  const cx = col * CELL_SIZE + CELL_SIZE / 2;
  const cy = row * CELL_SIZE + CELL_SIZE / 2;
  const colors = ["#ffd166", "#00e5ff", "#ffffff"];

  for (let i = 0; i < 12; i++) {
    const angle = (Math.PI * 2 * i) / 12 + Math.random() * 0.3;
    const speed = 1.4 + Math.random() * 2.2;
    particles.push({
      x: cx,
      y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 2.5 + Math.random() * 2.5,
      color: colors[i % colors.length],
      life: 1,
    });
  }

  floatingTexts.push({
    x: cx,
    y: cy - 8,
    text: "+25",
    life: 1,
  });
}

function updateBackgroundParticles() {
  for (const bp of bgParticles) {
    bp.x += bp.vx;
    bp.y += bp.vy;
    if (bp.y < -4) bp.y = canvas.height + 4;
    if (bp.x < -4) bp.x = canvas.width + 4;
    if (bp.x > canvas.width + 4) bp.x = -4;
  }
}

function spawnCelebrationEffects() {
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;
  const colors = ["#00e5ff", "#ffd166", "#4ade80", "#ffffff"];

  for (let i = 0; i < 28; i++) {
    const angle = (Math.PI * 2 * i) / 28 + Math.random() * 0.2;
    const speed = 2 + Math.random() * 3.5;
    particles.push({
      x: cx,
      y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 3 + Math.random() * 3,
      color: colors[i % colors.length],
      life: 1.2,
    });
  }

  floatingTexts.push({
    x: cx,
    y: cy - 20,
    text: "SECTOR SECURED!",
    life: 1.3,
  });

  // Animate celebration particles behind the completion overlay
  function animateCelebration() {
    if (isPlaying || (particles.length === 0 && floatingTexts.length === 0)) return;
    updateEffects();
    draw();
    requestAnimationFrame(animateCelebration);
  }
  requestAnimationFrame(animateCelebration);
}

function triggerCollisionFeedback(col, row, color, intensity, duration) {
  shakeIntensity = intensity;
  shakeTime = duration;
  impactRings.push({
    x: col * CELL_SIZE + CELL_SIZE / 2,
    y: row * CELL_SIZE + CELL_SIZE / 2,
    radius: CELL_SIZE * 0.25,
    color,
    life: 1,
  });
}

function updateEffects() {
  for (let i = impactRings.length - 1; i >= 0; i--) {
    const ring = impactRings[i];
    ring.radius += 2.2;
    ring.life -= 0.06;
    if (ring.life <= 0) impactRings.splice(i, 1);
  }
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vx *= 0.94;
    p.vy *= 0.94;
    p.life -= 0.045;
    if (p.life <= 0) particles.splice(i, 1);
  }

  for (let i = floatingTexts.length - 1; i >= 0; i--) {
    const ft = floatingTexts[i];
    ft.y -= 0.9;
    ft.life -= 0.03;
    if (ft.life <= 0) floatingTexts.splice(i, 1);
  }
}

// 15. Achievement System
let toastTimeout = null;

function unlockAchievement(id) {
  if (unlockedAchievements.has(id)) return;
  const ach = ACHIEVEMENTS[id];
  if (!ach) return;

  unlockedAchievements.add(id);
  score += ach.bonus;
  updateHUD();

  achievementTitle.textContent = ach.title;
  achievementDesc.textContent = ach.desc;
  achievementToast.classList.remove("hidden");
  requestAnimationFrame(() => {
    achievementToast.classList.add("show");
  });

  if (toastTimeout) clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    achievementToast.classList.remove("show");
    setTimeout(() => {
      achievementToast.classList.add("hidden");
    }, 350);
  }, 3000);
}
let audioCtx = null;

function playSound(type) {
  try {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    if (type === "move") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(220, now);
      gain.gain.setValueAtTime(0.025, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      osc.start(now);
      osc.stop(now + 0.04);
    } else if (type === "coin") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(587, now);
      osc.frequency.setValueAtTime(880, now + 0.06);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.start(now);
      osc.stop(now + 0.18);
    } else if (type === "bumper") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(660, now + 0.08);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.start(now);
      osc.stop(now + 0.1);
    } else if (type === "hit") {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.25);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.start(now);
      osc.stop(now + 0.26);
    } else if (type === "win") {
      [523, 659, 784].forEach((freq, idx) => {
        const noteOsc = audioCtx.createOscillator();
        const noteGain = audioCtx.createGain();
        noteOsc.type = "triangle";
        noteOsc.frequency.setValueAtTime(freq, now + idx * 0.08);
        noteGain.gain.setValueAtTime(0.08, now + idx * 0.08);
        noteGain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.22);
        noteOsc.connect(noteGain);
        noteGain.connect(audioCtx.destination);
        noteOsc.start(now + idx * 0.08);
        noteOsc.stop(now + idx * 0.08 + 0.22);
      });
    }
  } catch (e) {
    // Ignore audio errors if blocked by browser policy
  }
}
