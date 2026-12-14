/* Indicators: pure functions; arrays ke end par latest candle hota hai. */
(function(g){'use strict';const finite=x=>Number.isFinite(x)?x:null;function sma(a,n){let o=Array(a.length).fill(null),s=0;for(let i=0;i<a.length;i++){s+=a[i]||0;if(i>=n)s-=a[i-n]||0;if(i>=n-1)o[i]=s/n}return o}function ema(a,n){let o=Array(a.length).fill(null),k=2/(n+1),v=null;for(let i=0;i<a.length;i++){let x=Number(a[i]);if(!Number.isFinite(x))continue;v=v===null?x:x*k+v*(1-k);o[i]=v}return o}function std(a,n){let m=sma(a,n),o=Array(a.length).fill(null);for(let i=n-1;i<a.length;i++){let z=0;for(let j=i-n+1;j<=i;j++)z+=(a[j]-m[i])**2;o[i]=Math.sqrt(z/n)}return o}function rsi(c,n=14){let o=Array(c.length).fill(null),ag=0,al=0;for(let i=1;i<c.length;i++){let d=c[i]-c[i-1],up=Math.max(0,d),dn=Math.max(0,-d);if(i<=n){ag+=up;al+=dn;if(i===n){ag/=n;al/=n}}else{ag=(ag*(n-1)+up)/n;al=(al*(n-1)+dn)/n}if(i>=n)o[i]=al===0?100:100-100/(1+ag/al)}return o}function tr(c,i){return Math.max(c[i].high-c[i].low,Math.abs(c[i].high-c[i-1].close),Math.abs(c[i].low-c[i-1].close))}function atr(c,n=14){let a=Array(c.length).fill(null),v=0;for(let i=1;i<c.length;i++){let x=tr(c,i);if(i<=n)v+=x;if(i===n){v/=n;a[i]=v}else if(i>n){v=(v*(n-1)+x)/n;a[i]=v}}return a}function macd(c){let x=ema(c,12),y=ema(c,26),m=c.map((_,i)=>x[i]!==null&&y[i]!==null?x[i]-y[i]:null),sig=ema(m.map(v=>v??0),9);return{macd:m,signal:sig,hist:m.map((v,i)=>v===null?null:v-sig[i])}}function stochastic(c,n=14){let k=Array(c.length).fill(null);for(let i=n-1;i<c.length;i++){let h=-Infinity,l=Infinity;for(let j=i-n+1;j<=i;j++){h=Math.max(h,c[j].high);l=Math.min(l,c[j].low)}k[i]=h===l?50:100*(c[i].close-l)/(h-l)}return{k,d:sma(k.map(x=>x??0),3)}}function adx(c,n=14){let p=Array(c.length).fill(null),m=[...p],a=[...p];let trS=0,pS=0,mS=0,dx=[];for(let i=1;i<c.length;i++){let up=c[i].high-c[i-1].high,dn=c[i-1].low-c[i].low,plus=up>dn&&up>0?up:0,minus=dn>up&&dn>0?dn:0,t=tr(c,i);if(i<=n){trS+=t;pS+=plus;mS+=minus} else {trS=trS-trS/n+t;pS=pS-pS/n+plus;mS=mS-mS/n+minus}if(i>=n){p[i]=trS?100*pS/trS:0;m[i]=trS?100*mS/trS:0;dx[i]=(Math.abs(p[i]-m[i])/(p[i]+m[i]||1))*100;if(i===n*2)a[i]=dx.slice(n).filter(Number.isFinite).reduce((s,v)=>s+v,0)/n;else if(i>n*2)a[i]=(a[i-1]*(n-1)+dx[i])/n}}return{adx:a,plus:p,minus:m}}function supertrend(c,n=10,mult=3){let av=atr(c,n),dir=Array(c.length).fill(0),line=Array(c.length).fill(null),ub=null,lb=null;for(let i=0;i<c.length;i++){if(av[i]===null)continue;let mid=(c[i].high+c[i].low)/2,nu=mid+mult*av[i],nl=mid-mult*av[i];ub=ub===null?nu:(nu<ub||c[i-1].close>ub?nu:ub);lb=lb===null?nl:(nl>lb||c[i-1].close<lb?nl:lb);dir[i]=i&&dir[i-1]||1;if(c[i].close>ub)dir[i]=1;else if(c[i].close<lb)dir[i]=-1;line[i]=dir[i]===1?lb:ub}return{dir,line}}function vwap(c){let o=[],pv=0,vol=0,day=null;for(let x of c){let d=Math.floor(x.time/86400);if(day!==d){pv=0;vol=0;day=d}let tp=(x.high+x.low+x.close)/3;pv+=tp*x.volume;vol+=x.volume;o.push(vol?pv/vol:null)}return o}function bollinger(c,n=20,k=2){let s=sma(c,n),d=std(c,n);return{mid:s,upper:s.map((x,i)=>x===null?null:x+k*d[i]),lower:s.map((x,i)=>x===null?null:x-k*d[i])}}function cci(c,n=20){let tp=c.map(x=>(x.high+x.low+x.close)/3),av=sma(tp,n);return tp.map((x,i)=>{if(av[i]===null)return null;let md=0;for(let j=i-n+1;j<=i;j++)md+=Math.abs(tp[j]-av[i]);md/=n;return md? (x-av[i])/(.015*md):0})}function obv(c){let o=[0];for(let i=1;i<c.length;i++)o[i]=o[i-1]+(c[i].close>c[i-1].close?c[i].volume:c[i].close<c[i-1].close?-c[i].volume:0);return o}function mfi(c,n=14){let tp=c.map(x=>(x.high+x.low+x.close)/3),pos=0,neg=0,o=Array(c.length).fill(null);for(let i=1;i<c.length;i++){let f=tp[i]*c[i].volume;if(tp[i]>tp[i-1])pos+=f;else neg+=f;if(i>n){let old=tp[i-n]*c[i-n].volume;if(tp[i-n]>tp[i-n-1])pos-=old;else neg-=old}if(i>=n)o[i]=neg===0?100:100-100/(1+pos/neg)}return o}function cmf(c,n=20){let mf=c.map(x=>x.high===x.low?0:((x.close-x.low)-(x.high-x.close))/(x.high-x.low)*x.volume),v=c.map(x=>x.volume),a=sma(mf,n),b=sma(v,n);return a.map((x,i)=>x===null||!b[i]?null:x/b[i])}function roc(c,n=12){return c.map((x,i)=>i<n?null:((typeof x==='number'?x:x.close)/(typeof c[i-n]==='number'?c[i-n]:c[i-n].close)-1)*100)}function williams(c,n=14){return c.map((x,i)=>{if(i<n-1)return null;let h=Math.max(...c.slice(i-n+1,i+1).map(z=>z.high)),l=Math.min(...c.slice(i-n+1,i+1).map(z=>z.low));return h===l?-50:-100*(h-x.close)/(h-l)})}function aroon(c,n=25){return c.map((x,i)=>{if(i<n-1)return null;let s=c.slice(i-n+1,i+1),hi=0,lo=0;for(let j=0;j<n;j++){if(s[j].high>=s[hi].high)hi=j;if(s[j].low<=s[lo].low)lo=j}return{up:100*(hi+1)/n,down:100*(lo+1)/n}})}function heikin(c){let out=[];for(let i=0;i<c.length;i++){let x=c[i],close=(x.open+x.high+x.low+x.close)/4,open=i?(out[i-1].open+out[i-1].close)/2:(x.open+x.close)/2;out.push({open,close,high:Math.max(x.high,open,close),low:Math.min(x.low,open,close)})}return out}function psar(c,step=.02,max=.2){let o=Array(c.length).fill(null),bull=true,af=step,ep=c[0]?.high??0,sar=c[0]?.low??0;for(let i=1;i<c.length;i++){sar=sar+af*(ep-sar);if(bull){sar=Math.min(sar,c[i-1].low,i>1?c[i-2].low:sar);if(c[i].low<sar){bull=false;sar=ep;ep=c[i].low;af=step}else if(c[i].high>ep){ep=c[i].high;af=Math.min(max,af+step)}}else{sar=Math.max(sar,c[i-1].high,i>1?c[i-2].high:sar);if(c[i].high>sar){bull=true;sar=ep;ep=c[i].high;af=step}else if(c[i].low<ep){ep=c[i].low;af=Math.min(max,af+step)}}o[i]=sar}return o}/* Intraday Pro: O(n) rolling primitives and shared indicator cache. */
(function(g){
'use strict';

function rollingSum(values, period) {
  const out = new Float64Array(values.length);
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    const v = Number(values[i]);
    sum += Number.isFinite(v) ? v : 0;
    if (i >= period) {
      const old = Number(values[i-period]);
      sum -= Number.isFinite(old) ? old : 0;
    }
    out[i] = i >= period-1 ? sum : NaN;
  }
  return out;
}

function rollingMean(values, period) {
  const out = rollingSum(values, period);
  for (let i = period-1; i < out.length; i++) out[i] /= period;
  return out;
}

/* Population standard deviation, O(n), using rolling sum and sum of squares. */
function rollingStd(values, period) {
  const out = new Float64Array(values.length);
  let sum = 0, sum2 = 0;
  for (let i = 0; i < values.length; i++) {
    const x = Number(values[i]);
    const v = Number.isFinite(x) ? x : 0;
    sum += v;
    sum2 += v*v;
    if (i >= period) {
      const old0 = Number(values[i-period]);
      const old = Number.isFinite(old0) ? old0 : 0;
      sum -= old;
      sum2 -= old*old;
    }
    if (i >= period-1) {
      const variance = Math.max(0, sum2/period - (sum/period)**2);
      out[i] = Math.sqrt(variance);
    } else out[i] = NaN;
  }
  return out;
}

/* Monotonic deque: rolling high/low in O(n). */
function rollingExtrema(values, period, mode) {
  const n = values.length, out = new Float64Array(n);
  const deque = new Int32Array(n);
  let head = 0, tail = 0;
  const isBetter = mode === 'max'
    ? (a,b) => a >= b
    : (a,b) => a <= b;

  for (let i = 0; i < n; i++) {
    const x = Number(values[i]);
    while (head < tail && deque[head] <= i-period) head++;
    while (head < tail) {
      const last = Number(values[deque[tail-1]]);
      if (!isBetter(x,last)) break;
      tail--;
    }
    deque[tail++] = i;
    out[i] = i >= period-1 ? Number(values[deque[head]]) : NaN;
  }
  return out;
}

function rollingPartialExtrema(values, period, mode) {
  const n=values.length, out=new Float64Array(n);
  const deque=new Int32Array(n);
  let head=0,tail=0;
  const isBetter=mode==='max'?(a,b)=>a>=b:(a,b)=>a<=b;

  for(let i=0;i<n;i++){
    const x=Number(values[i]);
    while(head<tail&&deque[head]<=i-period)head++;
    while(head<tail&&isBetter(x,Number(values[deque[tail-1]])))tail--;
    deque[tail++]=i;
    out[i]=Number(values[deque[head]]);
  }
  return out;
}

function rollingHigh(candles, period) {
  return rollingExtrema(candles.map(x=>x.high), period, 'max');
}
function rollingLow(candles, period) {
  return rollingExtrema(candles.map(x=>x.low), period, 'min');
}
function rollingWilliams(candles, period=14) {
  const high=rollingHigh(candles,period);
  const low=rollingLow(candles,period);
  const out=Array(candles.length).fill(null);
  for(let i=period-1;i<candles.length;i++){
    const range=high[i]-low[i];
    out[i]=range===0?-50:-100*(high[i]-candles[i].close)/range;
  }
  return out;
}
function rollingAroon(candles, period=25) {
  const n=candles.length;
  const hi=new Float64Array(n),lo=new Float64Array(n);
  const hd=new Int32Array(n),ld=new Int32Array(n);
  let hh=0,ht=0,lh=0,lt=0;
  const up=new Float64Array(n),down=new Float64Array(n);
  for(let i=0;i<n;i++){
    const h=candles[i].high,l=candles[i].low;
    while(hh<ht && hd[hh]<=i-period)hh++;
    while(lh<lt && ld[lh]<=i-period)lh++;
    /* >= and <= preserve the original latest-equal-extreme behavior. */
    while(hh<ht && candles[hd[ht-1]].high<=h)ht--;
    while(lh<lt && candles[ld[lt-1]].low>=l)lt--;
    hd[ht++]=i; ld[lt++]=i;
    if(i<period-1){up[i]=NaN;down[i]=NaN;continue;}
    up[i]=100*(period-(i-hd[hh]))/period;
    down[i]=100*(period-(i-ld[lh]))/period;
  }
  return {up,down};
}

/* All shared arrays are computed once and reused by every strategy. */
function buildCache(candles) {
  const n=candles.length;
  const close=new Float64Array(n),open=new Float64Array(n);
  const high=new Float64Array(n),low=new Float64Array(n);
  const volume=new Float64Array(n),time=new Float64Array(n);
  for(let i=0;i<n;i++){
    const c=candles[i];
    close[i]=c.close;open[i]=c.open;high[i]=c.high;low[i]=c.low;
    volume[i]=c.volume;time[i]=c.time;
  }
  const I=g.Indicators;
  const ema=(p)=>I.ema(close,p);
  const sma=(p)=>rollingMean(volume,p);
  const cache={
    candles, length:n, open,high,low,close,volume,time,
    ema9:ema(9),ema20:ema(20),ema21:ema(21),
    ema50:ema(50),ema200:ema(200),
    smaVolume20:Array.from(sma(20),v=>Number.isNaN(v)?null:v),
    rsi14:I.rsi(close,14),
    atr14:I.atr(candles,14),
    atr10:I.atr(candles,10),
    macd:I.macd(close),
    stochastic14:I.stochastic(candles,14),
    adx14:I.adx(candles,14),
    supertrend:I.supertrend(candles,10,3),
    vwap:I.vwap(candles),
    bollinger20:I.bollinger(close,20,2),
    cci20:I.cci(candles,20),
    obv:I.obv(candles),
    mfi14:I.mfi(candles,14),
    cmf20:I.cmf(candles,20),
    roc12:I.roc(close,12),
    williams14:rollingWilliams(candles,14),
    aroon25:rollingAroon(candles,25),
    psar:I.psar(candles),
    heikin:I.heikin(candles),
    donchianHigh20:rollingHigh(candles,20),
    donchianLow20:rollingLow(candles,20),
    rollingHigh21:rollingHigh(candles,21),
    rollingLow21:rollingLow(candles,21),
    rollingHigh50:rollingHigh(candles,50),
    rollingLow50:rollingLow(candles,50),
    fibonacciHigh50:rollingPartialExtrema(high,50,'max'),
    fibonacciLow50:rollingPartialExtrema(low,50,'min'),
    rollingStd20:rollingStd(close,20),
    rollingCloseSum20:rollingSum(close,20)
  };

  /* Additional arrays required by the 36 one-pass strategies. */
  cache.ema5=I.ema(close,5);
  cache.ema12=I.ema(close,12);
  cache.ema26=I.ema(close,26);

  const midpoint=(period)=>{
    const h=rollingHigh(candles,period);
    const l=rollingLow(candles,period);
    const out=Array(n).fill(null);
    for(let i=period-1;i<n;i++) out[i]=(h[i]+l[i])/2;
    return out;
  };
  cache.ichimoku9=midpoint(9);
  cache.ichimoku26=midpoint(26);
  cache.ichimoku52=midpoint(52);
  cache.ichimokuA=Array(n).fill(null);
  for(let i=0;i<n;i++)
    cache.ichimokuA[i]=(cache.ichimoku9[i]+cache.ichimoku26[i])/2;

  const rsiCandles=cache.rsi14.map(v=>{
    const x=Number.isFinite(v)?v:50;
    return {open:x,high:x,low:x,close:x,volume:0};
  });
  cache.stochRsi=I.stochastic(rsiCandles);

  const midPrice=new Float64Array(n);
  for(let i=0;i<n;i++) midPrice[i]=(high[i]+low[i])/2;
  cache.aoFast=I.sma(midPrice,5);
  cache.aoSlow=I.sma(midPrice,34);

  cache.obvEma5=I.ema(cache.obv,5);
  cache.obvEma20=I.ema(cache.obv,20);

  /* Previous-candle rolling extrema; each candle is inserted once. */
  const previousExtrema=(values,period,mode)=>{
    const out=new Float64Array(n);
    const q=new Int32Array(n);
    let head=0,tail=0;
    const better=mode==="max"?(a,b)=>a>=b:(a,b)=>a<=b;
    for(let i=0;i<n;i++){
      while(head<tail && q[head]<i-period) head++;
      out[i]=head<tail?values[q[head]]:
        (mode==="max"?-Infinity:Infinity);
      const x=values[i];
      while(head<tail && better(x,values[q[tail-1]])) tail--;
      q[tail++]=i;
    }
    return out;
  };
  cache.prevHigh20=previousExtrema(high,20,"max");
  cache.prevLow20=previousExtrema(low,20,"min");
  cache.prevHigh12=previousExtrema(high,12,"max");
  cache.prevLow12=previousExtrema(low,12,"min");

  return cache;
}

g.IntradayRolling={
  sum:rollingSum,mean:rollingMean,std:rollingStd,
  extrema:rollingExtrema,high:rollingHigh,low:rollingLow,
  williams:rollingWilliams,aroon:rollingAroon
};
g.buildIndicatorCache=buildCache;
})(window);

g.Indicators={sma,ema,std,rsi,atr,macd,stochastic,adx,supertrend,vwap,bollinger,cci,obv,mfi,cmf,roc,williams,aroon,heikin,psar,finite};})(window);
