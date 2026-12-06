/**
 * Daily 9×9 Sudoku. Each level has its own namespace, so the puzzle for a
 * New York date is stable and independent of the other levels.
 *
 * Grids are built in this file: a solved board from a seeded search, then
 * band, row, column, and digit shuffles. Clues are removed until the puzzle
 * has one solution and the intended technique band:
 *   Básico — naked and hidden singles only
 *   Intermedio — pairs, box-line reductions, or triples, not singles alone
 *   Avanzado — an X-wing, swordfish, or XY-wing, which the easier bands do not solve
 */

const LEVELS = {
  basic: {
    id: "basic",
    namespace: "stagewise-sudoku-basic-v1",
    minClues: 42,
    maxClues: 50,
    target: 46,
    rank: 1,
  },
  intermediate: {
    id: "intermediate",
    namespace: "stagewise-sudoku-intermediate-v1",
    minClues: 31,
    maxClues: 38,
    target: 34,
    rank: 2,
  },
  advanced: {
    id: "advanced",
    namespace: "stagewise-sudoku-advanced-v1",
    minClues: 24,
    maxClues: 29,
    target: 26,
    rank: 3,
  },
};

export const SUDOKU_LEVELS = ["basic", "intermediate", "advanced"].map((id) => ({
  id,
  size: 9,
}));

const RANK_NAME = ["", "singles", "pairs", "advanced"];
const ALL = 0x1ff;

const ROW = new Uint8Array(81);
const COL = new Uint8Array(81);
const BOX = new Uint8Array(81);
const UNITS = [];
const PEERS = Array.from({ length: 81 }, () => []);

for (let i = 0; i < 81; i++) {
  ROW[i] = Math.floor(i / 9);
  COL[i] = i % 9;
  BOX[i] = Math.floor(ROW[i] / 3) * 3 + Math.floor(COL[i] / 3);
}

for (let r = 0; r < 9; r++) {
  const unit = [];
  for (let c = 0; c < 9; c++) unit.push(r * 9 + c);
  UNITS.push(unit);
}
for (let c = 0; c < 9; c++) {
  const unit = [];
  for (let r = 0; r < 9; r++) unit.push(r * 9 + c);
  UNITS.push(unit);
}
for (let b = 0; b < 9; b++) {
  const unit = [];
  const br = Math.floor(b / 3) * 3;
  const bc = (b % 3) * 3;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) unit.push((br + r) * 9 + bc + c);
  UNITS.push(unit);
}
for (const unit of UNITS) {
  for (const a of unit) for (const b of unit) if (a !== b) PEERS[a].push(b);
}
for (let i = 0; i < 81; i++) {
  PEERS[i] = Uint8Array.from(new Set(PEERS[i]));
}

const BOX_UNITS = UNITS.slice(18);

const cand = new Uint16Array(81);
const placed = new Uint8Array(81);
const value = new Uint8Array(81);
const usedTech = [];
let usedRank = 1;

function popcount(n) {
  let count = 0;
  while (n) {
    n &= n - 1;
    count += 1;
  }
  return count;
}

function fnv(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed) {
  let state = seed >>> 0;
  return () => {
    state |= 0;
    state = (state + 1831565813) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(items, rand) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const swap = items[i];
    items[i] = items[j];
    items[j] = swap;
  }
  return items;
}

function drop(cell, bit) {
  if ((cand[cell] & bit) === 0) return true;
  if (placed[cell]) return false;
  cand[cell] ^= bit;
  return cand[cell] !== 0;
}

function place(cell, bit) {
  if ((cand[cell] & bit) === 0) return false;
  if (placed[cell]) return cand[cell] === bit;
  placed[cell] = 1;
  cand[cell] = bit;
  value[cell] = 32 - Math.clz32(bit);
  const peers = PEERS[cell];
  for (let i = 0; i < peers.length; i++) {
    if (!drop(peers[i], bit)) return false;
  }
  return true;
}

function noteTech(name, tier) {
  if (usedTech.indexOf(name) === -1) usedTech.push(name);
  if (tier > usedRank) usedRank = tier;
}

function nakedSingles() {
  let changed = false;
  for (let i = 0; i < 81; i++) {
    if (placed[i] || popcount(cand[i]) !== 1) continue;
    if (!place(i, cand[i])) return -1;
    changed = true;
  }
  return changed ? 1 : 0;
}

