/**
 * Sudoku. Uses the site's level picker, streak storage, clock, and share
 * text. The board comes from the daily generator.
 */

import { SUDOKU_LEVELS, generateSudoku } from "./sudoku-gen.mjs";

export const SUDOKU_COPY = {
  es: {
    puzzleName: "Sudoku",
    puzzleBlurb: "Del 1 al 9, una vez por fila, columna y caja.",
    shareName: "PuzzleHoy · Sudoku",
    howTitle: "Cómo se juega el sudoku",
    rule1: "Rellena la cuadrícula con números del 1 al 9.",
    rule2: "Cada fila, cada columna y cada caja de 3×3 lleva cada número una sola vez.",
    rule3: "Toca una casilla y luego un número. Las sombreadas ya vienen dadas.",
    rule4: "Con el teclado: flechas para moverte, números para escribir, Retroceso para borrar y N para las notas.",
    tip: "Las notas son apuntes a lápiz. Si un número se repite en la fila, la columna o la caja, se pone en rojo. Revisar compara con la solución solo cuando tú lo pides.",
    winTitle: "Ese era el sudoku.",
    winBody: "Completaste la cuadrícula. Mañana hay otro.",
    erase: "Borrar",
    notes: "Notas",
    undo: "Deshacer",
    check: "Revisar",
    checkNone: "Todavía no hay números tuyos que revisar.",
    checkOk: "Por ahora, todo encaja.",
    checkBadOne: "Hay 1 que no encaja.",
    checkBad: "Hay {n} que no encajan.",
    notesOn: "Notas activadas.",
    notesOff: "Notas desactivadas.",
    filled: "Puestas",
    numbers: "Números",
    tools: "Acciones",
    given: "dada",
    empty: "vacía",
    conflict: "repetido",
    wrong: "no encaja",
    cell: "Fila {row}, columna {col}, {value}",
    cellNotes: "notas {notes}",
    placed: "{n} en la fila {row}, columna {col}.",
    erased: "Casilla borrada.",
    error: "No se pudo armar el sudoku de hoy en este navegador.",
    understood: "Entendido",
    backHome: "Volver",
    time: "Tiempo",
    replayNote: "Si lo recorres otra vez, el tiempo guardado no cambia.",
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
    miniStats: "Racha {streak} · Mejor {best} · Días {days} · Medio {avg}",
    miniLevels: "{basic} · {intermediate} · {advanced}",
  },
  en: {
    puzzleName: "Sudoku",
    puzzleBlurb: "1 through 9, once in each row, column, and box.",
    shareName: "PuzzleHoy · Sudoku",
    howTitle: "How to play Sudoku",
    rule1: "Fill the grid with numbers from 1 to 9.",
    rule2: "Each row, column, and 3×3 box contains each number once.",
    rule3: "Tap a cell, then a number. Shaded cells are given.",
    rule4: "On a keyboard: arrows move, numbers write, Backspace erases, and N toggles notes.",
    tip: "Notes are pencil marks. A repeated number in a row, column, or box turns red. Check compares with the solution only when you ask.",
    winTitle: "That was the sudoku.",
    winBody: "You filled the grid. There’s another one tomorrow.",
    erase: "Erase",
    notes: "Notes",
    undo: "Undo",
    check: "Check",
    checkNone: "There are no numbers of yours to check yet.",
    checkOk: "So far, everything matches.",
    checkBadOne: "1 doesn’t match.",
    checkBad: "{n} don’t match.",
    notesOn: "Notes on.",
    notesOff: "Notes off.",
    filled: "Filled",
    numbers: "Numbers",
    tools: "Actions",
    given: "given",
    empty: "empty",
    conflict: "repeated",
    wrong: "doesn’t match",
    cell: "Row {row}, column {col}, {value}",
    cellNotes: "notes {notes}",
    placed: "{n} in row {row}, column {col}.",
    erased: "Cell cleared.",
    error: "Today’s sudoku couldn’t be built in this browser.",
    understood: "Got it",
    backHome: "Back",
    time: "Time",
    replayNote: "Playing it again won’t change the time that’s saved.",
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
    level_basic: "Easy",
    level_intermediate: "Medium",
    level_advanced: "Hard",
    doneToday: "Done today",
    pending: "Still open",
    streakOne: "Streak: 1 day",
    streakMany: "Streak: {n} days",
    miniStats: "Streak {streak} · Best {best} · Days {days} · Avg {avg}",
    miniLevels: "{basic} · {intermediate} · {advanced}",
  },
};

