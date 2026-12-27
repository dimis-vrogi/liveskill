/* Bringing in a company's own spreadsheet: reading the file, understanding its columns, and saving what the manager approved. */
globalThis.EXTRA_ENV = { RESEND_API_KEY: '', MAIL_FROM: '', SIGNUP_CODE: 'pilot' };
const { default: test, after } = await import('node:test'), { default: assert } = await import('node:assert/strict'), { deflateRawSync } = await import('node:zlib');
const { Browser, db, end, plus, PASS } = await import('./helpers.js'); after(end);
const { readBook, csv } = await import('../public/js/xlsx.js'), { dayOf, guess, collect } = await import('../public/js/columns.js'), { zip } = await import('../src/zip.js');

/* ---------- small Excel files, written the way Excel writes them ---------- */
const X = x => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;'), serial = d => Date.parse(d + 'T00:00:00Z') / 864e5 + 25569, D = day => ({ day }), HEAD = '<?xml version="1.0" encoding="UTF-8"?>', OD = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
function book(sheets, { more = {}, merged = '', mac = 0 } = {}) {
  const words = [], w = x => { const i = words.indexOf(x); return i < 0 ? words.push(x) - 1 : i; }, names = Object.keys(sheets), files = {};
  names.forEach((n, k) => { files[`xl/worksheets/sheet${k + 1}.xml`] = `${HEAD}<worksheet><sheetData>${sheets[n].map((r, i) => `<row r="${i + 1}">${r.map((x, c) => { const at = `r="${String.fromCharCode(65 + c)}${i + 1}"`; return x === null || x === '' ? '' : typeof x === 'number' ? `<c ${at}><v>${x}</v></c>` : x.day ? `<c ${at} s="1"><v>${serial(x.day) - mac * 1462}</v></c>` : `<c ${at} t="s"><v>${w(x)}</v></c>`; }).join('')}</row>`).join('')}</sheetData>${merged ? `<mergeCells count="1"><mergeCell ref="${merged}"/></mergeCells>` : ''}</worksheet>`; });
  Object.assign(files, {
    '[Content_Types].xml': `${HEAD}<Types/>`, '_rels/.rels': `${HEAD}<Relationships><Relationship Id="rId1" Type="${OD}/officeDocument" Target="xl/workbook.xml"/></Relationships>`, 'xl/workbook.xml': `${HEAD}<workbook xmlns:r="${OD}">${mac ? '<workbookPr date1904="1"/>' : ''}<sheets>${names.map((n, i) => `<sheet name="${X(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': `${HEAD}<Relationships>${names.map((n, i) => `<Relationship Id="rId${i + 1}" Type="${OD}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId90" Type="${OD}/styles" Target="styles.xml"/><Relationship Id="rId91" Type="${OD}/sharedStrings" Target="sharedStrings.xml"/></Relationships>`,
    'xl/styles.xml': `${HEAD}<styleSheet><cellXfs count="2"><xf numFmtId="0"/><xf numFmtId="14"/></cellXfs></styleSheet>`, 'xl/sharedStrings.xml': `${HEAD}<sst>${words.map(x => `<si><t xml:space="preserve">${X(x)}</t></si>`).join('')}</sst>`, ...more,
  });
  return squeeze(zip(files));
}
/* the same archive with its contents compressed, as Excel does */
function squeeze(z) {
  const parts = [], dir = []; let at = 0, i = 0;
  while (z.readUInt32LE(i) === 0x04034b50) { const n = z.readUInt16LE(i + 26), size = z.readUInt32LE(i + 18), h = Buffer.from(z.subarray(i, i + 30 + n)), raw = z.subarray(i + 30 + n, i + 30 + n + size), c = deflateRawSync(raw); h.writeUInt16LE(8, 8); h.writeUInt32LE(c.length, 18); const d = Buffer.alloc(46); d.writeUInt32LE(0x02014b50, 0); d.writeUInt16LE(20, 4); h.copy(d, 6, 4, 30); d.writeUInt32LE(at, 42); parts.push(h, c); dir.push(d, h.subarray(30)); at += h.length + c.length; i += 30 + n + size; }
  const e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(dir.length / 2, 8); e.writeUInt16LE(dir.length / 2, 10); e.writeUInt32LE(dir.reduce((s, b) => s + b.length, 0), 12); e.writeUInt32LE(at, 16); return Buffer.concat([...parts, ...dir, e]);
}
const lines = b => b.sheets.map(s => s.rows.map(r => r.map(c => c && (c.d || c.n === undefined ? c.d || c.t : c.n)))), code = async b => { try { await readBook(b); return 'read'; } catch (e) { return e.code || String(e); } };
const HAVE = { skills: [{ id: 'panel', name: ['Συρμάτωση πίνακα', 'Panel wiring'] }, { id: 'fault', name: ['Εντοπισμός βλάβης', 'Fault finding'] }], certs: [['Πρώτες βοήθειες', 'First aid'], ['Εργασία σε ύψος', 'Work at height']], today: '2026-12-27' };
const understand = async (file, now = {}, know = HAVE) => { const sheets = (await readBook(file)).sheets.map(s => ({ name: s.name, rows: s.rows, ...guess(s.rows, know) })); return { sheets, ...collect(sheets.filter(s => s.sure), { people: [], certs: [], start: {}, ...now }) }; };
const say = r => r.people.map(p => [p.name, p.newTitle, p.newEmail, p.certs.map(c => `${c.name} ${c.expires || '-'} ${c.what}`).join(', '), JSON.stringify(p.changes)].join(' | '));