function hiddenSingles() {
  let changed = false;
  for (let u = 0; u < UNITS.length; u++) {
    const unit = UNITS[u];
    for (let d = 0; d < 9; d++) {
      const bit = 1 << d;
      let found = -1;
      let open = 0;
      let already = false;
      for (let k = 0; k < 9; k++) {
        const cell = unit[k];
        if (placed[cell] && cand[cell] === bit) already = true;
        else if (!placed[cell] && (cand[cell] & bit)) {
          open += 1;
          found = cell;
        }
      }
      if (already) continue;
      if (open === 0) return -1;
      if (open === 1) {
        if (!place(found, bit)) return -1;
        changed = true;
      }
    }
  }
  return changed ? 1 : 0;
}

function clearSingles() {
  for (let guard = 0; guard < 120; guard++) {
    const naked = nakedSingles();
    if (naked < 0) return -1;
    const hidden = hiddenSingles();
    if (hidden < 0) return -1;
    if (!naked && !hidden) return 0;
  }
  return -1;
}

function strip(cell, extra) {
  let mask = extra;
  while (mask) {
    const bit = mask & -mask;
    mask ^= bit;
    if (!drop(cell, bit)) return -1;
  }
  return 1;
}

function nakedPairs() {
  for (let u = 0; u < UNITS.length; u++) {
    const unit = UNITS[u];
    const cells = [];
    for (let k = 0; k < 9; k++) {
      const cell = unit[k];
      if (!placed[cell] && popcount(cand[cell]) === 2) cells.push(cell);
    }
    for (let i = 0; i < cells.length; i++) {
      for (let j = i + 1; j < cells.length; j++) {
        if (cand[cells[i]] !== cand[cells[j]]) continue;
        const pair = cand[cells[i]];
        let changed = false;
        for (let k = 0; k < 9; k++) {
          const other = unit[k];
          if (other === cells[i] || other === cells[j] || placed[other]) continue;
          const hit = cand[other] & pair;
          if (!hit) continue;
          if (strip(other, hit) < 0) return -1;
          changed = true;
        }
        if (changed) return 1;
      }
    }
  }
  return 0;
}

function digitSpots(unit) {
  const spots = Array.from({ length: 9 }, () => []);
  for (let k = 0; k < unit.length; k++) {
    const cell = unit[k];
    if (placed[cell]) continue;
    let mask = cand[cell];
    let d = 0;
    while (mask) {
      if (mask & 1) spots[d].push(cell);
      mask >>>= 1;
      d += 1;
    }
  }
  return spots;
}

