/* Notifications on phones and computers (Web Push).
   The message that travels through Google, Apple or Mozilla is empty. It only wakes the phone up,
   and the phone then asks this website, with the person's own sign-in, what to show. */
import crypto from 'node:crypto';
import { seal, unseal } from './config.js';
import { on, Oops, json, sendJson, signIn, limit } from './http.js';

let keys;
export async function pushKeys(db) {
  if (keys) return keys;
  return keys = await db.system(async q => {
    let v = await q.val(`SELECT value FROM settings WHERE key = 'push'`);
    if (!v) {
      const k = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' }), j = k.publicKey.export({ format: 'jwk' });
      v = { open: Buffer.concat([Buffer.from([4]), Buffer.from(j.x, 'base64url'), Buffer.from(j.y, 'base64url')]).toString('base64url'), secret: seal(k.privateKey.export({ format: 'pem', type: 'pkcs8' })) };
      await q(`INSERT INTO settings (key, value) VALUES ('push', $1) ON CONFLICT (key) DO NOTHING`, [JSON.stringify(v)]); v = await q.val(`SELECT value FROM settings WHERE key = 'push'`);
    }
    return { open: v.open, secret: crypto.createPrivateKey(unseal(v.secret)) };
  });
}
export async function sendPush(db, row, contact) {
  const k = await pushKeys(db), b64 = x => Buffer.from(JSON.stringify(x)).toString('base64url');
  const head = `${b64({ typ: 'JWT', alg: 'ES256' })}.${b64({ aud: new URL(row.address).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: contact })}`;
  const sign = crypto.sign('sha256', Buffer.from(head), { key: k.secret, dsaEncoding: 'ieee-p1363' }).toString('base64url');
  const r = await fetch(row.address, { method: 'POST', headers: { Authorization: `vapid t=${head}.${sign}, k=${k.open}`, TTL: '86400', Urgency: 'normal', 'Content-Length': '0' }, signal: AbortSignal.timeout(15000) });
  if (r.ok) return;
  const e = new Error(`push ${r.status}`); e.stop = [400, 401, 403, 404, 410, 413].includes(r.status); e.gone = r.status === 404 || r.status === 410; throw e;
}
const HOSTS = /(^|\.)(googleapis\.com|push\.apple\.com|mozilla\.com|mozaws\.net|windows\.com|microsoft\.com)$/;
export function routes(db, { anyHost } = {}) {
  on('GET /api/push', async c => { if (!c.me) throw signIn(); sendJson(c.req, c.res, { key: (await pushKeys(db)).open }); });
  on('POST /api/push', async c => {
    if (!c.me) throw signIn(); limit(`push ${c.me.user}`, 20, 60); const b = await json(c.req); let u; try { u = new URL(b.endpoint); } catch { throw new Oops(400, 'Λάθος μορφή.', 'Wrong format.'); }
    if (!anyHost && (u.protocol !== 'https:' || !HOSTS.test(u.hostname))) throw new Oops(400, 'Αυτός ο browser δεν υποστηρίζεται.', 'This browser is not supported.');
    await db.system(q => q(`INSERT INTO phones (endpoint, user_id) VALUES ($1, $2) ON CONFLICT (endpoint) DO UPDATE SET user_id = excluded.user_id`, [u.href.slice(0, 900), c.me.user])); sendJson(c.req, c.res);
  });
  on('POST /api/push/off', async c => { if (!c.me) throw signIn(); const b = await json(c.req); await db.system(q => q(`DELETE FROM phones WHERE user_id = $1 AND endpoint = $2`, [c.me.user, String(b.endpoint || '')])); sendJson(c.req, c.res); });
  /* what the phone asks after it wakes up */
  on('GET /api/news', async c => {
    if (!c.me) throw signIn();
    sendJson(c.req, c.res, await db.system(async q => { const r = await q(`UPDATE news SET shown_at = now() WHERE id IN (SELECT id FROM news WHERE user_id = $1 AND shown_at IS NULL AND created_at > now() - interval '3 days' ORDER BY id DESC LIMIT 3) RETURNING id, title, body, url`, [c.me.user]); return r.sort((a, b) => a.id - b.id); }));
  });
}
