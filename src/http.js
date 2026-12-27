/* The web server's plumbing: routes, request bodies, cookies, limits, files. No framework. */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { cfg } from './config.js';

/* An error that the visitor should read, in Greek and English */
export class Oops extends Error {
  constructor(status, el, en, code = '') { super(en); Object.assign(this, { status, text: [el, en], code }); }
}
export const notFound = () => new Oops(404, 'Δεν βρέθηκε.', 'Not found.', 'missing');
export const noRight = () => new Oops(403, 'Δεν έχετε πρόσβαση σε αυτό.', 'You do not have access to this.', 'right');
export const signIn = () => new Oops(401, 'Συνδεθείτε για να συνεχίσετε.', 'Please sign in to continue.', 'signin');

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml' };

/* ---------- limits ---------- */
const seen = new Map();
export function limit(key, most, minutes, softly) {
  const now = Date.now(), from = now - minutes * 60000, hits = (seen.get(key) || []).filter(t => t > from);
  if (hits.length >= most) { if (softly) return false; throw new Oops(429, 'Πολλές προσπάθειες μαζεμένες. Δοκιμάστε ξανά σε λίγο.', 'Too many attempts at once. Try again in a while.', 'slow'); }
  hits.push(now); seen.set(key, hits); return true;
}
export const forget = key => seen.delete(key);
setInterval(() => { const old = Date.now() - 24 * 3600e3; for (const [k, v] of seen) if (v.at(-1) < old) seen.delete(k); }, 600e3).unref();

/* ---------- the request ---------- */
export async function body(req, most = 200e3) {
  if (+req.headers['content-length'] > most) { req.resume(); throw new Oops(413, 'Το αρχείο είναι πολύ μεγάλο.', 'The file is too large.', 'size'); }
  const parts = []; let n = 0;
  for await (const p of req) { n += p.length; if (n > most) throw new Oops(413, 'Το αρχείο είναι πολύ μεγάλο.', 'The file is too large.', 'size'); parts.push(p); }
  return Buffer.concat(parts);
}
export async function json(req, most) {
  if (!/^application\/json/.test(req.headers['content-type'] || '')) throw new Oops(415, 'Λάθος μορφή.', 'Wrong format.');
  const b = await body(req, most); let x;
  try { x = b.length ? JSON.parse(b) : {}; } catch { throw new Oops(400, 'Λάθος μορφή.', 'Wrong format.'); }
  if (!x || typeof x !== 'object' || Array.isArray(x)) throw new Oops(400, 'Λάθος μορφή.', 'Wrong format.');
  return x;
}
export const cookies = req => Object.fromEntries((req.headers.cookie || '').split(/;\s*/).filter(Boolean).map(c => { const i = c.indexOf('='); return [c.slice(0, i), decodeURIComponent(c.slice(i + 1))]; }));
export const address = req => String(req.headers['cf-connecting-ip'] || req.headers['true-client-ip'] || (req.headers['x-forwarded-for'] || '').split(',').at(-1) || req.socket.remoteAddress || '').trim();
export const site = req => cfg.appUrl || `http://${req.headers.host}`;

/* ---------- the answer ---------- */
const CSP = "default-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; font-src 'self'; object-src 'none'; frame-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";
export function send(req, res, status, content, headers = {}) {
  let b = Buffer.isBuffer(content) ? content : Buffer.from(content ?? '');
  const h = { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'Content-Security-Policy': CSP, 'Permissions-Policy': 'geolocation=(), microphone=(), camera=(self)', 'Cross-Origin-Opener-Policy': 'same-origin', ...(cfg.live ? { 'Strict-Transport-Security': 'max-age=31536000' } : {}), ...headers };
  if (b.length > 900 && /text|json|javascript|svg/.test(h['Content-Type']) && /\bgzip\b/.test(req.headers['accept-encoding'] || '') && !h['Content-Encoding']) { b = zlib.gzipSync(b); h['Content-Encoding'] = 'gzip'; h.Vary = 'Accept-Encoding'; }
  h['Content-Length'] = b.length;
  res.writeHead(status, h); res.end(req.method === 'HEAD' ? undefined : b);
}
export const sendJson = (req, res, data, status = 200) => send(req, res, status, JSON.stringify(data ?? { ok: true }), { 'Content-Type': TYPES['.json'] });
export const redirect = (req, res, to, headers = {}) => send(req, res, 302, '', { Location: to, ...headers });

