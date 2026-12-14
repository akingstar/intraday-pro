(function(){'use strict';const U=UI,$=U.$,I=Indicators,hosts=['https://data-api.binance.vision','https://api.binance.com'];let candles=[],chart,series,ema20,ema50,paperChart,paperLine,btChart,btLine,signalLog=load('intradayPro.signals',[]),settings=Object.assign({threshold:65,risk:1,hold:5,notifications:false,sound:false,workerUrl:'',market:'crypto',enabled:{}},load('intradayPro.settings',{}));let busy=false,scannerBusy=false,lastSignalKey='',analysisCacheKey='',analysisCache=null;function load(k,d){try{return JSON.parse(localStorage.getItem(k)||'null')??d}catch(_){return d}}function save(k,v){localStorage.setItem(k,JSON.stringify(v))}async function get(path){let err;for(const h of hosts){try{let r=await fetch(h+path,{cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status);return await r.json()}catch(e){err=e}}throw err||Error('Network error')}function intervalMs(tf){return({'1m':60000,'5m':300000,'15m':900000,'1h':3600000})[tf]||300000}async function fetchCrypto(sym,tf,limit=1000){let d=await get(`/api/v3/klines?symbol=${encodeURIComponent(sym)}&interval=${tf}&limit=${limit}`),ms=intervalMs(tf);return d.filter(x=>Date.now()>=Number(x[0])+ms).map(x=>({time:Math.floor(x[0]/1000),open:+x[1],high:+x[2],low:+x[3],close:+x[4],volume:+x[5]})).filter(x=>Object.values(x).every(Number.isFinite))}async function fetchNSE(sym,tf,limit=1000){let base=settings.workerUrl.replace(/\/$/,'');if(!base)throw Error('NSE ke liye Settings mein Cloudflare Worker URL daalein.');let iv=({'1m':'1m','5m':'5m','15m':'15m','1h':'60m'})[tf]||'5m',range=({'1m':'1d','5m':'5d','15m':'1mo','1h':'3mo'})[tf]||'5d',r=await fetch(`${base}/nse?symbol=${encodeURIComponent(sym)}&range=${range}&interval=${iv}`);if(!r.ok)throw Error('Yahoo/Worker HTTP '+r.status);let j=await r.json(),res=j.chart?.result?.[0];if(!res||!res.timestamp?.length)throw Error('NSE data unavailable: Yahoo ne candles nahi diye.');let q=res.indicators.quote[0];return res.timestamp.map((t,i)=>({time:t,open:q.open[i],high:q.high[i],low:q.low[i],close:q.close[i],volume:q.volume?.[i]||0})).filter(x=>Object.values(x).every(Number.isFinite)&&x.close>0).slice(-limit).filter(x=>x.time+intervalMs(tf)/1000<=Date.now())}async function fetchCandles(sym,tf,n=1000){return settings.market==='nse'?fetchNSE(sym,tf,n):fetchCrypto(sym,tf,n)}function makeChart(el,kind){if(!window.LightweightCharts||!$(el))return null;let c=LightweightCharts.createChart($(el),{width:$(el).clientWidth,height:180,layout:{background:{color:'#111a29'},textColor:'#8fa0b8'},grid:{vertLines:{visible:false},horzLines:{color:'#26364d'}},rightPriceScale:{borderColor:'#26364d'},timeScale:{borderColor:'#26364d',timeVisible:true}});let line=c.addLineSeries({color:kind==='paper'?'#28d69a':'#76a9ff',lineWidth:2});new ResizeObserver(()=>c.applyOptions({width:$(el).clientWidth})).observe($(el));return{chart:c,line}}function initChart(){
const el=$('chart');
if(!window.LightweightCharts){$('chartError').textContent='Chart CDN load nahi hui. Internet check karein.';return}
if(!el){$('chartError').textContent='Chart container nahi mila.';return}
chart=LightweightCharts.createChart(el,{width:Math.max(320,el.clientWidth||320),height:el.clientHeight||340,layout:{background:{color:'#111a29'},textColor:'#8fa0b8'},grid:{vertLines:{color:'#26364d'},horzLines:{color:'#26364d'}},rightPriceScale:{borderColor:'#26364d'},timeScale:{borderColor:'#26364d',timeVisible:true},crosshair:{mode:1}});
series=chart.addCandlestickSeries({upColor:'#28d69a',downColor:'#ff647c',borderVisible:false,wickUpColor:'#28d69a',wickDownColor:'#ff647c'});
ema20=chart.addLineSeries({color:'#76a9ff',lineWidth:1});
ema50=chart.addLineSeries({color:'#f2c66d',lineWidth:1});
const resize=()=>{if(el.clientWidth>0)chart.resize(el.clientWidth,el.clientHeight||340)};
if(window.ResizeObserver)new ResizeObserver(resize).observe(el);else window.addEventListener('resize',resize,{passive:true});
paperChart=makeChart('paperEquity','paper');btChart=makeChart('backtestEquity','backtest');
}
function draw(){
if(!series||!candles.length)return;
const rows=candles.filter(x=>Number.isFinite(x.time)&&Number.isFinite(x.open)&&Number.isFinite(x.high)&&Number.isFinite(x.low)&&Number.isFinite(x.close));
if(!rows.length)return;
series.setData(rows);
let c=rows.map(x=>x.close),a=I.ema(c,20),b=I.ema(c,50);
ema20.setData(rows.map((x,i)=>({time:x.time,value:a[i]})).filter(x=>Number.isFinite(x.value)));
ema50.setData(rows.map((x,i)=>({time:x.time,value:b[i]})).filter(x=>Number.isFinite(x.value)));
if($('chart').clientWidth>0)chart.resize($('chart').clientWidth,$('chart').clientHeight||340);
chart.timeScale().fitContent();
}
function drawEquity(target,data){if(!target?.line||!data?.length)return;let clean=data.map((x,i)=>({time:Number.isFinite(x.time)?(x.time>1e12?Math.floor(x.time/1000):x.time):i+1,value:x.value})).filter(x=>Number.isFinite(x.time)&&Number.isFinite(x.value));clean.sort((a,b)=>a.time-b.time);if(clean.length)target.line.setData(clean);target.chart.timeScale().fitContent()}function notify(side,conf){if(settings.notifications&&'Notification'in window&&Notification.permission==='granted')new Notification(`Intraday Pro: ${side}`,{body:`${$('symbol').value} · confidence ${conf.toFixed(0)}%`});if(settings.sound){try{let a=new AudioContext(),o=a.createOscillator(),v=a.createGain();o.connect(v);v.connect(a.destination);o.frequency.value=side==='BUY'?880:440;v.gain.value=.04;o.start();o.stop(a.currentTime+.15)}catch(_){}}}async function sendTelegram(text){let base=settings.workerUrl.replace(/\/$/,'');if(!base)throw Error('Worker URL Settings mein configure karein.');let r=await fetch(base+'/telegram',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text})});if(!r.ok)throw Error('Telegram Worker HTTP '+r.status);return r.json()}function analyze(){if(candles.length<300)throw Error('Walk-forward analysis ke liye kam se kam 300 closed candles chahiye.');let i=candles.length-1,key=[settings.market,$('symbol').value,$('timeframe').value,candles[i].time,settings.hold,JSON.stringify(settings.enabled)].join('|');if(key===analysisCacheKey&&analysisCache)return analysisCache;let c=candles,cl=c.map(x=>x.close),rsi=I.rsi(cl),atr=I.atr(c),e50=I.ema(cl,50),e200=I.ema(cl,200),wf=Backtest.walkForward(c,{hold:settings.hold,enabled:settings.enabled}),last=wf.testConsensus[i]||{side:0,confidence:0},trendSide=e50[i]>e200[i]?1:-1,rawSide=last.buy>last.sell?1:last.sell>last.buy?-1:0,side=rawSide===trendSide?rawSide:0,higher=window._higherTrend??0,reason=rawSide===0?'OOS votes are balanced or absent.':side===0?'EMA 50/200 trend filter rejected the OOS direction.':'OOS direction and EMA 50/200 trend agree.';if(higher&&side&&side!==higher){side=0;reason='1h higher-timeframe trend filter conflict.'}if(side)reason='OOS direction, EMA trend and higher-timeframe filters agree.';let entry=cl[i],risk=atr[i]||entry*.005;analysisCacheKey=key;analysisCache={wf,side,rawSide,reason,buyWeight:last.buy||0,sellWeight:last.sell||0,confidence:last.confidence,trend:trendSide===1?'BULLISH':'BEARISH',rsi:rsi[i],atr:atr[i],entry,sl:side?entry-side*risk*1.5:null,tp:side?entry+side*risk*3:null};return analysisCache}function updateWF(wf){let t=wf.consensus;U.text('wfInfo',`Train 70% · Test 30% · ${new Date(wf.testStart*1000).toLocaleDateString()}`);U.text('wfTrades',t.trades);U.text('wfWin',U.fmt(t.winRate,1)+'%');U.text('wfPF',Number.isFinite(t.profitFactor)?U.fmt(t.profitFactor):'∞');U.text('wfDD',U.fmt(t.maxDrawdown,2)+'%');let rows=Object.entries(wf.test).map(([name,x])=>({name,trades:x.trades,winRate:x.winRate,avgReturn:x.avgReturn,profitFactor:x.profitFactor,maxDrawdown:x.maxDrawdown,avgR:x.avgR,lowSample:x.trades<5})).sort((a,b)=>b.winRate-a.winRate);U.renderStrategies(rows);drawEquity(btChart,t.equityCurve)}async function refresh(){if(busy)return;busy=true;$('connection').textContent='FETCHING';$('chartError').textContent='';try{let sym=$('symbol').value,tf=$('timeframe').value,c,higher;if(settings.market==='crypto'){[c,higher]=await Promise.all([fetchCandles(sym,tf),tf==='1h'?Promise.resolve(null):fetchCandles(sym,'1h',250)])}else{[c,higher]=await Promise.all([fetchCandles(sym,tf),tf==='1h'?Promise.resolve(null):fetchCandles(sym,'1h',250)])}if(c.length<210)throw Error('Insufficient closed candles. Is symbol/timeframe data available?');candles=c;window._higherTrend=higher?.length>=200?(()=>{let z=higher.map(x=>x.close),a=I.ema(z,50),b=I.ema(z,200);return a.at(-1)>b.at(-1)?1:-1})():0;window.currentPrice=c.at(-1).close;if(window._drawnCandleTime!==c.at(-1).time){draw();window._drawnCandleTime=c.at(-1).time}let tick=null;if(settings.market==='crypto')tick=await get(`/api/v3/ticker/24hr?symbol=${sym}`);let a=analyze(),price=tick?+tick.lastPrice:c.at(-1).close,change=tick?+tick.priceChangePercent:0;U.text('price',U.fmt(price,price<1?6:2));U.text('change',tick?`24h ${change>=0?'+':''}${U.fmt(change)}%`:'NSE · Yahoo chart data');U.text('signal',a.side===1?'BUY':a.side===-1?'SELL':'WAIT');if(series&&a.side)series.setMarkers([{time:c.at(-1).time,position:a.side===1?'belowBar':'aboveBar',color:a.side===1?'#28d69a':'#ff647c',shape:a.side===1?'arrowUp':'arrowDown',text:a.side===1?'BUY':'SELL'}]);else if(series)series.setMarkers([]);$('signal').className='signal '+(a.side===1?'buy':a.side===-1?'sell':'wait');U.text('confidence',`OOS weighted agreement ${U.fmt(a.confidence,0)}%`);U.text('entry',a.side?U.fmt(a.entry,6):'—');U.text('stop',a.side?U.fmt(a.sl,6):'—');U.text('target',a.side?U.fmt(a.tp,6):'—');U.text('trendTag',a.trend);U.text('emaTrend',a.trend);U.text('rsi',U.fmt(a.rsi));U.text('atr',U.fmt(a.atr/a.entry*100,2)+'%');let v=c.at(-1).volume,avg=I.sma(c.map(x=>x.volume),20).at(-1);U.text('volumeState',v>avg*1.5?'HIGH':'NORMAL');let lo=Math.min(...c.slice(-50).map(x=>x.low)),hi=Math.max(...c.slice(-50).map(x=>x.high));U.text('support',U.fmt(lo,6));U.text('resistance',U.fmt(hi,6));U.text('summary',a.side===1?'Training-only weights aur test consensus bullish hain. Stop ke bina entry na lein; paper mode mein observe karein.':a.side===-1?'Training-only weights aur test consensus bearish hain. Risk limit follow karein; pehle paper test karein.':a.reason+' WAIT behtar hai; signal force nahi kiya gaya.');U.text('lastUpdated','Updated '+new Date().toLocaleTimeString());$('connection').textContent='LIVE';if(window._wfRenderedKey!==analysisCacheKey){updateWF(a.wf);window._wfRenderedKey=analysisCacheKey}let newestTime=c.at(-1).time;
if(window._lastPaperCandle!==newestTime){
  window._lastPaperCandle=newestTime;
  if(Paper.summary().open){
    let paperEvent=Paper.onCandle(c,settings.hold);
    if(paperEvent){
      paperAlert(
        paperEvent.reason==='TAKE_PROFIT'?'Paper target reached':
        paperEvent.reason==='STOP_LOSS'?'Paper stop loss':'Paper trade expired',
        `${paperEvent.reason} at ${paperEvent.price}`
      );
    }
  }
  let ps=Paper.summary();
  if(!ps.enabled)window.paperDecisionReason='Auto-Paper is OFF.';
  else if(ps.open)window.paperDecisionReason='Existing paper trade is active; waiting for exit.';
  else if(!a.side)window.paperDecisionReason='Skipped: '+a.reason;
  else if(a.confidence<settings.threshold)window.paperDecisionReason=`Skipped: agreement ${a.confidence.toFixed(1)}% is below threshold ${settings.threshold}%.`;
  else if(Paper.open(a.side,c.at(-1).close,a.atr,settings.risk,settings.hold)){
    window.paperDecisionReason='Eligible setup accepted; paper trade opened.';
    paperAlert('Paper trade opened',`${a.side===1?'BUY':'SELL'} at ${c.at(-1).close}`);
  }else window.paperDecisionReason='Entry blocked by paper account state or invalid risk data.';
}
if(window.renderSmartAction)window.renderSmartAction(a,c.at(-1).close,settings.risk);
if(window.renderAssistant)window.renderAssistant();
let ps=Paper.summary();drawEquity(paperChart,ps.equityCurve);if(a.side){let key=settings.market+'|'+sym+'|'+tf+'|'+c.at(-1).time+'|'+a.side;if(key!==lastSignalKey){lastSignalKey=key;let log={symbol:sym,tf,side:a.side===1?'BUY':'SELL',direction:a.side,price:c.at(-1).close,confidence:a.confidence,time:Date.now(),candleTime:c.at(-1).time,result:null};signalLog.unshift(log);signalLog=signalLog.slice(0,200);save('intradayPro.signals',signalLog);notify(log.side,log.confidence);if(log.confidence>=settings.threshold)sendTelegram(`${log.side} ${sym} ${tf}\nPrice: ${log.price}\nOOS confidence: ${log.confidence.toFixed(1)}%\nSL: ${a.sl}\nTP: ${a.tp}\nPaper analysis only`).catch(e=>console.warn('Telegram:',e.message))}}settleLogs();U.renderSignals(signalLog);U.renderPaper()}catch(e){$('connection').textContent='ERROR';$('chartError').textContent='Data/analysis error: '+e.message;U.text('summary','Live data/analysis unavailable. Koi fake signal nahi diya gaya. Worker, symbol aur network check karein.')}finally{busy=false}}function settleLogs(){let c=candles,hold=settings.hold;for(let x of signalLog){if(x.result||x.symbol!==$('symbol').value||x.tf!==$('timeframe').value)continue;let idx=c.findIndex(z=>z.time===x.candleTime);if(idx>=0&&idx+hold<c.length){let r=(c[idx+hold].close/x.price-1)*x.direction;x.result=r>0?'WIN':'LOSS';x.returnPct=r*100}}save('intradayPro.signals',signalLog)}async function trending(){try{if(settings.market!=='crypto'){$('trending').textContent='Trending movers crypto market mein available hain.';return}let data=await get('/api/v3/ticker/24hr'),filtered=data.filter(x=>x.symbol.endsWith('USDT')&&+x.quoteVolume>10000000&&+x.lastPrice>0).sort((a,b)=>Math.abs(+b.priceChangePercent)-Math.abs(+a.priceChangePercent)).slice(0,12);U.renderList('trending',filtered.map(x=>({symbol:x.symbol,sub:`${(+x.priceChangePercent).toFixed(2)}% · Vol $${(+x.quoteVolume/1e6).toFixed(1)}M`,value:(+x.priceChangePercent>0?'+':'')+(+x.priceChangePercent).toFixed(2)+'%'})),s=>{$('symbol').value=s;refresh()})}catch(e){$('trending').textContent='Trending load nahi hua: '+e.message}}async function scan(){
if(scannerBusy)return;
scannerBusy=true;
const btn=$('scanBtn');
if(btn){btn.disabled=true;btn.textContent='Scanning…'}
const isNSE=settings.market==='nse';
const nseSymbols=['RELIANCE.NS','TCS.NS','INFY.NS','HDFCBANK.NS','ICICIBANK.NS','^NSEI','^NSEBANK'];
$('scanner').textContent=isNSE?'NSE market scan chal raha hai…':'Crypto Top 20 scan chal raha hai…';
try{
let r=await Scanner.scan(
  fetchCandles,
  isNSE?null:()=>get('/api/v3/ticker/24hr'),
  settings.enabled,
  isNSE?nseSymbols:null
);
if(r.length){
  U.renderList('scanner',r.map(x=>({
    symbol:x.symbol,
    side:x.side,
    confidence:x.confidence,
    sub:(isNSE?'NSE':'Crypto')+' · 15m OOS consensus · '+x.votes+'/'+x.activeStrategies+' strategy votes',
    value:x.confidence.toFixed(0)+'% agreement'
  })),sym=>{$('symbol').value=sym;$('timeframe').value='15m';refresh()});
}else if(r.failures?.length){
  const first=r.failures[0];
  $('scanner').textContent=`${r.failures.length}/${r.scanned} symbols unavailable. ${first.symbol}: ${first.error}`;
}else{
  $('scanner').textContent=`${r.scanned} symbols scanned — abhi koi qualifying setup nahi mila.`;
}
}catch(e){
  $('scanner').textContent='Scanner error: '+e.message;
}finally{
  scannerBusy=false;
  if(btn){btn.disabled=false;btn.textContent='Scan top 20'}
}
}
function symbolsForMarket(){let s=$('symbol'),vals=settings.market==='nse'?['RELIANCE.NS','TCS.NS','INFY.NS','HDFCBANK.NS','ICICIBANK.NS','^NSEI','^NSEBANK']:['BTCUSDT','ETHUSDT','BNBUSDT','SOLUSDT','XRPUSDT','ADAUSDT','DOGEUSDT','AVAXUSDT','LINKUSDT','TRXUSDT'];s.innerHTML=vals.map(x=>`<option>${x}</option>`).join('');s.value=vals[0]}function settingsLoad(){$('threshold').value=settings.threshold;$('risk').value=settings.risk;$('holdSetting').value=settings.hold;$('hold').value=settings.hold;$('notifications').checked=settings.notifications;$('sound').checked=settings.sound;$('workerUrl').value=settings.workerUrl||'';U.text('workerStatus',settings.workerUrl?'Worker URL configured.':'Not configured — NSE data and Telegram alerts unavailable.');$('marketMode').value=settings.market;U.renderToggles(settings.enabled)}function bind(){$('refreshBtn').onclick=refresh;$('symbol').onchange=refresh;$('timeframe').onchange=refresh;$('trendRefresh').onclick=trending;$('scanBtn').onclick=scan;$('marketMode').onchange=()=>{settings.market=$('marketMode').value;symbolsForMarket();save('intradayPro.settings',settings);refresh();trending();setTimeout(scan,1500)};$('hold').onchange=()=>{settings.hold=+$('hold').value;save('intradayPro.settings',settings);refresh()};$('saveSettings').onclick=()=>{settings.threshold=Math.max(50,Math.min(95,+$('threshold').value||65));settings.risk=Math.max(.1,Math.min(5,+$('risk').value||1));settings.hold=+$('holdSetting').value;settings.notifications=$('notifications').checked;settings.sound=$('sound').checked;settings.workerUrl=$('workerUrl').value.trim().replace(/\/$/,'');U.text('workerStatus',settings.workerUrl?'Worker URL configured.':'Not configured — NSE data and Telegram alerts unavailable.');save('intradayPro.settings',settings);$('hold').value=settings.hold;U.text('summary','Settings saved.');refresh()};window.onStrategyToggle=(name,on)=>{settings.enabled[name]=on;save('intradayPro.settings',settings);refresh()};$('testTelegram').onclick=async()=>{settings.workerUrl=$('workerUrl').value.trim().replace(/\/$/,'');U.text('workerStatus',settings.workerUrl?'Worker URL configured.':'Not configured — NSE data and Telegram alerts unavailable.');save('intradayPro.settings',settings);try{await sendTelegram('Intraday Pro: Test alert successful. Paper-only system.');U.text('summary','Telegram test alert sent.')}catch(e){U.text('summary','Telegram error: '+e.message)}};$('paperToggle').onclick=()=>{Paper.toggle();U.renderPaper()};$('paperReset').onclick=()=>{if(confirm('Paper account aur trade history reset karein?')){Paper.reset();U.renderPaper();drawEquity(paperChart,Paper.summary().equityCurve)}};$('themeBtn').onclick=()=>{document.body.classList.toggle('light');localStorage.setItem('intradayPro.light',document.body.classList.contains('light')?'1':'0')};if(localStorage.getItem('intradayPro.light')==='1')document.body.classList.add('light');$('notifications').onchange=async()=>{if($('notifications').checked&&'Notification'in window&&Notification.permission==='default')await Notification.requestPermission()}}if(window.initUpgradeUI)window.initUpgradeUI();
function paperAlert(title,message){
  try{
    if(settings.sound){
      const C=window.AudioContext||window.webkitAudioContext;
      if(C){
        const ctx=new C(),osc=ctx.createOscillator(),gain=ctx.createGain();
        osc.connect(gain);gain.connect(ctx.destination);
        osc.frequency.value=760;gain.gain.value=.07;
        osc.start();osc.stop(ctx.currentTime+.16);
        osc.onended=()=>ctx.close();
      }
    }
    if(settings.notifications&&'Notification' in window&&Notification.permission==='granted'){
      new Notification(title,{body:message});
    }
  }catch(e){console.warn('Paper alert unavailable',e)}
}

initChart();settingsLoad();symbolsForMarket();bind();refresh();trending();setTimeout(scan,5000);setInterval(refresh,30000);})();
