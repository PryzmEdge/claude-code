// Portfolio data — grounded from Weekly_Dividend_Calendar_2026.md (Jun 2026).
// y = yield, ph = pay-phase, pay = estimated pay timing, watch = on the watch list,
// tag = CHAL / Path-1 exception. These are PLAN ESTIMATES; live price + news come from the API.

export const PHASES = {
  M:   { label: "Monthly payer", months: "every month · ~15th",   color: "#8F6A28" },
  A:   { label: "Phase A",       months: "Jan · Apr · Jul · Oct",  color: "#2F6F6A" },
  B:   { label: "Phase B",       months: "Feb · May · Aug · Nov",  color: "#9C5A2B" },
  C:   { label: "Phase C",       months: "Mar · Jun · Sep · Dec",  color: "#4A5578" },
  ETF: { label: "ETFs",          months: "quarterly",             color: "#5B5F59" },
};

export const HOLDINGS = [
  { t:"O",    n:"Realty Income",              y:"5.1%", c:"Aristocrat REIT",  ph:"M", pay:"~13–15th · every month",        note:"The monthly engine. REIT → ordinary income; 20% QBI deduction applies in a taxable account.", watch:false, tag:null },
  { t:"NNN",  n:"NNN REIT",                   y:"5.5%", c:"Champion REIT",    ph:"B", pay:"~14th (W2/W3)",                   note:"REIT → ordinary + QBI. Path-1 tier (non-S&P Champion).", watch:false, tag:"Path-1" },
  { t:"ENB",  n:"Enbridge",                   y:"5.5%", c:"Canada (intl)",    ph:"C", pay:"1st (W1)",                        note:"15% Canadian withholding — creditable in a taxable account.", watch:false, tag:null },
  { t:"CNQ",  n:"Canadian Natural Resources", y:"5.0%", c:"Canada (intl)",    ph:"A", pay:"~5–7th (W1)",                     note:"15% Canadian withholding.", watch:false, tag:null },
  { t:"KMB",  n:"Kimberly-Clark",             y:"5.0%", c:"King",             ph:"A", pay:"~2nd (W1)",                       note:"Payout ~98% — stretched. Also absorbing Kenvue (KVUE) — integration to watch.", watch:true, tag:null },
  { t:"HRL",  n:"Hormel Foods",               y:"4.9%", c:"King",             ph:"B", pay:"~15–17th (W3)",                   note:"Payout stretched (GAAP ~137% on one-times; cash-covered ~75–86%). Growth stalled ~1.7%.", watch:true, tag:null },
  { t:"TROW", n:"T. Rowe Price",              y:"4.8%", c:"Aristocrat",       ph:"C", pay:"~27–30th (W4/W5)",                note:"Qualified dividends.", watch:false, tag:null },
  { t:"FRT",  n:"Federal Realty",             y:"4.3%", c:"King REIT",        ph:"A", pay:"15th (W3)",                       note:"REIT → ordinary + QBI.", watch:false, tag:null },
  { t:"SON",  n:"Sonoco Products",            y:"4.1%", c:"Aristocrat",       ph:"C", pay:"10th (W2)",                       note:"Qualified.", watch:false, tag:null },
  { t:"ESS",  n:"Essex Property Trust",       y:"4.0%", c:"Aristocrat REIT",  ph:"A", pay:"15th (W3)",                       note:"REIT → ordinary + QBI.", watch:false, tag:null },
  { t:"SJM",  n:"J.M. Smucker",               y:"4.0%", c:"Aristocrat",       ph:"C", pay:"1st (W1)",                        note:"GAAP payout ~100% (cash ~73%) — watch.", watch:true, tag:null },
  { t:"NWN",  n:"Northwest Natural",          y:"4.0%", c:"King",             ph:"B", pay:"~14th (W2/W3)",                   note:"Qualified.", watch:false, tag:null },
  { t:"BKH",  n:"Black Hills",                y:"3.9%", c:"King",             ph:"C", pay:"1st (W1)",                        note:"Qualified.", watch:false, tag:null },
  { t:"PEP",  n:"PepsiCo",                    y:"3.8%", c:"King",             ph:"C", pay:"~30th (W5) + Jan 6",              note:"Payout ~88% — watch.", watch:true, tag:null },
  { t:"CTBI", n:"Community Trust Bancorp",    y:"3.5%", c:"Champion",         ph:"A", pay:"1st (W1)",                        note:"~44yr streak, payout ~40%. KY bank. Path-1.", watch:false, tag:"Path-1" },
  { t:"TMP",  n:"Tompkins Financial",         y:"3.5%", c:"Champion",         ph:"B", pay:"~15th (W3); Feb ~22",            note:"~38yr streak, payout ~22–25%. NY bank. Path-1.", watch:false, tag:"Path-1" },
  { t:"TGT",  n:"Target",                     y:"3.5%", c:"King",             ph:"C", pay:"1st (W1)",                        note:"54yr streak, payout ~60% (safe). Only retailer in the book.", watch:false, tag:null },
  { t:"ABBV", n:"AbbVie",                     y:"3.1%", c:"King",             ph:"B", pay:"~15–17th (W3)",                   note:"Qualified (GAAP payout distorted; adjusted ~49%).", watch:false, tag:null },
  { t:"SCL",  n:"Stepan",                     y:"3.1%", c:"King",             ph:"C", pay:"~13–15th (W2/W3)",                note:"58yr King in an earnings trough (Q1’26 net loss, restructuring). Cash dividend covered but thin — monitor FCF quarterly.", watch:true, tag:null },
  { t:"ED",   n:"Consolidated Edison",        y:"3.3%", c:"King",             ph:"C", pay:"15th (W3)",                       note:"Qualified.", watch:false, tag:null },
  { t:"FTS",  n:"Fortis",                     y:"3.2%", c:"Canada (intl)",    ph:"C", pay:"1st (W1)",                        note:"15% Canadian withholding.", watch:false, tag:null },
  { t:"ADP",  n:"Automatic Data Processing",  y:"3.1%", c:"King",             ph:"A", pay:"1st (W1)",                        note:"Qualified.", watch:false, tag:null },
  { t:"ORI",  n:"Old Republic Intl",          y:"3.3% +Jan", c:"Champion",    ph:"C", pay:"~15–19th (W3) + Jan ~14 special", note:"Path-1. Pays a January special on top of the regular.", watch:false, tag:"Path-1" },
  { t:"RLI",  n:"RLI Corp",                   y:"~1% +Dec", c:"King",         ph:"C", pay:"~19th (W3) + Dec special",       note:"50yr King. The December special is the income (~4.5% all-in) — variable/discretionary.", watch:false, tag:null },
  { t:"SYY",  n:"Sysco",                      y:"2.8%", c:"King",             ph:"A", pay:"~23–24th (W4)",                   note:"Phase A W4 anchor — all four A months.", watch:false, tag:null },
  { t:"CBSH", n:"Commerce Bancshares",        y:"2.1%", c:"King",             ph:"C", pay:"~24th (W4)",                      note:"Phase C W4 anchor — all four C months.", watch:false, tag:null },
  { t:"FAST", n:"Fastenal",                   y:"2.0%", c:"King-adjacent",    ph:"B", pay:"~22–26th (W4) · incl. NOV",     note:"The November plug + all Phase B W4. Path-1.", watch:false, tag:"Path-1" },
  { t:"DCI",  n:"Donaldson",                  y:"1.4%", c:"Aristocrat",       ph:"B", pay:"~27th (W4)",                      note:"Reinforces Aug/Dec W4.", watch:false, tag:null },
  { t:"CWT",  n:"California Water Service",    y:"2.7%", c:"King",             ph:"B", pay:"~20–22nd (W3/W4)",                note:"May/Nov late-month water King.", watch:false, tag:null },
  { t:"JKHY", n:"Jack Henry & Associates",    y:"1.7%", c:"King-adjacent",    ph:"C", pay:"~22–26th (W4)",                   note:"Sep/Dec W4 reinforcement. Path-1.", watch:false, tag:"Path-1" },
  { t:"RPM",  n:"RPM International",           y:"2.1%", c:"King",             ph:"A", pay:"30th (W5)",                       note:"Phase A end-of-month.", watch:false, tag:null },
  { t:"MZTI", n:"Marzetti (ex-LANC)",         y:"2.1%", c:"King",             ph:"C", pay:"~30–31st (W5)",                   note:"Phase C end-of-month. Formerly Lancaster Colony.", watch:false, tag:null },
  { t:"ABM",  n:"ABM Industries",             y:"2.5%", c:"King",             ph:"B", pay:"~2–4th (W1)",                     note:"Phase B W1.", watch:false, tag:null },
  { t:"APD",  n:"Air Products & Chemicals",   y:"2.6%", c:"King",             ph:"B", pay:"~9–12th (W2)",                    note:"Phase B W2.", watch:false, tag:null },
  { t:"MDT",  n:"Medtronic",                  y:"2.9%", c:"Aristocrat",       ph:"A", pay:"~16–17th (W3)",                   note:"Phase A W3 depth.", watch:false, tag:null },
  { t:"ITW",  n:"Illinois Tool Works",        y:"2.5%", c:"King",             ph:"A", pay:"~9–10th (W2)",                    note:"Tightens the Phase A 8–12 seam (covers Apr/Jul).", watch:false, tag:null },
  { t:"VICI", n:"VICI Properties",            y:"6.5%", c:"Challenger REIT",  ph:"A", pay:"~8–9th (W2)",                     note:"Seam #1 fill (Jan/Oct). 7-yr streak — fails the 25-yr gate; admitted for seam + yield. Gaming sector; payout ~66% AFFO.", watch:true, tag:"CHAL" },
  { t:"XOM",  n:"ExxonMobil",                 y:"2.8%", c:"Aristocrat",       ph:"C", pay:"10th (W2)",                       note:"Phase C W2.", watch:false, tag:null },
  { t:"CINF", n:"Cincinnati Financial",       y:"2.3%", c:"King",             ph:"A", pay:"15th (W3)",                       note:"Phase A W3 depth.", watch:false, tag:null },
  { t:"AFL",  n:"Aflac",                      y:"2.2%", c:"Aristocrat",       ph:"C", pay:"1st (W1)",                        note:"Phase C W1 depth.", watch:false, tag:null },
  { t:"PG",   n:"Procter & Gamble",           y:"3.0%", c:"King",             ph:"B", pay:"~15–17th (W3)",                   note:"Phase B W3 staple.", watch:false, tag:null },
  { t:"JNJ",  n:"Johnson & Johnson",          y:"2.3%", c:"King",             ph:"C", pay:"~9–10th (W2)",                    note:"Phase C W2 depth.", watch:false, tag:null },
  { t:"SCHD", n:"Schwab US Dividend Equity ETF",  y:"3.3%", c:"ETF · Schwab Roth", ph:"ETF", pay:"Quarterly (Mar/Jun/Sep/Dec)", note:"Dividend-quality value ETF (~100 stocks). Held in the Roth so the ~3.3% dividend compounds tax-free.", watch:false, tag:null },
  { t:"VTI",  n:"Vanguard Total Stock Market ETF", y:"1.1%", c:"ETF · Robinhood", ph:"ETF", pay:"Quarterly", note:"Total US market (~3,500 stocks), growth core. Low yield, tax-efficient for the taxable account.", watch:false, tag:null },
];

// Wave 1 = the 13 names already bought (Jun 2026).
export const WAVE1 = ["O","VICI","CNQ","KMB","FRT","ESS","CTBI","ADP","MDT","SYY","ITW","CINF","RPM"];
export const GROUP_ORDER = ["M","A","B","C","ETF"];
