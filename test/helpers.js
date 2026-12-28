/* Starts the real server with an empty database in memory, and stand-ins for every outside service.
   Set TEST_DATABASE_URL to run the same tests on a real Postgres. Its "liveskill" schema is deleted first. */
import http from 'node:http';
import crypto from 'node:crypto';

const PORT = 20000 + 2 * crypto.randomInt(6000), OUT = PORT + 1;   /* below the ports that the system hands out by itself */
Object.assign(process.env, {
  PORT: String(PORT), APP_URL: `http://localhost:${PORT}`, DATABASE_URL: process.env.TEST_DATABASE_URL || '', DATA_DIR: 'memory://', SECRET_KEY: 'test-secret-that-is-long-enough', QUIET: '1', JOBS: '0', TEST_HOSTS: '1',
  OPERATOR_EMAILS: 'boss@liveskill.test', LEGAL_EMAIL: 'hello@liveskill.test', RESEND_API_KEY: 're_test', MAIL_FROM: 'LiveSkill <hello@liveskill.test>', RESEND_URL: `http://localhost:${OUT}/resend`,
  ANTHROPIC_API_KEY: 'sk-test', ANTHROPIC_URL: `http://localhost:${OUT}/claude`, SLACK_CLIENT_ID: '1.2', SLACK_CLIENT_SECRET: 'slack-secret', SLACK_SIGNING_SECRET: 'slack-signing', SLACK_URL: `http://localhost:${OUT}/slack`,
  TEAMS_LOGIN_URL: `http://localhost:${OUT}/microsoft`, TEAMS_KEYS_URL: `http://localhost:${OUT}/microsoft/keys`, GOOGLE_CLIENT_ID: 'google-id', GOOGLE_CLIENT_SECRET: 'google-secret', GOOGLE_AUTH_URL: `http://localhost:${OUT}/google/auth`, GOOGLE_TOKEN_URL: `http://localhost:${OUT}/google/token`, GITHUB_URL: `http://localhost:${OUT}/github`, ...(globalThis.EXTRA_ENV || {}),
});
if (process.env.TEST_DATABASE_URL) { const { default: pg } = await import('pg'); const c = new pg.Client(process.env.TEST_DATABASE_URL); await c.connect(); await c.query('DROP SCHEMA IF EXISTS liveskill CASCADE'); await c.end(); }

/* ---------- stand-ins ---------- */
export const calls = [];                                /* everything the server sent to the outside: { path, headers, body } */
export const answers = {};                              /* answers.claude = () => 'text' changes what a stand-in says */
export const rsa = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const out = http.createServer(async (req, res) => {
  const parts = []; for await (const p of req) parts.push(p); const raw = Buffer.concat(parts).toString(), path = req.url.split('?')[0], say = (x, s = 200) => { res.writeHead(s, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(x)); };
  let body = raw; try { body = JSON.parse(raw); } catch { if (/urlencoded/.test(req.headers['content-type'] || '')) body = Object.fromEntries(new URLSearchParams(raw)); } calls.push({ path, headers: req.headers, body });
  if (answers[path]) return say(...[].concat(answers[path](body)));
  if (path === '/resend/emails') return say({ id: 'x' });
  if (path === '/claude/v1/messages') return say({ content: [{ type: 'text', text: answers.claude ? answers.claude(body) : 'Μια απάντηση.' }] });
  if (path === '/slack/api/oauth.v2.access') return say({ ok: true, access_token: 'xoxb-1', team: { id: 'T1', name: 'Παράδειγμα' } });
  if (path === '/slack/api/users.info') return say({ ok: true, user: { profile: { email: answers.slackEmail || 'nobody@x.test' } } });
  if (path.startsWith('/slack/api/')) return say({ ok: true });
  if (path === '/microsoft/keys') return say({ keys: [{ ...rsa.publicKey.export({ format: 'jwk' }), kid: 'k1', use: 'sig' }] });
  if (path.endsWith('/oauth2/v2.0/token')) return body.client_secret === 'wrong-secret' ? say({ error: 'invalid_client' }, 401) : say({ access_token: 'ms-token', expires_in: 3600 });
  if (path === '/google/token') { const c = answers.google(body); return c ? say({ id_token: `x.${Buffer.from(JSON.stringify(c)).toString('base64url')}.x` }) : say({ error: 'invalid_grant' }, 400); }
  if (path.startsWith('/github/repos/')) return say({ title: 'Fix the rounding error' });
  if (path === '/push/gone') return say({}, 410);
  say({}, 201);
});
await new Promise(ok => out.listen(OUT, ok));
export const outside = `http://localhost:${OUT}`;

