import { store } from "./_store.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  try {
    const sub = req.body && typeof req.body === "object" ? req.body : JSON.parse(req.body || "{}");
    if (!sub || !sub.endpoint) return res.status(400).json({ error: "invalid subscription" });
    await store.addSub(sub);
    return res.status(201).json({ ok: true });
  } catch (e) {
    return res.status(500).json({ error: String(e?.message || e) });
  }
}
