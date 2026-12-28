/* What the columns of somebody's own spreadsheet mean, and what would change in LiveSkill if it came in.
   There is no page and no server in here, so the tests can check it on its own. Everything it says is ['ελληνικά', 'English']. */
import { flat, bare, contact } from './words.js';
import { LEVELS, MEANS } from './content.js';
const OLD = [['Όχι ακόμα', 'Not yet'], ['Με βοήθεια', 'With help'], ['Χωρίς βοήθεια', 'Works alone'], ['Το διδάσκει', 'Can teach it']];      /* what the levels were called before, still in some files */
import { fromSerial, ROWS } from './xlsx.js';

/* ---------- dates, the ways people write them ---------- */
const MONTHS = ['ιαν|jan', 'φεβ|feb', 'μαρ|mar', 'απρ|apr', 'μαι|μαη|may', 'ιουν|jun', 'ιουλ|jul', 'αυγ|aug', 'σεπ|sep', 'οκτ|oct', 'νοε|nov', 'δεκ|dec'].map(x => new RegExp(`^(${x})`));
const NEVER = /^(αορ|χωρισ|δεν ληγ|ποτε|μονιμ|ισοβι|απεριορ|δια βιου|never|no exp|none|n a$|unlimited|permanent|lifetime|does not)/, YES = /^(ναι|οκ|ok|yes|y|x|χ|true|✓|✔|√|☑|✅|εχει|ισχυει)$/, NO = /^(οχι|no|n|false|0|[-–—./]+|✗|✘|❌|δεν εχει|εκκρεμει|pending)$/;
const real = (y, m, d) => { if (y < 100) y += y > 60 ? 1900 : 2000; const x = new Date(Date.UTC(y, m - 1, d)); return y >= 1900 && y < 2200 && x.getUTCMonth() === m - 1 && x.getUTCDate() === d ? x.toISOString().slice(0, 10) : ''; };
const ends = (y, m) => new Date(Date.UTC(y < 100 ? y + 2000 : y, m, 0)).getUTCDate();
/* { day }, { never } or { bad }. end: a month or a year alone, "06/2027", means its last day */
export function dayOf(c, end) {
  if (!c) return { never: true }; if (c.d) return { day: c.d };
  const s = c.t.trim(), b = bare(s); if (!b || NEVER.test(b)) return { never: true }; let m, d = '';
  if (c.n !== undefined && c.n >= 20000 && c.n < 80000) return { day: fromSerial(c.n) };
  if (/^(19[5-9]\d|20\d\d|21[0-4]\d)$/.test(s)) d = end ? `${s}-12-31` : `${s}-01-01`;
  else if (m = s.match(/^(\d{4})\s*[-/.]\s*(\d{1,2})\s*[-/.]\s*(\d{1,2})(?!\d)/)) d = real(+m[1], +m[2], +m[3]);
  else if (m = s.match(/^(\d{1,2})\s*[-/.]\s*(\d{1,2})\s*[-/.]\s*(\d{4}|\d{2})(?!\d)/)) d = +m[2] > 12 && +m[1] <= 12 ? real(+m[3], +m[1], +m[2]) : real(+m[3], +m[2], +m[1]);
  else if (m = s.match(/^(\d{1,2})\s*[-/.]\s*(\d{4})$/)) d = +m[1] <= 12 ? real(+m[2], +m[1], end ? ends(+m[2], +m[1]) : 1) : '';
  else {
    const w = b.split(' '), mo = w.findIndex(x => MONTHS.some(r => r.test(x))), y = w.find(x => /^(19|20|21)\d\d$/.test(x)), n = w.find(x => /^\d{1,2}(η|st|nd|rd|th)?$/.test(x));
    if (mo >= 0 && y && w.length <= 5) { const k = MONTHS.findIndex(r => r.test(w[mo])) + 1; d = real(+y, k, n ? parseInt(n, 10) : end ? ends(+y, k) : 1); }
  }
  return d ? { day: d } : { bad: s };
}

