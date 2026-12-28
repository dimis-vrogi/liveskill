/* When nobody inside can confirm, someone outside can, through a link. And what must not get lost: names, languages, the coach's view of the list. */
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { base, db, Browser, makeCompany, answers, end } from './helpers.js';
import { alike } from '../src/adapt.js';
import { ideas, world } from '../public/js/suggest.js';
after(end);

const A = await makeCompany('out', { nikos: 0, eleni: null }), S = A.skills[1].id, form = (url, d, o = {}) => fetch(url, { method: 'POST', redirect: 'manual', headers: { Origin: base, 'Content-Type': 'application/x-www-form-urlencoded', ...o }, body: new URLSearchParams(d) });
const good = { name: 'Πέτρος Πελάτης', role: 'Πελάτης', feedback: 'Το είδα να δουλεύει', true: '1', answer: 'ok' }, send = async (b, level = 3, skill = S) => (await b.post('proofs', { skill, kind: 'photo', level, note: 'Πίνακας <b>στο</b> ισόγειο' })).id;
let url;
test('the owner can prove their own level through someone outside', async () => {
  const pid = await send(A.boss), r = await A.boss.post(`proofs/${pid}/vouch`); assert.equal(r.status, 200, JSON.stringify(r)); url = r.url; const page = await (await fetch(url)).text();
  assert.match(page, /Αφεντικό out/); assert.ok(page.includes('Πίνακας &lt;b&gt;στο&lt;/b&gt; ισόγειο')); assert.ok(!/@x\.test/.test(page), 'no address');
  for (const x of [{ name: '' }, { role: '' }, { feedback: '' }, { true: '' }, { answer: 'x' }]) assert.equal((await form(url, { ...good, ...x })).status, 400);
  assert.equal((await form(url, good, { Origin: 'https://evil.test' })).status, 403);
  assert.equal((await form(url, good, { Cookie: A.boss.cookie })).status, 403, 'not their own');
  assert.equal((await form(url, good)).status, 302);
  const s = await A.boss.state(), p = s.proofs.find(x => x.id === pid); assert.equal(p.state, 'ok'); assert.equal(p.outside, true); assert.equal(p.byName, 'Πέτρος Πελάτης (εκτός εταιρείας)'); assert.equal(s.lev[A.bossId][S], 3); assert.equal((await fetch(url)).status, 410, 'one answer only'); assert.equal((await form(url, good)).status, 410);
});
test('the link is only for the sender, only when nobody inside can, and a new one replaces the old', async () => {
  const pid = await send(A.nikos, 1, A.first.id); assert.equal((await A.nikos.post(`proofs/${pid}/vouch`)).code, 'inside'); assert.equal((await A.eleni.post(`proofs/${pid}/vouch`)).status, 404);
  const own = A.skills[2].id, p2 = await send(A.nikos, 1, own), one = (await A.nikos.post(`proofs/${p2}/vouch`)).url, two = (await A.nikos.post(`proofs/${p2}/vouch`)).url; assert.equal((await fetch(one)).status, 410); assert.equal((await fetch(two)).status, 200); assert.equal((await A.boss.post(`proofs/${p2}/vouch`)).status, 404);
  await form(two, { ...good, answer: 'back' }); const p = (await A.nikos.state()).proofs.find(x => x.id === p2); assert.equal(p.state, 'back'); assert.ok(!(await A.boss.state()).proofs.some(x => x.id === p2), 'the company does not see what was sent back');
});
test('the database refuses an outside confirmation from anyone but the server', async () => {
  const pid = await send(A.nikos, 1, A.skills[3].id), w = { user: await db.system(q => q.val(`SELECT user_id FROM members WHERE id = $1`, [A.nikos.id])), member: A.nikos.id, company: await db.system(q => q.val(`SELECT company_id FROM members WHERE id = $1`, [A.nikos.id])), manager: false };
  await assert.rejects(db.tx(w, q => q(`UPDATE proofs SET outside = true, state = 'ok', by_name = 'x' WHERE id = $1`, [pid])), /someone else/); await assert.rejects(db.tx(w, q => q(`UPDATE proofs SET outside = true WHERE id = $1`, [pid])), /someone else/);
});
test('a rename keeps the other language, and a name exists once', async () => {
  const find = async () => (await A.boss.state()).skills.find(s => s.id === S), was = (await find()).name; assert.equal((await A.boss.post(`skills/${S}`, { name: 'Νέο όνομα πίνακα' })).status, 200); assert.deepEqual((await find()).name, ['Νέο όνομα πίνακα', was[1]]);
  await A.boss.post(`skills/${S}`, { name: ['Πίνακας', 'Panel'] }); assert.deepEqual((await find()).name, ['Πίνακας', 'Panel']);
  assert.equal((await A.boss.post('skills', { name: ' ΠΙΝΑΚΑΣ ' })).status, 409); assert.equal((await A.boss.post(`skills/${A.skills[2].id}`, { name: 'πίνακας' })).status, 409);
  const r = await A.boss.post('skills', { ready: A.skills[1].key }); assert.equal(r.status, 409); assert.match(r.text[0], /Πίνακας/);
  assert.equal((await A.boss.post('skills', { name: 'Δική  μας' })).status, 200); assert.equal((await A.boss.post('skills', { name: 'δικη μασ' })).status, 409);
});
test('the coach knows the whole list, and weak pages are never sources', async () => {
  const seen = []; answers['/claude/v1/messages'] = b => { seen.push(b); return b.tools ? { stop_reason: 'end_turn', content: [{ type: 'text', text: 'Notes.', citations: ['https://www.indeed.com/a', 'https://bestjobs.example/b', 'https://site.example/c', 'https://www.elinyae.gr/d'].map(url => ({ url, title: url })) }] } : { stop_reason: 'end_turn', content: [{ type: 'text', text: b.output_config.format ? '{"skills":[],"steps":[]}' : 'Ναι.' }] }; };
  await A.eleni.post('me', { aiOk: true }); assert.equal((await A.eleni.post('coach', { q: 'Υπάρχει ο πίνακας;' })).status, 200); assert.match(seen.at(-1).messages[0].content, /no level yet but can set a goal:[^\n]*Πίνακας/);
  const name = { el: 'Κάτι καινούριο', en: 'Something new' }; answers['/claude/v1/messages'] = (old => b => b.output_config?.format && !b.tools ? { stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify({ name, good: name, safe: { el: '', en: '' }, first: name, alone: name }) }] } : old(b))(answers['/claude/v1/messages']);
  const r = await A.boss.post('skills/look', { name: 'Κάτι καινούριο' }); assert.deepEqual(r.links?.map(l => l.url), ['https://www.elinyae.gr/d', 'https://site.example/c']); assert.ok(seen.find(b => b.tools).tools[0].blocked_domains.includes('indeed.com')); delete answers['/claude/v1/messages'];
});
test('the coach may name the ready courses and the exercise of the skill it is asked about', async () => {
  const seen = []; answers['/claude/v1/messages'] = b => { seen.push(b); return { stop_reason: 'end_turn', content: [{ type: 'text', text: 'Ναι.' }] }; }; await A.eleni.post('coach', { q: 'Πώς μαθαίνω για τον πίνακα;' }); delete answers['/claude/v1/messages'];
  const x = seen[0].messages[0].content; assert.match(x, /Free courses you may recommend[^\n]*Schneider/); assert.match(x, /Exercises made for them:[^\n]*Πίνακας, to level 1/);
});
test('a skill under another name is recognised, and a different one is not', () => {
  for (const [a, b] of [['Διαχείριση υπεργολάβων', 'Συντονισμός υπεργολάβων'], ['Έλεγχος κόστους', 'Διαχείριση κόστους'], ['Site safety', 'Safety on site']]) assert.ok(alike(a, b), `${a} / ${b}`);
  for (const [a, b] of [['Έλεγχος κόστους', 'Έλεγχος ποιότητας'], ['Διαχείριση συμβάσεων', 'Διαχείριση κινδύνων'], ['Βαφή μαλλιών', 'Κούρεμα μαλλιών']]) assert.ok(!alike(a, b), `${a} / ${b}`);
});
test('somebody new is offered skills of the trade, not only the shared ones', async () => {
  const w = world(await A.eleni.state(), 'me'), got = ideas(w); assert.ok(got.some(x => x.s.tech)); assert.equal(got.length, 3);
});
