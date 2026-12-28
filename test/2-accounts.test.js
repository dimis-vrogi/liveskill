/* Accounts, invitations, leaving, and everything a company does before the daily work starts. */
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { makeCompany, Browser, db, end, mails, flush, plus, base, calls, PASS } from './helpers.js';
after(end);
const link = (to, part) => mails(to).at(-1).body.text.match(new RegExp(`/${part}/([\\w-]+)`))[1];

test('signing up checks what was typed', async () => {
  const good = { company: 'Τεχνική Α.Ε.', type: 'con', name: 'Μαρία Παππά', title: 'Ιδιοκτήτρια', login: 'Maria@Example.gr', password: PASS, agree: true }, bad = x => new Browser().post('signup', { ...good, ...x });
  assert.equal((await bad({ password: '1234567890' })).code, 'password'); assert.equal((await bad({ password: 'μικρός' })).code, 'password'); assert.equal((await bad({ password: 'maria@example.gr' })).code, 'password'); assert.equal((await bad({ agree: false })).code, 'agree'); assert.equal((await bad({ login: '6912345678' })).code, 'login'); assert.equal((await bad({ company: '' })).status, 400);
  const b = new Browser(); assert.equal((await b.post('signup', good)).status, 200); const s = await b.state(); assert.equal(s.me.login, 'maria@example.gr'); assert.equal(s.me.owner, true); assert.equal(s.me.verified, false); assert.equal(s.co.name, 'Τεχνική Α.Ε.');
  assert.deepEqual(s.lev, {}, 'nobody gets a level that nobody entered'); assert.equal((await new Browser().post('signup', { ...good, login: 'MARIA@example.gr ' })).code, 'exists');
});
test('email is confirmed with a link that works once', async () => {
  await flush(); const m = mails('maria@example.gr')[0].body; assert.match(m.subject, /Επιβεβαιώστε/); assert.ok(m.html.includes('/verify/') && !m.html.includes('undefined') && !m.text.includes('undefined')); assert.ok(mails('maria@example.gr')[0].headers['idempotency-key']);
  const token = link('maria@example.gr', 'verify'); assert.equal((await new Browser().post('verify', { token })).status, 200); assert.equal((await new Browser().post('verify', { token })).code, 'expired');
  const b = new Browser(); await b.post('login', { login: 'maria@example.gr', password: PASS }); assert.equal((await b.state()).me.verified, true);
});
test('signing in, wrong password, and a limit on attempts', async () => {
  const x = new Browser(), r = await x.post('login', { login: 'maria@example.gr', password: 'λάθος κωδικός' }), n = await x.post('login', { login: 'nobody@example.gr', password: 'λάθος κωδικός' }); assert.equal(r.status, 401); assert.deepEqual(r.text, n.text); assert.equal(x.cookie, '');
  for (let i = 0; i < 9; i++) await x.post('login', { login: 'maria@example.gr', password: 'λάθος' + i }); assert.equal((await x.post('login', { login: 'maria@example.gr', password: PASS })).status, 429);
});
test('a new password by email, which signs out the other devices', async () => {
  const { nikos } = await makeCompany('reset', { nikos: 1 }), x = new Browser(); assert.equal((await x.post('forgot', { login: 'nikos-reset@x.test' })).status, 200); assert.equal((await x.post('forgot', { login: 'nobody@x.test' })).status, 200); await flush(); assert.equal(mails('nobody@x.test').length, 0);
  const token = link('nikos-reset@x.test', 'reset'); assert.equal((await x.post('reset', { token, password: 'νέος καλός κωδικός' })).status, 200); assert.equal((await x.state()).me.name, 'nikos'); assert.equal((await nikos.get('state')).status, 401); assert.equal((await x.post('reset', { token, password: 'άλλος ένας κωδικός' })).code, 'expired');
  assert.equal((await new Browser().post('login', { login: 'nikos-reset@x.test', password: PASS })).status, 401); assert.equal((await new Browser().post('login', { login: 'nikos-reset@x.test', password: 'νέος καλός κωδικός' })).status, 200);
  assert.equal((await x.post('password', { old: 'λάθος', password: 'τρίτος καλός κωδικός' })).code, 'wrong'); assert.equal((await x.post('password', { old: 'νέος καλός κωδικός', password: 'τρίτος καλός κωδικός' })).status, 200);
});
test('someone without an email joins with a mobile number', async () => {
  const { boss, first } = await makeCompany('phone'), { ids: [id] } = await boss.post('people', { people: [{ name: 'Κώστας', title: 'Τεχνίτης', email: '691 234 5678' }] }), { url } = await boss.post(`people/${id}/invite`), t = url.split('/').pop(), k = new Browser();
  const i = (await k.get('invite?t=' + t)).body; assert.equal(i.name, 'Κώστας'); assert.equal(i.login, '+306912345678'); assert.equal((await k.post('join', { token: t, name: 'Κώστας', login: '6912345678', password: PASS })).code, 'agree');
  assert.equal((await k.post('join', { token: t, name: 'Κώστας Μ.', login: '6912345678', password: PASS, agree: true })).status, 200); const s = await k.state(); assert.equal(s.me.login, '+306912345678'); assert.equal(s.me.email, null); assert.equal(s.me.manager, false); assert.equal(s.skills.length, 16); assert.ok(first);
  assert.equal((await new Browser().get('invite?t=' + t)).status, 410); assert.equal((await new Browser().post('login', { login: '0030 691 234 5678', password: PASS })).status, 200); assert.equal((await new Browser().post('forgot', { login: '6912345678' })).code, 'phone');
  /* a forgotten password with a phone: the company makes a new sign-in link */
  const again = await boss.post(`people/${id}/invite`), n = new Browser(); assert.equal((await n.post('join', { token: again.url.split('/').pop(), name: 'Κώστας Μ.', login: '6999999999', password: 'νέος καλός κωδικός', agree: true })).status, 200); assert.equal((await n.state()).me.member, id); assert.equal((await k.get('state')).status, 401);
});
test('invitations by email', async () => {
  const { boss } = await makeCompany('mail'), { ids } = await boss.post('people', { people: [{ name: 'Άννα', email: 'anna@x.test' }, { name: 'Χωρίς email' }] }); assert.equal((await boss.post(`people/${ids[1]}/invite`, { mail: true })).status, 400); assert.equal((await boss.post(`people/${ids[0]}/invite`, { mail: true })).sent, 'anna@x.test'); await flush();
  assert.match(mails('anna@x.test')[0].body.subject, /Εταιρεία mail/); const x = new Browser(); assert.equal((await x.post('join', { token: link('anna@x.test', 'join'), name: 'Άννα', login: 'anna@x.test', password: PASS, agree: true })).status, 200); assert.equal((await x.state()).me.verified, true);
  assert.equal((await boss.post('people', { people: [{ name: 'Άννα 2', email: 'ANNA@x.test' }] })).code, 'twice'); assert.equal((await boss.post('people', { people: [{ name: 'Λάθος', email: 'όχι email' }] })).code, 'login');
});
test('one person in two companies', async () => {
  const a = await makeCompany('one', { sofia: 2 }), b = await makeCompany('two'), { ids: [id] } = await b.boss.post('people', { people: [{ name: 'Σοφία' }] }), { url } = await b.boss.post(`people/${id}/invite`), token = url.split('/').pop();
  assert.equal((await new Browser().post('join', { token, name: 'Σοφία', login: 'sofia-one@x.test', password: PASS, agree: true })).code, 'exists'); assert.equal((await a.sofia.post('join', { token, asMe: true })).status, 200);
  let s = await a.sofia.state(); assert.equal(s.co.name, 'Εταιρεία two'); assert.equal(s.me.companies.length, 2); assert.equal((await a.sofia.post('switch', { member: a.sofia.id })).status, 200); s = await a.sofia.state(); assert.equal(s.co.name, 'Εταιρεία one'); assert.equal(s.lev[a.sofia.id][a.first.id], 2);
});
test('someone who leaves keeps a read-only record and sees nobody else', async () => {
  const c = await makeCompany('leave', { nikos: 1, eleni: 2 }), send = () => c.nikos.post('proofs', { skill: c.first.id, kind: 'photo', level: 2, note: 'δουλειά', ask: c.eleni.id }), { id } = await send(); await c.eleni.post(`proofs/${id}/answer`, { ok: true, feedback: 'Σωστό' }); await send();
  const { token } = await c.nikos.post('badges', { skill: c.first.id }); assert.equal((await c.boss.post(`people/${c.bossId}/leave`)).status, 400); assert.equal((await c.boss.post(`people/${c.nikos.id}/leave`)).status, 200);
  const s = await c.nikos.state(); assert.equal(s.me.gone, true); assert.equal(s.people.length, 1); assert.deepEqual(s.can, {}); assert.equal(s.teamGoals.length, 0); assert.equal(s.lev[c.nikos.id][c.first.id], 2); assert.equal(s.proofs.length, 1); assert.equal((await send()).code, 'gone'); assert.equal((await c.nikos.post('goals', {})).code, 'gone');
  assert.equal((await fetch(`${base}/b/${token}`)).status, 200); assert.equal((await c.nikos.get('me/export')).status, 200); assert.equal((await c.eleni.state()).can[c.first.id][c.nikos.id], undefined); assert.equal((await c.boss.state()).proofs.length, 1);
  assert.equal((await c.boss.post(`people/${c.nikos.id}/back`)).status, 200); assert.equal((await c.nikos.state()).me.gone, false);
});
test('deleting an account keeps only what was confirmed', async () => {
  const c = await makeCompany('bye', { nikos: 1, eleni: 2 }), send = note => c.nikos.post('proofs', { skill: c.first.id, kind: 'photo', level: 2, note, ask: c.eleni.id }), { id } = await send('μένει'); await c.eleni.post(`proofs/${id}/answer`, { ok: true, feedback: 'Σωστό' }); await send('φεύγει'); const { token } = await c.nikos.post('badges', { skill: c.first.id });
  assert.equal((await c.boss.post('me/delete', { password: PASS })).code, 'owner'); assert.equal((await c.nikos.post('me/delete', { password: 'λάθος' })).code, 'wrong'); assert.equal((await c.nikos.post('me/delete', { password: PASS })).status, 200);
  assert.equal((await c.nikos.get('state')).status, 401); assert.equal((await fetch(`${base}/b/${token}`)).status, 404); const s = await c.boss.state(); assert.equal(s.proofs.length, 1); assert.equal(s.proofs[0].note, 'μένει'); assert.equal(s.people.find(p => p.id === c.nikos.id).gone, true); assert.equal(await db.system(q => q.val(`SELECT count(*) FROM users WHERE login = 'nikos-bye@x.test'`)), 0);
});
test('changing the company type keeps what is in use', async () => {
  const c = await makeCompany('type', { nikos: 1 }); assert.equal((await c.boss.post('company', { type: 'soft' })).status, 200); const on = (await c.boss.state()).skills.filter(s => !s.off), keys = on.map(s => s.key); assert.ok(keys.includes('c1') && keys.includes('d1') && !keys.includes('c2')); assert.equal(on.length, 17);
  await c.boss.post('company', { type: 'con' }); const back = (await c.boss.state()).skills.filter(s => !s.off).map(s => s.key).sort(); assert.equal(new Set(back).size, back.length); assert.equal(back.length, 16);
});
test('the skill list, the people list and starting levels', async () => {
  const c = await makeCompany('list', { nikos: 1 }), { id } = await c.boss.post('skills', { name: 'Φωτοβολταϊκά', need: 3 }); assert.ok(id); assert.equal((await c.boss.post('skills', { name: 'φωτοβολταϊκά' })).code, 'twice'); assert.equal((await c.boss.post(`skills/${id}`, { need: 0 })).code, 'number'); assert.equal((await c.boss.post(`skills/${id}`, { name: 'Πάνελ', good: 'Φωτογραφία', need: 4 })).status, 200);
  let s = (await c.boss.state()).skills.find(x => x.id === id); assert.deepEqual([s.name[0], s.good[1], s.need, s.off], ['Πάνελ', 'Φωτογραφία', 4, false]); await c.boss.post(`skills/${id}/remove`); assert.equal((await c.boss.state()).skills.find(x => x.id === id).off, true); await c.boss.post(`skills/${id}/restore`);
  assert.equal((await c.boss.post(`people/${c.nikos.id}/levels`, { levels: { [id]: 4 } })).status, 400); await c.boss.post(`people/${c.nikos.id}/levels`, { levels: { [id]: 2, [c.first.id]: null } }); s = await c.boss.state(); assert.equal(s.lev[c.nikos.id][id], 2); assert.equal(s.lev[c.nikos.id][c.first.id], undefined);
  assert.equal((await c.boss.post(`people/${c.nikos.id}`, { manager: true })).status, 200); assert.equal((await c.nikos.state()).me.manager, true); assert.equal((await c.boss.post(`people/${c.bossId}`, { manager: false })).code, 'owner'); assert.equal((await c.boss.post(`people/${c.nikos.id}/delete`)).code, 'joined');
  const { ids: [x] } = await c.boss.post('people', { people: [{ name: 'Λάθος άτομο' }] }); assert.equal((await c.boss.post(`people/${x}/delete`)).status, 200); assert.ok((await c.boss.get('history')).body.length > 6);
});
test('goals of a person and of the team', async () => {
  const c = await makeCompany('goals', { nikos: 0, eleni: 2 }), g = x => c.nikos.post('goals', { skill: c.first.id, level: 1, due: plus(20), how: 'Μία δουλειά μαζί', ...x }); assert.equal((await g({ due: plus(-2) })).code, 'date'); assert.equal((await g({ how: '' })).status, 400); assert.equal((await g()).status, 200); assert.equal((await g({ level: 2 })).status, 200); assert.equal((await c.nikos.state()).goals.length, 1);
  assert.equal((await c.eleni.post('goals', { skill: c.first.id, level: 2, due: plus(20), how: 'ήδη εκεί' })).code, 'level'); assert.equal((await c.boss.state()).goals[0].how, 'Μία δουλειά μαζί');
  const tg = x => c.boss.post('team-goals', { skill: c.first.id, people: 3, level: 1, due: plus(60), ...x }); assert.equal((await tg({ people: 2 })).code, 'done'); assert.equal((await tg({ people: 9 })).code, 'number'); assert.equal((await tg()).status, 200); let s = await c.nikos.state(); assert.equal(s.teamGoals[0].people, 3); assert.equal(s.count[c.first.id], 2);
  const { id } = await c.nikos.post('proofs', { skill: c.first.id, kind: 'photo', level: 1, note: 'έγινε', ask: c.eleni.id }); await c.eleni.post(`proofs/${id}/answer`, { ok: true, feedback: 'ωραία' }); s = await c.nikos.state(); assert.ok(s.teamGoals[0].reached); assert.equal(s.count[c.first.id], 3);
  const sum = (await c.boss.get(`summary?member=${c.nikos.id}&from=${plus(-30)}&to=${plus(0)}`)).body, same = (await c.nikos.get(`summary?member=${c.nikos.id}&from=${plus(-30)}&to=${plus(0)}`)).body; assert.deepEqual(sum, same); assert.equal(sum.proofs.length, 1); assert.deepEqual(sum.skills.filter(k => k.after > k.before).map(k => [k.before, k.after]), [[0, 1]]);
});
test('a badge has a public page only while it is valid, and shows the company only if allowed', async () => {
  const c = await makeCompany('badge', { nikos: 1, eleni: 2 }); assert.equal((await c.nikos.post('badges', { skill: c.first.id })).status, 400); const { id } = await c.nikos.post('proofs', { skill: c.first.id, kind: 'photo', level: 2, note: 'μυστικό σημείωμα', ask: c.eleni.id }); await c.eleni.post(`proofs/${id}/answer`, { ok: true, feedback: 'Σωστό' });
  const { token } = await c.nikos.post('badges', { skill: c.first.id, person: 'Νίκος <b>Γ.</b>' }), see = async () => { const r = await fetch(`${base}/b/${token}`); return { s: r.status, h: await r.text() }; }; let x = await see(); assert.equal(x.s, 200); assert.ok(x.h.includes('Νίκος &lt;b&gt;Γ.') && !x.h.includes('Εταιρεία badge') && !x.h.includes('μυστικό') && !x.h.includes('eleni'));
  await c.boss.post('company', { badge_name: true }); assert.ok((await see()).h.includes('Εταιρεία badge')); await c.nikos.post(`badges/${(await c.nikos.state()).badges[0].id}/remove`); assert.equal((await see()).s, 404);
});
test('the trial team opens without an account and people can be switched', async () => {
  const b = new Browser(), r = await b.raw('POST', '/try', 'type=con&side=me&lang=el', { 'Content-Type': 'application/x-www-form-urlencoded' }); assert.equal(r.status, 302); assert.equal(r.headers.get('location'), '/app/today'); let s = await b.state(); assert.equal(s.co.sandbox, true); assert.equal(s.cast.length, 10); assert.ok(s.people.length < 10); assert.equal(s.me.manager, false);
  const boss = s.people.find(p => p.owner), { id } = await b.post('proofs', { skill: s.skills[1].id, kind: 'photo', level: 2, note: 'δοκιμή', ask: boss.id }); await b.post('switch', { member: boss.id }); s = await b.state(); assert.equal(s.me.manager, true); assert.equal((await b.post(`proofs/${id}/answer`, { ok: true, feedback: 'Καλό' })).status, 200);
  assert.equal((await b.post(`people/${s.people[3].id}/invite`)).code, 'sandbox'); await flush(); const other = new Browser(); await other.post('try', { type: 'soft', side: 'co', lang: 'en' }); const o = await other.state(); assert.equal(o.co.type, 'soft'); assert.equal(o.me.lang, 'en'); assert.equal((await other.post('switch', { member: boss.id })).status, 403);
  const nikos = s.people.find(p => p.key === 'nikos'); await b.post('switch', { member: nikos.id }); const { token } = await b.post('badges', { skill: s.skills.find(k => k.key === 'c2').id, person: 'Αληθινός Άνθρωπος' }), page = await (await fetch(`${base}/b/${token}`)).text(); assert.ok(page.includes('Δείγμα από τη δοκιμή') && !page.includes('Αληθινός')); assert.equal((await b.post('companies', { company: 'x', type: 'con' })).status, 401);
  assert.equal(calls.some(c => /try-/.test(JSON.stringify(c.body))), false);
});
test('deleting a company deletes everything in it', async () => {
  const c = await makeCompany('gone', { nikos: 1 }); assert.equal((await c.boss.post('company/delete', { name: 'άλλο', password: PASS })).code, 'name'); assert.equal((await c.boss.post('company/delete', { name: 'Εταιρεία gone', password: 'λάθος' })).code, 'wrong'); assert.equal((await c.boss.post('company/delete', { name: 'Εταιρεία gone', password: PASS })).status, 200);
  assert.equal((await c.nikos.state()).co, null); assert.equal((await c.boss.state()).co, null); assert.equal(await db.system(q => q.val(`SELECT count(*) FROM members WHERE id = $1`, [c.nikos.id])), 0); assert.equal((await c.boss.post('companies', { company: 'Ξανά', type: 'con', agree: true })).status, 200); assert.equal((await c.boss.state()).co.name, 'Ξανά');
});
test('the operator sees numbers, not people', async () => {
  const b = new Browser(); await b.post('signup', { company: 'LiveSkill', type: 'soft', name: 'Χειριστής', login: 'boss@liveskill.test', password: PASS, agree: true }); assert.equal((await b.get('admin')).status, 401); await db.system(q => q(`UPDATE users SET verified_at = now() WHERE login = 'boss@liveskill.test'`));
  const r = await b.get('admin'); assert.equal(r.status, 200); assert.ok(r.body.companies.length > 5); assert.equal(r.body.companies.find(c => c.name === 'Εταιρεία goals').confirmed, 1); assert.equal(r.body.companies.find(c => c.name === 'Εταιρεία goals').weeks[0], 1); assert.ok(!JSON.stringify(r.body).includes('nikos'));
});
test('the public pages open in both languages', async () => {
  for (const [path, word] of [['/', 'ποιος μπορεί'], ['/en', 'who can do'], ['/privacy?lang=el', 'Απόρρητο'], ['/privacy?lang=en', 'Privacy'], ['/terms?lang=en', 'Terms'], ['/data-agreement?lang=el', 'άρθρο 28'], ['/login', 'app.js'], ['/robots.txt', 'Sitemap'], ['/sitemap.xml', 'urlset'], ['/health', 'ok'], ['/sw.js', 'push'], ['/app.css', '--bg']]) { const r = await fetch(base + path), t = await r.text(); assert.equal(r.status, 200, path); assert.ok(t.includes(word), path); assert.ok(!t.includes('undefined'), path + ' says undefined'); }
  assert.equal((await fetch(base + '/nothing-here')).status, 404); assert.equal((await fetch(base + '/%E0%A4%A')).status, 404); assert.equal((await fetch(base + '/b/%E0%A4%A')).status, 400); assert.equal((await fetch(base + '/../src/config.js')).status, 404); assert.equal((await fetch(base + '/js/..%2f..%2fserver.js')).status, 404);
});
