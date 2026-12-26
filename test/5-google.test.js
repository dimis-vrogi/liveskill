/* "Continue with Google", with a stand-in for Google. */
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { makeCompany, Browser, db, end, calls, answers, PASS } from './helpers.js';
after(end);
/* walks through Google and comes back; change() may spoil something on the way */
async function google(b, claims, query = '', spoil = {}) {
  const jar = { session: b.cookie }, r = await b.raw('GET', '/auth/google' + query); b.cookie = jar.session; const kept = r.headers.get('set-cookie').split(';')[0], to = new URL(r.headers.get('location')), p = to.searchParams;
  answers.google = body => ({ iss: 'https://accounts.google.com', aud: 'google-id', exp: Date.now() / 1000 + 600, nonce: p.get('nonce'), email_verified: true, name: 'Άννα Γκουγκλ', ...claims, ...(spoil.claims || {}) });
  const back = await fetch(`${to.origin.replace(/:\d+$/, '')}:${process.env.PORT}/auth/google/back?code=abc&state=${spoil.state || p.get('state')}`, { redirect: 'manual', headers: { 'X-Forwarded-For': b.address, Cookie: [spoil.noCookie ? '' : kept, jar.session].filter(Boolean).join('; ') } });
  const s = back.headers.getSetCookie().find(c => /^liveskill=/.test(c)); if (s) b.cookie = s.split(';')[0]; return { status: back.status, to: back.headers.get('location'), p, page: await back.text() };
}
test('a new person comes from Google, accepts the terms and makes a company', async () => {
  const b = new Browser(), r = await google(b, { sub: '1', email: 'Anna.G@gmail.com' }); assert.equal(r.status, 302); assert.match(r.to, /^\/signup/); assert.equal(r.p.get('scope'), 'openid email profile'); assert.equal(r.p.get('code_challenge_method'), 'S256'); assert.ok(calls.at(-1).body.code_verifier.length > 40);
  const s = await b.state(); assert.equal(s.me.login, 'anna.g@gmail.com'); assert.equal(s.me.verified, true); assert.equal(s.me.hasPass, false); assert.equal(s.co, null);
  assert.equal((await b.post('companies', { company: 'Γκουγκλ Α.Ε.' })).code, 'agree'); assert.equal((await b.post('companies', { company: 'Γκουγκλ Α.Ε.', agree: true })).status, 200);
  const again = new Browser(); assert.equal((await google(again, { sub: '1', email: 'new-address@gmail.com' })).to, '/app'); assert.equal((await again.state()).me.login, 'anna.g@gmail.com', 'the same person, even with another email');
  for (const password of ['', 'none', 'scrypt$none$none']) assert.equal((await new Browser().post('login', { login: 'anna.g@gmail.com', password })).status, 401);
  assert.equal((await b.post('me/delete', { password: '' })).code, 'nopass'); assert.equal((await b.post('password', { password: PASS })).status, 200); assert.equal((await new Browser().post('login', { login: 'anna.g@gmail.com', password: PASS })).status, 200);
});
test('answers that were changed on the way are refused', async () => {
  const c = { sub: '2', email: 'two@gmail.com' };
  for (const spoil of [{ state: 'other' }, { noCookie: true }, { claims: { nonce: 'x' } }, { claims: { aud: 'other' } }, { claims: { iss: 'https://evil.test' } }, { claims: { exp: 1 } }, { claims: { email_verified: false } }]) { const b = new Browser(); assert.equal((await google(b, c, '', spoil)).status, 400, JSON.stringify(spoil)); assert.equal(b.cookie, ''); }
  assert.equal(await db.system(q => q.val(`SELECT count(*) FROM users WHERE login = 'two@gmail.com'`)), 0); assert.match((await google(new Browser(), { sub: '3', email: 'three@gmail.com' }, '?next=https://evil.test')).to, /^\/signup/);
});
test('an address that someone else typed first goes to its real owner', async () => {
  const thief = new Browser(); await thief.post('signup', { company: 'Κλέφτης', name: 'Κλέφτης', login: 'victim@gmail.com', password: PASS, agree: true }); const b = new Browser(); assert.equal((await google(b, { sub: '4', email: 'victim@gmail.com' })).status, 302); assert.equal((await b.state()).me.login, 'victim@gmail.com');
  assert.equal((await thief.get('state')).status, 401); assert.equal((await new Browser().post('login', { login: 'victim@gmail.com', password: PASS })).status, 401);
});
test('an address that Google does not own is not joined to an account by itself', async () => {
  const { nikos } = await makeCompany('g', { nikos: 1 }), claims = { sub: '5', email: 'nikos-g@x.test' }, b = new Browser(); assert.equal((await google(b, claims)).status, 409); assert.equal(b.cookie, '');
  assert.equal((await google(nikos, { sub: '5', email: 'my-own@gmail.com' }, '?link=1')).to, '/app/account?google=on'); assert.equal((await nikos.state()).me.google, true); await google(b, { sub: '5', email: 'my-own@gmail.com' }); assert.equal((await b.state()).me.name, 'nikos'); assert.equal((await nikos.post('password', { old: 'λάθος', password: 'άλλος καλός κωδικός' })).code, 'wrong');
  const other = await makeCompany('g2'); assert.equal((await google(other.boss, { sub: '5', email: 'my-own@gmail.com' }, '?link=1')).status, 409);
});
test('someone invited joins with Google', async () => {
  const { boss } = await makeCompany('gj'), { ids: [id] } = await boss.post('people', { people: [{ name: 'Εύα' }] }), { url } = await boss.post(`people/${id}/invite`), t = url.split('/').pop(), b = new Browser();
  assert.equal((await google(b, { sub: '6', email: 'eva@gmail.com' }, '?next=/join/' + t)).to, '/join/' + t); assert.equal((await b.post('join', { token: t, asMe: true })).status, 200); assert.equal((await b.state()).me.member, id);
});
