const fs = require('fs');
const path = require('path');
const vm = require('vm');
const test = require('node:test');
const assert = require('node:assert/strict');

function loadScanner(consensusFn) {
  const context = {
    console,
    Math,
    Number,
    Array,
    Promise,
    setTimeout,
    Backtest: { consensus: consensusFn },
    window: null
  };
  context.window = context;
  vm.createContext(context);
  vm.runInContext(
    fs.readFileSync(path.join(__dirname, '..', 'scanner.js'), 'utf8'),
    context,
    { filename: 'scanner.js' }
  );
  return context.Scanner;
}

const candles = Array.from({ length: 220 }, (_, i) => ({
  time: i + 1, open: 100, high: 102, low: 99, close: 101, volume: 1000
}));

test('NSE basket scans supplied symbols without requesting crypto tickers', async () => {
  const scanner = loadScanner(() => ({
    side: 1, confidence: 78,
    signals: [
      { signal: 1 }, { signal: -1 }, { signal: 1 }, { signal: 0 }
    ]
  }));
  const symbols = ['RELIANCE.NS', 'TCS.NS', '^NSEI'];
  const requested = [];
  let tickerCalls = 0;

  const result = await scanner.scan(
    async symbol => { requested.push(symbol); return candles; },
    async () => { tickerCalls++; return []; },
    {},
    symbols
  );

  assert.deepEqual(requested, symbols);
  assert.equal(tickerCalls, 0);
  assert.equal(result.scanned, 3);
  assert.equal(result.length, 3);
  assert.equal(result[0].confidence, 78);
  assert.equal(result[0].votes, 3);
  assert.equal(result[0].activeStrategies, 4);
  assert.equal(result[0].buyVotes, 2);
  assert.equal(result[0].sellVotes, 1);
  assert.equal(result.failures.length, 0);
});

test('Crypto scanner selects the 20 highest-volume USDT pairs', async () => {
  const scanner = loadScanner(() => ({ side: 'SELL', confidence: 70 }));
  const tickers = Array.from({ length: 25 }, (_, i) => ({
    symbol: `COIN${i}USDT`,
    quoteVolume: String(i + 1)
  }));
  tickers.push({ symbol: 'NOTPAIR', quoteVolume: '999999' });
  tickers.push({ symbol: 'BADUSDT', quoteVolume: 'NaN' });

  const requested = [];
  const result = await scanner.scan(
    async symbol => { requested.push(symbol); return candles; },
    async () => tickers,
    {}
  );

  assert.equal(result.scanned, 20);
  assert.equal(result.length, 20);
  assert.equal(requested.length, 20);
  assert.equal(requested[0], 'COIN24USDT');
  assert.equal(requested[19], 'COIN5USDT');
  assert.equal(result[0].side, 'SELL');
});

test('Scanner records insufficient candle history and fetch errors', async () => {
  const scanner = loadScanner(() => ({ side: 'BUY', confidence: 90 }));
  const result = await scanner.scan(
    async symbol => {
      if (symbol === 'SHORT.NS') return candles.slice(0, 30);
      throw new Error('Worker unavailable');
    },
    null,
    {},
    ['SHORT.NS', 'ERROR.NS']
  );

  assert.equal(result.length, 0);
  assert.equal(result.failures.length, 2);
  assert.match(result.failures[0].error, /Insufficient candles/);
  assert.match(result.failures[1].error, /Worker unavailable/);
});

test('Scanner filters signals below 65 percent confidence', async () => {
  const scanner = loadScanner(() => ({ side: 'BUY', confidence: 64.99 }));
  const result = await scanner.scan(
    async () => candles,
    null,
    {},
    ['LOWCONF.NS']
  );

  assert.equal(result.scanned, 1);
  assert.equal(result.length, 0);
  assert.equal(result.failures.length, 0);
});
