/* The two dashboards and the calendar. Each person chooses which boxes to see and where; the choice is saved with the account.
   The company's side shows confirmed skills, goals and certificates. Never the coach, a streak or a proof that was not confirmed. */
import { S, D, t, L, H, esc, icon, quote, many, day0, plus, iso, at, gap, date, me, mine, skills, skill, team, person, lvl, able, risks, fresh, own, masters, openGoals, mainGoal, proofsOf, forMe, left, first, call, stairs, only, face, named, goalState, chip, daysLeft, head, btn, dot } from './core.js';
import { weekTask, streak, sendBtn } from './me.js';
import { steps } from './co.js';
import { tipsBox } from './ideas.js';

const loc = () => S.lang === 'el' ? 'el-GR' : 'en-GB';
const go = (href, label) => `<a class="link" href="${href}">${label}</a>`;
const box = (id, title, body, more = '', cls = '') => `<section class="box ${cls}" data-w="${id}" aria-labelledby="w-${id}"><header><h2 id="w-${id}">${title}</h2>${more}</header>${body}</section>`;
const none = x => `<p class="mut">${x}</p>`;

/* ---------- everything with a date ---------- */
const KIND = { goal: ['Στόχος', 'Goal', 'flag'], team: ['Ομαδικός στόχος', 'Team goal', 'people'], cert: ['Πιστοποιητικό', 'Certificate', 'card'], step: ['Βήμα του πλάνου', 'Step of the plan', 'spark'] };
export function dates(co) {
  const out = [], who = id => co ? `${esc(person(id).name)}: ` : '', open = co ? '/app/team-goals' : '/app/goals';
  for (const g of D().goals) if ((co || g.who === mine()) && !skill(g.s).off && !person(g.who).gone) out.push({ on: g.reached ? iso(at(g.reached)) : g.due, k: 'goal', title: who(g.who) + H(skill(g.s).name), sub: t(`Επίπεδο ${g.n}`, `Level ${g.n}`), href: open, done: !!g.reached, bad: goalState(g) === 'late' });
  for (const g of D().teamGoals) if (!skill(g.s).off) { const have = D().count[g.s] || 0; out.push({ on: g.reached ? iso(at(g.reached)) : g.due, k: 'team', title: H(skill(g.s).name), sub: t(`${have} από ${g.people} άτομα στο επίπεδο ${g.n}`, `${have} of ${g.people} people at level ${g.n}`), href: co ? '/app/team-goals' : '/app/today', done: !!g.reached, bad: !g.reached && gap(g.due) < 0 }); }
  for (const c of D().certs) if (c.expires && (co || c.who === mine()) && !person(c.who).gone) out.push({ on: c.expires, k: 'cert', title: who(c.who) + esc(c.name), sub: c.renew ? t('Θεώρηση έως τότε', 'Renew by then') : t('Λήγει', 'Expires'), href: co ? '/app/certificates' : '/app/certs', bad: left(c) < 0, soon: left(c) >= 0 && left(c) <= 60 });
  for (const x of D().steps) if (x.due && !x.wish && x.side === (co ? 'co' : 'me')) out.push({ on: x.done ? iso(at(x.done)) : x.due, k: 'step', title: esc(x.text), sub: x.s ? H(skill(x.s).name) : co ? t('Της εταιρείας', 'The company’s') : t('Μόνο εσύ το βλέπεις', 'Only you see this'), href: co ? '/app/advice#plan' : '/app/ideas#plan', done: !!x.done, bad: !x.done && gap(x.due) < 0 });
  return out.sort((a, b) => a.on < b.on ? -1 : a.on > b.on ? 1 : 0);
}
const when = e => e.done ? chip('', e.k === 'step' ? t('Έγινε', 'Done') : t('Επιτεύχθηκε', 'Reached')) : e.bad ? chip(e.k === 'step' ? 'wait' : 'bad', e.k === 'cert' ? t('Έληξε', 'Expired') : e.k === 'step' ? t('Πέρασε', 'Past') : t('Εκπρόθεσμος', 'Overdue')) : gap(e.on) === 0 ? chip('wait', t('Σήμερα', 'Today')) : gap(e.on) === 1 ? chip('wait', t('Αύριο', 'Tomorrow')) : gap(e.on) <= 60 ? chip(e.soon || gap(e.on) <= 7 ? 'wait' : 'plain', t(`σε ${gap(e.on)} ημέρες`, `in ${gap(e.on)} days`)) : chip('plain', date(e.on));
const row = e => { const d = at(e.on); return `<li><time class="day k-${e.k}" datetime="${e.on}"><small>${esc(d.toLocaleDateString(loc(), { month: 'short' }))}</small><b>${d.getDate()}</b></time><a href="${e.href}"><b>${e.title}</b><span>${H(KIND[e.k].slice(0, 2))}, ${e.sub}</span></a>${when(e)}</li>`; };
function deadlines(co) {
  const all = dates(co).filter(e => e.k !== 'step'), late = all.filter(e => e.bad && !e.done), next = [...late, ...all.filter(e => !e.done && !e.bad)], past = all.filter(e => e.done).reverse(), list = S.pastDates ? past : next, some = list.slice(0, 6);
  const tab = (v, label) => `<button type="button" data-do="when" data-v="${v}" aria-pressed="${!!S.pastDates === !!v}">${label}</button>`;
  return box('dates', t('Προθεσμίες', 'Deadlines'), some.length ? `<ul class="when">${some.map(row).join('')}</ul>` : none(S.pastDates ? t('Τίποτα ολοκληρωμένο ακόμη.', 'Nothing completed yet.') : t('Δεν έρχεται κάποια προθεσμία.', 'No deadlines coming up.')), `<div class="tabs" role="group" aria-label="${t('Ποιες προθεσμίες', 'Which deadlines')}">${tab('', t('Επόμενες', 'Upcoming'))}${tab('1', t('Ολοκληρωμένες', 'Completed'))}</div>`);
}

