import { auditSudoku, generateSudoku, SUDOKU_LEVELS } from "../src/sudoku-gen.mjs";

const days = Number(process.argv[2] || 400);

function dates(count) {
  const out = [];
  const start = Date.UTC(2026, 0, 1);
  for (let i = 0; i < count; i++) out.push(new Date(start + i * 86400000).toISOString().slice(0, 10));
  return out;
}

function summarize(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const sum = sorted.reduce((total, value) => total + value, 0);
  const pick = (p) => sorted[Math.min(sorted.length - 1, Math.floor(p * (sorted.length - 1)))];
  return {
    n: sorted.length,
    min: Math.round(sorted[0] * 10) / 10,
    p50: Math.round(pick(0.5) * 10) / 10,
    p95: Math.round(pick(0.95) * 10) / 10,
    max: Math.round(sorted[sorted.length - 1] * 10) / 10,
    mean: Math.round((sum / sorted.length) * 10) / 10,
  };
}

const list = dates(days);
let failed = 0;
for (const level of SUDOKU_LEVELS) {
  const times = [];
  const clues = [];
  const techniques = {};
  let levelFailed = 0;
  for (const date of list) {
    const started = performance.now();
    let record;
    try {
      record = generateSudoku(date, level.id);
    } catch (error) {
      failed += 1;
      levelFailed += 1;
      times.push(performance.now() - started);
      console.error("FAIL", level.id, date, error.message);
      continue;
    }
    times.push(performance.now() - started);
    clues.push(record.clues);
    for (const name of record.techniques) techniques[name] = (techniques[name] || 0) + 1;
    const check = auditSudoku(record, level.id);
    if (!check.ok) {
      failed += 1;
      levelFailed += 1;
      console.error("AUDIT", level.id, date, check.problems.join(","));
    }
  }
  console.log(
    JSON.stringify({
      level: level.id,
      failures: levelFailed,
      ms: summarize(times),
      clues: clues.length ? summarize(clues) : null,
      techniques,
    }),
  );
}
if (failed) process.exit(1);