export const { server, db } = await import('../server.js');
export const jobs = await import('../src/jobs.js');
if (!server.listening) await new Promise(ok => server.once('listening', ok));
export const base = `http://localhost:${PORT}`;
export const end = async () => { server.close(); server.closeAllConnections(); out.close(); out.closeAllConnections(); await db.end(); };

/* ---------- a person with a browser ---------- */
let people = 0;
export class Browser {
  cookie = ''; address = `10.0.${++people >> 8}.${people & 255}`;
  async raw(method, path, data, headers = {}) {
    const r = await fetch(base + path, { method, redirect: 'manual', headers: { 'X-Forwarded-For': this.address, ...(this.cookie ? { Cookie: this.cookie } : {}), ...(method === 'POST' ? { Origin: base } : {}), ...(data !== undefined && !Buffer.isBuffer(data) && typeof data !== 'string' ? { 'Content-Type': 'application/json' } : {}), ...headers }, body: data === undefined ? undefined : Buffer.isBuffer(data) || typeof data === 'string' ? data : JSON.stringify(data) });
    const c = r.headers.get('set-cookie'); if (c) this.cookie = /Max-Age=0/.test(c) ? '' : c.split(';')[0]; return r;
  }
  async post(path, data = {}) { const r = await this.raw('POST', '/api/' + path, data); return { status: r.status, ...(await r.json().catch(() => ({}))) }; }
  async get(path) { const r = await this.raw('GET', '/api/' + path); return { status: r.status, body: await r.json().catch(() => null) }; }
  async state() { const r = await this.get('state'); if (r.status !== 200) throw new Error(`state ${r.status} ${JSON.stringify(r.body)}`); return r.body; }
}
export const PASS = 'τρία άσχετα πράγματα';
export const plus = n => new Date(Date.now() + n * 864e5).toLocaleDateString('sv-SE', { timeZone: 'Europe/Athens' });
export const mails = to => calls.filter(c => c.path === '/resend/emails' && (!to || c.body.to[0] === to));
/* send now what would otherwise wait for the morning */
export async function flush() { await db.system(q => q(`UPDATE outbox SET next_at = now() WHERE state = 'wait'`)); await jobs.drain(db); }

/* A company with an owner and a few people who joined. names: { nikos: 2 } gives nikos starting level 2 in the first skill. */
export async function makeCompany(tag, people = {}, type = 'con') {
  const boss = new Browser(), r = await boss.post('signup', { company: `Εταιρεία ${tag}`, type, name: `Αφεντικό ${tag}`, title: 'Υπεύθυνος', login: `boss-${tag}@x.test`, password: PASS, agree: true, lang: 'el' }); if (r.status !== 200) throw new Error(JSON.stringify(r));
  await db.system(q => q(`UPDATE users SET verified_at = now() WHERE login = $1`, [`boss-${tag}@x.test`]));
  let s = await boss.state(); const first = s.skills[0], out = { boss, skills: s.skills, first, company: s.co };
  await boss.post(`people/${s.me.member}/levels`, { levels: { [first.id]: 3 } });
  for (const [name, level] of Object.entries(people)) {
    const { ids: [id] } = await boss.post('people', { people: [{ name, title: 'Τεχνικός', email: `${name}-${tag}@x.test` }] });
    if (level !== null) await boss.post(`people/${id}/levels`, { levels: { [first.id]: level } });
    const { url } = await boss.post(`people/${id}/invite`), b = new Browser(), j = await b.post('join', { token: url.split('/').pop(), name, login: `${name}-${tag}@x.test`, password: PASS, agree: true }); if (j.status !== 200) throw new Error(JSON.stringify(j));
    await db.system(q => q(`UPDATE users SET verified_at = now() WHERE login = $1`, [`${name}-${tag}@x.test`])); b.id = id; out[name] = b;
  }
  /* the first one at level 2 or above is the supervisor of the others, so they can ask for a confirmation by name */
  const top = Object.entries(people).find(([, n]) => n >= 2)?.[0]; if (top) for (const name of Object.keys(people)) if (name !== top) { const r = await boss.post(`people/${out[name].id}`, { lead: out[top].id }); if (r.status !== 200) throw new Error(JSON.stringify(r)); }
  out.bossId = s.me.member; return out;
}
