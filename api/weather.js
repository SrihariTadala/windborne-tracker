// api/weather.js
export default async function handler(req, res) {
  const { lat, lon } = req.query;

  const latNum = Number(lat);
  const lonNum = Number(lon);
  if (!Number.isFinite(latNum) || !Number.isFinite(lonNum)) {
    return res.status(400).json({ error: "bad lat/lon" });
  }

  const url = `https://api.open-meteo.com/v1/forecast?latitude=${latNum}&longitude=${lonNum}&current_weather=true&timezone=UTC`;

  try {
    const r = await fetch(url, { headers: { accept: "application/json" } });
    const text = await r.text();
    try {
      const json = JSON.parse(text);
      res.setHeader("Cache-Control", "s-maxage=300, stale-while-revalidate=600");
      return res.status(200).json(json);
    } catch {
      return res.status(200).json({ _corrupt: true, raw: text });
    }
  } catch (e) {
    return res.status(200).json({ _fetch_error: true, message: String(e) });
  }
}
