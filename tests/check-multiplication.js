// Multiplication Quick practice check: every sum in the pool is 2-digit × 2-digit, medium or high, never easy;
// the grid steps for every sum give the right digits and the right product; the answer box check and the scheduler work.
// Run: node tests/check-multiplication.js
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.join(__dirname, "..", "public");
const ctx = {};
vm.createContext(ctx);
["js/engine.js", "js/scheduler.js", "practice/multiplication.js", "js/multiply.js"]
  .forEach((f) => vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), ctx, { filename: f }));
const E = ctx.Engine, S = ctx.Scheduler, M = ctx.Multiply;

let failures = 0;
const fail = (msg) => { if (failures++ < 30) console.log("FAIL " + msg); };
const type = E.PRACTICE.find((p) => p.topic === "multiplication")?.types[0];
if (!type || type.id !== "mul") { console.log("FAIL no multiplication practice type"); process.exit(1); }

/* Independent difficulty facts for a × b. */
const facts = (a, b) => {
  const a0 = a % 10, b1 = Math.floor(b / 10), b0 = b % 10;
  const row1 = a * b0, row2 = a * b1 * 10;
  let carry = 0, addCarries = 0;
  for (let k = 0; k < 4; k++) {
    const s = Math.floor(row1 / 10 ** k) % 10 + Math.floor(row2 / 10 ** k) % 10 + carry;
    carry = Math.floor(s / 10);
    addCarries += carry;
  }
  return { row1Carry: b0 * a0 >= 10, row2Carry: b1 * a0 >= 10, addCarries, row1, row2, threeDigitRows: row1 >= 100 && a * b1 >= 100 };
};

/* Reads a step question: "6 × 3 = ?", "12 + 1 = ?", "8 + 0 + 1 = ?", "Write 0 to hold the ones place", "Write 1". */
const value = (q) => {
  const text = q.map(([x]) => x).join(" ");
  const write = text.match(/^Write (\d)/);
  if (write) return Number(write[1]);
  const m = text.match(/^(\d+(?: [×+] \d+)+) = \?$/);
  if (!m) return NaN;
  const parts = m[1].split(" ");
  let v = Number(parts[0]);
  for (let i = 1; i < parts.length; i += 2) v = parts[i] === "×" ? v * Number(parts[i + 1]) : v + Number(parts[i + 1]);
  return v;
};

// 1. The pool: 2 lists (medium, high), no duplicates, 2-digit numbers only, no easy sums.
const groups = type.groups(S.DEFAULTS);
if (groups.length !== 2) fail(`expected 2 lists (medium, high), found ${groups.length}`);
const [medium, high] = groups;
const all = groups.flat();
if (new Set(all.map((p) => p.join("/"))).size !== all.length) fail("duplicate sums in the pool");
const EASY = [10, 11, 20];
all.forEach(([a, b], i) => {
  const f = facts(a, b), isHigh = i >= medium.length;
  if (a < 10 || a > 99 || b < 10 || b > 99) fail(`${a} × ${b}: not 2-digit × 2-digit`);
  if (EASY.includes(a) || EASY.includes(b)) fail(`${a} × ${b}: uses 10, 11 or 20`);
  if (b % 10 === 0) fail(`${a} × ${b}: multiplier is a multiple of 10`);
  if (!f.row1Carry && !f.row2Carry && !f.addCarries) fail(`${a} × ${b}: no carry (easy)`);
  const highRule = f.threeDigitRows && (f.row1Carry || f.row2Carry) && f.addCarries > 0;
  if (isHigh && !highRule) fail(`${a} × ${b}: in the high list but breaks the high rule`);
  if (!isHigh && highRule) fail(`${a} × ${b}: in the medium list but meets the high rule`);
});
// The parent's examples: 28 × 23 medium, 49 × 63 and 92 × 35 high; easy sums left out.
const where = (a, b) => (medium.some(([x, y]) => x === a && y === b) ? "medium" : high.some(([x, y]) => x === a && y === b) ? "high" : "out");
[[28, 23, "medium"], [49, 63, "high"], [92, 35, "high"], [71, 22, "out"], [23, 10, "out"], [45, 11, "out"], [37, 20, "out"], [12, 13, "out"], [34, 50, "out"]]
  .forEach(([a, b, want]) => { if (where(a, b) !== want) fail(`${a} × ${b}: expected ${want}, found ${where(a, b)}`); });

