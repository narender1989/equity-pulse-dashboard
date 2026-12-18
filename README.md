# Equity Pulse Research Desk

Internal dashboard for the Equity Pulse sales team. It lists ASX stocks that show a **bullish delta reversal** in TradingView's Volume Footprint (order flow) data, so sales can pitch researched stocks.

- Login / logout with Supabase Auth (email + password, invite-only, password reset)
- Roles: **admin** (invites and removes people) and **sales**
- Signals by timeframe (5m to monthly) with previous and current candle buy, sell and delta volume, plus an "All timeframes" view ranking stocks that fire on several timeframes at once
- Stock page, **manual ticker check**, shared pitch list, signal history, scan watchlist
- `POST /api/webhook/tradingview` receives alerts from the Pine indicator in `pine/`

## How data flows

```
TradingView (Pine indicator on each stock, alert on candle close)
   └── webhook JSON ──► /api/webhook/tradingview ──► Supabase "signals" table ──► dashboard
```

The signal is calculated inside TradingView with `request.footprint()`, so only Volume Footprint data is used. The dashboard stores and shows what TradingView sends.

## Setup (one time)

1. **Supabase**: create a free project at supabase.com. In SQL editor, run `supabase/schema.sql`.
   In Authentication > Sign In / Providers, turn **off** "Allow new users to sign up" (invite-only).
   In Authentication > URL Configuration set Site URL to your app URL.
   In Authentication > Email Templates, change the Invite and Reset Password links to
   `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=invite&next=/set-password` (use `type=recovery` for reset).
2. **Hosting** (any server with Node 22, or Docker). Set the environment variables from `.env.example`. HTTPS is required (TradingView webhooks only call port 443/80).
   - Docker: see the commands at the top of `Dockerfile`. `NEXT_PUBLIC_*` values must be passed at build time.
   - Plain Node: `npm ci && npm run build`, then copy `.next/static` into `.next/standalone/.next/static` and `public` into `.next/standalone/public`, and run `node .next/standalone/server.js` (PORT=3000) behind Nginx/Caddy with HTTPS.
   - Vercel also works: import the repo and add the same variables.
3. **First admin**: in Supabase Authentication > Users, invite yourself, set a password from the email, then run
   `update public.profiles set role = 'admin' where email = 'you@yourdomain.com';`
   After that, invite the team from **Team & access** in the app.
4. **TradingView** (Premium or Ultimate plan needed for footprint data):
   - Pine Editor > paste `pine/ep_delta_reversal.pine` > Add to chart.
   - In the indicator settings, set **Webhook secret** to the same value as `TRADINGVIEW_WEBHOOK_SECRET`.
   - Turn on 2-factor authentication (TradingView requires it for webhooks).
   - Create an alert: condition = the indicator, "Any alert() function call", webhook URL =
     `https://YOUR-APP/api/webhook/tradingview`. Use a watchlist alert for the whole ASX list, or one alert per stock.
   - **Multiple timeframes:** an alert runs on the chart timeframe that was open when you created it. Create one alert per
     timeframe you want (for example 15m, 1h, 4h, Daily, Weekly): switch the chart timeframe, then create the alert again.
     The indicator sends its timeframe with every signal, and the dashboard groups them automatically
     (Signals > "All timeframes" shows which stocks fire on several timeframes at once).

## Local development

```
cp .env.example .env.local   # fill in values
npm install
npm run dev
```
