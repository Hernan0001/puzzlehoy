/**
 * Daily Stitch boards. Each level has its own namespace, so the puzzle for a
 * New York date is stable and independent of the other levels.
 *
 * A board is accepted only when a full search proves it has one solution.
 */

const LEVELS = {
  basic: {
    id: "basic",
    size: 6,
    namespace: "stagewise-route-basic-v1",
    // A step above today's ~11-clue board: more numbered stops, shorter gaps.
    minClues: 13,
    maxClues: 16,
    varyTarget: true,
    wallSpan: [3, 8],
    wallCount: [2, 5],
    step: [3, 3],
    attempts: 6,
    budget: 30000,
    thinDrops: 8,
    thicken: true,
  },
  intermediate: {
    id: "intermediate",
    size: 7,
    namespace: "stagewise-route-intermediate-v1",
    minClues: 12,
    maxClues: 16,
    varyTarget: true,
    wallSpan: [3, 14],
    wallCount: [10, 16],
    step: [3, 4],
    attempts: 12,
    budget: 60000,
    thinDrops: 12,
    thicken: true,
  },
  advanced: {
    id: "advanced",
    size: 8,
    namespace: "stagewise-route-advanced-v1",
    // Fewer stops on a larger board, so the thread forks more often.
    minClues: 11,
    maxClues: 16,
    varyTarget: true,
    wallSpan: [4, 14],
    wallCount: [4, 8],
    step: [4, 4],
    attempts: 4,
    budget: 8000,
    thinDrops: 0,
    thicken: false,
    carve: true,
    openings: 34,
    openTries: 46,
  },
};

export const STITCH_LEVELS = ["basic", "intermediate", "advanced"].map((id) => ({
  id,
  size: LEVELS[id].size,
}));

const graphs = new Map();
const daily = new Map();
const stamp = new Uint32Array(256);
const stack = new Int16Array(256);
let stampId = 1;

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

export function edgeId(a, b, size) {
  let rowA = Math.floor(a / size);
  let colA = a % size;
  let rowB = Math.floor(b / size);
  let colB = b % size;
  if (rowA > rowB || (rowA === rowB && colA > colB)) {
    const row = rowA;
    const col = colA;
    rowA = rowB;
    colA = colB;
    rowB = row;
    colB = col;
  }
  return rowA === rowB
    ? rowA * (size - 1) + colA
    : size * (size - 1) + rowA * size + colA;
}

function graph(size) {
  const cached = graphs.get(size);
  if (cached) return cached;
  const to = [];
  const edge = [];
  const cells = size * size;
  for (let cell = 0; cell < cells; cell++) {
    const row = Math.floor(cell / size);
    const col = cell % size;
    const neighbors = [];
    const edges = [];
    const add = (next) => {
      neighbors.push(next);
      edges.push(edgeId(cell, next, size));
    };
    if (row > 0) add(cell - size);
    if (row < size - 1) add(cell + size);
    if (col > 0) add(cell - 1);
    if (col < size - 1) add(cell + 1);
    to.push(neighbors);
    edge.push(edges);
  }
  const built = { to, edge };
  graphs.set(size, built);
  return built;
}

export function adjacent(a, b, size) {
  const rowA = Math.floor(a / size);
  const colA = a % size;
  const rowB = Math.floor(b / size);
  const colB = b % size;
  return Math.abs(rowA - rowB) + Math.abs(colA - colB) === 1;
}

function wallMask(puzzle) {
  const mask = new Uint8Array(2 * puzzle.size * (puzzle.size - 1));
  for (const wall of puzzle.walls) {
    if (wall >= 0 && wall < mask.length) mask[wall] = 1;
  }
  return mask;
}

export function clueCount(puzzle) {
  let max = 0;
  for (const clue of puzzle.clues) if (clue > max) max = clue;
  return max;
}