// 2. The grid steps for every sum: each step's answer is the arithmetic of its question; the grid ends with the right rows and product.
let stepCount = 0, wrongCells = 0;
all.forEach(([a, b]) => {
  const L = M.build(a, b), f = facts(a, b), grid = new Map();
  L.base.forEach((m) => grid.set(m.r + "," + m.c, m.x));
  L.steps.forEach((s, i) => {
    stepCount++;
    const v = value(s.q);
    if (String(v) !== s.answer) fail(`${a} × ${b} step ${i + 1}: question gives ${v}, answer is ${s.answer}`);
    if (s.side ? s.cells.length !== 0 : s.cells.length !== s.answer.length) fail(`${a} × ${b} step ${i + 1}: ${s.cells.length} squares for ${s.answer}`);
    s.cells.forEach((p, k) => {
      if (p.r < 0 || p.r >= L.rows || p.c < 0 || p.c >= L.cols) fail(`${a} × ${b} step ${i + 1}: square outside the grid`);
      if (grid.has(p.r + "," + p.c)) { wrongCells++; fail(`${a} × ${b} step ${i + 1}: square ${p.r},${p.c} written twice`); }
      grid.set(p.r + "," + p.c, s.answer[k]);
    });
  });
  const read = (r) => Number([1, 2, 3, 4].map((c) => grid.get(r + "," + c) || "").join(""));
  if (read(L.R.row1) !== f.row1) fail(`${a} × ${b}: first row ${read(L.R.row1)}, expected ${f.row1}`);
  if (read(L.R.row2) !== f.row2) fail(`${a} × ${b}: second row ${read(L.R.row2)}, expected ${f.row2}`);
  if (read(L.R.answer) !== a * b || L.product !== a * b) fail(`${a} × ${b}: answer row ${read(L.R.answer)}, expected ${a * b}`);
  const carry1 = grid.get(L.R.carry1 + ",3"), carry2 = grid.get(L.R.carry2 + ",3");
  if ((carry1 !== undefined) !== f.row1Carry || (carry1 !== undefined && Number(carry1) !== Math.floor((b % 10) * (a % 10) / 10))) fail(`${a} × ${b}: first-row carry ${carry1}`);
  if ((carry2 !== undefined) !== f.row2Carry || (carry2 !== undefined && Number(carry2) !== Math.floor(Math.floor(b / 10) * (a % 10) / 10))) fail(`${a} × ${b}: second-row carry ${carry2}`);
  // Addition carries share row 1 with the first-row carry: they are in columns 0 to 2, the first-row carry in column 3.
  const addCarries = [0, 1, 2].reduce((s, c) => s + Number(grid.get(L.R.addCarry + "," + c) || 0), 0);
  if (addCarries !== f.addCarries) fail(`${a} × ${b}: addition carries ${addCarries}, expected ${f.addCarries}`);
  if (f.row1Carry && !L.steps.some((s) => (s.cross || []).length)) fail(`${a} × ${b}: the old carry is not crossed out`);
  // Free working review (the worksheet is free, as in Division): full working, no carries, empty rows between, mistakes.
  const full = new Map();
  L.steps.forEach((s) => s.cells.forEach((p, k) => full.set(p.r + "," + p.c, s.answer[k])));
  const R4 = L.R.row1, at = (r, c) => r + "," + c;
  const remap = (w, fn) => new Map([...w].map(([k, d]) => { const [r, c] = k.split(",").map(Number); return [fn(r, c), d]; }));
  const ok = (w, label) => { const v = M.review(L, w); if (!v.complete || v.error) fail(`${a} × ${b}: ${label} not accepted`); return v; };
  const notOk = (w, label, badKey) => {
    const v = M.review(L, w);
    if (v.complete) fail(`${a} × ${b}: ${label} accepted`);
    if (badKey && v.status.get(badKey) !== "bad") fail(`${a} × ${b}: ${label}: square ${badKey} not red`);
  };
  ok(full, "full working");
  ok(new Map([...full].filter(([k]) => Number(k.split(",")[0]) >= R4)), "working without carries");
  ok(remap(full, (r, c) => at(r >= R4 ? r + 1 + (r > R4 ? 1 : 0) : r, c)), "working with empty rows between");
  const ansOnes = at(L.R.answer, 4);
  notOk(new Map([...full, [ansOnes, String((Number(full.get(ansOnes)) + 1) % 10)]]), "wrong answer digit", ansOnes);
  notOk(remap(full, (r, c) => at(r, r === L.R.row1 ? c - 1 : c)), "first row one column to the left");
  notOk(new Map([...full].filter(([k]) => k !== at(L.R.row2, 4))), "second row without its 0");
  const badCarry = String([1, 2, 3, 4, 5, 6, 7, 8, 9].find((d) => !L.topCarries.includes(d)));
  notOk(new Map([...full, [at(L.R.carry1, 3), badCarry]]), "wrong carry", at(L.R.carry1, 3));
  // Partial working: after the first step, the next step asked is the second grid step.
  const first = L.steps[0], part = new Map(first.cells.map((p, k) => [at(p.r, p.c), first.answer[k]]));
  const wantNext = L.steps.findIndex((s, i) => i > 0 && !s.side);
  if (M.review(L, part).next !== wantNext) fail(`${a} × ${b}: after the first step, next is ${M.review(L, part).next}, expected ${wantNext}`);
  if (M.review(L, new Map()).next !== 0) fail(`${a} × ${b}: empty sheet does not start at step 1`);
  // The answer box: the product passes, a near number fails.
  if (type.check(a + "/" + b, String(a * b)) !== "right") fail(`${a} × ${b}: right answer rejected`);
  if (type.check(a + "/" + b, String(a * b + 10)) !== "wrong") fail(`${a} × ${b}: wrong answer accepted`);
});
// The reference sheet: 23 × 86 (not in the pool rules; the builder still works it the same way).
{
  const L = M.build(23, 86), qs = L.steps.map((s) => s.q.map(([x]) => x).join(" "));
  const want = ["6 × 3 = ?", "6 × 2 = ?", "12 + 1 = ?", "Write 0 to hold the ones place", "8 × 3 = ?", "8 × 2 = ?", "16 + 2 = ?", "8 + 0 = ?", "3 + 4 = ?", "1 + 8 = ?", "Write 1"];
  if (qs.join("|") !== want.join("|")) fail(`23 × 86 steps: ${qs.join(" | ")}`);
  if (L.steps.map((s) => s.answer).join(",") !== "18,12,13,0,24,16,18,8,7,9,1") fail(`23 × 86 answers: ${L.steps.map((s) => s.answer)}`);
}

