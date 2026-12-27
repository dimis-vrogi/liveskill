/* Suggestions and the plan: the rules, the AI's answers, who can read what, and a third kind of company. */
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { Browser, makeCompany, PASS, plus, mails, flush, end, db, base, calls, answers } from './helpers.js';
import { suggest, world, ideas, hows, WANTS, MORE } from '../public/js/suggest.js';
import { TYPES, KINDS, SHARED, COURSES, tasksFor } from '../public/js/content.js';
import { check } from '../src/suggest.js';

after(end);
const A = await makeCompany('p', { nikos: 2, eleni: 1 }, 'pm');
const ai = () => calls.filter(c => c.path === '/claude/v1/messages'), last = () => ai().at(-1).body, count = (t, where = 'true', args = []) => db.system(q => q.val(`SELECT count(*) FROM ${t} WHERE ${where}`, args));
async function trial(type, side) { const b = new Browser(), r = await b.raw('POST', '/try', `type=${type}&side=${side}&lang=el`, { 'Content-Type': 'application/x-www-form-urlencoded' }); assert.equal(r.status, 302); return b; }

/* ---------- the rules ---------- */
test('every ready example gets an answer that fits the example team, in both languages', async () => {
  for (const type of KINDS) for (const side of ['me', 'co']) {
    const D = await (await trial(type, side)).state(), w = world(D, side), on = new Map(w.skills.map(s => [s.id, s])), names = D.people.map(p => p.name);
    for (const text of [['', ''], ...WANTS[type][side].filter(x => x.say).map(x => x.say)]) for (const months of [1, 3, 6]) {
      const [a, b] = text.map(x => suggest(w, side, x, months)), tag = `${type} ${side} ${text[1]}`; assert.deepEqual(a.skills, b.skills, tag); assert.deepEqual(a.steps, b.steps, tag); assert.equal(a.note, '', tag);
      assert.ok(a.skills.length >= 1 && a.skills.length <= 4 && a.steps.length >= 2 && a.steps.length <= 5, `${tag} ${a.skills.length} ${a.steps.length}`);
      for (const s of a.skills) { assert.ok(s.why.every(x => x.length > 5), tag); if (s.id) { assert.ok(on.has(s.id)); if (side === 'me') assert.ok(s.to > (w.mine[s.id] ?? 0) && s.to <= 3); } else assert.ok(MORE[type].some(m => m.key === s.ready) && s.good.length === 2); }
      for (const s of a.steps) { assert.ok(s.text.length === 2 && s.text.every(x => x.length > 5 && x.length <= 240 && !/undefined|\.\./.test(x)), `${tag}: ${s.text}`); assert.ok(s.days >= 1 && s.days <= Math.max(35, months * 30), `${tag} ${s.days}`); if (s.skill) assert.ok(on.has(s.skill)); if (s.course) assert.ok(COURSES.some(c => c.url === s.course)); if (side === 'co') assert.ok(!names.some(n => s.text.join().includes(n)), 'the company’s steps name nobody'); }
    }
  }
});
test('it says when nothing matches, and when they are already at the top', async () => {
  const D = await (await trial('pm', 'me')).state(), w = world(D, 'me'), p2 = w.skills.find(s => s.key === 'p2'), one = suggest(w, 'me', 'να γίνω αστροναύτης'); assert.equal(one.note, 'none'); assert.ok(one.skills.length);
  const top = { ...w, mine: { ...w.mine, [p2.id]: 3, [w.skills.find(s => s.key === 'p3').id]: 3 } }; assert.equal(suggest(top, 'me', 'έλεγχο κόστους').note, 'top');
  const bim = suggest(w, 'me', 'Θέλω να μάθω BIM'); assert.equal(bim.skills.at(-1).ready, 'x1'); assert.equal(suggest({ ...w, skills: [...w.skills, { id: 'n', key: 'x1', name: ['Συντονισμός BIM', 'BIM coordination'], good: ['', ''], tech: true, need: 2 }] }, 'me', 'BIM').skills.some(s => s.ready), false, 'a skill that is on the list is not suggested as new');
  const listed = { ...w, can: { ...w.can }, skills: [...w.skills, { id: 'n', key: 'x1', name: ['Συντονισμός BIM', 'BIM coordination'], good: ['', ''], tech: true, need: 2 }] }; for (const side of ['me', 'co']) assert.ok(suggest(listed, side, 'Ο πελάτης ζητά BIM').skills.some(s => s.id === 'n'), `${side}: once it is on the list, it is found there`);
  const own = { ...w, skills: [...w.skills, { id: 'n', key: null, name: ['Τοπογραφική αποτύπωση', 'Τοπογραφική αποτύπωση'], good: ['', ''], tech: true, need: 1 }] }; assert.equal(suggest(own, 'me', 'να μάθω τοπογραφικές εργασίες').skills[0].id, 'n', 'a skill that the company wrote itself is found by its name');
  assert.ok(ideas(w).length === 3 && ideas(w).some(x => !x.s.tech)); for (const to of [1, 2, 3]) assert.ok(hows(w, p2, to).length && hows(w, p2, to).every(x => x.length === 2 && x.every(y => y.length > 5 && y.length <= 160)));
});
test('every ready skill has a practice step of its own', () => { for (const s of [...KINDS.flatMap(k => TYPES[k].skills), ...SHARED]) for (const n of [1, 2]) { const [a] = tasksFor(s.id, n); assert.equal(tasksFor(s.id, n).length, 3, s.id); assert.ok(a.length === 2 && a.every(x => x.length > 20 && x.length <= 240), s.id); } });
test('what the AI sends back is checked before anyone sees it', () => {
  const codes = new Map([['S1', { id: 'a', name_el: 'Έλεγχος κόστους', name_en: 'Cost control', tech: true }], ['S2', { id: 'b', name_el: 'Επικοινωνία', name_en: 'Communication', tech: false }], ['S3', { id: 'c', name_el: 'Ασφάλεια', name_en: 'Safety', tech: true }]]), courses = new Map([['K1', { url: 'https://ok.example' }]]), set = { type: 'pm', codes, courses, months: 3 };
  const long = 'λέξη '.repeat(100), raw = { skills: [{ code: 's1', name: 'κάτι άλλο', why: '**Γιατί** ναι' }, { code: 'S1', name: '', why: 'δεύτερη φορά' }, { code: 'S9', name: 'cost CONTROL', why: 'ίδια με το S1' }, { code: 'S3', name: '', why: 'είναι ήδη στο 3' }, { code: '', name: 'Συντονισμός bim', proof: long, why: long }, { code: '', name: 'Δεύτερη νέα', why: 'πολλές νέες' }, null, 'x'], steps: [{ text: 'Κάνε αυτό.', days: 9000, code: 'S1', course: 'K1' }, { text: 'Κάνε αυτό.', days: 1 }, { text: 'Άλλο ένα.', days: 'τρεις', code: 'S77', course: 'http://evil.example' }, { text: 'x' }] };
  const me = check(raw, { ...set, side: 'me', mine: { a: 1, c: 3 } }); assert.deepEqual(me.skills.map(s => [s.id, s.to, s.ready]), [['a', 2, undefined], [undefined, undefined, 'x1']]); assert.equal(me.skills[0].why, 'Γιατί ναι'); assert.ok(me.skills[1].why.length <= 261 && me.skills[1].good.length <= 161);
  assert.deepEqual(me.steps, [{ text: 'Άλλο ένα.', days: 7 }, { text: 'Κάνε αυτό.', days: 90, skill: 'a', course: 'https://ok.example' }]);
  const co = check({ skills: [{ code: 'S2', why: 'κοινή δεξιότητα' }, { code: 'S3', why: 'λείπει' }], steps: [] }, { ...set, side: 'co' }); assert.deepEqual(co.skills, [{ id: 'c', why: 'λείπει' }]);
  for (const bad of [null, {}, { skills: 'x', steps: 4 }, { skills: [{ code: 'S9', name: '', why: 'αα' }], steps: [{}] }]) assert.throws(() => check(bad, { ...set, side: 'me' }));
});

