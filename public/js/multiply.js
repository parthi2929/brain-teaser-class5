/* Long multiplication, column method (2-digit × 2-digit), as on her reference sheet. No DOM code here, so the Node check builds every sum.

   build(a, b) returns { rows, cols, small, base, lines, steps, product }:
     rows    0 carry for the tens digit of b, 1 carry for the ones digit of b (column 3) and carries for the addition (columns 1 and 2),
             2 a, 3 × b, 4 first row (a × ones of b), 5 second row (a × tens of b, with the 0), 6 answer
     cols    0 "+", 1 thousands, 2 hundreds ("×" in row 3), 3 tens, 4 ones, 5 and 6 empty squares
     small   the rows drawn small (carry rows)
     base    marks drawn from the start: { r, c, x, color }
     lines   { r, c0, c1 }: a line under row r, from column c0 to c1
     steps   in order; each step is
             { q: [[text, color?], ...], cells: [{ r, c, color }], answer: "18", side, look: [{ r, c }], cross: [{ r, c }] }
             q      the question, for example 6 × 3 = ?
             cells  where the answer's digits go, in typing order (a carry cell first, then the digit in its row)
             side   true: the answer goes in boxes beside the question (6 × 2 = 12 before "12 + 1"), with no cells in the grid
             look   the written digits the question uses
             operator   the sign shown between grouped operands
             carry   the separate carry term, with its expected digit
             cross  carries crossed out when the step starts (the old carry, when the second row starts)
   Example 23 × 86: 6 × 3 = 18 (carry 1, write 8), 6 × 2 = 12, 12 + 1 = 13, write 0, 8 × 3 = 24 (carry 2, write 4),
   8 × 2 = 16, 16 + 2 = 18, then 8 + 0, 3 + 4, 1 + 8, write 1: 1978. */
