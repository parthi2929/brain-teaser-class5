/* Multiplication worksheet: the square grid beside the Quick practice answer box.
   The sum is written in the grid from the start. Each step (js/multiply.js) asks one question and marks its square(s) with "?".
   She types one digit per square; a full step is checked at once. A wrong step turns red and asks again.
   mount(host, { a, b, onComplete, onDone }): onComplete(product) when the last step is right; onDone(product) from the Done button. */
globalThis.MultiplySheet = (() => {
  const template = `<style>
  :host { color-scheme: light; --bg:#f3f7f0; --ink:#1d2a22; --muted:#5e6f63; --paper:#fff; --grid:#cfe2f0;
    --leaf:#2c7a4b; --on-leaf:#fff; --soft:#dcefe0; --wrong:#c62828; --wrong-soft:#fbe4e1; --ask:#fff4bf; --ask-line:#b08308;
    --read:"Andika",Verdana,sans-serif; --hand:"Caveat","Segoe Print",cursive; }
  @media (prefers-color-scheme:dark) { :host(:not([data-theme="light"])) { color-scheme:dark; --bg:#141b16; --ink:#e8f0e9; --muted:#9db0a2; --paper:#1c251f; --grid:#2c4352; --leaf:#6cc48f; --on-leaf:#0e1a12; --soft:#1f3627; --wrong:#ff8a80; --wrong-soft:#3d1f1c; --ask:#4a4216; --ask-line:#d9b63e; } }
  :host([data-theme="dark"]) { color-scheme:dark; --bg:#141b16; --ink:#e8f0e9; --muted:#9db0a2; --paper:#1c251f; --grid:#2c4352; --leaf:#6cc48f; --on-leaf:#0e1a12; --soft:#1f3627; --wrong:#ff8a80; --wrong-soft:#3d1f1c; --ask:#4a4216; --ask-line:#d9b63e; }
  * { box-sizing:border-box; }
  :host { display:block; margin:0; background:var(--bg); color:var(--ink); font:18px/1.4 var(--read); }
  button,input { font:inherit; color:inherit; }
  button { cursor:pointer; }
  .wrap { max-width:44rem; margin:auto; padding:12px 12px 20px; display:grid; justify-items:center; gap:12px; }
  #ask { margin:0; min-height:1.9em; display:flex; flex-wrap:wrap; align-items:center; justify-content:center; gap:.3em; font-size:1.35em; font-weight:700; text-align:center; }
  #ask .done { color:var(--leaf); }
  #grid { display:grid; grid-template-columns:repeat(var(--cols),var(--cell)); border-left:1px solid var(--grid); border-top:1px solid var(--grid); background:var(--paper); }
  .square { min-width:0; width:var(--cell); height:100%; padding:0; border:0; border-right:1px solid var(--grid); border-bottom:1px solid var(--grid);
    border-radius:0; background:transparent; display:grid; place-items:center; text-align:center; font:700 calc(var(--cell)*.78)/1 var(--hand); color:var(--ink); }
  .square.small { font-size:calc(var(--cell)*.54); }
  .square.under { box-shadow:inset 0 -3px var(--ink); }
  .square.look { background:var(--ask); }
  .square.crossed { text-decoration:line-through; text-decoration-thickness:2px; opacity:.55; }
  input.square { display:block; caret-color:var(--ink); }
  input.square::placeholder { color:transparent; }
  /* The "?" in an empty square: a centred picture (a placeholder text cannot be centred in a narrow input). */
  input.square.asking:placeholder-shown { background:var(--ask) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'%3E%3Ctext x='10' y='15.5' text-anchor='middle' font-family='Verdana,sans-serif' font-weight='700' font-size='15' fill='%23b08308'%3E%3F%3C/text%3E%3C/svg%3E") center/62% no-repeat; }
  input.square.asking { background:var(--ask); box-shadow:inset 0 0 0 2px var(--ask-line); }
  input.square.under.asking { box-shadow:inset 0 0 0 2px var(--ask-line), inset 0 -3px var(--ink); }
  input.square:focus { outline:3px solid var(--leaf); outline-offset:-3px; position:relative; z-index:2; }
  input.square.mistake { color:var(--wrong); background:var(--wrong-soft); box-shadow:inset 0 0 0 2px var(--wrong); }
  .side { width:1.6em; height:1.9em; border:1px solid var(--grid); background:var(--paper); }
  .controls { display:flex; justify-content:center; }
  .go { min-width:100px; min-height:52px; border:0; border-radius:12px; background:var(--leaf); color:var(--on-leaf); font-weight:700; }
  :focus-visible { outline:3px solid var(--leaf); outline-offset:2px; }
  [hidden] { display:none!important; }
</style>
<main class="wrap">
  <p id="ask" aria-live="polite"></p>
  <div id="grid" role="group"></div>
  <div class="controls"><button class="go" id="go" type="button" hidden>Done</button></div>
</main>`;

  const mount = (host, { a, b, onComplete, onDone } = {}) => {
    const doc = host.ownerDocument, root = host.shadowRoot || host.attachShadow({ mode: "open" });
    root.innerHTML = template;
    const $ = (id) => root.getElementById(id);
    const L = globalThis.Multiply.build(a, b), grid = $("grid"), ask = $("ask");
    const syncTheme = () => { const theme = doc.documentElement.dataset.theme; if (theme) host.dataset.theme = theme; else delete host.dataset.theme; };
    syncTheme();
    grid.setAttribute("aria-label", `${a} × ${b} working`);
    grid.style.setProperty("--cols", L.cols);
    grid.style.gridTemplateRows = Array.from({ length: L.rows }, (_, r) => (L.small.includes(r) ? "calc(var(--cell)*.6)" : "var(--cell)")).join(" ");
    const resize = () => {
      const room = Math.min(host.clientWidth, root.querySelector(".wrap").clientWidth) - 26;
      grid.style.setProperty("--cell", Math.max(30, Math.min(56, Math.floor(room / L.cols))) + "px");
    };
    resize();
    const sizeObserver = new ResizeObserver(resize); sizeObserver.observe(host);
    const themeObserver = new MutationObserver(syncTheme); themeObserver.observe(doc.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    const marks = new Map(); /* "r,c" -> { x, color, crossed } */
    L.base.forEach((m) => marks.set(m.r + "," + m.c, { x: m.x, color: m.color }));
    let at = 0, engaged = false, busy = false, inputs = [];
    const step = () => L.steps[at];
    const complete = () => at >= L.steps.length;

    const cellInput = (label) => {
      const el = doc.createElement("input");
      Object.assign(el, { type: "text", inputMode: "numeric", autocomplete: "off", maxLength: 1, spellcheck: false, placeholder: " " });
      el.setAttribute("aria-label", label);
      el.addEventListener("focus", () => { engaged = true; el.select(); });
      el.addEventListener("input", () => {
        el.value = el.value.replace(/\D/g, "").slice(-1);
        if (!el.value) return;
        const next = inputs[inputs.indexOf(el) + 1];
        if (next) next.focus();
        else if (inputs.every((x) => x.value)) check();
      });
      el.addEventListener("keydown", (e) => {
        const i = inputs.indexOf(el);
        if (e.key === "Backspace" && !el.value && i > 0) { e.preventDefault(); inputs[i - 1].value = ""; inputs[i - 1].focus(); }
        else if (e.key === "Enter" && inputs.every((x) => x.value)) { e.preventDefault(); check(); }
      });
      return el;
    };

    const render = () => {
      const s = step(), look = new Set((s?.look || []).map((p) => p.r + "," + p.c));
      const asking = new Map((s && !s.side ? s.cells : []).map((p, i) => [p.r + "," + p.c, i]));
      const adding = at >= L.addFrom;
      if (adding) marks.set(L.plus.r + "," + L.plus.c, { x: "+", color: "ink" });
      const under = new Set(L.lines.filter((l, i) => i === 0 || adding).flatMap((l) => Array.from({ length: l.c1 - l.c0 + 1 }, (_, k) => l.r + "," + (l.c0 + k))));
      inputs = new Array(s ? s.cells.length || s.answer.length : 0);
      const cells = [];
      for (let r = 0; r < L.rows; r++) for (let c = 0; c < L.cols; c++) {
        const k = r + "," + c, small = L.small.includes(r);
        let el;
        if (asking.has(k)) {
          el = cellInput(`Row ${r + 1}, square ${c + 1}`);
          el.classList.add("asking");
          inputs[asking.get(k)] = el;
        } else {
          el = doc.createElement("span");
          const m = marks.get(k);
          if (m) {
            el.textContent = m.x;
            if (m.color !== "ink") el.style.color = m.color;
            if (m.crossed) el.classList.add("crossed");
          }
          if (look.has(k)) el.classList.add("look");
        }
        el.classList.add("square");
        if (small) el.classList.add("small");
        if (under.has(k)) el.classList.add("under");
        cells.push(el);
      }
      grid.replaceChildren(...cells);
      ask.replaceChildren();
      if (!s) {
        const done = doc.createElement("span");
        done.className = "done"; done.textContent = `✓ ${a} × ${b} = ${L.product}`;
        ask.append(done);
        $("go").hidden = false;
        return;
      }
      s.q.forEach(([text, color]) => {
        if (s.side && text === "= ?") {
          ask.append(doc.createTextNode("="));
          for (let i = 0; i < s.answer.length; i++) {
            const box = cellInput(`Answer box ${i + 1}`);
            box.classList.add("square", "side", "asking");
            inputs[i] = box; ask.append(box);
          }
          return;
        }
        const span = doc.createElement("span");
        span.textContent = text;
        if (color) span.style.color = color;
        ask.append(span);
      });
    };

    const begin = () => {
      (step()?.cross || []).forEach((p) => { const m = marks.get(p.r + "," + p.c); if (m) m.crossed = true; });
      render();
      if (complete()) { onComplete?.(L.product); return; }
      if (engaged) inputs[0].focus();
    };

    function check() {
      if (busy || complete()) return;
      const s = step(), given = inputs.map((x) => x.value).join("");
      if (given === s.answer) {
        s.cells.forEach((p, i) => marks.set(p.r + "," + p.c, { x: s.answer[i], color: p.color }));
        at++;
        begin();
        return;
      }
      busy = true;
      inputs.forEach((x) => { x.classList.add("mistake"); x.setAttribute("aria-invalid", "true"); x.readOnly = true; });
      setTimeout(() => {
        busy = false;
        inputs.forEach((x) => { x.classList.remove("mistake"); x.removeAttribute("aria-invalid"); x.readOnly = false; x.value = ""; });
        inputs[0]?.focus();
      }, 700);
    }

    $("go").addEventListener("click", () => onDone?.(L.product));
    begin();
    host.dataset.ready = "true";
    return {
      /* A wrong answer in the answer box: go to the current step. */
      help: () => { engaged = true; if (complete()) $("go").focus(); else inputs[0]?.focus(); },
      review: () => {},
      step: () => at,
      steps: () => L.steps.length,
      destroy: () => { sizeObserver.disconnect(); themeObserver.disconnect(); },
    };
  };
  return { mount };
})();