function sameSpots(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

function hiddenPairs() {
  for (let u = 0; u < UNITS.length; u++) {
    const spots = digitSpots(UNITS[u]);
    for (let a = 0; a < 9; a++) {
      if (spots[a].length !== 2) continue;
      for (let b = a + 1; b < 9; b++) {
        if (!sameSpots(spots[a], spots[b])) continue;
        const keep = (1 << a) | (1 << b);
        let changed = false;
        for (const cell of spots[a]) {
          const extra = cand[cell] & ~keep;
          if (!extra) continue;
          if (strip(cell, extra) < 0) return -1;
          changed = true;
        }
        if (changed) return 1;
      }
    }
  }
  return 0;
}

function pointing() {
  for (let b = 0; b < 9; b++) {
    const unit = BOX_UNITS[b];
    for (let d = 0; d < 9; d++) {
      const bit = 1 << d;
      let rows = 0;
      let cols = 0;
      let open = 0;
      let row = 0;
      let col = 0;
      for (let k = 0; k < 9; k++) {
        const cell = unit[k];
        if (placed[cell] || (cand[cell] & bit) === 0) continue;
        open += 1;
        row = ROW[cell];
        col = COL[cell];
        rows |= 1 << row;
        cols |= 1 << col;
      }
      if (open < 2) continue;
      if (popcount(rows) === 1) {
        let changed = false;
        for (let c = 0; c < 9; c++) {
          const cell = row * 9 + c;
          if (BOX[cell] === b || placed[cell] || (cand[cell] & bit) === 0) continue;
          if (!drop(cell, bit)) return -1;
          changed = true;
        }
        if (changed) return 1;
      }
      if (popcount(cols) === 1) {
        let changed = false;
        for (let r = 0; r < 9; r++) {
          const cell = r * 9 + col;
          if (BOX[cell] === b || placed[cell] || (cand[cell] & bit) === 0) continue;
          if (!drop(cell, bit)) return -1;
          changed = true;
        }
        if (changed) return 1;
      }
    }
  }
  return 0;
}

function claiming() {
  for (let line = 0; line < 9; line++) {
    for (let d = 0; d < 9; d++) {
      const bit = 1 << d;
      let boxes = 0;
      let open = 0;
      let box = 0;
      for (let step = 0; step < 9; step++) {
        const cell = line * 9 + step;
        if (placed[cell] || (cand[cell] & bit) === 0) continue;
        open += 1;
        box = BOX[cell];
        boxes |= 1 << box;
      }
      if (open >= 2 && popcount(boxes) === 1) {
        const unit = BOX_UNITS[box];
        let changed = false;
        for (let k = 0; k < 9; k++) {
          const cell = unit[k];
          if (ROW[cell] === line || placed[cell] || (cand[cell] & bit) === 0) continue;
          if (!drop(cell, bit)) return -1;
          changed = true;
        }
        if (changed) return 1;
      }
    }
  }
  for (let line = 0; line < 9; line++) {
    for (let d = 0; d < 9; d++) {
      const bit = 1 << d;
      let boxes = 0;
      let open = 0;
      let box = 0;
      for (let step = 0; step < 9; step++) {
        const cell = step * 9 + line;
        if (placed[cell] || (cand[cell] & bit) === 0) continue;
        open += 1;
        box = BOX[cell];
        boxes |= 1 << box;
      }
      if (open >= 2 && popcount(boxes) === 1) {
        const unit = BOX_UNITS[box];
        let changed = false;
        for (let k = 0; k < 9; k++) {
          const cell = unit[k];
          if (COL[cell] === line || placed[cell] || (cand[cell] & bit) === 0) continue;
          if (!drop(cell, bit)) return -1;
          changed = true;
        }
        if (changed) return 1;
      }
    }
  }
  return 0;
}

function nakedTriples() {
  for (let u = 0; u < UNITS.length; u++) {
    const unit = UNITS[u];
    const cells = [];
    for (let k = 0; k < 9; k++) {
      const cell = unit[k];
      if (placed[cell]) continue;
      const n = popcount(cand[cell]);
      if (n >= 2 && n <= 3) cells.push(cell);
    }
    for (let i = 0; i < cells.length; i++) {
      for (let j = i + 1; j < cells.length; j++) {
        for (let k = j + 1; k < cells.length; k++) {
          const union = cand[cells[i]] | cand[cells[j]] | cand[cells[k]];
          if (popcount(union) !== 3) continue;
          let changed = false;
          for (let n = 0; n < 9; n++) {
            const other = unit[n];
            if (other === cells[i] || other === cells[j] || other === cells[k] || placed[other]) continue;
            const hit = cand[other] & union;
            if (!hit) continue;
            if (strip(other, hit) < 0) return -1;
            changed = true;
          }
          if (changed) return 1;
        }
      }
    }
  }
  return 0;
}

function hiddenTriples() {
  for (let u = 0; u < UNITS.length; u++) {
    const spots = digitSpots(UNITS[u]);
    for (let a = 0; a < 9; a++) {
      if (spots[a].length < 2 || spots[a].length > 3) continue;
      for (let b = a + 1; b < 9; b++) {
        if (spots[b].length < 2 || spots[b].length > 3) continue;
        for (let c = b + 1; c < 9; c++) {
          if (spots[c].length < 2 || spots[c].length > 3) continue;
          const seen = [];
          for (const group of [spots[a], spots[b], spots[c]]) {
            for (const cell of group) if (seen.indexOf(cell) === -1) seen.push(cell);
          }
          if (seen.length !== 3) continue;
          const keep = (1 << a) | (1 << b) | (1 << c);
          let changed = false;
          for (const cell of seen) {
            const extra = cand[cell] & ~keep;
            if (!extra) continue;
            if (strip(cell, extra) < 0) return -1;
            changed = true;
          }
          if (changed) return 1;
        }
      }
    }
  }
  return 0;
}

function fish(size, byRow) {
  for (let d = 0; d < 9; d++) {
    const bit = 1 << d;
    const lines = [];
    const eligible = [];
    for (let a = 0; a < 9; a++) {
      let mask = 0;
      let open = 0;
      for (let b = 0; b < 9; b++) {
        const cell = byRow ? a * 9 + b : b * 9 + a;
        if (!placed[cell] && (cand[cell] & bit)) {
          mask |= 1 << b;
          open += 1;
        }
      }
      lines.push(mask);
      if (open >= 2 && open <= size) eligible.push(a);
    }
    const group = [];
    const walk = (start) => {
      if (group.length === size) {
        let union = 0;
        for (const line of group) union |= lines[line];
        if (popcount(union) !== size) return 0;
        let changed = false;
        const skip = new Uint8Array(9);
        for (const line of group) skip[line] = 1;
        for (let a = 0; a < 9; a++) {
          if (skip[a]) continue;
          for (let b = 0; b < 9; b++) {
            if ((union & (1 << b)) === 0) continue;
            const cell = byRow ? a * 9 + b : b * 9 + a;
            if (placed[cell] || (cand[cell] & bit) === 0) continue;
            if (!drop(cell, bit)) return -1;
            changed = true;
          }
        }
        return changed ? 1 : 0;
      }
      for (let i = start; i < eligible.length; i++) {
        group.push(eligible[i]);
        const result = walk(i + 1);
        group.pop();
        if (result !== 0) return result;
      }
      return 0;
    };
    const result = walk(0);
    if (result !== 0) return result;
  }
  return 0;
}

function xywing() {
  const cells = [];
  for (let i = 0; i < 81; i++) if (!placed[i] && popcount(cand[i]) === 2) cells.push(i);
  for (let p = 0; p < cells.length; p++) {
    const pivot = cells[p];
    const xy = cand[pivot];
    for (let a = 0; a < cells.length; a++) {
      if (a === p) continue;
      const pincerA = cells[a];
      if (ROW[pincerA] !== ROW[pivot] && COL[pincerA] !== COL[pivot] && BOX[pincerA] !== BOX[pivot]) continue;
      const az = cand[pincerA];
      if (popcount(az & xy) !== 1 || popcount(az & ~xy) !== 1) continue;
      const zBit = az & ~xy;
      const xBit = az & xy;
      for (let b = a + 1; b < cells.length; b++) {
        if (b === p) continue;
        const pincerB = cells[b];
        if (ROW[pincerB] !== ROW[pivot] && COL[pincerB] !== COL[pivot] && BOX[pincerB] !== BOX[pivot]) continue;
        if (cand[pincerB] !== (zBit | (xy ^ xBit))) continue;
        let changed = false;
        const peers = PEERS[pincerA];
        for (let i = 0; i < peers.length; i++) {
          const cell = peers[i];
          if (cell === pincerB || cell === pivot) continue;
          if (ROW[cell] !== ROW[pincerB] && COL[cell] !== COL[pincerB] && BOX[cell] !== BOX[pincerB]) continue;
          if ((cand[cell] & zBit) === 0) continue;
          if (!drop(cell, zBit)) return -1;
          changed = true;
        }
        if (changed) return 1;
      }
    }
  }
  return 0;
}

function allPlaced() {
  for (let i = 0; i < 81; i++) if (!placed[i]) return false;
  return true;
}

function runTier(steps, tier) {
  for (let i = 0; i < steps.length; i++) {
    const result = steps[i].fn();
    if (result < 0) return -1;
    if (result > 0) {
      noteTech(steps[i].name, tier);
      return 1;
    }
  }
  return 0;
}

const TIER2 = [
  { name: "naked-pair", fn: nakedPairs },
  { name: "hidden-pair", fn: hiddenPairs },
  { name: "pointing", fn: pointing },
  { name: "claiming", fn: claiming },
  { name: "naked-triple", fn: nakedTriples },
  { name: "hidden-triple", fn: hiddenTriples },
];

const TIER3 = [
  { name: "x-wing", fn: () => fish(2, true) || fish(2, false) },
  { name: "swordfish", fn: () => fish(3, true) || fish(3, false) },
  { name: "xy-wing", fn: xywing },
];

function solve(givens, maxRank) {
  cand.fill(ALL);
  placed.fill(0);
  value.fill(0);
  usedTech.length = 0;
  usedRank = 1;
  for (let i = 0; i < 81; i++) {
    const digit = givens[i] | 0;
    if (!digit) continue;
    if (!place(i, 1 << (digit - 1))) return { solved: false, rank: 0, techniques: [], grid: null };
  }
  for (let step = 0; step < 240; step++) {
    if (clearSingles() < 0) return { solved: false, rank: 0, techniques: usedTech.slice(), grid: null };
    if (allPlaced()) {
      return { solved: true, rank: usedRank, techniques: usedTech.slice(), grid: Array.from(value) };
    }
    if (maxRank < 2) return { solved: false, rank: usedRank, techniques: usedTech.slice(), grid: null };
    const mid = runTier(TIER2, 2);
    if (mid < 0) return { solved: false, rank: 0, techniques: usedTech.slice(), grid: null };
    if (mid > 0) continue;
    if (maxRank < 3) return { solved: false, rank: usedRank, techniques: usedTech.slice(), grid: null };
    const hard = runTier(TIER3, 3);
    if (hard < 0) return { solved: false, rank: 0, techniques: usedTech.slice(), grid: null };
    if (hard > 0) continue;
    return { solved: false, rank: usedRank, techniques: usedTech.slice(), grid: null };
  }
  return { solved: false, rank: 0, techniques: usedTech.slice(), grid: null };
}

function isValidGrid(grid) {
  if (!grid || grid.length !== 81) return false;
  for (let u = 0; u < UNITS.length; u++) {
    let mask = 0;
    const unit = UNITS[u];
    for (let k = 0; k < 9; k++) {
      const digit = grid[unit[k]] | 0;
      if (digit < 1 || digit > 9) return false;
      const bit = 1 << (digit - 1);
      if (mask & bit) return false;
      mask |= bit;
    }
  }
  return true;
}

function givensConflict(givens) {
  for (let u = 0; u < UNITS.length; u++) {
    let mask = 0;
    const unit = UNITS[u];
    for (let k = 0; k < 9; k++) {
      const digit = givens[unit[k]] | 0;
      if (!digit) continue;
      const bit = 1 << (digit - 1);
      if (mask & bit) return true;
      mask |= bit;
    }
  }
  return false;
}

function countFilled(givens) {
  let count = 0;
  for (let i = 0; i < 81; i++) if (givens[i]) count += 1;
  return count;
}

export function countSolutions(givens, cap = 2) {
  if (givensConflict(givens)) return 0;
  const rows = new Uint16Array(9);
  const cols = new Uint16Array(9);
  const boxes = new Uint16Array(9);
  const empty = [];
  for (let i = 0; i < 81; i++) {
    const digit = givens[i] | 0;
    if (!digit) {
      empty.push(i);
      continue;
    }
    const bit = 1 << (digit - 1);
    rows[ROW[i]] |= bit;
    cols[COL[i]] |= bit;
    boxes[BOX[i]] |= bit;
  }
  let count = 0;
  const search = () => {
    if (count >= cap) return;
    let bestAt = -1;
    let bestMask = 0;
    let bestSize = 10;
    for (let k = 0; k < empty.length; k++) {
      const cell = empty[k];
      if (cell < 0) continue;
      const mask = ALL & ~rows[ROW[cell]] & ~cols[COL[cell]] & ~boxes[BOX[cell]];
      const size = popcount(mask);
      if (size < bestSize) {
        bestSize = size;
        bestMask = mask;
        bestAt = k;
        if (size <= 1) break;
      }
    }
    if (bestAt < 0) {
      count += 1;
      return;
    }
    if (bestSize === 0) return;
    const cell = empty[bestAt];
    empty[bestAt] = -1;
    const r = ROW[cell];
    const c = COL[cell];
    const b = BOX[cell];
    let mask = bestMask;
    while (mask && count < cap) {
      const bit = mask & -mask;
      mask ^= bit;
      rows[r] |= bit;
      cols[c] |= bit;
      boxes[b] |= bit;
      search();
      rows[r] ^= bit;
      cols[c] ^= bit;
      boxes[b] ^= bit;
    }
    empty[bestAt] = cell;
  };
  search();
  return count;
}

function fillBase(rand) {
  const grid = new Uint8Array(81);
  const rows = new Uint16Array(9);
  const cols = new Uint16Array(9);
  const boxes = new Uint16Array(9);
  const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const fill = (index) => {
    if (index === 81) return true;
    const r = ROW[index];
    const c = COL[index];
    const b = BOX[index];
    shuffle(digits, rand);
    for (let k = 0; k < 9; k++) {
      const digit = digits[k];
      const bit = 1 << (digit - 1);
      if (rows[r] & bit || cols[c] & bit || boxes[b] & bit) continue;
      grid[index] = digit;
      rows[r] |= bit;
      cols[c] |= bit;
      boxes[b] |= bit;
      if (fill(index + 1)) return true;
      rows[r] ^= bit;
      cols[c] ^= bit;
      boxes[b] ^= bit;
      grid[index] = 0;
    }
    return false;
  };
  if (!fill(0) || !isValidGrid(grid)) throw new Error("Sudoku base grid was not valid");
  return grid;
}

const BASE = fillBase(mulberry32(fnv("stagewise-sudoku-base-v1")));

function transformed(rand) {
  const perm = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], rand);
  const digitMap = new Uint8Array(10);
  for (let d = 1; d <= 9; d++) digitMap[d] = perm[d - 1];
  const bands = shuffle([0, 1, 2], rand);
  const rows = [0, 1, 2].map(() => shuffle([0, 1, 2], rand));
  const stacks = shuffle([0, 1, 2], rand);
  const cols = [0, 1, 2].map(() => shuffle([0, 1, 2], rand));
  const mirror = rand() < 0.5;
  const transpose = rand() < 0.5;
  const out = new Uint8Array(81);
  for (let br = 0; br < 3; br++) {
    for (let r = 0; r < 3; r++) {
      const srcR = bands[br] * 3 + rows[br][r];
      for (let bs = 0; bs < 3; bs++) {
        for (let c = 0; c < 3; c++) {
          const srcC = stacks[bs] * 3 + cols[bs][c];
          let dstR = br * 3 + r;
          let dstC = bs * 3 + c;
          if (mirror) dstC = 8 - dstC;
          if (transpose) {
            const swap = dstR;
            dstR = dstC;
            dstC = swap;
          }
          out[dstR * 9 + dstC] = digitMap[BASE[srcR * 9 + srcC]];
        }
      }
    }
  }
  return out;
}

