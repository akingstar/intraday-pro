# Intraday Pro
Free, static, mobile-first crypto market analysis and paper-trading dashboard. No API key, build step, account, or real-order execution required.

## Termux install / run
```bash
pkg update -y
pkg install zip git nodejs python -y
bash create_intraday_pro.sh
cd intraday-pro
python -m http.server 8000
```
Open `http://127.0.0.1:8000` in Android browser. The lightweight-charts library is loaded from a pinned CDN, so internet is required for the chart. Binance public endpoints are tried in order: `data-api.binance.vision`, then `api.binance.com`.

## GitHub Pages
1. Create an empty public repository named `intraday-pro` under `akingstar`.
2. From the project directory run `bash push.sh` (or follow its prompts).
3. GitHub → Settings → Pages → Deploy from a branch → `main` / `/ (root)` → Save.
4. Wait for Pages deployment: `https://akingstar.github.io/intraday-pro/`.

## Features / limitations
- 1m, 5m, 15m, 1h chart; 1000 klines; EMA20/50; refresh every 10 seconds.
- 36 independently named strategy functions, consensus, EMA50/200 trend gate, 1h trend confirmation.
- Per-strategy hold-N-candle close-to-close backtest, fee estimate, win %, average return, profit factor and max drawdown. This simple backtest does not model intrabar SL/TP; paper engine does.
- Paper trading is local-browser only: $10,000 initial balance, risk sizing, ATR stop, 2R target, 0.1% exit fee estimate. Open positions close when candle high/low touches SL/TP. If both touch in one candle, stop is conservatively assumed first.
- Signal log and local settings persist in localStorage. Signal outcome settlement requires the logged candle to remain in the currently loaded 1000-candle window.
- Scanner checks a fixed liquid-symbol basket sequentially; it can take time and is rate-limit sensitive.
- Trending panel filters USDT tickers by quote volume > $10m and ranks absolute 24h movers.
- Accuracy is historical and not a prediction guarantee. Survivorship bias, fees, slippage, latency and regime changes can materially alter results.

## Add a strategy
Open `strategies.js` and add one registry line:
```js
S.push(make('My Strategy', candles => condition ? 1 : condition2 ? -1 : 0, 'My Group'));
```
Return exactly `1` for BUY, `-1` for SELL, or `0` for no signal. Use only current/past candles; do not reference future candles. Strategies are gated until at least 206 candles are available.

## Optional Cloudflare Worker
`worker/worker.js` offers a Yahoo Finance chart CORS proxy at `/nse?symbol=RELIANCE.NS&range=1d&interval=5m` and Telegram POST endpoint at `/telegram`. Deploy from `worker/` with Wrangler. Set secrets:
```bash
wrangler secret put TELEGRAM_BOT_TOKEN
wrangler secret put TELEGRAM_CHAT_ID
```
The current dashboard is crypto-first; NSE proxy is provided as an optional endpoint and is not wired into the symbol selector. Yahoo data availability, delay and terms can change. Telegram is not called automatically by the frontend.

## Test checklist
- Open browser console; check `LIVE` status and chart.
- Change symbol/timeframe; check fresh chart.
- Check strategies table; low sample rows are marked.
- Start paper mode; wait for a strong signal; inspect trade ledger.
- Disable network; UI should show an error, not fabricate a live signal.

## Safety
Educational tool, financial advice nahi, paper trade pehle. This app has no real trading, API-key collection, exchange order endpoint, or profit guarantee.