function cluesAreOrdered(puzzle) {
  const max = clueCount(puzzle);
  if (max < 2) return false;
  const seen = new Uint8Array(max + 1);
  for (const clue of puzzle.clues) {
    if (clue === 0) continue;
    if (clue > max) return false;
    seen[clue]++;
  }
  for (let clue = 1; clue <= max; clue++) if (seen[clue] !== 1) return false;
  return true;
}

function canStep(puzzle, walls, cell, edge, seen, nextClue, step, lastClue) {
  if (seen[cell] || walls[edge]) return false;
  const clue = puzzle.clues[cell];
  if (clue !== 0 && clue !== nextClue) return false;
  if (clue === lastClue && step !== puzzle.size * puzzle.size) return false;
  return true;
}

export function nextClueNumber(puzzle, path) {
  let next = 1;
  const last = clueCount(puzzle);
  for (let i = 0; i < path.length; i++) {
    const clue = puzzle.clues[path[i]];
    if (clue !== 0 && (clue !== next || (next++, clue === last && i !== path.length - 1)))
      return next;
  }
  return next;
}

export function legalNext(puzzle, path) {
  const cells = puzzle.size * puzzle.size;
  const last = clueCount(puzzle);
  if (!cluesAreOrdered(puzzle)) return [];
  if (path.length === 0) {
    const start = puzzle.clues.indexOf(1);
    return start >= 0 ? [start] : [];
  }
  const seen = new Uint8Array(cells);
  for (const cell of path) {
    if (cell < 0 || cell >= cells || seen[cell]) return [];
    seen[cell] = 1;
  }
  const walls = wallMask(puzzle);
  const next = nextClueNumber(puzzle, path);
  const head = path[path.length - 1];
  const links = graph(puzzle.size);
  const options = [];
  const neighbors = links.to[head];
  const edges = links.edge[head];
  for (let i = 0; i < neighbors.length; i++) {
    if (
      canStep(
        puzzle,
        walls,
        neighbors[i],
        edges[i],
        seen,
        next,
        path.length + 1,
        last,
      )
    )
      options.push(neighbors[i]);
  }
  return options;
}

export function isSolved(puzzle, path) {
  const cells = puzzle.size * puzzle.size;
  if (path.length !== cells || !cluesAreOrdered(puzzle)) return false;
  const seen = new Uint8Array(cells);
  const walls = wallMask(puzzle);
  const links = graph(puzzle.size);
  const last = clueCount(puzzle);
  let next = 1;
  for (let i = 0; i < path.length; i++) {
    const cell = path[i];
    if (cell < 0 || cell >= cells || seen[cell]) return false;
    if (i > 0) {
      const prev = path[i - 1];
      const neighbors = links.to[prev];
      const edges = links.edge[prev];
      let edge = -1;
      for (let n = 0; n < neighbors.length; n++) if (neighbors[n] === cell) edge = edges[n];
      if (edge < 0 || walls[edge]) return false;
    }
    seen[cell] = 1;
    const clue = puzzle.clues[cell];
    if (clue !== 0) {
      if (clue !== next || (clue === last && i !== path.length - 1)) return false;
      next++;
    }
  }
  return next === last + 1;
}

function regionOpen(start, seen, walls, links, filled) {
  const cells = seen.length;
  stampId++;
  if (stampId === 4294967295) {
    stamp.fill(0);
    stampId = 1;
  }
  let top = 0;
  stack[top++] = start;
  stamp[start] = stampId;
  let reached = 0;
  while (top > 0) {
    const cell = stack[--top];
    reached++;
    const neighbors = links.to[cell];
    const edges = links.edge[cell];
    for (let i = 0; i < neighbors.length; i++) {
      const next = neighbors[i];
      if (stamp[next] === stampId || seen[next] || walls[edges[i]]) continue;
      stamp[next] = stampId;
      stack[top++] = next;
    }
  }
  return reached === cells - filled + 1;
}

