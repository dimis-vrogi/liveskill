/* Suggestions and the plan: the rules, the AI's answers, who can read what, and a third kind of company. */
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { Browser, makeCompany, PASS, plus, mails, flush, end, db, base, calls, answers } from './helpers.js';
import { alike, holds, numbersIn } from '../src/fit.js';
import { EXTRA, TOPICS } from '../public/js/extra.js';
import { search, firstPicks, suggest, world, ideas, hows, WANTS, MORE, LIBRARY, named } from '../public/js/suggest.js';
import { TYPES, KINDS, DEMOS, SHARED, COURSES, tasksFor, nearest } from '../public/js/content.js';
import { check } from '../src/suggest.js';

after(end);
const A = await makeCompany('p', { nikos: 2, eleni: 1 }, 'pm');
const ai = () => calls.filter(c => c.path === '/claude/v1/messages'), last = () => ai().at(-1).body, count = (t, where = 'true', args = []) => db.system(q => q.val(`SELECT count(*) FROM ${t} WHERE ${where}`, args));
async function trial(type, side) { const b = new Browser(), r = await b.raw('POST', '/try', `type=${type}&side=${side}&lang=el`, { 'Content-Type': 'application/x-www-form-urlencoded' }); assert.equal(r.status, 302); return b; }

/* a small team for the sectors that have no example team */
const invented = type => { const skills = [...TYPES[type].skills.map(s => ({ ...s, tech: true })), ...SHARED.map(s => ({ ...s, tech: false }))].map(s => ({ id: 'id-' + s.id, key: s.id, name: s.name, good: s.good, need: 2, tech: s.tech })); return { me: { member: 'a' }, co: { type }, people: [{ id: 'a', name: 'Άννα Μ.' }, { id: 'b', name: 'Βασίλης Κ.' }], skills, lev: { a: Object.fromEntries(skills.slice(0, 5).map(s => [s.id, 1])) }, can: Object.fromEntries(skills.slice(0, 4).map(s => [s.id, { b: 2 }])), goals: [], teamGoals: [], proofs: [], certs: [], asks: [] }; };

