/**
 * Sopa de letras, loaded beside the existing bundle.
 * The home heading and the puzzle script tag stay put, so the open
 * home-page edit can rebase. Shared wording, storage keys, the New York
 * date, and the share text follow the other puzzles.
 */

import { SOPA_COPY, mountSopa } from "./sopa-view.mjs";

function format(template, values) {
  return template.replace(/\{(\w+)\}/g, (_, key) => String(values[key] ?? ""));
}

function clock(ms) {
  const total = Math.max(0, Math.round(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = String(total % 60).padStart(2, "0");
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, "0")}:${seconds}` : `${minutes}:${seconds}`;
}

function nyDate(now = new Date()) {
  const formatted = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(formatted)) throw new Error(`Unexpected New York date: ${formatted}`);
  return formatted;
}

function shiftDate(date, days) {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

function dateLabel(date, lang) {
  const [year, month, day] = date.split("-").map(Number);
  return new Intl.DateTimeFormat(lang === "es" ? "es-MX" : "en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day, 12)));
}

function read(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function loadStats(id) {
  const raw = read(`stagewise.stats.${id}.v1`);
  if (raw && typeof raw.solves === "object" && raw.solves) return { solves: raw.solves };
  return { solves: {} };
}

function saveStats(id, stats) {
  localStorage.setItem(`stagewise.stats.${id}.v1`, JSON.stringify(stats));
}

function record(stats, date, ms, moves) {
  if (stats.solves[date]) return stats;
  return { solves: { ...stats.solves, [date]: { ms: Math.max(0, Math.round(ms)), moves } } };
}

function streakCount(stats, date) {
  let cursor = stats.solves[date] ? date : shiftDate(date, -1);
  if (!stats.solves[cursor]) return 0;
  let count = 0;
  while (stats.solves[cursor]) {
    count += 1;
    cursor = shiftDate(cursor, -1);
  }
  return count;
}

function bestStreak(stats) {
  const days = Object.keys(stats.solves).sort();
  let best = 0;
  let run = 0;
  let previous = "";
  for (const day of days) {
    run = previous && shiftDate(previous, 1) === day ? run + 1 : 1;
    if (run > best) best = run;
    previous = day;
  }
  return best;
}

function average(stats) {
  const solves = Object.values(stats.solves);
  if (solves.length === 0) return null;
  return Math.round(solves.reduce((total, solve) => total + solve.ms, 0) / solves.length);
}

function readLevel(key) {
  try {
    const saved = localStorage.getItem(key);
    if (saved === "basic" || saved === "intermediate" || saved === "advanced") return saved;
  } catch {
    /* The picker falls back to Básico. */
  }
  return "basic";
}

function emptyLevels() {
  return { basic: { solves: {} }, intermediate: { solves: {} }, advanced: { solves: {} } };
}

function readLevelStats(key) {
  const stats = emptyLevels();
  const raw = read(key);
  if (!raw) return stats;
  for (const id of ["basic", "intermediate", "advanced"]) {
    const level = raw[id];
    if (level && level.solves && typeof level.solves === "object") stats[id] = { solves: level.solves };
  }
  return stats;
}

function lang() {
  return document.documentElement.lang === "en" ? "en" : "es";
}

function text(key) {
  return SOPA_COPY[lang()][key];
}

function levelName(id) {
  return text(id === "intermediate" ? "level_intermediate" : id === "advanced" ? "level_advanced" : "level_basic");
}

function levelButtons(host, levels, current, solved) {
  if (!host) return;
  host.setAttribute("aria-label", text("levelLabel"));
  host.replaceChildren();
  for (const level of levels) {
    const done = solved(level.id);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "level-btn";
    button.dataset.level = level.id;
    button.setAttribute("role", "radio");
    button.setAttribute("aria-checked", level.id === current ? "true" : "false");
    button.setAttribute("aria-label", `${levelName(level.id)}, ${level.size}\u00D7${level.size}, ${text(done ? "doneToday" : "pending")}`);
    const name = document.createElement("span");
    name.className = "level-name";
    name.textContent = levelName(level.id);
    const size = document.createElement("span");
    size.className = "level-size";
    size.textContent = done ? `${level.size}\u00D7${level.size} \u2713` : `${level.size}\u00D7${level.size}`;
    button.append(name, size);
    host.append(button);
  }
}

function levelBests(host, levels, current, stats) {
  if (!host) return;
  host.replaceChildren();
  for (const level of levels) {
    const row = document.createElement("div");
    row.className = "level-stat" + (level.id === current ? " is-current" : "");
    const name = document.createElement("span");
    name.textContent = levelName(level.id);
    const strong = document.createElement("strong");
    const times = Object.values(stats[level.id].solves).map((solve) => solve.ms);
    strong.textContent = times.length ? clock(Math.min(...times)) : "\u2014";
    row.append(name, strong);
    host.append(row);
  }
}

function blocks(ms) {
  const mark = ms < 90000 ? "\u{1F7E9}" : ms < 300000 ? "\u{1F7E8}" : "\u{1F7E6}";
  return `${mark}${mark}${mark}\n${mark}${mark}${mark}`;
}

function shareText(language, _puzzle, date, ms, _moves, streak, label) {
  const streakText = streak === 1 ? SOPA_COPY[language].streakOne : format(SOPA_COPY[language].streakMany, { n: streak });
  return [`${SOPA_COPY[language].shareSopa}${label ? ` \u00B7 ${label}` : ""} \u00B7 ${dateLabel(date, language)}`, blocks(ms), clock(ms), streakText].join("\n");
}

function announce(message) {
  const live = document.querySelector("#live");
  if (!live) return;
  live.textContent = "";
  window.setTimeout(() => {
    live.textContent = message;
  }, 30);
}

function toast(message) {
  const node = document.querySelector("#toast");
  if (!node) return;
  node.hidden = false;
  node.textContent = message;
  window.clearTimeout(toast.timer);
  toast.timer = window.setTimeout(() => {
    node.hidden = true;
  }, 2200);
  announce(message);
}

function track(path) {
  const send = () => {
    try {
      const count = window.goatcounter && window.goatcounter.count;
      if (typeof count !== "function") return false;
      count({ path, event: true });
      return true;
    } catch {
      return true;
    }
  };
  try {
    if (send()) return;
    let tries = 0;
    const timer = window.setInterval(() => {
      tries += 1;
      if (send() || tries >= 10) window.clearInterval(timer);
    }, 400);
  } catch {
    /* Counting is optional. */
  }
}

function addCard(date) {
  const list = document.querySelector("#home-list");
  if (!list) return;
  list.querySelector('[data-puzzle="sopa"]')?.remove();
  const stats = loadStats(lang() === "en" ? "sopa.en" : "sopa");
  const solved = !!stats.solves[date];
  const streak = streakCount(stats, date);
  const card = document.createElement("a");
  card.className = "puzzle-card";
  card.href = "#sopa";
  card.dataset.puzzle = "sopa";
  card.setAttribute("aria-label", `${text("puzzleSopaName")}. ${text(solved ? "doneToday" : "pending")}. ${text("streak")} ${streak}`);
  const check = document.createElement("span");
  check.className = solved ? "check is-on" : "check";
  check.textContent = solved ? "\u2713" : "";
  check.setAttribute("aria-hidden", "true");
  const copy = document.createElement("span");
  copy.className = "card-copy";
  const name = document.createElement("strong");
  name.textContent = text("puzzleSopaName");
  const blurb = document.createElement("span");
  blurb.className = "blurb";
  blurb.textContent = text("puzzleSopaBlurb");
  copy.append(name, blurb);
  const streakEl = document.createElement("span");
  streakEl.className = "card-streak";
  streakEl.textContent = `${text("streak")} ${streak}`;
  card.append(check, copy, streakEl);
  const other = list.querySelector('a[href="/palabra-oculta/"]');
  if (other) list.insertBefore(card, other);
  else list.append(card);
}

function ensureRoot() {
  let root = document.querySelector("#sopa-view");
  if (root) return root;
  root = document.createElement("section");
  root.id = "sopa-view";
  root.className = "columns";
  root.hidden = true;
  const queens = document.querySelector("#queens-view");
  if (queens) queens.after(root);
  else document.querySelector("#contenido").append(root);
  return root;
}

const date = nyDate();
const root = ensureRoot();
const game = mountSopa(root, date, {
  text,
  format,
  clock,
  share: shareText,
  loadStats,
  saveStats,
  read,
  record,
  streak: streakCount,
  bestStreak,
  average,
  levelButtons,
  levelBests,
  levelName,
  track,
  announce,
  toast,
  getLang: lang,
  readLevel,
  readLevelStats,
});

function sync() {
  let hash = location.hash;
  if (hash === "#wordsearch") {
    history.replaceState(null, "", "#sopa");
    hash = "#sopa";
  }
  const on = hash === "#sopa";
  root.hidden = !on;
  if (on) {
    document.querySelector("#home").hidden = true;
    document.querySelector("#columns").hidden = true;
    document.querySelector("#grid-view").hidden = true;
    document.querySelector("#queens-view").hidden = true;
  }
  game.setActive(on);
  const home = document.querySelector("#home");
  if (home && !home.hidden) addCard(date);
}

window.addEventListener("hashchange", sync);
document.addEventListener("click", (event) => {
  const button = event.target instanceof Element ? event.target.closest("[data-lang]") : null;
  if (!button) return;
  game.refresh();
  addCard(date);
});
sync();
addCard(date);