/* ---------- the plan ---------- */
test('a third kind of company, and an unknown kind becomes the first', async () => {
  assert.equal(A.company.type, 'pm'); assert.deepEqual(A.skills.filter(s => s.tech).map(s => s.key), TYPES.pm.skills.map(s => s.id)); const soft = await makeCompany('q', {}, 'soft'); assert.equal((await soft.boss.post('company', { type: 'pm' })).status, 200); const s = await soft.boss.state(); assert.equal(s.co.type, 'pm'); assert.ok(s.skills.some(x => x.key === 'p4' && !x.off) && s.skills.some(x => x.key === 'd1'));
  assert.equal((await (await trial('zzz', 'co')).state()).co.type, 'pm'); await assert.rejects(db.system(q => q(`UPDATE companies SET type = 'zzz' WHERE id = (SELECT id FROM companies LIMIT 1)`)));
});
test('someone’s own plan is theirs alone', async () => {
  const add = (b, side, steps) => b.post('steps', { side, steps }), url = COURSES[0].url; let r = await add(A.nikos, 'me', [{ text: 'Κράτα το πρόγραμμα έναν μήνα', due: plus(10), skill: A.first.id, course: url }, { text: 'Χωρίς ημερομηνία', course: 'https://evil.example' }, { text: 'Χωρίς ημερομηνία' }, { text: 'Χωρίς ημερομηνία', skill: A.first.id }]); assert.equal(r.status, 200, JSON.stringify(r)); assert.equal(r.added, 3, 'the same words count once for each skill');
  assert.equal((await add(A.nikos, 'me', [{ text: 'Χωρίς ημερομηνία' }])).added, 0, 'the same open step is not added twice'); let mine = (await A.nikos.state()).steps; assert.equal(mine.length, 3); assert.deepEqual([mine[0].course, mine[0].s, mine[0].due, mine[1].course], [url, A.first.id, plus(10), '']); const id = mine[0].id;
  for (const other of [A.eleni, A.boss]) { const s = await other.state(); assert.ok(!JSON.stringify(s).includes('Κράτα το πρόγραμμα')); assert.equal((await other.post(`steps/${id}`, { done: true })).status, 404); assert.equal((await other.post(`steps/${id}/remove`)).status, 404); }
  assert.ok(!JSON.stringify((await A.boss.get('company/export')).body).includes('Κράτα το πρόγραμμα')); assert.ok(JSON.stringify((await A.nikos.get('me/export')).body.plan).includes('Κράτα το πρόγραμμα'));
  assert.equal((await A.nikos.post(`steps/${id}`, { done: true })).status, 200); mine = (await A.nikos.state()).steps; assert.ok(mine.find(x => x.id === id).done); await A.nikos.post(`steps/${id}`, { done: false }); assert.equal((await A.nikos.state()).steps.find(x => x.id === id).done, null);
  assert.equal((await A.nikos.post(`steps/${mine[0].id}/remove`)).status, 200); assert.equal((await A.nikos.state()).steps.length, 2);
  assert.equal((await add(A.nikos, 'me', [])).status, 400); assert.equal((await add(A.nikos, 'me', [{ text: 'xx' }])).status, 400); assert.equal((await add(A.nikos, 'me', [{ text: 'κακή μέρα', due: '2027-02-31' }])).code, 'date'); assert.equal((await add(A.nikos, 'me', [{ text: 'ξένη δεξιότητα', skill: '00000000-0000-4000-8000-000000000000' }])).status, 404);
  for (let i = 0; i < 3; i++) r = await add(A.nikos, 'me', [...Array(10)].map((_, j) => ({ text: `βήμα ${i} ${j}` }))); assert.equal(r.code, 'many'); assert.equal((await new Browser().post('steps', { side: 'me', steps: [{ text: 'xxx' }] })).status, 401);
});
test('the company’s plan is for its managers', async () => {
  assert.equal((await A.nikos.post('steps', { side: 'co', steps: [{ text: 'Κάτι για την εταιρεία' }] })).status, 403); assert.equal((await A.boss.post('steps', { side: 'co', steps: [{ text: 'Κλείστε ένα σεμινάριο', due: plus(4) }] })).status, 200); const s = (await A.boss.state()).steps; assert.deepEqual(s.map(x => [x.side, x.text]), [['co', 'Κλείστε ένα σεμινάριο']]);
  assert.ok(!(await A.nikos.state()).steps.some(x => x.side === 'co')); assert.equal((await A.nikos.post(`steps/${s[0].id}`, { done: true })).status, 404); assert.ok(JSON.stringify((await A.boss.get('company/export')).body.plan).includes('Κλείστε ένα σεμινάριο'));
  const B = await makeCompany('r'); assert.equal((await B.boss.state()).steps.length, 0); assert.equal((await B.boss.post(`steps/${s[0].id}/remove`)).status, 404);
  const mine = { user: (await A.nikos.state()).me.user, member: A.nikos.id, company: await db.system(q => q.val(`SELECT company_id FROM members WHERE id = $1`, [A.nikos.id])) }; await assert.rejects(db.tx(mine, q => q(`INSERT INTO steps (company_id, member_id, side, text) VALUES ($1, $2, 'co', 'x')`, [mine.company, mine.member]))); assert.equal(await db.tx({ ...mine, member: A.eleni.id, user: null }, q => q.val(`SELECT count(*) FROM steps`)), 0);
});
test('dated steps show in the calendar link of whoever can see them', async () => {
  await A.eleni.post('steps', { side: 'me', steps: [{ text: 'Διάβασε τον οδηγό', due: plus(6), skill: A.first.id }, { text: 'Χωρίς μέρα' }] }); const read = async (b, side) => { const { url } = await b.post('calendar', { side }); return (await (await fetch(url)).text()).replace(/\r\n /g, ''); };
  const me = await read(A.eleni, 'me'), co = await read(A.boss, 'co'); assert.ok(me.includes('SUMMARY:Διάβασε τον οδηγό') && !me.includes('Χωρίς μέρα') && !me.includes('Κλείστε ένα σεμινάριο')); assert.ok(co.includes('SUMMARY:Κλείστε ένα σεμινάριο') && !co.includes('Διάβασε τον οδηγό'));
});

