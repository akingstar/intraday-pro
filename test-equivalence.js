'use strict';
const fs=require('fs');
const vm=require('vm');
const assert=require('assert');

function context(){
  const c={Math,Number,Array,Object,Float64Array,Int32Array,Int8Array,
    Uint8Array,JSON,console,window:null};
  c.window=c;
  vm.createContext(c);
  vm.runInContext(fs.readFileSync('indicators.js','utf8'),c);
  return c;
}
function loadStrategies(c,path){
  vm.runInContext(fs.readFileSync(path,'utf8'),c);
  return c.Strategies;
}
function ms(ns){return (Number(ns)/1e6).toFixed(2);}
const full=process.argv.includes('--full');
const candleCount=full?1000:260;

/* Deterministic seeded OHLCV candles. */
let seed=0x5eed1234;
function rnd(){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return seed/4294967296;
}
const candles=[];
let price=100;
for(let i=0;i<candleCount;i++){
  const drift=(rnd()-.49)*2.2;
  const open=price;
  const close=Math.max(1,open+drift);
  const high=Math.max(open,close)+rnd()*1.5;
  const low=Math.min(open,close)-rnd()*1.5;
  candles.push({
    time:1700000000+i*60,open,high,low,close,
    volume:100+rnd()*900
  });
  price=close;
}

const oldCtx=context(),newCtx=context();
const oldS=loadStrategies(oldCtx,'tests/fixtures/strategies-legacy.js');
const newS=loadStrategies(newCtx,'strategies.js');

assert.strictEqual(oldS.length,36,'Legacy fixture must contain 36 strategies');
assert.strictEqual(newS.length,36,'New registry must contain 36 strategies');

const tInd=process.hrtime.bigint();
const ind=newCtx.buildIndicatorCache(candles);
const indicatorMs=process.hrtime.bigint()-tInd;

for(const s of newS){
  assert.strictEqual(typeof s.id,'string',`${s.name}: id missing`);
  assert(s.id.length>0,`${s.name}: empty id`);
  assert.strictEqual(typeof s.name,'string',`${s.id}: name missing`);
  assert.strictEqual(typeof s.category,'string',`${s.id}: category missing`);
  assert.strictEqual(typeof s.compute,'function',`${s.id}: compute missing`);
}

const tNew=process.hrtime.bigint();
const newArrays=newS.map(s=>s.compute(ind));
const newMs=process.hrtime.bigint()-tNew;

for(let k=0;k<newS.length;k++){
  const s=newS[k],a=newArrays[k];
  assert(a instanceof newCtx.Int8Array,`${s.name}: output is not Int8Array`);
  assert.strictEqual(a.length,candles.length,`${s.name}: wrong output length`);
  for(let i=0;i<a.length;i++){
    assert(a[i]===-1||a[i]===0||a[i]===1,
      `${s.name}: invalid signal ${a[i]} at ${i}`);
  }
}

/* One legacy comparison per candle: no duplicate makeSignals pass. */
const tLegacy=process.hrtime.bigint();
let matched=0;
let mismatchTotal=0;

for(let k=0;k<36;k++){
  const old=oldS[k],fresh=newArrays[k];
  const mismatches=[];
  let strategyMismatchCount=0;
  let firstSignal=-1;

  for(let i=0;i<candles.length;i++){
    let v=0;
    try{
      const raw=old.signal(candles.slice(0,i+1));
      v=raw===1||raw===-1?raw:0;
    }catch(_){
      v=0;
    }

    if(firstSignal<0&&v!==0)firstSignal=i;

    if(v!==fresh[i]){
      strategyMismatchCount++;
      mismatchTotal++;
      if(mismatches.length<5)mismatches.push(i);
    }
  }

  console.log(
    `${old.name} | mismatches: ${strategyMismatchCount} | first signal: ${
      firstSignal<0?'no signal in sample':firstSignal
    }`
  );

  if(strategyMismatchCount===0)matched++;
  else console.log(`  first mismatch indexes: ${mismatches.join(', ')}`);
}

const legacyMs=process.hrtime.bigint()-tLegacy;

console.log('');
console.log(`mode: ${full?'FULL':'FAST'}`);
console.log(`candles: ${candleCount}`);
console.log(`indicators: ${ms(indicatorMs)} ms`);
console.log(`36 strategies: ${ms(newMs)} ms`);
console.log(`legacy comparison (single pass): ${ms(legacyMs)} ms`);
console.log(`${matched}/36 strategies match`);

if(matched!==36||mismatchTotal!==0){
  console.error(`FAIL: ${mismatchTotal} total mismatches. Do not commit or push.`);
  process.exitCode=1;
}else{
  console.log(`PASS: all 36 strategies exactly match legacy on ${candleCount} candles.`);
}
