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
- Scanner supports Crypto Top 20 USDT pairs ranked by 24h quote volume and a fixed 7-symbol NSE basket (`RELIANCE.NS`, `TCS.NS`, `INFY.NS`, `HDFCBANK.NS`, `ICICIBANK.NS`, `^NSEI`, `^NSEBANK`). Both use 15m candles and OOS consensus; qualifying signals require confidence >=65%. Requests run in batches of three with a short pause and may be rate-limit sensitive.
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

## Quant upgrade (walk-forward / bracket backtest)
- The analysis splits closed candles chronologically: first 70% is training, final 30% is the untouched test segment. Strategy weights are calculated only from training-segment ATR bracket trades; the displayed consensus performance is measured only on the test segment, with the EMA50/EMA200 trend gate applied candle-by-candle. No random shuffle is used.
- Each strategy's test backtest enters at signal candle close, uses ATR(14) stop = 1.5x and target = 3x (2R), charges 0.1% on entry and exit, and resolves same-candle SL+TP collisions as SL first. Open trades without a bracket hit before test end are not counted as closed trades.
- Reported fields: closed trades, wins/losses, win rate, profit factor, max drawdown, average R and an equity curve. Small samples (<5 closed trades) are marked low sample. These results are historical simulations, not a guarantee.
- Paper and test equity curves use Lightweight Charts line series. Paper balance remains browser-local.
- Every strategy has a persistent ON/OFF switch in Settings. Disabled strategies are excluded from weights and consensus.
- Crypto scanner gets the live Binance 24hr ticker list, ranks USDT pairs by quote volume, selects 20, then requests 15m klines in batches of three with a short pause. NSE scanner uses the fixed 7-symbol basket and the configured Cloudflare Worker/Yahoo data source.

## NSE mode and Telegram
1. Deploy `worker/worker.js` as a Cloudflare Worker (free tier availability/limits apply). `GET /nse?symbol=RELIANCE.NS&range=5d&interval=5m` proxies Yahoo chart data with CORS. The dashboard has Crypto/NSE mode, common NSE symbols, and an NSE scanner basket of seven symbols: `RELIANCE.NS`, `TCS.NS`, `INFY.NS`, `HDFCBANK.NS`, `ICICIBANK.NS`, `^NSEI`, and `^NSEBANK`.
2. Set the Worker URL in dashboard Settings. NSE requests fail visibly if Worker/Yahoo data is unavailable; the app never fabricates NSE prices or signals. Yahoo may delay, throttle or change access.
3. NSE chart history requests use `1d` for 1m, `5d` for 5m, `1mo` for 15m, and `3mo` for 1h. Yahoo intraday history and availability may vary. The scanner evaluates 15m candles and requires at least 210 candles; unavailable symbols are reported rather than treated as signals.
4. For Telegram, configure Worker secrets: `wrangler secret put TELEGRAM_BOT_TOKEN` and `wrangler secret put TELEGRAM_CHAT_ID`. Enter Worker URL in Settings and use Test alert. Strong BUY/SELL consensus alerts are sent automatically when confidence meets the configured threshold. Do not expose the Worker URL as a secret; Telegram credentials remain only in Worker secrets.

## Quant limitations
Walk-forward train/test uses one chronological 70/30 split (not repeated rolling folds). Signal decisions use candle close and only candles available at that point. Bracket fills assume stop/target price without modeling gaps, spread or slippage; fees are modeled at 0.1% per side. Yahoo intraday availability varies. Paper trading is simulated only; no exchange order APIs are present.
