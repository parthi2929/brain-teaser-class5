/* Division Learn shares the editable digit-by-digit worksheet used by practice. */
globalThis.DivisionLearn = (() => {
  const ITEMS = {
  apples: { one: 'apple', many: 'apples', bag: 'bag', bags: 'bags', fill: '#d9342b', leaf: true },
  plums: { one: 'plum', many: 'plums', bag: 'bag', bags: 'bags', fill: '#6d3fa8', leaf: true },
  eggs: { one: 'egg', many: 'eggs', bag: 'box', bags: 'boxes', fill: '#e2bd8b', leaf: false },
  oranges: { one: 'orange', many: 'oranges', bag: 'bag', bags: 'bags', fill: '#f0902a', leaf: true },
  pears: { one: 'pear', many: 'pears', bag: 'bag', bags: 'bags', fill: '#b5c43a', leaf: true },
  lemons: { one: 'lemon', many: 'lemons', bag: 'bag', bags: 'bags', fill: '#f2d22e', leaf: true },
  peaches: { one: 'peach', many: 'peaches', bag: 'bag', bags: 'bags', fill: '#f6a37a', leaf: true },
  biscuits: { one: 'biscuit', many: 'biscuits', bag: 'packet', bags: 'packets', fill: '#c98b4a', leaf: false },
  buns: { one: 'bun', many: 'buns', bag: 'tray', bags: 'trays', fill: '#d9a066', leaf: false },
  sweets: { one: 'sweet', many: 'sweets', bag: 'bag', bags: 'bags', fill: '#e0457b', leaf: false },
  crayons: { one: 'crayon', many: 'crayons', bag: 'box', bags: 'boxes', fill: '#3b82f6', leaf: false },
  stickers: { one: 'sticker', many: 'stickers', bag: 'packet', bags: 'packets', fill: '#f59e0b', leaf: false }
};

  const examples = [
    { n:96, d:6, thing:'apples', asks:'bags' },
    { n:180, d:20, thing:'apples', asks:'bags' },
    { n:150, d:9, thing:'oranges', asks:'left' },
    { n:196, d:10, thing:'plums', asks:'left' },
    { n:240, d:6, thing:'eggs', asks:'bags' },
    { n:432, d:15, thing:'apples', asks:'bags' }
  ];
  const mount = (host, { sums = examples, onFinish } = {}) => {
    host.innerHTML = `<section class="division-lesson" aria-label="Learn long division">
      <div class="lesson-navigation"><button class="small" id="lesson-previous" type="button">Previous example</button>
        <p id="lesson-position" aria-live="polite"></p><button class="small" id="lesson-next" type="button">Next example</button></div>
      <p class="lesson-question" id="lesson-question"></p>
      <p class="lesson-method">Work one digit at a time: multiply, subtract, then bring down.</p>
      <div class="division-working" id="lesson-working"></div>
    </section>`;
    const $ = id => host.querySelector('#' + id);
    let at = 0, sheet = null, destroyed = false, generation = 0;
    const show = () => {
      const run = ++generation;
      sheet?.destroy();
      const sum = sums[at], item = ITEMS[sum.thing] || ITEMS.apples;
      const bag = sum.bag || item.bag, bags = sum.bags || item.bags;
      $('lesson-question').textContent = `${sum.n} ${item.many}. ${sum.d} in each ${bag}. ` +
        (sum.asks === 'left' ? 'How many left over?' : `How many ${bags}?`);
      $('lesson-position').textContent = `Example ${at + 1} of ${sums.length}`;
      $('lesson-previous').disabled = at === 0;
      $('lesson-next').disabled = at === sums.length - 1;
      host.querySelector('.lesson-navigation').hidden = sums.length === 1;
      let coachedIndex = 0;
      sheet = globalThis.DivisionSheet.mount($('lesson-working'), {
        n:sum.n, d:sum.d,
        onReviewed: data => {
          if (!data.complete && !data.error && data.next !== coachedIndex) {
            coachedIndex = data.next;
            queueMicrotask(() => { if (!destroyed && generation === run) sheet.help(); });
          }
        },
        onDone: () => {
          if (at < sums.length - 1) { at++; show(); }
          else if (onFinish) onFinish();
          else { at = 0; show(); }
        }
      });
      sheet.help();
      host.dataset.ready = 'true';
    };
    $('lesson-previous').addEventListener('click', () => { if (at > 0) { at--; show(); } });
    $('lesson-next').addEventListener('click', () => { if (at < sums.length - 1) { at++; show(); } });
    show();
    return { destroy: () => { destroyed = true; generation++; sheet?.destroy(); } };
  };
  return { mount };
})();

// Compatibility for embedded book helpers and direct links to bags.html.
if (document.getElementById('division-learn-standalone')) {
  const params = new URLSearchParams(location.search), n = Number(params.get('n')), d = Number(params.get('d'));
  const embedded = window !== parent;
  document.getElementById('lesson-home').hidden = embedded;
  globalThis.DivisionLearn.mount(document.getElementById('division-learn-standalone'), {
    ...(Number.isInteger(n) && n > 0 && Number.isInteger(d) && d > 1 ? {
      sums:[{n,d,thing:params.get('thing') || 'apples',asks:params.get('asks'),bag:params.get('bag'),bags:params.get('bags')}]
    } : {}),
    onFinish: () => { if (embedded) parent.postMessage({type:'helper-done'},location.origin); else location.href='./'; }
  });
}
