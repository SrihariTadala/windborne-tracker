// api/windborne.js
// Same-origin proxy so the browser doesn't block CORS in production.
export default async function handler(req, res) {
  const { h } = req.query; // "00".."23"
  if (!/^\d{2}$/.test(h)) {
    return res.status(400).json({ error: "bad hour format; expected 00..23" });
  }

  const url = `https://a.windbornesystems.com/treasure/${h}.json`;
  try {
    const r = await fetch(url, { headers: { accept: "application/json" } });
    const text = await r.text(); // files can be malformed
    try {
      const json = JSON.parse(text);
      res.setHeader("Cache-Control", "s-maxage=120, stale-while-revalidate=300");
      return res.status(200).json(json);
    } catch {
      // surface corruption but keep 200 so the UI can handle it gracefully
      return res.status(200).json({ _corrupt: true, raw: text });
    }
  } catch (e) {
    return res.status(200).json({ _fetch_error: true, message: String(e) });
  }
}
