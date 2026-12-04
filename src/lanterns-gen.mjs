/**
 * Daily Lanterns boards. Each level has its own namespace.
 * A board is kept only when one non-touching placement fits the patios.
 */

const LEVELS = {
  basic: {
    id: "basic",
    size: 6,
    namespace: "stagewise-queens-basic-v1",
    minChoices: 0,
    maxChoices: 3,
    targetChoices: 1,
    maxBranch: 2,
    minForced: 4,
    maxForced: 12,
    targetForced: 6,
    attempts: 28,
  },
  intermediate: {
    id: "intermediate",
    size: 7,
    namespace: "stagewise-queens-intermediate-v1",
    minChoices: 1,
    maxChoices: 5,
    targetChoices: 3,
    maxBranch: 3,
    minForced: 3,
    maxForced: 12,
    targetForced: 4,
    attempts: 28,
  },
  advanced: {
    id: "advanced",
    size: 8,
    namespace: "stagewise-queens-advanced-v1",
    // Fewer cells fall into place on their own.
    minChoices: 3,
    maxChoices: 12,
    targetChoices: 6,
    maxBranch: 4,
    minForced: 0,
    maxForced: 3,
    targetForced: 1,
    attempts: 16,
  },
};

export const LANTERN_LEVELS = ["basic", "intermediate", "advanced"].map((id) => ({
  id,
  size: LEVELS[id].size,
}));

const placements = new Map();
const daily = new Map();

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

function neighbors(cell, size) {
  const row = Math.floor(cell / size);
  const col = cell % size;
  const cells = [];
  if (row > 0) cells.push(cell - size);
  if (row < size - 1) cells.push(cell + size);
  if (col > 0) cells.push(cell - 1);
  if (col < size - 1) cells.push(cell + 1);
  return cells;
}

function touches(a, b, size) {
  const rowA = Math.floor(a / size);
  const colA = a % size;
  const rowB = Math.floor(b / size);
  const colB = b % size;
  return Math.max(Math.abs(rowA - rowB), Math.abs(colA - colB)) === 1;
}

function fitsPlacement(regions, cols) {
  const size = cols.length;
  let seen = 0;
  const full = (1 << size) - 1;
  for (let row = 0; row < size; row++) {
    const region = regions[row * size + cols[row]];
    if (region < 0 || region >= size) return false;
    const bit = 1 << region;
    if (seen & bit) return false;
    seen |= bit;
  }
  return seen === full;
}

function allPlacements(size) {
  const cached = placements.get(size);
  if (cached) return cached;
  const used = new Array(size).fill(false);
  const cols = new Array(size).fill(-1);
  const list = [];
  const walk = (row) => {
    if (row === size) {
      list.push(cols.slice());
      return;
    }
    for (let col = 0; col < size; col++) {
      if (used[col] || (row > 0 && Math.abs(cols[row - 1] - col) <= 1)) continue;
      used[col] = true;
      cols[row] = col;
      walk(row + 1);
      used[col] = false;
    }
  };
  walk(0);
  const byCell = Array.from({ length: size * size }, () => []);
  list.forEach((placed, index) => {
    for (let row = 0; row < size; row++) byCell[row * size + placed[row]].push(index);
  });
  const pack = { list, byCell };
  placements.set(size, pack);
  return pack;
}

function regionCounts(regions, size) {
  const counts = new Array(size).fill(0);
  for (const region of regions) counts[region]++;
  return counts;
}

function regionConnected(regions, region, size) {
  const cells = [];
  regions.forEach((id, cell) => {
    if (id === region) cells.push(cell);
  });
  if (cells.length === 0) return false;
  const member = new Set(cells);
  const seen = new Set([cells[0]]);
  const stack = [cells[0]];
  while (stack.length) {
    const cell = stack.pop();
    for (const next of neighbors(cell, size)) {
      if (!member.has(next) || seen.has(next)) continue;
      seen.add(next);
      stack.push(next);
    }
  }
  return seen.size === cells.length;
}

function matchingPlacements(regions, list) {
  const size = Math.round(Math.sqrt(regions.length));
  return list.filter((cols) => {
    const seen = new Set();
    for (let row = 0; row < size; row++) {
      const region = regions[row * size + cols[row]];
      if (seen.has(region)) return false;
      seen.add(region);
    }
    return seen.size === size;
  });
}

function growRegions(cols, rand) {
  const size = cols.length;
  const regions = new Array(size * size).fill(-1);
  const queue = cols.map((col, row) => ({ cell: row * size + col, id: row }));
  shuffle(queue, rand);
  for (const seed of queue) regions[seed.cell] = seed.id;
  let cursor = 0;
  while (cursor < queue.length) {
    const { cell, id } = queue[cursor++];
    const around = neighbors(cell, size);
    shuffle(around, rand);
    for (const next of around) {
      if (regions[next] !== -1) continue;
      regions[next] = id;
      queue.push({ cell: next, id });
    }
  }
  return regions;
}

