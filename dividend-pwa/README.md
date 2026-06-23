# Weekly Dividend Tracker — PWA

An installable phone app for your 52-week dividend portfolio: every holding with its profile, **live price + day change**, **recent news**, **real declared dividend dates**, and **push alerts** when a dividend is declared, raised, or cut. Companion to `Weekly_Dividend_Calendar_2026.md`.

Complete, runnable project — scaffolded in a no-network sandbox, so it has **not been installed or deployed**. That's the part for you (or your Claude Code agent) to finish.

---

## What's live vs. estimated

| Layer | Source | Status |
|---|---|---|
| Price + day change | Finnhub or Alpaca, on tap | ✅ live (cached 2 min) |
| Recent news | Finnhub `/company-news` or Alpaca `/v1beta1/news` | ✅ live (cached 30 min) |
| **Dividend ex/pay dates** | **Alpaca announcements** (when Alpaca keys set) | ✅ **real declared dates** — else plan estimate |
| **Push alerts** | cron → Alpaca announcements → Web Push | ✅ declared / raised / **cut** |
| Held check-off + notes | device `localStorage` | persists locally |

If Alpaca keys aren't set, dividend dates gracefully fall back to the June-2026 plan estimates, clearly labelled.

---

## Setup — 3 layers, add what you want

### Layer 1 — Quotes & news (required, ~5 min)
Pick ONE mode:

**A. Secure proxy (recommended)** — keys stay server-side.
```bash
npm install
cp .env.example .env          # set DATA_PROVIDER + FINNHUB_TOKEN  (or use Alpaca, below)
npx vercel dev                # serves the app AND /api functions locally
```
Deploy: push to GitHub → import at vercel.com (auto-detects Vite), or `npx vercel`. Put the env vars in **Vercel → Settings → Environment Variables**.

> `npm run dev` (plain Vite) serves the UI but not `/api`. Use `vercel dev` for the proxy, or Mode B for pure `npm run dev`.

**B. Direct Finnhub (fastest, no functions)** — deploy `dist/` to any static host.
```bash
npm install
echo "VITE_FINNHUB_TOKEN=your_free_finnhub_key" > .env
npm run dev                   # fully works
npm run build                 # deploy dist/ anywhere
```
Trade-off: the token ships in the public bundle. Free read-only key only.

### Layer 2 — Real dividend dates (optional, ~3 min)
Adds declared **ex / pay / amount** per stock and powers the alerts.

1. In the Alpaca dashboard, generate a **paper** API key pair (Paper Trading → API Keys). Paper keys return the same corporate-actions data but can only ever touch a fake account — no real-money risk.
2. Set `ALPACA_KEY`, `ALPACA_SECRET`, and keep `ALPACA_BASE=https://paper-api.alpaca.markets`.
3. Redeploy (or restart `vercel dev`). Cards now show a green **declared** dividend line.

Works independently of which quotes/news provider you chose. Uses the `/api/dividends` route → Alpaca `/v2/corporate_actions/announcements`.

### Layer 3 — Push alerts (optional, ~10 min)
Pings your phone when any holding declares / raises / **cuts**. Needs Layer 2 (Alpaca keys) plus three things: VAPID keys, a tiny KV store, and the cron (already wired in `vercel.json`).

1. **VAPID keys** — run once:
   ```bash
   npx web-push generate-vapid-keys
   ```
   Set `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT=mailto:you@…`, and **also** `VITE_VAPID_PUBLIC_KEY` = the same public key (the browser needs it).
