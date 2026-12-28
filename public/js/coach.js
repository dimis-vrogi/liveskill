/* The coach. The ready questions are answered here, by rules, from the person's own record. No AI is needed for them.
   The person's own questions go to the server, and only if the person agreed. */
import { COURSES } from './content.js';
import { $, S, D, t, L, H, esc, date, me, mine, skills, skill, lvl, masters, others, own, mainGoal, proofsOf, left, only, head, btn, first, call, dot, api } from './core.js';
import { weekTask } from './me.js';

const usable = () => { const g = mainGoal(mine()); return skills().filter(s => !s.tech || lvl(mine(), s.id) !== null || (g && g.s === s.id)); };
const about = () => { const list = usable(), g = mainGoal(mine()); return list.some(x => x.id === S.about) ? S.about : g ? g.s : (list.find(s => s.tech && lvl(mine(), s.id) < 3) || list[0])?.id; };
const live = () => D().on.ai && D().co.ai && !me().gone;

export function showCoach() {
  const list = usable(), on = live(), ok = me().aiOk || D().co.sandbox;
  if (!list.length) return head(t('Ο προπονητής σου', 'Your coach')) + `<p class="mine">${t('Μόλις μπει μια δεξιότητα στο αρχείο σου, ο προπονητής έχει κάτι να σου πει.', 'As soon as a skill is on your record, the coach has something to tell you.')}</p>`;
  if (!S.thread.length) S.thread.push({ a: t(`Γεια σου, ${call(me().name)}. Με τι ξεκινάμε;`, `Hello, ${first(me().name)}. Where shall we start?`) }, answer('next', about()));
  return head(t('Ο προπονητής σου', 'Your coach'), t('Απαντά από το αρχείο σου. Η εταιρεία δεν βλέπει τίποτα από εδώ.', 'It answers from your record. Your company sees nothing from here.')) + only() +
    `<div style="max-width:360px;margin-top:14px"><label for="about">${t('Για ποια δεξιότητα;', 'About which skill?')}</label><select id="about">${list.map(s => `<option value="${s.id}" ${s.id === about() ? 'selected' : ''}>${H(s.name)}</option>`).join('')}</select></div>
    <div class="thread" id="thread" aria-live="polite"></div>
    <div class="quick">${[['task', t('Άσκηση για την εβδομάδα', 'A task for this week')], ['courses', t('Δωρεάν μαθήματα', 'Free courses')], ['next', t('Τι θέλει το επόμενο επίπεδο;', 'What does the next level take?')], ['comments', t('Πώς ζητάω σχόλια;', 'How do I ask for feedback?')], ['cv', t('Κείμενο για βιογραφικό', 'Text for my CV')], ['linkedin', t('Κείμενο για LinkedIn', 'Text for LinkedIn')]].map(([v, x]) => `<button type="button" data-do="ask" data-v="${v}">${x}</button>`).join('')}<button type="button" data-do="review">${t('Πώς με βοήθησε η δουλειά μου αυτόν τον μήνα;', 'How did my work help me this month?')}</button></div>` +
    (!on ? '' : ok ? `<form class="askbar" id="free" style="margin-top:16px"><div><label for="q">${t('Ή ρώτα κάτι δικό σου', 'Or ask your own question')}</label><input type="text" id="q" maxlength="400" autocomplete="off"></div><button class="btn">${t('Ρώτα', 'Ask')}</button></form>
      <p class="small mut" style="margin-top:8px">${t('Τις δικές σου ερωτήσεις τις απαντά AI και μπορεί να κάνει λάθος. Για ρεύμα, ύψος και ανυψωτικά ρώτα πάντα τον υπεύθυνο.', 'AI answers your own questions and can be wrong. For electricity, heights and lifting, always ask the person in charge.')}</p>`
    : `<section class="mine part"><h2>${t('Θέλεις να κάνεις και δικές σου ερωτήσεις;', 'Would you like to ask your own questions too?')}</h2><p>${t('Τις απαντά μια υπηρεσία AI. Στέλνουμε την ερώτηση, τη θέση, τις δεξιότητες, τους στόχους, τα πιστοποιητικά και τα σημειώματα από τις αποδείξεις σου. Το όνομά σου, τα ονόματα των συναδέλφων και της εταιρείας αφαιρούνται πρώτα. Η εταιρεία δεν μαθαίνει ούτε τι ρώτησες ούτε αν ρώτησες.', 'An AI service answers them. We send the question, your job title, skills, goals, certificates and proof notes. Your name, your colleagues’ names and the company’s are taken out first. Your company learns neither what you asked nor whether you asked.')}</p><div class="row" style="margin-top:14px">${btn(t('Ναι, το επιτρέπω', 'Yes, I allow it'), 'aiyes')}</div><p class="hint">${t('Το αλλάζεις όποτε θες από τον λογαριασμό σου.', 'You can change this any time on your account page.')}</p></section>`) +
    (S.past ? `<p style="margin-top:18px"><button type="button" class="link bad" data-do="forget">${t('Διαγραφή της συνομιλίας με το AI', 'Delete the AI conversation')}</button></p>` : '');
}