function retint(regions, solution, other, rand) {
  const size = solution.length;
  const candidates = [];
  for (let row = 0; row < size; row++) {
    if (other[row] !== solution[row]) candidates.push(row * size + other[row]);
  }
  shuffle(candidates, rand);
  const solutionCells = new Set(solution.map((col, row) => row * size + col));
  for (const cell of candidates) {
    if (solutionCells.has(cell)) continue;
    const previous = regions[cell];
    const used = new Set();
    for (let row = 0; row < size; row++) {
      const placed = row * size + other[row];
      if (placed !== cell) used.add(regions[placed]);
    }
    const options = [...used];
    shuffle(options, rand);
    for (const next of options) {
      if (next === previous) continue;
      if (!neighbors(cell, size).some((near) => regions[near] === next)) continue;
      regions[cell] = next;
      const counts = regionCounts(regions, size);
      if (
        counts.every((count) => count >= 2) &&
        regionConnected(regions, previous, size) &&
        regionConnected(regions, next, size) &&
        matchingPlacements(regions, [solution]).length === 1
      )
        return true;
      regions[cell] = previous;
    }
  }
  return false;
}

function analyze(puzzle, solution) {
  const size = puzzle.size;
  const open = [];
  for (let row = 0; row < size; row++) open.push(new Array(size).fill(true));
  let choices = 0;
  let maxBranch = 1;
  let forced = 0;
  const placed = new Array(size).fill(-1);
  const place = (row, col) => {
    for (let c = 0; c < size; c++) open[row][c] = c === col;
    for (let r = 0; r < size; r++) if (r !== row) open[r][col] = false;
    const region = puzzle.regions[row * size + col];
    for (let cell = 0; cell < size * size; cell++) {
      if (puzzle.regions[cell] !== region) continue;
      const r = Math.floor(cell / size);
      const c = cell % size;
      if (r !== row || c !== col) open[r][c] = false;
    }
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if ((r !== row || c !== col) && Math.max(Math.abs(r - row), Math.abs(c - col)) === 1)
          open[r][c] = false;
      }
    }
    placed[row] = col;
  };
  for (let step = 0; step < size * size && placed.some((col) => col < 0); step++) {
    let did = false;
    for (let row = 0; row < size && !did; row++) {
      if (placed[row] >= 0) continue;
      const cols = open[row].map((ok, col) => (ok ? col : -1)).filter((col) => col >= 0);
      if (cols.length === 1) {
        place(row, cols[0]);
        did = true;
      }
    }
    if (!did) {
      for (let region = 0; region < size && !did; region++) {
        const cells = [];
        for (let cell = 0; cell < size * size; cell++) {
          if (puzzle.regions[cell] !== region) continue;
          const row = Math.floor(cell / size);
          const col = cell % size;
          if (open[row][col] && placed[row] < 0) cells.push({ row, col });
        }
        if (cells.length === 1) {
          place(cells[0].row, cells[0].col);
          did = true;
        }
      }
    }
    if (!did) {
      for (let col = 0; col < size && !did; col++) {
        const rows = [];
        for (let row = 0; row < size; row++) if (placed[row] < 0 && open[row][col]) rows.push(row);
        if (rows.length === 1) {
          place(rows[0], col);
          did = true;
        }
      }
    }
    if (did) {
      forced++;
      continue;
    }
    let best = size + 1;
    let row = -1;
    let col = -1;
    for (let r = 0; r < size; r++) {
      if (placed[r] >= 0) continue;
      const cols = open[r].map((ok, c) => (ok ? c : -1)).filter((c) => c >= 0);
      if (cols.length > 1 && cols.length < best && cols.includes(solution[r])) {
        best = cols.length;
        row = r;
        col = solution[r];
      }
    }
    for (let region = 0; region < size; region++) {
      const cells = [];
      for (let cell = 0; cell < size * size; cell++) {
        if (puzzle.regions[cell] !== region) continue;
        const r = Math.floor(cell / size);
        const c = cell % size;
        if (placed[r] < 0 && open[r][c]) cells.push({ row: r, col: c });
      }
      if (cells.length > 1 && cells.length < best) {
        const hit = cells.find((cell) => cell.col === solution[cell.row]);
        if (!hit) continue;
        best = cells.length;
        row = hit.row;
        col = hit.col;
      }
    }
    if (row < 0) break;
    choices++;
    if (best > maxBranch) maxBranch = best;
    place(row, col);
  }
  const minRegion = Math.min(...regionCounts(puzzle.regions, size));
  return { choices, maxBranch, forcedRounds: forced, minRegion };
}