/* ---------- calendar ---------- */
const monthOf = () => { const d = day0(); return new Date(d.getFullYear(), d.getMonth() + (S.month || 0), 1); };
function cells(m) { const from = new Date(m), shift = (m.getDay() + 6) % 7; from.setDate(1 - shift); const days = shift + new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate(); return [...Array(Math.ceil(days / 7) * 7)].map((_, i) => new Date(from.getFullYear(), from.getMonth(), from.getDate() + i)); }
const weekdays = kind => [...Array(7)].map((_, i) => new Date(2024, 0, 1 + i).toLocaleDateString(loc(), { weekday: kind }));
const MONTHS = ['Ιανουάριος', 'Φεβρουάριος', 'Μάρτιος', 'Απρίλιος', 'Μάιος', 'Ιούνιος', 'Ιούλιος', 'Αύγουστος', 'Σεπτέμβριος', 'Οκτώβριος', 'Νοέμβριος', 'Δεκέμβριος'];
const name = m => `${S.lang === 'el' ? MONTHS[m.getMonth()] : m.toLocaleDateString('en-GB', { month: 'long' })} ${m.getFullYear()}`;
const turn = () => `<div class="turn"><button type="button" data-do="month" data-v="-1" aria-label="${t('Προηγούμενος μήνας', 'Previous month')}">‹</button><button type="button" data-do="month" data-v="1" aria-label="${t('Επόμενος μήνας', 'Next month')}">›</button></div>`;
const byDay = list => list.reduce((o, e) => ((o[e.on] ??= []).push(e), o), {});
function small(co) {
  const m = monthOf(), on = byDay(dates(co)), today = iso(day0()), page = co ? '/app/dates' : '/app/calendar';
  return box('calendar', esc(name(m)), `<table class="mini"><thead><tr>${weekdays('narrow').map((d, i) => `<th scope="col"><abbr title="${esc(weekdays('long')[i])}">${esc(d)}</abbr></th>`).join('')}</tr></thead><tbody>${cells(m).reduce((rows, d, i) => { if (i % 7 === 0) rows.push(''); const k = iso(d), n = on[k]?.length; rows[rows.length - 1] += `<td class="${d.getMonth() !== m.getMonth() ? 'other' : ''} ${k === today ? 'now' : ''}">${n ? `<a href="${page}" title="${on[k].map(e => e.title).join(', ')}" aria-label="${date(d)}: ${many(n, t('προθεσμία', 'deadline'), t('προθεσμίες', 'deadlines'))}">${d.getDate()}<i class="${on[k].some(e => e.bad) ? 'bad' : ''}"></i></a>` : `<span>${d.getDate()}</span>`}</td>`; return rows; }, []).map(r => `<tr>${r}</tr>`).join('')}</tbody></table>${go(page, t('Όλο το ημερολόγιο', 'Full calendar'))}`, turn());
}
function full(co) {
  const m = monthOf(), all = dates(co), on = byDay(all), today = iso(day0()), list = all.filter(e => e.on.slice(0, 7) === iso(m).slice(0, 7));
  return head(t('Ημερολόγιο', 'Calendar'), co ? t('Στόχοι και πιστοποιητικά όλης της ομάδας.', 'Goals and certificates of the whole team.') : t('Οι στόχοι και τα πιστοποιητικά σου, μαζί με τους στόχους της ομάδας.', 'Your goals and certificates, with the team’s goals.'), btn(t('Στο Google, Outlook ή Apple', 'In Google, Outlook or Apple'), 'dialog', `data-v="feed" data-side="${co ? 'co' : 'me'}"`, 'line', 'cal')) +
    `<section class="box"><header><h2>${esc(name(m))}</h2><div class="row">${S.month ? btn(t('Σήμερα', 'Today'), 'month', 'data-v="0"', 'line small') : ''}${turn()}</div></header>
    <table class="cal"><thead><tr>${weekdays('short').map(d => `<th scope="col">${esc(d)}</th>`).join('')}</tr></thead><tbody>${cells(m).reduce((rows, d, i) => { if (i % 7 === 0) rows.push(''); const k = iso(d), e = on[k] || []; rows[rows.length - 1] += `<td class="${d.getMonth() !== m.getMonth() ? 'other' : ''} ${k === today ? 'now' : ''}"><span>${d.getDate()}</span>${e.slice(0, 3).map(x => `<a class="k-${x.k} ${x.bad ? 'bad' : ''}" href="${x.href}" title="${x.title}">${x.title}</a>`).join('')}${e.length > 3 ? `<small>+${e.length - 3}</small>` : ''}</td>`; return rows; }, []).map(r => `<tr>${r}</tr>`).join('')}</tbody></table>
    <div class="key">${Object.entries(KIND).map(([k, x]) => `<span><i class="dot k-${k}"></i>${H(x.slice(0, 2))}</span>`).join('')}</div></section>
    <section class="box" style="margin-top:20px"><header><h2>${t('Αυτόν τον μήνα', 'This month')}</h2></header>${list.length ? `<ul class="when">${list.map(row).join('')}</ul>` : none(t('Δεν υπάρχει κάτι.', 'Nothing here.'))}</section>`;
}