/* ---------- what a heading says ---------- */
const has = (h, ...w) => w.some(x => ` ${h}`.includes(` ${x}`));      /* a word that starts like this */
function meaning(h) {
  if (!h || h.length > 48 || h.split(' ').length > 6) return '';                              /* a sentence is not a heading */
  if (has(h, 'γεννησ', 'προσληψ', 'αποχωρ', 'πατρ', 'πατερ', 'μητρ', 'συζυγ', 'χρηστη', 'εκτακτ', 'birth', 'hire', 'hiring', 'father', 'mother', 'user', 'emergency')) return 'skip';
  if (has(h, 'ληξ', 'ληγ', 'ισχυ', 'expir', 'valid', 'θεωρησ', 'renew', 'εωσ', 'until')) return 'expires';
  if (has(h, 'εκδοσ', 'εκδοθ', 'issue', 'αποκτησ', 'obtained')) return 'issued';
  if (has(h, 'φυλασ', 'kept')) return 'kept';
  if (has(h, 'email', 'e mail', 'mail', 'ηλεκτρονικ', 'κινητ', 'τηλ', 'mobile', 'phone', 'cell', 'viber', 'επικοινων', 'contact')) return 'contact';
  if (has(h, 'πιστοποι', 'certif', 'licen')) return 'cert'; if (has(h, 'αδει', 'σεμιναρ', 'εκπαιδευσ', 'training', 'course')) return 'cert?';
  if (has(h, 'προιστ', 'αναφερ', 'supervisor', 'reports', 'line manager', 'boss')) return 'lead';
  if (has(h, 'ονοματεπων', 'ονοματεπ', 'ον μο', 'ον νυμο', 'εργαζομεν', 'υπαλληλ', 'employee', 'full name', 'staff', 'worker', 'person') || (has(h, 'ονομα') && has(h, 'επων', 'επιθ'))) return 'name';
  if (has(h, 'επωνυμ', 'επιθετ', 'last name', 'surname', 'family name')) return 'last'; if (has(h, 'ονομα', 'first name', 'given name', 'name')) return 'first';
  if (has(h, 'θεση', 'ειδικοτητ', 'ρολο', 'επαγγελμ', 'job', 'title', 'role', 'position', 'trade')) return 'title';
  return '';
}
const digits = c => c.n !== undefined || /^\d+([.,]\d+)?$/.test(c.t);      /* Excel often keeps numbers as text */
const same = (h, names) => names.some(n => bare(n) === h);
const letter = c => { let s = ''; for (c++; c > 0; c = Math.floor((c - 1) / 26)) s = String.fromCharCode(65 + (c - 1) % 26) + s; return s; };