/* ---------- files of the website, read once at the start ---------- */
const files = new Map();
export function loadFiles(dir, base = '') {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, f.name), url = `${base}/${f.name}`;
    if (f.isDirectory()) { loadFiles(full, url); continue; }
    const raw = fs.readFileSync(full), type = TYPES[path.extname(f.name)]; if (!type) continue;
    const text = /text|json|javascript|svg|xml/.test(type);
    files.set(url, { raw, type, tag: `"${crypto.createHash('sha1').update(raw).digest('base64url')}"`, br: text && raw.length > 900 ? zlib.brotliCompressSync(raw) : null, gz: text && raw.length > 900 ? zlib.gzipSync(raw) : null });
  }
}
/* Browsers ask every time whether a file changed, so a new version of the website shows up at once */
export function sendFile(req, res, url) {
  const f = files.get(url); if (!f) return false;
  const h = { 'Content-Type': f.type, ETag: f.tag, 'Cache-Control': /\.(woff2|png)$/.test(url) ? 'public, max-age=604800' : 'no-cache', ...(url === '/sw.js' ? { 'Service-Worker-Allowed': '/' } : {}) };
  if (req.headers['if-none-match'] === f.tag) { res.writeHead(304, h); res.end(); return true; }
  const a = req.headers['accept-encoding'] || '';
  if (f.br && /\bbr\b/.test(a)) send(req, res, 200, f.br, { ...h, 'Content-Encoding': 'br', Vary: 'Accept-Encoding' });
  else if (f.gz && /\bgzip\b/.test(a)) send(req, res, 200, f.gz, { ...h, 'Content-Encoding': 'gzip', Vary: 'Accept-Encoding' });
  else send(req, res, 200, f.raw, h);
  return true;
}
export const rawFile = url => files.get(url)?.raw;

/* ---------- routes ---------- */
const routes = [];
/* on('POST /api/proofs/:id/answer', async c => ...) : c has req, res, url, p (the :parts) */
export function on(rule, work) {
  const [method, pattern] = rule.split(' '), names = [];
  const re = new RegExp('^' + pattern.replace(/:(\w+)/g, (_, n) => { names.push(n); return '([^/]+)'; }) + '$');
  routes.push({ method, re, names, work, rule });
}
export function find(method, pathname) {
  for (const r of routes) { if (r.method !== method) continue; const m = pathname.match(r.re); if (m) return { work: r.work, rule: r.rule, p: Object.fromEntries(r.names.map((n, i) => [n, decodeURIComponent(m[i + 1])])) }; }
}
export const serve = handler => http.createServer({ requestTimeout: 60000, headersTimeout: 20000 }, handler);

/* ---------- checking what people typed ---------- */
export const text = (v, most, least = 0, el = 'Συμπληρώστε το πεδίο.', en = 'Please fill this in.') => {
  const x = typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim() : '';
  if (x.length < least) throw new Oops(400, el, en, 'short');
  return x.slice(0, most);
};
export const whole = (v, min, max) => { const n = Math.round(+v); if (!(n >= min && n <= max)) throw new Oops(400, `Ο αριθμός πρέπει να είναι από ${min} έως ${max}.`, `The number must be between ${min} and ${max}.`, 'number'); return n; };
export const day = (v, optional) => {
  if (optional && (v === null || v === undefined || v === '')) return null;
  if (typeof v === 'string' && /^(19|20|21)\d\d-\d\d-\d\d$/.test(v) && !isNaN(Date.parse(v)) && new Date(v + 'T00:00:00Z').toISOString().slice(0, 10) === v) return v;
  throw new Oops(400, 'Η ημερομηνία δεν είναι σωστή.', 'The date is not right.', 'date');
};
export const id = v => { if (typeof v === 'string' && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v)) return v.toLowerCase(); throw notFound(); };
