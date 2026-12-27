/* The calendar link, the recovery code, the saved dashboard, and the notice about a waiting company. */
globalThis.EXTRA_ENV = { RESEND_API_KEY: '', MAIL_FROM: '', SIGNUP_CODE: 'pilot' };
const { default: test, after } = await import('node:test'), { default: assert } = await import('node:assert/strict');
const { Browser, db, end, plus, PASS } = await import('./helpers.js'); after(end);
const sign = async (login, x = {}) => { const b = new Browser(), r = await b.post('signup', { company: 'Α.Ε. ' + login, type: 'con', name: 'Άννα Κ.', login, password: PASS, agree: true, code: 'pilot', ...x }); assert.equal(r.status, 200); return b; };
const add = async (boss, name) => { const { ids: [id] } = await boss.post('people', { people: [{ name, email: `${name}@x.test`.toLowerCase() }] }), { url } = await boss.post(`people/${id}/invite`), b = new Browser(), j = await b.post('join', { token: url.split('/').pop(), name, login: `${name}@x.test`, password: PASS, agree: true }); assert.equal(j.status, 200); b.id = id; return b; };
const read = async url => { const r = await fetch(url); return { status: r.status, type: r.headers.get('content-type'), text: (await r.text()).replace(/\r\n /g, '') }; };

