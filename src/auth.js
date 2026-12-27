/* Accounts: sign up, sign in, sessions, one-time links, joining a company. */
import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { cfg, print, random, same } from './config.js';
import { on, Oops, json, sendJson, cookies, address, limit, forget, text, signIn, notFound, noRight, site, id } from './http.js';
import { createCompany } from './company.js';
import { createSandbox } from './sandbox.js';
import { writeMail } from './mail.js';
import { tell } from './tell.js';

/* ---------- passwords ---------- */
const scrypt = promisify(crypto.scrypt), COST = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
let busy = 0; const line = [];                         /* two at a time, so many sign-ins cannot use up the memory */
async function heavy(work) {
  if (busy >= 2) await new Promise(ok => line.push(ok));
  busy++; try { return await work(); } finally { busy--; line.shift()?.(); }
}
export async function hash(password) { const salt = random(16); return `scrypt$${salt}$${(await heavy(() => scrypt(password.normalize('NFKC'), salt, 32, COST))).toString('base64url')}`; }
export async function matches(password, stored) {
  const [, salt, h] = (stored || 'scrypt$none$none').split('$');
  return same((await heavy(() => scrypt(String(password).normalize('NFKC'), salt, 32, COST))).toString('base64url'), h);
}
export const NOPASS = 'scrypt$none$none';                /* signs in with Google and never chose a password: nothing matches this */
const EASY = /^(.)\1+$|^(0?123456789\d*|1234567890?|password\d*|qwerty\w*|liveskill\d*|kodikos\d*|κωδικ[οό]ς\d*)$/i;
export function goodPassword(v, ...about) {
  const p = typeof v === 'string' ? v : '';
  if (p.length < 10) throw new Oops(400, 'Ο κωδικός θέλει τουλάχιστον 10 χαρακτήρες.', 'The password needs at least 10 characters.', 'password');
  if (p.length > 200) throw new Oops(400, 'Ο κωδικός είναι πολύ μεγάλος.', 'The password is too long.', 'password');
  if (EASY.test(p) || about.some(a => a && p.toLowerCase() === a.toLowerCase())) throw new Oops(400, 'Αυτός ο κωδικός μαντεύεται εύκολα. Δοκιμάστε τρεις άσχετες λέξεις.', 'That password is easy to guess. Try three unrelated words.', 'password');
  return p;
}

/* People sign in with an email or, if they have none, with their mobile number */
export function login(v, optional) {
  const x = String(v ?? '').trim();
  if (!x && optional) return null;
  if (x.length > 200) throw new Oops(400, 'Γράψτε ένα email ή ένα κινητό, π.χ. 6912345678.', 'Enter an email or a mobile number, e.g. +306912345678.', 'login');
  if (/^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/.test(x)) return x.toLowerCase();
  let p = x.replace(/[\s().-]/g, ''); if (/^69\d{8}$/.test(p)) p = '+30' + p; if (/^00\d{8,}$/.test(p)) p = '+' + p.slice(2);
  if (/^\+\d{8,15}$/.test(p)) return p;
  throw new Oops(400, 'Γράψτε ένα email ή ένα κινητό, π.χ. 6912345678.', 'Enter an email or a mobile number, e.g. +306912345678.', 'login');
}
const isMail = x => x.includes('@');

