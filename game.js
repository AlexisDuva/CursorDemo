(() => {
  "use strict";

  if (!CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h) {
      this.rect(x, y, w, h);
    };
  }

  const GRID = 20;
  const TICK_MS = 140;
  const STORAGE_KEY = "snake-best-score";

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const scoreEl = document.getElementById("score");
  const bestEl = document.getElementById("best");
  const statusEl = document.getElementById("status");
  const overlay = document.getElementById("overlay");
  const overlayText = document.getElementById("overlay-text");
  const overlayBtn = document.getElementById("overlay-btn");
  const btnPause = document.getElementById("btn-pause");
  const btnRestart = document.getElementById("btn-restart");

  const cell = canvas.width / GRID;

  const DIRS = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 },
  };

  const OPPOSITE = {
    up: "down",
    down: "up",
    left: "right",
    right: "left",
  };

  let snake;
  let direction;
  let nextDirection;
  let food;
  let score;
  let best;
  let state; // "ready" | "playing" | "paused" | "over"
  let lastTick = 0;
  let rafId = 0;

  function loadBest() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const n = Number.parseInt(raw, 10);
      return Number.isFinite(n) && n >= 0 ? n : 0;
    } catch {
      return 0;
    }
  }

  function saveBest(value) {
    try {
      localStorage.setItem(STORAGE_KEY, String(value));
    } catch {
      // Keep the in-memory best; persistence is best-effort.
    }
  }

  function randomEmptyCell() {
    const occupied = new Set(snake.map((s) => `${s.x},${s.y}`));
    const empties = [];
    for (let y = 0; y < GRID; y += 1) {
      for (let x = 0; x < GRID; x += 1) {
        const key = `${x},${y}`;
        if (!occupied.has(key)) empties.push({ x, y });
      }
    }
    if (empties.length === 0) return null;
    return empties[Math.floor(Math.random() * empties.length)];
  }

  function resetGame() {
    const mid = Math.floor(GRID / 2);
    snake = [
      { x: mid, y: mid },
      { x: mid - 1, y: mid },
      { x: mid - 2, y: mid },
    ];
    direction = "right";
    nextDirection = "right";
    score = 0;
    food = randomEmptyCell();
    scoreEl.textContent = "0";
  }

  function setState(next) {
    state = next;
    if (state === "ready") {
      statusEl.textContent = "Press Start to play";
      overlay.hidden = false;
      overlayText.textContent = "Snake";
      overlayBtn.textContent = "Start";
      btnPause.disabled = true;
      btnPause.textContent = "Pause";
    } else if (state === "playing") {
      statusEl.textContent = "Playing";
      overlay.hidden = true;
      btnPause.disabled = false;
      btnPause.textContent = "Pause";
    } else if (state === "paused") {
      statusEl.textContent = "Paused";
      overlay.hidden = false;
      overlayText.textContent = "Paused";
      overlayBtn.textContent = "Resume";
      btnPause.disabled = false;
      btnPause.textContent = "Resume";
    } else if (state === "over") {
      statusEl.textContent = "Game Over — press Enter or Restart";
      overlay.hidden = false;
      overlayText.textContent = `Game Over · ${score}`;
      overlayBtn.textContent = "Restart";
      btnPause.disabled = true;
      btnPause.textContent = "Pause";
    }
  }

  function draw() {
    ctx.fillStyle = "#c5d9b8";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // subtle grid
    ctx.strokeStyle = "rgba(143, 168, 122, 0.35)";
    ctx.lineWidth = 1;
    for (let i = 0; i <= GRID; i += 1) {
      const p = i * cell;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, canvas.height);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(canvas.width, p);
      ctx.stroke();
    }

    if (food) {
      const pad = cell * 0.18;
      ctx.fillStyle = "#c45c26";
      ctx.beginPath();
      ctx.roundRect(
        food.x * cell + pad,
        food.y * cell + pad,
        cell - pad * 2,
        cell - pad * 2,
        cell * 0.25
      );
      ctx.fill();
    }

    snake.forEach((segment, i) => {
      const pad = cell * 0.08;
      ctx.fillStyle = i === 0 ? "#1e3d1a" : "#2d5a27";
      ctx.beginPath();
      ctx.roundRect(
        segment.x * cell + pad,
        segment.y * cell + pad,
        cell - pad * 2,
        cell - pad * 2,
        cell * 0.2
      );
      ctx.fill();
    });
  }

  function step() {
    direction = nextDirection;
    const d = DIRS[direction];
    const head = snake[0];
    const newHead = { x: head.x + d.x, y: head.y + d.y };

    if (
      newHead.x < 0 ||
      newHead.x >= GRID ||
      newHead.y < 0 ||
      newHead.y >= GRID
    ) {
      endGame();
      return;
    }

    const growing = Boolean(food && newHead.x === food.x && newHead.y === food.y);
    const bodyToCheck = growing ? snake : snake.slice(0, -1);
    if (bodyToCheck.some((s) => s.x === newHead.x && s.y === newHead.y)) {
      endGame();
      return;
    }

    snake.unshift(newHead);

    if (food && newHead.x === food.x && newHead.y === food.y) {
      score += 1;
      scoreEl.textContent = String(score);
      if (score > best) {
        best = score;
        bestEl.textContent = String(best);
        saveBest(best);
      }
      food = randomEmptyCell();
      if (!food) {
        // filled the board
        endGame();
        return;
      }
    } else {
      snake.pop();
    }
  }

  function endGame() {
    setState("over");
  }

  function queueDirection(dir) {
    if (!DIRS[dir]) return;
    if (state === "ready") {
      startPlaying();
    }
    if (state !== "playing") return;
    if (OPPOSITE[dir] === direction) return;
    nextDirection = dir;
  }

  function startPlaying() {
    if (state === "over" || state === "ready") {
      resetGame();
    }
    setState("playing");
    lastTick = performance.now();
  }

  function togglePause() {
    if (state === "playing") {
      setState("paused");
    } else if (state === "paused") {
      setState("playing");
      lastTick = performance.now();
    }
  }

  function restart() {
    resetGame();
    setState("playing");
    lastTick = performance.now();
    draw();
  }

  function loop(now) {
    rafId = requestAnimationFrame(loop);
    if (state === "playing") {
      if (now - lastTick >= TICK_MS) {
        lastTick = now;
        step();
      }
    }
    draw();
  }

  function onKeyDown(e) {
    const key = e.key.toLowerCase();

    if (key === " " || key === "spacebar") {
      e.preventDefault();
      if (state === "playing" || state === "paused") togglePause();
      return;
    }

    if (key === "enter") {
      if (state === "over" || state === "ready") {
        e.preventDefault();
        restart();
      } else if (state === "paused") {
        e.preventDefault();
        setState("playing");
        lastTick = performance.now();
      }
      return;
    }

    const map = {
      arrowup: "up",
      w: "up",
      arrowdown: "down",
      s: "down",
      arrowleft: "left",
      a: "left",
      arrowright: "right",
      d: "right",
    };

    const dir = map[key];
    if (dir) {
      e.preventDefault();
      queueDirection(dir);
    }
  }

  // Init
  best = loadBest();
  bestEl.textContent = String(best);
  resetGame();
  setState("ready");
  draw();
  rafId = requestAnimationFrame(loop);

  overlayBtn.addEventListener("click", () => {
    if (state === "ready" || state === "over") restart();
    else if (state === "paused") {
      setState("playing");
      lastTick = performance.now();
    }
  });

  btnPause.addEventListener("click", () => togglePause());
  btnRestart.addEventListener("click", () => restart());

  document.querySelectorAll(".dpad-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      queueDirection(btn.getAttribute("data-dir"));
    });
  });

  window.addEventListener("keydown", onKeyDown);
})();
