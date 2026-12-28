/* "More…": a sector or a skill that is not in our lists. The company writes it in its own words, and the AI, when it is on, looks it up and proposes the rest.
   Nothing that the AI proposes is saved before the manager has seen it. */
import { TYPES, KINDS, nearest, tasksFor } from './content.js';
import { LIBRARY, MORE, named, search, firstPicks } from './suggest.js';
import { TOPICS } from './extra.js';
import { S, D, $, $$, t, L, H, esc, icon, chip, btn, flat, api, type, skills, means } from './core.js';
import { readyNames } from './levelnames.js';

/* the AI's proposal survives a reload, but only in this tab */
const KEEP = () => `look ${D().me.member}`;
export function keepLook(x) { S.look = x; try { x.got ? sessionStorage.setItem(KEEP(), JSON.stringify({ got: x.got, off: x.off || [], tidy: x.tidy, for: sectorNow() })) : sessionStorage.removeItem(KEEP()); } catch { /* private window */ } }
function lookNow() { if (!S.look) { S.look = {}; try { const x = JSON.parse(sessionStorage.getItem(KEEP())); if (x?.got && x.for === sectorNow()) S.look = x; } catch { /* nothing kept */ } } return S.look; }
export const tickLook = () => { if (S.look?.got) keepLook({ ...S.look, off: $$('#fadapt [name=of]:not(:checked)').map(x => +x.value), tidy: !!$('#otidy')?.checked }); };
export const live = () => D().on.ai && D().co.ai;
export const linkList = list => list?.length ? `<p class="small from-web"><b>${t('Πηγές από το web', 'Sources from the web')}:</b> ${list.map(x => `<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer nofollow">${esc(x.title)}</a>`).join(', ')}</p>` : '';
const noWeb = () => `<p class="small mut">${t('Χωρίς αναζήτηση στο web αυτή τη φορά.', 'Without a web search this time.')}</p>`;

/* ---------- the sector ---------- */
/* id: of the list. The field for their own words is id-own */
export function sectorField(id, label, now, save) {
  const own = now.sector || now.type === 'other', k = own ? 'other' : now.type;
  return `<div class="stack sector"><div><label for="${id}">${label}</label><select id="${id}" ${now.fixed ? 'disabled' : ''}>${KINDS.filter(x => x !== 'other').map(x => `<option value="${x}" ${x === k ? 'selected' : ''}>${H(TYPES[x].name)}</option>`).join('')}<option value="other" ${own ? 'selected' : ''}>${t('Άλλο… (γράψτε το εσείς)', 'More… (write your own)')}</option></select></div>
    <div id="${id}-box" ${own ? '' : 'hidden'}><label for="${id}-own">${t('Με τι ασχολείται η εταιρεία;', 'What does the company do?')}</label><div class="join"><input type="text" id="${id}-own" maxlength="60" autocomplete="off" value="${esc(now.sector || '')}" placeholder="${t('π.χ. Κομμωτήριο', 'e.g. Hair salon')}">${save ? `<button class="btn" id="${id}-go">${t('Αποθήκευση', 'Save')}</button>` : ''}</div><p class="hint" id="${id}-near">${nearText(now.sector || '')}</p></div></div>`;
}
const nearText = v => { const k = nearest(v); return k ? t(`Ξεκινάτε από την πιο κοντινή έτοιμη λίστα: ${TYPES[k].name[0]}.`, `You start from the nearest ready list: ${TYPES[k].name[1]}.`) : t('Ξεκινάτε με γενικές δεξιότητες και τις προσαρμόζετε.', 'You start with general skills and adapt them.'); };
export const sectorOf = id => { const k = $('#' + id)?.value, sector = $(`#${id}-own`)?.value.trim() || ''; return { type: k, sector: k === 'other' ? sector : '' }; };
/* the list or the words changed. Returns the ready list that this leads to */
export function sectorSeen(id) { const { type: k, sector } = sectorOf(id); $(`#${id}-box`).hidden = k !== 'other'; $(`#${id}-near`).textContent = nearText(sector); return k === 'other' ? nearest(sector) || 'other' : k; }