const LEVEL_KEY = "stagewise.sudoku.level";
const LEVEL_STATS_KEY = "stagewise.stats.sudoku.levels.v1";
const PROGRESS_KEY = "stagewise.progress.sudoku.v1";

function noteText(mask) {
  const digits = [];
  for (let d = 1; d <= 9; d++) if (mask & (1 << (d - 1))) digits.push(String(d));
  return digits.join(" ");
}

function conflictCells(digits) {
  const bad = new Uint8Array(81);
  const scan = (indexOf) => {
    const at = new Int16Array(10);
    at.fill(-1);
    for (let step = 0; step < 9; step++) {
      const index = indexOf(step);
      const digit = digits[index];
      if (!digit) continue;
      if (at[digit] === -1) at[digit] = index;
      else {
        bad[index] = 1;
        bad[at[digit]] = 1;
      }
    }
  };
  for (let row = 0; row < 9; row++) scan((col) => row * 9 + col);
  for (let col = 0; col < 9; col++) scan((row) => row * 9 + col);
  for (let box = 0; box < 9; box++) {
    const row0 = Math.floor(box / 3) * 3;
    const col0 = (box % 3) * 3;
    scan((step) => (row0 + Math.floor(step / 3)) * 9 + col0 + (step % 3));
  }
  return bad;
}

