/**
 * Sopa de letras. Uses the site's level picker, streak storage, clock,
 * and share text. The board comes from the daily generator.
 */

import { SOPA_LEVELS, generateSopa } from "./sopa-gen.mjs";

export const SOPA_COPY = {
  es: {
    puzzleSopaName: "Sopa de letras",
    puzzleSopaBlurb: "Palabras escondidas en la cuadrícula.",
    shareSopa: "PuzzleHoy · Sopa de letras",
    sopaHowTitle: "Cómo se juega la sopa de letras",
    sopaRule1: "Encuentra cada palabra de la lista.",
    sopaRule2: "Van en línea recta: horizontal, vertical o diagonal.",
    sopaRule3: "Se leen hacia delante.",
    sopaRule3Back: "También pueden leerse al revés.",
    sopaRule4: "Arrastra de la primera letra a la última, o toca una y después la otra.",
    sopaTip: "Las que encuentres se marcan en la cuadrícula y se tachan en la lista. La eñe es su propia letra.",
    sopaWinTitle: "Esa era la sopa.",
    sopaWinBody: "Encontraste todas las palabras. Mañana hay otra.",
    sopaWords: "Palabras",
    sopaMiss: "Esa línea no está en la lista.",
    sopaAgain: "Esa ya está.",
    sopaPickEnd: "Ahora toca la última letra.",
    sopaCell: "Fila {row}, columna {col}, {letter}",
    sopaFoundWord: "Encontraste {word}.",
    sopaWord: "{word}, por encontrar",
    sopaError: "No se pudo armar la sopa de hoy en este navegador.",
    backHome: "Volver",
    time: "Tiempo",
    replayNote: "Si la recorres otra vez, el tiempo guardado no cambia.",
    shareHint: "El texto no muestra la solución.",
    share: "Compartir",
    restart: "Reiniciar",
    howTo: "Cómo se juega",
    retry: "Volver a intentar",
    statsTitle: "Estadísticas",
    dayNote: "El día cambia a medianoche, hora de Nueva York.",
    close: "Cerrar",
    levelBest: "Mejor tiempo",
    noStats: "Todavía no hay racha. Cuando termines el de hoy, empieza en uno.",
    streak: "Racha",
    bestStreak: "Mejor racha",
    solvedDays: "Días resueltos",
    avgTime: "Tiempo medio",
    solvedIn: "Resuelto en",
    copied: "Copiado",
    copyFailed: "No se pudo copiar. Selecciona el texto y cópialo a mano.",
    levelLabel: "Nivel",
    level_basic: "Básico",
    level_intermediate: "Intermedio",
    level_advanced: "Avanzado",
    doneToday: "Listo hoy",
    pending: "Pendiente",
    streakOne: "Racha: 1 día",
    streakMany: "Racha: {n} días",
  },
  en: {
    puzzleSopaName: "Word search",
    puzzleSopaBlurb: "Words hidden in the grid.",
    shareSopa: "PuzzleHoy · Word search",
    sopaHowTitle: "How to play the word search",
    sopaRule1: "Find every word on the list.",
    sopaRule2: "They sit in a straight line: across, down, or diagonal.",
    sopaRule3: "They read forwards.",
    sopaRule3Back: "They can also read backwards.",
    sopaRule4: "Drag from the first letter to the last, or tap one and then the other.",
    sopaTip: "Found words are marked on the grid and crossed off the list. Ñ is its own letter.",
    sopaWinTitle: "That was the word search.",
    sopaWinBody: "You found every word. There’s another one tomorrow.",
    sopaWords: "Words",
    sopaMiss: "That line isn’t on the list.",
    sopaAgain: "Already found.",
    sopaPickEnd: "Now tap the last letter.",
    sopaCell: "Row {row}, column {col}, {letter}",
    sopaFoundWord: "You found {word}.",
    sopaWord: "{word}, still hidden",
    sopaError: "Today’s word search couldn’t be built in this browser.",
    backHome: "Back",
    time: "Time",
    replayNote: "Walking it again won’t change the time that’s saved.",
    shareHint: "The text doesn’t reveal the solution.",
    share: "Share",
    restart: "Start over",
    howTo: "How to play",
    retry: "Try again",
    statsTitle: "Stats",
    dayNote: "The day changes at midnight, New York time.",
    close: "Close",
    levelBest: "Best time",
    noStats: "No streak yet. Finish today’s puzzle and it starts at one.",
    streak: "Streak",
    bestStreak: "Best streak",
    solvedDays: "Days solved",
    avgTime: "Average time",
    solvedIn: "Solved in",
    copied: "Copied",
    copyFailed: "Couldn’t copy. Select the text and copy it yourself.",
    levelLabel: "Level",
    level_basic: "Basic",
    level_intermediate: "Intermediate",
    level_advanced: "Advanced",
    doneToday: "Done today",
    pending: "Still open",
    streakOne: "Streak: 1 day",
    streakMany: "Streak: {n} days",
  },
};