function look(rows, head, c, today) {                   /* what is under a heading */
  const s = { filled: 0, dates: 0, later: 0, small: 0, nums: 0, contacts: 0, yes: 0, texts: 0, pairs: 0, some: [] };
  for (let r = head + 1; r < rows.length; r++) {
    const x = rows[r][c]; if (!x) continue; s.filled++; if (s.some.length < 3 && !s.some.includes(x.t)) s.some.push(x.t);
    const d = x.d || (x.n === undefined ? dayOf(x).day : ''), f = flat(x.t).trim();
    if (d) { s.dates++; if (d > today) s.later++; } else if (contact(x.t) || x.t.split(/[;,/ ]+/).some(contact)) s.contacts++; else if (digits(x)) { s.nums++; if (levelOf(x) !== null) s.small++; }
    else if (YES.test(f) || NO.test(f)) s.yes++; else { s.texts++; if (f.split(' ').length > 1) s.pairs++; if (levelOf(x) !== null) s.small++; }
  }
  return s;
}
/* skills: [{ id, name: [el, en] }], certs: [[el, en]]: the names LiveSkill already knows. forced: the row with the headings, when a person has said which one it is; -1 means there are none */
export function guess(rows, { skills, certs, today }, forced) {
  const wide = Math.max(0, ...rows.map(r => r.length)), known = h => skills.some(s => same(h, s.name)) || certs.some(x => same(h, x)); let head = -1, top = 0, full = 0;
  for (let r = 0; r < Math.min(rows.length, 25); r++) {
    const cells = rows[r].filter(Boolean); let n = 0;
    for (const x of cells) { if (x.d || contact(x.t)) n -= 2; else if (digits(x)) n -= 1; else if (meaning(bare(x.t)) || known(bare(x.t))) n++; }
    if (n > top || (n === top && n > 0 && cells.length > full)) { head = r; top = n; full = cells.length; }
  }
  const first = rows.findIndex(r => r.some(Boolean)); if (forced !== undefined) head = forced; let sure = head >= 0;
  if (forced === undefined && head < 0 && first >= 0) for (let c = 0; c < wide; c++) { const x = rows[first][c], s = look(rows, first, c, today); if (x && !x.d && !digits(x) && !contact(x.t) && s.filled && (s.dates + s.contacts + s.nums) / s.filled > .6) { head = first; break; } }
  const from = head < 0 ? first - 1 : head, cols = [];
  for (let c = 0; c < wide; c++) { const title = head < 0 ? '' : rows[head][c]?.t || '', s = look(rows, from, c, today); if (title || s.filled) cols.push({ c, title, s, use: '', h: bare(title) }); }

  for (const k of cols) {
    const { s, h } = k, m = meaning(h), sk = skills.find(x => same(h, x.name)), part = n => s.filled && n / s.filled >= .5; if (m === 'skip') { k.use = ''; continue; }
    if (part(s.dates)) k.use = m === 'expires' || m === 'issued' ? m : /^(ημερομηνια|ημ νια|ημ|date)$/.test(h) ? 'issued' : !h || ['name', 'first', 'last', 'title', 'contact', 'kept'].includes(m) ? '' : s.later * 2 >= s.dates ? 'until' : 'since';
    else if (sk && (!s.filled || part(s.small) || part(s.nums))) k.use = `skill:${sk.id}`; else if (!m && certs.some(x => same(h, x)) && (part(s.yes) || part(s.dates + s.yes))) k.use = 'until';
    else k.use = m === 'cert' || m === 'cert?' ? (s.filled && !part(s.texts) ? '' : m) : m;
  }
  const uses = u => cols.filter(k => k.use === u), dated = uses('issued').length + uses('expires').length;
  for (const k of cols) if (k.use === 'cert?') k.use = dated ? 'cert' : '';
  if (uses('name').length) { for (const k of cols) if (['first', 'last'].includes(k.use)) k.use = ''; } else if (!uses('last').length && uses('first').length) uses('first')[0].use = 'name';
  if (!uses('name').length && !uses('last').length) {                                         /* no heading says where the names are: look for two words in a row */
    sure = false; const list = cols.filter(k => !k.use && k.s.texts && k.s.texts >= k.s.filled / 2).sort((a, b) => b.s.pairs / b.s.filled - a.s.pairs / a.s.filled || a.c - b.c); if (list[0]) list[0].use = 'name';
    if (head < 0) { for (const k of cols) if (!k.use && k.s.contacts >= k.s.filled / 2 && k.s.filled) k.use = 'contact'; const rest = cols.filter(k => !k.use && k.s.texts), days = cols.filter(k => k.s.dates && k.s.dates >= k.s.filled / 2); if (days.length) { days.at(-1).use = 'expires'; if (days[1]) days[0].use = 'issued'; if (rest.length) rest.at(-1).use = 'cert'; if (rest.length > 1) rest[0].use = 'title'; } else if (rest[0]) rest[0].use = 'title'; }
    if (head < 0 && uses('contact').length && uses('name').length) sure = true;
  }
  for (const u of ['name', 'first', 'last', 'title', 'lead']) uses(u).slice(1).forEach(k => { k.use = ''; });
  if (!uses('cert').length) for (const k of cols) if (['issued', 'expires', 'kept'].includes(k.use)) k.use = '';
  return { head, sure: sure && (uses('name').length > 0 || uses('last').length > 0), cols: cols.map(k => ({ c: k.c, title: k.title || `${letter(k.c)}`, plain: !k.title, use: k.use, some: k.s.some, filled: k.s.filled })) };
}