function countSolutions(puzzle, limit, budget) {
  const cells = puzzle.size * puzzle.size;
  if (puzzle.clues.length !== cells || !cluesAreOrdered(puzzle))
    return { count: 0, complete: true, nodes: 0 };
  const start = puzzle.clues.indexOf(1);
  if (start < 0) return { count: 0, complete: true, nodes: 0 };
  const last = clueCount(puzzle);
  const walls = wallMask(puzzle);
  const links = graph(puzzle.size);
  const seen = new Uint8Array(cells);
  seen[start] = 1;
  let found = 0;
  let nodes = 0;
  let complete = true;
  const walk = (cell, filled, nextClue) => {
    if (found >= limit) return;
    if (nodes++ > budget) {
      complete = false;
      return;
    }
    const clue = puzzle.clues[cell];
    if (clue !== 0 && (clue !== nextClue || (nextClue++, clue === last && filled !== cells)))
      return;
    if (filled === cells) {
      if (nextClue === last + 1) found++;
      return;
    }
    if (!regionOpen(cell, seen, walls, links, filled)) return;
    const neighbors = links.to[cell];
    const edges = links.edge[cell];
    for (let i = 0; i < neighbors.length; i++) {
      const next = neighbors[i];
      if (!canStep(puzzle, walls, next, edges[i], seen, nextClue, filled + 1, last)) continue;
      seen[next] = 1;
      walk(next, filled + 1, nextClue);
      seen[next] = 0;
      if (found >= limit || !complete) return;
    }
  };
  walk(start, 1, 1);
  return { count: found, complete, nodes };
}

export function verifyUnique(puzzle, solution, budget = 250000) {
  if (!isSolved(puzzle, solution))
    return { ok: false, count: 0, complete: true, nodes: 0 };
  const searched = countSolutions(puzzle, 2, budget);
  return {
    ok: searched.complete && searched.count === 1,
    count: searched.count,
    complete: searched.complete,
    nodes: searched.nodes,
  };
}

function makePuzzle(path, clueIndexes, walls) {
  const clues = new Array(path.length).fill(0);
  const ordered = [...clueIndexes].sort((a, b) => a - b);
  for (let i = 0; i < ordered.length; i++) clues[path[ordered[i]]] = i + 1;
  return {
    size: Math.round(Math.sqrt(path.length)),
    clues,
    walls: [...walls],
  };
}

function hamiltonian(size, rand) {
  const cells = size * size;
  const links = graph(size);
  const tries = size >= 8 ? 40 : 24;
  for (let attempt = 0; attempt < tries; attempt++) {
    const start = Math.floor(rand() * cells);
    const seen = new Uint8Array(cells);
    const path = [start];
    seen[start] = 1;
    let budget = size >= 8 ? 20000 : 6000;
    const walk = (cell) => {
      if (path.length === cells) return true;
      if (budget-- <= 0) return false;
      const neighbors = links.to[cell];
      const options = [];
      for (let i = 0; i < neighbors.length; i++) {
        const next = neighbors[i];
        if (seen[next]) continue;
        let onward = 0;
        const after = links.to[next];
        for (let j = 0; j < after.length; j++) if (!seen[after[j]]) onward++;
        options.push({ cell: next, onward, tie: rand() });
      }
      options.sort((a, b) => a.onward - b.onward || a.tie - b.tie);
      for (const option of options) {
        seen[option.cell] = 1;
        path.push(option.cell);
        if (walk(option.cell)) return true;
        path.pop();
        seen[option.cell] = 0;
      }
      return false;
    };
    if (walk(start)) return path;
  }
  return null;
}

function pickWalls(path, rand, profile) {
  const size = profile.size;
  const cells = size * size;
  const order = new Int16Array(cells);
  for (let i = 0; i < path.length; i++) order[path[i]] = i;
  const usedByPath = new Set();
  for (let i = 0; i < path.length - 1; i++) usedByPath.add(edgeId(path[i], path[i + 1], size));
  const links = graph(size);
  const candidates = [];
  const seenEdge = new Set();
  const [spanMin, spanMax] = profile.wallSpan;
  for (let cell = 0; cell < cells; cell++) {
    const neighbors = links.to[cell];
    const edges = links.edge[cell];
    for (let i = 0; i < neighbors.length; i++) {
      const edge = edges[i];
      if (seenEdge.has(edge) || usedByPath.has(edge)) continue;
      seenEdge.add(edge);
      const span = Math.abs(order[cell] - order[neighbors[i]]);
      if (span >= spanMin && span <= spanMax) candidates.push(edge);
    }
  }
  shuffle(candidates, rand);
  const [countMin, countMax] = profile.wallCount;
  const count = countMin + Math.floor(rand() * (countMax - countMin + 1));
  return candidates.slice(0, count).sort((a, b) => a - b);
}