/* ---------- sessions ---------- */
const DAYS = 60, COOKIE = cfg.live ? '__Host-liveskill' : 'liveskill';
const cookie = (value, age) => `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${cfg.live ? '; Secure' : ''}`;
export async function openSession(q, req, res, user, member) {
  const t = random();
  await q(`INSERT INTO sessions (id, user_id, member_id, agent, expires_at) VALUES ($1, $2, $3, $4, now() + make_interval(days => $5))`, [print(t), user, member || null, String(req.headers['user-agent'] || '').slice(0, 200), DAYS]);
  res.setHeader('Set-Cookie', cookie(t, DAYS * 86400));
}
/* Who is this? Reads the cookie and returns the person, the company they are looking at and their rights there. */
export async function whoIs(db, req) {
  const t = cookies(req)[COOKIE]; if (!t || t.length > 100) return null;
  return db.system(async q => {
    const r = await q.one(`SELECT s.id AS session, s.seen_at < now() - interval '1 hour' AS old, u.id AS user, u.login, u.email, u.name, u.lang, (u.verified_at IS NOT NULL OR ${!cfg.mailOn}) AS verified, u.google_id IS NOT NULL AS google, u.password <> '${NOPASS}' AS has_password, u.recovery IS NOT NULL AS recovery, u.ai_ok_at IS NOT NULL AS ai_ok, u.prefs,
        m.id AS member, m.name AS member_name, m.title, m.manager, m.owner, m.left_at IS NOT NULL AS gone, c.id AS company, c.name AS company_name, c.type, c.sandbox, c.ai, c.badge_name, c.active_at IS NOT NULL AS active, c.created_at AS company_since
      FROM sessions s JOIN users u ON u.id = s.user_id LEFT JOIN members m ON m.id = s.member_id AND m.user_id = u.id LEFT JOIN companies c ON c.id = m.company_id WHERE s.id = $1 AND s.expires_at > now()`, [print(t)]);
    if (!r) return null;
    if (r.old) await q(`UPDATE sessions SET seen_at = now(), expires_at = now() + make_interval(days => $2) WHERE id = $1`, [r.session, DAYS]);
    if (!r.member) {                                    /* the company was deleted, or none was chosen yet: take the newest one */
      const m = await q.one(`SELECT m.id FROM members m WHERE m.user_id = $1 ORDER BY m.left_at IS NOT NULL, m.created_at DESC LIMIT 1`, [r.user]);
      if (m) { await q(`UPDATE sessions SET member_id = $2 WHERE id = $1`, [r.session, m.id]); return whoIsAgain(q, r.session); }
    }
    r.manager = r.manager && !r.gone; r.owner = r.owner && !r.gone;
    return r;
  });
}
const whoIsAgain = async (q, session) => { const r = await q.one(`SELECT s.id AS session, u.id AS user, u.login, u.email, u.name, u.lang, (u.verified_at IS NOT NULL OR ${!cfg.mailOn}) AS verified, u.google_id IS NOT NULL AS google, u.password <> '${NOPASS}' AS has_password, u.recovery IS NOT NULL AS recovery, u.ai_ok_at IS NOT NULL AS ai_ok, u.prefs,
  m.id AS member, m.name AS member_name, m.title, m.manager AND m.left_at IS NULL AS manager, m.owner AND m.left_at IS NULL AS owner, m.left_at IS NOT NULL AS gone, c.id AS company, c.name AS company_name, c.type, c.sandbox, c.ai, c.badge_name, c.active_at IS NOT NULL AS active, c.created_at AS company_since
  FROM sessions s JOIN users u ON u.id = s.user_id JOIN members m ON m.id = s.member_id JOIN companies c ON c.id = m.company_id WHERE s.id = $1`, [session]); return r; };

/* ---------- one-time links ---------- */
export async function newToken(q, kind, hours, { user = null, member = null, data = {} } = {}) {
  const t = random(24);
  await q(`INSERT INTO tokens (id, kind, user_id, member_id, data, expires_at) VALUES ($1, $2, $3, $4, $5, now() + make_interval(hours => $6))`, [print(t), kind, user, member, JSON.stringify(data), hours]);
  return t;
}
export const readToken = (q, kind, t) => q.one(`SELECT * FROM tokens WHERE id = $1 AND kind = $2 AND expires_at > now()`, [print(String(t || '')), kind]);
export const useToken = (q, t) => q(`DELETE FROM tokens WHERE id = $1`, [print(String(t))]);
const expired = () => new Oops(410, 'Ο σύνδεσμος έληξε ή χρησιμοποιήθηκε ήδη.', 'This link has expired or was already used.', 'expired');

export async function askToVerify(q, user, email, name, lang, base) {
  const t = await newToken(q, 'verify', 48, { user });
  await writeMail(q, { key: null, user, to: email, lang, name, kind: 'verify', url: `${base}/verify/${t}` });
}

/* With a code the company is active at once. Without one it waits for the operator. A wrong code is said, not ignored. */
export function codeOk(code) {
  const x = String(code || '').trim().toLowerCase(); if (!cfg.signupCode) return true; if (!x) return false;
  if (!same(x, cfg.signupCode.toLowerCase())) throw new Oops(403, 'Αυτός ο κωδικός δεν ισχύει. Μπορείτε να συνεχίσετε και χωρίς κωδικό.', 'This code is not valid. You can also continue without one.', 'code');
  return true;
}
/* While emails are off nobody can prove an address, so the operator's own address needs the code. Otherwise a stranger could take it first. */
const reserved = (who, ok) => { if (!cfg.mailOn && cfg.signupCode && !ok && cfg.operators.includes(who)) throw new Oops(403, 'Αυτό το email χρειάζεται τον κωδικό πρόσκλησης.', 'This email needs the invitation code.', 'code'); };

