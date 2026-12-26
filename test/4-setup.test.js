/* A website that is only half set up: no email, no AI, no Slack. Everything else has to work and say so honestly. */
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
globalThis.EXTRA_ENV = { RESEND_API_KEY: '', MAIL_FROM: '', ANTHROPIC_API_KEY: '', SLACK_CLIENT_ID: '', GOOGLE_CLIENT_ID: '', SIGNUP_CODE: 'Πιλοτικό-2027', FILES_MB_PER_COMPANY: '1' };
const { Browser, db, end, base, PASS, calls, flush } = await import('./helpers.js');
after(end);
const form = { company: 'Μισή Α.Ε.', type: 'soft', name: 'Άννα', login: 'anna@x.test', password: PASS, agree: true }, b = new Browser();
test('with a pilot code the company is active at once', async () => { assert.ok((await (await fetch(base + '/signup')).text()).includes('data-code="1"')); assert.equal((await b.post('signup', { ...form, code: 'λάθος' })).code, 'code'); assert.equal((await b.post('signup', { ...form, code: ' πιλοτικό-2027 ' })).status, 200); assert.equal((await b.state()).co.active, true); });
test('without the code: in at once, but no people until it is activated', async () => {
  const w = new Browser(); assert.equal((await w.post('signup', { ...form, company: 'Χωρίς κωδικό', login: 'wait@x.test' })).status, 200); const s = await w.state(); assert.equal(s.co.active, false); assert.ok(s.skills.length > 10); assert.equal(s.me.operator, false);
  const add = () => w.post('people', { people: [{ name: 'Κάποιος' }] }); assert.equal((await add()).code, 'inactive'); assert.equal((await w.post('activate', { code: '' })).code, 'code'); assert.equal((await w.post('activate', { code: 'λάθος' })).code, 'code'); assert.equal((await add()).code, 'inactive');
  assert.equal((await w.get('admin')).status, 401); assert.equal((await w.post('admin/activate', { id: s.co.id || s.me.member })).status, 401);
  /* the operator's address cannot be taken by a stranger while nobody can prove an email */
  assert.equal((await new Browser().post('signup', { ...form, login: 'Boss@liveskill.test' })).code, 'code'); const invite = await b.post('people', { people: [{ name: 'Ψεύτικος' }] }), { url } = await b.post(`people/${invite.ids[0]}/invite`); assert.equal((await new Browser().post('join', { token: url.split('/').pop(), name: 'Ψεύτικος', login: 'boss@liveskill.test', password: PASS, agree: true })).code, 'code');
  const op = new Browser(); assert.equal((await op.post('signup', { ...form, company: 'Εμείς', login: 'boss@liveskill.test', code: 'πιλοτικό-2027' })).status, 200); assert.equal((await op.state()).me.waiting, 1);
  const list = (await op.get('admin')).body.companies, x = list.find(c => c.name === 'Χωρίς κωδικό'); assert.equal(x.active, false); assert.match(x.owner, /wait@x\.test/); assert.equal(list.find(c => c.name === 'Εμείς').owner, null, 'an active company shows no person');
  assert.equal((await op.post('admin/activate', { id: x.id })).status, 200); assert.equal((await add()).status, 200); assert.equal((await op.state()).me.waiting, 0);
  const own = new Browser(); await own.post('signup', { ...form, company: 'Αργότερα', login: 'later@x.test' }); assert.equal((await own.post('activate', { code: 'Πιλοτικό-2027' })).status, 200); assert.equal((await own.state()).co.active, true);
});
test('without email: links instead, and an honest answer', async () => {
  const s = await b.state(); assert.deepEqual({ ...s.on, url: 0 }, { mail: false, ai: false, slack: false, teams: false, google: false, url: 0 }); assert.equal(s.me.verified, true); const { ids: [id] } = await b.post('people', { people: [{ name: 'Πέτρος', email: 'petros@x.test' }] });
  assert.equal((await b.post(`people/${id}/invite`, { mail: true })).code, 'mail'); assert.match((await b.post(`people/${id}/invite`)).url, /\/join\//); assert.equal((await b.post('forgot', { login: 'anna@x.test' })).code, 'mail'); assert.equal((await b.post('coach', { q: 'Γεια;' })).code, 'off'); assert.equal((await b.raw('GET', '/slack/install')).status, 503); assert.equal((await b.post('teams', { tenant: '11111111-2222-4333-8444-555555555555' })).status, 400); await flush(); assert.equal(calls.length, 0);
});
test('the space for files has a limit', async () => {
  const jpg = n => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(n)]), up = n => b.raw('POST', '/api/files', jpg(n), { 'Content-Type': 'image/jpeg' }); assert.equal((await up(600e3)).status, 200); assert.equal((await up(600e3)).status, 413); assert.equal((await up(9e6).catch(() => ({ status: 413 }))).status, 413);
});
test('the legal pages list only the services that are on, and say they are drafts', async () => { const t = await (await fetch(base + '/privacy?lang=el')).text(); assert.ok(!t.includes('Resend') && !t.includes('Anthropic')); assert.ok(t.includes('Προσχέδιο')); assert.ok(await db.system(q => q.val('SELECT 1'))); });
