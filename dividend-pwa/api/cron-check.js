import { getDividends } from "./_provider.js";
import { store } from "./_store.js";
import { sendPush } from "./_push.js";
import { HOLDINGS } from "../src/holdings.js";

// Runs on a schedule (see vercel.json crons). For each stock it pulls the latest
// declared dividend, compares to the last-seen signature, and pushes an alert on any
// change (new declaration, raise, or cut). The FIRST run only records baselines — no
// notification storm. Watch-list names are flagged in the message.

export default async function handler(req, res) {
  // Only allow Vercel Cron (or a manual call with the secret) to trigger this.
  if (process.env.CRON_SECRET && req.headers["authorization"] !== `Bearer ${process.env.CRON_SECRET}`) {
    return res.status(401).json({ error: "unauthorized" });
  }

  const stocks = HOLDINGS.filter((h) => h.ph !== "ETF");
  const changes = [];

  for (const h of stocks) {
    try {
      const d = await getDividends(h.t);
      if (!d.available || !d.latest) continue;
      const sig = `${d.latest.declared}|${d.latest.cash}`;
      const prev = await store.getSeen(h.t);
      if (prev === sig) continue; // nothing new

      let kind = "declared";
      if (prev) {
        const prevCash = parseFloat(String(prev).split("|")[1]);
        if (!isNaN(prevCash) && d.latest.cash != null) {
          if (d.latest.cash > prevCash) kind = "raised";
          else if (d.latest.cash < prevCash) kind = "cut";
        }
      }
      await store.setSeen(h.t, sig);
      if (prev) changes.push({ t: h.t, watch: !!h.watch, kind, ...d.latest }); // skip notify on first baseline
    } catch {
      /* skip this ticker on error; try again next run */
    }
  }

  let pushed = 0;
  if (changes.length) {
    const subs = await store.allSubs();
    for (const ch of changes) {
      const title =
        ch.kind === "cut"
          ? `\u26A0\uFE0F ${ch.t} dividend CUT`
          : ch.kind === "raised"
          ? `${ch.t} raised its dividend`
          : `${ch.t} declared a dividend`;
      const body = `$${ch.cash}/sh \u00B7 ex ${ch.exDate || "?"} \u00B7 pays ${ch.payDate || "?"}${ch.watch ? " \u00B7 watch-list" : ""}`;
      await Promise.all(
        subs.map((s) =>
          sendPush(s, { title, body, tag: `div-${ch.t}`, url: "/" }).catch((err) => {
            if (err?.statusCode === 404 || err?.statusCode === 410) return store.remSub(s); // dead sub
          })
        )
      );
      pushed += subs.length;
    }
  }

  return res.status(200).json({ checked: stocks.length, changes: changes.length, pushed });
}