2. **Storage** — create a free Upstash Redis DB (console.upstash.com → REST). Set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`. (Vercel KV works too — same REST shape.)
3. **Cron secret** — set `CRON_SECRET` to any random string. Vercel Cron sends it automatically; the endpoint rejects anything else.
4. Redeploy. In the app, tap **Enable** on the alerts bar and allow notifications.

**The first cron run only records baselines — no notifications.** After that, any change pushes an alert. To seed/test on demand:
```bash
curl -H "Authorization: Bearer $CRON_SECRET" https://YOUR-APP.vercel.app/api/cron-check
```

Cron runs **daily** (`0 14 * * *`) — fine for the free tier and for quarterly dividends. Bump the frequency in `vercel.json` on a paid plan if you want.

---

## Environment variables

| Var | Layer | Runs | Notes |
|---|---|---|---|
| `DATA_PROVIDER` | 1 | server | `finnhub` (default) or `alpaca` |
| `FINNHUB_TOKEN` | 1 | server | when provider = finnhub |
| `VITE_FINNHUB_TOKEN` | 1 (Mode B) | **browser** | direct mode; ships in bundle |
| `ALPACA_KEY` / `ALPACA_SECRET` | 2 | server | **paper** keys recommended |
| `ALPACA_BASE` | 2 | server | `https://paper-api.alpaca.markets` (paper) or `https://api.alpaca.markets` (live) |
| `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` / `VAPID_SUBJECT` | 3 | server | `npx web-push generate-vapid-keys` |
| `VITE_VAPID_PUBLIC_KEY` | 3 | **browser** | same value as `VAPID_PUBLIC_KEY` |
| `UPSTASH_REDIS_REST_URL` / `_TOKEN` | 3 | server | subscriptions + last-seen state |
| `CRON_SECRET` | 3 | server | guards `/api/cron-check` |

---

## Architecture

```
Browser (PWA)                          Vercel
┌──────────────┐   /api/quote,news,dividends   ┌─────────────────────┐
│ App.jsx      │ ───────────────────────────▶  │ serverless functions │ ─▶ Finnhub / Alpaca
│ dataClient   │                               │ (_provider.js)       │
│ sw.js (push) │ ◀──── Web Push ─────────────  │ cron-check (daily)   │ ─▶ Alpaca announcements
└──────────────┘                               │   └ _store (Upstash) │
   localStorage                                │   └ _push (VAPID)     │
   (held, notes, cache)                        └─────────────────────┘
```
Why the proxy: a browser can't safely hold a key (anything in the bundle is public). The functions hold keys server-side; the browser calls same-origin. `dataClient.js` auto-detects proxy vs direct mode — no code change to switch.

---

## Install on your iPhone

Open the deployed URL in **Safari** → Share → **Add to Home Screen**. Launches full-screen, remembers your data, works offline for last-loaded content. **Push alerts require the installed (home-screen) app** on iOS 16.4+ — they won't work in a browser tab.

---

## Notes & what to verify

- **Endpoints verified Jun 2026.** If a call 401s or returns an odd shape, check current docs — APIs drift. Adapters in `api/_provider.js` are commented for this.
- **`cron-check.js` imports the ticker list** from `../src/holdings.js`. Vercel bundles this fine; if your build complains, copy the ticker array into the function.
- **Alpaca announcements** sometimes lag a declaration by a trading day and may not list far-future dividends — so "next not yet declared" falls back to the plan estimate. Expected.
- **Hobby cron = once/day.** That's plenty for quarterly dividends.

## Guardrails

- **Keep this separate from PryzmEdge.** Personal read-only tool — not in the trading repo or its DB.
- **Use Alpaca paper keys** (or read-only). Never put live execution-capable credentials here.

---

## File map

```
dividend-pwa/
├─ index.html · vite.config.js · vercel.json (rewrite + cron) · .env.example
├─ api/
│  ├─ _provider.js   Finnhub + Alpaca adapters (quote / news / dividends)
│  ├─ quote.js · news.js · dividends.js     read endpoints
│  ├─ subscribe.js   stores a push subscription
│  ├─ cron-check.js  daily: detect dividend changes → push
│  ├─ _store.js      Upstash Redis KV
│  └─ _push.js       Web Push (VAPID)
├─ src/
│  ├─ App.jsx · main.jsx · styles.css
│  ├─ holdings.js    the 44-name dataset (edit here)
│  └─ dataClient.js  proxy-or-direct fetch, cache, push subscribe
└─ public/  sw.js (offline + push) · manifest.webmanifest · icons
```

Install, set the keys for whichever layers you want, deploy, and add it to your home screen.
