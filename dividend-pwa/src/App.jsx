import { useState, useEffect, useCallback } from "react";
import {
  Search, RefreshCw, Newspaper, Check, AlertTriangle, ChevronDown, Radar,
  Loader2, Calendar, ArrowUpRight, ShieldCheck, ShieldAlert, Bell, CalendarCheck
} from "lucide-react";
import { HOLDINGS, PHASES, WAVE1, GROUP_ORDER } from "./holdings.js";
import { getQuote, getNews, getDividends, DATA_MODE, enableAlerts, alertStatus } from "./dataClient.js";

const FILTERS = [
  { k: "all", label: "All" }, { k: "held", label: "Held" }, { k: "tobuy", label: "To buy" },
  { k: "watch", label: "Watch" }, { k: "A", label: "Phase A" }, { k: "B", label: "Phase B" },
  { k: "C", label: "Phase C" }, { k: "ETF", label: "ETFs" },
];

const ls = {
  get(k, fb) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch { return fb; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* quota */ } },
};

function relTime(ts) {
  if (!ts) return "";
  const s = (Date.now() - ts) / 1000;
  if (s < 60) return "just now";
  const m = s / 60; if (m < 60) return Math.floor(m) + "m ago";
  const h = m / 60; if (h < 24) return Math.floor(h) + "h ago";
  const d = h / 24; if (d < 30) return Math.floor(d) + "d ago";
  return new Date(ts).toLocaleDateString();
}
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function fmtDate(s) { if (!s) return "?"; const [, m, d] = s.split("-").map(Number); return m ? `${MON[m - 1]} ${d}` : s; }
const fmtPrice = (p) => (p == null ? "—" : "$" + Number(p).toFixed(2));
const fmtChange = (c, pct) => (c == null ? "" : `${c >= 0 ? "+" : ""}${Number(c).toFixed(2)} (${c >= 0 ? "+" : ""}${Number(pct).toFixed(2)}%)`);