/* ---------- shared boxes ---------- */
const asking = () => { const a = forMe(); return a.length ? box('asks', t('Περιμένουν εσένα', 'Waiting for you'), `<ul class="list">${a.slice(0, 5).map(p => `<li style="grid-template-columns:minmax(0,1fr) auto;align-items:center"><div class="say">${face(person(p.who))}<p><b>${esc(person(p.who).name)}</b><br><span class="mut">${H(skill(p.s).name)}, ${t('επίπεδο', 'level')} ${p.n}</span></p></div>${btn(t('Δες την', 'Look at it'), 'dialog', `data-v="check" data-id="${p.id}"`, 'small')}</li>`).join('')}</ul>${a.length > 5 && me().manager ? go('/app/confirm', t(`Όλες, ${a.length}`, `All ${a.length}`)) : ''}`, `<b class="count">${a.length}</b>`) : ''; };
const teamGoals = co => {
  const list = D().teamGoals.filter(x => !x.reached && !skill(x.s).off && (co || gap(x.due) >= 0));
  return list.length || co ? box('team', t('Στόχοι της ομάδας', 'Team goals'), list.length ? `<ul class="list">${list.slice(0, 4).map(g => { const have = D().count[g.s] || 0, n = lvl(mine(), g.s) ?? 0; return `<li><div class="stack" style="gap:8px"><p><b>${H(skill(g.s).name)}</b><br><span class="mut">${t(`${have} από ${g.people} άτομα στο επίπεδο ${g.n}`, `${have} of ${g.people} people at level ${g.n}`)}, ${t('έως', 'by')} ${date(g.due)}</span></p><div class="meter" role="img" aria-label="${have}/${g.people}"><i style="width:${Math.min(100, have / g.people * 100)}%"></i></div></div>${!co && n < g.n && !openGoals(mine()).some(x => x.s === g.s) ? `<div>${btn(t('Βοηθάω', 'I’ll help'), 'dialog', `data-v="goal" data-s="${g.s}" data-n="${Math.min(g.n, n + 1)}"`, 'line small')}</div>` : ''}</li>`; }).join('')}</ul>` : `${none(t('Πείτε πόσοι θέλετε να μάθουν κάτι. Τον στόχο τον βλέπουν όλοι.', 'Say how many people should learn something. Everyone sees the goal.'))}<div>${btn(t('Ομαδικός στόχος', 'Team goal'), 'dialog', 'data-v="teamgoal"', 'line small')}</div>`, co ? go('/app/team-goals', t('Όλοι', 'All')) : '') : '';
};