function removalGroups(rand, symmetric) {
  if (!symmetric) {
    const cells = [];
    for (let i = 0; i < 81; i++) cells.push([i]);
    return shuffle(cells, rand);
  }
  const groups = [];
  for (let i = 0; i < 40; i++) groups.push([i, 80 - i]);
  groups.push([40]);
  return shuffle(groups, rand);
}

function restore(givens, group, saved) {
  for (let k = 0; k < group.length; k++) givens[group[k]] = saved[k];
}

function carveEasy(solution, level, rand, symmetric) {
  const givens = solution.slice();
  const groups = removalGroups(rand, symmetric);
  for (let guard = 0; guard < 90; guard++) {
    let removed = false;
    for (let g = 0; g < groups.length; g++) {
      const group = groups[g];
      if (group.some((cell) => !givens[cell])) continue;
      if (countFilled(givens) - group.length < level.minClues) continue;
      const saved = group.map((cell) => givens[cell]);
      for (let k = 0; k < group.length; k++) givens[group[k]] = 0;
      const grade = solve(givens, 1);
      if (!grade.solved) {
        restore(givens, group, saved);
        continue;
      }
      removed = true;
      if (countFilled(givens) <= level.target) return finish(solution, givens, level, grade);
    }
    if (!removed) break;
  }
  return finish(solution, givens, level, solve(givens, 1));
}