function inBand(analysis, profile) {
  return (
    analysis.minRegion >= 2 &&
    analysis.choices >= profile.minChoices &&
    analysis.choices <= profile.maxChoices &&
    analysis.maxBranch <= profile.maxBranch &&
    analysis.forcedRounds >= profile.minForced &&
    analysis.forcedRounds <= profile.maxForced
  );
}

function scoreOf(analysis, profile) {
  let score = Math.abs(analysis.choices - profile.targetChoices);
  score += Math.abs(analysis.forcedRounds - profile.targetForced) * 2;
  if (!inBand(analysis, profile)) score += 40;
  return score;
}

function solutionFits(regions, cols) {
  const size = cols.length;
  if (regions.length !== size * size) return false;
  if (regionCounts(regions, size).some((count) => count < 2)) return false;
  for (let region = 0; region < size; region++) {
    if (!regionConnected(regions, region, size)) return false;
  }
  const seen = new Set();
  for (let row = 0; row < size; row++) {
    const region = regions[row * size + cols[row]];
    if (seen.has(region)) return false;
    seen.add(region);
  }
  return seen.size === size;
}

function nudge(regions, solution, rand) {
  const size = solution.length;
  const border = [];
  for (let cell = 0; cell < regions.length; cell++) {
    if (neighbors(cell, size).some((next) => regions[next] !== regions[cell])) border.push(cell);
  }
  shuffle(border, rand);
  for (const cell of border.slice(0, 16)) {
    const previous = regions[cell];
    const options = [
      ...new Set(
        neighbors(cell, size)
          .map((next) => regions[next])
          .filter((id) => id !== previous),
      ),
    ];
    shuffle(options, rand);
    for (const next of options) {
      regions[cell] = next;
      const counts = regionCounts(regions, size);
      if (
        counts.every((count) => count >= 2) &&
        regionConnected(regions, previous, size) &&
        regionConnected(regions, next, size) &&
        solutionFits(regions, solution)
      )
        return true;
      regions[cell] = previous;
    }
  }
  return false;
}

function tighten(regions, solution, list, rand) {
  let matches = matchingPlacements(regions, list);
  let misses = 0;
  for (let step = 0; step < 36 && matches.length > 1; step++) {
    const before = matches.length;
    const snapshot = regions.slice();
    const other =
      matches.find((cols) => cols.some((col, row) => col !== solution[row])) ?? matches[0];
    const changed = retint(regions, solution, other, rand) || nudge(regions, solution, rand);
    if (!changed) break;
    const next = matchingPlacements(regions, list);
    if (!solutionFits(regions, solution) || next.length === 0 || next.length >= before) {
      for (let i = 0; i < regions.length; i++) regions[i] = snapshot[i];
      if (++misses >= 6) break;
      continue;
    }
    misses = 0;
    matches = next;
  }
  return matches;
}

function finishOff(regions, solution, list, rand) {
  let matches = matchingPlacements(regions, list);
  const size = solution.length;
  for (let pass = 0; pass < 40 && matches.length > 1; pass++) {
    let improved = false;
    const cells = [];
    for (let cell = 0; cell < regions.length; cell++) cells.push(cell);
    shuffle(cells, rand);
    for (const cell of cells) {
      const previous = regions[cell];
      const options = [
        ...new Set(
          neighbors(cell, size)
            .map((next) => regions[next])
            .filter((id) => id !== previous),
        ),
      ];
      for (const next of options) {
        regions[cell] = next;
        const counts = regionCounts(regions, size);
        if (
          counts.some((count) => count < 2) ||
          !regionConnected(regions, previous, size) ||
          !regionConnected(regions, next, size)
        ) {
          regions[cell] = previous;
          continue;
        }
        const nextMatches = matchingPlacements(regions, list);
        if (
          nextMatches.length >= 1 &&
          nextMatches.length < matches.length &&
          matchingPlacements(regions, [solution]).length === 1
        ) {
          matches = nextMatches;
          improved = true;
          if (matches.length === 1) return matches;
          break;
        }
        regions[cell] = previous;
      }
      if (improved) break;
    }
    if (!improved) break;
  }
  return matches;
}

function countAlive(regions, pack) {
  const alive = new Uint8Array(pack.list.length);
  let count = 0;
  for (let index = 0; index < pack.list.length; index++) {
    if (!fitsPlacement(regions, pack.list[index])) continue;
    alive[index] = 1;
    count++;
  }
  return { alive, count };
}

function refit(regions, pack, state, cell) {
  for (const index of pack.byCell[cell]) {
    const ok = fitsPlacement(regions, pack.list[index]) ? 1 : 0;
    if (ok === state.alive[index]) continue;
    state.count += ok ? 1 : -1;
    state.alive[index] = ok;
  }
}

