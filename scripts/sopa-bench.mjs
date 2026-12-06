import { generateSopa, auditSopa, SOPA_LEVELS } from "../src/sopa-gen.mjs";

const days = Number(process.argv[2] || 366);

function dates(count) {
  const out = [];
  const start = Date.UTC(2026, 0, 1);
  for (let i = 0; i < count; i++) out.push(new Date(start + i * 86400000).toISOString().slice(0, 10));
  return out;
}

const list = dates(days);
let failed = 0;
for (const language of ["es", "en"]) {
for (const level of SOPA_LEVELS) {
  const times = [];
  let backward = 0;
  let levelFailed = 0;
  for (const date of list) {
    const started = performance.now();
    try {
      const board = generateSopa(date, level.id, language);
      if (language === "en" && board.letters.some((letter) => !/^[A-Z]$/.test(letter))) {
        failed++;
        levelFailed++;
        console.error("ASCII", level.id, date);
        continue;
      }
      times.push(performance.now() - started);
      const check = auditSopa(board, level.id);
      if (!check.ok) {
        failed++;
        levelFailed++;
        console.error("AUDIT", level.id, date, check.problems.join(","));
        continue;
      }
      const back = board.paths.some((path) => {
        const dr = Math.floor(path[1] / board.size) - Math.floor(path[0] / board.size);
        const dc = (path[1] % board.size) - (path[0] % board.size);
        return dr < 0 || (dr === 0 && dc < 0);
      });
      if (back) backward++;
      if (level.id !== "advanced" && back) {
        failed++;
        levelFailed++;
        console.error("BACKWARD", level.id, date);
      }
    } catch (error) {
      failed++;
      levelFailed++;
      times.push(performance.now() - started);
      console.error("FAIL", level.id, date, error.message);
    }
  }
  const sorted = [...times].sort((a, b) => a - b);
  const pick = (p) => sorted[Math.min(sorted.length - 1, Math.floor(p * (sorted.length - 1)))];
  console.log(
    JSON.stringify({
      lang: language,
      level: level.id,
      size: level.size,
      words: level.words,
      failures: levelFailed,
      backwardDays: backward,
      ms: {
        p50: Math.round(pick(0.5) * 10) / 10,
        p95: Math.round(pick(0.95) * 10) / 10,
        max: Math.round(sorted[sorted.length - 1] * 10) / 10,
      },
    }),
  );
}
}
if (failed) process.exit(1);