/* A company without the code waits: whoever runs LiveSkill hears about it, on the phone or by email. */
async function tellOperators(q, company) {
  const ids = await q(`SELECT DISTINCT ON (u.id) m.id FROM users u JOIN members m ON m.user_id = u.id AND m.left_at IS NULL WHERE u.email = ANY($1) AND (u.verified_at IS NOT NULL OR ${!cfg.mailOn}) ORDER BY u.id, m.created_at`, [cfg.operators]);
  if (ids.length) await tell(q, ids.map(x => x.id), 'company', { name: company, path: '/app/admin' });
}

/* A recovery code: 20 letters and digits without the ones that look alike. Greek capitals that look the same are read as Latin. */
const SIGNS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', LOOK = { Α: 'A', Β: 'B', Ε: 'E', Ζ: 'Z', Η: 'H', Κ: 'K', Μ: 'M', Ν: 'N', Ρ: 'P', Τ: 'T', Υ: 'Y', Χ: 'X' };
const newCode = () => [...crypto.randomBytes(20)].map(b => SIGNS[b & 31]).join('').replace(/(.{4})(?=.)/g, '$1-');
const plain = v => String(v || '').slice(0, 100).toUpperCase().replace(/[ΑΒΕΖΗΚΜΝΡΤΥΧ]/g, x => LOOK[x]).replace(/[^A-Z0-9]/g, '');