// 3. The sums she gets: about half medium, half high; a wrong sum comes back; no repeat inside the window.
{
  const keys = groups.map((g) => g.map((p) => p.join("/"))), st = S.fresh();
  let seed = 7;
  const rng = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
  const highKeys = new Set(keys[1]), seen = [];
  let highs = 0;
  const N = 2000;
  for (let i = 0; i < N; i++) {
    const { key } = S.next(st, keys, {}, rng);
    if (seen.slice(-100).includes(key)) fail(`${key} repeated inside 100 questions`);
    seen.push(key);
    if (highKeys.has(key)) highs++;
    S.answered(st, key, true, {}, rng);
  }
  const share = highs / N;
  if (share < 0.45 || share > 0.55) fail(`high share ${share.toFixed(2)}, expected about 0.5`);
  const st2 = S.fresh(), wrongKey = keys[0][0];
  S.answered(st2, wrongKey, false, {});
  let back = -1;
  for (let i = 0; i < 12 && back < 0; i++) {
    const { key } = S.next(st2, keys, {});
    if (key === wrongKey) back = i;
    S.answered(st2, key, true, {});
  }
  if (back < 4 || back > 10) fail(`wrong sum came back after ${back} questions, expected 5 to 10`);
  console.log(`${N} sums asked: ${(share * 100).toFixed(1)}% high; a wrong sum came back after ${back} other questions`);
}

if (failures) { console.log(`${failures} FAILED`); process.exit(1); }
console.log(`ALL PASSED: ${all.length} sums (${medium.length} medium + ${high.length} high), ${stepCount} grid steps, every row, carry and product right, no easy sums.`);
