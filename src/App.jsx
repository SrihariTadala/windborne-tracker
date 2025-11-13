// App.jsx
import { useEffect, useMemo, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Polyline,
  CircleMarker,
  Popup,
  useMap,
} from "react-leaflet";
import "./App.css";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

/* ========================== Config ========================== */
const REFRESH_MS = 5 * 60 * 1000; // auto-refresh every 5 minutes

/* ======================== Utilities ========================= */
const isLocalhost = ["localhost", "127.0.0.1"].includes(window.location.hostname);
const windUrl = (hh) => {
  const H = String(hh).padStart(2, "0");
  return isLocalhost
    ? `https://corsproxy.io/?https://a.windbornesystems.com/treasure/${H}.json`
    : `/api/windborne?h=${H}`;
};

// tolerant fetch (handles HTTP != 200 and bad JSON)
async function safeFetchJSON(url) {
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    try {
      return JSON.parse(text);
    } catch {
      console.warn("Malformed JSON at", url);
      return null;
    }
  } catch (err) {
    console.warn("Fetch failed for", url, err);
    return null;
  }
}

// parse a single item from any hour file into a normalized point
function parseBalloonEntry(item, hoursAgo, index = 0) {
  try {
    let lat, lon, alt, id, speed, heading, ts;

    if (Array.isArray(item)) {
      if (item.length < 2) return null;
      lat = Number(item[0]);
      lon = Number(item[1]);
      alt = Number(item[2] ?? 0);
      if (alt > 0 && alt <= 50) alt *= 1000; // km → m
      id = `WB-${String(index).padStart(3, "0")}`;
      speed = null;
      heading = null;
      ts = item[3] ? new Date(item[3]).toISOString() : null;
    } else if (item && typeof item === "object") {
      lat = Number(item.lat ?? item.latitude ?? item.y ?? item.position?.[0]);
      lon = Number(item.lon ?? item.lng ?? item.longitude ?? item.x ?? item.position?.[1]);
      alt = Number(item.alt ?? item.altitude ?? item.height ?? item.position?.[2] ?? 0);
      if (alt > 0 && alt <= 50) alt *= 1000;
      id =
        item.id ??
        item.balloon_id ??
        item.flight_id ??
        `WB-${String(index).padStart(3, "0")}`;
      speed = Number(item.speed ?? item.velocity ?? item.spd ?? 0) || null;
      heading = Number(item.heading ?? item.direction ?? item.bearing ?? 0) || null;
      const tsRaw = item.ts ?? item.timestamp ?? item.time;
      ts =
        typeof tsRaw === "string" || typeof tsRaw === "number"
          ? new Date(tsRaw).toISOString()
          : null;
    } else {
      return null;
    }

    // coord validation
    const hasLat = lat !== null && lat !== undefined;
    const hasLon = lon !== null && lon !== undefined;
    if (!hasLat || !hasLon || !isFinite(lat) || !isFinite(lon)) return null;
    if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;

    return { id, lat, lon, alt, speed, heading, ts, hoursAgo, raw: item };
  } catch {
    return null;
  }
}

// color scale by altitude (meters)
function colorByAlt(alt) {
  const m = Number(alt ?? 0);
  const km = m / 1000;
  if (km < 2) return "#0ea5e9";
  if (km < 6) return "#10b981";
  if (km < 10) return "#f59e0b";
  return "#ef4444";
}

/* =================== Anti-meridian & cleanup =================== */
const toRad = (d) => (d * Math.PI) / 180;
const haversineKm = (a, b) => {
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const c =
    2 *
    Math.asin(
      Math.sqrt(
        Math.sin(dLat / 2) ** 2 +
          Math.cos(toRad(a.lat)) *
            Math.cos(toRad(b.lat)) *
            Math.sin(dLon / 2) ** 2
      )
    );
  return R * c;
};
const normLon = (lon) => {
  let x = lon;
  while (x < -180) x += 360;
  while (x > 180) x -= 360;
  return x;
};