/* ---------- the employee's boxes ---------- */
const MY = {
  goal: { name: ['Ο στόχος σου', 'Your goal'], big: 1, draw() {
    const id = mine(), g = mainGoal(id), can = Object.values(D().can).some(x => Object.keys(x).some(m => m !== id)); if (!g) return `<section class="field box-goal" data-w="goal"><h2>${t('Διάλεξε τον επόμενο στόχο σου', 'Pick your next goal')}</h2><p>${can ? t('Υπάρχουν ήδη ιδέες από το αρχείο σου.', 'There are already ideas from your record.') : t('Στείλε από τώρα τις αποδείξεις σου. Θα περιμένουν μέχρι ο υπεύθυνος να βάλει ποιος κάνει τι σήμερα.', 'You can send proofs now. They wait until your manager enters who does what today.')}</p><div class="row"><a class="btn" href="/app/goals">${t('Δες τις ιδέες', 'See the ideas')}</a>${sendBtn('', '', 'line')}</div></section>`;
    const n = lvl(id, g.s) ?? 0, w = proofsOf(id).find(p => p.state === 'wait' && p.s === g.s);
    return `<section class="field goal box-goal" data-w="goal"><div class="stack"><span class="tag">${icon('eye')}${t('Ο στόχος σου, τον βλέπει και η εταιρεία', 'Your goal, your company sees it too')}</span><h2>${H(skill(g.s).name)}</h2><p>${t('Από', 'From')} <strong>${n}, ${esc(own(n))}</strong> ${t('σε', 'to')} <strong>${g.n}, ${esc(own(g.n))}</strong>, ${t('έως', 'by')} ${date(g.due)}</p><p>${esc(g.how)}</p>${w ? `<p><strong>${w.ask ? esc(dot(t(`Μία απόδειξη περιμένει επιβεβαίωση από: ${person(w.ask).name}`, `One proof is waiting for ${person(w.ask).name}`))) : masters(w.s, w.n, id).length ? t('Μία απόδειξη περιμένει έναν έμπειρο συνάδελφο.', 'One proof is waiting for an experienced colleague.') : t('Μία απόδειξη περιμένει. Δεν έχει ακόμη κανείς το επίπεδο για να την επιβεβαιώσει.', 'One proof is waiting. Nobody has the level to confirm it yet.')}</strong></p>` : ''}<div class="row">${sendBtn(g.s, g.n)}</div></div>${stairs(n, g.n)}</section>`; } },
  asks: { name: ['Περιμένουν εσένα', 'Waiting for you'], big: 1, draw: asking },
  tips: { name: ['Προτάσεις', 'Suggestions'], big: 1, draw: () => tipsBox('me') },
  dates: { name: ['Προθεσμίες', 'Deadlines'], big: 1, draw: () => deadlines(false) },
  skills: { name: ['Οι δεξιότητές σου', 'Your skills'], big: 1, draw() {
    const id = mine(), have = skills().filter(s => s.tech && lvl(id, s.id) !== null), rest = skills().filter(s => !s.tech && lvl(id, s.id) !== null), list = [...have, ...rest].slice(0, 8);
    return box('skills', t('Οι δεξιότητές σου', 'Your skills'), list.length ? `<ul class="tiles">${list.map(s => { const n = lvl(id, s.id), g = openGoals(id).find(x => x.s === s.id), w = proofsOf(id).some(p => p.s === s.id && p.state === 'wait'); return `<li><button type="button" data-do="dialog" data-v="why" data-who="${id}" data-s="${s.id}"><span class="top3 v${n}"><b>${n}</b><span>${esc(own(n))}</span></span><span class="in3"><b>${H(s.name)}</b><small>${w ? t('Μία απόδειξη περιμένει', 'One proof waiting') : g ? t(`Στόχος: ${g.n}, έως ${date(g.due)}`, `Goal: ${g.n}, by ${date(g.due)}`) : t('Χωρίς στόχο', 'No goal')}</small></span></button></li>`; }).join('')}</ul>` : none(t('Δεν έχει μπει ακόμη επίπεδο. Στείλε μια απόδειξη ή ζήτησε από τον υπεύθυνο να βάλει τα αρχικά επίπεδα.', 'No level yet. Send a proof, or ask your manager to enter the starting levels.')), go('/app/skills', t('Όλες', 'All'))); } },
  notes: { name: ['Τι σου είπαν', 'What they told you'], big: 1, draw() { const l = proofsOf(mine()).filter(p => p.fb && p.state !== 'wait').slice(0, 3); return l.length ? box('notes', t('Τι σου είπαν', 'What they told you'), `<ul class="list">${l.map(p => `<li><div class="say">${face({ name: p.byName })}<p>${quote(p.fb)}<br><span class="mut">${esc(p.byName)}, ${H(skill(p.s).name)}, ${date(p.seen)}${p.state === 'back' ? `. ${t('Όχι ακόμα επίπεδο', 'Not yet level')} ${p.n}` : ''}</span></p></div></li>`).join('')}</ul>`) : ''; } },
  calendar: { name: ['Ημερολόγιο', 'Calendar'], draw: () => small(false) },
  task: { name: ['Άσκηση της εβδομάδας', 'Weekly practice task'], draw() { const g = mainGoal(mine()), k = g && weekTask(g.s, g.n); return k ? box('task', t('Η άσκηση της εβδομάδας', 'This week’s practice task'), `<p>${esc(k.text)}</p>${k.safe ? `<p><b>${esc(k.safe)}</b></p>` : ''}${k.good ? `<p class="mut">${t('Καλή απόδειξη', 'Good proof')}: ${esc(k.good)}</p>` : ''}<div class="row">${btn(t('Την έκανα', 'I did it'), 'dialog', `data-v="proof" data-s="${g.s}" data-n="${g.n}"`, 'small')}${btn(t('Δώσε μου άλλη', 'Give me another'), 'turn', '', 'line small')}</div>`) : ''; } },
  weeks: { name: ['Εβδομάδες στη σειρά', 'Weeks in a row'], draw() { const st = streak(mine()); return box('weeks', st.n ? t(`${many(st.n, 'εβδομάδα', 'εβδομάδες')} στη σειρά`, `${many(st.n, 'week', 'weeks')} in a row`) : t('Ξεκίνα μια σειρά', 'Start a streak'), `<div class="weeks">${st.on.map((x, i) => `<i class="${x ? 'on' : ''}" title="${i ? t(`πριν από ${many(i, 'εβδομάδα', 'εβδομάδες')}`, `${many(i, 'week', 'weeks')} ago`) : t('αυτή την εβδομάδα', 'this week')}">${x ? '✓' : ''}</i>`).reverse().join('')}</div><p class="small mut ends"><span>${t('πριν από 5 εβδομάδες', '5 weeks ago')}</span><span>${t('τώρα', 'now')}</span></p><p class="mut">${st.on[0] ? t('Αυτή την εβδομάδα έστειλες ήδη απόδειξη.', 'You already sent a proof this week.') : t('Στείλε κάτι αυτή την εβδομάδα για να συνεχίσει.', 'Send something this week to keep it going.')}</p>`); } },
  team: { name: ['Στόχοι της ομάδας', 'Team goals'], draw: () => teamGoals(false) },
};

