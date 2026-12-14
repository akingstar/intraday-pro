(function(g){'use strict';const KEY='intradayPro.paper.v1';let state=load();function fresh(){return{balance:10000,enabled:false,open:null,trades:[],equity:[{time:Math.floor(Date.now()/1000),value:10000}]}}function load(){try{return Object.assign(fresh(),JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(_){return fresh()}}function save(){localStorage.setItem(KEY,JSON.stringify(state))}
function open(side,price,atr,riskPct=1,hold=5){
  if(!state.enabled||state.open||!Number.isFinite(price)||!Number.isFinite(atr)||atr<=0)return false;
  let risk=state.balance*Math.max(.1,Math.min(5,Number(riskPct)||1))/100;
  let dist=atr*1.5,qty=risk/dist;
  state.open={
    side,entry:price,qty,sl:price-side*dist,tp:price+side*dist*2,
    opened:Date.now(),candlesHeld:0,maxHold:Math.max(1,Math.floor(Number(hold)||5))
  };
  save();
  return true;
}
function onCandle(c,hold=5){
  let t=state.open;
  if(!t||!c||!c.length)return null;
  let x=c.at(-1),exit=null,reason='';
  if(t.side===1){
    if(x.low<=t.sl){exit=t.sl;reason='STOP_LOSS'}
    else if(x.high>=t.tp){exit=t.tp;reason='TAKE_PROFIT'}
  }else{
    if(x.high>=t.sl){exit=t.sl;reason='STOP_LOSS'}
    else if(x.low<=t.tp){exit=t.tp;reason='TAKE_PROFIT'}
  }
  if(exit===null){
    t.candlesHeld=(t.candlesHeld||0)+1;
    t.maxHold=Math.max(1,Math.floor(Number(hold)||t.maxHold||5));
    if(t.candlesHeld>=t.maxHold){
      exit=x.close;
      reason='HOLD_EXPIRY';
    }
  }
  if(exit!==null){
    close(exit,x.time,reason);
    return {reason,price:exit};
  }
  save();
  return null;
}
function close(price,time=Math.floor(Date.now()/1000),reason='MANUAL'){
  let t=state.open;
  if(!t)return null;
  let notional=t.entry*t.qty,exitNotional=price*t.qty;
  let pnl=(price-t.entry)*t.qty*t.side-(notional+exitNotional)*.001;
  state.balance+=pnl;
  let trade={time:Date.now(),candleTime:time,side:t.side===1?'BUY':'SELL',entry:t.entry,exit:price,pnl,reason};
  state.trades.unshift(trade);
  state.open=null;
  state.equity.push({time:time||Date.now(),value:state.balance});
  save();
  return trade;
}
function toggle(){state.enabled=!state.enabled;save()}function reset(){state=fresh();save()}function summary(){let wins=state.trades.filter(x=>x.pnl>0).length,loss=state.trades.length-wins;return{balance:state.balance,equity:state.balance+(state.open?((g.currentPrice-state.open.entry)*state.open.qty*state.open.side):0),pnl:state.trades.reduce((a,x)=>a+x.pnl,0),wins,loss,trades:state.trades,open:state.open,enabled:state.enabled,equityCurve:state.equity}}g.Paper={open,onCandle,toggle,reset,summary};})(window);
