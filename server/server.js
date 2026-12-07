/* The Smith - booking API. One cafe, one file, no dependencies.
   POST /reservations        create
   GET  /reservations        list (staff)
   PATCH /reservations/:id   { status: new | confirmed | canceled }
   GET  /health              liveness for the site's fallback check

   Run:  PORT=8787 STAFF_KEY=... ALLOW_ORIGIN=https://your-site node server/server.js
   Storage: reservations.json next to this file (fine for one venue; swap for Postgres later). */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 8787;
const ORIGIN = process.env.ALLOW_ORIGIN || '*';
const STAFF_KEY = process.env.STAFF_KEY || '';
const FILE = process.env.DATA_FILE || path.join(__dirname, 'reservations.json');
/* optional: serve the site pointed at Supabase instead of the local file store */
const SUPA_URL = String(process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const SUPA_KEY = String(process.env.SUPABASE_ANON_KEY || '');
const STATUSES = ['new', 'confirmed', 'canceled'];

function load() {
  try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) { return { seq: 0, rows: [] }; }
}
function save(d) { fs.writeFileSync(FILE, JSON.stringify(d, null, 2)); }

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', ORIGIN);
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,X-Staff-Key');
  res.setHeader('Vary', 'Origin');
}
function send(res, code, body) {
  const s = JSON.stringify(body);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(s);
}
function body(req) {
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (c) => { raw += c; if (raw.length > 20000) req.destroy(); });
    req.on('end', () => { try { resolve(JSON.parse(raw || '{}')); } catch (e) { resolve(null); } });
  });
}
function clean(v, max) { return String(v == null ? '' : v).trim().slice(0, max || 120); }

function valid(b) {
  if (!b) return 'bad json';
  const name = clean(b.name, 80), phone = clean(b.phone, 20).replace(/[\s-]/g, '');
  const party = parseInt(b.party, 10);
  const date = clean(b.date, 10), time = clean(b.time, 5);
  if (name.length < 2) return 'name';
  if (!/^(\+?20)?0?1[0-9]{9}$/.test(phone) && !/^[0-9]{8,15}$/.test(phone)) return 'phone';
  if (!(party >= 1 && party <= 20)) return 'party';
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(date)) return 'date';
  if (!/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(time)) return 'time';
  return null;
}

/* ---------- static hosting ----------
   The same files that go to Pages, served here with two substitutions:
   the CSP meta allows this origin's API, and config.js points at /api. */
const DOCS = path.join(__dirname, '..', 'docs');
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ico': 'image/x-icon' };

function serveStatic(req, res, pathname) {
  const rel = pathname === '/' ? '/index.html' : pathname;
  const file = path.normalize(path.join(DOCS, rel));
  if (!file.startsWith(DOCS)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('not found'); }
    const ext = path.extname(file).toLowerCase();
    let body = buf;
    const headers = { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': ext === '.html' ? 'no-store' : 'public, max-age=300' };
    if (ext === '.html') {
      var conn = "'self'" + (SUPA_URL ? " " + SUPA_URL : '');
      body = Buffer.from(String(buf).replace("connect-src 'none'", "connect-src " + conn), 'utf8');
      headers['Content-Security-Policy'] = "default-src 'none'; img-src 'self' data:; font-src 'self'; style-src 'self'; script-src 'self'; base-uri 'none'; form-action 'none'; connect-src " + conn;
    }
    if (path.basename(file) === 'config.js') {
      body = Buffer.from(
        SUPA_URL && SUPA_KEY
          ? "window.SMITH_SUPA = " + JSON.stringify({ url: SUPA_URL, key: SUPA_KEY }) + ";\nwindow.SMITH_API = '';\n"
          : "window.SMITH_SUPA = { url: '', key: '' };\nwindow.SMITH_API = '/api';\n",
        'utf8');
    }
    res.writeHead(200, headers);
    res.end(body);
  });
}

const server = http.createServer(async (req, res) => {
  cors(res);
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  const u = new URL(req.url, 'http://x');
  let p = u.pathname;

  /* the API lives under /api so the page can reach it with connect-src 'self' */
  if (p === '/api' || p.indexOf('/api/') === 0) p = p.slice(4) || '/';
  else if (req.method === 'GET') return serveStatic(req, res, p);

  if (p === '/health' && req.method === 'GET') return send(res, 200, { ok: true });

  const staff = !STAFF_KEY || req.headers['x-staff-key'] === STAFF_KEY;

  if (p === '/reservations' && req.method === 'POST') {
    const b = await body(req);
    const bad = valid(b);
    if (bad) return send(res, 400, { error: bad });
    const d = load();
    d.seq = (d.seq || 0) + 1;
    const row = {
      id: 'R-' + d.seq, no: d.seq,
      name: clean(b.name, 80), phone: clean(b.phone, 20).replace(/[\s-]/g, ''),
      party: parseInt(b.party, 10), date: clean(b.date, 10), time: clean(b.time, 5),
      note: clean(b.note, 300), status: 'new', born: Date.now()
    };
    d.rows.push(row);
    save(d);
    return send(res, 201, row);
  }

  if (p === '/reservations' && req.method === 'GET') {
    if (!staff) return send(res, 401, { error: 'staff key' });
    const d = load();
    return send(res, 200, d.rows.slice().sort((a, b) => b.born - a.born));
  }

  const m = /^\/reservations\/([A-Za-z0-9_-]+)$/.exec(p);
  if (m && req.method === 'PATCH') {
    if (!staff) return send(res, 401, { error: 'staff key' });
    const b = await body(req);
    if (!b || STATUSES.indexOf(b.status) < 0) return send(res, 400, { error: 'status' });
    const d = load();
    const row = d.rows.filter((r) => r.id === m[1])[0];
    if (!row) return send(res, 404, { error: 'not found' });
    row.status = b.status;
    row.movedAt = Date.now();
    save(d);
    return send(res, 200, row);
  }

  send(res, 404, { error: 'not found' });
});

server.listen(PORT, () => console.log('booking api on :' + PORT + '  data=' + FILE + '  origin=' + ORIGIN));
