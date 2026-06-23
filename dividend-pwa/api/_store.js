// Tiny KV layer for push subscriptions + per-ticker "last seen dividend" state.
// Default backend: Upstash Redis (REST) — serverless-friendly, generous free tier.
// Set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN (Upstash console).
// Swap-friendly: Vercel KV exposes the same REST shape; or replace redis() below.

async function redis(command) {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new Error("Missing UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN");
  const r = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(command),
  });
  if (!r.ok) throw new Error(`redis ${r.status}`);
  return (await r.json()).result;
}

export const store = {
  // push subscriptions live in a Redis SET (auto-dedupes identical subs)
  addSub: (sub) => redis(["SADD", "dt:subs", JSON.stringify(sub)]),
  remSub: (sub) => redis(["SREM", "dt:subs", JSON.stringify(sub)]),
  allSubs: async () => {
    const arr = await redis(["SMEMBERS", "dt:subs"]);
    return (arr || [])
      .map((s) => {
        try { return JSON.parse(s); } catch { return null; }
      })
      .filter(Boolean);
  },
  // last-seen dividend signature per ticker, e.g. "2026-06-03|0.2635"
  getSeen: (t) => redis(["GET", `dt:seen:${t}`]),
  setSeen: (t, sig) => redis(["SET", `dt:seen:${t}`, sig]),
};