function carveRated(solution, level, rand, symmetric) {
  const givens = solution.slice();
  const groups = removalGroups(rand, symmetric);
  for (let guard = 0; guard < 90; guard++) {
    let removed = false;
    for (let g = 0; g < groups.length; g++) {
      const group = groups[g];
      if (group.some((cell) => !givens[cell])) continue;
      const before = countFilled(givens);
      if (before - group.length < level.minClues) continue;
      const saved = group.map((cell) => givens[cell]);
      for (let k = 0; k < group.length; k++) givens[group[k]] = 0;
      if (countSolutions(givens, 2) !== 1) {
        restore(givens, group, saved);
        continue;
      }
      const left = before - group.length;
      if (left > level.maxClues) {
        removed = true;
        continue;
      }
      const grade = solve(givens, level.rank);
      if (!grade.solved || grade.grid.some((digit, index) => digit !== solution[index])) {
        restore(givens, group, saved);
        continue;
      }
      removed = true;
      if (grade.rank === level.rank && left <= level.target) return finish(solution, givens, level, grade);
    }
    if (!removed) break;
  }
  return finish(solution, givens, level, solve(givens, level.rank));
}

function carve(solution, level, rand, symmetric) {
  return level.rank === 1 ? carveEasy(solution, level, rand, symmetric) : carveRated(solution, level, rand, symmetric);
}