/* ---------- the company's boxes ---------- */
const CO_ = {
  start: { name: ['Για να ξεκινήσετε', 'To get started'], big: 1, draw() { const all = steps(); return D().co.sandbox || all.every(x => x.done) ? '' : `<section class="field" data-w="start"><h2>${t('Για να ξεκινήσετε', 'To get started')}</h2><ol class="todo">${all.map((x, i) => `<li class="${x.done ? 'done' : ''}"><b class="n">${x.done ? '✓' : i + 1}</b><div><h3>${x.h}</h3>${x.done ? '' : `<p>${x.p}</p>`}</div>${x.done ? '' : x.b}</li>`).join('')}</ol></section>`; } },
  asks: { name: ['Περιμένουν εσάς', 'Waiting for you'], big: 1, draw: () => asking().replace(t('Περιμένουν εσένα', 'Waiting for you'), t('Περιμένουν εσάς', 'Waiting for you')).replaceAll(t('Δες την', 'Look at it'), t('Δείτε την', 'Look at it')) },
  tips: { name: ['Προτάσεις', 'Suggestions'], big: 1, draw: () => Object.keys(D().can).length ? tipsBox('co') : '' },      /* a company with no levels yet has its first steps to do */
  dates: { name: ['Προθεσμίες', 'Deadlines'], big: 1, draw: () => deadlines(true) },
  cover: { name: ['Ποιες δουλειές καλύπτονται', 'Which jobs are covered'], big: 1, draw() {
    if (fresh()) return '';      /* nothing is known yet, so nothing is missing */
    const rk = new Set(risks().map(s => s.id)), list = skills().filter(s => s.tech).sort((a, b) => rk.has(b.id) - rk.has(a.id)).slice(0, 8);
    return box('cover', t('Ποιες δουλειές καλύπτονται', 'Which jobs are covered'), `<ul class="tiles">${list.map(s => { const who = able(s.id), ok = !rk.has(s.id); return `<li><button type="button" data-do="dialog" data-v="who" data-s="${s.id}"><span class="top3 ${ok ? 'v2' : 'short'}"><b>${who.length}/${s.need}</b><span>${ok ? t('Καλύπτεται', 'Covered') : s.need - who.length === 1 ? t('Χρειάζεται άλλος ένας', 'Needs one more') : t(`Χρειάζονται ${s.need - who.length}`, `Needs ${s.need - who.length} more`)}</span></span><span class="in3"><b>${H(s.name)}</b><small>${who.length ? esc(who.slice(0, 2).map(p => p.name).join(', ')) + (who.length > 2 ? ` +${who.length - 2}` : '') : t('Κανείς χωρίς βοήθεια', 'Nobody does it alone')}</small></span></button></li>`; }).join('')}</ul>`, go('/app/team', t('Όλος ο πίνακας', 'Full table'))); } },
  latest: { name: ['Τελευταίες επιβεβαιώσεις', 'Latest confirmations'], big: 1, draw() { const l = D().proofs.filter(p => p.state === 'ok').sort((a, b) => at(b.seen) - at(a.seen)).slice(0, 5); return box('latest', t('Τελευταίες επιβεβαιώσεις', 'Latest confirmations'), l.length ? `<ul class="list">${l.map(p => `<li style="grid-template-columns:minmax(0,1fr) auto;align-items:center"><div class="say">${face(person(p.who))}<p><button type="button" class="inline" data-do="dialog" data-v="why" data-who="${p.who}" data-s="${p.s}">${esc(person(p.who).name)}, ${H(skill(p.s).name)}</button><br><span class="mut">${t('Επίπεδο', 'Level')} ${p.n}. ${t('Επιβεβαίωση', 'Confirmed by')}: ${esc(p.byName)}</span></p></div><span class="mut small">${date(p.seen)}</span></li>`).join('')}</ul>` : none(t('Καμία ακόμη.', 'None yet.')), go('/app/confirm', t('Όλες', 'All'))); } },
  calendar: { name: ['Ημερολόγιο', 'Calendar'], draw: () => small(true) },
  team: { name: ['Στόχοι της ομάδας', 'Team goals'], draw: () => teamGoals(true) },
  certs: { name: ['Πιστοποιητικά που λήγουν', 'Certificates about to expire'], draw() { const l = D().certs.filter(c => !person(c.who).gone && left(c) <= 60).sort((a, b) => left(a) - left(b)).slice(0, 5); return box('certs', t('Πιστοποιητικά που λήγουν', 'Certificates about to expire'), l.length ? `<ul class="list">${l.map(c => `<li style="grid-template-columns:minmax(0,1fr) auto;align-items:center"><p><b>${named(person(c.who))}</b><br><span class="mut">${esc(c.name)}</span></p>${daysLeft(c)}</li>`).join('')}</ul>` : none(t('Τίποτα δεν λήγει μέσα σε 60 ημέρες.', 'Nothing expires within 60 days.')), go('/app/certificates', t('Όλα', 'All'))); } },
};

