/* Suggestions: one field, the skills and the steps that come back, and the plan they go into.
   The employee's page and the company's are the same page: side 'me' and side 'co'.
   With AI on, the answer comes from the server. Without it, or when it fails, the rules in suggest.js answer, and the page says which of the two it was. */
import { COURSES } from './content.js';
import { suggest, world, hows, named, WANTS } from './suggest.js';
import { linkList } from './more.js';
import { S, D, $, t, L, H, esc, icon, many, plus, iso, gap, date, me, mine, skill, lvl, openGoals, own, track, only, chip, head, btn, dot, flat, api, fresh, count } from './core.js';

const st = side => (S.sug ??= {})[side] ??= {};
const live = () => D().on.ai && D().co.ai && !me().gone, may = side => live() && (side === 'co' || me().aiOk || D().co.sandbox);
const mySteps = side => D().steps.filter(x => x.side === side), open = side => mySteps(side).filter(x => !x.done);
export const know = side => world(D(), side);

/* What to show: the answer to the last question, else the AI's last answer from before, else what the record says by itself */
function answer(side) {
  const x = st(side), level = id => lvl(mine(), id) ?? 0;
  /* the AI's answer may be from last week: a skill may have joined the list since then, or left it, or been reached */
  const listed = s => { const k = !s.id && D().skills.find(q => !q.off && q.name.some(n => flat(n) === flat(L(s.name)))); return k ? { id: k.id, to: level(k.id) + 1, why: s.why } : s; };
  const no = D().fit[side]?.no.map(flat) || [], fits = r => no.length ? { ...r, skills: r.skills.filter(s => ![(s.id ? skill(s.id).name : s.name)].flat(2).some(n => no.includes(flat(n)))) } : r;
  const keep = r => { const list = r.skills.map(listed).filter(s => !s.id || (!skill(s.id).off && (side === 'co' || (level(s.id) < s.to && s.to <= 3)))); return list.length || r.steps.length ? { ...r, skills: list } : null; };
  return fits((x.ai && keep(x.ai)) || (!x.q && D().tips?.[side] && keep(D().tips[side])) || suggest(know(side), side, x.q?.text || '', x.q?.months || 3));
}
export async function askNow(side, draw) {
  const x = st(side), q = { text: (x.text || '').trim(), months: x.months || 3 }; Object.assign(x, { q, ai: null, err: '' });
  if (!may(side)) return draw(); x.busy = true; draw();
  try { x.ai = await api('suggest', { side, ...q }); (D().tips ??= {})[side] = { ...x.ai, at: new Date().toISOString() }; } catch (e) { x.err = e.message; } finally { x.busy = false; }
  draw();
}

