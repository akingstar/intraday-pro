const fs=require('fs'),vm=require('vm'),assert=require('assert');
const ctx={console,Math,Date,Number,Array,JSON,Infinity,localStorage:{getItem(){return null},setItem(){}},window:null};ctx.window=ctx;vm.createContext(ctx);
for(const f of ['indicators.js','strategies.js','backtest.js'])vm.runInContext(fs.readFileSync(require('path').join(__dirname,'..',f),'utf8'),ctx,{filename:f});
const candles=[];let price=100;
for(let i=0;i<700;i++){const drift=Math.sin(i/13)*.35+(i%90<45?.08:-.07),open=price;price+=drift;candles.push({time:1700000000+i*300,open,high:Math.max(open,price)+.4,low:Math.min(open,price)-.4,close:price,volume:1000+(i%17)*30})}
const result=ctx.Backtest.walkForward(candles,{hold:5});assert.strictEqual(result.splitIndex,490);assert.strictEqual(result.strategies.length,36);
for(const part of [result.train,result.test])for(const [name,row] of Object.entries(part))for(const key of ['trades','winRate','maxDrawdown','avgR','avgReturn'])assert(Number.isFinite(row[key]),`${name}.${key} must be finite`);
assert(Number.isFinite(result.consensus.winRate));assert(result.consensus.equityCurve.length>=1);assert.strictEqual(result.consensus.tradesDetail.every(t=>t.exitTime>t.entryTime),true);
const changedFuture=candles.map((x,i)=>i>=490?{...x,open:x.open*1.8,high:x.high*1.8,low:x.low*1.8,close:x.close*1.8}:x);const altered=ctx.Backtest.walkForward(changedFuture,{hold:5});assert.deepStrictEqual(JSON.parse(JSON.stringify(result.weights)),JSON.parse(JSON.stringify(altered.weights)),'training weights must not depend on future test candles');
const disabled=ctx.Backtest.walkForward(candles,{enabled:{'EMA 9/21':false}});assert(!disabled.strategies.includes('EMA 9/21'));
console.log(`PASS: ${result.strategies.length} strategies, 70/30 split=${result.splitIndex}/${candles.length-result.splitIndex}, test consensus trades=${result.consensus.trades}, finite metrics, strategy toggle.`);
