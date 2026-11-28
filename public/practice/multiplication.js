/* Quick practice for Multiplication: one type. Each sum is a 2-digit number × a 2-digit number (28 × 23), worked in columns.
   groups() returns 2 lists of [a, b] (a on top, b under it), with an equal chance: medium and high.
   level(a, b) gives "easy", "medium" or "high":
     carry      a digit product of 10 or more: 6 × 3 = 18, carry 1 (one per row: b's digit × a's ones digit)
     medium     at least one carry
     high       both rows have 3 digits (147 and 2940), a carry in a row, and a carry in the addition: 49 × 63, 92 × 35
     easy       no carry at all, a number 10, 11 or 20, or b a multiple of 10 (its first row is 0). Easy sums are left out. */
(() => {
  const E = globalThis.Engine;
  const EASY = [10, 11, 20];
  const level = (a, b) => {
    const a1 = Math.floor(a / 10), a0 = a % 10, b1 = Math.floor(b / 10), b0 = b % 10;
    if (EASY.includes(a) || EASY.includes(b) || b0 === 0) return "easy";
    const rowCarry = b0 * a0 >= 10 || b1 * a0 >= 10;
    const row1 = a * b0, row2 = a * b1 * 10;
    let carry = 0, addCarry = false;
    for (let k = 0; k < 4; k++) {
      const s = Math.floor(row1 / 10 ** k) % 10 + Math.floor(row2 / 10 ** k) % 10 + carry;
      carry = Math.floor(s / 10);
      if (carry) addCarry = true;
    }
    if (!rowCarry && !addCarry) return "easy";
    if (row1 >= 100 && a * b1 >= 100 && rowCarry && addCarry) return "high";
    return "medium";
  };
  let pool = null;
  const build = () => {
    const medium = [], high = [];
    for (let a = 10; a <= 99; a++) for (let b = 10; b <= 99; b++) {
      const l = level(a, b);
      if (l === "medium") medium.push([a, b]);
      if (l === "high") high.push([a, b]);
    }
    return [medium, high];
  };
  const numbers = (key) => key.split("/").map(Number);
  E.registerPractice({
    topic: "multiplication",
    title: "Quick practice",
    types: [{
      id: "mul",
      title: "Multiplication",
      example: "28 × 23",
      remainder: false,
      level,
      groups: () => (pool ||= build()),
      sum: (key) => numbers(key).join(" × "),
      check: (key, raw) => { const [a, b] = numbers(key); return E.check(E.question([], "count", a * b), raw); },
      /* The square grid beside the answer box (js/multiply-sheet.js). */
      sheet: (host, key, events) => { const [a, b] = numbers(key); return globalThis.MultiplySheet.mount(host, { a, b, ...events }); },
    }],
  });
})();
