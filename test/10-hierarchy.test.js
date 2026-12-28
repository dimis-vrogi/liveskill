/* The hierarchy: whoever is above sees whoever is below, and nobody sees sideways or upwards. */
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { Browser, makeCompany, db, end, plus, flush, mails, jobs, base, PASS } from './helpers.js';
after(end);
/* boss -> petros -> anna -> manos, and boss -> kostas -> sofia */
const A = await makeCompany('tree', { petros: 1, anna: 1, manos: 0, kostas: 1, sofia: 1 }), s1 = A.first.id;
const under = (who, lead) => A.boss.post(`people/${who.id}`, { lead: lead.id ?? A.bossId });
for (const [w, l] of [[A.anna, A.petros], [A.manos, A.anna], [A.sofia, A.kostas]]) assert.equal((await under(w, l)).status, 200);
for (const b of ['petros', 'anna', 'manos', 'kostas', 'sofia']) { await A[b].post('certs', { name: `χαρτί ${b}`, expires: plus(300) }); await A[b].post('goals', { skill: s1, level: 3, due: plus(30), how: `στόχος ${b}` }); }
const rel = async (b, r) => (await b.state()).people.filter(p => p.rel === r).map(p => p.name).sort();
const range = `from=${plus(-30)}&to=${plus(0)}`;