export function mountSudoku(root, date, api) {
  root.innerHTML = `
    <section class="play">
      <p class="back"><a href="#"></a></p>
      <h2 class="tagline"></h2>
      <p class="rule-line"></p>
      <div class="levels sudoku-levels" role="radiogroup"></div>
      <div class="sudoku-error" hidden>
        <p class="sudoku-error-text"></p>
        <button type="button" class="btn retry"></button>
      </div>
      <div class="sudoku-ready">
        <div class="board-card">
          <div class="sudoku-board" role="grid"></div>
        </div>
        <div class="sudoku-pad">
          <div class="sudoku-digits" role="group"></div>
          <div class="sudoku-tools" role="group"></div>
        </div>
        <div class="meters">
          <p class="meter"><span class="time-label"></span><strong class="clock">0:00</strong></p>
          <p class="meter"><span class="filled-label"></span><strong class="filled">0/81</strong></p>
        </div>
        <p class="note"></p>
        <div class="win" hidden>
          <h2></h2>
          <p class="win-body"></p>
          <p class="official"></p>
          <p class="hint replay"></p>
          <p class="hint share-hint"></p>
          <button type="button" class="btn primary share"></button>
          <textarea class="manual sudoku-manual" hidden readonly></textarea>
        </div>
        <div class="actions">
          <button type="button" class="btn restart"></button>
          <button type="button" class="btn help"></button>
        </div>
        <p class="sudoku-mini-stats"></p>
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
        <h2 class="how" id="sudoku-how-title"></h2>
        <ol class="rules"><li></li><li></li><li></li><li></li></ol>
        <p class="tip"></p>
        <div class="sudoku-dialog-actions">
          <button type="button" class="btn primary understood"></button>
          <button type="button" class="btn close"></button>
        </div>
      </div>
    </dialog>
  `;

  const levelsEl = root.querySelector(".sudoku-levels");
  const errorEl = root.querySelector(".sudoku-error");
  const errorText = root.querySelector(".sudoku-error-text");
  const readyEl = root.querySelector(".sudoku-ready");
  const boardEl = root.querySelector(".sudoku-board");
  const digitsEl = root.querySelector(".sudoku-digits");
  const toolsEl = root.querySelector(".sudoku-tools");
  const noteEl = root.querySelector(".note");
  const winEl = root.querySelector(".win");
  const dialog = root.querySelector("dialog");
  const manual = root.querySelector(".sudoku-manual");
  const sideShare = root.querySelector(".side-share");
  const miniEl = root.querySelector(".sudoku-mini-stats");

  dialog.setAttribute("aria-labelledby", "sudoku-how-title");

  for (let digit = 1; digit <= 9; digit++) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "sudoku-key";
    button.dataset.digit = String(digit);
    button.textContent = String(digit);
    digitsEl.append(button);
  }
  for (const action of ["erase", "notes", "undo", "check"]) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn sudoku-tool";
    button.dataset.tool = action;
    if (action === "notes") button.setAttribute("aria-pressed", "false");
    toolsEl.append(button);
  }

  let level = api.readLevel(LEVEL_KEY);
  let levelStats = api.readLevelStats(LEVEL_STATS_KEY);
  let dayStats = api.loadStats("sudoku");
  let progress = readProgress();
  let givens = null;
  let solution = null;
  let values = new Uint8Array(81);
  let notes = new Uint16Array(81);
  let undo = [];
  let wrong = new Set();
  let conflicts = new Uint8Array(81);
  let selected = 0;
  let notesMode = false;
  let moves = 0;
  let elapsed = 0;
  let runningAt = null;
  let finished = false;
  let started = false;
  let active = false;
  let note = "";
  let cells = [];

  root.querySelector(".restart").addEventListener("click", restart);
  root.querySelector(".retry").addEventListener("click", () => loadLevel());
  root.querySelector(".help").addEventListener("click", () => dialog.showModal());
  root.querySelector(".close").addEventListener("click", () => dialog.close());
  root.querySelector(".understood").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  root.querySelectorAll(".share").forEach((button) => button.addEventListener("click", () => share()));
  levelsEl.addEventListener("click", (event) => {
    const button = event.target instanceof Element ? event.target.closest("[data-level]") : null;
    if (!button || button.dataset.level === level) return;
    switchLevel(button.dataset.level);
  });
  boardEl.addEventListener("click", (event) => {
    const button = event.target instanceof Element ? event.target.closest("[data-index]") : null;
    if (!button) return;
    selected = Number(button.dataset.index);
    focusCell(false);
    paint();
  });
  digitsEl.addEventListener("click", (event) => {
    const button = event.target instanceof Element ? event.target.closest("[data-digit]") : null;
    if (!button) return;
    applyDigit(Number(button.dataset.digit));
  });
  toolsEl.addEventListener("click", (event) => {
    const button = event.target instanceof Element ? event.target.closest("[data-tool]") : null;
    if (!button) return;
    const action = button.dataset.tool;
    if (action === "erase") erase();
    else if (action === "notes") toggleNotes();
    else if (action === "undo") undoOnce();
    else if (action === "check") checkBoard();
  });
  document.addEventListener("keydown", onKey);

  function readProgress() {
    const saved = api.read(PROGRESS_KEY);
    const slots = { basic: null, intermediate: null, advanced: null };
    if (!saved || saved.date !== date || !saved.levels) return slots;
    for (const id of Object.keys(slots)) slots[id] = saved.levels[id] || null;
    return slots;
  }

  function readSlot(savedSlot) {
    if (!savedSlot || !Array.isArray(savedSlot.values) || savedSlot.values.length !== 81) return null;
    return savedSlot;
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
    if (runningAt === null && active && started && !finished && !document.hidden) runningAt = performance.now();
  }

  function shown(index) {
    return givens[index] || values[index];
  }

  function saveProgress() {
    if (!givens) return;
    progress[level] = {
      values: Array.from(values),
      notes: Array.from(notes),
      undo: undo.slice(-80),
      wrong: [...wrong],
      moves,
      elapsedMs: Math.round(now()),
      finished,
      started,
      selected,
      notesMode,
    };
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify({ date, levels: progress }));
    } catch {
      /* The puzzle still plays if storage is blocked. */
    }
  }

  function saveLevel(next) {
    try {
      localStorage.setItem(LEVEL_KEY, next);
    } catch {
      /* The picker still works for this visit. */
    }
  }

  function markStart() {
    if (started || finished) return;
    started = true;
    api.track("start-sudoku");
    startClock();
  }

  function pushUndo(index) {
    undo.push({ i: index, v: values[index], n: notes[index] });
    if (undo.length > 100) undo.shift();
  }

  function applyDigit(digit) {
    if (!givens || finished || digit < 1 || digit > 9) return;
    if (givens[selected]) return;
    markStart();
    if (notesMode) {
      if (values[selected]) return;
      const bit = 1 << (digit - 1);
      pushUndo(selected);
      notes[selected] ^= bit;
      wrong.delete(selected);
      saveProgress();
      paint();
      return;
    }
    if (values[selected] === digit) return;
    pushUndo(selected);
    values[selected] = digit;
    notes[selected] = 0;
    moves += 1;
    wrong.delete(selected);
    note = "";
    const row = Math.floor(selected / 9) + 1;
    const col = (selected % 9) + 1;
    api.announce(api.format(api.text("placed"), { n: digit, row, col }));
    if (isWon()) finish();
    else {
      saveProgress();
      paint();
    }
  }

  function erase() {
    if (!givens || finished || givens[selected]) return;
    if (!values[selected] && !notes[selected]) return;
    markStart();
    pushUndo(selected);
    if (values[selected]) moves += 1;
    values[selected] = 0;
    notes[selected] = 0;
    wrong.delete(selected);
    note = "";
    api.announce(api.text("erased"));
    saveProgress();
    paint();
  }

  function toggleNotes() {
    if (finished) return;
    notesMode = !notesMode;
    note = api.text(notesMode ? "notesOn" : "notesOff");
    api.announce(note);
    paint();
    focusCell(false);
  }

  function undoOnce() {
    if (finished || undo.length === 0) return;
    const step = undo.pop();
    values[step.i] = step.v;
    notes[step.i] = step.n;
    wrong.delete(step.i);
    selected = step.i;
    note = "";
    saveProgress();
    paint();
    focusCell(false);
  }

  function checkBoard() {
    if (!givens || finished) return;
    wrong = new Set();
    let entered = 0;
    for (let i = 0; i < 81; i++) {
      if (givens[i] || !values[i]) continue;
      entered += 1;
      if (values[i] !== solution[i]) wrong.add(i);
    }
    if (entered === 0) note = api.text("checkNone");
    else if (wrong.size === 0) note = api.text("checkOk");
    else if (wrong.size === 1) note = api.text("checkBadOne");
    else note = api.format(api.text("checkBad"), { n: wrong.size });
    api.announce(note);
    saveProgress();
    paint();
  }

  function isWon() {
    for (let i = 0; i < 81; i++) if (shown(i) !== solution[i]) return false;
    return true;
  }

  function finish() {
    finished = true;
    notesMode = false;
    stopClock();
    const ms = now();
    levelStats[level] = api.record(levelStats[level], date, ms, moves);
    try {
      localStorage.setItem(LEVEL_STATS_KEY, JSON.stringify(levelStats));
    } catch {
      /* Stats stay on screen for this visit. */
    }
    const already = !!dayStats.solves[date];
    dayStats = api.record(dayStats, date, ms, moves);
    if (!already) {
      api.saveStats("sudoku", dayStats);
      api.track("solve-sudoku");
    }
    note = "";
    wrong = new Set();
    api.announce(api.text("winTitle"));
    saveProgress();
    paint();
    const box = winEl.getBoundingClientRect();
    if (box.bottom > window.innerHeight || box.top < 0) {
      winEl.scrollIntoView({
        block: "nearest",
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      });
    }
  }

  function onKey(event) {
    if (!active || !givens || finished || dialog.open) return;
    const target = event.target;
    if (target instanceof HTMLElement && target.closest("input, textarea, select")) return;
    const move = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[event.key];
    if (move) {
      event.preventDefault();
      const row = Math.min(8, Math.max(0, Math.floor(selected / 9) + move[0]));
      const col = Math.min(8, Math.max(0, (selected % 9) + move[1]));
      selected = row * 9 + col;
      focusCell(false);
      paint();
      return;
    }
    if (event.repeat) return;
    if (event.key >= "1" && event.key <= "9") {
      event.preventDefault();
      applyDigit(Number(event.key));
      return;
    }
    if (event.key === "Backspace" || event.key === "Delete") {
      event.preventDefault();
      erase();
      return;
    }
    if (event.key === "n" || event.key === "N") {
      event.preventDefault();
      toggleNotes();
      return;
    }
    if ((event.key === "z" || event.key === "Z") && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      undoOnce();
    }
  }

  function restart() {
    stopClock();
    values = new Uint8Array(81);
    notes = new Uint16Array(81);
    undo = [];
    wrong = new Set();
    moves = 0;
    elapsed = 0;
    finished = false;
    started = false;
    notesMode = false;
    note = "";
    selected = firstEmpty();
    saveProgress();
    paint();
  }

  function firstEmpty() {
    for (let i = 0; i < 81; i++) if (!givens[i]) return i;
    return 0;
  }

  function switchLevel(next) {
    if (next !== "basic" && next !== "intermediate" && next !== "advanced") return;
    if (next === level && givens) return;
    stopClock();
    saveProgress();
    level = next;
    saveLevel(level);
    loadLevel();
  }

  function loadLevel() {
    let puzzle;
    try {
      puzzle = generateSudoku(date, level);
      errorEl.hidden = true;
      readyEl.hidden = false;
    } catch {
      givens = null;
      errorEl.hidden = false;
      readyEl.hidden = true;
      errorText.textContent = api.text("error");
      paintChrome();
      return;
    }
    givens = puzzle.givens.slice();
    solution = puzzle.solution.slice();
    values = new Uint8Array(81);
    notes = new Uint16Array(81);
    undo = [];
    wrong = new Set();
    moves = 0;
    elapsed = 0;
    finished = false;
    started = false;
    runningAt = null;
    notesMode = false;
    note = "";
    const saved = readSlot(progress[level]);
    if (saved) {
      for (let i = 0; i < 81; i++) {
        const digit = saved.values[i] | 0;
        if (!givens[i] && digit >= 1 && digit <= 9) values[i] = digit;
        const mask = Array.isArray(saved.notes) ? saved.notes[i] | 0 : 0;
        if (!givens[i] && !values[i] && mask >= 0 && mask <= 0x1ff) notes[i] = mask;
      }
      if (Array.isArray(saved.undo)) {
        for (const step of saved.undo) {
          if (!step || !Number.isInteger(step.i) || step.i < 0 || step.i > 80) continue;
          const digit = step.v | 0;
          const mask = step.n | 0;
          if (digit < 0 || digit > 9 || mask < 0 || mask > 0x1ff) continue;
          undo.push({ i: step.i, v: digit, n: mask });
        }
      }
      if (Array.isArray(saved.wrong)) {
        for (const index of saved.wrong) {
          if (Number.isInteger(index) && index >= 0 && index < 81 && values[index] && values[index] !== solution[index]) wrong.add(index);
        }
      }
      moves = Number.isFinite(saved.moves) ? saved.moves : 0;
      elapsed = Number.isFinite(saved.elapsedMs) ? saved.elapsedMs : 0;
      started = !!saved.started || values.some(Boolean) || notes.some(Boolean);
      selected = Number.isInteger(saved.selected) && saved.selected >= 0 && saved.selected < 81 ? saved.selected : firstEmpty();
      finished = !!saved.finished && isWon();
      notesMode = !!saved.notesMode && !finished;
    } else selected = firstEmpty();
    buildBoard();
    if (active && started && !finished) startClock();
    paint();
  }

  function buildBoard() {
    boardEl.replaceChildren();
    boardEl.setAttribute("aria-label", api.text("puzzleName"));
    cells = [];
    for (let index = 0; index < 81; index++) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "sudoku-cell";
      button.dataset.index = String(index);
      const row = Math.floor(index / 9);
      const col = index % 9;
      if (col % 3 === 2 && col !== 8) button.classList.add("thick-r");
      if (row % 3 === 2 && row !== 8) button.classList.add("thick-b");
      const digit = document.createElement("span");
      digit.className = "sudoku-digit";
      const marks = document.createElement("span");
      marks.className = "sudoku-marks";
      for (let d = 1; d <= 9; d++) {
        const mark = document.createElement("i");
        mark.dataset.d = String(d);
        marks.append(mark);
      }
      button.append(digit, marks);
      cells.push(button);
      boardEl.append(button);
    }
  }

  function focusCell(scroll) {
    const cell = cells[selected];
    if (!cell) return;
    cell.focus({ preventScroll: !scroll });
  }

  function paintCells() {
    const selectedDigit = shown(selected);
    const row = Math.floor(selected / 9);
    const col = selected % 9;
    const box = Math.floor(row / 3) * 3 + Math.floor(col / 3);
    conflicts = conflictCells(Array.from({ length: 81 }, (_, index) => shown(index)));
    let filled = 0;
    cells.forEach((button, index) => {
      const digit = shown(index);
      if (digit) filled += 1;
      const cellRow = Math.floor(index / 9);
      const cellCol = index % 9;
      const cellBox = Math.floor(cellRow / 3) * 3 + Math.floor(cellCol / 3);
      const given = !!givens[index];
      button.classList.toggle("is-given", given);
      button.classList.toggle("is-selected", index === selected);
      button.classList.toggle("is-peer", index !== selected && (cellRow === row || cellCol === col || cellBox === box));
      button.classList.toggle("is-same", !!digit && digit === selectedDigit);
      button.classList.toggle("is-conflict", !!conflicts[index]);
      button.classList.toggle("is-wrong", wrong.has(index));
      button.tabIndex = index === selected ? 0 : -1;
      button.setAttribute("role", "gridcell");
      button.setAttribute("aria-selected", index === selected ? "true" : "false");
      const labelValue = digit
        ? `${digit}${given ? `, ${api.text("given")}` : ""}`
        : notes[index]
          ? api.format(api.text("cellNotes"), { notes: noteText(notes[index]) })
          : api.text("empty");
      const extra = conflicts[index] ? `, ${api.text("conflict")}` : wrong.has(index) ? `, ${api.text("wrong")}` : "";
      button.setAttribute(
        "aria-label",
        api.format(api.text("cell"), { row: cellRow + 1, col: cellCol + 1, value: `${labelValue}${extra}` }),
      );
      const digitEl = button.querySelector(".sudoku-digit");
      const marks = button.querySelector(".sudoku-marks");
      if (digit) {
        digitEl.textContent = String(digit);
        digitEl.hidden = false;
        marks.hidden = true;
      } else {
        digitEl.textContent = "";
        digitEl.hidden = true;
        marks.hidden = false;
        marks.querySelectorAll("i").forEach((mark) => {
          const d = Number(mark.dataset.d);
          const on = !!(notes[index] & (1 << (d - 1)));
          mark.textContent = on ? String(d) : "";
          mark.classList.toggle("on", on);
        });
      }
    });
    const count = root.querySelector(".filled");
    if (count) count.textContent = `${filled}/81`;
    digitsEl.querySelectorAll("[data-digit]").forEach((button) => {
      const digit = Number(button.dataset.digit);
      const on = notesMode && !shown(selected) && !!(notes[selected] & (1 << (digit - 1)));
      const same = !notesMode && selectedDigit === digit;
      button.classList.toggle("is-on", on || same);
      button.setAttribute("aria-pressed", notesMode ? String(on) : "false");
    });
  }

  function paintClock() {
    const clock = root.querySelector(".clock");
    if (clock) clock.textContent = api.clock(finished || runningAt === null ? elapsed : now());
  }

  function bestText(id) {
    const times = Object.values(levelStats[id].solves).map((solve) => solve.ms);
    return times.length ? api.clock(Math.min(...times)) : "—";
  }

  function paintChrome() {
    const put = (selector, value) => {
      const node = root.querySelector(selector);
      if (node) node.textContent = value;
    };
    put(".back a", api.text("backHome"));
    put(".tagline", api.text("puzzleName"));
    put(".rule-line", api.text("puzzleBlurb"));
    put(".time-label", api.text("time"));
    put(".filled-label", api.text("filled"));
    put(".win h2", api.text("winTitle"));
    put(".win-body", api.text("winBody"));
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
    put(".how", api.text("howTitle"));
    put(".tip", api.text("tip"));
    put(".close", api.text("close"));
    put(".understood", api.text("understood"));
    put(".level-best-label", api.text("levelBest"));
    const rules = root.querySelectorAll(".rules li");
    [api.text("rule1"), api.text("rule2"), api.text("rule3"), api.text("rule4")].forEach((line, index) => {
      if (rules[index]) rules[index].textContent = line;
    });
    toolsEl.querySelectorAll("[data-tool]").forEach((button) => {
      const action = button.dataset.tool;
      button.textContent = api.text(action);
      if (action === "notes") button.setAttribute("aria-pressed", notesMode ? "true" : "false");
      if (action === "undo") button.disabled = undo.length === 0 || finished;
    });
    digitsEl.setAttribute("aria-label", api.text("numbers"));
    toolsEl.setAttribute("aria-label", api.text("tools"));
    const notesButton = toolsEl.querySelector('[data-tool="notes"]');
    if (notesButton) notesButton.classList.toggle("is-on", notesMode);
    const stats = root.querySelector(".stats");
    if (stats) {
      stats.replaceChildren();
      const total = Object.keys(dayStats.solves).length;
      const average = api.average(dayStats);
      const streak = api.streak(dayStats, date);
      const best = api.bestStreak(dayStats);
      if (total === 0) {
        const empty = document.createElement("p");
        empty.textContent = api.text("noStats");
        stats.append(empty);
        miniEl.textContent = api.text("noStats");
      } else {
        const grid = document.createElement("div");
        grid.className = "stat-grid";
        const rows = [
          [api.text("streak"), String(streak)],
          [api.text("bestStreak"), String(best)],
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
        miniEl.textContent = api.format(api.text("miniStats"), {
          streak,
          best,
          days: total,
          avg: average === null ? "—" : api.clock(average),
        });
      }
      const levelLine = api.format(api.text("miniLevels"), {
        basic: `${api.text("level_basic")} ${bestText("basic")}`,
        intermediate: `${api.text("level_intermediate")} ${bestText("intermediate")}`,
        advanced: `${api.text("level_advanced")} ${bestText("advanced")}`,
      });
      if (miniEl.textContent) miniEl.textContent = `${miniEl.textContent}\n${levelLine}`;
      else miniEl.textContent = levelLine;
    }
    if (givens) {
      api.levelButtons(levelsEl, SUDOKU_LEVELS, level, (id) => !!levelStats[id].solves[date]);
      api.levelBests(root.querySelector(".level-stats"), SUDOKU_LEVELS, level, levelStats);
    }
  }

  function paint() {
    if (!givens) {
      paintChrome();
      return;
    }
    paintCells();
    noteEl.textContent = note;
    paintClock();
    const solve = levelStats[level].solves[date];
    winEl.hidden = !finished;
    const official = root.querySelector(".official");
    if (official) official.textContent = solve ? `${api.text("solvedIn")} ${api.clock(solve.ms)}` : "";
    sideShare.hidden = !solve || finished;
    paintChrome();
  }

  async function share() {
    const solve = levelStats[level] && levelStats[level].solves[date];
    if (!solve) return;
    const lang = api.getLang();
    const text = api.share(lang, date, solve.ms, api.streak(dayStats, date), api.levelName(level));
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
      dayStats = api.loadStats("sudoku");
      levelStats = api.readLevelStats(LEVEL_STATS_KEY);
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
