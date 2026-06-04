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
let stats = load(STATS_PATH, { totalTaps: 0, countries: {}, day: today(), tapsToday: 0, realTotal: 0, firstSeen: Date.now() });
if (stats.realTotal === undefined) stats.realTotal = stats.totalTaps || 0;  // compatibilidad
if (stats.firstSeen === undefined) stats.firstSeen = Date.now();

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
    stats.realTotal += taps;   // acumulado histórico real (nunca se reinicia)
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

// ============================================================
//  ADMIN — datos REALES (sin la base SEED). Protegido por clave.
//  Define la clave en Railway: Variable ADMIN_KEY = tu-clave-secreta
//  Se accede con:  /admin?key=tu-clave-secreta
// ============================================================
const ADMIN_KEY = process.env.ADMIN_KEY || "cambiame";

function checkKey(req) {
  const k = req.query.key || req.headers["x-admin-key"] || "";
  return k && k === ADMIN_KEY;
}

// API JSON con cifras reales
app.get("/api/admin", (req, res) => {
  if (!checkKey(req)) return res.status(401).json({ error: "no autorizado" });
  if (stats.day !== today()) { stats.day = today(); stats.tapsToday = 0; }
  const realCountries = Object.entries(stats.countries)
    .map(([code, taps]) => ({ code, taps }))
    .sort((a, b) => b.taps - a.taps);
  res.json({
    realTotalTaps: stats.realTotal || 0,        // toques reales históricos
    realTapsToday: stats.tapsToday || 0,         // toques reales de hoy
    kidsNowReal: active.size,                    // jugadores realmente conectados
    realCountries,                               // países reales (sin base)
    realScores: scores.length,                   // récords enviados (todos reales)
    topScores: scores.slice(0, 10).map(({ name, score, level }) => ({ name, score, level })),
    since: stats.firstSeen
  });
});

// Página HTML del panel admin
app.get("/admin", (req, res) => {
  if (!checkKey(req)) {
    return res.status(401).send(`<!doctype html><meta charset=utf-8>
      <body style="font-family:system-ui;background:#0b1020;color:#fff;text-align:center;padding:60px">
      <h2>🔒 Panel privado</h2>
      <p>Necesitas la clave. Accede con <code>/admin?key=TU-CLAVE</code></p></body>`);
  }
  res.send(`<!doctype html><html lang="es"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>ToddlerSmash · Estadísticas reales</title>
    <style>
      body{font-family:system-ui,Segoe UI,sans-serif;background:#0b1020;color:#e9eefb;margin:0;padding:24px;}
      h1{font-size:22px;margin:0 0 4px;} .sub{color:#8a97ab;font-size:13px;margin-bottom:24px;}
      .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px;margin-bottom:28px;}
      .card{background:#161d33;border:1px solid #232c47;border-radius:16px;padding:18px;}
      .card .n{font-size:30px;font-weight:800;color:#3fd9ff;} .card .l{font-size:12px;color:#8a97ab;text-transform:uppercase;letter-spacing:1px;margin-top:4px;}
      table{width:100%;border-collapse:collapse;background:#161d33;border-radius:12px;overflow:hidden;}
      th,td{padding:10px 12px;text-align:left;border-bottom:1px solid #232c47;font-size:14px;}
      th{color:#8a97ab;font-size:12px;text-transform:uppercase;}
      td.r{text-align:right;font-weight:700;}
      h3{margin:24px 0 10px;font-size:15px;}
      .note{color:#8a97ab;font-size:12px;margin-top:24px;line-height:1.5;}
    </style></head><body>
    <h1>📊 Estadísticas reales de ToddlerSmash</h1>
    <div class="sub">Cifras 100% reales, sin la base de ambiente. Cargando…</div>
    <div class="grid" id="cards"></div>
    <h3>🌍 Países reales (por toques)</h3>
    <table id="countries"><tr><th>País</th><th class=r>Toques reales</th></tr></table>
    <h3>🏆 Top récords (reales)</h3>
    <table id="scores"><tr><th>#</th><th>Nombre</th><th>Nivel</th><th class=r>Puntos</th></tr></table>
    <div class="note">Estos números no incluyen la base inicial que ven los visitantes.
      "Jugando ahora" cuenta sesiones con actividad en los últimos 35 segundos.</div>
    <script>
      const key=new URLSearchParams(location.search).get("key");
      fetch("/api/admin?key="+encodeURIComponent(key)).then(r=>r.json()).then(d=>{
        document.querySelector(".sub").textContent="Datos en vivo · desde "+new Date(d.since).toLocaleDateString("es");
        const f=n=>(n||0).toLocaleString("es");
        document.getElementById("cards").innerHTML=
          card(f(d.realTotalTaps),"Toques reales totales")+
          card(f(d.realTapsToday),"Toques reales hoy")+
          card(f(d.kidsNowReal),"Jugando ahora")+
          card(f(d.realScores),"Récords enviados");
        document.getElementById("countries").innerHTML+=
          (d.realCountries.length?d.realCountries.map(c=>"<tr><td>"+c.code+"</td><td class=r>"+f(c.taps)+"</td></tr>").join(""):"<tr><td colspan=2 style='color:#8a97ab'>Aún sin datos reales</td></tr>");
        document.getElementById("scores").innerHTML+=
          (d.topScores.length?d.topScores.map((s,i)=>"<tr><td>"+(i+1)+"</td><td>"+esc(s.name)+"</td><td>"+s.level+"</td><td class=r>"+f(s.score)+"</td></tr>").join(""):"<tr><td colspan=4 style='color:#8a97ab'>Aún sin récords</td></tr>");
      }).catch(()=>{document.querySelector(".sub").textContent="Error al cargar.";});
      function card(n,l){return '<div class="card"><div class="n">'+n+'</div><div class="l">'+l+'</div></div>';}
      function esc(s){return String(s).replace(/[<>&]/g,c=>({"<":"&lt;",">":"&gt;","&":"&amp;"}[c]));}
    </script></body></html>`);
});

app.use(express.static(path.join(__dirname, "public")));
app.listen(PORT, () => console.log("Smash escuchando en puerto " + PORT));
