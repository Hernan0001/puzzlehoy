import { generateWeaveRecord, countWeaveSolutions, WEAVE_LEVELS } from "../src/weave-gen.mjs";
import {
  generateLanternRecord,
  countLanternSolutions,
  LANTERN_LEVELS,
} from "../src/lanterns-gen.mjs";

const days = Number(process.argv[2] || 365);

function dates(count) {
  const out = [];
  for (let i = 0; i < count; i++)
    out.push(new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10));
  return out;
}

function summarize(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const pick = (p) => sorted[Math.min(sorted.length - 1, Math.floor(p * (sorted.length - 1)))];
  const sum = sorted.reduce((total, value) => total + value, 0);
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

for (const level of WEAVE_LEVELS) {
  const givens = [];
  const times = [];
  for (const date of list) {
    const started = performance.now();
    let record;
    try {
      record = generateWeaveRecord(date, level.id);
    } catch (error) {
      failed++;
      console.error("WEAVE FAIL", level.id, date, error.message);
      continue;
    }
    times.push(performance.now() - started);
    givens.push(record.analysis.givens);
    const proof = countWeaveSolutions(record.puzzle.givens, record.puzzle, 2, 250000);
    if (!(proof.complete && proof.count === 1)) {
      failed++;
      console.error("WEAVE NOT UNIQUE", level.id, date, proof);
    }
  }
  console.log(
    JSON.stringify({
      puzzle: "weave",
      level: level.id,
      size: level.size,
      failures: list.length - givens.length,
      ms: summarize(times),
      givens: summarize(givens),
    }),
  );
}

for (const level of LANTERN_LEVELS) {
  const choices = [];
  const forced = [];
  const times = [];
  for (const date of list) {
    const started = performance.now();
    let record;
    try {
      record = generateLanternRecord(date, level.id);
    } catch (error) {
      failed++;
      console.error("LANTERN FAIL", level.id, date, error.message);
      continue;
    }
    times.push(performance.now() - started);
    choices.push(record.analysis.choices);
    forced.push(record.analysis.forcedRounds);
    const proof = countLanternSolutions(record.puzzle.regions, 2, 250000);
    if (!(proof.complete && proof.count === 1)) {
      failed++;
      console.error("LANTERN NOT UNIQUE", level.id, date, proof);
    }
  }
  console.log(
    JSON.stringify({
      puzzle: "lanterns",
      level: level.id,
      size: level.size,
      failures: list.length - choices.length,
      ms: summarize(times),
      choices: summarize(choices),
      forced: summarize(forced),
    }),
  );
}

if (failed) process.exit(1);