/* the proposal of the AI for the whole list, on the skill list page */
export const sectorNow = () => D().co.sector || L(type().name);
export function adaptBox() {
  const x = lookNow(), where = esc(sectorNow());
  if (x.busy) return `<section class="mine part" aria-busy="true"><h2>${t(`Προσαρμογή της λίστας: ${where}`, `Fitting the list: ${where}`)}</h2><p class="spin" role="status">${t('Το AI ψάχνει στο web και γράφει προτάσεις. Μπορεί να πάρει ένα λεπτό.', 'The AI is searching the web and writing suggestions. This can take a minute.')}</p></section>`;
  if (x.got) { const r = x.got; return `<section class="mine part" id="adapt"><h2>${t(`Προτάσεις του AI: ${where}`, `The AI’s suggestions: ${where}`)}</h2><p>${t('Κρατήστε όσες ταιριάζουν στη δουλειά σας. Τις αλλάζετε και μετά.', 'Keep those that fit your work. You can change them later too.')}</p><form id="fadapt" class="stack"><ul class="offer">${r.skills.map((s, i) => `<li><label><input type="checkbox" name="of" value="${i}" ${x.off?.includes(i) ? '' : 'checked'}><span><b>${H(s.name)}</b>${H(s.good)}${L(s.safe) ? `<em>${H(s.safe)}</em>` : ''}</span></label></li>`).join('')}</ul>
    ${r.certs.length ? `<p class="small"><b>${t('Συνηθισμένα πιστοποιητικά', 'Usual certificates')}:</b> ${r.certs.map(H).join(', ')}. ${D().co.sandbox ? '' : t('Θα τα βρίσκετε έτοιμα όταν προσθέτετε πιστοποιητικό.', 'You will find them ready when you add a certificate.')}</p>` : ''}${r.links.length ? linkList(r.links) : noWeb()}
    ${D().co.sandbox ? '' : `<label class="tick"><input type="checkbox" id="otidy" ${x.tidy ? 'checked' : ''}><span>${t('Αφαίρεση όσων έτοιμων δεξιοτήτων δεν έχει χρησιμοποιήσει κανείς', 'Remove the ready skills that nobody has used')}</span></label>`}
    <p class="small mut">${t('Τα έγραψε AI και μπορεί να κάνει λάθος. Ελέγξτε ό,τι αφορά ασφάλεια, άδειες και νόμους.', 'AI wrote these and can be wrong. Check anything about safety, licences and the law.')}</p><p class="err" id="oerr" role="alert"></p><div class="row"><button class="btn" id="ogo">${t('Προσθήκη στη λίστα', 'Add to the list')}</button>${btn(t('Όχι τώρα', 'Not now'), 'nolook', '', 'line')}</div></form></section>`; }
  if (live() && !D().co.sector && D().co.type !== 'other' && !x.err) return `<p class="part">${btn(t('Προτάσεις από AI για τον κλάδο σας', 'AI suggestions for your sector'), 'looksector', '', 'line small', 'spark')} <span class="small mut">${t('Ψάχνει στο web. Εσείς διαλέγετε τι μπαίνει.', 'It searches the web. You choose what goes in.')}</span></p>`;
  if (live()) return `<section class="mine part"><h2>${t('Να ταιριάξει στον κλάδο σας;', 'Fit it to your sector?')}</h2><p>${t(`Το AI ψάχνει στο web τι χρειάζεται ο κλάδος «${where}» και προτείνει δεξιότητες και πιστοποιητικά. Εσείς διαλέγετε τι μπαίνει. Στέλνεται μόνο ο κλάδος και η λίστα σας.`, `The AI searches the web for what “${where}” needs, and suggests skills and certificates. You choose what goes in. Only the sector and your list are sent.`)}</p>${x.err ? `<p class="err" role="alert">${esc(x.err)}</p>` : ''}<div class="row" style="margin-top:12px">${btn(t('Έρευνα και προτάσεις', 'Research and suggest'), 'looksector', '', '', 'spark')}</div></section>`;
  return D().co.sector ? `<section class="mine part"><h2>${t(`Ο κλάδος σας: ${where}`, `Your sector: ${where}`)}</h2><p>${D().co.type === 'other' ? t('Ξεκινήσατε με γενικές δεξιότητες.', 'You started with general skills.') : t(`Ξεκινήσατε από την πιο κοντινή έτοιμη λίστα: ${TYPES[D().co.type].name[0]}.`, `You started from the nearest ready list: ${TYPES[D().co.type].name[1]}.`)} ${t('Προσθέστε από τις έτοιμες όλων των κλάδων ή γράψτε δικές σας.', 'Add from the ready skills of every sector, or write your own.')}</p><div class="row" style="margin-top:12px">${btn(t('Έτοιμες δεξιότητες', 'Ready skills'), 'dialog', 'data-v="library"', 'line', 'plus')}</div></section>` : '';
}
export async function lookSector(draw) { S.look = { busy: true }; draw(); try { keepLook({ got: await api('sector/look', {}) }); } catch (e) { S.look = { err: e.message }; } draw(); }
export const chosen = () => { const r = S.look.got; return { skills: $$('#fadapt [name=of]:checked').map(x => r.skills[+x.value]), certs: r.certs, tidy: !!$('#otidy')?.checked }; };

