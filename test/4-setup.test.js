/* A website that is only half set up: no email, no AI, no Slack. Everything else has to work and say so honestly. */
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
globalThis.EXTRA_ENV = { RESEND_API_KEY: '', MAIL_FROM: '', ANTHROPIC_API_KEY: '', SLACK_CLIENT_ID: '', SIGNUP_CODE: 'Πιλοτικό-2027', FILES_MB_PER_COMPANY: '1' };
const { Browser, db, end, base, PASS, calls, flush } = await import('./helpers.js');
after(end);
const form = { company: 'Μισή Α.Ε.', type: 'soft', name: 'Άννα', login: 'anna@x.test', password: PASS, agree: true }, b = new Browser();
test('with a pilot code, only those who have it create a company', async () => { assert.equal((await b.post('signup', form)).code, 'code'); assert.ok((await (await fetch(base + '/signup')).text()).includes('data-code="1"')); assert.equal((await b.post('signup', { ...form, code: ' πιλοτικό-2027 ' })).status, 200); });
test('without email: links instead, and an honest answer', async () => {
  const s = await b.state(); assert.deepEqual({ ...s.on, url: 0 }, { mail: false, ai: false, slack: false, teams: false, url: 0 }); assert.equal(s.me.verified, true); const { ids: [id] } = await b.post('people', { people: [{ name: 'Πέτρος', email: 'petros@x.test' }] });
  assert.equal((await b.post(`people/${id}/invite`, { mail: true })).code, 'mail'); assert.match((await b.post(`people/${id}/invite`)).url, /\/join\//); assert.equal((await b.post('forgot', { login: 'anna@x.test' })).code, 'mail'); assert.equal((await b.post('coach', { q: 'Γεια;' })).code, 'off'); assert.equal((await b.raw('GET', '/slack/install')).status, 503); assert.equal((await b.post('teams', { tenant: '11111111-2222-4333-8444-555555555555' })).status, 400); await flush(); assert.equal(calls.length, 0);
});
test('the space for files has a limit', async () => {
  const jpg = n => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(n)]), up = n => b.raw('POST', '/api/files', jpg(n), { 'Content-Type': 'image/jpeg' }); assert.equal((await up(600e3)).status, 200); assert.equal((await up(600e3)).status, 413); assert.equal((await up(9e6).catch(() => ({ status: 413 }))).status, 413);
});
test('the legal pages list only the services that are on, and say they are drafts', async () => { const t = await (await fetch(base + '/privacy?lang=el')).text(); assert.ok(!t.includes('Resend') && !t.includes('Anthropic')); assert.ok(t.includes('Προσχέδιο')); assert.ok(await db.system(q => q.val('SELECT 1'))); });
