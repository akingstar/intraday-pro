(function(g){'use strict';
async function scan(fetcher,tickerFetcher,enabled,symbols=null){
  let top;
  if(Array.isArray(symbols)&&symbols.length){
    top=symbols.map(symbol=>({symbol}));
  }else{
    if(typeof tickerFetcher!=='function')throw Error('Crypto ticker source unavailable');
    const tickers=await tickerFetcher();
    top=tickers
      .filter(x=>x.symbol.endsWith('USDT')&&Number.isFinite(+x.quoteVolume)&&+x.quoteVolume>0)
      .sort((a,b)=>+b.quoteVolume-+a.quoteVolume)
      .slice(0,20);
  }
  const out=[],failures=[];
  for(let i=0;i<top.length;i+=3){
    const batch=top.slice(i,i+3);
    const got=await Promise.all(batch.map(async t=>{
      try{
        const c=await fetcher(t.symbol,'15m',520);
        if(!Array.isArray(c)||c.length<210){
          failures.push({symbol:t.symbol,error:'Insufficient candles: '+(c?.length||0)});
          return null;
        }
        const r=g.Backtest.consensus(c,5,enabled);
        const signals=Array.isArray(r.signals)?r.signals:[];
        const buyVotes=signals.filter(x=>x.signal===1).length;
        const sellVotes=signals.filter(x=>x.signal===-1).length;
        return r.side&&r.confidence>=65
          ?{symbol:t.symbol,side:r.side,confidence:r.confidence,
            votes:buyVotes+sellVotes,activeStrategies:signals.length,
            buyVotes,sellVotes,volume:t.quoteVolume||0}
          :null;
      }catch(e){
        failures.push({symbol:t.symbol,error:e.message||'Data unavailable'});
        return null;
      }
    }));
    out.push(...got.filter(Boolean));
    if(i+3<top.length)await new Promise(r=>setTimeout(r,250));
  }
  out.sort((a,b)=>b.confidence-a.confidence);
  out.failures=failures;
  out.scanned=top.length;
  return out;
}
g.Scanner={scan};
})(window);