/* ---------- the field ---------- */
function field(side, small) {
  const x = st(side), co = side === 'co', ai = may(side), list = (WANTS[D().co.type]?.[side] || []).filter(a => a.say), label = co ? t('Τι έρχεται ή τι σας απασχολεί;', 'What is coming up, or on your mind?') : t('Τι θέλεις να πετύχεις;', 'What do you want to achieve?');
  const go = `<button class="btn" id="wgo" ${x.busy ? 'disabled' : ''}>${icon('spark')}${x.busy ? t('Σκέφτομαι…', 'Thinking…') : ai ? t('Προτάσεις από AI', 'Suggest with AI') : co ? t('Δείτε προτάσεις', 'Get suggestions') : t('Δες προτάσεις', 'Get suggestions')}</button>`;
  const eg = list[0]?.say || ['Θέλω να αναλάβω περισσότερες ευθύνες', 'I want to take on more responsibility'], hint = t(`π.χ. ${eg[0]}`, `e.g. ${eg[1]}`);
  if (small) return `<form class="wish" id="fideas" data-side="${side}"><label for="wt">${label}</label><div><input type="text" id="wt" maxlength="300" autocomplete="off" placeholder="${hint}" value="${esc(x.text || '')}">${go}</div></form>`;
  return `<section class="field askfield"><form class="stack" id="fideas" data-side="${side}"><div><label for="wt" class="big">${label}</label><textarea id="wt" rows="2" maxlength="300" placeholder="${hint}">${esc(x.text || '')}</textarea></div>
    <div class="quick" role="group" aria-label="${t('Έτοιμα παραδείγματα', 'Ready examples')}">${list.map((a, i) => `<button type="button" data-do="want" data-i="${i}" ${x.busy ? 'disabled' : ''}>${H(a.say)}</button>`).join('')}</div>
    <div class="row ends2"><div class="row"><span id="wl">${t('Μέσα σε', 'Within')}</span><div class="seg" role="group" aria-labelledby="wl">${[1, 3, 6].map(n => `<button type="button" id="wm${n}" data-do="within" data-v="${n}" aria-pressed="${(x.months || 3) === n}">${many(n, t('μήνα', 'month'), t('μήνες', 'months'))}</button>`).join('')}</div></div>${go}</div></form>
    <p class="small">${ai ? (co ? t('Τις γράφει AI, γι’ αυτό ελέγξτε τις. Τα ονόματα της ομάδας αφαιρούνται πριν σταλεί κάτι.', 'Written by AI, so check them. Your team’s names are taken out before anything is sent.') : t('Τις γράφει AI, γι’ αυτό έλεγξέ τες. Τα ονόματα της ομάδας αφαιρούνται πριν σταλεί κάτι.', 'Written by AI, so check them. Your team’s names are taken out before anything is sent.')) : co ? t('Βγαίνουν από τον πίνακα της ομάδας, τους στόχους και τα πιστοποιητικά. Ό,τι γράφετε εδώ δεν στέλνεται πουθενά.', 'They come from the team’s table, the goals and the certificates. What you write here is not sent anywhere.') : t('Βγαίνουν από το αρχείο σου και όσα χρειάζεται η ομάδα. Ό,τι γράφεις εδώ δεν στέλνεται πουθενά.', 'They come from your record and what the team needs. What you write here is not sent anywhere.')}</p></section>`;
}
/* what makes the suggestions theirs: a few words about them, and what they have turned down */
function fitBox(side) {
  const co = side === 'co', f = D().fit[side] || { about: '', no: [] }; if (!live() && !f.no.length) return '';
  const say = f.about ? co ? t('Τι ξέρει το AI για την εταιρεία', 'What the AI knows about the company') : t('Τι ξέρει το AI για όσα θέλεις', 'What the AI knows about what you want') : co ? t('Πείτε δυο λόγια για την εταιρεία, για πιο σωστές προτάσεις', 'Say a few words about the company, for better suggestions') : t('Πες τι θέλεις από τη δουλειά σου, για πιο σωστές προτάσεις', 'Say what you want from your work, for better suggestions');
  return `<details class="extra fold" id="fit" ${$('#fit')?.open || location.hash === '#fit' ? 'open' : ''}><summary>${say}</summary><div class="stack">${live() ? `<form id="ffit" data-side="${side}" class="stack"><div><label for="fa">${co ? t('Τι κάνετε, για ποιους και πόσα άτομα είστε;', 'What do you do, for whom, and how many are you?') : t('Τι σου αρέσει, πού θέλεις να φτάσεις, τι δεν θέλεις;', 'What do you enjoy, where do you want to get, what don’t you want?')}</label><textarea id="fa" rows="3" maxlength="400" placeholder="${co ? t('π.χ. Συντηρούμε κλιματισμό σε ξενοδοχεία στην Κρήτη. Είμαστε 12 και το καλοκαίρι 20.', 'e.g. We service air conditioning in hotels in Crete. We are 12, and 20 in summer.') : t('π.χ. Μου αρέσει η δουλειά στο εργοτάξιο και θέλω κάποτε να τρέχω δικό μου έργο. Όχι πολλά χαρτιά.', 'e.g. I like being on site, and one day I want to run my own project. Not much paperwork.')}">${esc(f.about)}</textarea></div><p class="small mut">${co ? t('Το AI το λαμβάνει υπόψη σε κάθε πρόταση, και σε όσες ζητούν οι εργαζόμενοι. Μη γράψετε ονόματα ή μυστικά.', 'The AI takes it into account in every suggestion, also in those that employees ask for. Don’t write names or secrets.') : t('Το βλέπεις μόνο εσύ. Το παίρνει το AI όταν ζητάς προτάσεις ή ρωτάς τον προπονητή.', 'Only you see it. The AI gets it when you ask for suggestions or ask the coach.')}</p><div><button class="btn line" id="go">${t('Αποθήκευση', 'Save')}</button></div><p class="err" id="de" role="alert"></p></form>` : ''}
    ${f.no.length ? `<div><h3>${t('Δεν προτείνονται ξανά', 'Not suggested again')}</h3><p class="small mut" style="margin-bottom:8px">${co ? t('Πατήστε μία για να μπορεί να προταθεί πάλι.', 'Press one so that it can be suggested again.') : t('Πάτα μία για να μπορεί να προταθεί πάλι.', 'Press one so that it can be suggested again.')}</p><div class="quick">${f.no.map(n => `<button type="button" data-do="fitback" data-v="${esc(n)}">${esc(fitName(n))}</button>`).join('')}</div></div>` : ''}</div></details>`;
}
const fitName = n => { const k = D().skills.find(s => s.name.some(x => flat(x) === flat(n))) || named(n); return k ? L(k.name) : n; };
const consent = () => `<section class="mine part"><h2>${t('Θέλεις προτάσεις και από AI;', 'Would you like suggestions from AI too?')}</h2><p>${t('Μια υπηρεσία AI διαβάζει όσα γράφεις, τη θέση, τις δεξιότητες, τους στόχους, το πλάνο, τα πιστοποιητικά, τα σημειώματα από τις αποδείξεις σου και όσα γράψεις ότι θέλεις από τη δουλειά σου. Το όνομά σου, τα ονόματα των συναδέλφων και της εταιρείας αφαιρούνται πρώτα. Πριν απαντήσει, ψάχνει στο web για τη θέση, τον κλάδο και όσα έγραψες, ποτέ για εσένα. Η εταιρεία δεν μαθαίνει ούτε τι ρώτησες ούτε αν ρώτησες.', 'An AI service reads what you write, your job title, skills, goals, plan, certificates, proof notes and what you write that you want from your work. Your name, your colleagues’ names and the company’s are taken out first. Before it answers, it searches the web for the job, the sector and what you wrote, never for you. Your company learns neither what you asked nor whether you asked.')}</p><div class="row" style="margin-top:14px">${btn(t('Ναι, το επιτρέπω', 'Yes, I allow it'), 'aiyes')}</div><p class="hint">${t('Το αλλάζεις όποτε θες από τον λογαριασμό σου.', 'You can change this any time on your account page.')}</p></section>`;

