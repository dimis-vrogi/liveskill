/* What the levels are called: every ready skill has its own names, and the employer can write others. */
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { makeCompany, base, db, end } from './helpers.js';
import { NAMES, levelNames } from '../public/js/levelnames.js';
import { TYPES, SHARED, LEVELS } from '../public/js/content.js';
import { LIBRARY } from '../public/js/suggest.js';
after(end);
const A = await makeCompany('names', { petros: 2, nikos: 1 }), id = A.first.id, get = async (b = A.boss) => (await b.state()).skills.find(s => s.id === id);

test('every ready skill has three names in both languages, all different and short', () => {
  const keys = [...Object.values(TYPES).flatMap(t => t.skills.map(s => s.id)), ...SHARED.map(s => s.id), ...LIBRARY.map(s => s.key)].filter((k, i, all) => all.indexOf(k) === i); assert.deepEqual(keys.filter(k => !NAMES[k]), []); assert.deepEqual(Object.keys(NAMES).filter(k => !keys.includes(k)), []);
  for (const [k, l] of Object.entries(NAMES)) { assert.equal(l.length, 3, k); for (const i of [0, 1]) { assert.equal(new Set(l.map(x => x[i])).size, 3, k); for (const x of l) assert.ok(x[i] && x[i].length <= 34, `${k} ${x[i]}`); } for (const x of l) { assert.ok(/[α-ω]/.test(x[0]), k); assert.ok(!/[α-ωΑ-Ω]/.test(x[1]), k); } }
});
test('a skill of their own uses the general names', () => assert.deepEqual(levelNames({ key: null }).map(x => x[1]), ['No experience', 'Beginner', 'Skilled', 'Expert']));
test('the employer renames the levels of a skill, one by one, and can go back', async () => {
  assert.equal((await A.boss.post(`skills/${id}`, { levels: [['', ''], ['Στρώνει μόνος', 'Lays alone'], ['', '']] })).status, 200); let s = await get(A.nikos); assert.deepEqual(levelNames(s).slice(1), [NAMES.c1[0], ['Στρώνει μόνος', 'Lays alone'], NAMES.c1[2]]);
  assert.ok((await A.boss.get('history')).body[0].text_el.includes('Στρώνει μόνος')); await A.boss.post(`skills/${id}`, { levels: NAMES.c1 }); assert.equal((await get()).levels, undefined);
  for (const b of [A.nikos, A.petros]) assert.equal((await b.post(`skills/${id}`, { levels: [['χ', 'x']] })).status, 403); assert.equal((await A.boss.post(`skills/${id}`, { levels: [['α'.repeat(300), 'x']] })).status < 500, true); await A.boss.post(`skills/${id}`, { levels: null });
});
test('a badge shows the name of the level and what it means', async () => {
  const { id: p } = await A.nikos.post('proofs', { skill: id, kind: 'photo', level: 2, note: 'x y z', ask: A.petros.id }); await A.petros.post(`proofs/${p}/answer`, { ok: true, feedback: 'Σωστό' }); const { token } = await A.nikos.post('badges', { skill: id }), h = await (await fetch(`${base}/b/${token}?lang=en`)).text();
  assert.ok(h.includes(`2, ${NAMES.c1[1][1]} (works alone)`)); assert.ok(LEVELS.length === 4);
});
