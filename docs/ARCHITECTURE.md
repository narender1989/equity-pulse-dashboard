# Architecture and runbook

## Components

| Part | What it does |
|---|---|
| TradingView Pine indicator (`pine/`) | Reads Volume Footprint data with `request.footprint()`, flags a bullish delta reversal on candle close, sends a JSON alert. |
| Webhook `POST /api/webhook/tradingview` | Checks the shared secret (in the JSON body), validates fields, upserts into `signals`. Max body 10 KB. Duplicate alerts for the same candle are ignored (unique key exchange+ticker+timeframe+bar_time). |
| Supabase | Auth (invite-only email/password) and Postgres. RLS on all tables. |
| Next.js app | Server-rendered pages: Signals, Check a ticker, Stock, Pitch list, Signal history, Signal rules, Team & access (admin). |

## Data model

- `profiles` (id, email, role admin|sales). Created by trigger on new auth user.
- `signals` (exchange, ticker, timeframe, bar_time, close, prev_buy, prev_sell, prev_delta, buy, sell, delta, ratio, rule, raw).
- `pitch_list` (ticker, optional signal_id, note, added_by). Shared by the desk.
- `watchlist` (exchange, ticker). Stocks the desk wants scanned; mirrored manually into the TradingView watchlist alert.

## Known limits

- ASX footprint buy/sell is estimated by TradingView from intrabar data; there is no exchange aggressor flag for ASX.
- "Check a ticker" shows recorded signals and links to the live TradingView chart. It cannot fetch live footprint values inside the app (no TradingView data API that allows this).
- Track-record returns (1/5/20 days after a signal) need a daily close feed. Not built yet.
- TradingView alerts and watchlist alerts are limited by plan; footprint needs Premium or Ultimate. Each timeframe needs its own alert, so more timeframes use more of the plan's alert quota.

## Timeframes

`src/lib/timeframes.ts` holds the scanned timeframes (5m, 15m, 30m, 1h, 4h, Daily, Weekly, Monthly). The webhook normalises TradingView codes (`D` to `1D`, `W` to `1W`, `60` stays `60`). A signal counts as "current" while it is within that timeframe's window of the newest candle received for it (about 4 bars intraday, 20 hours for Daily). The "All timeframes" matrix ranks stocks by how many timeframes currently agree, then by strength.

## Runbook

| Problem | Check |
|---|---|
| No new signals | TradingView alert still active? Alert log shows webhook errors? Server logs for `webhook insert failed`. Secret in the indicator matches `TRADINGVIEW_WEBHOOK_SECRET`. |
| Webhook returns 401 | Secret mismatch. |
| Webhook returns 500 "not configured" | `TRADINGVIEW_WEBHOOK_SECRET` missing on the server. |
| Users can't log in | Supabase project paused (free tier pauses after inactivity), wrong `NEXT_PUBLIC_SUPABASE_*`, or user not invited. |
| Invite link says expired | Email template links must point to `/auth/confirm?token_hash=...` (see README), Site URL set in Supabase. |
| Need a new admin | `update public.profiles set role = 'admin' where email = '...';` |

## Release checklist

1. CI green on `main` (lint, typecheck, tests, build, Docker build).
2. Run any new SQL from `supabase/schema.sql` (safe to re-run).
3. Rebuild and restart the container/server with the same env vars.
4. Smoke test: `/login` loads, sign in, Signals page loads, `curl -X POST <url>/api/webhook/tradingview -d '{}'` returns 401.