const LEVEL_KEY = "stagewise.sopa.level";

function storageKeys(language) {
  if (language === "en") {
    return {
      progress: "stagewise.progress.sopa.en.v2",
      levels: "stagewise.stats.sopa.en.levels.v1",
      day: "sopa.en",
    };
  }
  return {
    progress: "stagewise.progress.sopa.v2",
    levels: "stagewise.stats.sopa.levels.v1",
    day: "sopa",
  };
}
const MARKS = ["#146b45", "#8d3b24", "#2c3d55", "#6b4c8a", "#0f6e78", "#8a5a14", "#3e6b32", "#8a3a58", "#3d4e8a", "#6e4a2c"];

function snapLine(size, start, end) {
  if (start === end) return [start];
  const r1 = Math.floor(start / size);
  const c1 = start % size;
  const r2 = Math.floor(end / size);
  const c2 = end % size;
  const dr = r2 - r1;
  const dc = c2 - c1;
  const adr = Math.abs(dr);
  const adc = Math.abs(dc);
  let sr;
  let sc;
  let len;
  if (adr > adc * 2) {
    sr = Math.sign(dr);
    sc = 0;
    len = adr;
  } else if (adc > adr * 2) {
    sr = 0;
    sc = Math.sign(dc);
    len = adc;
  } else {
    sr = Math.sign(dr) || 0;
    sc = Math.sign(dc) || 0;
    len = Math.min(adr, adc);
  }
  const cells = [];
  for (let i = 0; i <= len; i++) {
    const r = r1 + sr * i;
    const c = c1 + sc * i;
    if (r < 0 || c < 0 || r >= size || c >= size) break;
    cells.push(r * size + c);
  }
  return cells;
}

function exactLine(size, start, end) {
  if (start === end) return [start];
  const r1 = Math.floor(start / size);
  const c1 = start % size;
  const r2 = Math.floor(end / size);
  const c2 = end % size;
  const dr = r2 - r1;
  const dc = c2 - c1;
  const adr = Math.abs(dr);
  const adc = Math.abs(dc);
  if (adr !== 0 && adc !== 0 && adr !== adc) return null;
  const sr = Math.sign(dr);
  const sc = Math.sign(dc);
  const steps = Math.max(adr, adc);
  const cells = [];
  for (let i = 0; i <= steps; i++) cells.push((r1 + sr * i) * size + (c1 + sc * i));
  return cells;
}