test('a calendar link shows the right dates to the right person, and stops when it should', async () => {
  const boss = await sign('cal@x.test'), nikos = await add(boss, 'Nikos'), anna = await add(boss, 'Anna'), s = await boss.state(), tech = s.skills.filter(x => x.tech);
  assert.equal((await boss.post(`people/${s.me.member}/levels`, { levels: { [tech[0].id]: 3, [tech[1].id]: 3 } })).status, 200);
  assert.equal((await nikos.post('goals', { skill: tech[0].id, level: 1, due: plus(20), how: 'Με τον Γιώργο; μετά, μόνος' })).status, 200); assert.equal((await anna.post('goals', { skill: tech[1].id, level: 1, due: plus(30), how: 'Μόνη' })).status, 200);
  assert.equal((await boss.post('certs', { member: nikos.id, name: 'Άδεια ηλεκτρολόγου', expires: plus(40) })).status, 200);
  assert.equal((await nikos.post('calendar', { side: 'co' })).status, 403); assert.equal((await new Browser().post('calendar', { side: 'me' })).status, 401);
  const mine = (await nikos.post('calendar', { side: 'me' })).url, all = (await boss.post('calendar', { side: 'co' })).url, a = await read(mine), b = await read(all);
  assert.match(a.type, /text\/calendar/); assert.match(a.text, /^BEGIN:VCALENDAR\r\n/); assert.equal(a.text.match(/BEGIN:VEVENT/g).length, 2); assert.ok(a.text.includes(`DTSTART;VALUE=DATE:${plus(20).replaceAll('-', '')}`)); assert.ok(a.text.includes('Γιώργο\\; μετά\\, μόνος')); assert.ok(!a.text.includes('Anna') && !a.text.includes('Μόνη'));
  assert.equal(b.text.match(/BEGIN:VEVENT/g).length, 3); assert.ok(b.text.includes('SUMMARY:Anna: ') && b.text.includes('Nikos: Άδεια ηλεκτρολόγου'));
  for (const line of (await (await fetch(all)).text()).split('\r\n')) assert.ok(Buffer.byteLength(line) <= 75);
  assert.deepEqual((await nikos.state()).me.feeds, ['me']); assert.ok(!JSON.stringify(await nikos.state()).includes(mine.split('/').pop().slice(0, 20)), 'the link is shown once');
  const again = (await nikos.post('calendar', { side: 'me' })).url; assert.equal((await read(mine)).status, 404); assert.equal((await read(again)).status, 200);
  await nikos.post('calendar', { side: 'me', off: true }); assert.equal((await read(again)).status, 404);
  /* a manager who is no longer one, and a person who left */
  await boss.post(`people/${anna.id}`, { name: 'Anna', title: '', manager: true }); const hers = (await anna.post('calendar', { side: 'co' })).url, own = (await anna.post('calendar', { side: 'me' })).url; assert.equal((await read(hers)).status, 200);
  await boss.post(`people/${anna.id}`, { name: 'Anna', title: '', manager: false }); assert.equal((await read(hers)).status, 404); assert.equal((await read(own)).status, 200);
  await boss.post(`people/${anna.id}/leave`); assert.equal((await read(own)).status, 404); assert.equal((await read(all.replace(/cal\/(.)/, (m, x) => x === '-' ? 'cal/_' : 'cal/-'))).status, 404);
});
test('a recovery code works once, signs out the rest, and gives nothing away', async () => {
  const a = await sign('lost@x.test'); assert.equal((await a.post('recovery', { password: 'λάθος κωδικός' })).code, 'wrong'); const { code } = await a.post('recovery', { password: PASS }); assert.match(code, /^([2-9A-HJ-NP-Z]{4}-){4}[2-9A-HJ-NP-Z]{4}$/); assert.equal((await a.state()).me.recovery, true);
  const x = new Browser(), no = await x.post('recover', { login: 'lost@x.test', code: 'AAAA-AAAA-AAAA-AAAA-AAAA', password: 'ένας νέος κωδικός' }), nobody = await x.post('recover', { login: 'nobody@x.test', code, password: 'ένας νέος κωδικός' }); assert.equal(no.status, 400); assert.deepEqual(no.text, nobody.text);
  assert.equal((await x.post('recover', { login: 'lost@x.test', code, password: 'μικρός' })).code, 'password');
  const typed = code.toLowerCase().replaceAll('-', ' ').replace(/a/g, 'Α').replace(/k/g, 'κ'); assert.equal((await x.post('recover', { login: 'LOST@x.test', code: typed, password: 'ένας νέος κωδικός' })).status, 200); const s = await x.state(); assert.equal(s.me.owner, true); assert.equal(s.me.recovery, false);
  assert.equal((await a.get('state')).status, 401); assert.equal((await new Browser().post('recover', { login: 'lost@x.test', code, password: 'άλλος νέος κωδικός' })).status, 400); assert.equal((await new Browser().post('login', { login: 'lost@x.test', password: 'ένας νέος κωδικός' })).status, 200);
  const one = (await x.post('recovery', { password: 'ένας νέος κωδικός' })).code; await x.post('recovery', { password: 'ένας νέος κωδικός' }); assert.equal((await new Browser().post('recover', { login: 'lost@x.test', code: one, password: 'άλλος νέος κωδικός' })).status, 400, 'a new code stops the old one');
});
test('the dashboard keeps its order, and ignores anything odd', async () => {
  const a = await sign('boxes@x.test'); await a.post('me', { boxes: { side: 'co', main: ['dates', 'asks', 'dates', '<b>', 5], aside: 'x', off: ['team'] } }); await a.post('me', { boxes: { side: 'me', main: ['goal'] } });
  const p = (await a.state()).me.prefs; assert.deepEqual(p.boxes_co, { main: ['dates', 'asks'], aside: [], off: ['team'] }); assert.deepEqual(p.boxes_me.main, ['goal']); await a.post('me', { boxes: { side: 'co', reset: true } }); assert.equal((await a.state()).me.prefs.boxes_co, null);
});
test('whoever runs LiveSkill is told when a company waits', async () => {
  const op = await sign('boss@liveskill.test'); assert.equal((await op.post('push', { endpoint: 'http://localhost:1/push/op' })).status, 200);
  await sign('new@x.test', { code: '' }); const s = await op.state(); assert.equal(s.me.operator, true); assert.equal(s.me.waiting, 1);
  const news = await db.system(q => q(`SELECT title, url FROM news`)); assert.equal(news.length, 1); assert.match(news[0].title, /Α\.Ε\. new@x\.test/); assert.equal(news[0].url, '/app/admin');
  await sign('with@x.test'); assert.equal((await db.system(q => q(`SELECT 1 FROM news`))).length, 1);
});