/* ---------- which boxes this person wants, and where. Saved with the account, so it is the same on every device ---------- */
export function plan(co) {
  const all = co ? CO_ : MY, p = me().prefs?.[`boxes_${co ? 'co' : 'me'}`], ids = Object.keys(all), known = x => (x || []).filter(id => all[id]);
  /* what another box or page already shows starts hidden, and Customise brings it back */
  const out = { main: known(p?.main), aside: known(p?.aside), off: known(p?.off || (co ? ['certs', 'latest'] : ['skills'])) }, have = new Set([...out.main, ...out.aside]);
  for (const id of ids) if (!have.has(id)) (all[id].big ? out.main : out.aside).push(id);      /* a box that is new since then */
  return { ...out, name: id => L(all[id].name) };
}

const quick = list => `<nav class="shorts" aria-label="${t('Συντομεύσεις', 'Shortcuts')}">${list.map(([ic, label, how]) => how[0] === '/' ? `<a href="${how}">${icon(ic)}<span>${label}</span></a>` : `<button type="button" data-do="dialog" ${how}>${icon(ic)}<span>${label}</span></button>`).join('')}</nav>`;
const layout = (co, top) => { const p = plan(co), all = co ? CO_ : MY, part = k => p[k].filter(id => !p.off.includes(id)).map(id => all[id].draw()).join(''); return `${top}<div class="dash"><div>${part('main')}</div><div>${part('aside')}</div></div>`; };
const tune = () => btn(t('Προσαρμογή', 'Customise'), 'dialog', 'data-v="boxes"', 'line small', 'tune');
const today = () => { const x = day0().toLocaleDateString(loc(), { weekday: 'long', day: 'numeric', month: 'long' }); return esc(x[0].toUpperCase() + x.slice(1)); };
const hello = () => { const h = new Date().getHours(); return `${h < 12 ? t('Καλημέρα', 'Good morning') : h < 18 ? t('Καλησπέρα', 'Good afternoon') : t('Καλησπέρα', 'Good evening')}, ${esc(t(call(me().name), first(me().name)))}`; };

