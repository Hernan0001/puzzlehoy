import { generateStitchRecord, verifyUnique, STITCH_LEVELS } from "../src/stitch-gen.mjs";

const days = Number(process.argv[2] || 365);

function dates(count) {
  const out = [];
  const start = Date.UTC(2026, 0, 1);
  for (let i = 0; i < count; i++)
    out.push(new Date(start + i * 86400000).toISOString().slice(0, 10));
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
for (const level of STITCH_LEVELS) {
  const clues = [];
  const times = [];
  let unverified = 0;
  for (const date of list) {
    const started = performance.now();
    let record;
    try {
      record = generateStitchRecord(date, level.id);
    } catch (error) {
      failed++;
      console.error("FAIL", level.id, date, error.message);
      continue;
    }
    times.push(performance.now() - started);
    clues.push(record.analysis.clues);
    const check = verifyUnique(record.puzzle, record.solution, 400000);
    if (!check.ok) {
      unverified++;
      failed++;
      console.error("NOT UNIQUE", level.id, date, check);
    }
  }
  console.log(
    JSON.stringify({
      level: level.id,
      size: level.size,
      failures: list.length - clues.length,
      unverified,
      ms: summarize(times),
      clues: summarize(clues),
    }),
  );
}
if (failed) process.exit(1);
