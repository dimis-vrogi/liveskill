/* Every dialog: what it shows. What happens when it is sent is in actions.js. */
import { plan } from './dash.js';
import { levelRows } from './person.js';
import { nextHow } from './ideas.js';
import { MORE_DIALOGS, skillFields } from './more.js';
import { LEVELS } from './content.js';
import { drawing } from './art.js';
import { $, S, D, t, L, H, esc, icon, quote, plus, iso, at, date, ago, me, mine, type, usualCerts, skills, skill, team, person, lvl, masters, own, mainGoal, proofsOf, kind, lv, only, face, btn, first, call, dot, many, flat } from './core.js';

/* ---------- the picture, document or link of a proof ---------- */
export function picture(p) {
  if (p.file && /^image\//.test(p.file.mime)) return `<a class="photo" href="/api/files/${p.file.id}" target="_blank" rel="noopener"><img src="/api/files/${p.file.id}" alt="${t('Η φωτογραφία της απόδειξης', 'The photo sent as proof')}" loading="lazy"></a>`;
  if (p.file) return `<a class="doc" href="/api/files/${p.file.id}" download>${icon('file')}${esc(p.file.name)}</a>`;
  return D().co.sandbox ? drawing({ k: ['doc', 'ticket'].includes(p.k) ? 'form' : p.k, s: skill(p.s).key, two: person(p.who).key === 'sofia' }) : '';
}
export const linkOf = p => /^https?:\/\//i.test(p.link || '') ? `<a href="${esc(p.link)}" target="_blank" rel="noopener noreferrer">${esc(p.ref || p.link)}</a>` : esc(p.ref || '');

/* A proof as the confirming colleague sees it. formal: on the company's pages people are addressed in the plural. */
export function checkCard(p, formal) {
  const w = person(p.who), seen = me().manager ? lvl(p.who, p.s) : null, art = picture(p);
  return `${art ? `<div>${art}</div>` : '<div><span class="doc">' + icon(p.link ? 'link' : 'talk') + kind(p.k) + '</span></div>'}<div class="stack"><div><h2>${esc(w.name)}: ${H(skill(p.s).name)}</h2><p class="mut">${kind(p.k)}${p.ref || p.link ? `, ${linkOf(p)}` : ''}, ${ago(p.at)}${p.src !== 'web' ? `, ${p.src === 'slack' ? 'Slack' : 'Teams'}` : ''}</p></div>${p.note ? `<p class="txt">${quote(p.note)}</p>` : ''}
    <div class="row">${seen === null ? '' : `${lv(seen)}<span aria-hidden="true">→</span>`}${lv(p.n)}<b>${H(LEVELS[p.n])}</b></div>${L(skill(p.s).good) ? `<p class="small mut">${t('Καλή απόδειξη', 'Good proof')}: ${H(skill(p.s).good)}</p>` : ''}
    <div><label for="fb-${p.id}">${formal ? t('Μία γραμμή σχόλιο: τι έκανε καλά, τι να διορθώσει;', 'One line of feedback: what went well, what to fix?') : t('Πες μία γραμμή: τι πήγε καλά, τι να διορθώσει;', 'Say one line: what went well, what to fix?')}</label><input type="text" id="fb-${p.id}" maxlength="300" autocomplete="off"><p class="err" id="er-${p.id}" role="alert"></p></div>
    <div class="row">${btn(formal ? t('Επιβεβαιώνω', 'Confirm') : t('Το επιβεβαιώνω', 'Confirm'), 'answer', `data-id="${p.id}" data-ok="1"`, '', 'tick')}${btn(t('Όχι ακόμα', 'Not yet'), 'answer', `data-id="${p.id}"`, 'line')}</div></div>`;
}

/* ---------- small parts of forms ---------- */
const top = x => `<div class="dh"><h2 id="dt">${x}</h2><button type="button" class="x" data-do="close" aria-label="${t('Κλείσιμο', 'Close')}">×</button></div>`;
const err = `<p class="err" id="de" role="alert"></p>`;
const skillSelect = (id, sel, list = skills(), more) => `<select id="${id}">${list.map(s => `<option value="${s.id}" ${s.id === sel ? 'selected' : ''}>${H(s.name)}</option>`).join('')}${more ? `<option value="more">${t('Άλλη… (πρότεινέ τη)', 'More… (suggest one)')}</option>` : ''}</select>`;
const peopleSelect = (id, sel, list = team()) => `<select id="${id}">${list.map(p => `<option value="${p.id}" ${p.id === sel ? 'selected' : ''}>${esc(p.name)}${p.title ? `, ${esc(p.title)}` : ''}</option>`).join('')}</select>`;
const levelPick = (name, sel, from = 1, words = own) => `<div class="pick">${[1, 2, 3].filter(i => i >= from).map(i => `<label><input type="radio" name="${name}" value="${i}" ${i === +sel ? 'checked' : ''}>${lv(i)}<span>${esc(words(i))}</span></label>`).join('')}</div>`;
const submit = x => `<button class="btn" id="go">${x}</button>`;
export const radio = name => $(`#dlg input[name=${name}]:checked`)?.value;

/* the field "What will you do to get there?", with a button that fills it in. It shows another answer each time. */
const howField = (value, data = '') => `<div><div class="row ends2"><label for="gh">${t('Τι θα κάνεις για να φτάσεις;', 'What will you do to get there?')}</label><button type="button" class="link" data-do="how" ${data}>${icon('spark')}&nbsp;${t('Πρότεινέ μου', 'Suggest')}</button></div><input type="text" id="gh" maxlength="160" autocomplete="off" placeholder="${t('π.χ. Δύο δουλειές μαζί με έναν συνάδελφο', 'e.g. Two jobs with a colleague')}" value="${esc(value)}"></div>`;

export const DIALOG = {
  proof(a) {
    const id = mine(), g = mainGoal(id), s = a.s || (g ? g.s : skills()[0].id), n = a.n || Math.min(3, (lvl(id, s) ?? 0) + 1);
    return `<form id="fproof">${top(t('Στείλε απόδειξη', 'Send proof'))}<div><label for="ps">${t('Για ποια δεξιότητα;', 'For which skill?')}</label>${skillSelect('ps', s)}<p class="hint" id="pg"></p></div>
      <fieldset><legend>${t('Τι στέλνεις;', 'What are you sending?')}</legend><div class="pick two">${type().kinds.map((k, i) => `<label><input type="radio" name="pk" value="${k.id}" ${i ? '' : 'checked'}>${H(k.name)}</label>`).join('')}</div></fieldset><div id="px" class="stack"></div>
      <div><label for="pn" id="pnl"></label><textarea id="pn" maxlength="500"></textarea></div>
      <fieldset><legend>${t('Ποιο επίπεδο δείχνει;', 'Which level does it show?')}</legend>${levelPick('pl', n)}</fieldset><div id="pa"></div>${err}${submit(icon('send') + t('Στείλε', 'Send'))}</form>`;
  },
  goal(a) {
    const g = a.id && D().goals.find(x => x.id === a.id), id = mine();
    if (g) return `<form id="fgoal" data-id="${g.id}">${top(`${H(skill(g.s).name)}, ${t('επίπεδο', 'level')} ${g.n}`)}<div><label for="gd">${t('Μέχρι πότε;', 'By when?')}</label><input type="date" id="gd" value="${g.due}" min="${iso(plus(1))}"></div>${howField(g.how, `data-s="${g.s}" data-n="${g.n}"`)}${err}${submit(t('Αποθήκευση', 'Save'))}</form>`;
    const free = skills().filter(s => (lvl(id, s.id) ?? 0) < 3), s = free.some(x => x.id === a.s) ? a.s : free[0]?.id;
    if (!s) return `<div class="in">${top(t('Νέος στόχος', 'New goal'))}<p>${t('Έχεις ήδη το ανώτερο επίπεδο σε όλα.', 'You already have the top level in everything.')}</p></div>`;
    return `<form id="fgoal">${top(t('Νέος στόχος', 'New goal'))}<div><label for="gs">${t('Δεξιότητα', 'Skill')}</label>${skillSelect('gs', s, free, 1)}</div><fieldset><legend>${t('Μέχρι ποιο επίπεδο;', 'Up to which level?')}</legend><div id="gl">${levelPick('gl', a.n || (lvl(id, s) ?? 0) + 1, (lvl(id, s) ?? 0) + 1)}</div></fieldset>
      <div><label for="gd">${t('Μέχρι πότε;', 'By when?')}</label><input type="date" id="gd" value="${iso(plus(+a.days || 60))}" min="${iso(plus(1))}"></div>${howField(a.how ? nextHow(s, a.n || (lvl(id, s) ?? 0) + 1) : '')}
      <span class="tag">${icon('eye')}${t('Τον στόχο θα τον βλέπει και η εταιρεία', 'Your company will see this goal')}</span>${err}${submit(t('Βάλε τον στόχο', 'Set the goal'))}</form>`;
  },
  check(a) { const p = D().proofs.find(x => x.id === a.id); return p && p.state === 'wait' ? `<div class="in">${top(t('Σου ζητούν επιβεβαίωση', 'Asking for your confirmation'))}${checkCard(p)}</div>` : `<div class="in">${top(t('Απαντήθηκε ήδη', 'Already answered'))}<p>${t('Αυτή η απόδειξη δεν περιμένει πια.', 'This proof is no longer waiting.')}</p></div>`; },
  reask(a) {
    const p = D().proofs.find(x => x.id === a.id), m = masters(p.s, p.n, mine()).filter(x => x.id !== p.ask);
    return `<form id="freask" data-id="${p.id}">${top(t('Ζήτα από άλλον', 'Ask someone else'))}<p class="mut">${H(skill(p.s).name)}, ${t('επίπεδο', 'level')} ${p.n}</p>${m.length ? `<div><label for="rm">${t('Ποιος θα την επιβεβαιώσει;', 'Who will confirm it?')}</label>${peopleSelect('rm', '', m)}</div>${err}${submit(t('Ζήτα επιβεβαίωση', 'Ask for confirmation'))}` : `<p>${t('Δεν υπάρχει άλλος στην ομάδα με αυτό το επίπεδο.', 'Nobody else in the team has this level.')}</p>`}</form>`;
  },
  /* nobody inside can confirm it: a link for someone outside */
  outside(a) {
    const p = D().proofs.find(x => x.id === a.id); if (!p) return '';
    if (!a.url) return `<div class="in">${top(t('Ζήτα από κάποιον εκτός εταιρείας', 'Ask someone outside the company'))}<p><b>${H(skill(p.s).name)}, ${t('επίπεδο', 'level')} ${p.n}</b></p><p>${t('Κάποιος που ξέρει τη δουλειά και σε έχει δει να την κάνεις: ένας πελάτης, ένας συνεργάτης, ένας παλιός προϊστάμενος. Ανοίγει έναν σύνδεσμο και απαντά χωρίς λογαριασμό.', 'Someone who knows the work and has seen you do it: a customer, a partner, a former manager. They open a link and answer without an account.')}</p><p class="mine small">${t('Θα δει το όνομά σου, την εταιρεία και ό,τι έστειλες σε αυτή την απόδειξη. Μην το στείλεις αν δείχνει στοιχεία πελατών. Στο αρχείο θα γράφει «εκτός εταιρείας».', 'They will see your name, the company and what you sent in this proof. Don’t send it if it shows customers’ details. The record will say “outside the company”.')}</p>${err}<div class="row">${btn(t('Φτιάξε σύνδεσμο', 'Make a link'), 'vouch', `data-id="${p.id}"`)}</div></div>`;
    const say = t(`Γεια σας. Θα ήθελα τη γνώμη σας για μια δουλειά μου. Χρειάζεται ένα λεπτό: ${a.url}`, `Hello. I would like your opinion on a piece of my work. It takes a minute: ${a.url}`);
    return `<div class="in">${top(t('Ο σύνδεσμος είναι έτοιμος', 'The link is ready'))}<p>${t('Στείλε τον μόνο σε αυτόν που θέλεις να απαντήσει. Ισχύει 14 ημέρες και για μία απάντηση.', 'Send it only to the person you want to answer. It works for 14 days and for one answer.')}</p><div class="copy"><input type="text" readonly value="${esc(a.url)}" aria-label="${t('Σύνδεσμος', 'Link')}">${btn(t('Αντιγραφή', 'Copy'), 'copy', `data-text="${esc(a.url)}"`, 'line small')}</div><div class="row"><a class="btn" href="viber://forward?text=${encodeURIComponent(say)}">Viber</a><a class="btn line" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(say)}">WhatsApp</a></div></div>`;
  },
  /* why does this person have this level? */
  boxes() {
    const co = S.side === 'co', p = plan(co), col = (k, name) => `<div><h3>${name}</h3><ul class="order" data-col="${k}">${p[k].map(id => `<li data-id="${id}"><span class="grip" aria-hidden="true">⠿</span><label><input type="checkbox" value="${id}" ${p.off.includes(id) ? '' : 'checked'}>${esc(p.name(id))}</label><button type="button" data-do="boxup" aria-label="${t('Πάνω', 'Up')}: ${esc(p.name(id))}">↑</button><button type="button" data-do="boxdown" aria-label="${t('Κάτω', 'Down')}: ${esc(p.name(id))}">↓</button></li>`).join('')}</ul></div>`;
    return `<form id="fboxes">${top(t('Φτιάξε την αρχική σου', 'Arrange your dashboard'))}<p class="mut">${t('Σύρε τα κουτιά ή πάτα τα βέλη. Όσα ξετσεκάρεις δεν φαίνονται.', 'Drag the boxes or use the arrows. Boxes you untick are hidden.')}</p>${col('main', t('Κύρια στήλη', 'Main column'))}${col('aside', t('Πλαϊνή στήλη', 'Side column'))}${err}<div class="row"><button class="btn" id="go">${t('Αποθήκευση', 'Save')}</button>${btn(t('Όπως ήταν στην αρχή', 'Reset to default'), 'allboxes', '', 'line')}</div></form>`;
  },
  find() {
    return `<div class="in">${top(t('Αναζήτηση', 'Search'))}<input type="search" id="fq" autocomplete="off" aria-label="${t('Αναζήτηση', 'Search')}" placeholder="${me().manager ? t('Άτομο, δεξιότητα ή σελίδα', 'Person, skill or page') : t('Δεξιότητα ή σελίδα', 'Skill or page')}"><div id="fr" aria-live="polite"></div></div>`;
  },
  who(a) {
    const s = skill(a.s), by = n => team().filter(p => lvl(p.id, s.id) === n), gs = D().goals.filter(g => g.s === s.id && !g.reached && !person(g.who).gone);
    return `<div class="in">${top(H(s.name))}${s.tech ? `<p>${t(`Χρειάζεστε ${many(s.need, 'άτομο που το κάνει', 'άτομα που το κάνουν')} χωρίς βοήθεια. Έχετε ${by(2).length + by(3).length}.`, `You need ${many(s.need, 'person who does', 'people who do')} it alone. You have ${by(2).length + by(3).length}.`)}</p>` : ''}
      ${[3, 2, 1].map(n => by(n).length ? `<div class="stack" style="gap:8px"><div class="row">${lv(n)}<b>${H(LEVELS[n])}</b></div><div class="quick">${by(n).map(p => `<button type="button" data-do="dialog" data-v="why" data-who="${p.id}" data-s="${s.id}">${esc(p.name)}</button>`).join('')}</div></div>` : '').join('') || `<p class="mut">${t('Κανείς δεν έχει επίπεδο εδώ ακόμη.', 'Nobody has a level here yet.')}</p>`}
      ${gs.length ? `<div><h3>${t('Το έχουν στόχο', 'Working towards it')}</h3><p>${gs.map(g => t(`${esc(person(g.who).name)}, επίπεδο ${g.n} έως ${date(g.due)}`, `${esc(person(g.who).name)}, level ${g.n} by ${date(g.due)}`)).join('<br>')}</p></div>` : ''}
      <div class="row">${btn(t('Ομαδικός στόχος', 'Team goal'), 'dialog', `data-v="teamgoal" data-s="${s.id}"`, '', 'flag')}<a class="btn line" href="/app/team">${t('Όλος ο πίνακας', 'Full table')}</a></div></div>`;
  },
  feed(a) {
    const co = a.side === 'co', on = me().feeds?.includes(co ? 'co' : 'me');
    if (D().co.sandbox) return `<div class="in">${top(t('Στο ημερολόγιό σας', 'In your calendar'))}<p>${t('Με έναν σύνδεσμο, οι προθεσμίες φαίνονται στο Google Calendar, στο Outlook ή στο Apple Calendar και ενημερώνονται μόνες τους. Στη δοκιμή είναι κλειστό.', 'With a link, the deadlines show in Google Calendar, Outlook or Apple Calendar and update by themselves. It is off in the trial.')}</p></div>`;
    if (a.url) return `<div class="in">${top(t('Ο σύνδεσμός σου είναι έτοιμος', 'Your link is ready'))}<p class="mine" style="overflow-wrap:anywhere;user-select:all">${esc(a.url)}</p><div class="row">${btn(t('Αντιγραφή', 'Copy'), 'copy', `data-text="${esc(a.url)}"`)}<a class="btn line" href="${esc(a.url.replace(/^https?:/, 'webcal:'))}">${t('Άνοιγμα σε Apple ή Outlook', 'Open in Apple or Outlook')}</a></div>
      <ol class="nums"><li>${t('Για το Google Calendar, άνοιξέ το σε υπολογιστή.', 'For Google Calendar, open it on a computer.')}</li><li>${t('Δίπλα στο «Άλλα ημερολόγια» πάτα το + και μετά «Από διεύθυνση URL».', 'Next to “Other calendars” press + and then “From URL”.')}</li><li>${t('Επικόλλησε τον σύνδεσμο. Το Google μπορεί να θέλει έως μία ημέρα για κάθε αλλαγή.', 'Paste the link. Google can take up to a day to show each change.')}</li></ol>
      <p class="hint">${t('Κράτησέ τον για σένα: όποιος τον έχει βλέπει τις ημερομηνίες. Δεν θα τον ξαναδείξουμε, αλλά μπορείς να φτιάξεις νέο.', 'Keep it to yourself: whoever has it sees the dates. We won’t show it again, but you can make a new one.')}</p></div>`;
    return `<div class="in">${top(t('Στο ημερολόγιό σου', 'In your calendar'))}<p>${co ? t('Οι στόχοι και τα πιστοποιητικά όλης της ομάδας, στο Google Calendar, στο Outlook ή στο Apple Calendar. Ενημερώνονται μόνα τους.', 'The whole team’s goals and certificates, in Google Calendar, Outlook or Apple Calendar. They update by themselves.') : t('Οι στόχοι και τα πιστοποιητικά σου, στο Google Calendar, στο Outlook ή στο Apple Calendar. Ενημερώνονται μόνα τους.', 'Your goals and certificates, in Google Calendar, Outlook or Apple Calendar. They update by themselves.')}</p>${on ? `<p class="mine">${t('Έχεις ήδη έναν σύνδεσμο που δουλεύει. Αν φτιάξεις νέο, ο παλιός σταματά.', 'You already have a working link. If you make a new one, the old one stops.')}</p>` : ''}${err}<div class="row">${btn(on ? t('Νέος σύνδεσμος', 'New link') : t('Φτιάξε τον σύνδεσμο', 'Create the link'), 'feed', `data-side="${co ? 'co' : 'me'}" id="go"`)}${on ? btn(t('Κλείσιμο συνδέσμου', 'Turn the link off'), 'feedoff', `data-side="${co ? 'co' : 'me'}"`, 'line') : ''}</div></div>`;
  },
  levels(a) {
    const p = person(a.id);
    return `<form id="flevels" data-id="${p.id}">${top(t(`Αρχικά επίπεδα: ${esc(p.name)}`, `Starting levels: ${esc(p.name)}`))}<p class="mut">${t('Η εκτίμηση της εταιρείας για σήμερα. Ό,τι δεν αφορά τη δουλειά μένει κενό.', 'The company’s estimate for today. Leave blank whatever is not part of the job.')}</p><div class="key">${LEVELS.map((x, i) => `<span>${lv(i)}${H(x)}</span>`).join('')}</div>${levelRows(p.id)}${err}<div class="row">${submit(t('Αποθήκευση', 'Save'))}${btn(t('Άκυρο', 'Cancel'), 'close', '', 'line')}</div></form>`;
  },
  recovery(a) {
    if (a.code) return `<div class="in">${top(t('Ο κωδικός ανάκτησής σου', 'Your recovery code'))}<p class="mine codebig">${esc(a.code)}</p><div class="row">${btn(t('Αντιγραφή', 'Copy'), 'copy', `data-text="${esc(a.code)}"`)}${btn(t('Κατέβασμα', 'Download'), 'savecode', `data-code="${esc(a.code)}"`, 'line', 'down')}</div><p>${t('Γράψ’ τον σε χαρτί ή βάλ’ τον στον διαχειριστή κωδικών σου. Δεν θα τον ξαναδείξουμε.', 'Write it on paper or put it in your password manager. We won’t show it again.')}</p><p class="mut">${t('Αν ξεχάσεις τον κωδικό σου, πάτα «Ξέχασα τον κωδικό» στη σελίδα σύνδεσης. Δουλεύει μία φορά, μετά φτιάχνεις νέο.', 'If you forget your password, press “I forgot my password” on the sign-in page. It works once, then you make a new one.')}</p></div>`;
    return `<form id="frecovery">${top(me().recovery ? t('Νέος κωδικός ανάκτησης', 'New recovery code') : t('Κωδικός ανάκτησης', 'Recovery code'))}${me().recovery ? `<p>${t('Ο παλιός θα σταματήσει να δουλεύει.', 'The old one will stop working.')}</p>` : ''}<input type="text" autocomplete="username" value="${esc(me().login)}" hidden><div><label for="rpw">${t('Ο κωδικός σύνδεσής σου', 'Your sign-in password')}</label><div class="pw"><input type="password" id="rpw" autocomplete="current-password" required><button type="button" data-do="peek">${t('Εμφάνιση', 'Show')}</button></div></div>${err}<button class="btn" id="go">${t('Συνέχεια', 'Continue')}</button></form>`;
  },
  why(a) {
    const p = person(a.who), s = skill(a.s), n = lvl(p.id, s.id) ?? 0, ps = D().proofs.filter(x => x.who === p.id && x.s === s.id && (x.state === 'ok' || x.state === 'void')), g = D().goals.find(x => x.who === p.id && x.s === s.id && !x.reached), ok = ps.filter(x => x.state === 'ok'), start = D().start[p.id]?.[s.id];
    return `<div class="in">${top(`${esc(p.name)}: ${H(s.name)}`)}<div class="row">${lv(n)}<b>${H(LEVELS[n])}</b></div>
      ${ps.map(x => `<div class="stack" style="gap:10px;${x.state === 'void' ? 'opacity:.6' : ''}">${picture(x) ? `<div style="max-width:280px">${picture(x)}</div>` : ''}<p><b>${kind(x.k)}${x.ref || x.link ? `: ${linkOf(x)}` : ''}</b>${x.note ? `<br>${esc(x.note)}` : ''}</p><div class="say">${face({ name: x.byName })}<p>${quote(x.fb)}<br><span class="mut">${esc(x.byName)}${x.byTitle ? `, ${esc(x.byTitle)}` : ''}, ${date(x.seen, 1)}, ${t('επίπεδο', 'level')} ${x.n}</span></p></div>${x.state === 'void' ? `<p class="small"><b>${t('Ανακλήθηκε', 'Withdrawn')}</b>, ${date(x.voidAt, 1)}, ${esc(x.voidBy)}: ${esc(x.voidWhy)}</p>` : (x.by === mine() || me().manager) && p.id !== mine() ? `<p><button type="button" class="link bad" data-do="dialog" data-v="void" data-id="${x.id}">${t('Ανάκληση επιβεβαίωσης', 'Withdraw the confirmation')}</button></p>` : ''}</div>`).join('')}
      ${ok.length ? '' : `<p>${start === undefined || start === null ? t('Δεν έχει μπει επίπεδο.', 'No level entered.') : t('Αρχική εκτίμηση της εταιρείας. Δεν υπάρχει ακόμη επιβεβαιωμένη απόδειξη.', 'The company’s starting estimate. There is no confirmed proof yet.')}</p>`}${g ? `<p class="mut">${t('Στόχος', 'Goal')}: ${t('επίπεδο', 'level')} ${g.n}, ${t('έως', 'by')} ${date(g.due)}. ${esc(g.how)}</p>` : ''}${me().manager && S.side === 'co' && S.view !== 'person' ? `<p><a class="link" style="padding-inline:0" href="/app/person/${p.id}">${t(`Όλη η σελίδα: ${esc(p.name)}`, `The whole page: ${esc(p.name)}`)}</a></p>` : ''}</div>`;
  },
  void(a) {
    const p = D().proofs.find(x => x.id === a.id);
    return `<form id="fvoid" data-id="${p.id}">${top(t('Ανάκληση επιβεβαίωσης', 'Withdraw the confirmation'))}<p>${esc(person(p.who).name)}, ${H(skill(p.s).name)}, ${t('επίπεδο', 'level')} ${p.n}. ${t('Το επίπεδο ξαναϋπολογίζεται και η ανάκληση μένει στο ιστορικό με τον λόγο της.', 'The level is worked out again, and the withdrawal stays in the history with its reason.')}</p><div><label for="vr">${t('Για ποιον λόγο;', 'For what reason?')}</label><input type="text" id="vr" maxlength="200" autocomplete="off"></div>${err}${submit(t('Ανάκληση', 'Withdraw'))}</form>`;
  },

  cert(a) {
    const c = a.id && D().certs.find(x => x.id === a.id), co = a.side === 'co', renew = !!a.renew, who = c ? c.who : a.who || (co ? team()[0].id : mine());
    return `<form id="fcert" data-id="${c ? c.id : ''}" data-renew="${renew ? 1 : ''}">${top(renew ? `${esc(c.name)}, ${esc(person(c.who).name)}` : c ? t('Αλλαγή πιστοποιητικού', 'Change the certificate') : t('Νέο πιστοποιητικό', 'New certificate'))}
      ${co && !c ? `<div><label for="cw">${t('Εργαζόμενος', 'Employee')}</label>${peopleSelect('cw', who)}</div>` : ''}
      ${renew ? '' : `<div><label for="cn">${t('Πιστοποιητικό ή άδεια', 'Certificate or licence')}</label><input type="text" id="cn" maxlength="80" autocomplete="off" list="cl" value="${esc(c ? c.name : '')}"><datalist id="cl">${usualCerts().map(x => `<option value="${H(x)}">`).join('')}</datalist></div>`}
      <div class="pair"><div><label for="ci">${t('Εκδόθηκε', 'Issued')}</label><input type="date" id="ci" value="${renew ? iso(new Date()) : c?.issued || ''}"></div><div><label for="ce">${c?.renew ? t('Θεώρηση έως', 'Renew by') : t('Λήγει', 'Expires')}</label><input type="date" id="ce" value="${renew ? '' : c?.expires || ''}"></div></div>
      ${renew ? `<p class="hint">${t('Πριν', 'Before')}: ${date(c.expires, 1)}</p>` : `<p class="hint" style="margin-top:-8px">${t('Αν δεν λήγει ποτέ, αφήστε κενή τη λήξη.', 'If it never expires, leave the expiry empty.')}</p><div><label for="ck">${t('Πού φυλάσσεται το χαρτί; (προαιρετικό)', 'Where is the paper kept? (optional)')}</label><input type="text" id="ck" maxlength="80" autocomplete="off" value="${esc(c?.kept || '')}"></div>`}
      ${err}<div class="row">${submit(t('Αποθήκευση', 'Save'))}${c && !renew ? btn(t('Αφαίρεση', 'Remove'), 'certoff', `data-id="${c.id}"`, 'line') : ''}</div></form>`;
  },
  badge(a) {
    const s = skill(a.s), b = D().badges.find(x => x.s === a.s), best = proofsOf(mine()).filter(p => p.s === a.s && p.state === 'ok').sort((x, y) => y.n - x.n)[0], url = b && `${D().on.url}/b/${b.token}`;
    if (!b) return `<form id="fbadge" data-s="${s.id}">${top(t('Σήμα για το LinkedIn', 'A badge for LinkedIn'))}<p>${t('Φτιάχνουμε μια δημόσια σελίδα που δείχνει τη δεξιότητα, το επίπεδο και την ημερομηνία επιβεβαίωσης. Την ανοίγει όποιος έχει τον σύνδεσμο.', 'We make a public page that shows the skill, the level and the date it was confirmed. Anyone with the link can open it.')}</p>
      <div class="mine"><h3>${H(s.name)}</h3><p>${t('Επίπεδο', 'Level')} ${best.n}, ${H(LEVELS[best.n])}. ${date(best.seen, 1)}</p></div><div><label for="bn">${t('Το όνομα που θα φαίνεται', 'The name to show')}</label><input type="text" id="bn" maxlength="80" value="${esc(me().sandbox ? me().name : me().name || me().account)}"></div>
      <p class="hint">${D().co.badgeName ? dot(t(`Θα φαίνεται και η εταιρεία: ${esc(D().co.name)}`, `The company will show too: ${esc(D().co.name)}`)) : t('Το όνομα της εταιρείας δεν φαίνεται.', 'The company’s name does not show.')} ${t('Το σήμα το αποσύρεις όποτε θες.', 'You can withdraw the badge any time.')}</p>${err}${submit(t('Φτιάξε το σήμα', 'Make the badge'))}</form>`;
    const day = at(b.day), add = new URLSearchParams({ startTask: 'CERTIFICATION_NAME', name: `${L(s.name)}, ${t('επίπεδο', 'level')} ${b.n}`, organizationName: D().co.badgeName ? D().co.name : 'LiveSkill', issueYear: day.getFullYear(), issueMonth: day.getMonth() + 1, certUrl: url, certId: b.token });
    return `<div class="in">${top(`${t('Σήμα', 'Badge')}: ${H(s.name)}`)}<div class="copy"><input type="text" readonly value="${esc(url)}" aria-label="${t('Σύνδεσμος', 'Link')}">${btn(t('Αντιγραφή', 'Copy'), 'copy', `data-text="${esc(url)}"`, 'line small')}</div>
      <div class="row"><a class="btn" target="_blank" rel="noopener" href="https://www.linkedin.com/profile/add?${esc(String(add))}">${t('Πρόσθεσέ το στο προφίλ σου', 'Add it to your profile')}</a><a class="btn line" target="_blank" rel="noopener" href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}">${t('Κάνε ανάρτηση', 'Make a post')}</a></div>
      <p class="hint">${t('Ανοίγει το LinkedIn με συμπληρωμένα στοιχεία. Τίποτα δεν δημοσιεύεται πριν το πατήσεις εσύ εκεί.', 'LinkedIn opens with the details filled in. Nothing is posted until you press the button there.')}</p>
      <div class="row"><a class="link" href="/b/${b.token}" target="_blank" rel="noopener">${t('Δες τη σελίδα', 'See the page')}</a>${best && best.n > b.n ? `<button type="button" class="link" data-do="rebadge" data-s="${s.id}">${t(`Ανανέωσε στο επίπεδο ${best.n}`, `Update to level ${best.n}`)}</button>` : ''}<button type="button" class="link bad" data-do="unbadge" data-id="${b.id}">${t('Απόσυρση σήματος', 'Withdraw the badge')}</button></div></div>`;
  },

  /* ---------- company ---------- */
  people() {
    return `<form id="fpeople">${top(t('Προσθήκη ατόμων', 'Add people'))}<div class="pick two"><label><input type="radio" name="how" value="one" checked>${t('Ένα άτομο', 'One person')}</label><label><input type="radio" name="how" value="many">${t('Πολλά μαζί', 'Several at once')}</label></div>
      <p class="mine" style="padding:12px 16px">${t('Έχετε ήδη λίστα στο Excel;', 'Do you already have a list in Excel?')} <a href="/app/import">${t('Ανεβάστε το αρχείο, μαζί με τα πιστοποιητικά', 'Upload the file, with the certificates')}</a></p>
      <div id="one" class="stack"><div><label for="an">${t('Ονοματεπώνυμο', 'Full name')}</label><input type="text" id="an" maxlength="80" autocomplete="off"></div><div><label for="at">${t('Θέση', 'Job title')}</label><input type="text" id="at" maxlength="60" autocomplete="off" placeholder="${{ pm: t('π.χ. Μηχανικός εργοταξίου', 'e.g. Site engineer'), con: t('π.χ. Ηλεκτρολόγος', 'e.g. Electrician'), soft: t('π.χ. Προγραμματιστής', 'e.g. Developer') }[D().co.type] || H(type().job)}"></div><div><label for="ae">${t('Email ή κινητό (προαιρετικό)', 'Email or mobile (optional)')}</label><input type="text" id="ae" maxlength="200" autocomplete="off" inputmode="email"></div></div>
      <div id="many" hidden><label for="al">${t('Ένα άτομο σε κάθε γραμμή: όνομα, θέση, email ή κινητό', 'One person per line: name, job title, email or mobile')}</label><textarea id="al" rows="7" placeholder="${{ pm: t('Μαρία Παππά, Διευθύντρια έργου, maria@example.gr\nΝίκος Γεωργίου, Μηχανικός εργοταξίου, 6912345678', 'Maria Pappa, Project manager, maria@example.gr\nNikos Georgiou, Site engineer, +306912345678'), con: t('Μαρία Παππά, Εργοδηγός, maria@example.gr\nΝίκος Γεωργίου, Τεχνικός, 6912345678', 'Maria Pappa, Foreman, maria@example.gr\nNikos Georgiou, Technician, +306912345678'), soft: t('Μαρία Παππά, Επικεφαλής ομάδας, maria@example.gr\nΝίκος Γεωργίου, Προγραμματιστής', 'Maria Pappa, Team lead, maria@example.gr\nNikos Georgiou, Developer') }[D().co.type] || t('Μαρία Παππά, Υπεύθυνη βάρδιας, maria@example.gr\nΝίκος Γεωργίου, 6912345678', 'Maria Pappa, Shift lead, maria@example.gr\nNikos Georgiou, +306912345678')}"></textarea><p class="hint">${t('Μπορείτε να επικολλήσετε και στήλες από το Excel.', 'You can also paste columns from Excel.')}</p></div>
      ${err}${submit(t('Προσθήκη', 'Add'))}</form>`;
  },
  person(a) {
    const p = person(a.id);
    return `<form id="fperson" data-id="${p.id}">${top(esc(p.name))}<div><label for="pn1">${t('Ονοματεπώνυμο', 'Full name')}</label><input type="text" id="pn1" maxlength="80" value="${esc(p.name)}"></div><div><label for="pt1">${t('Θέση', 'Job title')}</label><input type="text" id="pt1" maxlength="60" value="${esc(p.title)}"></div>
      ${p.joined ? '' : `<div><label for="pe1">${t('Email ή κινητό', 'Email or mobile')}</label><input type="text" id="pe1" maxlength="200" value="${esc(p.email || '')}" inputmode="email"></div>`}
      <label class="checkline"><input type="checkbox" id="pm1" ${p.manager ? 'checked' : ''} ${p.owner ? 'disabled' : ''}><span><b>${t('Βλέπει τη σελίδα της εταιρείας', 'Can see the company page')}</b><br><span class="mut small">${p.owner ? t('Ο υπεύθυνος του λογαριασμού τη βλέπει πάντα.', 'The account owner always can.') : t('Βλέπει επιβεβαιωμένες δεξιότητες, στόχους και πιστοποιητικά όλων και αλλάζει τη λίστα.', 'Sees everyone’s confirmed skills, goals and certificates, and edits the list.')}</span></span></label>
      ${err}<div class="row">${submit(t('Αποθήκευση', 'Save'))}${p.owner ? '' : p.joined || D().proofs.some(x => x.who === p.id) ? btn(t('Έφυγε από την εταιρεία', 'Left the company'), 'dialog', `data-v="leave" data-id="${p.id}"`, 'line') : btn(t('Διαγραφή από τη λίστα', 'Remove from the list'), 'erase', `data-id="${p.id}"`, 'line')}</div></form>`;
  },
  leave(a) { const p = person(a.id); return `<form id="fleave" data-id="${p.id}">${top(`${esc(p.name)}: ${t('τέλος συνεργασίας', 'leaving the company')}`)}<p>${t('Δεν θα βλέπει πια την ομάδα και δεν θα μπορεί να επιβεβαιώνει. Κρατά το αρχείο του για ανάγνωση. Οι επιβεβαιωμένες δεξιότητες μένουν και στην εταιρεία, για τον έλεγχο.', 'They will no longer see the team or confirm proofs. They keep a read-only copy of their record. Confirmed skills also stay with the company, for audits.')}</p><p>${t('Αν επιστρέψει, το αναιρείτε από την ίδια σελίδα.', 'If they come back, you can undo this on the same page.')}</p>${err}${submit(t('Έφυγε από την εταιρεία', 'Left the company'))}</form>`; },
  invite(a) {
    const p = person(a.id), text = t(`Γεια σου, ${call(p.name)}. Μπες στο LiveSkill της εταιρείας ${D().co.name} από εδώ: ${a.url}`, `Hello ${first(p.name)}. Join the LiveSkill of ${D().co.name} here: ${a.url}`), phone = /^\+\d+$/.test(p.email || '') ? p.email.slice(1) : '';
    return `<div class="in">${top(`${t('Πρόσκληση', 'Invitation')}: ${esc(p.name)}`)}<p>${t('Στείλτε αυτόν τον σύνδεσμο μόνο σε αυτό το άτομο. Ισχύει για 14 ημέρες και για μία φορά.', 'Send this link to this person only. It works for 14 days, once.')}</p><div class="copy"><input type="text" readonly value="${esc(a.url)}" aria-label="${t('Σύνδεσμος', 'Link')}">${btn(t('Αντιγραφή', 'Copy'), 'copy', `data-text="${esc(a.url)}"`, 'line small')}</div>
      <div class="row"><a class="btn" href="viber://forward?text=${encodeURIComponent(text)}">Viber</a><a class="btn line" target="_blank" rel="noopener" href="https://wa.me/${phone}?text=${encodeURIComponent(text)}">WhatsApp</a>${D().on.mail && p.email?.includes('@') ? btn('Email', 'invitemail', `data-id="${p.id}"`, 'line') : ''}</div></div>`;
  },
  links(a) { return `<div class="in">${top(t('Σύνδεσμοι πρόσκλησης', 'Invitation links'))}<p>${t('Κάθε σύνδεσμος είναι για ένα άτομο, για μία φορά και για 14 ημέρες.', 'Each link is for one person, works once and for 14 days.')}</p><textarea readonly rows="8" aria-label="${t('Σύνδεσμοι', 'Links')}">${esc(a.text)}</textarea><div class="row">${btn(t('Αντιγραφή όλων', 'Copy all'), 'copy', `data-text="${esc(a.text)}"`)}</div></div>`; },
  teamgoal(a) {
    const list = skills(), s = a.s || list[0].id;
    return `<form id="fteamgoal">${top(t('Ομαδικός στόχος', 'Team goal'))}<div><label for="ts">${t('Δεξιότητα', 'Skill')}</label>${skillSelect('ts', s, list)}<p class="hint" id="th"></p></div><div><label for="tp">${t('Πόσα άτομα θέλετε να φτάσουν εκεί;', 'How many people should get there?')}</label><input type="number" id="tp" min="1" max="${team().length}" value="${Math.min(team().length, Math.max(2, skill(s).need))}"></div>
      <fieldset><legend>${t('Σε ποιο επίπεδο;', 'At which level?')}</legend>${levelPick('tl', 2, 1, i => L(LEVELS[i]))}</fieldset><div><label for="td">${t('Μέχρι πότε;', 'By when?')}</label><input type="date" id="td" value="${iso(plus(+a.days || 90))}" min="${iso(plus(1))}"></div><p class="hint">${t('Όλη η ομάδα βλέπει πόσοι έχουν φτάσει, όχι ποιοι λείπουν.', 'The whole team sees how many have got there, not who is missing.')}</p>${err}${submit(t('Ορισμός στόχου', 'Set the goal'))}</form>`;
  },
  skill(a) { const s = skill(a.id); S.got = null; return `<form id="fskill" data-id="${s.id}">${top(H(s.name))}${skillFields(s)}${err}<div class="row">${submit(t('Αποθήκευση', 'Save'))}${btn(t('Αφαίρεση', 'Remove'), 'dropskill', `data-id="${s.id}"`, 'line')}</div></form>`; },
  ...Object.fromEntries(Object.entries(MORE_DIALOGS).map(([k, draw]) => [k, a => draw(a, { top, err, submit })])),
  teams() {
    const url = `${D().on.url}/teams/messages`;
    return `<form id="fteams">${top('Microsoft Teams')}<p>${t('Η Microsoft θέλει ένα δικό σας bot για την εταιρεία σας. Το φτιάχνει μία φορά όποιος διαχειρίζεται το Microsoft 365.', 'Microsoft asks for a bot of your own for your company. Whoever manages your Microsoft 365 makes it once.')}</p>
      <ol class="nums"><li>${t('Στο Azure ανοίξτε «Azure Bot», δημιουργήστε ένα με τύπο Single Tenant και δωρεάν πλάνο F0.', 'In Azure, open “Azure Bot” and create one with type Single Tenant and the free F0 plan.')}</li><li>${t('Στις ρυθμίσεις του βάλτε ως Messaging endpoint:', 'In its settings, enter this as the Messaging endpoint:')}<span class="copy" style="margin-top:6px"><input type="text" readonly value="${esc(url)}" aria-label="Messaging endpoint">${btn(t('Αντιγραφή', 'Copy'), 'copy', `data-text="${esc(url)}"`, 'line small')}</span></li><li>${t('Στα Channels προσθέστε το Microsoft Teams.', 'Under Channels, add Microsoft Teams.')}</li><li>${t('Συμπληρώστε εδώ τα τρία στοιχεία.', 'Fill in the three details here.')}</li></ol>
      <div><label for="ta">Microsoft App ID</label><input type="text" id="ta" autocomplete="off" maxlength="40"></div><div><label for="tt">App Tenant ID</label><input type="text" id="tt" autocomplete="off" maxlength="40"></div><div><label for="tc">Client secret (Value)</label><input type="password" id="tc" autocomplete="off" maxlength="200"></div>${err}${submit(t('Σύνδεση', 'Connect'))}</form>`;
  },
  deleteco() { return `<form id="fdeleteco">${top(t('Διαγραφή εταιρείας', 'Delete the company'))}<p>${t('Διαγράφονται οριστικά όλα: άτομα, δεξιότητες, αποδείξεις, πιστοποιητικά, ιστορικό. Και οι εργαζόμενοι χάνουν το αρχείο που έχουν σε αυτή την εταιρεία. Κατεβάστε πρώτα ένα αντίγραφο.', 'Everything is deleted for good: people, skills, proofs, certificates, history. Employees lose the record they have in this company too. Download a copy first.')}</p><div class="row"><a class="btn line small" href="/api/company/export" download>${icon('down')}${t('Αντίγραφο όλων', 'A copy of everything')}</a></div><div><label for="dn">${t(`Γράψτε το όνομα της εταιρείας: ${esc(D().co.name)}`, `Type the company’s name: ${esc(D().co.name)}`)}</label><input type="text" id="dn" autocomplete="off"></div><div><label for="dp">${t('Ο κωδικός σας', 'Your password')}</label><input type="password" id="dp" autocomplete="current-password"></div>${err}${submit(t('Οριστική διαγραφή', 'Delete for good'))}</form>`; },
  deleteme() { return `<form id="fdeleteme">${top(t('Διαγραφή λογαριασμού', 'Delete your account'))}<p>${t('Σβήνονται αμέσως: ο λογαριασμός, η συνομιλία με τον προπονητή, οι προτάσεις, το πλάνο σου, οι αποδείξεις που δεν επιβεβαιώθηκαν και τα σήματα. Δεν θα μπορείς να ξαναδείς το αρχείο σου, άρα κατέβασέ το πρώτα.', 'Deleted at once: your account, the coach conversation, your suggestions and plan, proofs that were not confirmed and your badges. You won’t be able to see your record again, so download it first.')}</p><p>${t('Όσα επιβεβαιώθηκαν μένουν στην εταιρεία με το όνομά σου, γιατί τα χρειάζεται για τους ελέγχους της. Για εκείνα απευθύνεσαι στην εταιρεία.', 'What was confirmed stays with the company under your name, because it needs it for its audits. For that, ask the company.')}</p><div class="row"><a class="btn line small" href="/api/me/export" download>${icon('down')}${t('Κατέβασε τα στοιχεία σου', 'Download your data')}</a></div><div><label for="mp">${t('Ο κωδικός σου', 'Your password')}</label><input type="password" id="mp" autocomplete="current-password"></div>${err}${submit(t('Διαγραφή λογαριασμού', 'Delete the account'))}</form>`; },
};

/* ---------- parts that change while a form is open ---------- */
export const shot = { file: null };
const fileInput = (accept, label, ic) => `<div><input type="file" class="vh" id="pf" accept="${accept}"><label for="pf" class="btn line" style="margin:0">${icon(ic)}${label}</label><div id="pv" style="max-width:260px;margin-top:10px"></div></div>`;
const linkInput = (hint, ph) => `<div><label for="pu">${t('Ο σύνδεσμος', 'The link')}</label><input type="url" inputmode="url" id="pu" maxlength="600" autocomplete="off" placeholder="${ph}"><p class="hint" id="pw" data-hint="${esc(hint)}">${hint}</p></div>`;
export function proofKind() {
  const k = radio('pk'), page = t('Από GitHub ή Jira αρκεί η διεύθυνση της σελίδας.', 'From GitHub or Jira, the page address is enough.'); shot.file = null;
  const photo = fileInput('image/*', t('Τράβηξε ή διάλεξε φωτογραφία', 'Take or choose a photo'), 'camera'), paper = fileInput('image/*,application/pdf', t('Φωτογραφία ή PDF', 'Photo or PDF'), 'file'), chat = D().co.apps.find(a => !a.broken);
  $('#px').innerHTML = { photo, form: paper, msg: fileInput('image/*', t('Στιγμιότυπο του μηνύματος (προαιρετικό)', 'Screenshot of the message (optional)'), 'camera'), pr: linkInput(page, 'https://github.com/…/pull/236'), ticket: linkInput(page, 'https://….atlassian.net/browse/SHOP-412'),
    doc: linkInput(t('Ή ανέβασε το ίδιο το έγγραφο ως PDF.', 'Or upload the document itself as a PDF.'), 'https://…') + paper, other: linkInput(t('Ό,τι ταιριάζει: σύνδεσμος, φωτογραφία ή PDF.', 'Whatever fits: a link, a photo or a PDF.'), 'https://…') + paper,
    chat: `<p class="mine small">${chat ? t(`Πιο γρήγορα: στο ${chat.kind === 'teams' ? 'Teams' : 'Slack'}, άνοιξε το μενού σε ένα δικό σου μήνυμα και πάτα «Send to LiveSkill». Φεύγει μόνο αυτό το μήνυμα.`, `Faster: in ${chat.kind === 'teams' ? 'Teams' : 'Slack'}, open the menu on one of your own messages and press “Send to LiveSkill”. Only that message is sent.`) : t('Αντίγραψε ένα δικό σου μήνυμα από το Slack ή το Teams και επικόλλησέ το εδώ κάτω.', 'Copy one of your own messages from Slack or Teams and paste it below.')}</p>` }[k] || '';
  $('#pnl').textContent = k === 'chat' ? t('Το μήνυμά σου', 'Your message') : t('Τι έκανες; Μία γραμμή αρκεί', 'What did you do? One line is enough');
}
export function proofLevel() {
  const s = $('#ps').value, n = +radio('pl'), m = masters(s, n, mine()), k = skill(s), was = $('#pb')?.value;
  $('#pg').textContent = `${t('Καλή απόδειξη', 'Good proof')}: ${L(k.good) || t('ό,τι δείχνει ότι το έκανες', 'anything that shows you did it')}`;
  $('#pa').innerHTML = m.length ? `<label for="pb">${t('Ποιος θα την επιβεβαιώσει;', 'Who will confirm it?')}</label><select id="pb">${m.map(p => `<option value="${p.id}" ${p.id === was ? 'selected' : ''}>${esc(p.name)}${p.title ? `, ${esc(p.title)}` : ''}</option>`).join('')}${m.length > 1 ? `<option value="" ${was === '' ? 'selected' : ''}>${t('Όποιος από αυτούς προλάβει', 'Whichever of them gets to it first')}</option>` : ''}</select>`
    : `<p class="mine small">${t(`Κανείς άλλος στην ομάδα δεν έχει ακόμη επίπεδο ${n} εδώ. Στείλε την και θα περιμένει μέχρι να μπουν τα αρχικά επίπεδα${D().co.sandbox ? '' : ', ή ζήτα επιβεβαίωση από κάποιον εκτός εταιρείας'}.`, `Nobody else in the team has level ${n} here yet. Send it and it will wait until the starting levels are entered${D().co.sandbox ? '' : ', or ask someone outside the company to confirm it'}.`)}</p>`;
}
export function goalHint() { if (!$('#gs')) return; const s = $('#gs').value, n = lvl(mine(), s) ?? 0, was = +radio('gl'); $('#gl').innerHTML = levelPick('gl', was > n ? was : n + 1, n + 1); }
export function teamHint() { const s = $('#ts').value, n = +radio('tl'), have = team().filter(p => (lvl(p.id, s) ?? 0) >= n).length; $('#th').textContent = t(`Σήμερα: ${have} από ${team().length}`, `Today: ${have} of ${team().length}`); }

export function openDialog(name, args = {}) {
  const d = $('#dlg'); S.open = { name, args }; S.typed = S.warned = false; d.innerHTML = DIALOG[name](args); if (!d.open) d.showModal(); d.scrollTop = 0;
  if (name === 'proof') { proofKind(); proofLevel(); } if (name === 'teamgoal') teamHint(); if (name === 'find') { found(''); $('#fq').focus(); }
}
/* a press outside or Esc: what was typed is not lost at the first one */
export function leaveDialog() {
  if (!S.typed || S.warned) return closeDialog(); S.warned = true; const box = $('#dlg #de') || $('#dlg form')?.appendChild(Object.assign(document.createElement('p'), { className: 'err', id: 'de' })); if (!box) return closeDialog();
  box.textContent = t('Δεν έχει αποθηκευτεί ακόμη. Πάτα ξανά έξω για να κλείσει χωρίς αποθήκευση.', 'Not saved yet. Press outside again to close without saving.'); box.scrollIntoView({ block: 'nearest' });
}
export function closeDialog() { S.typed = false; S.open = null; shot.file = null; const d = $('#dlg'); if (d.open) d.close(); d.innerHTML = ''; }

/* A photo from a phone is several MB. The browser makes it smaller before sending, and this also drops the place where it was taken. */
export function shrink(file) {
  return new Promise((ok, no) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => { const k = Math.min(1, 1600 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url); c.toBlob(b => b ? ok(new File([b], (file.name || 'photo').replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' })) : no(new Error('blob')), 'image/jpeg', .8); };
    im.onerror = () => { URL.revokeObjectURL(url); no(new Error('image')); }; im.src = url;
  });
}

/* ---------- search: pages, skills and, for whoever sees the company, people ---------- */
export const pageList = { get: () => [] };                /* app.js fills this in */
export function found(q) {
  const w = flat(q).split(/\s+/).filter(Boolean), hit = (...x) => { const s = ' ' + flat(x.join(' ')); return w.every(y => s.includes(' ' + y)); }, boss = me().manager, out = [];
  if (w.length && boss) for (const p of team()) if (hit(p.name, p.title)) out.push(`<a href="/app/person/${p.id}">${face(p)}<span><b>${esc(p.name)}</b><small>${esc(p.title || t('Άτομο', 'Person'))}</small></span></a>`);
  if (w.length && D().co) for (const s of skills()) if (hit(...s.name)) out.push(`<button type="button" data-do="dialog" ${boss ? `data-v="who"` : `data-v="why" data-who="${mine()}"`} data-s="${s.id}">${icon('steps')}<span><b>${H(s.name)}</b><small>${boss ? t('Ποιος το κάνει', 'Who can do it') : t('Το επίπεδό σου', 'Your level')}</small></span></button>`);
  for (const p of pageList.get()) if (hit(...p.name)) out.push(`<a href="${p.href}">${icon(p.icon)}<span><b>${H(p.name)}</b><small>${p.where}</small></span></a>`);
  $('#fr').innerHTML = out.length ? `<ul class="hits">${out.slice(0, 12).map(x => `<li>${x}</li>`).join('')}</ul>` : `<p class="mut">${t('Δεν βρέθηκε κάτι.', 'Nothing found.')}</p>`;
}