export const DASH = {
  today: () => layout(false, head(hello(), `${today()} ${only()}`, tune()) + quick([['send', t('Στείλε απόδειξη', 'Send proof'), 'data-v="proof"'], ['flag', t('Νέος στόχος', 'New goal'), '/app/goals'], ['talk', t('Ρώτα τον προπονητή', 'Ask the coach'), '/app/coach'], ['card', t('Νέο πιστοποιητικό', 'New certificate'), 'data-v="cert"']])),
  home() {
    const rk = risks().length, wait = D().asks.length + forMe().filter(p => !D().asks.some(a => a.id === p.id)).length, soon = D().certs.filter(c => !person(c.who).gone && left(c) <= 60).length, num = (n, label, href, bad) => `<a class="${bad && n ? 'bad' : ''}" href="${href}"><b>${n}</b><span>${label}</span></a>`;
    return layout(true, head(hello(), `${today()}. ${esc(D().co.name)}`, tune()) + `<div class="tally">${num(team().length, t(team().length === 1 ? 'άτομο' : 'άτομα', team().length === 1 ? 'person' : 'people'), '/app/people')}${fresh() ? num(skills().length, t('δεξιότητες στη λίστα', 'skills on the list'), '/app/skill-list') : num(rk, t(rk === 1 ? 'δεξιότητα κινδυνεύει' : 'δεξιότητες κινδυνεύουν', rk === 1 ? 'skill at risk' : 'skills at risk'), '/app/team', 1)}${num(wait, t(wait === 1 ? 'απόδειξη περιμένει' : 'αποδείξεις περιμένουν', wait === 1 ? 'proof waiting' : 'proofs waiting'), '/app/confirm')}${num(soon, t(soon === 1 ? 'πιστοποιητικό έληξε ή λήγει σύντομα' : 'πιστοποιητικά έληξαν ή λήγουν σύντομα', soon === 1 ? 'certificate expired or expiring soon' : 'certificates expired or expiring soon'), '/app/certificates', 1)}</div>` +
      quick([['plus', t('Προσθήκη ατόμων', 'Add people'), 'data-v="people"'], ['flag', t('Ομαδικός στόχος', 'Team goal'), 'data-v="teamgoal"'], ['card', t('Νέο πιστοποιητικό', 'New certificate'), 'data-v="cert" data-side="co"']]));
  },
  calendar: () => full(false), dates: () => full(true),
};