export function showThread() {
  const box = $('#thread'); if (!box) return;
  box.innerHTML = S.thread.map((m, i) => `${m.q ? `<p class="q">${esc(m.q)}</p>` : ''}<div class="a"><p class="txt">${esc(m.a)}</p>${(m.links || []).map(c => `<p><a href="${c.url}" target="_blank" rel="noopener"><b>${H(c.name)}</b></a><br><span class="mut">${esc(c.by)}. ${H(c.info)}</span></p>`).join('')}${m.copy ? `<div class="row">${btn(t('Αντιγραφή', 'Copy'), 'copythread', `data-v="${i}"`, 'line small')}${live() && (me().aiOk || D().co.sandbox) ? btn(t('Γράψ’ το πιο φυσικά', 'Make it read better'), 'polish', `data-v="${i}"`, 'line small') : ''}</div>` : ''}</div>`).join('');
}
/* earlier AI answers come from the server once, when the page opens */
export async function loadThread() {
  if (S.past !== undefined || !D().on.ai) return; S.past = 0;
  try { const old = await api('coach'); if (old.length) { S.past = old.length; S.thread = [...old.map(m => ({ q: m.q, a: m.a })), ...S.thread]; showThread(); } } catch { /* the ready questions still work */ }
}

const facts = m => ({ ok: proofsOf(m).filter(p => p.state === 'ok'), certs: D().certs.filter(c => c.who === m && left(c) >= 0) });
const list = (names, or) => names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} ${or} ${names.at(-1)}`;
export function answer(what, which) {
  const id = mine(), s = skill(which || about()), n = lvl(id, s.id) ?? 0, up = Math.min(3, n + 1), f = facts(id), best = k => f.ok.filter(p => p.s === k).sort((a, b) => b.n - a.n)[0];
  const proven = [...new Set(f.ok.map(p => p.s))].filter(k => best(k).n >= 2).map(skill);
  if (what === 'task') { const w = weekTask(s.id, up); S.turn++; return { q: t('Άσκηση για την εβδομάδα', 'A task for this week'), a: [w.text, w.safe, w.good && t(`Καλή απόδειξη: ${w.good}.`, `Good proof: ${w.good}.`)].filter(Boolean).join('\n\n') }; }
  if (what === 'courses') { const cs = COURSES.filter(c => c.s.includes(s.key)); return { q: t(`Δωρεάν μαθήματα για «${L(s.name)}»`, `Free courses for “${L(s.name)}”`), a: cs.length ? t('Αυτό αξίζει να δεις:', 'This is worth a look:') : t('Δεν έχω βρει ακόμη δωρεάν μάθημα που να αξίζει γι’ αυτό. Ζήτα μου μια άσκηση ή δοκίμασε άλλη δεξιότητα.', 'I haven’t found a free course worth your time for this yet. Ask me for a task, or try another skill.'), links: cs }; }
  if (what === 'next') {
    const q = t('Τι θέλει το επόμενο επίπεδο;', 'What does the next level take?');
    if (n === 3) return { q, a: t(`Στη δεξιότητα «${L(s.name)}» είσαι ήδη στο 3. Μπορείς να επιβεβαιώνεις άλλους και να τους δείχνεις τη δουλειά.`, `You are already at 3 in “${L(s.name)}”. You can confirm others and show them the job.`) };
    const m = masters(s.id, up, id).slice(0, 4).map(p => p.name), good = L(s.good);
    return { q, a: [t(`Στη δεξιότητα «${L(s.name)}» είσαι στο ${n}. Για το ${up}, «${own(up, s)}», θέλεις μία απόδειξη που να το δείχνει.`, `In “${L(s.name)}” you are at ${n}. For ${up}, “${own(up, s)}”, you need one proof that shows it.`), good && t(`Καλή απόδειξη: ${good}.`, `Good proof: ${good}.`),
      m.length ? dot(t(`Μπορεί να την επιβεβαιώσει: ${list(m, 'ή')}`, `Who can confirm it: ${list(m, 'or')}`)) : others(s.id, up) > 0 ? t('Στείλ’ τη και θα πάει σε έναν συνάδελφο που το κάνει ήδη.', 'Send it and it goes to a colleague who already does it.') : t('Στην ομάδα δεν έχει ακόμη κανείς αυτό το επίπεδο, άρα χρειάζεται πρώτα κάποιος έμπειρος απ’ έξω.', 'Nobody in the team has that level yet, so you first need someone experienced from outside.')].filter(Boolean).join('\n\n') };
  }
  if (what === 'comments') return { q: t('Πώς ζητάω σχόλια;', 'How do I ask for feedback?'), a: t('Ρώτα αμέσως μετά τη δουλειά και ζήτα ένα πράγμα: «Τι θα άλλαζες σε αυτό;»\n\nΓράψε την απάντηση στην επόμενη απόδειξή σου, ώστε να φαίνεται ότι την ακολούθησες.', 'Ask right after the job and ask for one thing: “What would you change here?”\n\nWrite the answer in your next proof, so it shows that you followed it.') };
  const none = t('Δεν έχεις ακόμη επιβεβαιωμένη δεξιότητα από το επίπεδο 2 και πάνω. Στείλε πρώτα μία απόδειξη.', 'You don’t have a confirmed skill at level 2 or above yet. Send one proof first.');
  const goal = mainGoal(id), can = k => best(k.id).n === 3 ? t('δουλεύω χωρίς βοήθεια και μπορώ να το διδάξω', 'I work independently and can teach it') : t('δουλεύω χωρίς βοήθεια', 'I work independently'), by = p => `${p.byName}${p.byTitle ? `, ${p.byTitle}` : ''}, ${date(p.seen, 1)}`;
  if (what === 'cv') return { q: t('Κείμενο για βιογραφικό', 'Text for my CV'), copy: proven.length, a: !proven.length ? none : `${me().title ? `${me().title}\n\n` : ''}${proven.map(k => t(`• ${L(k.name)}: ${can(k)}. Επιβεβαίωση: ${by(best(k.id))}`, `• ${L(k.name)}: ${can(k)}. Confirmed by ${by(best(k.id))}`)).join('\n')}${f.certs.length ? `\n\n${f.certs.map(c => `• ${c.name}${c.expires ? `, ${t('ισχύει έως', 'valid until')} ${date(c.expires, 1)}` : ''}`).join('\n')}` : ''}` };
  if (what === 'linkedin') return { q: t('Κείμενο για LinkedIn', 'Text for LinkedIn'), copy: proven.length, a: !proven.length ? none : t(`Μαζεύω αποδείξεις από τη δουλειά μου και τις επιβεβαιώνουν έμπειροι συνάδελφοι.\n\nΕπιβεβαιωμένες ως τώρα: ${proven.map(k => L(k.name)).join(', ')}.${goal ? `\n\nΕπόμενος στόχος: ${L(skill(goal.s).name)}, στο επίπεδο «${own(goal.n, goal.s)}».` : ''}`, `I collect proof from my work, and experienced colleagues confirm it.\n\nConfirmed so far: ${proven.map(k => L(k.name)).join(', ')}.${goal ? `\n\nNext goal: ${L(skill(goal.s).name)}, at the level “${own(goal.n, goal.s)}”.` : ''}`) };
}
export function say(m) { S.thread.push(m); S.thread = S.thread.slice(-40); showThread(); $('#thread')?.lastElementChild?.scrollIntoView({ block: 'nearest' }); }
export async function askLive(q, data, copy) {
  const m = { q, a: t('Σκέφτομαι…', 'Thinking…') }; say(m);
  try { const r = await api('coach', { skill: about(), ...data }); m.a = r.a; m.copy = copy; S.past = (S.past || 0) + 1; } catch (e) { m.a = e.message; }
  showThread(); $('#thread')?.lastElementChild?.scrollIntoView({ block: 'nearest' });
}
export const canLive = () => live() && (me().aiOk || D().co.sandbox);
export { about };