/* ---------- the rules ---------- */
test('every ready example gets an answer that fits the example team, in both languages', async () => {
  for (const type of KINDS) for (const side of ['me', 'co']) {
    const D = DEMOS.includes(type) ? await (await trial(type, side)).state() : invented(type), w = world(D, side), on = new Map(w.skills.map(s => [s.id, s])), names = D.people.map(p => p.name);
    for (const text of [['', ''], ...WANTS[type][side].filter(x => x.say).map(x => x.say)]) for (const months of [1, 3, 6]) {
      const [a, b] = text.map(x => suggest(w, side, x, months)), tag = `${type} ${side} ${text[1]}`; assert.deepEqual(a.skills, b.skills, tag); assert.deepEqual(a.steps, b.steps, tag); assert.equal(a.note, '', tag);
      assert.ok(a.skills.length >= 1 && a.skills.length <= 4 && a.steps.length >= 2 && a.steps.length <= 5, `${tag} ${a.skills.length} ${a.steps.length}`);
      for (const s of a.skills) { assert.ok(s.why.every(x => x.length > 5), tag); if (s.id) { assert.ok(on.has(s.id)); if (side === 'me') assert.ok(s.to > (w.mine[s.id] ?? 0) && s.to <= 3); } else assert.ok(LIBRARY.some(m => m.type === type && m.key === s.ready) && s.good.length === 2); }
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
test('every ready skill has a practice step of its own', () => { for (const s of [...KINDS.flatMap(k => TYPES[k].skills), ...SHARED]) for (const n of [1, 2]) { const [a] = tasksFor(s.id, n, s); assert.equal(tasksFor(s.id, n, s).length, 3, s.id); assert.notDeepEqual(tasksFor(s.id, n, s), tasksFor(null, n)); assert.ok(a.length === 2 && a.every(x => x.length > 20 && x.length <= 240), s.id); } });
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

/* ---------- sectors and skills of their own ---------- */
const src = (url, title) => ({ type: 'web_search_result_location', url, title, cited_text: '…' }), found = (...c) => ({ stop_reason: 'end_turn', content: [{ type: 'server_tool_use', id: 's1', name: 'web_search', input: { query: 'x' } }, { type: 'web_search_tool_result', tool_use_id: 's1', content: [] }, { type: 'text', text: 'Hairdressers patch test colour before use.', citations: c }] });
const reply = x => ({ stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(x) }] }), P = (el, en) => ({ el, en });
const SKILL = (el, en) => ({ name: P(el, en), good: P('Φωτογραφία του αποτελέσματος', 'Photo of the result'), safe: P('', ''), first: P('Δες μία βαφή από την αρχή ως το τέλος.', 'Watch one colouring from start to end.'), alone: P('Κάνε μία βαφή και δείξε τη στον υπεύθυνο.', 'Do one colouring and show it to your manager.') });
const both = fn => { answers['/claude/v1/messages'] = b => b.tools ? fn.web(b) : reply(fn.ask(b)); };
async function founder(type, sector) { const b = new Browser(), r = await b.post('signup', { name: 'Ρένα Κομμωτή', login: `rena${Math.random().toString(36).slice(2, 8)}@example.gr`, password: PASS, company: 'Ψαλίδι Ρένας', type, sector, agree: true, lang: 'el' }); return Object.assign(b, { signed: r }); }

test('the ready lists are complete: one key, one name in a sector, both languages, words without accents', () => {
  assert.equal(new Set(LIBRARY.map(s => s.key)).size, LIBRARY.length); assert.ok(KINDS.length === 13);
  for (const k of KINDS) { const T = TYPES[k], list = [...T.skills, ...MORE[k], ...EXTRA[k]]; for (const f of ['name', 'short', 'usual', 'confirms', 'remind', 'audit']) assert.ok(T[f].length === 2 && T[f].every(Boolean), `${k} ${f}`); assert.equal(new Set(list.map(s => s.name[0])).size, list.length, k); assert.ok(T.certs.length >= 3 && T.kinds.length >= 3 && T.skills.length >= 7, k);
    for (const s of list) { assert.ok([s.name, s.good].every(x => x.length === 2 && x.every(y => y.length > 1 && y.length <= 160)), s.key || s.id); for (const w of s.words || []) assert.ok(/^[a-zα-ω0-9 /]+$/.test(w) && !/ς/.test(w), `${k}: ${w}`); } }
  for (const [say, k] of [['Ξενοδοχείο στη Νάξο', 'hosp'], ['Λογιστικό γραφείο', 'fin'], ['Dental clinic', 'care'], ['Ηλεκτρολογικές εγκαταστάσεις', 'con'], ['Εταιρεία λογισμικού', 'soft'], ['Κομμωτήριο', undefined], ['', undefined]]) assert.equal(nearest(say), k, say);
});
test('a company can write its own sector, at sign-up and later', async () => {
  const a = await founder('other', 'Κομμωτήριο'); assert.equal(a.signed.status, 200, JSON.stringify(a.signed)); let D = await a.state(); assert.deepEqual([D.co.type, D.co.sector], ['other', 'Κομμωτήριο']); assert.equal(D.skills.length, 13);
  const h = await founder('other', 'Μικρό ξενοδοχείο'); D = await h.state(); assert.deepEqual([D.co.type, D.co.sector], ['hosp', 'Μικρό ξενοδοχείο']); assert.ok(D.skills.some(s => s.key === 'h1'));
  assert.equal((await founder('other', ' ')).signed.status, 400); assert.equal((await founder('hosp', 'αγνοείται')).signed.status, 200);
  assert.equal((await a.post('company', { type: 'other', sector: 'Ηλεκτρολογικό κατάστημα' })).status, 200); D = await a.state(); assert.equal(D.co.sector, 'Ηλεκτρολογικό κατάστημα'); assert.ok(!D.skills.some(s => s.key === 'o1' && !s.off));
  assert.equal((await a.post('company', { type: 'shop' })).status, 200); D = await a.state(); assert.deepEqual([D.co.type, D.co.sector], ['shop', '']); assert.equal((await A.eleni.post('company', { type: 'other', sector: 'Άλλο πράγμα' })).status, 403);
});
test('the AI researches a sector and proposes, and the manager decides', async () => {
  const a = await founder('other', 'Κομμωτήριο Ρένας'), from = ai().length, evil = '<img src=x>';
  both({ web: () => found(src('https://ok.example/a', 'Οδηγός'), src('https://ok.example/a', 'Οδηγός'), src('javascript:alert(1)', 'κακό')), ask: () => ({ skills: [SKILL('Βαφή μαλλιών', 'Hair colouring'), SKILL('βαφή ΜΑΛΛΙΏΝ', 'Again'), SKILL('Εξυπηρέτηση πελατών', 'Customer service'), SKILL(evil, evil), { name: P('', '') }, null], certs: [P('Άδεια κομμωτή', 'Hairdresser’s licence'), P('', '')] }) });
  const r = await a.post('sector/look', {}); assert.equal(r.status, 200, JSON.stringify(r)); assert.deepEqual(r.skills.map(s => s.name[0]), ['Βαφή μαλλιών', evil]); assert.deepEqual(r.certs, [['Άδεια κομμωτή', 'Hairdresser’s licence']]); assert.deepEqual(r.links, [{ url: 'https://ok.example/a', title: 'Οδηγός' }]);
  const [web, ask] = ai().slice(from).map(x => x.body); assert.equal(web.tools[0].name, 'web_search'); assert.equal(web.tools[0].max_uses, 3); assert.ok(!web.output_config.format && ask.output_config.format && !ask.tools); assert.ok(ask.messages[0].content.includes('patch test')); for (const b of [web, ask]) assert.ok(!/Ρένα|Ψαλίδι/.test(JSON.stringify(b)), 'no names');
  assert.ok(!(await a.state()).skills.some(s => s.name[0] === 'Βαφή μαλλιών'), 'nothing is saved yet');
  await a.post('sector/look', {}); assert.equal(ai().slice(from).filter(x => x.body.tools).length, 1, 'the same search is not paid for twice');
  assert.equal((await a.post('skills/many', { skills: r.skills.slice(0, 1), certs: r.certs, tidy: true })).added, 1); const D = await a.state(), s = D.skills.find(x => x.name[1] === 'Hair colouring'); assert.equal(s.practice.length, 2); assert.deepEqual(D.co.certs, r.certs); assert.ok(!D.skills.some(x => x.key === 'o1' && !x.off) && D.skills.some(x => x.key === 's1' && !x.off)); assert.equal(tasksFor(s.key, 1, s)[0][1], 'Watch one colouring from start to end.');
  assert.equal((await A.eleni.post('sector/look', {})).status, 403); assert.equal((await A.eleni.post('skills/many', { skills: [] })).status, 403);
});
test('a skill in their own words is looked up, changed and saved in both languages', async () => {
  let turn = 0; both({ web: b => ++turn === 1 ? { stop_reason: 'pause_turn', content: [{ type: 'text', text: 'Looking.' }] } : (assert.equal(b.messages.length, 2), found(src('https://ok.example/b', 'B'))), ask: () => SKILL('Θερμογραφία κτιρίων', 'Building thermography') });
  const r = await A.boss.post('skills/look', { name: 'θερμογραφία' }); assert.equal(r.status, 200, JSON.stringify(r)); assert.equal(turn, 2); assert.equal(r.links.length, 1); assert.deepEqual(r.name, ['Θερμογραφία κτιρίων', 'Building thermography']);
  const { links, status, ...x } = r; assert.equal((await A.boss.post('skills', { ...x, need: 1 })).status, 200); assert.equal((await A.boss.post('skills', { name: 'θερμογραφία ΚΤΙΡΊΩΝ' })).status, 409); let s = (await A.boss.state()).skills.find(s => s.name[1] === 'Building thermography'); assert.deepEqual([s.good[1], s.need, s.practice.length], ['Photo of the result', 1, 2]);
  assert.equal((await A.boss.post(`skills/${s.id}`, { good: 'Photo of the result', safe: 'Μόνο με κράνος', practice: null })).status, 200); s = (await A.boss.state()).skills.find(q => q.id === s.id); assert.deepEqual([s.good[0], s.safe, s.practice], ['Φωτογραφία του αποτελέσματος', ['Μόνο με κράνος', 'Μόνο με κράνος'], undefined]); assert.ok(tasksFor(s.key, 1, s)[0][0].includes('φωτογραφία του αποτελέσματος'));
  assert.equal((await A.boss.post('skills', { ready: named('Forklift driving').key })).status, 200); assert.ok((await A.boss.state()).skills.find(s => s.key === 'l3').safe[0].includes('άδεια'));
  assert.equal((await A.boss.post('skills/look', { name: 'x' })).status, 400); assert.equal((await A.eleni.post('skills/look', { name: 'θερμογραφία' })).status, 403);
});
test('without a search the AI still answers, and it says so', async () => {
  both({ web: () => [{ error: { message: 'web search is not enabled' } }, 400], ask: () => SKILL('Σκηνογραφία', 'Stage design') }); const r = await A.boss.post('skills/look', { name: 'Σκηνογραφία' }); assert.equal(r.status, 200, JSON.stringify(r)); assert.deepEqual(r.links, []);
  both({ web: () => found(), ask: () => ({ nonsense: 1 }) }); assert.equal((await A.boss.post('skills/look', { name: 'Κάτι άσχετο' })).status, 502); delete answers['/claude/v1/messages'];
});

test('the library is large, but shows five at first and never more than it should', async () => {
  assert.ok(LIBRARY.length >= 300); const all = LIBRARY.map(s => s.name[0].toLowerCase()); for (const [k, l] of Object.entries(EXTRA)) { assert.equal(l.length, 12, k); assert.equal(TOPICS[k].length, 3); for (const s of l) { assert.ok(s.topic >= 0 && s.topic < 3 && s.levels.length === 3 && s.words.length && all.indexOf(s.name[0].toLowerCase()) === all.lastIndexOf(s.name[0].toLowerCase()), s.key); assert.ok([...s.name, ...s.good, ...(s.safe || [])].every((x, i) => /[α-ωά-ώΑ-Ω]/.test(x) === (i % 2 === 0) || /^[\w/ ()-]+$/.test(x)), s.key); } }
  for (const k of KINDS) { const p = firstPicks(LIBRARY, k), five = p.slice(0, 5); assert.equal(p.length, MORE[k].length + 12); assert.ok(new Set(five.map(s => s.topic ?? 'more')).size >= 3, 'five of different kinds'); }
  for (const [q, type, name] of [['excel', 'pm', 'Spreadsheets (Excel)'], ['πλακάκια', 'con', 'Tiling and flooring'], ['κρασί', 'hosp', 'Wine and pairing'], ['painting', 'con', 'Painting'], ['εκτύπωση', 'mkt', 'Print production'], ['ΠΡΩΤΕΣ ΒΟΗΘΕΙΕΣ', 'con', 'First aid at work'], ['βάψιμο', 'pm', 'Painting']]) assert.ok(search(LIBRARY, q, type).slice(0, 3).some(s => s.name[1] === name), `${q}: ${search(LIBRARY, q, type).slice(0, 3).map(s => s.name[1])}`);
  assert.deepEqual(search(LIBRARY, 'ξξξξ', 'pm'), []); assert.deepEqual(search(LIBRARY, '  ', 'pm'), []);
  const c = await makeCompany('lib', {}); assert.equal((await c.boss.state()).skills.length, 16, 'a new company still starts with its short list'); const r = await c.boss.post('skills/many', { skills: [{ ready: 'con-11' }, { ready: 'other-5', need: 1 }] }); assert.equal(r.added, 2); const s = (await c.boss.state()).skills.find(x => x.key === 'con-11'); assert.equal(s.name[1], 'Tiling and flooring');
});
test('the manager asks the AI for skills in their own words, and gets only what the list is missing', async () => {
  const a = await founder('con'), from = ai().length;
  both({ web: () => found(src('https://ok.example/c', 'C')), ask: () => ({ skills: [SKILL('Φωτοβολταϊκά σε στέγη', 'Rooftop solar'), SKILL('Συντήρηση μετατροπέα', 'Inverter upkeep'), ...['Α', 'Β', 'Γ', 'Δ'].map(x => SKILL(`Κάτι άλλο ${x}`, `Something else ${x}`))], certs: [P('Άδεια', 'Licence')] }) });
  const r = await a.post('sector/look', { want: 'Παίρνουμε έργα με φωτοβολταϊκά, είπε η Ρένα' }); assert.equal(r.status, 200, JSON.stringify(r)); assert.equal(r.skills.length, 5); assert.deepEqual(r.certs, []); assert.equal(r.links.length, 1);
  const sent = ai().slice(from).map(x => JSON.stringify(x.body)); assert.ok(sent.every(x => x.includes('φωτοβολταϊκά') && !/Ρένα/.test(x)), 'what they wrote goes, the names do not');
  assert.equal((await a.post('skills/many', { skills: [{ ...r.skills[0], need: 2 }, { ready: 'con-11', need: 2 }] })).added, 2); assert.deepEqual((await a.state()).skills.find(s => s.name[1] === 'Rooftop solar').name, ['Φωτοβολταϊκά σε στέγη', 'Rooftop solar']);
  both({ web: () => found(src('https://ok.example/c', 'C')), ask: () => ({ skills: [SKILL('Φωτοβολταϊκά σε στέγη', 'Rooftop solar')], certs: [] }) }); assert.deepEqual((await a.post('sector/look', { want: 'φωτοβολταϊκά' })).skills, [], 'nothing missing is an answer too');
});

test('the AI knows what they told it, does not repeat what they turned down, and its answer gets a second look', async () => {
  const F = await makeCompany('fit', { eleni: 1 }), e = F.eleni, b = F.boss; const st = async x => (await x.state()).fit;
  assert.deepEqual(await st(b), { me: { about: '', no: [] }, co: { about: '', no: [] } }); assert.equal((await b.post('suggest/fit', { side: 'co', about: 'Φτιάχνουμε ξύλινα σπίτια στην Κρήτη, είμαστε 14' })).status, 200); assert.equal((await e.post('suggest/fit', { side: 'co', about: 'x' })).status, 403);
  await e.post('suggest/fit', { side: 'me', about: 'Θέλω να δουλεύω με ξύλο, όχι χαρτιά' }); await e.post('suggest/fit', { side: 'me', no: 'Ξυλόγλυπτα' }); assert.deepEqual(await st(e), { me: { about: 'Θέλω να δουλεύω με ξύλο, όχι χαρτιά', no: ['Ξυλόγλυπτα'] } });
  for (const x of [await b.state(), (await b.get('company/export')).body]) assert.ok(!JSON.stringify(x).includes('με ξύλο')); assert.ok(JSON.stringify((await e.get('me/export')).body.about_my_work).includes('με ξύλο')); assert.ok(JSON.stringify((await b.get('company/export')).body.company).includes('ξύλινα'));
  await e.post('me', { aiOk: true }); const draft = { skills: [{ code: '', name: 'Ξυλόγλυπτα', proof: 'Φωτογραφία', why: 'Θέλεις ξύλο.' }, { code: 'S1', name: '', proof: '', why: 'Σου λείπουν 97 αποδείξεις.' }, { code: 'S2', name: '', proof: '', why: 'Θέλεις να δουλεύεις με ξύλο.' }, { code: 'S3', name: '', proof: '', why: 'Κάτι γενικό.' }], steps: [{ text: 'Μέτρησε ένα δοκάρι με συνάδελφο.', days: 5, code: 'S2', course: '' }] };
  let n = 0; answers['/claude/v1/messages'] = x => x.tools ? found(src('https://ok.example/w', 'W')) : reply(n++ ? { ...draft, skills: draft.skills.slice(0, 3) } : draft); const from = ai().length, r = await e.post('suggest', { side: 'me', text: 'ξύλο' }); assert.equal(r.status, 200, JSON.stringify(r));
  const asks = ai().slice(from).map(x => x.body).filter(x => x.output_config?.format); assert.equal(asks.length, 2, 'a draft and a second look'); for (const a of asks) { assert.ok(a.messages[0].content.includes('ξύλινα σπίτια') && a.messages[0].content.includes('όχι χαρτιά') && a.messages[0].content.includes('Ξυλόγλυπτα')); } assert.ok(asks[1].messages[0].content.includes('Κάτι γενικό') && asks[1].system.includes('Take an item out'));
  assert.deepEqual(r.skills.map(s => s.why), ['Θέλεις να δουλεύεις με ξύλο.'], 'turned down, a number from nowhere, and what the second look took out');
  let m = 0; answers['/claude/v1/messages'] = x => x.tools ? found(src('https://ok.example/w', 'W')) : m++ ? [{ error: { message: 'overloaded' } }, 529] : reply(draft); const again = await e.post('suggest', { side: 'me', text: 'ξύλο' }); delete answers['/claude/v1/messages']; assert.equal(again.status, 200, 'without a second look, the first answer stands'); assert.ok(!again.skills.some(s => /97/.test(s.why)));
  answers.claude = () => 'Εντάξει.'; await e.post('coach', { q: 'Τι να μάθω;' }); assert.ok(last().messages[0].content.includes('όχι χαρτιά') && last().messages[0].content.includes('ξύλινα σπίτια'));
  await e.post('suggest/fit', { side: 'me', back: 'ξυλογλυπτα' }); assert.deepEqual((await st(e)).me.no, []); const user = (await e.state()).me.user; await e.post('me/delete', { password: PASS }); assert.equal(await count('tastes', 'user_id = $1', [user]), 0);
});
test('numbers and names are compared the way a person would', () => {
  const k = numbersIn('S7 Σκυρόδεμα: 12 work alone, {9} came, 2027-04-05'); assert.ok(holds('Το κάνουν 12 άτομα από 5 Απριλίου', k) && holds('Λείπουν 2', k)); assert.ok(!holds('Λείπουν 7', k) && !holds('Ήρθαν 9', k)); assert.ok(alike('Διαχείριση υπεργολάβων', 'Συντονισμός υπεργολάβων') && !alike('Έλεγχος κόστους', 'Έλεγχος ποιότητας'));
});