/* ---------- a skill that is missing from the list ---------- */
test('an employee suggests a skill, and the manager adds it with one press', async () => {
  assert.equal((await A.eleni.post('wish', { name: 'Έλεγχος κόστους' })).code, 'twice'); assert.equal((await A.eleni.post('wish', { name: 'BIM coordination' })).status, 200); await A.eleni.post('wish', { name: 'bim Coordination' }); let s = await A.boss.state(), w = s.steps.filter(x => x.wish); assert.equal(w.length, 1); assert.deepEqual([w[0].wish, w[0].by], ['BIM coordination', 'eleni']); assert.ok(!(await A.eleni.state()).steps.some(x => x.wish));
  await flush(); assert.ok(mails('boss-p@x.test').some(m => m.body.subject.includes('BIM coordination')));
  assert.equal((await A.boss.post('skills', { ready: 'x1', need: 2 })).status, 200); s = await A.boss.state(); const k = s.skills.find(x => x.key === 'x1'); assert.deepEqual([k.name, k.good], [MORE.pm[0].name, MORE.pm[0].good]); assert.ok(s.steps.find(x => x.id === w[0].id).done, 'whoever asked for it got it'); assert.equal((await A.boss.post('skills', { ready: 'x1' })).code, 'twice');
  await A.boss.post('skills', { name: 'Τοπογραφικά', good: 'Σχέδιο με σημεία' }); assert.deepEqual((await A.boss.state()).skills.find(x => x.name[0] === 'Τοπογραφικά').good, ['Σχέδιο με σημεία', 'Σχέδιο με σημεία']); let r; for (let i = 0; i < 12; i++) r = await A.eleni.post('wish', { name: `δεξιότητα ${i}` }); assert.equal(r.code, 'slow');
});

