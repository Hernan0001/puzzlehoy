/**
 * Daily Weave boards. Each level has its own namespace.
 * A board is kept only when a search proves it has one completion.
 */

const LEVELS = {
  basic: {
    id: "basic",
    size: 6,
    boxRows: 2,
    boxCols: 3,
    namespace: "stagewise-grid-basic-v1",
    // A step above today's roughly 14–18 givens.
    minGivens: 18,
    maxGivens: 22,
    targetGivens: 20,
    attempts: 8,
    budget: 50000,
  },
  intermediate: {
    id: "intermediate",
    size: 8,
    boxRows: 2,
    boxCols: 4,
    namespace: "stagewise-grid-intermediate-v1",
    minGivens: 26,
    maxGivens: 34,
    targetGivens: 30,
    attempts: 6,
    budget: 70000,
  },
  advanced: {
    id: "advanced",
    size: 9,
    boxRows: 3,
    boxCols: 3,
    namespace: "stagewise-grid-advanced-v1",
    minGivens: 24,
    maxGivens: 32,
    targetGivens: 28,
    attempts: 6,
    budget: 90000,
  },
};

export const WEAVE_LEVELS = ["basic", "intermediate", "advanced"].map((id) => ({
  id,
  size: LEVELS[id].size,
  boxRows: LEVELS[id].boxRows,
  boxCols: LEVELS[id].boxCols,
}));

const daily = new Map();
const groups = new Map();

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
}

function range(n) {
  return Array.from({ length: n }, (_, i) => i);
}

export function weaveProfile(levelId) {
  const profile = LEVELS[levelId];
  if (!profile) throw new Error(`Unknown weave level: ${levelId}`);
  return profile;
}

function boxIndex(cell, profile) {
  const { size, boxRows, boxCols } = profile;
  const row = Math.floor(cell / size);
  const col = cell % size;
  return Math.floor(row / boxRows) * (size / boxCols) + Math.floor(col / boxCols);
}

function unitGroups(profile) {
  const key = `${profile.size}:${profile.boxRows}:${profile.boxCols}`;
  const cached = groups.get(key);
  if (cached) return cached;
  const { size, boxRows, boxCols } = profile;
  const built = [];
  for (let row = 0; row < size; row++) {
    const cells = [];
    for (let col = 0; col < size; col++) cells.push(row * size + col);
    built.push(cells);
  }
  for (let col = 0; col < size; col++) {
    const cells = [];
    for (let row = 0; row < size; row++) cells.push(row * size + col);
    built.push(cells);
  }
  const boxes = (size / boxRows) * (size / boxCols);
  for (let box = 0; box < boxes; box++) built.push([]);
  for (let cell = 0; cell < size * size; cell++) built[size * 2 + boxIndex(cell, profile)].push(cell);
  groups.set(key, built);
  return built;
}

export function weaveConflicts(values, profile) {
  const bad = new Array(values.length).fill(false);
  for (const group of unitGroups(profile)) {
    const seen = new Map();
    for (const cell of group) {
      const digit = values[cell];
      if (!digit) continue;
      const list = seen.get(digit) ?? [];
      list.push(cell);
      seen.set(digit, list);
    }
    for (const list of seen.values()) {
      if (list.length < 2) continue;
      for (const cell of list) bad[cell] = true;
    }
  }
  return bad;
}

export function weaveSolved(puzzle, values) {
  if (values.length !== puzzle.givens.length || values.some((digit) => digit === 0)) return false;
  if (weaveConflicts(values, puzzle).some(Boolean)) return false;
  return values.every((digit, cell) => !puzzle.givens[cell] || puzzle.givens[cell] === digit);
}

function pattern(row, col, profile) {
  const { size, boxRows, boxCols } = profile;
  return (boxCols * row + Math.floor(row / boxRows) + col) % size;
}

function permuteBands(groupCount, groupSize, rand) {
  const groupsIds = range(groupCount);
  shuffle(groupsIds, rand);
  const order = [];
  for (const id of groupsIds) {
    const inner = range(groupSize).map((offset) => id * groupSize + offset);
    shuffle(inner, rand);
    order.push(...inner);
  }
  return order;
}

function filledGrid(rand, profile) {
  const { size, boxRows, boxCols } = profile;
  const rows = permuteBands(size / boxRows, boxRows, rand);
  const cols = permuteBands(size / boxCols, boxCols, rand);
  const digits = range(size).map((digit) => digit + 1);
  shuffle(digits, rand);
  const grid = new Array(size * size);
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      grid[row * size + col] = digits[pattern(rows[row], cols[col], profile)];
    }
  }
  return grid;
}

function bitIndex(bit) {
  return 31 - Math.clz32(bit);
}

