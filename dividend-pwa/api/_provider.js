// Server-side data provider. Reads secrets from process.env (never shipped to the browser).
// Switch with DATA_PROVIDER = "finnhub" (default) or "alpaca".
//
// NOTE: endpoint shapes were verified against provider docs in Jun 2026. If a call 401s or
// returns an unexpected shape, check the current docs — APIs drift:
//   Finnhub: https://finnhub.io/docs/api    Alpaca: https://docs.alpaca.markets

const PROVIDER = (process.env.DATA_PROVIDER || "finnhub").toLowerCase();

export async function getQuote(symbol) {
  return PROVIDER === "alpaca" ? alpacaQuote(symbol) : finnhubQuote(symbol);
}
export async function getNews(symbol) {
  return PROVIDER === "alpaca" ? alpacaNews(symbol) : finnhubNews(symbol);
}
// Dividends always use Alpaca's announcements endpoint (declared ex/pay dates) when Alpaca
// keys are present — independent of DATA_PROVIDER, since Finnhub's dividend feed is premium.
export async function getDividends(symbol) {
  return alpacaDividends(symbol);
}

/* ---------------- Finnhub (free tier) ---------------- */
async function finnhubQuote(symbol) {
  const token = need("FINNHUB_TOKEN");
  const r = await fetch(`https://finnhub.io/api/v1/quote?symbol=${symbol}&token=${token}`);
  if (!r.ok) throw new Error(`finnhub quote ${r.status}`);
  const d = await r.json();
  // {c: current, d: change, dp: %change, h, l, o, pc: prevClose}
  return { symbol, price: d.c ?? null, change: d.d ?? null, changePct: d.dp ?? null, prevClose: d.pc ?? null, ts: Date.now() };
}
async function finnhubNews(symbol) {
  const token = need("FINNHUB_TOKEN");
  const to = new Date();
  const from = new Date(Date.now() - 14 * 864e5);
  const f = from.toISOString().slice(0, 10);
  const t = to.toISOString().slice(0, 10);
  const r = await fetch(`https://finnhub.io/api/v1/company-news?symbol=${symbol}&from=${f}&to=${t}&token=${token}`);
  if (!r.ok) throw new Error(`finnhub news ${r.status}`);
  const arr = await r.json();
  return (Array.isArray(arr) ? arr : [])
    .slice(0, 8)
    .map((a) => ({ headline: a.headline, summary: a.summary, source: a.source, url: a.url, ts: (a.datetime || 0) * 1000 }));
}

/* ---------------- Alpaca (your market-data keys) ---------------- */
function alpacaHeaders() {
  return { "APCA-API-KEY-ID": need("ALPACA_KEY"), "APCA-API-SECRET-KEY": need("ALPACA_SECRET") };
}
async function alpacaQuote(symbol) {
  // snapshot = latest trade + previous daily bar, enough for price + day change. feed=iex for free tier.
  const r = await fetch(`https://data.alpaca.markets/v2/stocks/snapshots?symbols=${symbol}&feed=iex`, { headers: alpacaHeaders() });
  if (!r.ok) throw new Error(`alpaca snapshot ${r.status}`);
  const d = await r.json();
  const s = d[symbol] || d?.snapshots?.[symbol] || null;
  const price = s?.latestTrade?.p ?? s?.dailyBar?.c ?? null;
  const prev = s?.prevDailyBar?.c ?? null;
  const change = price != null && prev != null ? +(price - prev).toFixed(2) : null;
  const changePct = change != null && prev ? +((change / prev) * 100).toFixed(2) : null;
  return { symbol, price, change, changePct, prevClose: prev, ts: Date.now() };
}
async function alpacaNews(symbol) {
  const r = await fetch(`https://data.alpaca.markets/v1beta1/news?symbols=${symbol}&limit=8`, { headers: alpacaHeaders() });
  if (!r.ok) throw new Error(`alpaca news ${r.status}`);
  const d = await r.json();
  return (d.news || []).map((a) => ({ headline: a.headline, summary: a.summary, source: a.source, url: a.url, ts: Date.parse(a.created_at) }));
}

// Declared dividends via the Trading API announcements endpoint.
// Returns the most recent declaration + the next upcoming pay, with full dates.
async function alpacaDividends(symbol) {
  const key = process.env.ALPACA_KEY, secret = process.env.ALPACA_SECRET;
  if (!key || !secret) return { available: false, reason: "no_alpaca_keys" };
  const base = process.env.ALPACA_BASE || "https://api.alpaca.markets";
  const since = new Date(Date.now() - 75 * 864e5).toISOString().slice(0, 10);
  const until = new Date(Date.now() + 60 * 864e5).toISOString().slice(0, 10);
  const url = `${base}/v2/corporate_actions/announcements?ca_types=dividend&date_type=declaration_date&since=${since}&until=${until}&symbol=${symbol}`;
  const r = await fetch(url, { headers: { "APCA-API-KEY-ID": key, "APCA-API-SECRET-KEY": secret } });
  if (!r.ok) throw new Error(`alpaca announcements ${r.status}`);
  const arr = await r.json();
  const divs = (Array.isArray(arr) ? arr : [])
    .filter((a) => String(a.ca_sub_type || "").toLowerCase() === "cash")
    .map((a) => ({
      declared: a.declaration_date || null,
      exDate: a.ex_date || null,
      payDate: a.payable_date || null,
      recordDate: a.record_date || null,
      cash: a.cash != null ? Number(a.cash) : null,
    }))
    .sort((x, y) => String(y.declared || "").localeCompare(String(x.declared || "")));
  const today = new Date().toISOString().slice(0, 10);
  const upcoming =
    divs
      .filter((d) => (d.payDate || d.exDate || "") >= today)
      .sort((x, y) => String(x.exDate || "").localeCompare(String(y.exDate || "")))[0] || null;
  return { available: true, latest: divs[0] || null, upcoming, history: divs.slice(0, 6) };
}

function need(name) {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env var ${name} (set it in your host's environment settings)`);
  return v;
}
