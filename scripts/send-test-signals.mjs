// Sends sample delta-reversal alerts to the webhook, exactly as TradingView would.
// Usage: npm run seed            (uses .env.local, posts to http://localhost:3000)
//        APP_URL=https://staging.example.com npm run seed
// Remove the test rows later in Supabase SQL editor:  delete from signals where exchange = 'TEST' or rule = 'TEST DATA';

const appUrl = (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
const secret = process.env.TRADINGVIEW_WEBHOOK_SECRET;
if (!secret) {
  console.error("TRADINGVIEW_WEBHOOK_SECRET is not set. Put it in .env.local.");
  process.exit(1);
}

const MIN = 60_000;
const tfMinutes = { "15": 15, "60": 60, "240": 240, D: 1440, W: 10080 };

// ticker, close, base volume, timeframes it fires on
// Fake symbols on a fake "TEST" exchange so test rows can never be mistaken for real ASX data.
const STOCKS = [
  ["DEMO1", 2.84, 4_000_000, ["15", "60", "240", "D"]],
  ["DEMO2", 17.42, 900_000, ["60", "D", "W"]],
  ["DEMO3", 112.75, 200_000, ["15", "60", "D"]],
  ["DEMO4", 168.3, 120_000, ["D"]],
  ["DEMO5", 10.12, 1_500_000, ["240", "D"]],
  ["DEMO6", 248.9, 90_000, ["15"]],
  ["DEMO7", 19.05, 2_500_000, ["60", "240"]],
  ["DEMO8", 64.2, 300_000, ["D", "W"]],
  ["DEMO9", 45.1, 3_000_000, ["15", "60"]],
  ["DEMO10", 151.4, 600_000, ["W"]],
];

let seed = 7;
const rand = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);

function barTime(tf) {
  const step = tfMinutes[tf] * MIN;
  return Math.floor((Date.now() - step) / step) * step; // last closed candle
}

const payloads = [];
for (const [ticker, close, base, tfs] of STOCKS) {
  for (const tf of tfs) {
    const scale = base * (tfMinutes[tf] / 1440) ** 0.6;
    const prevSell = Math.round(scale * (0.9 + rand()));
    const prevBuy = Math.round(prevSell * (0.4 + rand() * 0.4));
    const prevDelta = prevBuy - prevSell;
    const ratio = 1.5 + rand() * 2.5;
    const delta = Math.round(-prevDelta * ratio);
    const sell = Math.round(scale * (0.5 + rand() * 0.5));
    const buy = sell + delta;
    payloads.push({
      secret, exchange: "TEST", ticker, tf, time: barTime(tf), close,
      prev_buy: prevBuy, prev_sell: prevSell, prev_delta: prevDelta,
      buy, sell, delta, ratio: Number((delta / Math.abs(prevDelta)).toFixed(4)), rule: "TEST DATA",
    });
  }
}

let ok = 0;
for (const p of payloads) {
  const res = await fetch(`${appUrl}/api/webhook/tradingview`, { method: "POST", body: JSON.stringify(p) });
  const text = await res.text();
  if (res.ok) ok++;
  else console.error(`${p.ticker} ${p.tf}: HTTP ${res.status} ${text}`);
}
console.log(`Sent ${payloads.length} test signals to ${appUrl}, ${ok} accepted.`);
process.exit(ok === payloads.length ? 0 : 1);
