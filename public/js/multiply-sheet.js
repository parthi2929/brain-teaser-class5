/* Multiplication worksheet: the free square grid beside the Quick practice answer box, used like the Division worksheet.
   The sum is written in the grid from the start. Every other square takes one digit. She writes her working anywhere,
   then Enter or → reviews all of it (Multiply.review): right digits are kept in their row colour, wrong digits turn red.
   The line above the grid asks the next step (6 × 3 = ?). The grid outlines its operands. Help me (or a wrong answer) marks where to write.
   mount(host, { a, b, onComplete, onDone }): onComplete(product) when all working is right; onDone(product) from the Done button. */
globalThis.MultiplySheet = (() => {
  const ARROW = '<svg viewBox="0 0 34 28" aria-hidden="true"><path d="M3 14h24M18 4l10 10-10 10" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const DEMO_VIDEO = "media/multiplication-grid-fades.mp4";
  const QMARK = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'%3E%3Ctext x='10' y='15.5' text-anchor='middle' font-family='Verdana,sans-serif' font-weight='700' font-size='15' fill='%23b08308'%3E%3F%3C/text%3E%3C/svg%3E\")";
  const template = `<style>
  :host { color-scheme: light; --bg:#f3f7f0; --ink:#1d2a22; --muted:#5e6f63; --paper:#fff; --grid:#cfe2f0;
    --leaf:#2c7a4b; --on-leaf:#fff; --soft:#dcefe0; --wrong:#c62828; --wrong-soft:#fbe4e1; --ask:#fff4bf; --ask-line:#b08308;
    --multiply-outline:#166851; --add-outline:#6e4685;
    --read:"Andika",Verdana,sans-serif; --hand:"Caveat","Segoe Print",cursive; }
  @media (prefers-color-scheme:dark) { :host(:not([data-theme="light"])) { color-scheme:dark; --bg:#141b16; --ink:#e8f0e9; --muted:#9db0a2; --paper:#1c251f; --grid:#2c4352; --leaf:#6cc48f; --on-leaf:#0e1a12; --soft:#1f3627; --wrong:#ff8a80; --wrong-soft:#3d1f1c; --ask:#4a4216; --ask-line:#d9b63e; } }
  :host([data-theme="dark"]) { color-scheme:dark; --bg:#141b16; --ink:#e8f0e9; --muted:#9db0a2; --paper:#1c251f; --grid:#2c4352; --leaf:#6cc48f; --on-leaf:#0e1a12; --soft:#1f3627; --wrong:#ff8a80; --wrong-soft:#3d1f1c; --ask:#4a4216; --ask-line:#d9b63e; }
  @media (prefers-color-scheme:dark) { :host(:not([data-theme="light"])) { --multiply-outline:#8edbb6; --add-outline:#d2b5ef; } }
  :host([data-theme="dark"]) { --multiply-outline:#8edbb6; --add-outline:#d2b5ef; }
  * { box-sizing:border-box; }
  :host { display:block; margin:0; background:var(--bg); color:var(--ink); font:18px/1.4 var(--read); }
  button,input { font:inherit; color:inherit; }
  button { cursor:pointer; }
  .wrap { max-width:44rem; margin:auto; padding:12px 12px 20px; display:grid; justify-items:center; gap:12px; }
  #ask { margin:0; min-height:1.9em; display:flex; flex-wrap:wrap; align-items:center; justify-content:center; gap:.3em; font-size:1.35em; font-weight:700; text-align:center; }
  #ask .done { color:var(--leaf); }
  .instruction { margin:0; color:var(--muted); font-size:.85em; text-align:center; }
  .demo-link { min-height:28px; padding:0 4px; border:0; background:transparent; color:var(--leaf); font-weight:700; text-decoration:underline; text-underline-offset:.17em; }
  .demo-link:hover { color:var(--ink); }
  .demo-dialog { width:min(36rem, calc(100% - 2rem), calc(106dvh - 5.7rem)); max-height:calc(100dvh - 2rem); padding:12px; border:1px solid var(--grid); border-radius:14px; background:var(--paper); color:var(--ink); }
  .demo-dialog::backdrop { background:rgb(17 28 22 / 58%); }
  .demo-header { display:flex; align-items:center; justify-content:space-between; gap:12px; margin-bottom:8px; }
  .demo-header h2 { margin:0; font-size:1rem; }
  .demo-close { min-height:32px; padding:1px 9px; border:1px solid var(--grid); border-radius:7px; background:var(--paper); font-size:.85em; }
  .demo-close:hover { background:var(--soft); }
  .demo-player { display:block; width:100%; aspect-ratio:592 / 560; border-radius:8px; background:var(--bg); }
  .demo-error { margin:8px 0 0; font-size:.85em; }
  .demo-error a { color:var(--leaf); }
  .grid-wrap { position:relative; }
  #operands { position:absolute; inset:0; z-index:3; width:100%; height:100%; overflow:visible; pointer-events:none; }
  .multiply-operands { color:var(--multiply-outline); }
  .add-operands { color:var(--add-outline); }
  #operands rect { fill:currentColor; fill-opacity:.07; stroke:currentColor; stroke-width:2; }
  #operands circle { fill:var(--paper); stroke:currentColor; stroke-width:1; }
  #operands text { fill:currentColor; font:700 13px/1 system-ui,sans-serif; text-anchor:middle; dominant-baseline:central; }
  #grid { display:grid; grid-template-columns:repeat(var(--cols),var(--cell)); border-left:1px solid var(--grid); border-top:1px solid var(--grid); background:var(--paper); }
  .square { display:block; min-width:0; width:var(--cell); height:100%; padding:0; border:0; border-right:1px solid var(--grid); border-bottom:1px solid var(--grid);
    border-radius:0; background:transparent; text-align:center; font:700 calc(var(--cell)*.78)/1 var(--hand); color:var(--ink); caret-color:var(--ink); }
  span.square { display:grid; place-items:center; }
  .square.small { font-size:calc(var(--cell)*.54); }
  .square.under { box-shadow:inset 0 -3px var(--ink); }
  .square:focus { outline:3px solid var(--leaf); outline-offset:-3px; position:relative; z-index:2; }
  .square.checked { box-shadow:inset 0 -2px var(--leaf); }
  .square.under.checked { box-shadow:inset 0 -3px var(--ink); }
  .square.mistake { color:var(--wrong)!important; background:var(--wrong-soft); box-shadow:inset 0 0 0 2px var(--wrong); }
  .square.asking { background:var(--ask); box-shadow:inset 0 0 0 2px var(--ask-line); }
  .square.asking:placeholder-shown { background:var(--ask) ${QMARK} center/62% no-repeat; }
  .square::placeholder { color:transparent; }
  .side { width:1.6em; height:1.9em; border:1px solid var(--grid); background:var(--paper); font-size:1em; }
  .side.mistake { color:var(--wrong); background:var(--wrong-soft); }
  .controls { display:flex; flex-wrap:wrap; align-items:center; justify-content:center; gap:10px; }
  .go { min-width:100px; min-height:52px; border:0; border-radius:12px; background:var(--leaf); color:var(--on-leaf); display:grid; place-items:center; font-weight:700; }
  .go svg { width:34px; height:28px; }
  .help,.more { border:1px solid var(--leaf); border-radius:8px; background:var(--paper); padding:8px 18px; font-size:.85em; }
  :focus-visible { outline:3px solid var(--leaf); outline-offset:2px; }
  [hidden] { display:none!important; }
</style>
<main class="wrap">
  <p id="ask" aria-live="polite"></p>
  <p class="instruction">Use any square. Enter or → checks your working. <button id="watch-demo" class="demo-link" type="button" aria-haspopup="dialog">Watch demo</button></p>
  <div class="grid-wrap">
    <div id="grid" role="group"></div>
    <svg id="operands" aria-hidden="true"></svg>
  </div>
  <div class="controls">
    <button class="help" id="help" type="button">Help me</button>
    <button class="go" id="go" type="button" aria-label="Check working">${ARROW}</button>
    <button class="more" id="more" type="button">More rows</button>
  </div>
</main>
<dialog id="demo-dialog" class="demo-dialog" aria-labelledby="demo-title">
  <div class="demo-header">
    <h2 id="demo-title">Multiplication demo</h2>
    <form method="dialog"><button class="demo-close" type="submit" autofocus>Close</button></form>
  </div>
  <video id="demo-player" class="demo-player" controls playsinline preload="metadata" aria-label="Worked example of 28 multiplied by 23"></video>
  <p id="demo-error" class="demo-error" role="status" hidden>The video could not play. <a href="${DEMO_VIDEO}" download>Download MP4</a></p>
</dialog>`;

  const mount = (host, { a, b, onComplete, onDone } = {}) => {
    const doc = host.ownerDocument, root = host.shadowRoot || host.attachShadow({ mode: "open" });
    root.innerHTML = template;
    const $ = (id) => root.getElementById(id);
    const demo = $("demo-dialog"), video = $("demo-player"), watchDemo = $("watch-demo");
    watchDemo.addEventListener("click", () => {
      demo.showModal();
      if (!video.hasAttribute("src") || video.error) {
        $("demo-error").hidden = true;
        video.src = DEMO_VIDEO;
        video.load();
      }
    });
    video.addEventListener("error", () => { $("demo-error").hidden = false; });
    demo.addEventListener("close", () => {
      video.pause();
      if (host.isConnected) watchDemo.focus();
    });
    const M = globalThis.Multiply, L = M.build(a, b), grid = $("grid"), ask = $("ask"), cols = L.cols;
    const overlay = $("operands"), view = doc.defaultView;
    const syncTheme = () => { const theme = doc.documentElement.dataset.theme; if (theme) host.dataset.theme = theme; else delete host.dataset.theme; };
    syncTheme();
    grid.setAttribute("aria-label", `${a} × ${b} working. Every empty square is editable.`);
    grid.style.setProperty("--cols", cols);
    const themeObserver = new MutationObserver(syncTheme); themeObserver.observe(doc.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    const given = new Map(L.base.map((m) => [m.r + "," + m.c, m.x]));
    const fixed = (r) => r === L.R.a || r === L.R.b; /* the sum's own rows */
    const cells = new Map(); /* "r,c" -> element */
    let rows = 0, last = null, helping = false, sideDone = new Set(), finished = false;

    const move = (el, dr, dc) => {
      let r = Number(el.dataset.row) + dr, c = Number(el.dataset.col) + dc;
      while (r >= 0 && r < rows && c >= 0 && c < cols) {
        const next = cells.get(r + "," + c);
        if (next.tagName === "INPUT" && !next.readOnly) { next.focus(); next.select(); return; }
        r += dr; c += dc;
      }
    };
    const addRows = (count) => {
      for (let r = rows; r < rows + count; r++) for (let c = 0; c < cols; c++) {
        const k = r + "," + c;
        let el;
        if (fixed(r)) {
          el = doc.createElement("span");
          el.textContent = given.get(k) || "";
        } else {
          el = doc.createElement("input");
          Object.assign(el, { type: "text", inputMode: "numeric", autocomplete: "off", maxLength: 2, spellcheck: false, placeholder: " " });
          el.setAttribute("aria-label", `Row ${r + 1}, square ${c + 1}`);
          el.addEventListener("focus", () => el.select());
          el.addEventListener("input", (e) => {
            /* A new digit replaces the old one, wherever the caret was. */
            el.value = String(e.data || "").replace(/\D/g, "").slice(-1) || el.value.replace(/\D/g, "").slice(-1);
            el.classList.remove("mistake", "checked"); el.style.color = ""; el.removeAttribute("aria-invalid");
            if (el.value) move(el, 0, -1); /* columns are written from the ones, right to left */
          });
          el.addEventListener("keydown", (e) => {
            if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
            if (e.key === "Enter") { e.preventDefault(); check(); }
            else if (e.key === "ArrowLeft") { e.preventDefault(); move(el, 0, -1); }
            else if (e.key === "ArrowRight") { e.preventDefault(); move(el, 0, 1); }
            else if (e.key === "ArrowUp") { e.preventDefault(); move(el, -1, 0); }
            else if (e.key === "ArrowDown") { e.preventDefault(); move(el, 1, 0); }
            else if (e.key === "Backspace" && !el.value) { e.preventDefault(); move(el, 0, 1); }
          });
        }
        el.classList.add("square");
        if (L.small.includes(r)) el.classList.add("small");
        el.dataset.row = r; el.dataset.col = c;
        cells.set(k, el); grid.append(el);
      }
      rows += count;
      grid.style.gridTemplateRows = Array.from({ length: rows }, (_, r) => (L.small.includes(r) ? "calc(var(--cell)*.6)" : "var(--cell)")).join(" ");
    };
    addRows(L.rows + 3);

    const written = () => {
      const w = new Map();
      cells.forEach((el, k) => { if (el.tagName === "INPUT" && !el.readOnly && el.value) w.set(k, el.value); });
      return w;
    };
    /* The step the line above the grid asks: the first step whose digits are not right yet, or its side question (6 × 2 = ?). */
    const current = () => {
      const n = last ? last.next : 0;
      if (n > 0 && L.steps[n - 1].side && !sideDone.has(n - 1)) return n - 1;
      return n;
    };

    const square = ({ r, c }) => cells.get(r + "," + c);
    const operandShape = (parent, tag, attrs) => {
      const el = doc.createElementNS("http://www.w3.org/2000/svg", tag);
      Object.entries(attrs).forEach(([name, value]) => el.setAttribute(name, value));
      parent.append(el);
      return el;
    };
    let operandKey, visibleOutline;
    const drawOperands = (review, index, animate = true) => {
      const step = finished ? undefined : L.steps[index];
      const sources = step?.look.map((cell) => square(review.phys(cell))) || [];
      const carry = step?.carry;
      const carryCells = carry ? [square(carry)] : [];
      // Free working allows a multiplication carry in either small row.
      if (carry?.c === 3) carryCells.push(square({ r: 1 - carry.r, c: 3 }));
      const carrySource = carryCells.find((cell) => cell?.value === carry.x);
      const key = [step ? index : -1, ...sources.map((cell) => cell?.dataset.row), carrySource?.dataset.row].join("/");
      if (animate && key === operandKey) return;

      const previous = visibleOutline, hadStep = operandKey !== undefined;
      const motion = animate && hadStep && !view.matchMedia("(prefers-reduced-motion: reduce)").matches;
      operandKey = key;
      visibleOutline = undefined;
      overlay.replaceChildren();
      if (motion && previous) {
        overlay.append(previous);
        previous.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 110, fill: "both" })
          .addEventListener("finish", () => previous.remove());
      }
      if (!sources.length && !carrySource) return;

      const origin = overlay.getBoundingClientRect();
      const position = (cell) => {
        const { left, top, width, height } = cell.getBoundingClientRect();
        return { x: left - origin.left + width / 2, y: top - origin.top + height / 2, width, height };
      };
      const group = operandShape(overlay, "g", { class: step.operator === "+" ? "add-operands" : "multiply-operands" });
      visibleOutline = group;
      const mark = (x, y, operator, radius) => {
        operandShape(group, "circle", { cx: x, cy: y, r: radius });
        operandShape(group, "text", { x, y }).textContent = operator;
      };
      const box = (a, b, operator) => {
        const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
        const dx = b.x - a.x, dy = b.y - a.y, distance = Math.hypot(dx, dy);
        const width = distance + a.width * .78, height = Math.min(a.height - 5, a.width * .76);
        const rotation = Math.atan2(dy, dx) * 180 / Math.PI;
        operandShape(group, "rect", { x: x - width / 2, y: y - height / 2, width, height, rx: 5, transform: `rotate(${rotation} ${x} ${y})` });
        if (distance && operator) mark(x, y, operator, Math.min(10, a.width * .19));
      };
      const points = sources.filter(Boolean).map(position);
      if (points.length) box(points[0], points.at(-1), step.operator);
      if (carrySource) {
        const c = position(carrySource);
        box(c, c);
        if (step.operator) mark(c.x + c.width * .40, c.y, step.operator, 7);
      }
      if (motion) group.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 165, delay: previous ? 65 : 0, fill: "backwards" });
    };
    let cellSize;
    const resize = () => {
      const room = Math.min(host.clientWidth, root.querySelector(".wrap").clientWidth) - 26;
      const nextSize = Math.max(30, Math.min(56, Math.floor(room / cols)));
      if (nextSize === cellSize) return;
      cellSize = nextSize;
      grid.style.setProperty("--cell", cellSize + "px");
      drawOperands(last || M.review(L, new Map()), current(), false);
    };
    resize();
    const sizeObserver = new ResizeObserver(resize); sizeObserver.observe(host);

    const render = () => {
      const r = last || M.review(L, new Map());
      cells.forEach((el) => { el.classList.remove("asking", "under"); });
      /* Lines: under × b always; the "+" and the line under the second row when that row is right. */
      const lineAt = [L.R.b, ...(r.rowDone[1] ? [r.phys({ r: L.R.row2, c: 0 }).r] : [])];
      lineAt.forEach((row) => { for (let c = 1; c <= 4; c++) cells.get(row + "," + c)?.classList.add("under"); });
      const plusRow = r.phys({ r: L.R.row2, c: 0 }).r;
      cells.forEach((el, k) => {
        if (el.tagName !== "INPUT" || !el.readOnly) return;
        el.readOnly = false; el.value = ""; /* an old "+" square */
      });
      if (r.rowDone[1] && cells.get(plusRow + ",0")) { const p = cells.get(plusRow + ",0"); if (!p.value) { p.value = "+"; p.readOnly = true; } }
      ask.replaceChildren();
      $("go").innerHTML = finished ? "Done" : ARROW;
      $("go").setAttribute("aria-label", finished ? "Return to answer" : "Check working");
      $("help").hidden = finished;
      const i = current(), s = L.steps[i];
      drawOperands(r, i);
      if (finished) {
        const done = doc.createElement("span");
        done.className = "done"; done.textContent = `✓ ${a} × ${b} = ${L.product}`;
        ask.append(done);
        return;
      }
      if (!s) return;
      if (helping) {
        s.cells.forEach((p) => { const q = r.phys(p); const el = cells.get(q.r + "," + q.c); if (el && r.status.get(q.r + "," + q.c) !== "ok") el.classList.add("asking"); });
      }
      s.q.forEach(([text, color]) => {
        if (s.side && text === "= ?") {
          ask.append(doc.createTextNode("="));
          const boxes = [...s.answer].map((_, j) => {
            const box = doc.createElement("input");
            Object.assign(box, { type: "text", inputMode: "numeric", autocomplete: "off", maxLength: 1, spellcheck: false });
            box.className = "side"; box.setAttribute("aria-label", `Answer box ${j + 1}`);
            box.addEventListener("input", () => {
              box.value = box.value.replace(/\D/g, "").slice(-1);
              box.classList.remove("mistake");
              if (!box.value) return;
              if (boxes[j + 1]) { boxes[j + 1].focus(); return; }
              if (boxes.map((x) => x.value).join("") === s.answer) { sideDone.add(i); render(); const q = r.phys(L.steps[i + 1].cells.at(-1)); cells.get(q.r + "," + q.c)?.focus(); }
              else { boxes.forEach((x) => { x.classList.add("mistake"); x.value = ""; }); boxes[0].focus(); }
            });
            box.addEventListener("keydown", (e) => { if (e.key === "Backspace" && !box.value && j > 0) { e.preventDefault(); boxes[j - 1].focus(); } });
            return box;
          });
          ask.append(...boxes);
          return;
        }
        const span = doc.createElement("span");
        span.textContent = text;
        if (color) span.style.color = color;
        ask.append(span);
      });
    };

    function evaluate({ help = false, focus = false } = {}) {
      if (finished) return;
      const w = written();
      last = M.review(L, w);
      cells.forEach((el, k) => {
        if (el.tagName !== "INPUT" || el.readOnly) return;
        el.classList.remove("mistake", "checked"); el.style.color = ""; el.removeAttribute("aria-invalid");
        const st = last.status.get(k);
        if (st === "ok") { el.classList.add("checked"); el.style.color = last.color.get(k); }
        if (st === "bad") { el.classList.add("mistake"); el.setAttribute("aria-invalid", "true"); }
      });
      if (help || last.error) helping = true;
      if (last.complete) { finished = true; helping = false; }
      render();
      if (finished) { onComplete?.(L.product); if (focus) $("go").focus(); return; }
      if (focus || help) {
        const bad = [...cells.entries()].find(([k]) => last.status.get(k) === "bad");
        const s = L.steps[current()];
        const target = bad ? bad[1] : s && (s.side ? ask.querySelector("input") : (() => { const q = last.phys(s.cells[0]); return cells.get(q.r + "," + q.c); })());
        target?.focus();
      }
    }
    function check() {
      if (finished) { onDone?.(L.product); return; }
      evaluate({ focus: true });
    }
    $("go").addEventListener("click", check);
    $("help").addEventListener("click", () => evaluate({ help: true }));
    $("more").addEventListener("click", () => { addRows(2); render(); });
    render();
    host.dataset.ready = "true";
    return {
      /* A wrong answer in the answer box: show the next step and its squares. */
      help: () => evaluate({ help: true }),
      review: () => evaluate(),
      step: () => current(),
      steps: () => L.steps.length,
      destroy: () => {
        if (demo.open) demo.close();
        video.pause();
        sizeObserver.disconnect();
        themeObserver.disconnect();
      },
    };
  };
  return { mount };
})();