/* ---------- the skills ---------- */
function skillRow(x, i, side, months, brief) {
  /* the small label sits beside the name on the dashboard, and on a line of its own on the cards */
  const co = side === 'co', nope = brief ? '' : `<button type="button" class="link" data-do="notfit" data-i="${i}">${t('Δεν ταιριάζει', 'Not for ' + (co ? 'us' : 'me'))}</button>`, s = x.id && skill(x.id), label = (name, c) => brief ? [`${name} ${c}`, ''] : [name, `<div>${c}</div>`], what = ([title, extra], acts, more = '') => `<li><div><h3>${title}</h3>${extra}<p class="mut">${H(x.why)}</p>${more}</div><div class="acts">${acts}${nope}</div></li>`;
  if (!s) {
    const asked = S.wished?.has(flat(L(x.name))), good = L(x.good), more = brief ? '' : co ? (good ? `${t('Καλή απόδειξη', 'Good proof')}: ${esc(good)}` : '') : asked ? '' : t('Αν την προτείνεις, ο υπεύθυνος βλέπει το όνομά σου.', 'If you suggest it, your manager sees your name.');
    return what(label(H(x.name), chip('wait', t('Νέα', 'New'))), co ? btn(t('Προσθήκη στη λίστα', 'Add to the list'), 'addskill', `data-i="${i}"`, 'small', 'plus') : asked ? chip('', t('Προτάθηκε', 'Suggested')) : btn(t('Πρότεινέ τη', 'Suggest it'), 'wish', `data-i="${i}"`, 'line small'), more && `<p class="small mut">${more}</p>`);
  }
  if (co) {
    const have = count(s.id, 2), g = D().teamGoals.find(g => g.s === s.id && !g.reached), ok = have >= s.need;
    return what(label(H(s.name), fresh() ? chip('plain', t('Χωρίς επίπεδα', 'No levels yet')) : chip(ok ? '' : 'bad', `${have}/${s.need}`)), g ? chip('plain', t(`Ομαδικός στόχος έως ${date(g.due)}`, `Team goal by ${date(g.due)}`)) : btn(t('Ομαδικός στόχος', 'Team goal'), 'dialog', `data-v="teamgoal" data-s="${s.id}" data-days="${months * 30}"`, ok ? 'line small' : 'small'));
  }
  const n = lvl(mine(), s.id) ?? 0, g = openGoals(mine()).find(g => g.s === s.id);
  return what([H(s.name), `<div class="row small">${track(n, x.to)}<span>${n} → ${x.to}, ${esc(own(x.to, s))}</span></div>`], g ? chip('plain', t(`Στόχος έως ${date(g.due)}`, `Goal by ${date(g.due)}`)) : btn(t('Τον διαλέγω', 'Pick it'), 'dialog', `data-v="goal" data-s="${s.id}" data-n="${x.to}" data-days="${months * 30}" data-how="1"`, 'small'));
}