function finish(solution, givens, level, grade) {
  const clues = countFilled(givens);
  if (!grade.solved || grade.rank !== level.rank) return null;
  if (clues < level.minClues || clues > level.maxClues) return null;
  for (let i = 0; i < 81; i++) if (grade.grid[i] !== solution[i]) return null;
  if (countSolutions(givens, 2) !== 1) return null;
  return {
    givens: Array.from(givens),
    clues,
    rating: RANK_NAME[grade.rank],
    techniques: grade.techniques,
  };
}

function tryOnce(level, rand) {
  const solution = transformed(rand);
  if (!isValidGrid(solution)) return null;
  let symmetric = true;
  let carved = carve(solution, level, rand, true);
  if (!carved && level.rank > 1) {
    symmetric = false;
    carved = carve(solution, level, rand, false);
  }
  if (!carved) return null;
  return { ...carved, solution: Array.from(solution), level: level.id, symmetric };
}

const daily = new Map();

export function generateSudoku(date, levelId) {
  const level = LEVELS[levelId];
  if (!level) throw new Error(`Unknown sudoku level: ${levelId}`);
  const key = `${levelId}|${date}`;
  const cached = daily.get(key);
  if (cached) return cached;
  for (let attempt = 0; attempt < 200; attempt++) {
    const rand = mulberry32(fnv(`${level.namespace}|${date}|${attempt}`));
    const record = tryOnce(level, rand);
    if (!record) continue;
    record.attempt = attempt + 1;
    daily.set(key, record);
    return record;
  }
  throw new Error(`No sudoku for ${levelId} on ${date}`);
}