// Split a balloon's track into polyline segments, breaking on big jumps or anti-meridian wraps
function buildSegments(points, maxStepKm = 400) {
  if (!points?.length) return [];
  const out = [];
  let seg = [];

  for (let i = 0; i < points.length; i++) {
    const p = { lat: points[i].lat, lon: normLon(points[i].lon) };
    if (i === 0) {
      seg.push([p.lat, p.lon]);
      continue;
    }
    const prev = { lat: points[i - 1].lat, lon: normLon(points[i - 1].lon) };
    const dLon = Math.abs(p.lon - prev.lon);
    const jumpKm = haversineKm(prev, p);

    if (dLon > 180 || jumpKm > maxStepKm) {
      if (seg.length > 1) out.push(seg);
      seg = [[p.lat, p.lon]];
    } else {
      seg.push([p.lat, p.lon]);
    }
  }
  if (seg.length > 1) out.push(seg);
  return out;
}

/* ==================== Downsampling helper ==================== */
function sampleEvery(points, step = 2) {
  if (points.length <= 2 || step <= 1) return points;
  const out = [];
  for (let i = 0; i < points.length; i += step) out.push(points[i]);
  if (out[out.length - 1] !== points[points.length - 1]) {
    out.push(points[points.length - 1]);
  }
  return out;
}

/* ========================= Map helper ======================== */
function FitToData({ positionsLatLon }) {
  const map = useMap();
  useEffect(() => {
    if (!positionsLatLon?.length) return;
    const bounds = L.latLngBounds(positionsLatLon);
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [40, 40] });
    }
  }, [positionsLatLon, map]);
  return null;
}

/* ======================= Marker helpers ======================= */
function toLeafletLatLng(p) {
  return [p.lat, p.lon];
}

function markerRadius(speed) {
  if (!speed || !isFinite(speed)) return 4;
  if (speed < 10) return 4;
  if (speed < 30) return 6;
  if (speed < 60) return 8;
  return 10;
}