/* ---------- the rows, person by person ---------- */
const nameKey = x => bare(x).split(' ').sort().join(' ');
const nameOf = x => { const t = String(x || '').trim(), m = t.match(/^([^,]+),\s*([^,]+)$/); return (m ? `${m[2]} ${m[1]}` : t).slice(0, 80).trim(); };
const levelOf = c => { if (c.n !== undefined) return [0, 1, 2, 3].includes(c.n) ? c.n : null; const m = c.t.match(/^([0-3])(?!\d|[.,]\d)/); if (m) return +m[1]; const i = [0, 1, 2, 3].findIndex(n => same(bare(c.t), [...LEVELS[n], ...MEANS[n], ...OLD[n]])); return i < 0 ? null : i; };

/* sheets: [{ name, rows, head, cols }]. now: what LiveSkill has: people, certs, start (levels by person and skill) */
export function collect(sheets, now) {
  const list = [], notes = [], byName = new Map(), byContact = new Map(), here = new Map(), gone = new Map(), taken = new Map();
  for (const p of now.people) { const k = nameKey(p.name); if (p.gone) { gone.set(k, p); continue; } here.set(k, [...(here.get(k) || []), p]); if (p.email) taken.set(p.email, p); }
  const make = (key, name, old) => { const p = { key, name: old ? old.name : name, typed: name, id: old?.id || null, joined: !!old?.joined, fresh: !old, title: '', email: '', was: { title: old?.title || '', email: old?.email || '' }, certs: [], levels: {}, rows: 0 }; list.push(p); return p; };

  for (const sh of sheets) {
    const use = u => sh.cols.filter(k => k.use === u), one = u => use(u)[0], nameCol = one('name'), last = one('last'), first = one('first'); if (!nameCol && !last) continue;
    if (sh.rows.over) { const el = ROWS.toLocaleString('el-GR'), en = ROWS.toLocaleString('en-GB'); notes.push({ sheet: sh.name, row: 0, text: [`Το φύλλο${sh.name ? ` «${sh.name}»` : ''} είναι πολύ μεγάλο. Διαβάσαμε τις πρώτες ${el} σειρές.`, `The sheet${sh.name ? ` “${sh.name}”` : ''} is very long. We read the first ${en} rows.`] }); }
    const groups = []; for (const k of sh.cols) { if (k.use === 'cert') groups.push({ cert: k }); else if (['issued', 'expires', 'kept'].includes(k.use) && groups.length) groups.at(-1)[k.use] ??= k; else if (['issued', 'expires', 'kept'].includes(k.use)) (sh.early ??= []).push(k); }
    if (groups[0]) for (const k of sh.early || []) groups[0][k.use] ??= k; delete sh.early;
    const grid = sh.cols.filter(k => k.use === 'until' || k.use === 'since'), lev = sh.cols.filter(k => k.use.startsWith('skill:') || k.use === 'new'), odd = {}; let before = null;
    for (let r = sh.head + 1; r < sh.rows.length; r++) {
      const row = sh.rows[r], get = k => (k ? row[k.c] || null : null), note = (el, en) => notes.push({ sheet: sh.name, row: r + 1, text: [el, en] });
      const typed = nameOf(nameCol ? get(nameCol)?.t : [get(first)?.t, get(last)?.t].filter(Boolean).join(' ')), b = bare(typed), mail = use('contact').map(get).filter(Boolean), work = groups.some(g => get(g.cert)) || grid.some(k => get(k));
      if (b.split(' ').length > 7) { note(`«${typed.slice(0, 40)}…» δεν μοιάζει με όνομα, άρα η σειρά δεν μπήκε.`, `“${typed.slice(0, 40)}…” does not look like a name, so this row was left out.`); continue; }
      if (/^(παραδειγμα|example|π χ|e g)( |$)/.test(b) || /^(γενικο )?(συνολο|αθροισμα|total)( |$)/.test(b) || (b && nameCol && b === bare(nameCol.title))) continue;
      let p;
      if (!/\p{L}/u.test(typed) || b.length < 2) {
        if (work && before && !typed) p = before;                                             /* the name is written once and the next rows are left empty */
        else { if (typed || mail.length || get(one('title')) || work) note('Λείπει το όνομα, άρα η σειρά δεν μπήκε.', 'The name is missing, so this row was left out.'); continue; }
      } else {
        const said = mail.flatMap(x => [x.t, ...x.t.split(/[;,/ ]+/)]).map(contact).filter(Boolean), email = said.find(x => x.includes('@')) || said[0] || '', key = nameKey(typed), words = key.split(' ');
        if (mail.length && !email && bare(mail[0].t)) note(`${typed}: το «${mail[0].t}» δεν είναι email ή κινητό, άρα μπαίνει χωρίς αυτό.`, `${typed}: “${mail[0].t}” is not an email or a mobile number, so it is left out.`);
        p = (byName.get(key) || []).find(x => !email || !x.email || x.email === email);
        if (!p) {
          const owner = email && taken.get(email), old = (owner && nameKey(owner.name).split(' ').some(w => w.length > 2 && words.includes(w)) ? owner : null) || (here.get(key) || []).find(x => !list.some(y => y.id === x.id));
          if (!old && gone.has(key)) { note(`${typed}: είναι στη λίστα «Έφυγαν». Αν επέστρεψε, πατήστε «Επέστρεψε» στη σελίδα «Άτομα» και ανεβάστε ξανά το αρχείο.`, `${typed} is on the “Left the company” list. If they are back, press “Came back” on the People page and upload the file again.`); before = null; continue; }
          p = (old && list.find(x => x.id === old.id)) || make(`${key}|${byName.get(key)?.length || 0}`, typed, old); byName.set(key, [...(byName.get(key) || []), p]);
        }
        const t = (get(one('title'))?.t || '').slice(0, 60); if (t && !p.title) p.title = t; const l = nameOf(get(one('lead'))?.t); if (l && !p.lead) p.lead = l;
        if (email && !p.email) {
          const other = byContact.get(email) || (taken.get(email)?.id !== p.id ? taken.get(email) : null);
          if (other && other !== p) note(`${typed}: το ${email} το έχει ήδη: ${other.name}. Μπαίνει χωρίς αυτό.`, `${typed}: ${email} already belongs to ${other.name}, so it is left out.`); else { p.email = email; byContact.set(email, p); }
        }
        before = p;
      }
      p.rows++;
      const add = (name, issued, expires, kept = '') => {
        const n = name.slice(0, 80).trim(); if (n.length < 2) return; if (issued && expires && expires < issued) return note(`${p.name}, ${n}: η λήξη είναι πριν από την έκδοση, άρα δεν μπήκε.`, `${p.name}, ${n}: it expires before it was issued, so it was left out.`);
        const twin = p.certs.find(c => bare(c.name) === bare(n)); if (!twin) p.certs.push({ name: n, issued, expires, kept }); else if ((expires || '9') > (twin.expires || '9') || (!twin.expires && !twin.issued)) Object.assign(twin, { issued, expires, kept: kept || twin.kept });
      }, when = (k, end, what) => { const d = dayOf(get(k), end); if (d.bad) note(`${p.name}, ${what}: δεν διαβάζεται η ημερομηνία «${d.bad}», άρα έμεινε κενή.`, `${p.name}, ${what}: the date “${d.bad}” cannot be read, so it was left empty.`); return d.day || null; };
      for (const g of groups) {
        const c = get(g.cert); if (!c || NO.test(flat(c.t).trim())) { if (get(g.expires)?.d) note(`${p.name}: υπάρχει ημερομηνία χωρίς πιστοποιητικό.`, `${p.name}: there is a date without a certificate.`); continue; }
        const many = g.expires || g.issued ? [c.t] : c.t.split(/[;,]/).map(x => x.trim()).filter(Boolean); for (const n of many) add(n, g.issued ? when(g.issued, false, n) : null, g.expires ? when(g.expires, true, n) : null, (get(g.kept)?.t || '').slice(0, 80));
      }
      for (const k of grid) { const c = get(k); if (!c) continue; const f = flat(c.t).trim(); if (!c.d && NO.test(f)) continue; const d = !c.d && YES.test(f) ? { never: true } : dayOf(c, k.use === 'until'); if (d.bad) note(`${p.name}, ${k.title}: δεν διαβάζεται το «${d.bad}», άρα δεν μπήκε.`, `${p.name}, ${k.title}: “${d.bad}” cannot be read, so it was left out.`); else add(k.title, k.use === 'since' ? d.day || null : null, k.use === 'until' ? d.day || null : null); }
      for (const k of lev) { const c = get(k); if (!c) continue; const n = levelOf(c); if (n === null) { if (!/^[-–—]*$/.test(c.t)) (odd[k.title] ??= []).push(c.t); } else p.levels[k.use === 'new' ? `+${k.title.slice(0, 60)}` : k.use.slice(6)] = n; }
    }
    for (const [title, x] of Object.entries(odd)) notes.push({ sheet: sh.name, row: 0, text: [`Στήλη «${title}»: ${x.length === 1 ? `το «${x[0]}» δεν είναι` : `${x.length} τιμές, π.χ. «${x[0]}», δεν είναι`} επίπεδο από 0 έως 3.`, `Column “${title}”: ${x.length === 1 ? `“${x[0]}” is` : `${x.length} values, e.g. “${x[0]}”, are`} not a level from 0 to 3.`] });
  }

  /* ---------- compared with what LiveSkill already has ---------- */
  const all = [...now.people.filter(p => !p.gone && p.rel !== 'above' && p.rel !== 'guest'), ...list.filter(p => p.fresh)];
  for (const p of list) {
    if (p.lead) {                                         /* the name of whoever is above, in LiveSkill already or in this file */
      const hits = all.filter(x => nameKey(x.name) === nameKey(p.lead)), old = now.people.find(x => x.id === p.id), was = old && now.people.find(x => x.id === old.lead);
      if (hits.length !== 1) notes.push({ sheet: '', row: 0, text: hits.length ? [`${p.name}: υπάρχουν ${hits.length} άτομα με το όνομα «${p.lead}». Βάλτε εσείς σε ποιον αναφέρεται.`, `${p.name}: there are ${hits.length} people called “${p.lead}”. Set who they report to yourself.`] : [`${p.name}: δεν βρήκαμε τον προϊστάμενο «${p.lead}». Θα αναφέρεται σε εσάς.`, `${p.name}: we did not find “${p.lead}”. They will report to you.`] });
      else if (hits[0] !== p && (!p.id || hits[0].id !== p.id) && !old?.owner && nameKey(was?.name || '') !== nameKey(p.lead)) p.newLead = hits[0].name;
    }
    if (p.fresh || !p.title || bare(p.title) === bare(p.was.title)) p.newTitle = p.fresh ? p.title : ''; else p.newTitle = p.title;
    p.newEmail = p.fresh ? p.email : !p.joined && p.email && p.email !== p.was.email ? p.email : '';
    for (const c of p.certs) {
      const old = p.id ? now.certs.filter(x => x.who === p.id && bare(x.name) === bare(c.name)).sort((a, b) => ((a.expires || '9') < (b.expires || '9') ? 1 : -1))[0] : null; c.what = 'new'; if (!old) continue;
      Object.assign(c, { id: old.id, was: old.expires || null, what: !c.expires || c.expires === old.expires ? 'same' : !old.expires || c.expires > old.expires ? 'renew' : 'older' });
      if (c.what === 'older') notes.push({ sheet: '', row: 0, text: [`${p.name}, ${c.name}: το LiveSkill έχει ήδη νεότερη λήξη, άρα δεν αλλάζει.`, `${p.name}, ${c.name}: LiveSkill already has a later expiry date, so it stays.`] });
    }
    p.changes = Object.fromEntries(Object.entries(p.levels).filter(([s, n]) => (now.start[p.id]?.[s] ?? null) !== n));
    p.todo = p.fresh || !!p.newLead || !!p.newTitle || !!p.newEmail || p.certs.some(c => c.what === 'new' || c.what === 'renew') || Object.keys(p.changes).length > 0;
  }
  return { people: list, notes };
}
