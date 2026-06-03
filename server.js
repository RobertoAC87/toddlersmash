// server.js — sirve el juego + API de records, contadores en vivo y estadisticas.
// Almacenamiento JSON (sin dependencias nativas). Geo solo a nivel pais (no guarda IPs).
const express = require("express");
const path = require("path");
const fs = require("fs");

const app = express();
app.set("trust proxy", true);
const PORT = process.env.PORT || 3000;

const DATA_DIR = process.env.DB_PATH ? path.dirname(process.env.DB_PATH) : __dirname;
const SCORES_PATH = process.env.DB_PATH || path.join(__dirname, "scores.json");
const STATS_PATH = path.join(DATA_DIR, "stats.json");

// ---- Cifras iniciales (base para que no se vea vacio). Se suman a lo real. ----
const SEED = {
  totalTaps: 3953967,      // "toques hoy" base
  baseKids: 600,           // jugadores "ahora" base (con leve variacion)
  countries: {             // base del mapa
    "MX": 48210, "US": 91200, "ES": 38750, "AR": 22100, "CO": 18400,
    "BR": 27600, "CL": 9800, "PE": 8700, "FR": 12300, "DE": 9100,
    "GB": 11200, "IT": 7600, "CA": 8300
  }
};

function load(p, def) { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch { return def; } }
function save(p, v) { try { fs.writeFileSync(p, JSON.stringify(v)); } catch (e) { console.error(e); } }

let scores = load(SCORES_PATH, []);
let stats = load(STATS_PATH, { totalTaps: 0, countries: {}, day: today(), tapsToday: 0 });

function today() { return new Date().toISOString().slice(0, 10); }
function persistStats() { save(STATS_PATH, stats); }

// Sesiones activas en memoria: id -> {ts, country}
const active = new Map();
const ACTIVE_MS = 35000; // si no hay ping en 35s, se considera desconectado
setInterval(() => {
  const now = Date.now();
  for (const [id, s] of active) if (now - s.ts > ACTIVE_MS) active.delete(id);
}, 10000);

app.use(express.json());

// País desde cabeceras de proxy (Railway/Cloudflare) sin guardar IP
function countryOf(req) {
  return (req.headers["cf-ipcountry"] ||
          req.headers["x-vercel-ip-country"] ||
          req.headers["x-country"] || "ZZ").toString().toUpperCase().slice(0, 2);
}

function cleanName(n) {
  return (String(n || "Anon").replace(/[^\p{L}\p{N} ]/gu, "").trim().slice(0, 12)) || "Anon";
}

// ---- Récords ----
app.get("/api/scores", (req, res) => {
  res.json(scores.sort((a, b) => b.score - a.score).slice(0, 20)
    .map(({ name, score, level }) => ({ name, score, level })));
});
app.post("/api/scores", (req, res) => {
  const name = cleanName(req.body.name);
  const score = Math.max(0, Math.min(1e7, parseInt(req.body.score, 10) || 0));
  const level = Math.max(1, Math.min(1e4, parseInt(req.body.level, 10) || 1));
  scores.push({ name, score, level, t: Date.now() });
  scores.sort((a, b) => b.score - a.score);
  scores = scores.slice(0, 500);
  save(SCORES_PATH, scores);
  const rank = scores.filter(s => s.score > score).length + 1;
  res.json({ ok: true, rank });
});

// ---- Latido + reporte de toques. Mantiene "ahora" y suma toques globales ----
app.post("/api/ping", (req, res) => {
  const id = String(req.body.id || "").slice(0, 40) || Math.random().toString(36).slice(2);
  const country = countryOf(req);
  active.set(id, { ts: Date.now(), country });

  const taps = Math.max(0, Math.min(1000, parseInt(req.body.taps, 10) || 0));
  if (taps > 0) {
    if (stats.day !== today()) { stats.day = today(); stats.tapsToday = 0; }
    stats.totalTaps += taps;
    stats.tapsToday += taps;
    if (country !== "ZZ") stats.countries[country] = (stats.countries[country] || 0) + taps;
    persistStats();
  }
  res.json({ ok: true, id });
});

// ---- Cifras en vivo para el HUD ----
app.get("/api/live", (req, res) => {
  // leve oscilacion sobre la base para que "ahora" se sienta vivo
  const wobble = Math.floor(Math.sin(Date.now() / 60000) * 40 + (Math.random() * 30));
  const kidsNow = SEED.baseKids + wobble + active.size;
  if (stats.day !== today()) { stats.day = today(); stats.tapsToday = 0; }
  res.json({
    kidsNow: Math.max(1, kidsNow),
    tapsToday: SEED.totalTaps + stats.tapsToday
  });
});

// ---- Estadísticas para la página de mapa ----
app.get("/api/stats", (req, res) => {
  const merged = { ...SEED.countries };
  for (const [k, v] of Object.entries(stats.countries)) merged[k] = (merged[k] || 0) + v;
  const list = Object.entries(merged)
    .map(([code, taps]) => ({ code, taps }))
    .sort((a, b) => b.taps - a.taps);
  res.json({
    totalTaps: SEED.totalTaps + stats.totalTaps,
    countries: list,
    kidsNow: SEED.baseKids + active.size
  });
});

app.use(express.static(path.join(__dirname, "public")));
app.listen(PORT, () => console.log("Smash escuchando en puerto " + PORT));
