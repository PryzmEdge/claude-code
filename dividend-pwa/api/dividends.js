import { getDividends } from "./_provider.js";

export default async function handler(req, res) {
  const symbol = String(req.query.symbol || "").toUpperCase().trim();
  if (!symbol) return res.status(400).json({ error: "symbol required" });
  try {
    const data = await getDividends(symbol);
    res.setHeader("Cache-Control", "s-maxage=21600, stale-while-revalidate=43200"); // 6h
    return res.status(200).json(data);
  } catch (e) {
    return res.status(502).json({ error: String(e?.message || e) });
  }
}
