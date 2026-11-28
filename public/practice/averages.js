/* Whole-number averages of two to five numbers. Keys preserve the question on review. */
(() => {
  const E = globalThis.Engine;
  const groups = [2, 3, 4, 5].map(count => {
    const seen = new Set(), out = [];
    for (let average = 2; average <= 24; average++) for (let variant = 0; variant < 40; variant++) {
      let seed = count * 100000 + average * 100 + variant + 1;
      const numbers = Array.from({length:count - 1}, () => {
        seed = seed * 48271 % 2147483647;
        const low = Math.max(1, average - 8), high = Math.min(40, average + 8);
        return low + seed % (high - low + 1);
      });
      const last = average * count - E.sum(numbers);
      if (last < 1 || last > 40) continue;
      numbers.push(last); numbers.sort((a,b) => a-b);
      const key = numbers.join('/');
      if (seen.has(key) || new Set(numbers).size === 1) continue;
      seen.add(key); out.push(numbers);
    }
    return out;
  });
  E.registerPractice({topic:'averages', title:'Quick practice', types:[{
    id:'avg', title:'Averages', example:'Average of 8, 10 and 12', remainder:false,
    groups:() => groups,
    question:key => {
      const numbers = key.split('/').map(Number);
      const list = numbers.slice(0,-1).join(', ') + ' and ' + numbers.at(-1);
      return E.question(['Find the average of ' + list + '.'], 'count', E.sum(numbers) / numbers.length, {meta:{numbers}});
    }
  }]});
})();