export function routes(db) {
  /* ---------- create a company ---------- */
  on('POST /api/signup', async c => {
    limit(`signup ${address(c.req)}`, 8, 60);
    const b = await json(c.req), lang = b.lang === 'en' ? 'en' : 'el';
    const active = codeOk(b.code);
    const company = text(b.company, 80, 2, 'Γράψτε το όνομα της εταιρείας.', 'Enter the company’s name.'), type = b.type === 'soft' ? 'soft' : 'con';
    const name = text(b.name, 80, 2, 'Γράψτε το όνομά σας.', 'Enter your name.'), title = text(b.title, 60), who = login(b.login);
    if (!isMail(who)) throw new Oops(400, 'Για την εταιρεία χρειάζεται email.', 'The company account needs an email.', 'login'); reserved(who, active && !!b.code);
    const password = goodPassword(b.password, who, name, company);
    if (b.agree !== true) throw new Oops(400, 'Διαβάστε και αποδεχτείτε τους όρους.', 'Please read and accept the terms.', 'agree');
    const pw = await hash(password);
    await db.system(async q => {
      if (await q.one(`SELECT 1 FROM users WHERE login = $1`, [who])) throw new Oops(409, 'Υπάρχει ήδη λογαριασμός με αυτό το email. Συνδεθείτε.', 'There is already an account with this email. Please sign in.', 'exists');
      const user = await q.val(`INSERT INTO users (login, email, name, password, lang, verified_at) VALUES ($1, $1, $2, $3, $4, NULL) RETURNING id`, [who, name, pw, lang]);
      const { member } = await createCompany(q, { name: company, type, user, person: name, title, active }); if (!active) await tellOperators(q, company);
      if (cfg.mailOn) await askToVerify(q, user, who, name, lang, site(c.req));
      await openSession(q, c.req, c.res, user, member);
    });
    sendJson(c.req, c.res);
  });
  on('POST /api/companies', async c => {                /* a second company for someone who already has an account */
    const me = c.me; if (!me || me.sandbox) throw signIn(); limit(`company ${me.user}`, 5, 1440);
    const b = await json(c.req), name = text(b.company, 80, 2, 'Γράψτε το όνομα της εταιρείας.', 'Enter the company’s name.');
    const active = codeOk(b.code), first = !await db.system(q => q.one(`SELECT 1 FROM members WHERE user_id = $1`, [me.user]));
    if (first && b.agree !== true) throw new Oops(400, 'Διαβάστε και αποδεχτείτε τους όρους.', 'Please read and accept the terms.', 'agree');
    await db.system(async q => { const { member } = await createCompany(q, { name, type: b.type === 'soft' ? 'soft' : 'con', user: me.user, person: me.name, title: text(b.title, 60), active }); if (!active) await tellOperators(q, name); await q(`UPDATE sessions SET member_id = $2 WHERE id = $1`, [me.session, member]); });
    sendJson(c.req, c.res);
  });
  on('POST /api/try', async c => {                      /* the invented team of ten */
    limit(`try ${address(c.req)}`, 60, 60);
    const b = await json(c.req), lang = b.lang === 'en' ? 'en' : 'el';
    await db.system(async q => { const { user, member } = await createSandbox(q, b.type === 'soft' ? 'soft' : 'con', lang, b.side === 'me' ? 'nikos' : 'giorgos'); await openSession(q, c.req, c.res, user, member); });
    sendJson(c.req, c.res);
  });

  on('POST /api/activate', async c => {                 /* the owner got the code later */
    if (!c.me?.owner) throw noRight(); limit(`activate ${c.me.user}`, 10, 60); const b = await json(c.req);
    if (!codeOk(b.code)) throw new Oops(400, 'Γράψτε τον κωδικό.', 'Enter the code.', 'code');
    await db.system(q => q(`UPDATE companies SET active_at = coalesce(active_at, now()) WHERE id = $1`, [c.me.company])); sendJson(c.req, c.res);
  });

  /* ---------- sign in and out ---------- */
  on('POST /api/login', async c => {
    const b = await json(c.req), who = login(b.login), ip = address(c.req);
    limit(`login ${ip}`, 100, 15); limit(`login ${who} ${ip}`, 10, 15); limit(`login ${who}`, 60, 15);
    const u = await db.system(q => q.one(`SELECT id, password FROM users WHERE login = $1`, [who]));
    if (!await matches(b.password || '', u?.password) || !u) throw new Oops(401, 'Λάθος στοιχεία. Ελέγξτε το email ή το κινητό και τον κωδικό.', 'Wrong details. Check the email or mobile number and the password.', 'wrong');
    forget(`login ${who} ${ip}`);
    await db.system(async q => {
      const m = await q.one(`SELECT m.id FROM members m JOIN companies c ON c.id = m.company_id WHERE m.user_id = $1 ORDER BY m.left_at IS NOT NULL, m.created_at DESC LIMIT 1`, [u.id]);
      await openSession(q, c.req, c.res, u.id, m?.id);
    });
    sendJson(c.req, c.res);
  });
  on('POST /api/logout', async c => {
    if (c.me) await db.system(q => q(`DELETE FROM sessions WHERE id = $1`, [c.me.session]));
    c.res.setHeader('Set-Cookie', cookie('', 0)); sendJson(c.req, c.res);
  });
  on('POST /api/logout-all', async c => {
    if (!c.me) throw signIn();
    await db.system(q => q(`DELETE FROM sessions WHERE user_id = $1 AND id <> $2`, [c.me.user, c.me.session])); sendJson(c.req, c.res);
  });
  on('POST /api/switch', async c => {                   /* another of my companies, or another person of the invented team */
    if (!c.me) throw signIn(); const b = await json(c.req), to = id(b.member);
    await db.system(async q => {
      const m = await q.one(`SELECT m.id, m.user_id, m.company_id FROM members m WHERE m.id = $1`, [to]);
      if (!m) throw notFound();
      if (m.user_id !== c.me.user) {
        if (!c.me.sandbox || m.company_id !== c.me.company) throw noRight();
        await q(`UPDATE members SET user_id = NULL WHERE id = $1`, [c.me.member]); await q(`UPDATE members SET user_id = $2 WHERE id = $1`, [m.id, c.me.user]);
      }
      await q(`UPDATE sessions SET member_id = $2 WHERE id = $1`, [c.me.session, m.id]);
    });
    sendJson(c.req, c.res);
  });

  /* ---------- forgotten password, new password, confirmed email ---------- */
  on('POST /api/forgot', async c => {
    const b = await json(c.req), who = login(b.login); limit(`forgot ${address(c.req)}`, 10, 60); limit(`forgot ${who}`, 4, 60);
    if (!isMail(who)) throw new Oops(400, 'Με κινητό δεν στέλνουμε κωδικό. Ζητήστε έναν νέο σύνδεσμο από τον υπεύθυνο της εταιρείας σας.', 'We cannot send a new password to a mobile number. Ask the person in charge at your company for a new link.', 'phone');
    if (!cfg.mailOn) throw new Oops(503, 'Τα email δεν έχουν ρυθμιστεί ακόμη σε αυτόν τον ιστότοπο.', 'Email is not set up on this website yet.', 'mail');
    await db.system(async q => {
      const u = await q.one(`SELECT id, email, name, lang FROM users WHERE login = $1`, [who]); if (!u?.email) return;
      await writeMail(q, { user: u.id, to: u.email, lang: u.lang, name: u.name, kind: 'reset', url: `${site(c.req)}/reset/${await newToken(q, 'reset', 2, { user: u.id })}` });
    });
    sendJson(c.req, c.res);                             /* the same answer whether the account exists or not */
  });
  on('POST /api/reset', async c => {
    limit(`reset ${address(c.req)}`, 20, 60);
    const b = await json(c.req), found = await db.system(q => readToken(q, 'reset', b.token)); if (!found) throw expired();
    const pw = await hash(goodPassword(b.password));
    await db.system(async q => {
      const t = await readToken(q, 'reset', b.token); if (!t) throw expired(); await useToken(q, b.token);
      await q(`UPDATE users SET password = $2, recovery = NULL, verified_at = coalesce(verified_at, now()) WHERE id = $1`, [t.user_id, pw]);
      await q(`DELETE FROM sessions WHERE user_id = $1`, [t.user_id]);
      await openSession(q, c.req, c.res, t.user_id, null);
    });
    sendJson(c.req, c.res);
  });
  on('POST /api/recovery', async c => {                 /* a new recovery code, shown once; the old one stops */
    const me = c.me; if (!me || me.sandbox) throw signIn(); limit(`recovery ${me.user}`, 8, 60);
    const b = await json(c.req), u = await db.system(q => q.one(`SELECT password FROM users WHERE id = $1`, [me.user]));
    if (u.password === NOPASS) throw new Oops(400, 'Μπαίνετε με Google. Βάλτε πρώτα έναν κωδικό στη σελίδα «Λογαριασμός».', 'You sign in with Google. Set a password on the Account page first.', 'nopass');
    if (!await matches(b.password || '', u.password)) throw new Oops(400, 'Ο κωδικός δεν είναι σωστός.', 'The password is not right.', 'wrong');
    const code = newCode(); await db.system(q => q(`UPDATE users SET recovery = $2 WHERE id = $1`, [me.user, print(plain(code))])); sendJson(c.req, c.res, { code });
  });
  on('POST /api/recover', async c => {                  /* back in with the code: a new password, and every other device is signed out */
    const b = await json(c.req), who = login(b.login), ip = address(c.req); limit(`recover ${ip}`, 20, 60); limit(`recover ${who}`, 10, 60);
    const code = print(plain(b.code)), find = q => q.one(`SELECT id, name, recovery FROM users WHERE login = $1`, [who]), wrong = () => new Oops(400, 'Το email ή ο κωδικός ανάκτησης δεν είναι σωστά.', 'The email or the recovery code is not right.', 'wrong');
    const u = await db.system(find); if (!u?.recovery || !same(u.recovery, code)) throw wrong();
    const pw = await hash(goodPassword(b.password, who, u.name));
    await db.system(async q => {
      if (!await q.count(`UPDATE users SET password = $2, recovery = NULL WHERE id = $1 AND recovery = $3`, [u.id, pw, code])) throw wrong();
      await q(`DELETE FROM sessions WHERE user_id = $1`, [u.id]); await openSession(q, c.req, c.res, u.id, null);
    });
    sendJson(c.req, c.res);
  });
  on('POST /api/verify', async c => {
    const b = await json(c.req); limit(`verify ${address(c.req)}`, 30, 60);
    await db.system(async q => { const t = await readToken(q, 'verify', b.token); if (!t) throw expired(); await useToken(q, b.token); await q(`UPDATE users SET verified_at = now() WHERE id = $1`, [t.user_id]); });
    sendJson(c.req, c.res, { ok: true, in: !!c.me });
  });
  on('POST /api/verify/again', async c => {
    if (!c.me) throw signIn(); limit(`again ${c.me.user}`, 3, 60);
    if (cfg.mailOn && !c.me.verified && c.me.email) await db.system(q => askToVerify(q, c.me.user, c.me.email, c.me.name, c.me.lang, site(c.req)));
    sendJson(c.req, c.res);
  });
  on('POST /api/password', async c => {
    if (!c.me) throw signIn(); limit(`password ${c.me.user}`, 8, 60);
    const b = await json(c.req), u = await db.system(q => q.one(`SELECT password FROM users WHERE id = $1`, [c.me.user]));
    if (u.password !== NOPASS && !await matches(b.old || '', u.password)) throw new Oops(400, 'Ο τωρινός κωδικός δεν είναι σωστός.', 'The current password is not right.', 'wrong');
    const pw = await hash(goodPassword(b.password, c.me.login, c.me.name));
    await db.system(async q => { await q(`UPDATE users SET password = $2 WHERE id = $1`, [c.me.user, pw]); await q(`DELETE FROM sessions WHERE user_id = $1 AND id <> $2`, [c.me.user, c.me.session]); });
    sendJson(c.req, c.res);
  });

  /* ---------- joining a company with an invitation ---------- */
  const invitation = (q, t) => q.one(`SELECT t.data, m.id AS member, m.name, m.title, m.email, m.user_id, c.name AS company, c.type FROM tokens t JOIN members m ON m.id = t.member_id JOIN companies c ON c.id = m.company_id
    WHERE t.id = $1 AND t.kind = 'invite' AND t.expires_at > now() AND m.left_at IS NULL`, [print(String(t || ''))]);
  on('GET /api/invite', async c => {
    limit(`invite ${address(c.req)}`, 300, 60);
    const i = await db.system(q => invitation(q, c.url.searchParams.get('t'))); if (!i) throw expired();
    sendJson(c.req, c.res, { name: i.name, title: i.title, login: i.email || '', company: i.company, type: i.type, again: !!i.data.again, me: c.me ? { name: c.me.name, login: c.me.login } : null });
  });
  on('POST /api/join', async c => {
    limit(`join ${address(c.req)}`, 200, 60);
    const b = await json(c.req), first = await db.system(q => invitation(q, b.token)); if (!first) throw expired();
    let pw, who;
    if (!b.asMe) { who = login(b.login); reserved(who, false); pw = await hash(goodPassword(b.password, who, b.name)); if (b.agree !== true) throw new Oops(400, 'Διαβάστε και αποδεχτείτε τους όρους.', 'Please read and accept the terms.', 'agree'); }
    else if (!c.me || c.me.sandbox) throw signIn();
    await db.system(async q => {
      const i = await invitation(q, b.token); if (!i) throw expired();
      let user = c.me?.user;
      if (!b.asMe) {
        if (await q.one(`SELECT 1 FROM users WHERE login = $1`, [who])) throw new Oops(409, 'Υπάρχει ήδη λογαριασμός με αυτά τα στοιχεία. Συνδεθείτε και ανοίξτε ξανά τον σύνδεσμο.', 'There is already an account with these details. Sign in and open the link again.', 'exists');
        const name = text(b.name, 80, 2, 'Γράψε το όνομά σου.', 'Enter your name.'), proven = !!i.data.mailed && i.email === who;
        user = await q.val(`INSERT INTO users (login, email, name, password, lang, verified_at) VALUES ($1, $2, $3, $4, $5, CASE WHEN $6 THEN now() END) RETURNING id`, [who, isMail(who) ? who : null, name, pw, b.lang === 'en' ? 'en' : 'el', proven || !isMail(who)]);
        if (cfg.mailOn && !proven && isMail(who)) await askToVerify(q, user, who, name, b.lang === 'en' ? 'en' : 'el', site(c.req));
      } else if (await q.one(`SELECT 1 FROM members WHERE user_id = $1 AND company_id = (SELECT company_id FROM members WHERE id = $2)`, [user, i.member])) throw new Oops(409, 'Είσαι ήδη σε αυτή την εταιρεία.', 'You are already in this company.', 'already');
      if (i.user_id && i.user_id !== user) {            /* a new sign-in for the same person: nothing private of the old one may be seen */
        await q(`DELETE FROM sessions WHERE user_id = $1`, [i.user_id]);
        await q(`DELETE FROM coach WHERE member_id = $1`, [i.member]); await q(`DELETE FROM proofs WHERE member_id = $1 AND state IN ('back', 'wait')`, [i.member]);
      }
      await q(`UPDATE members SET user_id = $2, joined_at = coalesce(joined_at, now()), email = coalesce(email, (SELECT email FROM users WHERE id = $2)) WHERE id = $1`, [i.member, user]);
      await q(`DELETE FROM tokens WHERE member_id = $1 AND kind = 'invite'`, [i.member]);
      if (b.asMe) await q(`UPDATE sessions SET member_id = $2 WHERE id = $1`, [c.me.session, i.member]); else await openSession(q, c.req, c.res, user, i.member);
    });
    sendJson(c.req, c.res);
  });
}