/* ---------- the steps ---------- */
const courseLink = url => { const c = COURSES.find(x => x.url === url); return c ? `<a href="${c.url}" target="_blank" rel="noopener">${t('Άνοιγμα', 'Open')}: ${esc(c.by)}</a>` : ''; };
const under = (...x) => { const y = x.filter(Boolean); return y.length ? `<span>${y.join(', ')}</span>` : ''; };
const has = (side, s) => open(side).some(x => x.text === L(s.text) && (x.s || '') === (s.skill || ''));      /* the same words about another skill are another step */
function stepRow(x, i, side) {
  const d = plus(x.days), text = L(x.text), go = { confirm: ['/app/confirm', t('Επιβεβαιώσεις', 'Confirmations')], certificates: ['/app/certificates', t('Πιστοποιητικά', 'Certificates')] }[x.go];
  return `<li><time class="day k-step" datetime="${iso(d)}"><small>${esc(d.toLocaleDateString(S.lang === 'el' ? 'el-GR' : 'en-GB', { month: 'short' }))}</small><b>${d.getDate()}</b></time><p>${esc(text)}${under(x.skill && H(skill(x.skill).name), courseLink(x.course), go && `<a href="${go[0]}">${go[1]}</a>`)}</p>${has(side, x) ? chip('', t('Στο πλάνο', 'In the plan')) : `<button type="button" class="btn line small add" data-do="addstep" data-i="${i}" aria-label="${t('Στο πλάνο', 'Add to the plan')}: ${esc(text)}">${icon('plus')}<span>${t('Στο πλάνο', 'Add')}</span></button>`}</li>`;
}

/* ---------- the plan ---------- */
const wait = x => !x.due ? '' : gap(x.due) < 0 ? chip('wait', t(`Ήταν για ${date(x.due)}`, `Was for ${date(x.due)}`)) : chip('plain', gap(x.due) === 0 ? t('Σήμερα', 'Today') : date(x.due));
const planRow = x => x.wish
  ? `<li>${icon('spark')}<p><b>${t('Νέα δεξιότητα στη λίστα', 'New skill for the list')}: ${esc(x.wish)}</b><span>${dot(`${t('Το πρότεινε', 'Suggested by')}: ${esc(x.by)}`)}</span></p>${btn(t('Προσθήκη', 'Add'), 'addwish', `data-id="${x.id}"`, 'small')}<button type="button" class="x" data-do="dropstep" data-id="${x.id}" aria-label="${t('Όχι τώρα', 'Not now')}: ${esc(x.wish)}">×</button></li>`
  : `<li class="${x.done ? 'done' : ''}"><input type="checkbox" id="st-${x.id}" data-step="${x.id}" ${x.done ? 'checked' : ''}><p><label for="st-${x.id}">${esc(x.text)}</label>${under(x.s && H(skill(x.s).name), courseLink(x.course))}</p>${x.done ? '' : wait(x)}<button type="button" class="x" data-do="dropstep" data-id="${x.id}" aria-label="${t('Διαγραφή', 'Delete')}: ${esc(x.text)}">×</button></li>`;
