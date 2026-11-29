// Local server: serves public/ and the same /api routes the Vercel functions expose.
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleTurn, handleSpeak, config, storyMode, clientIp, DEFAULT_STORY_SERVER } from './turn.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.resolve(here, '..', 'public');
const PORT = Number(process.env.PORT) || 3000;
const MAX_BODY = 64 * 1024;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.ico': 'image/x-icon',
};

function send(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

async function readJson(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY) throw Object.assign(new Error('too large'), { status: 413 });
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
}

async function serveStatic(req, res) {
  let rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (rel === '/') rel = '/index.html';
  const file = path.resolve(PUBLIC, '.' + rel);
  if (!file.startsWith(PUBLIC + path.sep)) return send(res, 403, { error: 'forbidden' });
  try {
    const s = await stat(file);
    if (!s.isFile()) throw new Error('not a file');
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(await readFile(file));
  } catch {
    send(res, 404, { error: 'not found' });
  }
}

const server = http.createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://x');
  try {
    if (pathname === '/api/config' && req.method === 'GET') return send(res, 200, config());
    if (pathname === '/api/turn' && req.method === 'POST') {
      const body = await readJson(req).catch((e) => { if (e.status) throw e; return null; });
      const out = await handleTurn(body, clientIp(req.headers, req.socket.remoteAddress));
      return send(res, out.status, out.body);
    }
    if (pathname === '/api/speak' && req.method === 'POST') {
      const body = await readJson(req).catch((e) => { if (e.status) throw e; return null; });
      return await handleSpeak(body, clientIp(req.headers, req.socket.remoteAddress), res);
    }
    if (pathname.startsWith('/api/')) return send(res, 404, { error: 'unknown endpoint' });
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { error: 'method' });
    return serveStatic(req, res);
  } catch (err) {
    console.error('[server]', err.message);
    send(res, err.status || 500, { error: 'server_error' });
  }
});

server.listen(PORT, () => {
  const mode = storyMode();
  const label = {
    gemini: 'Gemini gemini-3.5-flash-lite (your GEMINI_API_KEY)',
    remote: `Gemini via the live server (${process.env.STORY_SERVER_URL || DEFAULT_STORY_SERVER}) - no key needed`,
    none: 'NOT CONFIGURED - set GEMINI_API_KEY or STORY_SERVER_URL',
  }[mode];
  console.log(`\n  Kahani Saathi running at http://localhost:${PORT}`);
  console.log(`  Speech recognition: browser (Chrome Web Speech API)`);
  console.log(`  Shishupaal's voice: ${mode === 'none' ? 'phone voice only' : `Gemini TTS (${process.env.TTS_MODEL || 'gemini-3.8-flash-lite-tts'}, ${process.env.TTS_VOICE || 'Sulafat'}), phone voice as fallback`}`);
  console.log(`  Story engine:       ${label}\n`);
});
