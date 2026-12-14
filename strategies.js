/* Intraday Pro: one-pass, shared-cache strategy registry. */
(function(g){
'use strict';

const last=a=>a&&a.length?a[a.length-1]:undefined;
const valid=v=>v===1||v===-1?v:0;
const crossAt=(a,b,i)=>{
  if(i<1)return 0;
  return a[i]>b[i]&&a[i-1]<=b[i-1]?1:
         a[i]<b[i]&&a[i-1]>=b[i-1]?-1:0;
};
const make=(id,name,category,fn)=>({
  id,name,category,group:category,
  compute(ind){
    const n=ind.length,out=new Int8Array(n);
    for(let i=0;i<n;i++)out[i]=valid(fn(ind,i));
    return out;
  },
  /* Backward-compatible latest-candle API. */
  signal(candles){
    try{
      const ind=g.buildIndicatorCache(candles);
      const out=this.compute(ind);
      return out.length?valid(out[out.length-1]):0;
    }catch(_){return 0}
  }
});

const S=[
make('ema-9-21','EMA 9/21','Trend',(d,i)=>crossAt(d.ema9,d.ema21,i)),
make('ema-20-50','EMA 20/50','Trend',(d,i)=>crossAt(d.ema20,d.ema50,i)),
make('ema-50-200','EMA 50/200','Trend',(d,i)=>crossAt(d.ema50,d.ema200,i)),
make('macd','MACD','Trend',(d,i)=>crossAt(d.macd.macd,d.macd.signal,i)),
make('supertrend','Supertrend','Trend',(d,i)=>i&&d.supertrend.dir[i]!==d.supertrend.dir[i-1]?d.supertrend.dir[i]:0),
make('adx-di','ADX + DI','Trend',(d,i)=>d.adx14.adx[i]>20?
  d.adx14.plus[i]>d.adx14.minus[i]?1:
  d.adx14.minus[i]>d.adx14.plus[i]?-1:0:0),
make('parabolic-sar','Parabolic SAR','Trend',(d,i)=>
  d.close[i]>d.psar[i]?1:d.close[i]<d.psar[i]?-1:0),
make('ichimoku','Ichimoku TK + cloud','Trend',(d,i)=>
  d.ichimoku9[i]>d.ichimoku26[i]&&
  d.close[i]>Math.max(d.ichimokuA[i],d.ichimoku52[i])?1:
  d.ichimoku9[i]<d.ichimoku26[i]&&
  d.close[i]<Math.min(d.ichimokuA[i],d.ichimoku52[i])?-1:0),
make('heikin-ashi','Heikin-Ashi','Trend',(d,i)=>i&&
  d.heikin[i].close>d.heikin[i].open&&
  d.heikin[i-1].close<=d.heikin[i-1].open?1:
  i&&d.heikin[i].close<d.heikin[i].open&&
  d.heikin[i-1].close>=d.heikin[i-1].open?-1:0),
make('donchian','Donchian breakout','Trend',(d,i)=>
  d.close[i]>d.prevHigh20[i]?1:
  d.close[i]<d.prevLow20[i]?-1:0),
make('keltner','Keltner breakout','Trend',(d,i)=>
  d.close[i]>d.ema20[i]+2*d.atr10[i]?1:
  d.close[i]<d.ema20[i]-2*d.atr10[i]?-1:0),
make('aroon','Aroon','Trend',(d,i)=>
  d.aroon25.up[i]>70&&d.aroon25.down[i]<30?1:
  d.aroon25.down[i]>70&&d.aroon25.up[i]<30?-1:0),

make('rsi-30-70','RSI 30/70','Momentum',(d,i)=>
  d.rsi14[i]<30?1:d.rsi14[i]>70?-1:0),
make('rsi-divergence','RSI divergence','Momentum',(d,i)=>{
  if(i<8)return 0;
  return d.low[i]<d.low[i-5]&&d.rsi14[i]>d.rsi14[i-5]+4?1:
    d.high[i]>d.high[i-5]&&d.rsi14[i]<d.rsi14[i-5]-4?-1:0;
}),
make('stochastic','Stochastic','Momentum',(d,i)=>
  d.stochastic14.k[i]<20&&d.stochastic14.k[i]>d.stochastic14.d[i]?1:
  d.stochastic14.k[i]>80&&d.stochastic14.k[i]<d.stochastic14.d[i]?-1:0),
make('stoch-rsi','StochRSI','Momentum',(d,i)=>
  d.stochRsi.k[i]<20&&d.stochRsi.k[i]>d.stochRsi.d[i]?1:
  d.stochRsi.k[i]>80&&d.stochRsi.k[i]<d.stochRsi.d[i]?-1:0),
make('cci','CCI','Momentum',(d,i)=>
  d.cci20[i]<-100?1:d.cci20[i]>100?-1:0),
make('williams-r','Williams %R','Momentum',(d,i)=>
  d.williams14[i]<-80?1:d.williams14[i]>-20?-1:0),
make('roc','ROC','Momentum',(d,i)=>
  i>0&&d.roc12[i]>0&&d.roc12[i-1]<=0?1:
  i>0&&d.roc12[i]<0&&d.roc12[i-1]>=0?-1:0),
make('mfi','MFI','Momentum',(d,i)=>
  d.mfi14[i]<20?1:d.mfi14[i]>80?-1:0),
make('awesome-oscillator','Awesome Oscillator','Momentum',(d,i)=>{
  const a=d.aoFast[i]-d.aoSlow[i];
  const b=i?d.aoFast[i-1]-d.aoSlow[i-1]:NaN;
  return a>0&&b<=0?1:a<0&&b>=0?-1:0;
}),

make('bollinger-bounce','Bollinger bounce','Volatility',(d,i)=>
  d.close[i]<d.bollinger20.lower[i]?1:
  d.close[i]>d.bollinger20.upper[i]?-1:0),
make('bollinger-squeeze','Bollinger squeeze breakout','Volatility',(d,i)=>{
  const mid=d.bollinger20.mid[i];
  const width=d.bollinger20.upper[i]&&mid?
    (d.bollinger20.upper[i]-d.bollinger20.lower[i])/mid:null;
  return width<.04&&i&&d.close[i]>d.high[i-1]?1:
    width<.04&&i&&d.close[i]<d.low[i-1]?-1:0;
}),
make('atr-breakout','ATR breakout','Volatility',(d,i)=>i&&
  d.close[i]>d.high[i-1]+d.atr14[i]*.2?1:
  i&&d.close[i]<d.low[i-1]-d.atr14[i]*.2?-1:0),
make('opening-range','Opening range breakout','Volatility',(d,i)=>
  d.close[i]>d.prevHigh12[i]?1:
  d.close[i]<d.prevLow12[i]?-1:0),

make('vwap-cross','VWAP cross','Volume',(d,i)=>crossAt(d.close,d.vwap,i)),
make('obv-trend','OBV trend','Volume',(d,i)=>crossAt(d.obvEma5,d.obvEma20,i)),
make('volume-spike','Volume spike candle','Volume',(d,i)=>
  d.volume[i]>d.smaVolume20[i]*2&&d.close[i]>d.open[i]?1:
  d.volume[i]>d.smaVolume20[i]*2&&d.close[i]<d.open[i]?-1:0),
make('chaikin-money-flow','Chaikin Money Flow','Volume',(d,i)=>
  i&&d.cmf20[i]>.05&&d.cmf20[i-1]<=.05?1:
  i&&d.cmf20[i]<-.05&&d.cmf20[i-1]>=-.05?-1:0),

make('engulfing','Engulfing','Price action',(d,i)=>{
  if(i<1)return 0;
  const a=d.candles[i-1],b=d.candles[i];
  return b.close>b.open&&a.close<a.open&&b.close>a.open&&b.open<a.close?1:
    b.close<b.open&&a.close>a.open&&b.open>a.close&&b.close<a.open?-1:0;
}),
make('hammer-shooting-star','Hammer / Shooting Star','Price action',(d,i)=>{
  const x=d.candles[i],body=Math.abs(x.close-x.open)||1e-9;
  const lo=Math.min(x.open,x.close)-x.low;
  const up=x.high-Math.max(x.open,x.close);
  return lo>body*2&&up<body?1:up>body*2&&lo<body?-1:0;
}),
make('morning-evening-star','Morning / Evening Star','Price action',(d,i)=>{
  if(i<2)return 0;
  const a=d.candles[i-2],b=d.candles[i-1],x=d.candles[i];
  const mid=(a.open+a.close)/2;
  return a.close<a.open&&Math.abs(b.close-b.open)<Math.abs(a.close-a.open)*.35&&
    x.close>x.open&&x.close>mid?1:
    a.close>a.open&&Math.abs(b.close-b.open)<Math.abs(a.close-a.open)*.35&&
    x.close<x.open&&x.close<mid?-1:0;
}),
make('inside-bar','Inside bar breakout','Price action',(d,i)=>{
  if(i<2)return 0;
  const a=d.candles[i-1],x=d.candles[i],p=d.candles[i-2];
  return a.high<p.high&&a.low>p.low&&x.close>p.high?1:
    a.high<p.high&&a.low>p.low&&x.close<p.low?-1:0;
}),
make('pin-bar','Pin bar','Price action',(d,i)=>{
  const x=d.candles[i],body=Math.abs(x.close-x.open)||1e-9;
  const lo=Math.min(x.open,x.close)-x.low;
  const up=x.high-Math.max(x.open,x.close);
  return lo>body*2.5&&x.close>(x.high+x.low)/2?1:
    up>body*2.5&&x.close<(x.high+x.low)/2?-1:0;
}),
make('support-resistance','Support resistance breakout','Price action',(d,i)=>
  d.close[i]>d.prevHigh20[i]?1:
  d.close[i]<d.prevLow20[i]?-1:0),
make('fibonacci-bounce','Fibonacci retracement bounce','Price action',(d,i)=>{
  const hi=d.fibonacciHigh50[i],lo=d.fibonacciLow50[i],range=hi-lo,p=d.close[i];
  const x=d.candles[i];
  return range&&p>lo+range*.58&&p<lo+range*.64&&x.close>x.open?1:
    range&&p<hi-range*.58&&p>hi-range*.64&&x.close<x.open?-1:0;
})
];

g.Strategies=S;
g.strategySignals=(candles,enabled)=>{
  const active=S.filter(s=>!enabled||enabled[s.name]!==false);
  if(candles.length<=205)return active.map(s=>({name:s.name,group:s.category,signal:0}));
  const ind=g.buildIndicatorCache(candles);
  return active.map(s=>({
    name:s.name,group:s.category,
    signal:(()=>{const a=s.compute(ind);return a.length?a[a.length-1]:0})()
  }));
};
})(window);