function planBox(side) {
  const co = side === 'co', now = open(side), past = mySteps(side).filter(x => x.done);
  return `<section class="box part" id="plan"><header><h2>${co ? t('Το πλάνο της εταιρείας', 'The company’s plan') : t('Το πλάνο σου', 'Your plan')}</h2><span class="tag">${icon('lock')}${co ? t('Το βλέπουν μόνο οι διαχειριστές', 'Only managers see it') : t('Μόνο εσύ το βλέπεις', 'Only you see this')}</span></header>
    ${now.length ? `<ul class="plan">${now.map(planRow).join('')}</ul>` : `<p class="mut">${co ? t('Βάλτε εδώ βήματα από τις προτάσεις ή γράψτε δικά σας. Όσα έχουν ημερομηνία φαίνονται και στο ημερολόγιο.', 'Add steps from the suggestions, or write your own. Those with a date also show in the calendar.') : t('Βάλε εδώ βήματα από τις προτάσεις ή γράψε δικά σου. Όσα έχουν ημερομηνία φαίνονται και στο ημερολόγιό σου.', 'Add steps from the suggestions, or write your own. Those with a date also show in your calendar.')}</p>`}
    <form class="ownstep" id="fstep" data-side="${side}"><div><label for="sx">${co ? t('Δικό σας βήμα', 'Your own step') : t('Δικό σου βήμα', 'Your own step')}</label><input type="text" id="sx" maxlength="240" autocomplete="off"></div><div><label for="sd">${t('Έως, αν θέλεις', 'By, if you like').replace('θέλεις', co ? 'θέλετε' : 'θέλεις')}</label><input type="date" id="sd" min="${iso(plus(0))}"></div><button class="btn line" id="sgo">${t('Προσθήκη', 'Add')}</button><p class="err" id="serr" role="alert"></p></form>
    ${past.length ? `<details class="extra" ${S.pastSteps ? 'open' : ''} id="pastd"><summary>${t(`Έγιναν τις τελευταίες 30 ημέρες: ${past.length}`, `Done in the last 30 days: ${past.length}`)}</summary><ul class="plan">${past.map(planRow).join('')}</ul></details>` : ''}</section>`;
}

/* ---------- the page ---------- */
function page(side) {
  const co = side === 'co', x = st(side), r = answer(side), left = r.steps.filter(s => !has(side, s)).length, safe = [...new Set(r.steps.map(s => s.skill && L(skill(s.skill).safe)).filter(Boolean))]; S.shown = { ...S.shown, [side]: r };
  const note = x.err ? `${esc(dot(x.err))} ${co ? t('Οι παρακάτω βγαίνουν από τα στοιχεία της ομάδας.', 'The ones below come from the team’s own data.') : t('Οι παρακάτω βγαίνουν από το αρχείο σου.', 'The ones below come from your record.')}` : r.note === 'none' ? (co ? t('Δεν βρέθηκε δεξιότητα που να ταιριάζει με αυτό που γράψατε. Δείτε τι χρειάζεται η ομάδα σήμερα ή δοκιμάστε άλλα λόγια.', 'No skill matches what you wrote. See what the team needs today, or try other words.') : t('Δεν βρέθηκε δεξιότητα που να ταιριάζει με αυτό που έγραψες. Δες τι προτείνει το αρχείο σου ή δοκίμασε άλλα λόγια.', 'No skill matches what you wrote. See what your record suggests, or try other words.')) : r.note === 'top' ? t('Σε αυτό που έγραψες έχεις ήδη το ανώτερο επίπεδο. Δες τι άλλο προτείνει το αρχείο σου.', 'You already have the top level in what you wrote. See what else your record suggests.') : '';
  const from = r.ai ? `<p class="from"><span class="tag">${icon('spark')}${t('Από AI', 'From AI')}${r.at ? `, ${date(r.at)}` : ''}</span>${r.asked ? `<span>${t(`«${esc(r.asked)}»`, `“${esc(r.asked)}”`)}</span>` : ''}<button type="button" class="link" data-do="cleartips">${t('Διαγραφή', 'Delete')}</button></p>${r.links ? r.links.length ? linkList(r.links) : `<p class="small mut">${t('Χωρίς αναζήτηση στο web αυτή τη φορά.', 'Without a web search this time.')}</p>` : ''}` : r.asked ? `<p class="from"><span>${t(`Για: «${esc(r.asked)}»`, `For: “${esc(r.asked)}”`)}</span><button type="button" class="link" data-do="cleartips">${t('Καθαρισμός', 'Clear')}</button></p>` : '';
  return head(t('Προτάσεις', 'Suggestions'), co ? t('Γράψτε τι έρχεται και δείτε ποιες δεξιότητες χρειάζεται η ομάδα και τι να κάνετε.', 'Write what is coming, and see which skills the team needs and what to do.') : t('Γράψε τι θέλεις και δες ποιες δεξιότητες ταιριάζουν και τι να κάνεις μετά.', 'Write what you want, and see which skills fit and what to do next.'), co ? '' : only()) + field(side) + (co || !live() || may('me') ? fitBox(side) : '') + (!co && live() && !may('me') ? consent() : '') +
    (x.busy ? `<p class="spin" role="status">${t('Ψάχνω στο web και μετά γράφω προτάσεις. Μπορεί να πάρει ένα λεπτό.', 'Searching the web, then writing suggestions. This can take a minute.')}</p>` : `<div id="found">${note ? `<p class="mine note2" role="status">${note}</p>` : ''}${from}<div class="results">
      <section class="box"><header><h2>${co ? t('Δεξιότητες που χρειάζεται η ομάδα', 'Skills the team needs') : t('Δεξιότητες για σένα', 'Skills for you')}</h2></header>${r.skills.length ? `<ul class="picks tall">${r.skills.map((s, i) => skillRow(s, i, side, r.months || 3)).join('')}</ul>` : `<p class="mut">${co ? t('Κάθε δουλειά στη λίστα σας έχει αρκετούς ανθρώπους.', 'Every job on your list has enough people.') : t('Έχεις ήδη το ανώτερο επίπεδο σε όσα έχεις στο αρχείο σου.', 'You already have the top level in everything on your record.')}</p>`}</section>
      <section class="box"><header><h2>${co ? t('Τι να κάνετε', 'What to do') : t('Τι να κάνεις', 'What to do')}</h2>${left > 1 ? `<button type="button" class="link" data-do="addsteps">${t('Όλα στο πλάνο', 'Add them all')}</button>` : ''}</header><ul class="when todo2">${r.steps.map((s, i) => stepRow(s, i, side)).join('')}</ul>${safe.map(s => `<p class="small"><b>${esc(s)}</b></p>`).join('')}</section></div></div>`) + planBox(side);
}
export const IDEAS = { ideas: () => page('me'), advice: () => page('co') };