export function mountSopa(root, date, api) {
  root.innerHTML = `
    <section class="play">
      <p class="back"><a href="#"></a></p>
      <h2 class="tagline"></h2>
      <p class="rule-line"></p>
      <div class="levels sopa-levels" role="radiogroup"></div>
      <div class="sopa-error" hidden>
        <p class="sopa-error-text"></p>
        <button type="button" class="btn retry"></button>
      </div>
      <div class="sopa-ready">
        <ul class="sopa-words" lang="es"></ul>
        <div class="board-card">
          <div class="sopa-board" role="group">
            <div class="sopa-tiles" aria-hidden="true"></div>
            <svg class="sopa-marks" aria-hidden="true"></svg>
            <div class="sopa-cells" role="grid"></div>
          </div>
        </div>
        <div class="meters">
          <p class="meter"><span class="time-label"></span><strong class="clock">0:00</strong></p>
          <p class="meter"><span class="words-label"></span><strong class="moves">0</strong></p>
        </div>
        <p class="note"></p>
        <div class="win" hidden>
          <h2></h2>
          <p class="win-body"></p>
          <p class="official"></p>
          <p class="hint replay"></p>
          <p class="hint share-hint"></p>
          <button type="button" class="btn primary share"></button>
          <textarea class="manual sopa-manual" hidden readonly></textarea>
        </div>
        <div class="actions">
          <button type="button" class="btn restart"></button>
          <button type="button" class="btn help"></button>
        </div>
      </div>
    </section>
    <aside class="side">
      <section class="card">
        <h2 class="stats-title"></h2>
        <div class="stats"></div>
        <p class="level-best-label"></p>
        <div class="level-stats"></div>
        <div class="side-share" hidden>
          <button type="button" class="btn primary wide share"></button>
          <p class="hint share-hint"></p>
        </div>
      </section>
      <p class="day-note"></p>
    </aside>
    <dialog>
      <div class="dialog-card">
        <h2 class="how"></h2>
        <ol class="rules"><li></li><li></li><li></li><li></li></ol>
        <p class="tip"></p>
        <button type="button" class="btn close"></button>
      </div>
    </dialog>
  `;

  const levelsEl = root.querySelector(".sopa-levels");
  const errorEl = root.querySelector(".sopa-error");
  const errorText = root.querySelector(".sopa-error-text");
  const readyEl = root.querySelector(".sopa-ready");
  const wordsEl = root.querySelector(".sopa-words");
  const boardEl = root.querySelector(".sopa-board");
  const tilesEl = root.querySelector(".sopa-tiles");
  const marksEl = root.querySelector(".sopa-marks");
  const cellsEl = root.querySelector(".sopa-cells");
  const noteEl = root.querySelector(".note");
  const winEl = root.querySelector(".win");
  const dialog = root.querySelector("dialog");
  const manual = root.querySelector(".sopa-manual");
  const sideShare = root.querySelector(".side-share");

  let level = api.readLevel(LEVEL_KEY);
  let boardLang = api.getLang() === "en" ? "en" : "es";
  let levelStats = api.readLevelStats(storageKeys(boardLang).levels);
  let dayStats = api.loadStats(storageKeys(boardLang).day);
  let progress = readProgress();
  let board = null;
  let found = new Set();
  let moves = 0;
  let elapsed = 0;
  let runningAt = null;
  let finished = false;
  let started = false;
  let active = false;
  let anchor = null;
  let dragging = false;
  let dragFrom = -1;
  let moved = false;
  let preview = [];
  let cursor = 0;
  let cells = [];
  let note = "";

  root.querySelector(".restart").addEventListener("click", restart);
  root.querySelector(".retry").addEventListener("click", () => loadLevel());
  root.querySelector(".help").addEventListener("click", () => dialog.showModal());
  root.querySelector(".close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  root.querySelectorAll(".share").forEach((button) => button.addEventListener("click", () => share()));
  levelsEl.addEventListener("click", (event) => {
    const button = event.target instanceof Element ? event.target.closest("[data-level]") : null;
    if (!button || button.dataset.level === level) return;
    switchLevel(button.dataset.level);
  });

  boardEl.addEventListener("pointerdown", onPointerDown);
  boardEl.addEventListener("pointermove", onPointerMove);
  boardEl.addEventListener("pointerup", onPointerUp);
  boardEl.addEventListener("pointercancel", onPointerCancel);
  boardEl.addEventListener("contextmenu", (event) => event.preventDefault());
  cellsEl.addEventListener("keydown", onKeyDown);

  function readProgress() {
    const saved = api.read(storageKeys(boardLang).progress);
    const empty = { basic: null, intermediate: null, advanced: null };
    if (!saved || saved.date !== date || !saved.levels) return empty;
    for (const id of Object.keys(empty)) {
      const levelSave = saved.levels[id];
      if (!levelSave || !Array.isArray(levelSave.found)) empty[id] = null;
      else empty[id] = levelSave;
    }
    return empty;
  }

  function now() {
    return elapsed + (runningAt !== null ? performance.now() - runningAt : 0);
  }

  function stopClock() {
    if (runningAt !== null) {
      elapsed += performance.now() - runningAt;
      runningAt = null;
    }
  }

  function startClock() {
    if (runningAt === null && active && !finished && !document.hidden) runningAt = performance.now();
  }

  function saveProgress() {
    if (!board) return;
    progress[level] = {
      found: [...found],
      moves,
      elapsedMs: Math.round(now()),
      finished,
      started,
    };
    try {
      localStorage.setItem(storageKeys(boardLang).progress, JSON.stringify({ date, levels: progress }));
    } catch {
      /* The puzzle still plays if storage is blocked. */
    }
  }

  function saveLevel(next) {
    try {
      localStorage.setItem(LEVEL_KEY, next);
    } catch {
      /* Same as the other puzzles: the picker still works for this visit. */
    }
  }

  function cellAt(x, y) {
    if (!board) return -1;
    const rect = boardEl.getBoundingClientRect();
    const lx = x - rect.left;
    const ly = y - rect.top;
    if (lx < 0 || ly < 0 || lx >= rect.width || ly >= rect.height) return -1;
    const size = board.size;
    const col = Math.min(size - 1, Math.max(0, Math.floor((lx / rect.width) * size)));
    const row = Math.min(size - 1, Math.max(0, Math.floor((ly / rect.height) * size)));
    return row * size + col;
  }

  function readCells(line) {
    return line.map((index) => board.letters[index]).join("");
  }

  function matchIndex(line, skipFound) {
    if (!line || line.length < 2) return -1;
    const forward = readCells(line);
    const backward = readCells(line.slice().reverse());
    for (let i = 0; i < board.words.length; i++) {
      if (skipFound && found.has(i)) continue;
      const plain = board.words[i].plain;
      if (plain === forward || plain === backward) return i;
    }
    return -1;
  }

  function markStart() {
    if (started || finished) return;
    started = true;
    api.track("start-sopa");
    startClock();
  }

  function shake() {
    boardEl.classList.remove("shake");
    void boardEl.offsetWidth;
    boardEl.classList.add("shake");
  }

  function commit(line) {
    preview = [];
    anchor = null;
    if (!line || line.length < 2) {
      note = "";
      paint();
      return;
    }
    const fresh = matchIndex(line, true);
    if (fresh >= 0) {
      found.add(fresh);
      moves += 1;
      note = "";
      api.announce(api.format(api.text("sopaFoundWord"), { word: board.words[fresh].text }));
      if (found.size === board.words.length) finish();
      else {
        saveProgress();
        paint();
      }
      return;
    }
    if (matchIndex(line, false) >= 0) note = api.text("sopaAgain");
    else {
      note = api.text("sopaMiss");
      shake();
      api.announce(note);
    }
    paint();
  }

  function finish() {
    finished = true;
    stopClock();
    const ms = now();
    levelStats[level] = api.record(levelStats[level], date, ms, moves);
    try {
      localStorage.setItem(storageKeys(boardLang).levels, JSON.stringify(levelStats));
    } catch {
      /* Stats stay on screen for this visit. */
    }
    const already = !!dayStats.solves[date];
    dayStats = api.record(dayStats, date, ms, moves);
    if (!already) {
      api.saveStats(storageKeys(boardLang).day, dayStats);
      api.track("solve-sopa");
    }
    note = "";
    api.announce(api.text("sopaWinTitle"));
    saveProgress();
    paint();
    winEl.scrollIntoView({
      block: "nearest",
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  }

  function handleTap(cell) {
    if (finished || cell < 0) return;
    markStart();
    if (anchor === null) {
      anchor = cell;
      preview = [cell];
      note = api.text("sopaPickEnd");
      paint();
      return;
    }
    if (anchor === cell) {
      anchor = null;
      preview = [];
      note = "";
      paint();
      return;
    }
    const line = exactLine(board.size, anchor, cell);
    anchor = null;
    if (!line) {
      preview = [];
      note = api.text("sopaMiss");
      shake();
      api.announce(note);
      paint();
      return;
    }
    commit(line);
  }

  function onPointerDown(event) {
    if (finished || event.button !== 0 || !board) return;
    const cell = cellAt(event.clientX, event.clientY);
    if (cell < 0) return;
    event.preventDefault();
    dragging = true;
    dragFrom = cell;
    moved = false;
    cursor = cell;
    markStart();
    try {
      boardEl.setPointerCapture(event.pointerId);
    } catch {
      /* A tap still ends on pointerup. */
    }
  }

  function onPointerMove(event) {
    if (!dragging || !board) return;
    const cell = cellAt(event.clientX, event.clientY);
    if (cell < 0) return;
    if (cell !== dragFrom) moved = true;
    const next = snapLine(board.size, dragFrom, cell);
    if (next.join() === preview.join()) return;
    preview = next;
    paintMarks();
  }

  function onPointerUp(event) {
    if (!dragging || !board) return;
    dragging = false;
    const cell = cellAt(event.clientX, event.clientY);
    if (!moved) {
      preview = [];
      handleTap(dragFrom);
      return;
    }
    const end = cell < 0 ? preview[preview.length - 1] : cell;
    commit(snapLine(board.size, dragFrom, end));
  }

  function onPointerCancel() {
    if (!dragging) return;
    dragging = false;
    preview = [];
    note = "";
    paint();
  }

  function onKeyDown(event) {
    if (!board) return;
    const size = board.size;
    const move = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[event.key];
    if (move) {
      event.preventDefault();
      const row = Math.floor(cursor / size) + move[0];
      const col = (cursor % size) + move[1];
      if (row < 0 || col < 0 || row >= size || col >= size) return;
      cursor = row * size + col;
      cells[cursor].focus();
      paintCells();
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      handleTap(cursor);
      return;
    }
    if (event.key === "Escape") {
      anchor = null;
      preview = [];
      note = "";
      paint();
    }
  }

  function restart() {
    stopClock();
    found = new Set();
    moves = 0;
    elapsed = 0;
    finished = false;
    started = false;
    anchor = null;
    preview = [];
    note = "";
    saveProgress();
    paint();
  }

  function switchLevel(next) {
    if (next !== "basic" && next !== "intermediate" && next !== "advanced") return;
    if (next === level && board) return;
    stopClock();
    saveProgress();
    level = next;
    saveLevel(level);
    loadLevel();
  }

  function loadLevel() {
    try {
      board = generateSopa(date, level, boardLang);
      errorEl.hidden = true;
      readyEl.hidden = false;
    } catch {
      board = null;
      errorEl.hidden = false;
      readyEl.hidden = true;
      errorText.textContent = api.text("sopaError");
      paintChrome();
      return;
    }
    const saved = progress[level];
    found = new Set();
    moves = 0;
    elapsed = 0;
    finished = false;
    started = false;
    runningAt = null;
    anchor = null;
    preview = [];
    note = "";
    cursor = 0;
    if (saved && Array.isArray(saved.found) && saved.found.every((index) => Number.isInteger(index) && index >= 0 && index < board.words.length)) {
      for (const index of saved.found) found.add(index);
      moves = Number.isFinite(saved.moves) ? saved.moves : found.size;
      elapsed = Number.isFinite(saved.elapsedMs) ? saved.elapsedMs : 0;
      started = !!saved.started || found.size > 0;
      finished = !!saved.finished && found.size === board.words.length;
    }
    buildBoard();
    if (active && started && !finished) startClock();
    paint();
  }

  function buildBoard() {
    const size = board.size;
    boardEl.style.setProperty("--n", String(size));
    boardEl.setAttribute("aria-label", api.text("puzzleSopaName"));
    tilesEl.replaceChildren();
    cellsEl.replaceChildren();
    cells = [];
    for (let index = 0; index < size * size; index++) {
      const tile = document.createElement("span");
      tile.className = "sopa-tile";
      tilesEl.append(tile);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "sopa-cell";
      button.dataset.index = String(index);
      button.textContent = board.letters[index];
      cells.push(button);
      cellsEl.append(button);
    }
    wordsEl.lang = boardLang;
    wordsEl.replaceChildren();
    board.words.forEach((word) => {
      const item = document.createElement("li");
      item.lang = boardLang;
      item.textContent = word.text;
      wordsEl.append(item);
    });
    marksEl.setAttribute("viewBox", `0 0 ${size} ${size}`);
  }

  function center(index) {
    return {
      x: (index % board.size) + 0.5,
      y: Math.floor(index / board.size) + 0.5,
    };
  }

  function paintMarks() {
    const svg = "http://www.w3.org/2000/svg";
    marksEl.replaceChildren();
    const add = (line, color, opacity) => {
      if (!line || line.length < 2) return;
      const a = center(line[0]);
      const b = center(line[line.length - 1]);
      const node = document.createElementNS(svg, "line");
      node.setAttribute("x1", String(a.x));
      node.setAttribute("y1", String(a.y));
      node.setAttribute("x2", String(b.x));
      node.setAttribute("y2", String(b.y));
      node.setAttribute("stroke", color);
      node.setAttribute("stroke-width", "0.8");
      node.setAttribute("stroke-linecap", "round");
      node.setAttribute("opacity", String(opacity));
      marksEl.append(node);
    };
    found.forEach((index) => add(board.paths[index], MARKS[index % MARKS.length], 0.8));
    if (preview.length > 1) add(preview, "#8d3b24", 0.42);
    const previewSet = new Set(preview);
    cells.forEach((button, index) => {
      button.classList.toggle("is-preview", previewSet.has(index));
    });
  }

  function paintCells() {
    const size = board.size;
    cells.forEach((button, index) => {
      const row = Math.floor(index / size) + 1;
      const col = (index % size) + 1;
      button.tabIndex = index === cursor ? 0 : -1;
      button.setAttribute("role", "gridcell");
      button.setAttribute("aria-label", api.format(api.text("sopaCell"), {
        row,
        col,
        letter: board.letters[index],
      }));
    });
  }

  function paintClock() {
    const clock = root.querySelector(".clock");
    if (clock) clock.textContent = api.clock(finished || runningAt === null ? elapsed : now());
    const count = root.querySelector(".moves");
    if (count && board) count.textContent = `${found.size}/${board.words.length}`;
  }

  function paint() {
    if (!board) {
      paintChrome();
      return;
    }
    paintCells();
    paintMarks();
    wordsEl.querySelectorAll("li").forEach((item, index) => {
      const on = found.has(index);
      item.classList.toggle("is-found", on);
      item.setAttribute("aria-label", api.format(api.text(on ? "sopaFoundWord" : "sopaWord"), { word: board.words[index].text }));
    });
    noteEl.textContent = note;
    paintClock();
    const solve = levelStats[level].solves[date];
    winEl.hidden = !finished;
    const official = root.querySelector(".official");
    if (official) official.textContent = solve ? `${api.text("solvedIn")} ${api.clock(solve.ms)}` : "";
    sideShare.hidden = !solve || finished;
    paintChrome();
  }

  function paintChrome() {
    const put = (selector, value) => {
      const node = root.querySelector(selector);
      if (node) node.textContent = value;
    };
    put(".back a", api.text("backHome"));
    put(".tagline", api.text("puzzleSopaName"));
    put(".rule-line", api.text("puzzleSopaBlurb"));
    put(".time-label", api.text("time"));
    put(".words-label", api.text("sopaWords"));
    wordsEl.setAttribute("aria-label", api.text("sopaWords"));
    put(".win h2", api.text("sopaWinTitle"));
    put(".win-body", api.text("sopaWinBody"));
    put(".replay", api.text("replayNote"));
    root.querySelectorAll(".share-hint").forEach((node) => {
      node.textContent = api.text("shareHint");
    });
    root.querySelectorAll(".share").forEach((node) => {
      node.textContent = api.text("share");
    });
    put(".restart", api.text("restart"));
    put(".help", api.text("howTo"));
    put(".retry", api.text("retry"));
    put(".stats-title", api.text("statsTitle"));
    put(".day-note", api.text("dayNote"));
    put(".how", api.text("sopaHowTitle"));
    put(".tip", api.text("sopaTip"));
    put(".close", api.text("close"));
    put(".level-best-label", api.text("levelBest"));
    const rules = root.querySelectorAll(".rules li");
    const lines = [
      api.text("sopaRule1"),
      api.text("sopaRule2"),
      level === "advanced" ? api.text("sopaRule3Back") : api.text("sopaRule3"),
      api.text("sopaRule4"),
    ];
    rules.forEach((item, index) => {
      item.textContent = lines[index];
    });
    const stats = root.querySelector(".stats");
    if (stats) {
      stats.replaceChildren();
      const total = Object.keys(dayStats.solves).length;
      if (total === 0) {
        const empty = document.createElement("p");
        empty.textContent = api.text("noStats");
        stats.append(empty);
      } else {
        const grid = document.createElement("div");
        grid.className = "stat-grid";
        const average = api.average(dayStats);
        const rows = [
          [api.text("streak"), String(api.streak(dayStats, date))],
          [api.text("bestStreak"), String(api.bestStreak(dayStats))],
          [api.text("solvedDays"), String(total)],
          [api.text("avgTime"), average === null ? "—" : api.clock(average)],
        ];
        for (const [label, value] of rows) {
          const block = document.createElement("div");
          const span = document.createElement("span");
          span.textContent = label;
          const strong = document.createElement("strong");
          strong.textContent = value;
          block.append(span, strong);
          grid.append(block);
        }
        stats.append(grid);
      }
    }
    if (board) {
      api.levelButtons(levelsEl, SOPA_LEVELS, level, (id) => !!levelStats[id].solves[date]);
      api.levelBests(root.querySelector(".level-stats"), SOPA_LEVELS, level, levelStats);
    }
  }

  async function share() {
    const solve = levelStats[level] && levelStats[level].solves[date];
    if (!solve) return;
    const lang = api.getLang();
    const text = api.share(lang, "sopa", date, solve.ms, solve.moves, api.streak(dayStats, date), api.levelName(level));
    try {
      await navigator.clipboard.writeText(text);
      manual.hidden = true;
      api.toast(api.text("copied"));
    } catch {
      manual.hidden = false;
      manual.value = text;
      manual.focus();
      manual.select();
      api.announce(api.text("copyFailed"));
    }
  }

  document.addEventListener("visibilitychange", () => {
    if (!active) return;
    if (document.hidden) stopClock();
    else if (started && !finished) startClock();
    saveProgress();
    paintClock();
  });
  window.addEventListener("pagehide", () => {
    stopClock();
    saveProgress();
  });

  window.setInterval(() => {
    if (active && started && !finished) paintClock();
  }, 250);

  loadLevel();

  return {
    refresh() {
      const next = api.getLang() === "en" ? "en" : "es";
      if (next !== boardLang) {
        stopClock();
        saveProgress();
        boardLang = next;
        progress = readProgress();
        levelStats = api.readLevelStats(storageKeys(boardLang).levels);
        dayStats = api.loadStats(storageKeys(boardLang).day);
        loadLevel();
        return;
      }
      dayStats = api.loadStats(storageKeys(boardLang).day);
      paint();
    },
    setActive(on) {
      active = on;
      if (on && started && !finished) startClock();
      if (!on) {
        stopClock();
        saveProgress();
        paintClock();
      }
    },
  };
}