export function auditSudoku(record, levelId) {
  const level = LEVELS[levelId];
  const problems = [];
  if (!level || !record || !record.givens || !record.solution) return { ok: false, problems: ["shape"] };
  if (record.givens.length !== 81 || record.solution.length !== 81) problems.push("shape");
  if (!isValidGrid(record.solution)) problems.push("solution");
  if (givensConflict(record.givens)) problems.push("conflict");
  let clues = 0;
  for (let i = 0; i < 81; i++) {
    if (!record.givens[i]) continue;
    clues += 1;
    if (record.givens[i] !== record.solution[i]) problems.push("given");
  }
  if (clues !== record.clues) problems.push("clue-count");
  if (level && (clues < level.minClues || clues > level.maxClues)) problems.push(`range:${clues}`);
  if (record.rating !== RANK_NAME[level.rank]) problems.push("rating");
  const solutions = problems.includes("shape") ? 0 : countSolutions(record.givens, 2);
  if (solutions !== 1) problems.push(`solutions:${solutions}`);
  if (level.rank > 1) {
    const easier = solve(Uint8Array.from(record.givens), level.rank - 1);
    if (easier.solved) problems.push("too-easy");
  }
  const grade = solve(Uint8Array.from(record.givens), level.rank);
  if (!grade.solved) problems.push("unsolved");
  else if (grade.rank !== level.rank) problems.push(`rank:${grade.rank}`);
  else if (grade.grid.some((digit, index) => digit !== record.solution[index])) problems.push("mismatch");
  return { ok: problems.length === 0, problems, clues, techniques: record.techniques };
}