function initialClues(length, rand, profile) {
  const [stepMin, stepMax] = profile.step;
  const step = stepMin + Math.floor(rand() * (stepMax - stepMin + 1));
  const clues = [0];
  for (let i = step; i < length - 1; i += step) clues.push(i);
  clues.push(length - 1);
  return clues;
}

function addMidpoint(clues, limit) {
  const ordered = [...clues].sort((a, b) => a - b);
  let gapAt = 0;
  let gap = 0;
  for (let i = 0; i < ordered.length - 1; i++) {
    const span = ordered[i + 1] - ordered[i];
    if (span > gap) {
      gap = span;
      gapAt = i;
    }
  }
  if (gap <= 1 || ordered.length >= limit) return null;
  ordered.push(ordered[gapAt] + Math.floor(gap / 2));
  ordered.sort((a, b) => a - b);
  return ordered;
}

function thinClues(path, clues, walls, floor, budget, maxDrops) {
  let current = [...clues].sort((a, b) => a - b);
  const middle = current
    .filter((index) => index !== 0 && index !== path.length - 1)
    .sort(
      (a, b) =>
        Math.abs(a - path.length / 2) - Math.abs(b - path.length / 2) || a - b,
    );
  let drops = 0;
  let stalled = 0;
  for (const index of middle) {
    if (current.length <= floor || drops >= maxDrops || stalled >= 2) break;
    drops++;
    const next = current.filter((clue) => clue !== index);
    const result = uniqueness(makePuzzle(path, next, walls), path, budget);
    if (result === "unique") {
      current = next;
      stalled = 0;
    } else if (result === "incomplete") stalled++;
  }
  return current;
}

function thicken(path, clues, target) {
  const chosen = new Set(clues);
  if (chosen.size >= target) return [...chosen].sort((a, b) => a - b);
  const open = [];
  for (let i = 1; i < path.length - 1; i++) if (!chosen.has(i)) open.push(i);
  const need = target - chosen.size;
  if (open.length <= need) {
    for (const index of open) chosen.add(index);
  } else {
    for (let k = 0; k < need; k++) {
      const slot = Math.min(
        open.length - 1,
        Math.max(0, Math.round(((k + 0.5) * open.length) / need - 0.5)),
      );
      chosen.add(open[slot]);
    }
    for (const index of open) {
      if (chosen.size >= target) break;
      chosen.add(index);
    }
  }
  return [...chosen].sort((a, b) => a - b);
}

function analyze(puzzle, path) {
  let choicePoints = 0;
  let maxBranch = 0;
  const prefix = [];
  for (let i = 0; i < path.length - 1; i++) {
    prefix.push(path[i]);
    const options = legalNext(puzzle, prefix);
    if (options.length > maxBranch) maxBranch = options.length;
    if (options.length > 1) choicePoints++;
  }
  return {
    clues: clueCount(puzzle),
    walls: puzzle.walls.length,
    choicePoints,
    maxBranch,
  };
}

function uniqueness(puzzle, path, budget) {
  if (!isSolved(puzzle, path)) return "invalid";
  const searched = countSolutions(puzzle, 2, budget);
  if (searched.count > 1) return "many";
  if (!searched.complete) return "incomplete";
  if (searched.count === 1) return "unique";
  return "none";
}

function uniqueEnough(puzzle, path, budget) {
  return uniqueness(puzzle, path, budget) === "unique";
}