test('an Excel file is read, with its dates, joined cells and hidden parts', async () => {
  const rows = [['Όνομα', 'Λήγει'], ['Μαρία Παππά', D('2027-03-15')], ['', D('2028-02-29')], ['Tom & «Jerry»', 4.5]];
  for (const mac of [0, 1]) assert.deepEqual(lines(await readBook(book({ 'Προσωπικό': rows }, { merged: 'A2:A3', mac }))), [[['Όνομα', 'Λήγει'], ['Μαρία Παππά', '2027-03-15'], ['Μαρία Παππά', '2028-02-29'], ['Tom & «Jerry»', 4.5]]]);
  const own = await readBook(book({ A: [['x', D('2027-01-02')]] }, { more: { 'xl/styles.xml': '<styleSheet><numFmts><numFmt numFmtId="170" formatCode="dd\\/mm\\/yyyy;@"/><numFmt numFmtId="171" formatCode="#,##0.00\\ &quot;day&quot;"/></numFmts><cellXfs><xf numFmtId="0"/><xf numFmtId="170"/></cellXfs></styleSheet>' } })); assert.equal(own.sheets[0].rows[0][1].d, '2027-01-02');
  const not = await readBook(book({ A: [['x', D('2027-01-02')]] }, { more: { 'xl/styles.xml': '<styleSheet><numFmts><numFmt numFmtId="171" formatCode="#,##0.00\\ &quot;day&quot;"/></numFmts><cellXfs><xf numFmtId="0"/><xf numFmtId="171"/></cellXfs></styleSheet>' } })); assert.equal(not.sheets[0].rows[0][1].d, undefined);
});
test('a file that cannot be read says why', async () => {
  const good = book({ A: [['Όνομα'], ['Μαρία Παππά']] }); assert.equal(await code(good), 'read');
  assert.equal(await code(Buffer.alloc(0)), 'empty'); assert.equal(await code(Buffer.from('d0cf11e0a1b11ae1', 'hex')), 'old'); assert.equal(await code(good.subarray(0, good.length - 60)), 'broken'); assert.equal(await code(Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex')), 'type');
  assert.equal(await code(Buffer.from('%PDF-1.7 abc')), 'type'); assert.equal(await code(Buffer.from('<html><table><tr><td>Μαρία</td></tr></table></html>')), 'kind'); assert.equal(await code(zip({ 'word/document.xml': '<x/>' })), 'type'); assert.equal(await code(zip({ 'content.xml': '<x/>', 'mimetype': 'ods' })), 'kind');
  const bomb = squeeze(zip({ '_rels/.rels': `<Relationships><Relationship Id="rId1" Type="${OD}/officeDocument" Target="xl/workbook.xml"/></Relationships>`, 'xl/workbook.xml': Buffer.alloc(90e6, 32) })); assert.ok(bomb.length < 1e6); assert.equal(await code(bomb), 'big', 'a small file that unpacks to a huge one');
});
test('a list saved as text is read in any letters', async () => {
  const want = [['Όνομα', 'Λήγει'], ['Παππά; Μαρία', '15/3/2027']], s = 'Όνομα;Λήγει\r\n"Παππά; Μαρία";15/3/2027\r\n', greek = Buffer.from([...s].map(ch => { const c = ch.codePointAt(0); return c < 128 ? c : ch === 'Ό' ? 0xbc : ch === 'ά' ? 0xdc : ch === 'ί' ? 0xdf : c - 0x2d0; }));
  for (const b of [Buffer.from(s), Buffer.from('\ufeff' + s), greek, Buffer.from('\ufeff' + s, 'utf16le')]) assert.deepEqual(lines(await readBook(b))[0].slice(0, 2), want);
  assert.deepEqual(csv('sep=|\na|"b ""c"""\n').map(r => r.map(c => c?.t))[0], ['a', 'b "c"']); assert.deepEqual(csv('a,b\n1,"2,5"\n')[1].map(c => c.n), [1, 2.5]); assert.equal(csv('a\tb\n')[0].length, 2);
});
test('dates are understood the ways people write them', () => {
  const d = (x, end) => { const r = dayOf({ t: x }, end); return r.day || (r.never ? 'never' : `? ${r.bad}`); };
  for (const [x, want] of Object.entries({ '15/3/2027': '2027-03-15', '15-03-27': '2027-03-15', '15.3.2027': '2027-03-15', '2027-03-15': '2027-03-15', '3/15/2027': '2027-03-15', '15 Μαρτίου 2027': '2027-03-15', '15 Μαΐου 2027': '2027-05-15', 'March 15, 2027': '2027-03-15', '1st June 2027': '2027-06-01', 'Αορίστου': 'never', 'Δεν λήγει': 'never', 'no expiry': 'never', '31/2/2027': '? 31/2/2027', 'σύντομα': '? σύντομα' })) assert.equal(d(x), want, x);
  assert.equal(d('02/2028', true), '2028-02-29'); assert.equal(d('2/2028'), '2028-02-01'); assert.equal(d('2028', true), '2028-12-31'); assert.equal(d('Ιούνιος 2027', true), '2027-06-30'); assert.deepEqual(dayOf({ t: '46461', n: 46461 }), { day: '2027-03-15' }); assert.deepEqual(dayOf(null), { never: true });
});
test('one row for each certificate', async () => {
  const r = await understand(book({ 'Προσωπικό': [['ΠΡΟΣΩΠΙΚΟ 2026'], ['Α/Α', 'ΟΝΟΜΑΤΕΠΩΝΥΜΟ', 'ΑΦΜ', 'ΕΙΔΙΚΟΤΗΤΑ', 'ΚΙΝΗΤΟ', 'ΠΙΣΤΟΠΟΙΗΤΙΚΟ', 'ΗΜ. ΕΚΔΟΣΗΣ', 'ΙΣΧΥΕΙ ΕΩΣ'], [1, 'ΠΑΠΠΑ, ΜΑΡΙΑ', 123456789, 'Εργοδηγός', 6912345678, 'Πρώτες βοήθειες', D('2024-03-15'), D('2027-03-15')], ['', '', '', '', '', 'Εργασία σε ύψος', '', 'αορίστου'], [2, 'Νίκος Γεωργίου', 987654321, '', '2101234567', 'Άδεια ηλεκτρολόγου', D('2027-01-01'), D('2026-01-01')], ['', 'Σύνολο: 2']] }));
  assert.deepEqual(say(r), ['ΜΑΡΙΑ ΠΑΠΠΑ | Εργοδηγός | +306912345678 | Πρώτες βοήθειες 2027-03-15 new, Εργασία σε ύψος - new | {}', 'Νίκος Γεωργίου |  |  |  | {}']);
  assert.ok(!r.sheets[0].cols.find(k => k.title === 'ΑΦΜ').use, 'tax numbers are left out'); assert.ok(!JSON.stringify(r.people).includes('123456789')); assert.equal(r.notes.length, 2); assert.match(r.notes[0].text[0], /2101234567/); assert.match(r.notes[1].text[0], /πριν από την έκδοση/);
});
test('one column for each certificate and skill, compared with what is there', async () => {
  const now = { people: [{ id: 'm', name: 'Μαρία Παππά', title: 'Εργοδηγός', email: 'maria@x.test', joined: true }, { id: 'n', name: 'Νίκος Γεωργίου', title: '', email: null }, { id: 'g', name: 'Έλλη Νάκου', gone: true }], certs: [{ id: 'c1', who: 'm', name: 'Πρώτες βοήθειες', expires: '2027-03-15' }, { id: 'c2', who: 'n', name: 'Πρωτες Βοηθειες', expires: '2028-01-01' }], start: { m: { panel: 3 } } };
  const r = await understand(book({ A: [['Επώνυμο', 'Όνομα', 'Email', 'Πρώτες βοήθειες', 'Εργασία σε ύψος', 'Συρμάτωση πίνακα', 'Panel  WIRING ', 'Ημ. γέννησης'], ['Παππά', 'Μαρία', 'other@x.test', '15/3/2030', 'ΝΑΙ', 3, 3, D('1980-01-01')], ['Γεωργίου', 'Νίκος', 'NIKOS@x.test', '1/2/2027', 'ΟΧΙ', 2, 2, D('1990-05-05')], ['Νάκου', 'Έλλη', '', '1/1/2030', '', 1, 1, ''], ['Ζήσης', 'Πέτρος', 'nikos@x.test', '32/1/2027', 'Χ', 7, 7, '']] }), now);
  assert.deepEqual(say(r), ['Μαρία Παππά |  |  | Πρώτες βοήθειες 2030-03-15 renew, Εργασία σε ύψος - new | {}', 'Νίκος Γεωργίου |  | nikos@x.test | Πρώτες βοήθειες 2027-02-01 older | {"panel":2}', 'Πέτρος Ζήσης |  |  | Εργασία σε ύψος - new | {}']);
  const about = r.notes.map(n => n.text[0]).join('\n'); for (const x of ['«Έφυγαν»', 'το έχει ήδη: Νίκος Γεωργίου', '«32/1/2027»', 'επίπεδο από 0 έως 3', 'νεότερη λήξη']) assert.ok(about.includes(x), x); assert.equal(r.people[0].id, 'm'); assert.equal(r.people[2].fresh, true);
});
test('no headings, two sheets, and the same name twice', async () => {
  const bare = await understand(book({ A: [['Μαρία Παππά', 'maria@x.test'], ['Νίκος Γεωργίου', 'nikos@x.test']] })); assert.deepEqual(bare.people.map(p => [p.name, p.email]), [['Μαρία Παππά', 'maria@x.test'], ['Νίκος Γεωργίου', 'nikos@x.test']]);
  const two = await understand(book({ 'Άτομα': [['Name', 'Email'], ['Maria Pappa', 'a@x.test'], ['Maria Pappa', 'b@x.test'], ['Nick Geo', '']], 'Levels': [['Employee', 'Fault finding'], ['Geo Nick', 'Με βοήθεια'], ['Nobody Else', '3 Το διδάσκει'], ['Maria Pappa', '1,5']] })); assert.deepEqual(two.people.map(p => [p.name, p.email, p.levels]), [['Maria Pappa', 'a@x.test', {}], ['Maria Pappa', 'b@x.test', {}], ['Nick Geo', '', { fault: 1 }], ['Nobody Else', '', { fault: 3 }]]);
  const lost = (await readBook(book({ A: [['Κωδικός', 'Ποιος'], ['17', 'Μαρία Παππά'], [18, 'Νίκος Γεωργίου']] }))).sheets[0]; assert.equal(guess(lost.rows, HAVE).sure, false); assert.equal(guess(lost.rows, HAVE).cols.find(k => k.use === 'name').title, 'Ποιος'); assert.equal(guess(lost.rows, HAVE, -1).head, -1);
});
test('a very long list says that it was cut', async () => {
  const rows = n => [['Όνομα', 'Email'], ...Array.from({ length: n }, (_, i) => [`Άτομο Νούμερο${i}`, ''])], cut = r => r.notes.filter(x => /5\.000/.test(x.text[0]) && /5,000/.test(x.text[1])).length;
  for (const [n, want] of [[4999, 0], [5000, 1]]) { const a = await understand(book({ A: rows(n) })), b = await understand(Buffer.from(rows(n).map(r => r.join(';')).join('\r\n') + '\r\n')); assert.deepEqual([a.people.length, cut(a), b.people.length, cut(b)], [4999, want, 4999, want]); }
});

/* ---------- saving ---------- */
const sign = async (login, x = {}) => { const b = new Browser(), r = await b.post('signup', { company: 'Α.Ε. ' + login, type: 'con', name: 'Άννα Ζήση', login, password: PASS, agree: true, code: 'pilot', ...x }); assert.equal(r.status, 200); return b; };
const history = async b => (await b.get('history')).body, person = (s, name) => s.people.find(p => p.name === name);
const CERT = (name, expires = null, issued = null, kept = '') => ({ name, expires, issued, kept });

test('what the manager approved is saved together, and the history says what changed', async () => {
  const boss = await sign('imp@x.test'); let s = await boss.state(); const [a, b] = s.skills.filter(x => x.tech), me = s.me.member;
  const r = await boss.post('import', { people: [{ name: ' Μαρία Παππά ', title: 'Εργοδηγός', email: 'Maria@x.test', certs: [CERT('Πρώτες βοήθειες', plus(80), plus(-900), 'Φάκελος')], levels: { [a.id]: 3, [b.id]: 0, '+Βαφές': 2 } }, { name: 'Νίκος Γεωργίου', email: '6912345678', certs: [CERT('ΕΡΓΑΣΙΑ ΣΕ ΥΨΟΣ', plus(10)), CERT('Εργασία σε ύψος', plus(99)), CERT('Δίπλωμα')], levels: { '+βαφες': 1 } }, { id: me, name: 'Κάτι άλλο', title: 'Ιδιοκτήτρια', levels: { [a.id]: 2 } }] });
  assert.deepEqual([r.status, r.people, r.changed, r.certs, r.renewed, r.levels, r.skills], [200, 2, 1, 3, 0, 5, 1]); s = await boss.state(); const maria = person(s, 'Μαρία Παππά'), nikos = person(s, 'Νίκος Γεωργίου'), paint = s.skills.find(x => x.name[0] === 'Βαφές');
  assert.deepEqual([maria.title, maria.email, nikos.email, person(s, 'Άννα Ζήση').title], ['Εργοδηγός', 'maria@x.test', '+306912345678', 'Ιδιοκτήτρια']); assert.deepEqual([s.start[maria.id][a.id], s.start[maria.id][b.id], s.start[maria.id][paint.id], s.start[nikos.id][paint.id], s.start[me][a.id]], [3, 0, 2, 1, 2]);
  assert.deepEqual(s.certs.filter(c => c.who === nikos.id).map(c => c.name).sort(), ['Δίπλωμα', 'ΕΡΓΑΣΙΑ ΣΕ ΥΨΟΣ']); const aid = s.certs.find(c => c.who === maria.id); assert.deepEqual([aid.expires, aid.kept], [plus(80), 'Φάκελος']);
  const log = JSON.stringify(await history(boss)); for (const x of ['Νέα άτομα από Excel: Μαρία Παππά, Νίκος Γεωργίου', 'Νέα δεξιότητα: Βαφές', 'Εισαγωγή από Excel: 2 νέα άτομα, 3 νέα πιστοποιητικά, 5 αρχικά επίπεδα, 1 αλλαγή στοιχείων']) assert.ok(log.includes(x), x);

  /* the same file a year later: only a later date counts */
  const again = await boss.post('import', { people: [{ id: maria.id, name: 'x y', email: 'maria@x.test', certs: [CERT('πρωτες βοηθειες', plus(400))], levels: { [a.id]: 3 } }, { id: nikos.id, name: 'x y', title: 'Ηλεκτρολόγος', certs: [CERT('Εργασία σε ύψος', plus(5))] }] });
  assert.deepEqual([again.people, again.changed, again.certs, again.renewed, again.levels], [0, 1, 0, 1, 0]); s = await boss.state(); assert.equal(s.certs.filter(c => c.who === maria.id).length, 1); assert.equal(s.certs.find(c => c.who === maria.id).expires, plus(400)); assert.equal(s.certs.find(c => c.who === nikos.id && c.expires).expires, plus(10)); assert.ok(JSON.stringify(await history(boss)).includes(`ισχύει έως ${plus(400)} (πριν: ${plus(80)})`));
});
test('an import cannot reach what it should not, and one bad row stops all of it', async () => {
  const boss = await sign('one@x.test'), other = await sign('two@x.test'), s = await boss.state(), o = await other.state(), ok = { name: 'Καλή Σειρά' }, count = async () => (await boss.state()).people.length; const bad = async (people, status, b = boss) => { const r = await b.post('import', { people }); assert.equal(r.status, status, JSON.stringify(r)); return r; };
  await bad([ok, { name: 'Χ' }], 400); assert.match((await bad([ok, { name: 'Κακό Mail', email: 'όχι' }], 400)).text[0], /^Κακό Mail: /); await bad([ok, { name: 'Κακή Μέρα', certs: [CERT('Άδεια', plus(-5), plus(5))] }], 400); await bad([ok, { name: 'Κακό Επίπεδο', levels: { [s.skills[0].id]: 4 } }], 400); await bad([ok, { id: o.me.member, name: 'Ξένος' }], 404); await bad([ok, { name: 'Ξένη Δεξιότητα', levels: { [o.skills[0].id]: 2 } }], 404);
  await bad([{ name: 'Ένας Ένας', email: 'same@x.test' }, { name: 'Δύο Δύο', email: 'same@x.test' }], 409); await bad([], 400); await bad(Array.from({ length: 301 }, (_, i) => ({ name: `Άτομο ${i}` })), 400); await bad(Array.from({ length: 300 }, (_, i) => ({ name: `Άτομο ${i}` })), 400); assert.equal(await count(), 1, 'nothing was half saved');
  assert.equal((await bad(Array.from({ length: 299 }, (_, i) => ({ name: `Άτομο ${i}`, certs: [CERT('Πρώτες βοήθειες', plus(i))], levels: { [s.skills[0].id]: i % 4 } })), 200)).people, 299); assert.equal(await count(), 300);
  /* the address of somebody who has joined is theirs to change */
  const { ids: [id] } = await other.post('people', { people: [{ name: 'Nikos', email: 'n@x.test' }] }), { url } = await other.post(`people/${id}/invite`), nikos = new Browser(); assert.equal((await nikos.post('join', { token: url.split('/').pop(), name: 'Nikos', login: 'n@x.test', password: PASS, agree: true })).status, 200);
  assert.equal((await other.post('import', { people: [{ id, name: 'Nikos', email: 'else@x.test' }] })).changed, 0); assert.equal(person(await other.state(), 'Nikos').email, 'n@x.test');
  assert.equal((await nikos.post('import', { people: [ok] })).status, 403); assert.equal((await nikos.raw('GET', '/api/import/template')).status, 403); assert.equal((await new Browser().post('import', { people: [ok] })).status, 401);
  const waits = await sign('wait@x.test', { code: '' }), no = await waits.post('import', { people: [ok] }); assert.equal(no.status, 403); assert.equal(no.code, 'inactive'); assert.equal((await waits.raw('GET', '/api/import/template')).status, 200);
});
test('the template comes back as it left, and one changed cell is one change', async () => {
  for (const lang of ['el', 'en']) {
    const boss = await sign(`tpl-${lang}@x.test`, { lang }), s0 = await boss.state(), [a, b] = s0.skills; await boss.post('import', { people: [{ name: 'Μαρία <Παππά> & Σία', title: 'Εργοδηγός', email: 'm@x.test', certs: [CERT('Πρώτες βοήθειες', plus(80), plus(-300)), CERT('Δίπλωμα')], levels: { [a.id]: 3, [b.id]: 0 } }, { name: 'Νίκος Γεωργίου', email: '+306912345678' }] });
    const r = await boss.raw('GET', '/api/import/template'), file = Buffer.from(await r.arrayBuffer()); assert.equal(r.status, 200); assert.match(r.headers.get('content-disposition'), /attachment.*\.xlsx/);
    const s = await boss.state(), now = { people: s.people, certs: s.certs, start: s.start }, know = { skills: s.skills, certs: HAVE.certs, today: plus(0) }, x = await understand(file, now, know); assert.equal(x.people.length, 3); assert.deepEqual(x.notes, []); assert.ok(x.people.every(p => !p.todo), JSON.stringify(x.people.filter(p => p.todo)));
    const wb = await readBook(file), sheets = wb.sheets.map(q => ({ name: q.name, rows: q.rows, ...guess(q.rows, know) })).filter(q => q.sure), grid = sheets.at(-1), who = grid.rows.findIndex(q => q[0]?.t === 'Νίκος Γεωργίου'); assert.equal(sheets.length, 3); grid.rows[who][2] = { t: '1', n: 1 }; const y = collect(sheets, now).people.filter(p => p.todo); assert.equal(y.length, 1); assert.deepEqual(Object.values(y[0].changes), [1]);
  }
  const empty = await sign('tpl0@x.test'), s = await empty.state(), x = await understand(Buffer.from(await (await empty.raw('GET', '/api/import/template')).arrayBuffer()), { people: s.people, certs: s.certs, start: s.start }, { skills: s.skills, certs: HAVE.certs, today: plus(0) }); assert.ok(x.people.every(p => !p.todo), 'the example row is not a person'); assert.deepEqual(x.notes, []);
});
test('the tour is shown once', async () => {
  const a = await sign('tour@x.test'); assert.ok(!(await a.state()).me.prefs.tour_co); await a.post('me', { prefs: { tour_co: true, tour_xx: true } }); const p = (await a.state()).me.prefs; assert.equal(p.tour_co, true); assert.ok(!('tour_xx' in p) && !p.tour_me);
});
