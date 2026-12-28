/* LiveSkill. Start here: node server.js */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cfg } from './src/config.js';
import { openDb } from './src/db.js';
import { loadFiles, sendFile, send, sendJson, find, serve, Oops } from './src/http.js';
import * as auth from './src/auth.js';
import * as google from './src/google.js';
import * as company from './src/company.js';
import * as work from './src/work.js';
import * as calendar from './src/calendar.js';
import * as imports from './src/import.js';
import * as coach from './src/coach.js';
import * as suggest from './src/suggest.js';
import * as adapt from './src/adapt.js';
import * as vouch from './src/vouch.js';
import * as state from './src/state.js';
import * as push from './src/push.js';
import * as slack from './src/slack.js';
import * as teams from './src/teams.js';
import * as pages from './src/pages.js';
import * as jobs from './src/jobs.js';

if (cfg.live && !cfg.appUrl) { console.error('APP_URL is missing. Set it to the address of the website, e.g. https://liveskill.gr'); process.exit(1); }
if (cfg.live && !cfg.dbUrl) { console.error('DATABASE_URL is missing. A live website needs a real Postgres database, otherwise everything is lost at the next restart.'); process.exit(1); }

loadFiles(path.join(path.dirname(fileURLToPath(import.meta.url)), 'public'));
const db = await openDb(cfg.dbUrl, cfg.dataDir);
for (const part of [auth, google, adapt, vouch, company, work, calendar, imports, coach, suggest, state, slack, teams, pages]) part.routes(db);
push.routes(db, { anyHost: process.env.TEST_HOSTS === '1' });

/* A page of another website must not be able to press buttons here. Slack and Microsoft sign their requests instead. */
const SIGNED = /^\/(slack\/interact|teams\/messages)$/;
function foreign(req, pathname) {
  if (req.method === 'GET' || req.method === 'HEAD' || SIGNED.test(pathname)) return false;
  const from = req.headers.origin; if (!from || from === 'null') return !['same-origin', 'none', undefined].includes(req.headers['sec-fetch-site']);
  try { return new URL(from).host !== req.headers.host && from !== new URL(cfg.appUrl || 'http://-').origin; } catch { return true; }
}

let beat = 0;
const server = serve(async (req, res) => {
  const c = { req, res, me: null, p: {} }; let pathname = '/';
  try {
    c.url = new URL(req.url, 'http://x'); pathname = c.url.pathname.length > 1 ? c.url.pathname.replace(/\/+$/, '') || '/' : '/'; const method = req.method === 'HEAD' ? 'GET' : req.method;
    if (method === 'GET' && sendFile(req, res, pathname)) return;
    if (pathname === '/health') { await db.system(q => q('SELECT 1')); if (Date.now() - beat > 30000) { beat = Date.now(); jobs.tick(db); } return send(req, res, 200, 'ok', { 'Content-Type': 'text/plain' }); }
    if (foreign(req, pathname)) throw new Oops(403, 'Το αίτημα δεν ήρθε από αυτόν τον ιστότοπο.', 'The request did not come from this website.', 'origin');
    const r = find(method, pathname); if (!SIGNED.test(pathname)) c.me = await auth.whoIs(db, req);
    if (r) { c.p = r.p; await r.work(c); return; }
    if (method === 'GET' && pages.isApp(pathname)) return send(req, res, 200, pages.shell(pages.lang(c)));
    if (pathname.startsWith('/api/')) throw new Oops(404, 'Δεν βρέθηκε.', 'Not found.', 'missing');
    send(req, res, 404, pages.missing(c));
  } catch (e) {
    let x = e;
    if (!(e instanceof Oops)) {
      if (e.code === '23505') x = new Oops(409, 'Υπάρχει ήδη.', 'It already exists.', 'exists'); else if (e instanceof URIError || e.code === '22P02') x = new Oops(400, 'Λάθος μορφή.', 'Wrong format.');
      else if (e.code === 'ECONNRESET' || e.code === 'ERR_STREAM_PREMATURE_CLOSE') return res.destroy();
      else { console.error(`${req.method} ${pathname}:`, e.stack || e); x = new Oops(500, 'Κάτι πήγε στραβά σε εμάς. Δοκιμάστε ξανά σε λίγο.', 'Something went wrong on our side. Try again shortly.', 'server'); }
    }
    if (res.headersSent) return res.destroy();
    if (pathname.startsWith('/api/')) return sendJson(req, res, { text: x.text, code: x.code }, x.status);
    if (x.code === 'signin') { res.writeHead(302, { Location: `/login?next=${encodeURIComponent(pathname.startsWith('/app') ? pathname : '/app')}` }); return res.end(); }
    send(req, res, x.status, x.status === 404 ? pages.missing(c) : pages.trouble(c, x.text));
  }
});
server.listen(cfg.port, () => {
  console.log(`LiveSkill is running: ${cfg.appUrl || `http://localhost:${cfg.port}`} (database: ${db.name}${cfg.mailOn ? ', email on' : ', email off'}${cfg.aiOn ? ', AI on' : ''}${cfg.slackOn ? ', Slack on' : ''})`);
  if (process.env.JOBS !== '0') jobs.start(db);
});
let ending = false;
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, async () => { if (ending) return; ending = true; server.close(); server.closeIdleConnections(); await new Promise(ok => setTimeout(ok, 500)); await db.end().catch(() => {}); process.exit(0); });
process.on('unhandledRejection', e => console.error('unhandled:', e));
export { server, db };