/* ---------- the AI ---------- */
const good = { skills: [{ code: 'S2', name: 'x', proof: '', why: 'Γιατί {1} χρειάζεται βοήθεια.' }, { code: '', name: 'Διαπραγμάτευση', proof: 'Πρακτικό συνάντησης', why: 'Θα τη χρειαστείς με τους πελάτες.' }], steps: [{ text: 'Κάνε το δωρεάν μάθημα.', days: 14, code: 'S2', course: 'K1' }, { text: 'Ζήτα να κρατάς εσύ το πρόγραμμα.', days: 5, code: 'S1', course: '' }] };
test('an employee’s suggestions need their consent, and no name reaches the AI', async () => {
  const before = ai().length; assert.equal((await A.nikos.post('suggest', { side: 'me', text: 'x' })).code, 'consent'); assert.equal(ai().length, before); await A.nikos.post('me', { aiOk: true }); answers.claude = () => JSON.stringify(good);
  const r = await A.nikos.post('suggest', { side: 'me', text: 'Θέλω να βοηθάω eleni στην Εταιρεία p', months: 6 }); assert.equal(r.status, 200, JSON.stringify(r)); const body = last(), sent = JSON.stringify(body.messages), head = ai().at(-1).headers;
  assert.ok(!/eleni|nikos|Αφεντικό|Εταιρεία p/i.test(sent), sent); assert.match(sent, /Within 6 months/); assert.equal(head['anthropic-version'], '2026-10-21'); assert.equal(body.model, 'claude-haiku-5-5'); assert.ok(body.max_tokens >= 4000 && body.output_config.format.type === 'json_schema' && body.temperature === undefined);
  assert.equal(r.ai, true); assert.deepEqual(r.skills.map(x => [x.id, x.to, x.name]), [[A.skills.find(s => s.key === 'p2').id, 1, undefined], [undefined, undefined, 'Διαπραγμάτευση']]); assert.equal(r.skills[0].why, 'Γιατί eleni χρειάζεται βοήθεια.'); assert.deepEqual(r.steps.map(x => x.days), [5, 14]); assert.ok(COURSES.some(c => c.url === r.steps[1].course));
  assert.deepEqual((await A.nikos.state()).tips.me.steps, r.steps); for (const x of [await A.boss.state(), await A.eleni.state(), (await A.boss.get('company/export')).body]) assert.ok(!JSON.stringify(x).includes('Διαπραγμάτευση')); assert.ok(JSON.stringify((await A.nikos.get('me/export')).body.ai_suggestions).includes('Διαπραγμάτευση'));
  await A.nikos.post('suggest/clear', { side: 'me' }); assert.deepEqual((await A.nikos.state()).tips, {});
});
test('the company’s suggestions come from numbers, never from anybody’s details', async () => {
  assert.equal((await A.nikos.post('suggest', { side: 'co', text: 'x' })).status, 403); answers.claude = () => JSON.stringify({ skills: [{ code: 'S3', name: '', proof: '', why: 'Ένα έργο ακόμη.' }], steps: [{ text: 'Μιλήστε με {1} πριν φύγει.', days: 3, code: '', course: 'K1' }] });
  const r = await A.boss.post('suggest', { side: 'co', text: 'Φεύγει nikos τον Μάρτιο' }); assert.equal(r.status, 200, JSON.stringify(r)); const b = last(), sent = b.messages[0].content; assert.ok(!/nikos|eleni|Αφεντικό|Τεχνικός|Εταιρεία p/i.test(sent), sent); assert.match(sent, /1 work alone|2 work alone/); assert.match(sent, /People in the team: 3/); assert.match(b.system, /never score, rank or compare/);
  assert.equal(r.steps[0].text, 'Μιλήστε με nikos πριν φύγει.'); assert.equal(r.steps[0].course, undefined, 'courses are for employees'); assert.ok((await A.boss.state()).tips.co); assert.equal((await A.nikos.state()).tips.co, undefined);
});
test('when the AI fails or is off, nothing is saved and the page can fall back', async () => {
  const ask = () => A.boss.post('suggest', { side: 'co', text: 'x' }), had = await count('tips'); for (const bad of ['όχι json', '{}', '{"skills":[],"steps":[]}', '']) { answers.claude = () => bad; assert.equal((await ask()).code, 'ai', bad); }
  answers['/claude/v1/messages'] = () => ({ stop_reason: 'refusal', content: [] }); assert.equal((await ask()).code, 'ai'); answers['/claude/v1/messages'] = () => ({ stop_reason: 'max_tokens', content: [{ type: 'thinking', thinking: 'x' }] }); assert.equal((await ask()).code, 'ai'); answers['/claude/v1/messages'] = () => [{ error: { message: 'overloaded' } }, 529]; assert.equal((await ask()).code, 'ai');
  answers['/claude/v1/messages'] = () => ({ stop_reason: 'end_turn', content: [{ type: 'thinking', thinking: 'σκέψη' }, { type: 'text', text: JSON.stringify(good) }] }); assert.equal((await ask()).status, 200, 'thinking before the answer is fine'); delete answers['/claude/v1/messages']; assert.equal(await count('tips'), had);
  await A.boss.post('company', { ai: false }); answers.claude = () => JSON.stringify(good); assert.equal((await ask()).code, 'off'); assert.equal((await A.nikos.post('suggest', { side: 'me' })).code, 'off'); await A.boss.post('company', { ai: true });
  const t = await trial('pm', 'me'); let r; for (let i = 0; i < 7; i++) r = await t.post('suggest', { side: 'me', text: 'να γίνω διευθυντής' }); assert.equal(r.code, 'slow', 'a trial asks a few times a day');
});
test('deleting the account takes the plan and the suggestions with it', async () => {
  const user = (await A.nikos.state()).me.user; await A.nikos.post('suggest', { side: 'me', text: 'x' }); assert.ok(await count('tips', 'user_id = $1', [user])); assert.ok(await count('steps', `side = 'me' AND member_id = $1`, [A.nikos.id])); assert.equal((await A.nikos.post('me/delete', { password: PASS })).status, 200); assert.equal(await count('tips', 'user_id = $1', [user]), 0); assert.equal(await count('steps', `side = 'me' AND member_id = $1`, [A.nikos.id]), 0); assert.ok(await count('steps', `side = 'co'`));
});
test('the pages open, and say who writes the suggestions', async () => { for (const p of ['/app/ideas', '/app/advice', '/js/ideas.js', '/js/suggest.js', '/privacy', '/en']) assert.equal((await fetch(base + p)).status, 200, p); assert.match(await (await fetch(base + '/privacy?lang=en')).text(), /writes suggestions/); });
