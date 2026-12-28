/* The two promises of LiveSkill: who sees what, and that nobody confirms themselves. */
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { makeCompany, Browser, db, end, plus, base, PASS } from './helpers.js';
after(end);
const A = await makeCompany('a', { nikos: 1, eleni: 2, petros: 0 }), B = await makeCompany('b', { anna: 2 });
const send = (who, x = {}) => who.post('proofs', { skill: A.first.id, kind: 'photo', level: 2, note: 'Πίνακας με 18 γραμμές', ask: A.eleni.id, ...x });

test('a new company gets the ready list of its type', () => { assert.equal(A.skills.filter(s => s.tech).length, 10); assert.equal(A.skills.filter(s => !s.tech).length, 6); });

let pid;
test('a waiting proof is seen by its sender and the colleague who was asked, and by nobody else', async () => {
  const r = await send(A.nikos); assert.equal(r.status, 200, JSON.stringify(r)); pid = r.id;
  const sees = async b => (await b.state()).proofs.some(p => p.id === pid);
  assert.equal(await sees(A.nikos), true); assert.equal(await sees(A.eleni), true); assert.equal(await sees(A.petros), false); assert.equal(await sees(A.boss), false); assert.equal(await sees(B.boss), false);
  const s = await A.boss.state(); assert.equal(s.asks.length, 1); assert.deepEqual(Object.keys(s.asks[0]).sort(), ['alone', 'ask', 'at', 'id', 'nudged', 's']);      /* the manager learns only that something waits */
});
test('nobody can confirm their own proof, or one above their level, or one of another company', async () => {
  assert.equal((await A.nikos.post(`proofs/${pid}/answer`, { ok: true, feedback: 'τέλειο' })).status, 403);
  assert.notEqual((await A.petros.post(`proofs/${pid}/answer`, { ok: true, feedback: 'τέλειο' })).status, 200);
  assert.notEqual((await B.boss.post(`proofs/${pid}/answer`, { ok: true, feedback: 'τέλειο' })).status, 200);
  assert.equal((await A.nikos.state()).lev[A.nikos.id][A.first.id], 1);
});
test('not even someone who already has the level confirms their own proof', async () => {
  const { id } = await A.eleni.post('proofs', { skill: A.first.id, kind: 'photo', level: 2, note: 'δική μου', ask: null }), r = await A.eleni.post(`proofs/${id}/answer`, { ok: true, feedback: 'μπράβο μου' }); assert.equal(r.status, 403); assert.equal(r.code, 'self');
  const mine = await A.boss.post('proofs', { skill: A.first.id, kind: 'photo', level: 2, note: 'του υπευθύνου', ask: A.eleni.id }); assert.equal((await A.boss.post(`proofs/${mine.id}/answer`, { ok: true, feedback: 'μπράβο μου' })).status, 403); await A.eleni.post(`proofs/${id}/remove`); await A.boss.post(`proofs/${mine.id}/remove`);
});
test('someone who lost the level can no longer confirm it', async () => {
  const { id } = await send(A.petros); await A.boss.post(`people/${A.eleni.id}/levels`, { levels: { [A.first.id]: 1 } }); const r = await A.eleni.post(`proofs/${id}/answer`, { ok: true, feedback: 'Σωστό' }); assert.equal(r.status, 403); assert.equal(r.code, 'level');
  await A.boss.post(`people/${A.eleni.id}/levels`, { levels: { [A.first.id]: 2 } }); await A.petros.post(`proofs/${id}/remove`);
});
test('a comment is required', async () => assert.equal((await A.eleni.post(`proofs/${pid}/answer`, { ok: true, feedback: ' ' })).status, 400));
test('a confirmed proof raises the level and the manager sees it', async () => {
  await A.nikos.post('goals', { skill: A.first.id, level: 2, due: plus(30), how: 'Δύο πίνακες' }); assert.equal((await A.eleni.post(`proofs/${pid}/answer`, { ok: true, feedback: 'Καθαρή σήμανση' })).status, 200);
  const s = await A.boss.state(), p = s.proofs.find(x => x.id === pid); assert.equal(s.lev[A.nikos.id][A.first.id], 2); assert.equal(p.byName, 'eleni'); assert.equal(p.fb, 'Καθαρή σήμανση'); assert.ok(s.goals.find(g => g.who === A.nikos.id).reached);
  assert.equal((await A.eleni.post(`proofs/${pid}/answer`, { ok: false, feedback: 'δεύτερη' })).status, 409);
});
test('a proof that is sent back stays between the two of them', async () => {
  const { id } = await send(A.petros, { note: 'κρυφό σχόλιο' }); assert.equal((await A.eleni.post(`proofs/${id}/answer`, { ok: false, feedback: 'Λείπει η σήμανση' })).status, 200);
  assert.equal(JSON.stringify(await A.boss.state()).includes('κρυφό σχόλιο'), false); assert.equal((await A.petros.state()).proofs.find(p => p.id === id).fb, 'Λείπει η σήμανση'); assert.equal((await A.petros.state()).lev[A.petros.id][A.first.id], 0);
  assert.equal(JSON.stringify((await A.boss.get('company/export')).body).includes('κρυφό σχόλιο'), false);
});
test('withdrawing a confirmation lowers the level and is written in the history', async () => {
  assert.equal((await A.petros.post(`proofs/${pid}/void`, { reason: 'λάθος' })).status, 404); assert.equal((await A.nikos.post(`proofs/${pid}/void`, { reason: 'λάθος' })).status, 404);
  assert.equal((await A.boss.post(`proofs/${pid}/void`, { reason: 'Ήταν άλλος πίνακας' })).status, 200); const s = await A.boss.state(); assert.equal(s.lev[A.nikos.id][A.first.id], 1); assert.equal(s.goals.find(g => g.who === A.nikos.id).reached, null);
  assert.ok((await A.boss.get('history')).body.some(h => h.text_el.includes('Ήταν άλλος πίνακας')));
});
test('employees do not see each other’s levels, goals or certificates', async () => {
  await A.eleni.post('certs', { name: 'Πρώτες βοήθειες', expires: plus(100) }); const s = await A.nikos.state();
  assert.deepEqual(Object.keys(s.lev), [A.nikos.id]); assert.ok(s.goals.every(g => g.who === A.nikos.id)); assert.equal(s.certs.length, 0); assert.equal(s.asks.length, 0); assert.ok(s.people.every(p => !('email' in p)));
  assert.equal((await A.nikos.get(`summary?member=${A.eleni.id}&from=${plus(-100)}&to=${plus(0)}`)).status, 403);
});
test('an employee cannot do what only a manager does', async () => {
  const id = A.nikos.id, sid = A.first.id, tries = { skills: { name: 'Χακ' }, [`skills/${sid}`]: { name: 'Χακ' }, [`skills/${sid}/remove`]: {}, people: { people: [{ name: 'Χακ' }] }, [`people/${id}`]: { manager: true }, [`people/${id}/levels`]: { levels: { [sid]: 3 } }, [`people/${A.eleni.id}/invite`]: {}, [`people/${A.eleni.id}/leave`]: {}, company: { name: 'Χακ' }, 'team-goals': { skill: sid, people: 1, level: 1, due: plus(9) }, 'company/delete': { name: 'x', password: PASS }, 'integrations/remove': { kind: 'slack' }, teams: { tenant: 'x' } };
  for (const [path, data] of Object.entries(tries)) assert.equal((await A.nikos.post(path, data)).status, 403, path);
  for (const path of ['history', 'company/export', 'admin']) assert.notEqual((await A.nikos.get(path)).status, 200, path); assert.equal((await A.nikos.state()).me.manager, false);
});
test('a manager of one company cannot touch another', async () => {
  const sid = A.first.id, id = A.nikos.id, cert = (await A.eleni.state()).certs[0].id, goal = (await A.nikos.state()).goals[0].id;
  for (const [path, data] of [[`skills/${sid}`, { name: 'Χακ' }], [`skills/${sid}/remove`, {}], [`skills/${sid}/restore`, {}], [`people/${id}`, { name: 'Χακ' }], [`people/${id}/levels`, { levels: { [B.first.id]: 3 } }], [`people/${id}/leave`, {}], [`people/${id}/delete`, {}], [`people/${id}/invite`, {}], [`certs/${cert}`, { name: 'Χακ' }], [`certs/${cert}/remove`, {}], ['certs', { member: id, name: 'Χακ' }], [`goals/${goal}/remove`, {}], ['switch', { member: id }]]) assert.ok([403, 404].includes((await B.boss.post(path, data)).status), path);
  assert.equal((await B.boss.post('proofs', { skill: sid, kind: 'photo', level: 1, note: 'x', ask: null })).status, 404); assert.equal((await B.boss.post('proofs', { skill: B.first.id, kind: 'photo', level: 1, note: 'x', ask: A.eleni.id })).status, 400);
  assert.equal((await B.boss.get(`summary?member=${id}&from=${plus(-10)}&to=${plus(0)}`)).status, 404); const s = JSON.stringify(await B.boss.state()); assert.ok(!s.includes(id) && !s.includes('nikos')); assert.ok(!JSON.stringify((await B.boss.get('company/export')).body).includes('nikos'));
});
test('a photo is seen by those who see its proof', async () => {
  const jpg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(200)]), up = async (b, data, type) => { const r = await b.raw('POST', '/api/files', data, { 'Content-Type': type, 'X-Name': encodeURIComponent('φωτό.jpg') }); return { status: r.status, ...(await r.json()) }; };
  assert.equal((await up(A.nikos, Buffer.from('<script>alert(1)</script>'), 'image/jpeg')).status, 415); const f = await up(A.nikos, jpg, 'image/jpeg'); assert.equal(f.status, 200);
  const see = async b => (await b.raw('GET', `/api/files/${f.id}`)).status; assert.equal(await see(A.nikos), 200); assert.equal(await see(A.eleni), 404);
  assert.equal((await A.petros.post('proofs', { skill: A.first.id, kind: 'photo', level: 1, file: f.id, ask: A.eleni.id })).status, 400);       /* someone else’s photo */
  const { id } = await send(A.nikos, { file: f.id, note: '' }); assert.equal(await see(A.eleni), 200); assert.equal(await see(A.boss), 404); assert.equal(await see(A.petros), 404); assert.equal(await see(B.boss), 404); assert.equal(await see(new Browser()), 401);
  await A.eleni.post(`proofs/${id}/answer`, { ok: true, feedback: 'Σωστό' }); assert.equal(await see(A.boss), 200); assert.equal((await A.boss.state()).proofs.find(p => p.id === id).file.name, 'φωτό.jpg');
});
test('without someone who has the level, a proof waits until the levels are entered', async () => {
  const s = A.skills[1].id, r = await A.nikos.post('proofs', { skill: s, kind: 'photo', level: 2, note: 'Μόνο εγώ' }); assert.equal(r.status, 200); assert.equal(r.alone, true);
  let b = await A.boss.state(); assert.ok(!b.proofs.some(p => p.id === r.id)); assert.equal(b.asks.find(a => a.id === r.id).alone, true); assert.ok(!JSON.stringify(b.asks).includes('Μόνο εγώ'));
  await A.boss.post(`people/${A.petros.id}/levels`, { levels: { [s]: 2 } }); assert.ok((await A.petros.state()).proofs.some(p => p.id === r.id)); b = await A.boss.state(); assert.equal(b.asks.find(a => a.id === r.id).alone, false);
  assert.equal((await A.petros.post(`proofs/${r.id}/answer`, { ok: true, feedback: 'Σωστά' })).status, 200); await A.boss.post(`people/${A.petros.id}/levels`, { levels: { [s]: null } });
});
test('a proof for anyone who can is seen by those who have the level', async () => {
  const { id } = await send(A.petros, { ask: null, level: 2 }), sees = async b => (await b.state()).proofs.some(p => p.id === id); assert.equal(await sees(A.eleni), true); assert.equal(await sees(A.boss), true); assert.equal(await sees(B.anna), false);
  assert.equal((await A.petros.post(`proofs/${id}/ask`, { member: A.petros.id })).status, 400); assert.equal((await A.petros.post(`proofs/${id}/ask`, { member: A.bossId })).status, 200); assert.equal(await sees(A.eleni), false); assert.equal((await A.petros.post(`proofs/${id}/remove`)).status, 200);
});
test('the database refuses on its own, even if the website’s code asked for too much', async () => {
  const nikos = { user: (await A.nikos.state()).me.user, member: A.nikos.id, company: await db.system(q => q.val(`SELECT company_id FROM members WHERE id = $1`, [A.nikos.id])) }, count = t => db.tx(nikos, q => q.val(`SELECT count(*) FROM ${t}`));
  for (const t of ['users', 'sessions', 'tokens', 'outbox', 'integrations', 'ext_users', 'phones', 'news', 'settings', 'history']) assert.equal(await count(t), 0, t); assert.equal(await count('companies'), 1);
  await assert.rejects(db.tx(nikos, q => q(`INSERT INTO proofs (company_id, member_id, skill_id, kind, level, state, by_id) VALUES ($1, $2, $3, 'photo', 3, 'ok', $4)`, [nikos.company, nikos.member, A.first.id, A.eleni.id])));
  await assert.rejects(db.tx(nikos, q => q(`UPDATE members SET manager = true WHERE id = $1`, [nikos.member]))); await assert.rejects(db.tx(nikos, q => q(`INSERT INTO levels (company_id, member_id, skill_id, start) VALUES ($1, $2, $3, 3)`, [nikos.company, nikos.member, A.skills[2].id])));
  await db.system(q => q(`INSERT INTO coach (user_id, member_id, question, answer) VALUES ($1, $2, 'ιδιωτικό', 'x')`, [nikos.user, nikos.member])); assert.equal(await count('coach'), 1); const boss = { user: (await A.boss.state()).me.user, member: A.bossId, company: nikos.company, manager: true };
  assert.equal(await db.tx(boss, q => q.val(`SELECT count(*) FROM coach`)), 0); assert.equal(await db.tx({ ...boss, user: null }, q => q.val(`SELECT count(*) FROM coach`)), 0);
  const b = { user: (await B.boss.state()).me.user, member: B.bossId, company: await db.system(q => q.val(`SELECT company_id FROM members WHERE id = $1`, [B.bossId])), manager: true };
  await assert.rejects(db.tx(b, q => q(`INSERT INTO levels (company_id, member_id, skill_id, start) VALUES ($1, $2, $3, 3)`, [b.company, b.member, A.first.id])), { code: 'LS003' }); await assert.rejects(db.tx(b, q => q(`INSERT INTO certs (company_id, member_id, name) VALUES ($1, $2, 'x')`, [b.company, nikos.member])), { code: 'LS003' }); await assert.rejects(db.tx(b, q => q(`INSERT INTO skills (company_id, name_el, name_en) VALUES ($1, 'x', 'x')`, [nikos.company])));
});
test('requests from other websites are refused', async () => {
  const x = path => fetch(base + path, { method: 'POST', headers: { Cookie: A.boss.cookie, Origin: 'https://evil.test', 'Content-Type': 'application/json' }, body: '{}' }); assert.equal((await x('/api/logout')).status, 403); assert.equal((await x('/api/company')).status, 403); assert.equal((await A.boss.state()).me.manager, true);
  const r = await fetch(base + '/api/company', { method: 'POST', headers: { Cookie: A.boss.cookie, 'Content-Type': 'text/plain' }, body: '{"name":"x"}' }); assert.equal(r.status, 415);
});
test('without signing in there is nothing', async () => { const x = new Browser(); assert.equal((await x.get('state')).status, 401); assert.equal((await x.post('proofs', {})).status, 401); assert.equal((await x.raw('GET', '/slack/install')).status, 302); assert.equal((await x.get('nothing')).status, 404); });