export function countWeaveSolutions(givens, profile, limit = 2, budget = 80000) {
  const { size } = profile;
  const cells = size * size;
  const values = givens.slice();
  const rowMask = new Uint16Array(size);
  const colMask = new Uint16Array(size);
  const boxMask = new Uint16Array(size);
  const full = (2 << size) - 2;
  for (let cell = 0; cell < cells; cell++) {
    const digit = values[cell];
    if (!digit) continue;
    const bit = 1 << digit;
    const row = Math.floor(cell / size);
    const col = cell % size;
    const box = boxIndex(cell, profile);
    if (rowMask[row] & bit || colMask[col] & bit || boxMask[box] & bit)
      return { count: 0, complete: true, nodes: 0 };
    rowMask[row] |= bit;
    colMask[col] |= bit;
    boxMask[box] |= bit;
  }
  const empty = [];
  for (let cell = 0; cell < cells; cell++) if (!values[cell]) empty.push(cell);
  let count = 0;
  let nodes = 0;
  let complete = true;
  const walk = () => {
    if (count >= limit) return;
    if (nodes++ > budget) {
      complete = false;
      return;
    }
    let best = -1;
    let bestMask = 0;
    let bestCount = 99;
    for (let i = 0; i < empty.length; i++) {
      const cell = empty[i];
      if (values[cell]) continue;
      const row = Math.floor(cell / size);
      const col = cell % size;
      const box = boxIndex(cell, profile);
      const avail = full & ~(rowMask[row] | colMask[col] | boxMask[box]);
      let bits = avail;
      let options = 0;
      while (bits) {
        options++;
        bits &= bits - 1;
      }
      if (options === 0) return;
      if (options < bestCount) {
        bestCount = options;
        best = cell;
        bestMask = avail;
        if (options === 1) break;
      }
    }
    if (best < 0) {
      count++;
      return;
    }
    const row = Math.floor(best / size);
    const col = best % size;
    const box = boxIndex(best, profile);
    let mask = bestMask;
    while (mask) {
      const bit = mask & -mask;
      mask ^= bit;
      values[best] = bitIndex(bit);
      rowMask[row] |= bit;
      colMask[col] |= bit;
      boxMask[box] |= bit;
      walk();
      rowMask[row] ^= bit;
      colMask[col] ^= bit;
      boxMask[box] ^= bit;
      values[best] = 0;
      if (count >= limit || !complete) return;
    }
  };
  walk();
  return { count, complete, nodes };
}

function givenCount(values) {
  let count = 0;
  for (const digit of values) if (digit) count++;
  return count;
}

function unique(givens, profile, budget) {
  const searched = countWeaveSolutions(givens, profile, 2, budget);
  return searched.complete && searched.count === 1;
}

function carve(solution, rand, profile) {
  const givens = solution.slice();
  const order = range(solution.length);
  shuffle(order, rand);
  let stalls = 0;
  for (const cell of order) {
    const count = givenCount(givens);
    if (count <= profile.targetGivens) break;
    if (stalls >= 10 && count <= profile.maxGivens) break;
    const saved = givens[cell];
    givens[cell] = 0;
    const searched = countWeaveSolutions(givens, profile, 2, profile.budget);
    if (searched.complete && searched.count === 1) stalls = 0;
    else {
      givens[cell] = saved;
      if (!searched.complete) stalls++;
    }
  }
  const count = givenCount(givens);
  if (count < profile.minGivens) {
    const holes = [];
    for (let cell = 0; cell < givens.length; cell++) if (!givens[cell]) holes.push(cell);
    shuffle(holes, rand);
    for (const cell of holes) {
      if (givenCount(givens) >= profile.minGivens) break;
      givens[cell] = solution[cell];
    }
  }
  return givens;
}

function dayTarget(profile, date) {
  const span = profile.maxGivens - profile.minGivens;
  return profile.minGivens + (fnv(`${profile.namespace}|${date}|givens`) % (span + 1));
}

function tryOnce(date, attempt, profile) {
  const rand = mulberry32(fnv(`${profile.namespace}|${date}|${attempt}`));
  const solution = filledGrid(rand, profile);
  profile = { ...profile, targetGivens: dayTarget(profile, date) };
  if (weaveConflicts(solution, profile).some(Boolean)) return null;
  if (givenCount(solution) !== profile.size * profile.size) return null;
  const givens = carve(solution, rand, profile);
  const clues = givenCount(givens);
  if (clues < profile.minGivens || clues > profile.maxGivens) return null;
  if (!unique(givens, profile, Math.max(profile.budget, 120000))) return null;
  if (!givens.every((digit, cell) => digit === 0 || digit === solution[cell])) return null;
  return {
    puzzle: {
      size: profile.size,
      boxRows: profile.boxRows,
      boxCols: profile.boxCols,
      givens,
    },
    solution,
    analysis: { givens: clues },
  };
}

export function generateWeaveRecord(date, levelId) {
  const profile = weaveProfile(levelId);
  const key = `${levelId}|${date}`;
  const cached = daily.get(key);
  if (cached) return cached;
  for (let attempt = 0; attempt < profile.attempts; attempt++) {
    const built = tryOnce(date, attempt, profile);
    if (!built) continue;
    daily.set(key, built);
    return built;
  }
  throw new Error(`No unique weave for ${levelId} on ${date}`);
}

export function generateWeave(date, levelId) {
  return generateWeaveRecord(date, levelId).puzzle;
}
