(function(g){'use strict';const $=id=>document.getElementById(id),fmt=(n,d=2)=>Number.isFinite(n)?n.toLocaleString(undefined,{maximumFractionDigits:d}):'—';function text(id,v){let e=$(id);if(e)e.textContent=v}function renderStrategies(rows){$('strategyRows').innerHTML=rows.map(x=>`<tr><td>${x.name}${x.lowSample||x.trades<5?' <span class="muted">· low n</span>':''}</td><td>${x.trades??x.total??0}</td><td class="${x.winRate>=50?'good':'bad'}">${fmt(x.winRate,1)}%</td><td>${fmt(x.avgReturn,2)}%</td><td>${Number.isFinite(x.profitFactor)?fmt(x.profitFactor,2):'∞'}</td><td>${fmt(x.maxDrawdown,2)}%</td><td>${fmt(x.avgR,2)}R</td></tr>`).join('')||'<tr><td colspan="7">No data</td></tr>'}function renderPaper(){let s=g.Paper.summary();text('balance','$'+fmt(s.balance));text('equity','$'+fmt(s.equity));text('pnl','$'+fmt(s.pnl));text('wl',`${s.wins} / ${s.loss}`);text('paperMode',s.enabled?'ON':'OFF');text('paperToggle',s.enabled?'Stop paper':'Start paper');text('openTrade',s.open?`${s.open.side===1?'BUY':'SELL'} ${fmt(s.open.entry)} · SL ${fmt(s.open.sl)} · TP ${fmt(s.open.tp)}`:'No open trade');$('tradeRows').innerHTML=s.trades.slice(0,15).map(t=>`<tr><td>${new Date(t.time).toLocaleTimeString()}</td><td>${t.side}</td><td>${fmt(t.entry)}</td><td>${fmt(t.exit)}</td><td class="${t.pnl>=0?'good':'bad'}">${fmt(t.pnl)}</td></tr>`).join('')||'<tr><td colspan="5">No trades yet</td></tr>'}function renderSignals(log){$('signalLog').innerHTML=log.slice(0,10).map(x=>`<div class="listitem"><span><strong>${x.symbol} ${x.side}</strong><small>${new Date(x.time).toLocaleTimeString()} · ${fmt(x.confidence,0)}%</small></span><b class="${x.result==='WIN'?'good':x.result==='LOSS'?'bad':''}">${x.result||'OPEN'}</b></div>`).join('')||'<span class="muted">No confirmed signals yet</span>';text('signalCounts',`${log.filter(x=>x.result==='WIN').length} win · ${log.filter(x=>x.result==='LOSS').length} loss`)}
function renderList(id,items,click){
  const scanner=id==='scanner';
  const ranked=scanner?items.filter(x=>Number(x.confidence)>=75).slice(0,2):[];
  $(id).innerHTML=items.map(x=>{
    const top=scanner&&ranked.includes(x);
    const side=x.side===1?'BUY':x.side===-1?'SELL':'';
    const label=x.value||side;
    const detail=x.sub||(Number.isFinite(Number(x.confidence))?`Confidence ${fmt(x.confidence,0)}%`:'');
    return `<div class="listitem ${top?'scanner-top-setup':''}" data-symbol="${x.symbol}">
      <span><strong>${x.symbol}</strong><small>${top?'HIGH AGREEMENT · ':''}${detail}</small></span>
      <b class="${x.side===1?'good':x.side===-1?'bad':''}">${label}</b>
    </div>`;
  }).join('')||'<span class="muted">No strong signals found</span>';
  $(id).querySelectorAll('[data-symbol]').forEach(el=>el.addEventListener('click',()=>click(el.dataset.symbol)));
}
function renderToggles(enabled){let groups={};g.Strategies.forEach(s=>(groups[s.group]??=[]).push(s));$('strategyToggles').innerHTML=Object.entries(groups).map(([group,list])=>`<div><b>${group}</b>${list.map(s=>`<label><input type="checkbox" data-strategy="${s.name.replace(/"/g,'&quot;')}" ${enabled[s.name]!==false?'checked':''}>${s.name}</label>`).join('')}</div>`).join('');$('strategyToggles').querySelectorAll('[data-strategy]').forEach(x=>x.addEventListener('change',()=>g.onStrategyToggle&&g.onStrategyToggle(x.dataset.strategy,x.checked)))}

function applyPlainEnglish(){
  const replacements=[
    [/RSI\b/g,'Buyer / Seller Strength'],
    [/ATR\s*%/g,'Price Speed / Risk Level'],
    [/EMA Trend/g,'Market Direction'],
    [/Profit Factor/g,'Win vs Loss Score'],
    [/Max Drawdown/g,'Maximum Loss Dip'],
    [/Avg R/g,'Average Risk Reward']
  ];
  const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  const nodes=[];
  while(walker.nextNode())nodes.push(walker.currentNode);
  nodes.forEach(n=>{
    let v=n.nodeValue;
    replacements.forEach(([rx,to])=>{v=v.replace(rx,to)});
    if(v!==n.nodeValue)n.nodeValue=v;
  });
}
function setProVisibility(pro){
  const rows=document.querySelectorAll('#strategyRows tr');
  rows.forEach(tr=>{
    tr.querySelectorAll('td:nth-child(n+5)').forEach(td=>td.hidden=!pro);
  });
  const body=document.querySelector('#strategyRows');
  const table=body&&body.closest('table');
  if(table){
    table.querySelectorAll('thead th:nth-child(n+5)').forEach(th=>th.hidden=!pro);
    table.querySelectorAll('thead td:nth-child(n+5)').forEach(td=>td.hidden=!pro);
  }
}

function initUpgradeUI(){
  if($('smartAction')) return;
  const style=document.createElement('style');
  style.textContent=`
  .upgrade-wrap{display:grid;gap:12px;margin:14px 0}
  .smart-card{background:linear-gradient(135deg,#172b43,#101a2a);border:1px solid #314966;border-radius:16px;padding:16px}
  .smart-head{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}
  .smart-action{font-size:25px;font-weight:900}
  .smart-reason{color:#b7c7dc;margin:9px 0 14px;line-height:1.5}
  .smart-metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
  .smart-metric{background:#0b1523;border:1px solid #2b4058;border-radius:10px;padding:10px;min-width:0}
  .smart-metric small{display:block;color:#91a5bf;font-size:11px;margin-bottom:5px}
  .smart-metric b{font-size:15px;overflow-wrap:anywhere}
  .mode-row{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
  .mode-switch,.auto-switch{border:1px solid #38516d;background:#17283d;color:#e7f0fc;padding:9px 13px;border-radius:10px;font-weight:700}
  .assistant-card{background:#111e2e;border:1px solid #2c4058;border-radius:14px;padding:14px}
  .assistant-status{font-weight:800;margin:8px 0}
  .trade-live{color:#35d9a0}.trade-risk{color:#ffbd69}.trade-stop{color:#ff7187}
  .plain-label{color:#9db0c8;font-size:12px}
  @media(max-width:560px){.smart-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.smart-action{font-size:21px}}
  `;
  document.head.appendChild(style);
  const wrap=document.createElement('section');
  wrap.className='upgrade-wrap';
  wrap.innerHTML=`
    <div class="mode-row">
      <strong>Trading Mode</strong>
      <button id="modeToggle" class="mode-switch" type="button">Beginner Mode</button>
    </div>
    <section id="beginnerGuide" class="assistant-card">
      <strong>How to use Intraday Pro</strong>
      <div class="listitem"><span><strong>1. Choose a market</strong><small>Select a symbol and timeframe.</small></span></div>
      <div class="listitem"><span><strong>2. Read Smart Action</strong><small>Check direction, confidence, entry, target and stop loss.</small></span></div>
      <div class="listitem"><span><strong>3. Practice with Paper</strong><small>Keep Auto-Paper OFF until you understand the setup. No real orders.</small></span></div>
    </section>
    <section class="smart-card" id="smartAction">
      <div class="smart-head"><span class="plain-label">SMART ACTION · PAPER ANALYSIS</span><strong id="smartConfidence">—</strong></div>
      <div id="smartDecision" class="smart-action">WAIT</div>
      <div id="smartReason" class="smart-reason">Market data load hone ka intezar hai.</div>
      <div class="smart-metrics">
        <div class="smart-metric"><small>Entry Price</small><b id="smartEntry">—</b></div>
        <div class="smart-metric"><small>Take Profit</small><b id="smartTP">—</b></div>
        <div class="smart-metric"><small>Stop Loss</small><b id="smartSL">—</b></div>
        <div class="smart-metric"><small>Safe Paper Amount</small><b id="smartAmount">—</b></div>
      </div>
    </section>
    <section class="assistant-card">
      <div class="smart-head"><strong>Live Trade Assistant</strong><button id="autoPaperBtn" class="auto-switch" type="button">Auto-Paper OFF</button></div>
      <div id="assistantStatus" class="assistant-status">No active paper trade</div>
      <div id="assistantDetail" class="plain-label">Paper trading only · No real orders</div>
    </section>
    <div class="plain-label">Simulated paper trading only. No real exchange orders. No profit guarantee.</div>
  `;
  const anchor=$('chart')?.parentElement || document.body.firstElementChild;
  if(anchor?.parentElement) anchor.parentElement.insertBefore(wrap,anchor);
  else document.body.prepend(wrap);
  let pro=localStorage.getItem('intradayPro.proMode')==='1';
  const mode=$('modeToggle');
  function applyMode(){
    mode.textContent=pro?'Pro Mode':'Beginner Mode';
    document.body.classList.toggle('pro-mode',pro);const guide=$('beginnerGuide');if(guide)guide.hidden=pro;setProVisibility(pro);applyPlainEnglish();
    document.querySelectorAll('[data-pro-only]').forEach(x=>x.hidden=!pro);
    localStorage.setItem('intradayPro.proMode',pro?'1':'0');
  }
  mode.onclick=()=>{pro=!pro;applyMode()};
  $('autoPaperBtn').onclick=()=>{
    if(g.Paper?.toggle){g.Paper.toggle();g.paperDecisionReason=g.Paper.summary().enabled?'Enabled; waiting for next closed candle.':'Disabled by user.';renderPaper();renderAssistant()}
  };
}
function renderSmartAction(a,price,riskPct){
  if(!a)return;
  text('smartDecision',a.side===1?'BUY NOW':a.side===-1?'SELL / SHORT NOW':'WAIT — NO TRADE');
  text('smartConfidence',`OOS weighted agreement ${fmt(a.confidence,0)}%`);
  text('smartReason',a.side===1?'Market direction aur test signal bullish hain. Stop loss ke saath paper entry dekhein.':a.side===-1?'Market direction aur test signal bearish hain. Risk limit ke saath paper entry dekhein.':(a.reason||'Abhi confirmed edge nahi mila.')+' Behtar setup ka intezar karein.');
  text('smartEntry',a.side?fmt(a.entry,6):'—');
  text('smartTP',a.side?fmt(a.tp,6):'—');
  text('smartSL',a.side?fmt(a.sl,6):'—');
  const bal=g.Paper?.summary().balance||10000;
  const risk=bal*Math.max(.1,Math.min(5,Number(riskPct)||1))/100;
  const distance=Math.abs(a.entry-a.sl);
  const qty=distance>0?risk/distance:0;
  text('smartAmount',a.side?'$'+fmt(qty*a.entry,2):'—');
}
function renderAssistant(){
  if(!g.Paper)return;
  const s=g.Paper.summary(),t=s.open;
  text('autoPaperBtn',s.enabled?'Auto-Paper ON':'Auto-Paper OFF');
  if(!t){
    text('assistantStatus',s.enabled?'Auto-Paper ON · no active trade':'Auto-Paper OFF');
    text('assistantDetail',`${g.paperDecisionReason||'Waiting for next eligible closed candle.'} Paper balance $${fmt(s.balance)} · ${s.trades.length} closed trades · Simulated only`);
    return;
  }
  const px=Number(g.currentPrice)||t.entry;
  const pnl=(px-t.entry)*t.qty*t.side;
  const pct=t.entry?((px/t.entry-1)*t.side*100):0;
  let msg='Hold — trade is active',cls='assistant-status trade-live';
  if((t.side===1&&px>=t.tp)||(t.side===-1&&px<=t.tp))msg='Target reached — close trade';
  else if((t.side===1&&px<=t.sl)||(t.side===-1&&px>=t.sl)){msg='Stop loss level reached';cls='assistant-status trade-stop'}
  else if((t.side===1&&px<t.entry)||(t.side===-1&&px>t.entry)){msg='Trend under pressure — review exit';cls='assistant-status trade-risk'}
  $('assistantStatus').className=cls;
  text('assistantStatus',msg);
  text('assistantDetail',`${t.side===1?'BUY':'SELL'} · Live P/L $${fmt(pnl)} (${fmt(pct,2)}%) · Entry ${fmt(t.entry,6)} · Current ${fmt(px,6)}`);
}
g.initUpgradeUI=initUpgradeUI;
g.renderSmartAction=renderSmartAction;
g.renderAssistant=renderAssistant;

g.UI={$,fmt,text,renderStrategies,renderPaper,renderSignals,renderList,renderToggles};})(window);