/* ---------- the skills ---------- */
const missing = () => { const on = D().skills.filter(s => !s.off), have = new Set(on.flatMap(s => s.name.map(flat))), keys = new Set(on.map(s => s.key).filter(Boolean)); return LIBRARY.filter(x => !keys.has(x.key) && !x.name.some(n => have.has(flat(n)))); };
/* names to pick while typing: at most six, and only once they have typed something */
export const nameList = id => `<datalist id="${id}"></datalist>`;
export function fillNames(field) { const l = field.list; if (l) l.innerHTML = field.value.trim().length < 2 ? '' : search(missing(), field.value, D().co.type).slice(0, 6).map(s => `<option value="${esc(L(s.name))}">`).join(''); }
const at = () => S.lang === 'en' ? 1 : 0;
export const isOurs = name => named(name);

export const MORE_DIALOGS = {
  /* The library holds hundreds of skills, so it opens with five. The rest is behind the search or a closed topic */
  library(a, { top, err, submit }) {
    S.lib = { on: new Set(), own: [], page: 0, ai: null };
    return `<form id="flib">${top(t('Προσθήκη δεξιοτήτων', 'Add skills'))}<div><label for="lq">${t('Τι ψάχνετε;', 'What are you looking for?')}</label><input type="text" inputmode="search" id="lq" autocomplete="off" placeholder="${t('π.χ. ασφάλεια, Excel, παραλαβή', 'e.g. safety, Excel, delivery')}"></div>
      <div id="libv" class="lib">${libView('')}</div><p class="small mut" id="lnote" role="status"></p>${err}<div class="row">${submit(t('Προσθήκη', 'Add'))}${btn(t('Γράψτε δική σας', 'Write your own'), 'ownskill', '', 'line')}${live() ? btn(t('Ρωτήστε το AI', 'Ask the AI'), 'libask', '', 'line', 'spark') : ''}</div></form>`;
  },
  /* a new skill in their own words */
  ownskill(a, { top, err, submit }) {
    S.got = null; S.carry = a.picks || []; return `<form id="fown">${top(t('Νέα δεξιότητα', 'New skill'))}${S.carry.length ? `<p class="mine note2">${S.carry.length === 1 ? t('Μαζί θα προστεθεί και αυτή που διαλέξατε.', 'The one you picked will be added too.') : t(`Μαζί θα προστεθούν και οι ${S.carry.length} που διαλέξατε.`, `The ${S.carry.length} you picked will be added too.`)}</p>` : ''}${skillFields({ name: a.name || '', good: a.good || '', need: 2, tech: true })}${err}${submit(t('Προσθήκη στη λίστα', 'Add to the list'))}</form>`;
  },
  /* an employee asks for one that is not on the list */
  askskill(a, { top, err, submit }) {
    return `<form id="fask">${top(t('Πρότεινε μια δεξιότητα', 'Suggest a skill'))}<p>${t('Η λίστα είναι της εταιρείας. Γράψε τι λείπει και ο υπεύθυνος την προσθέτει με ένα πάτημα.', 'The list belongs to the company. Write what is missing, and your manager adds it with one press.')}</p><div><label for="aq">${t('Ποια δεξιότητα;', 'Which skill?')}</label><input type="text" id="aq" maxlength="60" autocomplete="off" list="aql" placeholder="${t('π.χ. Συγκόλληση', 'e.g. Welding')}">${nameList('aql')}</div><span class="tag">${icon('eye')}${t('Ο υπεύθυνος θα δει το όνομά σου', 'Your manager will see your name')}</span>${err}${submit(t('Στείλε την πρόταση', 'Send the suggestion'))}</form>`;
  },
};
/* the fields of one skill, for a new one and for one on the list */
export function skillFields(s) {
  const p = [0, 1].map(i => s.practice?.[i] ? L(s.practice[i]) : ''), own = i => s.id ? L(tasksFor(s.key, i + 1, { good: s.good })[0]) : '', area = (id, label, v, hint, most) => `<div><label for="${id}">${label}</label><textarea id="${id}" rows="2" maxlength="${most}" placeholder="${esc(hint)}">${esc(v)}</textarea></div>`;
  return `<div><label for="sn">${t('Όνομα', 'Name')}</label><input type="text" id="sn" maxlength="60" autocomplete="off" value="${esc(L(s.name))}"></div>${s.id ? `<div><label for="sn2">${t('Όνομα στα αγγλικά', 'Name in Greek')}</label><input type="text" id="sn2" maxlength="60" autocomplete="off" value="${esc(s.name[1 - at()])}"></div>` : ''}${live() ? `<div class="mine help"><p>${t('Το AI ψάχνει τη δεξιότητα στο web και συμπληρώνει τα υπόλοιπα για εσάς.', 'The AI looks the skill up on the web and fills in the rest for you.')}</p>${btn(t('Συμπλήρωση με AI', 'Fill in with AI'), 'lookskill', '', 'line small', 'spark')}<div id="sw" role="status"></div></div>` : ''}
    <div><label for="sg">${t('Τι είναι καλή απόδειξη;', 'What is a good proof?')}</label><input type="text" id="sg" maxlength="160" autocomplete="off" value="${esc(L(s.good))}" placeholder="${t('π.χ. Συμπληρωμένο έντυπο ή φωτογραφία', 'e.g. A completed form or a photo')}"></div>${s.tech ? `<div><label for="sk">${t('Πόσοι πρέπει να το κάνουν χωρίς βοήθεια;', 'How many should work alone in it?')}</label><input type="number" id="sk" min="1" max="20" value="${s.need}"></div>` : ''}
    <fieldset class="lnames"><legend>${t('Πώς λέγονται τα επίπεδα;', 'What are the levels called?')}</legend>${[1, 2, 3].map(n => `<div><label for="l${n}">${n}, ${esc(means(n))}</label><input type="text" id="l${n}" maxlength="40" autocomplete="off" value="${esc(L(s.levels?.[n - 1] || readyNames(s.key)[n - 1]))}" placeholder="${esc(L(readyNames(s.key)[n - 1]))}"></div>`).join('')}<p class="hint">${t('Το νόημα κάθε επιπέδου μένει ίδιο. Αν σβήσετε ένα όνομα, επιστρέφει το έτοιμο.', 'What each level means stays the same. If you clear a name, the ready one comes back.')}</p></fieldset>
    <details class="extra" id="sx2" ${p.some(Boolean) ? 'open' : ''}><summary>${t('Ασφάλεια και εξάσκηση', 'Safety and practice')}</summary><div class="stack">${area('sf', t('Κανόνας ασφάλειας, αν χρειάζεται', 'Safety rule, if it needs one'), s.safe ? L(s.safe) : '', '', 200)}${area('p1', t('Εξάσκηση για όποιον ξεκινά', 'Practice for a beginner'), p[0], own(0), 240)}${area('p2', t('Εξάσκηση για να το κάνει χωρίς βοήθεια', 'Practice towards working alone'), p[1], own(1), 240)}</div></details>`;
}
export async function lookSkill(b, old) {
  const box = $('#sw'), name = $('#sn').value.trim(); b.disabled = true; box.innerHTML = `<p class="spin">${t('Ψάχνω στο web…', 'Searching the web…')}</p>`;
  try {
    const r = await api('skills/look', { name }); if (!$('#sn')) return; S.got = r;
    if (!old) $('#sn').value = L(r.name); $('#sg').value = L(r.good); $('#sf').value = L(r.safe); if (r.levels) [1, 2, 3].forEach(n => { $(`#l${n}`).value = L(r.levels[n - 1]); }); if (r.practice) { $('#p1').value = L(r.practice[0]); $('#p2').value = L(r.practice[1]); } $('#sx2').open = true;
    box.innerHTML = `<p>${t('Συμπληρώθηκε. Διαβάστε το πριν το αποθηκεύσετε, γιατί το AI μπορεί να κάνει λάθος.', 'Filled in. Read it before you save, because the AI can be wrong.')}</p>${r.links.length ? linkList(r.links) : noWeb()}`;
  } catch (e) { if ($('#sw')) box.innerHTML = `<p class="err">${esc(e.message)}</p>`; } finally { b.disabled = false; }
}
/* What to send: a field that still says what the AI or the list said keeps both languages, and one they wrote themselves is the same in both */
export function skillValues(old = {}) {
  const v = id => $('#' + id)?.value.trim() ?? '', g = S.got || {}, both = (mine, other) => at() ? [other, mine] : [mine, other];
  /* unchanged: keep the pair. Changed: only this language, unless both said the same or there was nothing */
  const two = (x, found, was) => [found, was].find(p => p && L(p) === x) || (x && was && was[0] !== was[1] ? both(x, was[1 - at()]) : [x, x]), p = [two(v('p1'), g.practice?.[0], old.practice?.[0]), two(v('p2'), g.practice?.[1], old.practice?.[1])];
  return { name: old.id ? both(v('sn'), v('sn2') || v('sn')) : two(v('sn'), g.name), good: two(v('sg'), g.good, old.good), safe: two(v('sf'), g.safe, old.safe), practice: p.some(x => x[0]) ? p : null, levels: [1, 2, 3].map(n => { const x = v(`l${n}`), ready = readyNames(old.key)[n - 1]; return !x || x === L(ready) ? ['', ''] : g.levels?.[n - 1] || old.levels?.[n - 1] ? two(x, g.levels?.[n - 1], old.levels?.[n - 1]) : both(x, ready[1 - at()]); }), ...($('#sk') ? { need: v('sk') } : {}) };
}
/* ---------- inside the library ---------- */
const pickRow = (s, brief, from) => `<li><label><input type="checkbox" name="lib" value="${s.key}" ${S.lib.on.has(s.key) ? 'checked' : ''}><span><b>${H(s.name)}</b>${brief ? '' : H(s.good)}${from && s.type !== D().co.type ? `<em>${s.type === 'other' ? t('Για κάθε κλάδο', 'For any sector') : H(TYPES[s.type].name)}</em>` : ''}</span></label></li>`;
const rows = (list, brief, from) => `<ul class="offer ${brief ? 'brief' : ''}">${list.map(s => pickRow(s, brief, from)).join('')}</ul>`;
const fold = (name, n, body) => `<details class="extra fold"><summary>${name} <span class="mut">${n}</span></summary>${body}</details>`;
/* one sector: what is usual, what is new, and its topics */
function sectorFolds(list, k, brief) {
  const own = list.filter(s => s.type === k), base = own.filter(s => TYPES[k].skills.some(x => x.id === s.key)), more = own.filter(s => MORE[k].some(m => m.key === s.key));
  return [[t('Βασικές του κλάδου', 'The sector’s basics'), base], [t('Όλο και πιο συχνές', 'Asked for more and more'), more], ...TOPICS[k].map((x, i) => [H(x), own.filter(s => s.topic === i)])].filter(x => x[1].length).map(([name, l]) => fold(name, l.length, rows(l, brief))).join('');
}
function libView(q) {
  const list = missing(), k = D().co.type;
  if (q.trim()) { const hits = search(list, q, k), some = hits.slice(0, 8); return some.length ? `${rows(some, false, true)}${hits.length > 8 ? `<p class="small mut">${t(`Και άλλες ${hits.length - 8}. Γράψτε κάτι πιο συγκεκριμένο για να τις δείτε.`, `And ${hits.length - 8} more. Write something more specific to see them.`)}</p>` : ''}` : `<p class="mut">${live() ? t('Δεν υπάρχει έτοιμη. Γράψτε τη δική σας ή ρωτήστε το AI.', 'There is no ready one. Write your own, or ask the AI.') : t('Δεν υπάρχει έτοιμη. Γράψτε τη δική σας.', 'There is no ready one. Write your own.')}</p>`; }
  const off = new Set(D().skills.filter(s => s.off).map(s => s.key)), first = firstPicks(list.filter(s => !off.has(s.key)), k), pages = Math.ceil(first.length / 5), at = S.lib.page % Math.max(1, pages), some = first.slice(at * 5, at * 5 + 5), rest = KINDS.filter(x => x !== k && x !== 'other');
  return `${some.length ? `<div class="row ends2"><h3>${t('Προτάσεις για εσάς', 'Suggested for you')}</h3>${pages > 1 ? btn(t('Άλλες πέντε', 'Another five'), 'libmore', '', 'line small') : ''}</div>${rows(some)}` : ''}
    <h3>${t('Ανά θέμα', 'By topic')}</h3>${sectorFolds(list, k)}${k === 'other' ? '' : fold(t('Για κάθε κλάδο', 'For any sector'), list.filter(s => s.type === 'other').length, rows(list.filter(s => s.type === 'other'), true))}
    ${fold(t('Άλλοι κλάδοι', 'Other sectors'), rest.length, `<div class="inner">${rest.map(x => fold(H(TYPES[x].name), list.filter(s => s.type === x).length, sectorFolds(list, x, true))).join('')}</div>`)}`;
}
/* what the AI proposed for the words in the field, or for the sector when it is empty. Ticked ones stay picked while they look elsewhere */
function aiView() {
  const x = S.lib.ai, back = `<button type="button" class="link" data-do="libback">${t('Πίσω στις έτοιμες', 'Back to the ready ones')}</button>`;
  if (x.busy) return `<p class="spin" role="status">${t('Το AI ψάχνει στο web και γράφει προτάσεις. Μπορεί να πάρει ένα λεπτό.', 'The AI is searching the web and writing suggestions. This can take a minute.')}</p>`;
  if (x.err) return `<p class="err" role="alert">${esc(x.err)}</p><p>${back}</p>`;
  return `<div class="row ends2"><h3>${x.want ? t(`Από το AI: ${esc(x.want)}`, `From the AI: ${esc(x.want)}`) : t('Από το AI, για τον κλάδο σας', 'From the AI, for your sector')}</h3>${back}</div>${x.list.length ? `<ul class="offer">${x.list.map(i => { const s = S.lib.own[i]; return `<li><label><input type="checkbox" name="lib" value="ai ${i}" ${S.lib.on.has(`ai ${i}`) ? 'checked' : ''}><span><b>${H(s.name)}</b>${H(s.good)}${L(s.safe) ? `<em>${H(s.safe)}</em>` : ''}</span></label></li>`; }).join('')}</ul>${x.links.length ? linkList(x.links) : noWeb()}${D().fit.co?.about ? '' : `<p class="small">${t('Για πιο σωστές προτάσεις,', 'For better suggestions,')} <a href="/app/advice#fit">${t('πείτε δυο λόγια για την εταιρεία', 'say a few words about the company')}</a>.</p>`}<p class="small mut">${t('Τα έγραψε AI και μπορεί να κάνει λάθος. Ελέγξτε ό,τι αφορά ασφάλεια, άδειες και νόμους.', 'AI wrote these and can be wrong. Check anything about safety, licences and the law.')}</p>` : `<p class="mut">${t('Το AI δεν βρήκε κάτι που να λείπει από τη λίστα σας. Δοκιμάστε άλλα λόγια ή γράψτε τη δική σας.', 'The AI found nothing that your list is missing. Try other words, or write your own.')}</p>`}`;
}
export async function libAsk(b) {
  const lib = S.lib, want = $('#lq').value.trim().slice(0, 200), show = () => { if (S.lib === lib && $('#libv')) { $('#libv').innerHTML = aiView(); $('#libv').scrollTop = 0; } };
  lib.ai = { busy: true, want }; b.disabled = true; show();
  try { const r = await api('sector/look', { want }); lib.ai = { want, links: r.links, list: r.skills.map(s => { const m = named(L(s.name)); return lib.own.push(m ? { ...s, ready: m.key } : s) - 1; }) }; } catch (e) { lib.ai = { want, err: e.message }; }
  b.disabled = false; show();
}
export const libBack = () => { S.lib.ai = null; sift($('#lq').value); };
export const sift = q => { if (S.lib.ai?.busy) return; S.lib.ai = null; $('#libv').innerHTML = libView(q); $('#libv').scrollTop = 0; };
export const libMore = () => { S.lib.page++; sift(''); };
export const libPicked = () => [...S.lib?.on || []].map(k => k.startsWith('ai ') ? { ...S.lib.own[+k.slice(3)], need: 2 } : { ready: k, need: 2 });
export function libPick(box) {
  S.lib.on[box.checked ? 'add' : 'delete'](box.value); for (const x of $$('#libv [name=lib]')) if (x.value === box.value) x.checked = box.checked;
  const n = S.lib.on.size, all = skills().filter(s => s.tech).length + n; $('#flib #go').textContent = n ? t(`Προσθήκη (${n})`, `Add (${n})`) : t('Προσθήκη', 'Add');
  $('#lnote').textContent = n && all > 15 ? t(`Η λίστα σας θα έχει ${all} τεχνικές δεξιότητες. Με 8 έως 15 η ομάδα βρίσκει πιο εύκολα τι ψάχνει.`, `Your list will have ${all} technical skills. With 8 to 15, the team finds things more easily.`) : '';
}