/* ======================= Main component ====================== */
export default function App() {
  const [hours, setHours] = useState(12);
  const [loading, setLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [tracks, setTracks] = useState(new Map());
  const [allPointsCount, setAllPointsCount] = useState(0);

  // Surface weather per balloon (by id)
  const [weatherById, setWeatherById] = useState(() => new Map());
  // optional: simple status string if you ever want UI feedback
  const [weatherStatus, setWeatherStatus] = useState("idle");

  async function loadData(h = hours) {
    setLoading(true);
    try {
      const hoursIdx = Array.from(
        { length: Math.min(24, Math.max(1, h)) },
        (_, i) => i
      );
      const urls = hoursIdx.map((hh) => windUrl(hh));
      const docs = await Promise.all(urls.map((u) => safeFetchJSON(u)));

      const points = [];
      docs.forEach((doc, hh) => {
        if (!doc) return;
        const arr =
          Array.isArray(doc?.flights)
            ? doc.flights
            : Array.isArray(doc)
            ? doc
            : Array.isArray(doc?.data)
            ? doc.data
            : [];
        arr.forEach((item, idx) => {
          const p = parseBalloonEntry(item, hh, idx);
          if (p) points.push(p);
        });
      });

      const grouped = new Map();
      for (const p of points) {
        if (!grouped.has(p.id)) grouped.set(p.id, []);
        grouped.get(p.id).push(p);
      }

      const sortByTime = (a, b) => {
        if (!a.ts && !b.ts) return 0;
        if (!a.ts) return 1;
        if (!b.ts) return -1;
        return a.ts < b.ts ? -1 : 1;
      };
      for (const arr of grouped.values()) arr.sort(sortByTime);

      const idMap = new Map();
      for (const [id, arr] of grouped.entries()) {
        const last = arr[arr.length - 1];
        if (last?.hoursAgo === 0) {
          idMap.set(`${last.lat.toFixed(3)},${last.lon.toFixed(3)}`, id);
        }
      }
      for (const [id, arr] of [...grouped.entries()]) {
        if (/^WB-/.test(id)) {
          const last = arr[arr.length - 1];
          if (last) {
            const key = `${last.lat.toFixed(3)},${last.lon.toFixed(3)}`;
            if (idMap.has(key)) {
              const newId = idMap.get(key);
              if (!grouped.has(newId)) grouped.set(newId, []);
              grouped.get(newId).push(...arr);
              grouped.delete(id);
            }
          }
        }
      }
      for (const arr of grouped.values()) arr.sort(sortByTime);

      setTracks(grouped);
      setAllPointsCount(points.length);
      setLastUpdated(new Date());
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData(hours);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hours]);

  useEffect(() => {
    const t = setInterval(() => loadData(hours), REFRESH_MS);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hours]);

  const currentPositions = useMemo(() => {
    const list = [];
    for (const [id, arr] of tracks.entries()) {
      if (!arr.length) continue;
      const last = arr[arr.length - 1];
      list.push({ id, ...last });
    }
    return list;
  }, [tracks]);

  // === NEW: fetch surface weather from Open-Meteo for current balloon positions ===
// === Fetch surface weather from Open-Meteo for current balloon positions ===
useEffect(() => {
  if (!currentPositions.length) {
    setWeatherById(new Map());
    setWeatherStatus("idle");
    return;
  }

  let cancelled = false;

  async function loadWeather() {
    setWeatherStatus("loading");
    const map = new Map();

    // Call Open-Meteo once per balloon. For this challenge, that's fine.
    await Promise.all(
      currentPositions.map(async (p) => {
        if (p.lat == null || p.lon == null) return;

        const url = `https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lon}&current_weather=true&timezone=UTC`;

        try {
          const res = await fetch(url);
          if (!res.ok) {
            console.warn("Open-Meteo HTTP error", res.status, url);
            return;
          }

          const data = await res.json();
          const cw = data.current_weather;
          if (!cw) {
            console.warn("No current_weather in response", data);
            return;
          }

          map.set(p.id, {
            temperatureC: cw.temperature,
            windspeedMs: cw.windspeed,
            time: cw.time,
          });
        } catch (err) {
          console.warn("Weather fetch failed for", p.id, err);
        }
      })
    );

    if (!cancelled) {
      setWeatherById(map);
      setWeatherStatus(map.size ? "ready" : "empty");
    }
  }

  loadWeather();

  return () => {
    cancelled = true;
  };
}, [currentPositions]);


  const boundsLatLon = useMemo(() => {
    let coords = currentPositions.map((p) => [p.lat, p.lon]);
    if (!coords.length) {
      for (const arr of tracks.values()) {
        coords = coords.concat(arr.map((p) => [p.lat, p.lon]));
      }
    }
    return coords;
  }, [currentPositions, tracks]);

  const activeBalloonCount = useMemo(() => {
    let n = 0;
    const NOW = Date.now();

    for (const arr of tracks.values()) {
      if (!arr.length) continue;
      const last = arr[arr.length - 1];

      let isRecentByTime = false;
      if (last?.ts) {
        const t = Date.parse(last.ts);
        if (Number.isFinite(t)) {
          const ageMin = Math.abs(NOW - t) / 60000;
          isRecentByTime = ageMin <= 90;
        }
      }

      const hasRecentHour = arr.some((p) => (p.hoursAgo ?? 99) <= 1);

      if (isRecentByTime || hasRecentHour) n++;
    }
    return n;
  }, [tracks]);

  /* ========================= Render ========================= */
  return (
    <div className="App">
      {/* Header */}
      <header className="header">
        <h1> Windborne Balloon Tracker</h1>
        <p className="subtitle">
          Real-time weather balloon positions 
        </p>
      </header>

      {/* Stats + controls */}
      <div className="controls">
        <div className="stats">
          <Stat label="Active Balloons" value={activeBalloonCount} />
          <Stat label="Total Data Points" value={allPointsCount} />
          <Stat label="Time Range" value={`${hours}h`} />
        </div>

        <div className="controls-group">
          <label>
            History range:
            <select
              value={hours}
              onChange={(e) => setHours(Number(e.target.value))}
            >
              <option value={6}>6 hours</option>
              <option value={12}>12 hours</option>
              <option value={24}>24 hours</option>
            </select>
          </label>
          <button onClick={() => loadData(hours)} disabled={loading}>
            {loading ? "Loading…" : "Refresh Data"}
          </button>
        </div>

        <p className="update-time">
          Last updated: {lastUpdated ? lastUpdated.toLocaleTimeString() : "—"}
        </p>
      </div>

      {/* Map */}
      <div className="map-container">
        <MapContainer
          style={{ height: "70vh", width: "100%" }}
          center={[20, 0]}
          zoom={2}
          minZoom={2}
          maxZoom={12}
          worldCopyJump
          preferCanvas
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution="&copy; OpenStreetMap contributors"
          />

          {boundsLatLon.length > 0 && (
            <FitToData positionsLatLon={boundsLatLon} />
          )}

          {Array.from(tracks.entries()).map(([id, arr]) => {
            const sampled = sampleEvery(arr, 2);
            const segments = buildSegments(sampled, 400);
            return segments.map((positions, idx) => (
              <Polyline
                key={`line-${id}-${idx}`}
                positions={positions}
                pathOptions={{ color: "#334155", weight: 2, opacity: 0.7 }}
              />
            ));
          })}

          {currentPositions.map((p) => {
            const wx = weatherById.get(p.id);

            return (
              <CircleMarker
                key={`pt-${p.id}`}
                center={toLeafletLatLng(p)}
                radius={markerRadius(p.speed)}
                pathOptions={{
                  color: colorByAlt(p.alt),
                  fillColor: colorByAlt(p.alt),
                  fillOpacity: 0.9,
                  weight: 1,
                }}
              >
                <Popup>
                  <div className="balloon-popup">
                    <h3>{p.id}</h3>
                    <p>
                      Alt:{" "}
                      {Number.isFinite(p.alt)
                        ? `${Math.round(p.alt)} m`
                        : "—"}
                    </p>
                    <p>
                      Age:{" "}
                      {p.hoursAgo != null && isFinite(p.hoursAgo)
                        ? `${p.hoursAgo.toFixed(1)} h ago`
                        : "—"}
                    </p>

                    <hr />

                    <p>
                      Surface weather:{" "}
                      {wx
                        ? `${Math.round(
                            wx.temperatureC
                          )}°C, wind ${Math.round(
                            wx.windspeedMs
                          )} m/s`
                        : weatherStatus === "loading"
                        ? "loading…"
                        : "unavailable"}
                    </p>
                    {wx?.time && (
                      <p style={{ fontSize: "0.8rem", opacity: 0.7 }}>
                        Weather time:{" "}
                        {new Date(wx.time).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    )}
                  </div>
                </Popup>
              </CircleMarker>
            );
          })}
        </MapContainer>
      </div>

      {/* Info + legend */}
      <section className="info-panel">
        <h2>About This Visualization</h2>
        <p>
          This combines WindBorne’s live balloon constellation (latest 24h) with
          surface weather context from the Open-Meteo API. Markers are colored
          by altitude, sized by speed, and each popup shows local temperature
          and wind at the balloon’s latest position. Tracks show the last{" "}
          {hours} hours per balloon.
        </p>

        <div className="legend">
          <h3>Altitude legend</h3>
          <Legend color="#0ea5e9" label="< 2,000m" />
          <Legend color="#10b981" label="2,000–6,000m" />
          <Legend color="#f59e0b" label="6,000–10,000m" />
          <Legend color="#ef4444" label="> 10,000m" />
        </div>

        <div className="tech-note">
          This UI is built with React + React-Leaflet, using live hourly JSON
          from WindBorne’s API plus Open-Meteo’s current_weather endpoint, with
          simple map/track cleanup (downsampling, anti-meridian handling).
        </div>
      </section>
    </div>
  );
}

/* ====================== Small UI bits ====================== */

function Stat({ label, value }) {
  const isNumeric = typeof value === "number" && isFinite(value);
  return (
    <div className="stat-box">
      <div className="stat-label">{label}</div>
      <div className="stat-value">
        {isNumeric ? value.toLocaleString() : String(value ?? "—")}
      </div>
    </div>
  );
}

function Legend({ color, label }) {
  return (
    <div className="legend-item">
      <span className="legend-color" style={{ backgroundColor: color }} />
      <span>{label}</span>
    </div>
  );
}