/* ---------- the box on the dashboard ---------- */
export function tipsBox(side) {
  const co = side === 'co', r = answer(side), now = open(side), few = now.slice(0, 3), href = co ? '/app/advice' : '/app/ideas'; S.shown = { ...S.shown, [side]: r };
  return `<section class="box" data-w="tips" aria-labelledby="w-tips"><header><h2 id="w-tips">${t('Προτάσεις', 'Suggestions')}</h2><a class="link" href="${href}">${t('Όλες', 'All')}</a></header>${field(side, 1)}
    ${r.skills.length ? `<ul class="picks">${r.skills.slice(0, 2).map((s, i) => skillRow(s, i, side, r.months || 3, 1)).join('')}</ul>` : ''}
    ${few.length ? `<div><h3>${t('Επόμενα βήματα στο πλάνο', 'Next steps in the plan')}</h3><ul class="plan">${few.map(planRow).join('')}</ul>${now.length > few.length ? `<a class="link" href="${href}#plan">${t(`και άλλα ${now.length - few.length}`, `and ${now.length - few.length} more`)}</a>` : ''}</div>` : ''}</section>`;
}

/* ---------- small answers for the buttons in app.js ---------- */
export const wantOf = (side, i) => L((WANTS[D().co.type]?.[side] || []).filter(a => a.say)[i]?.say);
export const typed = (side, v) => { st(side).text = v; };
export const within = (side, n) => { st(side).months = n; };
export const forgetTips = side => { S.sug[side] = {}; if (D().tips) delete D().tips[side]; };
export const planned = (side, i) => { const r = S.shown[side], list = i === undefined ? r.steps.filter(s => !has(side, s)) : [r.steps[i]]; return list.map(s => ({ text: L(s.text), due: iso(plus(s.days)), skill: s.skill, course: s.course })); };
/* a skill that is not on the list yet: one of ours goes in with both languages, anything else as it was written */
export const newSkill = (name, good) => { const m = named(name); return m ? { ready: m.key, need: 2 } : { name, good: good || '', need: 2 }; };
/* another way to fill in "What will you do to get there?" */
export function nextHow(s, n) { const list = hows(know('me'), skill(s), +n); S.how = ((S.how ?? -1) + 1) % list.length; return L(list[S.how]).slice(0, 160); }
export const showFound = () => { const el = $('#found'), r = el?.getBoundingClientRect(); if (r && r.top > innerHeight * .7) el.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); };