test('each person sees the people below them, and upwards only names', async () => {
  assert.deepEqual(await rel(A.boss, 'below'), ['anna', 'kostas', 'manos', 'petros', 'sofia']); assert.deepEqual(await rel(A.boss, 'above'), []);
  assert.deepEqual(await rel(A.petros, 'below'), ['anna', 'manos']); assert.deepEqual(await rel(A.petros, 'above'), ['Αφεντικό tree']);
  assert.deepEqual(await rel(A.anna, 'below'), ['manos']); assert.deepEqual(await rel(A.anna, 'above'), ['petros', 'Αφεντικό tree'].sort());
  assert.deepEqual(await rel(A.manos, 'below'), []); assert.deepEqual(await rel(A.manos, 'above'), ['anna', 'petros', 'Αφεντικό tree'].sort());
  for (const [b, sees] of [[A.petros, ['petros', 'anna', 'manos']], [A.anna, ['anna', 'manos']], [A.manos, ['manos']], [A.kostas, ['kostas', 'sofia']]]) {
    const s = await b.state(), text = JSON.stringify(s), all = ['petros', 'anna', 'manos', 'kostas', 'sofia'];
    assert.equal(s.me.leads, sees.length > 1); assert.equal(s.me.manager, false);
    for (const n of all) { assert.equal(text.includes(`χαρτί ${n}`), sees.includes(n), `${sees[0]} and the certificate of ${n}`); assert.equal(text.includes(`στόχος ${n}`), sees.includes(n)); assert.equal(A[n].id in s.lev, sees.includes(n)); }
    assert.ok(!text.includes('@x.test') || !s.people.some(p => p.email), 'no contact details for a supervisor');
  }
  const m = JSON.stringify(await A.manos.state()); for (const n of ['kostas', 'sofia']) assert.ok(!m.includes(n) && !m.includes(A[n].id), 'a colleague next to me does not exist for me');
});
test('a supervisor opens, rates and helps only those below', async () => {
  assert.equal((await A.petros.get(`summary?member=${A.manos.id}&${range}`)).status, 200); for (const [b, x] of [[A.petros, A.sofia], [A.anna, A.petros], [A.kostas, A.anna]]) assert.equal((await b.get(`summary?member=${x.id}&${range}`)).status, 403);
  assert.equal((await A.petros.post(`people/${A.manos.id}/levels`, { levels: { [s1]: 1 } })).status, 200); assert.equal((await A.boss.state()).lev[A.manos.id][s1], 1);
  for (const [b, x] of [[A.petros, A.petros], [A.petros, A.kostas], [A.anna, A.petros], [A.petros, { id: A.bossId }]]) assert.equal((await b.post(`people/${x.id}/levels`, { levels: { [s1]: 3 } })).status, 403);
  assert.equal((await A.petros.post('certs', { member: A.anna.id, name: 'Από πάνω', expires: plus(90) })).status, 200); assert.equal((await A.petros.post('certs', { member: A.sofia.id, name: 'Ξένο' })).status, 403); assert.equal((await A.petros.post('certs', { member: A.bossId, name: 'Προς τα πάνω' })).status, 403);
});
test('only the employer adds, moves and removes people, or changes the company', async () => {
  for (const [path, data] of [['people', { people: [{ name: 'Νέος' }] }], [`people/${A.manos.id}`, { lead: A.petros.id }], [`people/${A.petros.id}`, { manager: true }], [`people/${A.manos.id}/leave`, {}], [`people/${A.manos.id}/invite`, {}], ['skills', { name: 'Κάτι' }], ['company', { name: 'Άλλο' }], ['team-goals', { skill: s1, people: 1, due: plus(9) }], ['steps', { side: 'co', steps: [{ text: 'κάτι' }] }]]) assert.equal((await A.petros.post(path, data)).status, 403, path);
  for (const p of ['history', 'company/export', 'import/template']) assert.equal((await A.petros.get(p)).status, 403, p);
});
test('nobody can be put under someone below them, under themselves, or in another company', async () => {
  const B = await makeCompany('other', { zoe: 1 });
  assert.equal((await under(A.petros, A.manos)).code, 'circle'); assert.equal((await under(A.petros, A.petros)).code, 'circle'); assert.equal((await under(A.petros, B.zoe)).status, 404); assert.equal((await B.boss.post(`people/${A.petros.id}`, { lead: B.zoe.id })).status, 404);
  assert.equal((await A.boss.state()).people.find(p => p.id === A.petros.id).lead, A.bossId);
});
test('a proof goes to someone above by name, or to whoever can confirm it without saying who', async () => {
  await A.boss.post(`people/${A.sofia.id}/levels`, { levels: { [s1]: 2 } }); let s = await A.manos.state(); assert.deepEqual(s.cover[s1], [6, 2, 1]); assert.deepEqual(Object.keys(s.can[s1]).sort(), [A.manos.id, A.anna.id, A.petros.id, A.bossId].sort());
  assert.equal((await A.manos.post('proofs', { skill: s1, kind: 'photo', level: 2, note: 'σε συνάδελφο', ask: A.sofia.id })).code, 'ask');
  const { id } = await A.manos.post('proofs', { skill: s1, kind: 'photo', level: 2, note: 'σε όποιον μπορεί', ask: null }); s = await A.sofia.state();
  assert.equal(s.proofs.find(p => p.id === id).note, 'σε όποιον μπορεί'); assert.deepEqual(s.people.filter(p => p.rel === 'guest').map(p => p.name), ['manos']); assert.equal(s.lev[A.manos.id], undefined);
  for (const b of [A.anna, A.petros, A.kostas]) assert.ok(!JSON.stringify(await b.state()).includes('σε όποιον μπορεί')); assert.equal((await A.petros.state()).asks.length, 1); assert.equal((await A.kostas.state()).asks.length, 0);
  assert.equal((await A.kostas.post(`proofs/${id}/nudge`)).status, 403);
  assert.equal((await A.sofia.post(`proofs/${id}/answer`, { ok: true, feedback: 'Σωστό' })).status, 200); for (const [b, n] of [[A.anna, 1], [A.petros, 1], [A.boss, 1], [A.kostas, 0]]) assert.equal((await b.state()).proofs.filter(p => p.id === id).length, n);
  assert.equal((await A.kostas.post(`proofs/${id}/void`, { reason: 'δεν μου αρέσει' })).status, 404); assert.equal((await A.petros.post(`proofs/${id}/void`, { reason: 'Λάθος φωτογραφία' })).status, 200);
});
test('full access is given only by the employer, and never reaches the employer’s own record', async () => {
  await A.boss.post('certs', { name: 'χαρτί εργοδότη', expires: plus(200) }); assert.equal((await A.boss.post(`people/${A.kostas.id}`, { manager: true })).status, 200); const s = await A.kostas.state();
  assert.equal(s.me.manager, true); assert.deepEqual(await rel(A.kostas, 'below'), ['anna', 'manos', 'petros', 'sofia']); assert.ok(!JSON.stringify(s).includes('χαρτί εργοδότη')); assert.equal(s.lev[A.bossId], undefined);
  assert.equal((await A.kostas.post(`people/${A.petros.id}`, { manager: true })).status, 403); assert.equal((await A.kostas.post(`people/${A.bossId}`, { title: 'Χακ' })).status, 404); assert.equal((await A.kostas.post('people', { people: [{ name: 'Νέα από HR' }] })).status, 200);
  assert.ok((await rel(A.manos, 'above')).includes('kostas'), 'whoever can see me is named to me'); assert.equal((await A.boss.post(`people/${A.kostas.id}`, { manager: false })).status, 200); assert.deepEqual(await rel(A.kostas, 'below'), ['sofia']);
});
test('reminders about certificates go to those above that person, and nobody else', async () => {
  await A.manos.post('certs', { name: 'Λήγει σύντομα', expires: plus(5) }); await jobs.daily(db); await flush();
  for (const [n, k] of [['anna', 1], ['petros', 1], ['boss', 1], ['kostas', 0], ['sofia', 0]]) assert.equal(mails(`${n}-tree@x.test`).filter(m => JSON.stringify(m.body).includes('Λήγει σύντομα')).length > 0, !!k, n);
});
test('a supervisor’s calendar holds only their people', async () => {
  const get = async b => (await fetch((await b.post('calendar', { side: 'co' })).url.replace(/^https?:\/\/[^/]+/, base))).text(); const p = (await get(A.petros)).replace(/\r\n /g, ''); assert.ok(p.includes('anna') && p.includes('manos') && !p.includes('sofia')); assert.equal((await A.manos.post('calendar', { side: 'co' })).status, 403);
});
test('when a supervisor leaves, their people move up', async () => {
  assert.equal((await A.boss.post(`people/${A.anna.id}/leave`)).status, 200); let s = await A.boss.state(); assert.equal(s.people.find(p => p.id === A.manos.id).lead, A.petros.id); assert.deepEqual(await rel(A.petros, 'below'), ['anna', 'manos']);
  assert.equal((await A.boss.post(`people/${A.anna.id}/back`)).status, 200); assert.equal((await A.petros.post('me/delete', { password: PASS })).status, 200); s = await A.boss.state(); for (const x of [A.anna, A.manos]) assert.equal(s.people.find(p => p.id === x.id).lead, A.bossId);
});
test('an Excel file can say who reports to whom', async () => {
  const { guess, collect } = await import('../public/js/columns.js'), row = (...x) => x.map(t => t && { t }), rows = [row('Ονοματεπώνυμο', 'Θέση', 'Προϊστάμενος'), row('Ελένη Δήμου', 'Εργοδηγός', ''), row('Τάσος Ράπτης', 'Τεχνίτης', 'Δήμου Ελένη'), row('Ρένα Κάπου', '', 'Κανένας Γνωστός')], s = await A.boss.state();
  const g = guess(rows, { skills: [], certs: [], today: plus(0) }), r = collect([{ name: '', rows, ...g }], { people: s.people, certs: [], start: {} }); assert.deepEqual(r.people.map(p => p.newLead), [undefined, 'Ελένη Δήμου', undefined]); assert.equal(r.notes.length, 1);
  assert.equal((await A.boss.post('import', { people: r.people.map(p => ({ name: p.name, title: p.newTitle, lead: p.newLead || '' })) })).status, 200); const n = (await A.boss.state()).people, by = x => n.find(p => p.name === x); assert.equal(by('Τάσος Ράπτης').lead, by('Ελένη Δήμου').id); assert.equal(by('Ρένα Κάπου').lead, A.bossId);
  assert.equal((await A.boss.post('import', { people: [{ id: by('Ελένη Δήμου').id, name: 'x y', lead: 'Τάσος Ράπτης' }] })).code, 'circle');
});
