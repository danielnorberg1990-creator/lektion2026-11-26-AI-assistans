'use strict';
/*
 * KlassSocial – server
 * Kör med: node server.js  (sedan öppna http://localhost:3000)
 * Inga externa beroenden – endast Node.js inbyggda moduler.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { makeSeed } = require('./seed');

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const PUBLIC = path.join(ROOT, 'public');
const DATA_DIR = path.join(ROOT, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const FILES_DIR = path.join(DATA_DIR, 'files');
const MAX_BODY = 30 * 1024 * 1024; // 30 MB (filer som base64)

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
  '.csv': 'text/csv; charset=utf-8',
  '.webm': 'audio/webm',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.m4a': 'audio/mp4',
  '.mp4': 'video/mp4',
  '.mov': 'video/quicktime',
  '.zip': 'application/zip',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
};

function ensureData() {
  fs.mkdirSync(FILES_DIR, { recursive: true });
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(makeSeed(), null, 2));
    console.log('   • Demodata skapad i data/db.json');
  }
}

function readDb() {
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
}

function writeDb(db) {
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db));
  fs.renameSync(tmp, DB_FILE);
}

function safeName(name) {
  return String(name || 'fil').replace(/[\\/:*?"<>|]/g, '_').slice(0, 80);
}

function sendJson(res, code, obj) {
  const body = Buffer.from(JSON.stringify(obj), 'utf8');
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': body.length,
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > MAX_BODY) {
        reject(new Error('Kroppen är för stor (max 30 MB)'));
        req.destroy();
      } else {
        chunks.push(c);
      }
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function serveFile(res, full) {
  const ext = path.extname(full).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': 'no-store' // alltid senaste versionen (ingen browser-cache)
  });
  fs.createReadStream(full).pipe(res);
}

const server = http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, 'http://localhost');
    let p;
    try { p = decodeURIComponent(u.pathname); } catch (e) { p = u.pathname; }

    // ---------- API ----------
    if (p === '/api/state' && req.method === 'GET') {
      return sendJson(res, 200, readDb());
    }
    if (p === '/api/state' && req.method === 'PUT') {
      const body = await readBody(req);
      const db = JSON.parse(body.toString('utf8'));
      if (!db || typeof db !== 'object' || !Array.isArray(db.inlagg)) {
        return sendJson(res, 400, { error: 'Ogiltig databasstruktur' });
      }
      writeDb(db);
      return sendJson(res, 200, { ok: true });
    }
    if (p === '/api/upload' && req.method === 'POST') {
      const body = await readBody(req);
      let data;
      try { data = JSON.parse(body.toString('utf8')); } catch (e) {
        return sendJson(res, 400, { error: 'Ogiltig JSON' });
      }
      if (typeof data.data !== 'string' || data.data.length < 4) {
        return sendJson(res, 400, { error: 'Fältet "data" (base64) saknas' });
      }
      const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      const fname = id + '__' + safeName(data.namn);
      fs.writeFileSync(path.join(FILES_DIR, fname), Buffer.from(data.data, 'base64'));
      return sendJson(res, 200, { ok: true, url: '/files/' + encodeURIComponent(fname) });
    }
    if (p === '/api/reset' && req.method === 'POST') {
      writeDb(makeSeed());
      return sendJson(res, 200, { ok: true });
    }
    if (p === '/health') {
      return sendJson(res, 200, { ok: true, namn: 'KlassSocial', version: '1.0.0' });
    }
    if (p.startsWith('/files/')) {
      const fname = p.slice('/files/'.length);
      const fp = path.normalize(path.join(FILES_DIR, fname));
      if (!fp.startsWith(FILES_DIR) || !fs.existsSync(fp)) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('Filen hittades inte');
      }
      return serveFile(res, fp);
    }

    // ---------- Statiska filer ----------
    let rel = p === '/' ? '/index.html' : p;
    rel = path.normalize(rel).replace(/^([.][.][/\\])+/, '');
    let full = path.join(PUBLIC, rel);
    if (!full.startsWith(PUBLIC)) {
      res.writeHead(403, { 'Content-Type': 'text/plain' });
      return res.end('Förbjudet');
    }
    // Delad seed-modul till webbläsaren
    if (full === path.join(PUBLIC, 'js', 'seed.js')) full = path.join(ROOT, 'seed.js');
    if (fs.existsSync(full) && fs.statSync(full).isFile()) {
      return serveFile(res, full);
    }
    // SPA-fallback
    const idx = path.join(PUBLIC, 'index.html');
    if (fs.existsSync(idx)) return serveFile(res, idx);
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Hittades inte: ' + p);
  } catch (err) {
    console.error('Serverfel:', err.message);
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    }
    res.end('Serverfel: ' + err.message);
  }
});

ensureData();
server.listen(PORT, () => {
  console.log('');
  console.log('  ===============================================');
  console.log('    KlassSocial är igång!');
  console.log('    Öppna i webbläsaren: http://localhost:' + PORT);
  console.log('    Stäng av med Ctrl+C');
  console.log('  ===============================================');
  console.log('');
});
