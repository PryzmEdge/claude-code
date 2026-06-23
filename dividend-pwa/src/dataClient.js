// Frontend data client. Two modes:
//   - If VITE_FINNHUB_TOKEN is set at build time, call Finnhub directly (CORS-enabled).
//     The token is then visible in the bundle — only use a free, read-only key this way.
//   - Otherwise call our same-origin serverless proxy (/api/*), which keeps keys server-side.
//
// Light localStorage caching so we stay well under free-tier rate limits.

const DIRECT_TOKEN = import.meta.env.VITE_FINNHUB_TOKEN || "";
export const DATA_MODE = DIRECT_TOKEN ? "finnhub-direct" : "proxy";

const QUOTE_TTL = 2 * 60 * 1000;    // 2 min
const NEWS_TTL = 30 * 60 * 1000;    // 30 min

async function jget(url, opts) {
  const r = await fetch(url, opts);
  if (!r.ok) {
    let detail = "";
    try { detail = (await r.json())?.error || ""; } catch { /* ignore */ }
    throw new Error(detail || `HTTP ${r.status}`);
  }
  return r.json();
}

function cacheGet(key, ttl) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const o = JSON.parse(raw);
    if (Date.now() - o.at > ttl) return null;
    return o;
  } catch { return null; }
}
function cacheSet(key, data) {
  try { localStorage.setItem(key, JSON.stringify({ at: Date.now(), data })); } catch { /* quota */ }
}

export async function getQuote(symbol, { force = false } = {}) {
  const key = `q:${symbol}`;
  if (!force) { const c = cacheGet(key, QUOTE_TTL); if (c) return { ...c.data, cachedAt: c.at }; }
  let data;
  if (DIRECT_TOKEN) {
    const d = await jget(`https://finnhub.io/api/v1/quote?symbol=${symbol}&token=${DIRECT_TOKEN}`);
    data = { symbol, price: d.c ?? null, change: d.d ?? null, changePct: d.dp ?? null, prevClose: d.pc ?? null, ts: Date.now() };
  } else {
    data = await jget(`/api/quote?symbol=${encodeURIComponent(symbol)}`);
  }
  cacheSet(key, data);
  return { ...data, cachedAt: Date.now() };
}

export async function getNews(symbol, { force = false } = {}) {
  const key = `n:${symbol}`;
  if (!force) { const c = cacheGet(key, NEWS_TTL); if (c) return { items: c.data, cachedAt: c.at }; }
  let items;
  if (DIRECT_TOKEN) {
    const to = new Date(), from = new Date(Date.now() - 14 * 864e5);
    const f = from.toISOString().slice(0, 10), t = to.toISOString().slice(0, 10);
    const arr = await jget(`https://finnhub.io/api/v1/company-news?symbol=${symbol}&from=${f}&to=${t}&token=${DIRECT_TOKEN}`);
    items = (Array.isArray(arr) ? arr : []).slice(0, 8).map((a) => ({ headline: a.headline, summary: a.summary, source: a.source, url: a.url, ts: (a.datetime || 0) * 1000 }));
  } else {
    items = await jget(`/api/news?symbol=${encodeURIComponent(symbol)}`);
  }
  cacheSet(key, items);
  return { items, cachedAt: Date.now() };
}

/* ---- Dividends (real declared dates via /api/dividends; Alpaca-backed) ---- */
export async function getDividends(symbol) {
  const key = `d:${symbol}`;
  const c = cacheGet(key, 6 * 60 * 60 * 1000); // 6h
  if (c) return c.data;
  try {
    const data = await jget(`/api/dividends?symbol=${encodeURIComponent(symbol)}`);
    cacheSet(key, data);
    return data;
  } catch {
    return { available: false, reason: "unavailable" };
  }
}

/* ---- Push alerts ---- */
const VAPID_PUBLIC = import.meta.env.VITE_VAPID_PUBLIC_KEY || "";

export function pushSupported() {
  return (
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

export async function alertStatus() {
  if (!pushSupported()) return "unsupported";
  if (Notification.permission === "denied") return "denied";
  try {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    return sub ? "on" : "off";
  } catch {
    return "off";
  }
}

export async function enableAlerts() {
  if (!pushSupported()) throw new Error("Push isn't supported here. On iPhone, add the app to your Home Screen first, then try again.");
  if (!VAPID_PUBLIC) throw new Error("VITE_VAPID_PUBLIC_KEY isn't set — see the README.");
  const perm = await Notification.requestPermission();
  if (perm !== "granted") throw new Error("Notifications weren't allowed.");
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64ToUint8(VAPID_PUBLIC) });
  }
  const r = await fetch("/api/subscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(sub) });
  if (!r.ok) throw new Error("Couldn't register for alerts on the server.");
  return "on";
}

function urlB64ToUint8(base64) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const b64 = (base64 + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(b64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}