/* The bell: only what needs this person now. */
export function bell(co) {
  const own = [], m = me();
  if (m.operator && m.waiting) own.push({ text: t(m.waiting === 1 ? '1 εταιρεία περιμένει ενεργοποίηση' : `${m.waiting} εταιρείες περιμένουν ενεργοποίηση`, m.waiting === 1 ? '1 company is waiting to be activated' : `${m.waiting} companies are waiting to be activated`), href: '/app/admin' });
  if (m.owner && m.hasPass && !m.recovery && !D().on.mail && !D().co.sandbox) own.push({ text: t('Κρατήστε έναν κωδικό ανάκτησης, για να μη μείνετε εκτός αν ξεχάσετε τον κωδικό σας', 'Keep a recovery code, so that a forgotten password does not lock you out'), href: '/app/account' });
  const out = forMe().map(p => ({ text: t(`${esc(person(p.who).name)} ζητά επιβεβαίωση: ${H(skill(p.s).name)}`, `${esc(person(p.who).name)} asks for confirmation: ${H(skill(p.s).name)}`), href: co ? '/app/confirm' : '/app/today' }));
  for (const e of dates(co)) if (!e.done && (e.bad || (gap(e.on) >= 0 && gap(e.on) <= 7))) out.push({ text: `${e.title}: ${e.bad ? (e.k === 'cert' ? t('έληξε', 'expired') : e.k === 'step' ? t('βήμα που πέρασε η ημερομηνία του', 'a step past its date') : t('εκπρόθεσμος στόχος', 'overdue goal')) : gap(e.on) === 0 ? t('σήμερα', 'today') : t(`σε ${many(gap(e.on), 'ημέρα', 'ημέρες')}`, `in ${many(gap(e.on), 'day', 'days')}`)}`, href: e.href });
  return [...own, ...out];
}