function reduceToOne(regions, solution, pack, rand) {
  const size = solution.length;
  const state = countAlive(regions, pack);
  let misses = 0;
  for (let step = 0; step < 36 && state.count > 1; step++) {
    const border = [];
    for (let cell = 0; cell < regions.length; cell++) {
      if (neighbors(cell, size).some((next) => regions[next] !== regions[cell])) border.push(cell);
    }
    shuffle(border, rand);
    let improved = false;
    for (const cell of border) {
      const previous = regions[cell];
      const options = [
        ...new Set(
          neighbors(cell, size)
            .map((next) => regions[next])
            .filter((id) => id !== previous),
        ),
      ];
      shuffle(options, rand);
      for (const next of options) {
        const before = state.count;
        regions[cell] = next;
        const counts = regionCounts(regions, size);
        if (
          counts.some((count) => count < 2) ||
          !regionConnected(regions, previous, size) ||
          !regionConnected(regions, next, size)
        ) {
          regions[cell] = previous;
          continue;
        }
        refit(regions, pack, state, cell);
        if (fitsPlacement(regions, solution) && state.count >= 1 && state.count < before) {
          improved = true;
          break;
        }
        regions[cell] = previous;
        refit(regions, pack, state, cell);
      }
      if (improved) break;
    }
    if (!improved) {
      if (++misses >= 6) break;
      continue;
    }
    misses = 0;
  }
  return state.count === 1 && fitsPlacement(regions, solution);
}

function tryOnce(date, attempt, profile) {
  const rand = mulberry32(fnv(`${profile.namespace}|${date}|${attempt}`));
  const pack = allPlacements(profile.size);
  const samples = profile.size >= 8 ? 3 : 2;
  for (let sample = 0; sample < samples; sample++) {
    const solution = pack.list[Math.floor(rand() * pack.list.length)].slice();
    const regions = growRegions(solution, rand);
    if (!solutionFits(regions, solution)) continue;
    if (!reduceToOne(regions, solution, pack, rand)) continue;
    if (countLanternSolutions(regions, 2, 80000).count !== 1) continue;
    return {
      puzzle: { size: profile.size, regions },
      solution,
      analysis: analyze({ size: profile.size, regions }, solution),
    };
  }
  return null;
}

export function countLanternSolutions(regions, limit = 2, budget = 150000) {
  const size = Math.round(Math.sqrt(regions.length));
  const usedCol = new Array(size).fill(false);
  const usedRegion = new Array(size).fill(false);
  const cols = new Array(size).fill(-1);
  let count = 0;
  let nodes = 0;
  let complete = true;
  const walk = (row) => {
    if (count >= limit) return;
    if (nodes++ > budget) {
      complete = false;
      return;
    }
    if (row === size) {
      count++;
      return;
    }
    for (let col = 0; col < size; col++) {
      if (usedCol[col]) continue;
      const region = regions[row * size + col];
      if (usedRegion[region]) continue;
      if (row > 0 && Math.abs(cols[row - 1] - col) <= 1) continue;
      usedCol[col] = true;
      usedRegion[region] = true;
      cols[row] = col;
      walk(row + 1);
      usedCol[col] = false;
      usedRegion[region] = false;
      if (count >= limit || !complete) return;
    }
  };
  walk(0);
  return { count, complete, nodes };
}

export function generateLanternRecord(date, levelId) {
  const profile = LEVELS[levelId];
  if (!profile) throw new Error(`Unknown lantern level: ${levelId}`);
  const key = `${levelId}|${date}`;
  const cached = daily.get(key);
  if (cached) return cached;
  let best = null;
  let bestForced = Infinity;
  let bestScore = Infinity;
  let found = 0;
  for (let attempt = 0; attempt < profile.attempts; attempt++) {
    const built = tryOnce(date, attempt, profile);
    if (!built) continue;
    const proof = countLanternSolutions(built.puzzle.regions, 2, 200000);
    if (!(proof.complete && proof.count === 1)) continue;
    const forced = built.analysis.forcedRounds;
    const score = scoreOf(built.analysis, profile);
    if (forced < bestForced || (forced === bestForced && score < bestScore)) {
      best = built;
      bestForced = forced;
      bestScore = score;
    }
    found++;
    if (profile.size < 8 && inBand(built.analysis, profile)) break;
    if (profile.size >= 8 && (bestForced <= 4 || found >= 2)) break;
  }
  if (!best) throw new Error(`No unique lantern board for ${levelId} on ${date}`);
  daily.set(key, best);
  return best;
}

export function generateLanterns(date, levelId) {
  return generateLanternRecord(date, levelId).puzzle;
}

export function lanternsTouch(a, b, size) {
  return touches(a, b, size);
}