globalThis.Multiply = (() => {
  const COLOR = { carry: "#e8731a", row1: "#2ea7df", row2: "#3fb97a", answer: "#8a5bd1" };
  /* An addition carry goes in row 1 above its column. It lands in column 1 or 2 only (the ones column adds a 0 and never carries),
     so it never meets the multiplication carry in column 3. */
  const R = { carry2: 0, carry1: 1, a: 2, b: 3, addCarry: 1, row1: 4, row2: 5, answer: 6 };
  const ONES = 4;
  /* The digits of num, the last one in column cEnd. */
  const place = (num, r, cEnd, color) => String(num).split("").map((x, i, all) => ({ r, c: cEnd - (all.length - 1 - i), x, color }));
  const t = (text, color) => (color ? [String(text), color] : [String(text)]);

  const build = (a, b) => {
    const a1 = Math.floor(a / 10), a0 = a % 10, b1 = Math.floor(b / 10), b0 = b % 10;
    const base = [
      { r: R.a, c: 3, x: String(a1), color: "ink" }, { r: R.a, c: 4, x: String(a0), color: "ink" },
      { r: R.b, c: 2, x: "×", color: "ink" }, { r: R.b, c: 3, x: String(b1), color: "ink" }, { r: R.b, c: 4, x: String(b0), color: "ink" },
    ];
    const steps = [];
    const written = new Map(); /* "r,c" -> digit, for the addition */
    const keep = (cells, answer) => cells.forEach((cell, i) => written.set(cell.r + "," + cell.c, Number(answer[i])));

    /* One row: m × a, written with its last digit in column ones (the second row starts one column to the left). */
    const row = (m, mCol, r, ones, color, carryRow) => {
      const p = m * a0, carry = Math.floor(p / 10);
      const first = carry ? [{ r: carryRow, c: 3, color: COLOR.carry }, { r, c: ones, color }] : [{ r, c: ones, color }];
      steps.push({ q: [t(m, color), t("×"), t(a0), t("= ?")], cells: first, answer: String(p), operator: "×", look: [{ r: R.b, c: mCol }, { r: R.a, c: 4 }] });
      keep(first.slice(-1), String(p % 10));
      const tens = m * a1;
      if (carry) {
        steps.push({ q: [t(m, color), t("×"), t(a1), t("= ?")], cells: [], answer: String(tens), side: true, operator: "×", look: [{ r: R.b, c: mCol }, { r: R.a, c: 3 }] });
        const cells = place(tens + carry, r, ones - 1, color).map(({ r, c, color }) => ({ r, c, color }));
        steps.push({ q: [t(tens), t("+"), t(carry, COLOR.carry), t("= ?")], cells, answer: String(tens + carry), operator: "+", look: [], carry: { r: carryRow, c: 3, x: String(carry) } });
        keep(cells, String(tens + carry));
      } else {
        const cells = place(tens, r, ones - 1, color).map(({ r, c, color }) => ({ r, c, color }));
        steps.push({ q: [t(m, color), t("×"), t(a1), t("= ?")], cells, answer: String(tens), operator: "×", look: [{ r: R.b, c: mCol }, { r: R.a, c: 3 }] });
        keep(cells, String(tens));
      }
      return carry;
    };

    /* First row: a × the ones digit of b. */
    const carry1 = row(b0, 4, R.row1, ONES, COLOR.row1, R.carry1);
    /* Second row: a 0 holds the ones place, then a × the tens digit of b. The old carry is crossed out. */
    const zero = { r: R.row2, c: ONES, color: COLOR.row2 };
    steps.push({ q: [t("Write"), t("0", COLOR.row2), t("to hold the ones place")], cells: [zero], answer: "0", look: [{ r: R.b, c: 3 }], cross: carry1 ? [{ r: R.carry1, c: 3 }] : [] });
    keep([zero], "0");
    row(b1, 3, R.row2, ONES - 1, COLOR.row2, R.carry2);

    /* Add the two rows, one column at a time from the ones. A carry goes small at the top, above the next column. */
    const addFrom = steps.length, addCarries = {};
    let carry = 0;
    for (let c = ONES; c >= 1; c--) {
      const terms = [];
      if (written.has(R.row1 + "," + c)) terms.push({ v: written.get(R.row1 + "," + c), color: COLOR.row1, cell: { r: R.row1, c } });
      if (written.has(R.row2 + "," + c)) terms.push({ v: written.get(R.row2 + "," + c), color: COLOR.row2, cell: { r: R.row2, c } });
      const carryTerm = carry ? { r: R.addCarry, c, x: String(carry) } : undefined;
      if (carryTerm) terms.push({ v: carry, color: COLOR.carry, cell: carryTerm });
      if (!terms.length) break;
      const s = terms.reduce((x, term) => x + term.v, 0);
      carry = Math.floor(s / 10);
      const cells = carry ? [{ r: R.addCarry, c: c - 1, color: COLOR.carry }, { r: R.answer, c, color: COLOR.answer }] : [{ r: R.answer, c, color: COLOR.answer }];
      const q = terms.length === 1
        ? [t("Write"), t(terms[0].v, terms[0].color)]
        : [...terms.flatMap((term, i) => (i ? [t("+"), t(term.v, term.color)] : [t(term.v, term.color)])), t("= ?")];
      steps.push({ q, cells, answer: String(s), operator: terms.length > 1 ? "+" : undefined, look: terms.filter((term) => term.cell !== carryTerm).map((term) => term.cell), carry: carryTerm });
      keep(cells.slice(-1), String(s % 10));
      if (carry) addCarries[c - 1] = carry;
    }
    return {
      rows: 7, cols: 7, small: [R.carry2, R.carry1], base,
      lines: [{ r: R.b, c0: 1, c1: 4 }, { r: R.row2, c0: 1, c1: 4 }],
      plus: { r: R.row2, c: 0 }, addFrom, /* the "+" and the second line appear when the addition starts */
      steps, product: a * b, R, COLOR,
      values: [a * b0, a * b1 * 10, a * b],                                        /* first row, second row, answer */
      topCarries: [Math.floor(b0 * a0 / 10), Math.floor(b1 * a0 / 10)].filter(Boolean), /* above column 3 */
      addCarries,                                                                    /* column -> carry */
    };
  };

  /* Reviews free working, as the Division worksheet does. written: Map "r,c" -> digit she typed (not the sum itself).
     The working rows are the rows under the × line that hold a digit, in order: first row, second row, answer.
     She may leave an empty row between them. Each number must end in the ones column (column 4).
     A carry is optional; when written, it must be right and above its column (row 0 or 1).
     Returns { status: Map "r,c" -> "ok" | "bad", color: Map "r,c" -> colour, rowDone: [3 booleans], complete,
               phys(cell): where a step cell is on her sheet, next: the first step whose digits are not yet right }. */
  const review = (L, written) => {
    const { R, COLOR: C } = L, W0 = R.row1, ROW_COLOR = [C.row1, C.row2, C.answer];
    const status = new Map(), color = new Map();
    const used = [...new Set([...written.keys()].map((k) => Number(k.split(",")[0])).filter((r) => r >= W0))].sort((x, y) => x - y);
    const physRow = (k) => (k < used.length ? used[k] : (used.length ? used[used.length - 1] : W0 - 1) + (k - used.length + 1));
    const phys = (cell) => (cell.r >= W0 ? { r: physRow(cell.r - W0), c: cell.c } : cell);
    written.forEach((d, key) => {
      const [r, c] = key.split(",").map(Number);
      let ok = false, col = C.carry;
      if (r < W0) ok = c === 3 ? L.topCarries.includes(Number(d)) : String(L.addCarries[c]) === d;
      else {
        const k = used.indexOf(r), s = k < 3 ? String(L.values[k]) : "", i = s.length - 1 - (ONES - c);
        ok = i >= 0 && i < s.length && s[i] === d;
        col = ROW_COLOR[k];
      }
      status.set(key, ok ? "ok" : "bad");
      if (ok) color.set(key, col);
    });
    const rowDone = L.values.map((v, k) => {
      const s = String(v);
      return [...s].every((x, i) => status.get(physRow(k) + "," + (ONES - (s.length - 1 - i))) === "ok");
    });
    const bad = [...status.values()].includes("bad");
    const stepDone = (s) => !s.side && s.cells.filter((p) => p.r >= W0).every((p) => { const q = phys(p); return status.get(q.r + "," + q.c) === "ok"; });
    let next = L.steps.findIndex((s, i) => !s.side && !stepDone(s));
    return { status, color, rowDone, phys, complete: rowDone.every(Boolean) && !bad, error: bad, next: next < 0 ? L.steps.length : next };
  };
  return { build, review, COLOR, R };
})();