export default function App() {
  const [held, setHeld] = useState(() => {
    const stored = ls.get("dt-held-v1", null);
    const base = Object.fromEntries(HOLDINGS.map((h) => [h.t, WAVE1.includes(h.t)]));
    return stored ? { ...base, ...stored } : base;
  });
  const [notes, setNotes] = useState(() => ls.get("dt-notes-v1", {}));
  const [quotes, setQuotes] = useState({});
  const [news, setNews] = useState({});
  const [divs, setDivs] = useState({});
  const [open, setOpen] = useState(null);
  const [filter, setFilter] = useState("all");
  const [q, setQ] = useState("");
  const [scan, setScan] = useState({ active: false, done: 0, total: 0 });
  const [alerts, setAlerts] = useState("off");
  const [alertMsg, setAlertMsg] = useState("");

  useEffect(() => { alertStatus().then(setAlerts).catch(() => {}); }, []);

  const toggleHeld = useCallback((t) => {
    setHeld((prev) => { const next = { ...prev, [t]: !prev[t] }; ls.set("dt-held-v1", next); return next; });
  }, []);

  const loadQuote = useCallback(async (t, force = false) => {
    setQuotes((s) => ({ ...s, [t]: { ...(s[t] || {}), loading: true, error: null } }));
    try { const d = await getQuote(t, { force }); setQuotes((s) => ({ ...s, [t]: { ...d, loading: false, error: null } })); }
    catch (e) { setQuotes((s) => ({ ...s, [t]: { ...(s[t] || {}), loading: false, error: String(e.message || e) } })); }
  }, []);

  const loadNews = useCallback(async (t, force = false) => {
    setNews((s) => ({ ...s, [t]: { ...(s[t] || {}), loading: true, error: null } }));
    try { const { items, cachedAt } = await getNews(t, { force }); setNews((s) => ({ ...s, [t]: { items, ts: cachedAt, loading: false, error: null } })); }
    catch (e) { setNews((s) => ({ ...s, [t]: { ...(s[t] || {}), loading: false, error: String(e.message || e) } })); }
  }, []);

  const loadDivs = useCallback(async (t) => {
    setDivs((s) => ({ ...s, [t]: { ...(s[t] || {}), loading: true } }));
    try { const data = await getDividends(t); setDivs((s) => ({ ...s, [t]: { data, loading: false } })); }
    catch { setDivs((s) => ({ ...s, [t]: { data: { available: false }, loading: false } })); }
  }, []);

  const onExpand = (t) => {
    const next = open === t ? null : t;
    setOpen(next);
    if (next) {
      if (!quotes[t]) loadQuote(t);
      if (!news[t]) loadNews(t);
      if (!divs[t]) loadDivs(t);
    }
  };

  const scanWatch = useCallback(async () => {
    const list = HOLDINGS.filter((h) => h.watch);
    setFilter("watch");
    setScan({ active: true, done: 0, total: list.length });
    for (let i = 0; i < list.length; i++) {
      await Promise.all([loadQuote(list[i].t, true), loadNews(list[i].t, true), loadDivs(list[i].t)]);
      setScan((s) => ({ ...s, done: i + 1 }));
    }
    setScan({ active: false, done: 0, total: 0 });
  }, [loadQuote, loadNews, loadDivs]);

  const doEnableAlerts = useCallback(async () => {
    setAlertMsg(""); setAlerts("enabling");
    try { setAlerts(await enableAlerts()); }
    catch (e) { setAlertMsg(String(e.message || e)); setAlerts(await alertStatus().catch(() => "off")); }
  }, []);

  const matchQ = (h) => {
    if (!q.trim()) return true;
    const s = q.trim().toLowerCase();
    return h.t.toLowerCase().includes(s) || h.n.toLowerCase().includes(s);
  };
  const passFilter = (h) => {
    if (filter === "all") return true;
    if (filter === "held") return held[h.t] && h.ph !== "ETF";
    if (filter === "tobuy") return !held[h.t] && h.ph !== "ETF";
    if (filter === "watch") return h.watch;
    return h.ph === filter;
  };
  const visible = HOLDINGS.filter((h) => matchQ(h) && passFilter(h));
  const heldCount = HOLDINGS.filter((h) => held[h.t] && h.ph !== "ETF").length;
  const grouped = filter === "all";

  const Card = (h) => {
    const isOpen = open === h.t;
    const ph = PHASES[h.ph];
    const Q = quotes[h.t] || {};
    const N = news[h.t] || {};
    const D = divs[h.t] || {};
    const up = Q.change != null && Q.change >= 0;
    const nx = D.data?.available ? (D.data.upcoming || D.data.latest) : null;

    return (
      <div key={h.t} className={"dt-card" + (isOpen ? " dt-open" : "")} style={{ "--spine": ph.color }}>
        <button className="dt-cardhead" onClick={() => onExpand(h.t)} aria-expanded={isOpen}>
          <span className={"dt-dot" + (held[h.t] ? " dt-dot-on" : "")} title={held[h.t] ? "Held" : "Not yet bought"}>
            {held[h.t] && <Check size={11} strokeWidth={3.5} />}
          </span>
          <span className="dt-idblock">
            <span className="dt-ticker">{h.t}</span>
            <span className="dt-name">{h.n}</span>
          </span>
          <span className="dt-headright">
            <span className="dt-right">
              <span className="dt-yield">{h.y}</span>
              {Q.price != null && (
                <span className={"dt-pricesm " + (up ? "dt-up" : "dt-down")}>
                  {fmtPrice(Q.price)} {Q.changePct != null ? `${up ? "▲" : "▼"}${Math.abs(Q.changePct).toFixed(1)}%` : ""}
                </span>
              )}
            </span>
            <ChevronDown className={"dt-chev" + (isOpen ? " dt-chev-on" : "")} size={16} />
          </span>
        </button>

        <div className="dt-tags">
          <span className="dt-badge">{h.c}</span>
          {h.ph !== "ETF" && <span className="dt-phase" style={{ color: ph.color, background: ph.color + "14" }}>{ph.label === "Monthly payer" ? "Monthly" : ph.label}</span>}
          <span className="dt-pay"><Calendar size={11} /> {h.pay}</span>
          {h.tag && <span className={"dt-tag dt-tag-" + (h.tag === "CHAL" ? "chal" : "path")}>{h.tag}</span>}
          {h.watch && <span className="dt-flag"><AlertTriangle size={11} /> watch</span>}
        </div>

        {isOpen && (
          <div className="dt-body">
            {Q.loading && !Q.price ? (
              <div className="dt-qmeta"><Loader2 size={11} className="dt-spin" style={{ verticalAlign: "-1px" }} /> loading price…</div>
            ) : Q.price != null ? (
              <>
                <div className="dt-quotebig">
                  <span className="dt-qprice">{fmtPrice(Q.price)}</span>
                  <span className={"dt-qchange " + (up ? "dt-up" : "dt-down")}>{fmtChange(Q.change, Q.changePct)}</span>
                </div>
                <div className="dt-qmeta">price · {relTime(Q.ts)} · refresh to update</div>
              </>
            ) : Q.error ? (
              <div className="dt-qmeta dt-down">price unavailable — {Q.error}</div>
            ) : null}

            {/* dividend cadence: real declared dates when available, else plan estimate */}
            {D.loading && !D.data ? (
              <div className="dt-divest"><b>Pays</b><span><Loader2 size={11} className="dt-spin" style={{ verticalAlign: "-1px" }} /> checking declared dates…</span></div>
            ) : nx ? (
              <div className="dt-divreal">
                <div>
                  <span className="dt-vtag"><CalendarCheck size={10} /> declared</span>
                  {nx.exDate && <>ex <b>{fmtDate(nx.exDate)}</b> · </>}pays <b>{fmtDate(nx.payDate)}</b>{nx.cash != null && <> · <b>${nx.cash}</b>/sh</>}
                </div>
                <div className="dt-divsub">{nx.declared ? `declared ${fmtDate(nx.declared)}` : ""}{D.data.upcoming ? "" : " · most recent (next not yet declared)"}</div>
              </div>
            ) : (
              <div className="dt-divest">
                <b>Pays&nbsp;(est)</b>
                <span>{h.pay} · {ph.months}. Plan estimate{D.data && !D.data.available ? " — live dates need Alpaca keys (see README)" : ""}. Confirm before counting on it.</span>
              </div>
            )}

            <p className="dt-note">{h.note}</p>

            <div className="dt-actions">
              <button className="dt-btn dt-btn-primary" disabled={N.loading} onClick={() => { loadNews(h.t, true); loadQuote(h.t, true); }}>
                {N.loading ? <><Loader2 size={14} className="dt-spin" /> Fetching…</> : <><RefreshCw size={14} /> Refresh news &amp; price</>}
              </button>
              <button className="dt-btn dt-btn-ghost" onClick={() => toggleHeld(h.t)}>
                {held[h.t] ? <><Check size={14} /> Held</> : "Mark as held"}
              </button>
            </div>

            <div className="dt-news">
              <div className="dt-newsmeta">
                <Newspaper size={11} style={{ verticalAlign: "-1px", marginRight: 5 }} />
                Recent news{N.ts ? ` · ${relTime(N.ts)}` : ""}
              </div>
              {N.loading && !N.items ? (
                <div className="dt-nonews"><Loader2 size={12} className="dt-spin" style={{ verticalAlign: "-2px" }} /> loading…</div>
              ) : N.error ? (
                <div className="dt-err" onClick={() => loadNews(h.t, true)}><RefreshCw size={12} /> {N.error} — tap to retry</div>
              ) : N.items && N.items.length ? (
                N.items.map((a, i) => (
                  <a key={i} className="dt-newsitem" href={a.url} target="_blank" rel="noopener noreferrer">
                    <span className="dt-newshead">{a.headline}</span>
                    <span className="dt-newssrc">
                      <span className="dt-srcname">{a.source || "source"}</span>
                      <span>· {relTime(a.ts)}</span>
                      <ArrowUpRight size={11} />
                    </span>
                  </a>
                ))
              ) : (
                <div className="dt-nonews">No recent headlines in the last 2 weeks.</div>
              )}
            </div>

            <textarea
              className="dt-notes"
              placeholder="Your notes (saved automatically)…"
              defaultValue={notes[h.t] || ""}
              onBlur={(e) => { const next = { ...notes, [h.t]: e.target.value }; setNotes(next); ls.set("dt-notes-v1", next); }}
            />
          </div>
        )}
      </div>
    );
  };

  const proxyMode = DATA_MODE === "proxy";

  return (
    <div className="dt-app">
      <header className="dt-hdr">
        <div className="dt-hdrin">
          <p className="dt-eyebrow">Weekly Dividend Ledger</p>
          <h1 className="dt-h1">Portfolio Tracker</h1>
          <div className="dt-stats">
            <span className="dt-stat"><b className="dt-bigb">{heldCount}</b><span>/42 held</span></span>
            <span className="dt-stat"><b>6</b> <span>on watch</span></span>
            <span className="dt-stat"><span>next:</span> <b>Wave 2 · Phase B</b></span>
          </div>
        </div>
      </header>

      <div className="dt-controls">
        <div className={"dt-databar" + (proxyMode ? "" : " dt-warn")}>
          {proxyMode
            ? <><ShieldCheck size={13} /> Live data via secure proxy — quotes, news &amp; declared dividend dates pulled on tap.</>
            : <><ShieldAlert size={13} /> Direct Finnhub mode — fast, but your token ships in the browser bundle. Use a free read-only key only.</>}
        </div>

        <div className={"dt-alertbar" + (alerts === "on" ? " dt-on" : "")}>
          <Bell size={14} />
          <span className="dt-altxt">
            {alerts === "on" && "Alerts on — you'll get a push when any holding declares, raises, or cuts its dividend."}
            {alerts === "off" && "Get a push when a dividend is declared, raised, or cut — watch-list names flagged."}
            {alerts === "denied" && "Notifications are blocked. Re-enable them for this site in settings, then reload."}
            {alerts === "unsupported" && "Alerts on iPhone: open in Safari → Share → Add to Home Screen, then open the app and enable."}
            {alerts === "enabling" && "Enabling alerts…"}
          </span>
          {alerts === "off" && <button className="dt-alertbtn" onClick={doEnableAlerts}><Bell size={12} /> Enable</button>}
          {alerts === "enabling" && <button className="dt-alertbtn" disabled><Loader2 size={12} className="dt-spin" /> …</button>}
        </div>
        {alertMsg && <div className="dt-databar dt-warn"><AlertTriangle size={13} /> {alertMsg}</div>}

        <div className="dt-searchrow">
          <label className="dt-search">
            <Search size={15} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search ticker or name…" />
          </label>
          <button className="dt-scan" onClick={scanWatch} disabled={scan.active}>
            {scan.active ? <><Loader2 size={14} className="dt-spin" /> {scan.done}/{scan.total}</> : <><Radar size={14} /> Scan watch</>}
          </button>
        </div>
        <div className="dt-chips">
          {FILTERS.map((f) => (
            <button key={f.k} className={"dt-chip" + (filter === f.k ? " dt-chip-on" : "")} onClick={() => setFilter(f.k)}>{f.label}</button>
          ))}
        </div>
      </div>

      <div className="dt-wrap">
        {visible.length === 0 && <div className="dt-empty">No holdings match that filter.</div>}
        {grouped
          ? GROUP_ORDER.map((g) => {
              const items = visible.filter((h) => h.ph === g);
              if (!items.length) return null;
              return (
                <div key={g}>
                  <div className="dt-grouplabel">
                    <span className="dt-gtick" style={{ background: PHASES[g].color }} />
                    {PHASES[g].label}
                    <span className="dt-gmonths">{PHASES[g].months}</span>
                  </div>
                  {items.map(Card)}
                </div>
              );
            })
          : visible.map(Card)}
        <p className="dt-foot">
          Quotes and news are live (fetched on tap, cached briefly). Dividend dates are real declared ex/pay dates when Alpaca keys are set, otherwise plan estimates from June 2026 — verify before acting. Yields and payout figures drift. Informational only, not investment advice.
        </p>
      </div>
    </div>
  );
}