function evenClues(length, count) {
  const chosen = new Set([0, length - 1]);
  if (count > 2) {
    for (let i = 1; i < count - 1; i++)
      chosen.add(Math.round((i * (length - 1)) / (count - 1)));
  }
  for (let i = 1; chosen.size < count && i < length - 1; i++) chosen.add(i);
  return [...chosen].sort((a, b) => a - b);
}

function openForks(path, clues, rand, profile) {
  const size = profile.size;
  const onPath = new Set();
  for (let i = 0; i < path.length - 1; i++) onPath.add(edgeId(path[i], path[i + 1], size));
  const links = graph(size);
  const extras = [];
  const seen = new Set();
  for (let cell = 0; cell < size * size; cell++) {
    for (const edge of links.edge[cell]) {
      if (seen.has(edge) || onPath.has(edge)) continue;
      seen.add(edge);
      extras.push(edge);
    }
  }
  shuffle(extras, rand);
  let walls = extras;
  let opened = 0;
  let tries = 0;
  for (const edge of extras) {
    if (opened >= profile.openings || tries >= profile.openTries) break;
    tries++;
    const nextWalls = walls.filter((wall) => wall !== edge);
    if (uniqueEnough(makePuzzle(path, clues, nextWalls), path, profile.budget)) {
      walls = nextWalls;
      opened++;
    }
  }
  return walls.sort((a, b) => a - b);
}

function dayGoal(profile, date) {
  if (!profile.varyTarget) return profile.minClues;
  const span = profile.maxClues - profile.minClues;
  return profile.minClues + (fnv(`${profile.namespace}|${date}|clues`) % (span + 1));
}

function tryOnce(date, attempt, profile) {
  const rand = mulberry32(fnv(`${profile.namespace}|${date}|${attempt}`));
  const path = hamiltonian(profile.size, rand);
  if (!path) return null;
  const goal = dayGoal(profile, date);
  if (profile.carve) {
    const clues = evenClues(path.length, goal);
    const walls = openForks(path, clues, rand, profile);
    const puzzle = makePuzzle(path, clues, walls);
    if (!uniqueEnough(puzzle, path, Math.max(profile.budget, 20000))) return null;
    return { puzzle, solution: path.slice(), analysis: analyze(puzzle, path) };
  }
  const walls = pickWalls(path, rand, profile);
  let clues = initialClues(path.length, rand, profile);
  let puzzle = makePuzzle(path, clues, walls);
  let status = uniqueness(puzzle, path, profile.budget);
  let added = 0;
  while (status !== "unique" && added++ < 12) {
    const next = addMidpoint(clues, path.length);
    if (!next) return null;
    clues = next;
    puzzle = makePuzzle(path, clues, walls);
    status = uniqueness(puzzle, path, profile.budget);
  }
  if (status !== "unique") return null;
  if (clues.length > goal)
    clues = thinClues(path, clues, walls, goal, profile.budget, profile.thinDrops);
  if (clues.length > profile.maxClues) return null;
  if (profile.thicken && clues.length < goal) clues = thicken(path, clues, goal);
  if (clues.length < profile.minClues) clues = thicken(path, clues, profile.minClues);
  puzzle = makePuzzle(path, clues, walls);
  if (!uniqueEnough(puzzle, path, profile.budget)) return null;
  const found = clueCount(puzzle);
  if (found < profile.minClues || found > profile.maxClues) return null;
  return { puzzle, solution: path.slice(), analysis: analyze(puzzle, path) };
}

export function generateStitchRecord(date, levelId) {
  const profile = LEVELS[levelId];
  if (!profile) throw new Error(`Unknown stitch level: ${levelId}`);
  const key = `${levelId}|${date}`;
  const cached = daily.get(key);
  if (cached) return cached;
  for (let attempt = 0; attempt < profile.attempts; attempt++) {
    const built = tryOnce(date, attempt, profile);
    if (!built) continue;
    daily.set(key, built);
    return built;
  }
  throw new Error(`No unique stitch for ${levelId} on ${date}`);
}

export function generateStitch(date, levelId) {
  return generateStitchRecord(date, levelId).puzzle;
}
