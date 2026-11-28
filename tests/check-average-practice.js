const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const ctx={};vm.createContext(ctx);
for(const file of ['js/engine.js','js/scheduler.js','practice/averages.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../public',file),'utf8'),ctx);
const type=ctx.Engine.PRACTICE[0].types[0],groups=type.groups(),keys=groups.map(g=>g.map(numbers=>numbers.join('/')));
assert.strictEqual(groups.length,4);
for(let i=0;i<groups.length;i++){
  assert(groups[i].length>100,'practice pool too small');
  const distinct=new Set();
  for(const numbers of groups[i]){
    assert.strictEqual(numbers.length,i+2);
    assert(numbers.every(n=>Number.isInteger(n)&&n>=1&&n<=40));
    const key=numbers.join('/');assert(!distinct.has(key));distinct.add(key);
    const q=type.question(key),answer=numbers.reduce((a,b)=>a+b,0)/numbers.length;
    assert(Number.isInteger(answer));assert.strictEqual(q.answer,answer);
    assert.strictEqual(ctx.Engine.check(q,String(answer)),'right');
    assert.strictEqual(ctx.Engine.check(q,String(answer+1)),'wrong');
    assert.strictEqual(type.question(key).text,q.text,'review question changed');
  }
}
const S=ctx.Scheduler,state=S.fresh(),seen=new Set();
for(let i=0;i<100;i++){const picked=S.next(state,keys,{});assert(!seen.has(picked.key));seen.add(picked.key);S.shown(state,picked.key,{});}
assert.strictEqual(state.count,0,'Next incorrectly graded an average');
const key=[...seen][0];S.answered(state,key,false,{});assert(state.wrong[key],'wrong average lost its review');
console.log('ALL PASSED: '+keys.flat().length+' average questions, whole answers, stable reviews, Next, and separate grading.');
