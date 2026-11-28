/* Review the child's complete worksheet, keeping cell references independent of alignment. */
globalThis.DivisionReview = (() => {
  const number = raw => globalThis.DivisionCoach.readNumber(raw);
  const unique = ids => [...new Set(ids)];
  // A written zero quotient digit lets the child bring down another digit
  // without writing the zero product or repeating the unchanged remainder.
  const abbreviatedWork = (steps, at, raw) => {
    const step = steps[at];
    const startsAtZeroProduct = step.phase === 'multiply' && step.digit === 0;
    const remainder = startsAtZeroProduct ? at + 1 : step.phase === 'down' ? at - 1 : at;
    if (steps[remainder]?.phase !== 'subtract' || !/^\d+$/.test(raw)) return null;

    const downs = [];
    const value = Number(raw);
    let expected = steps[remainder].answer, zeroRow = null, wrongDigit = null;
    for (let i = remainder + 1; steps[i]?.phase === 'down'; i += 4) {
      expected += steps[i].answer;
      downs.push(i);
      if (startsAtZeroProduct || downs.length > 1) {
        const expectedValue = Number(expected);
        if (value === expectedValue) {
          if (value !== 0) return { remainder, downs };
          if (downs.length > 1 && raw.length > downs.length) zeroRow = { remainder, downs: downs.slice() };
        } else if (raw.length > 1) {
          const visible = expected.padStart(raw.length, '0').slice(-raw.length);
          const first = [...raw].findIndex((digit, j) => digit !== visible[j]);
          const wrongAt = downs[first - (raw.length - downs.length)];
          if (Number(visible) === expectedValue && wrongAt !== undefined && raw.slice(first + 1) === visible.slice(first + 1)) {
            wrongDigit = { remainder, downs: downs.slice(), wrongAt };
          }
        }
      }
      if (steps[i + 1].digit !== 0) break;
    }
    return zeroRow || wrongDigit;
  };

  const reviewRows = (lesson, input, options, preferAbbreviatedZeros = false) => {
    const steps = lesson.steps;
    const tokens = input.filter(t => t.cells.length).map(t => ({ ...t, raw: t.cells.map(c => c.value).join('') })).sort((a,b) => a.order - b.order || a.row - b.row);
    const byId = new Map(tokens.flatMap(t => t.cells.map(c => [c.id, { cell: c, token: t }])));
    const bindings = options.bindings || new Map();
    const firstQ = lesson.steps.findIndex(s => s.phase === 'quotient');
    const firstAnchor = bindings.get(firstQ)?.ids.find(id => byId.has(id));
    const quotient = firstAnchor !== undefined ? byId.get(firstAnchor).token : tokens[0];
    let qCells = quotient ? quotient.cells.slice() : [];
    // An optional leading zero or .0 does not change a whole-number quotient.
    while (qCells.length > 1 && qCells[0].value === '0') qCells.shift();
    const dot = qCells.findIndex(c => c.value === '.');
    if (dot >= 0 && qCells.slice(dot + 1).every(c => c.value === '0')) qCells = qCells.slice(0, dot);
    const usedQ = new Set(), used = new Set(quotient ? [quotient] : []), accepted = [];
    const abbreviatedIds = [];
    let qIndex = 0, at = 0, error = null, missing = false, abbreviated = null, hasAmbiguousZeros = false;
    const ids = cells => cells.map(c => c.id);
    const unused = () => tokens.filter(t => !used.has(t));
    const bound = index => {
      const binding = bindings.get(index);
      const id = binding?.ids.find(id => byId.has(id));
      const token = id === undefined ? null : byId.get(id).token;
      return token && !used.has(token) ? token : null;
    };
    const take = index => bound(index) || unused()[0];
    const accept = (index, cells, context = cells) => accepted.push({ index, phase: lesson.steps[index].phase, ids: ids(cells), contextIds: ids(context) });
    const mismatch = (cells, expected) => {
      const chars = String(expected);
      const padding = Math.max(0, cells.length - chars.length);
      const digits = cells.slice(0, padding).every(c => c.value === '0') ? cells.slice(padding) : cells;
      const wrong = digits.length === chars.length ? digits.filter((c,i) => c.value !== chars[i]) : cells;
      return ids(wrong.length ? wrong : cells);
    };
    const fail = (index, cells, raw, expected) => { error = { index, phase: lesson.steps[index].phase, ids: mismatch(cells, expected), entryIds: ids(cells), actual: raw }; at = index; };
    const useAbbreviated = (token, { remainder, downs, wrongAt }) => {
      const prefix = token.cells.length - downs.length;
      const parts = new Map([[remainder, { cells: token.cells.slice(0, Math.max(0, prefix)) }]]);
      downs.forEach((index, i) => {
        const end = Math.max(0, prefix + i + 1);
        parts.set(index, { cells: token.cells.slice(Math.max(0, end - 1), end), context: token.cells.slice(0, end) });
      });
      abbreviated = { through: downs.at(-1), parts, wrongAt };
      abbreviatedIds.push(...ids(token.cells));
      used.add(token);
    };
    while (at < steps.length) {
      const s = steps[at];
      if (s.phase === 'quotient') {
        let cells;
        const anchor = bindings.get(at)?.ids.map(id => byId.get(id)?.cell).filter(Boolean);
        if (anchor?.length) cells = anchor;
        else if (qCells[qIndex]) cells = [qCells[qIndex]];
        else {
          const t = take(at);
          if (!t || t.cells.length !== 1) { missing = true; break; }
          cells = t.cells; used.add(t);
        }
        cells.forEach(c => { usedQ.add(c.id); const token = byId.get(c.id)?.token; if (token && token !== quotient) used.add(token); });
        const raw = cells.map(c => c.value).join('');
        if (number(raw) !== Number(s.answer)) { fail(at, cells, raw, s.answer); break; }
        accept(at, cells); qIndex++; at++; continue;
      }
      if (abbreviated && at <= abbreviated.through) {
        const part = abbreviated.parts.get(at);
        if (at === abbreviated.wrongAt) { fail(at, part.cells, part.cells[0].value, s.answer); break; }
        if (part) accept(at, part.cells, part.context);
        at++; continue;
      }
      const t = take(at);
      if (!t) { missing = true; break; }
      const value = number(t.raw);
      if ((s.phase === 'subtract' || s.phase === 'down') && /^0{3,}$/.test(t.raw)) {
        const match = abbreviatedWork(steps, at, t.raw);
        if (match && match.wrongAt === undefined) {
          hasAmbiguousZeros = true;
          if (preferAbbreviatedZeros) { useAbbreviated(t, match); continue; }
        }
      }
      if (s.phase === 'subtract' && lesson.steps[at + 1]?.phase === 'down') {
        const down = lesson.steps[at + 1], combined = Number(s.answer) * 10 + Number(down.answer);
        if (value === combined) {
          const split = Math.max(0, t.cells.length - 1);
          accept(at, t.cells.slice(0, split));
          accept(at + 1, t.cells.slice(split), t.cells);
          used.add(t); at += 2; continue;
        }
      }
      if (s.phase === 'down') {
        const previous = lesson.steps[at - 1];
        const combined = Number(previous.answer) * 10 + Number(s.answer);
        if (value === combined && t.cells.length > 1) {
          accept(at, t.cells.slice(-1), t.cells); used.add(t); at++; continue;
        }
      }
      if (value !== Number(s.answer)) {
        const match = abbreviatedWork(steps, at, t.raw);
        if (!match) { used.add(t); fail(at, t.cells, t.raw, s.answer); break; }
        useAbbreviated(t, match);
        continue;
      }
      accept(at, t.cells); used.add(t); at++;
    }
    const quotientSteps = lesson.steps.map((s,index) => ({ s, index })).filter(({s}) => s.phase === 'quotient');
    if (!error && at === lesson.steps.length && qCells.length > quotientSteps.length) {
      at = quotientSteps.at(-1).index;
      error = { index: at, phase: 'quotient', ids: ids(qCells.slice(quotientSteps.length)), actual: quotient.raw, message: 'Check the extra quotient entry.' };
      for (let i = accepted.length - 1; i >= 0; i--) if (accepted[i].index >= at) accepted.splice(i, 1);
    }
    const futureQ = qCells.filter(c => !usedQ.has(c.id));
    const wrong = new Set(error?.ids || []);
    const checked = unique(accepted.flatMap(a => [...a.ids, ...a.contextIds]));
    const future = unique([...ids(futureQ), ...unused().flatMap(t => ids(t.cells)), ...abbreviatedIds.filter(id => !checked.includes(id))]);
    const dependent = future.filter(id => !wrong.has(id));
    const result = { accepted, checked, error, dependent, future, next: at, missing, complete: at === steps.length, quotientRow: quotient?.row,
      quotientIds: accepted.filter(a => a.phase === 'quotient').flatMap(a => a.ids),
      remainderIds: accepted.findLast(a => a.phase === 'subtract')?.ids || [] };
    return { result, hasAmbiguousZeros };
  };

  const review = (lesson, input, options = {}) => {
    const regular = reviewRows(lesson, input, options);
    if (regular.result.complete || !regular.hasAmbiguousZeros) return regular.result;
    // A row of zeros can also be a padded single step. Keep that reading
    // when it works, and use the shorter reading only if it explains more work.
    const shortcut = reviewRows(lesson, input, options, true).result;
    if (shortcut.complete && shortcut.future.length) return regular.result;
    return shortcut.next > regular.result.next ? shortcut : regular.result;
  };
  const answer = (lesson, result, readCell) => {
    if (!result?.complete) return null;
    const q = number(result.quotientIds.map(readCell).join(''));
    const r = number(result.remainderIds.map(readCell).join('') || '0');
    return q === lesson.q && r === lesson.r ? { q, r } : null;
  };
  return { review, answer };
})();
