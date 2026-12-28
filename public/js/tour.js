/* The first-time tour. It points at parts of the real page, one at a time. It opens by itself once, and again whenever someone asks for it.
   Each step names what it points at; a step whose part is not on the page is left out. */
import { S, D, t, $, me, esc, first, call, btn, api, boss } from './core.js';

const name = () => esc(t(call(me().name), first(me().name)));
const STEPS = {
  co: () => [
    { h: t(`Καλώς ήρθατε, ${name()}`, `Welcome, ${name()}`), p: t('Σε ένα λεπτό θα ξέρετε πού είναι τι.', 'In a minute you will know where everything is.') },
    { at: '[data-w=start]', h: t('Ξεκινήστε από εδώ', 'Start here'), p: t('Τέσσερα βήματα με τη σειρά. Το καθένα ανοίγει τη σωστή σελίδα και τσεκάρεται μόνο του όταν γίνει.', 'Four steps, in order. Each one opens the right page and ticks itself when it is done.') },
    { at: '.tally', not: '[data-w=start]', h: t('Η ομάδα σε τέσσερις αριθμούς', 'Your team in four numbers'), p: t('Κόκκινο σημαίνει ότι κάτι θέλει τη ματιά σας. Πατήστε έναν αριθμό για να δείτε ποιους αφορά.', 'Red means something needs a look. Press a number to see who it is about.') },
    { at: '[data-w=tips]', h: t('Τι να κάνετε μετά', 'What to do next'), p: t('Γράψτε τι έρχεται, π.χ. ένα νέο έργο. Βλέπετε ποιες δεξιότητες χρειάζονται και ποια βήματα τις φέρνουν, και τα κρατάτε σε ένα πλάνο.', 'Write what is coming, e.g. a new project. You see which skills it needs and which steps bring them, and you keep them in a plan.') },
    { at: '#nav', h: t('Όλες οι σελίδες', 'All the pages'), p: (boss() ? t('Εδώ είναι τα πιστοποιητικά με τις λήξεις τους, οι στόχοι και ο φάκελος για τον έλεγχο ISO.', 'Here are the certificates with their expiry dates, the goals, and the file for an ISO audit.') : t('Εδώ είναι οι δεξιότητες, οι στόχοι και τα πιστοποιητικά της ομάδας σας.', 'Here are your team’s skills, goals and certificates.')) + (innerWidth < 980 ? t(' Σύρετε τη γραμμή για να τις δείτε όλες.', ' Swipe the bar to see them all.') : '') },
    { at: '.whose', h: t('Κάθε σελίδα λέει ποιον αφορά', 'Every page says whom it is about'), p: t('Αυτή η γραμμή γράφει αν βλέπετε τους ανθρώπους σας, όλη την εταιρεία ή μόνο εσάς.', 'This line says whether you are looking at your people, the whole company or only yourself.') },
    { at: '#nav a[href="/app/people"]', h: t('Ποιος βλέπει ποιον', 'Who sees whom'), p: t('Καθένας βλέπει μόνο όσους είναι από κάτω του. Εδώ φαίνεται ποιος είναι πάνω από ποιον.', 'Each person sees only the people below them. Here you see who is above whom.') },
    { at: '#nav .sec[data-s=me]', h: t('Η δική σας σελίδα', 'Your own page'), p: t('Οι δικές σας δεξιότητες και στόχοι είναι χωριστά, στο κάτω μέρος του μενού.', 'Your own skills and goals are separate, at the bottom of the menu.') },
    { at: '.seg', small: 1, h: t('Η δική σας σελίδα', 'Your own page'), p: t('Από εδώ περνάτε από τους ανθρώπους σας στη δική σας σελίδα και πίσω.', 'Switch between your people and your own page here.') },
    { h: t('Τι δεν θα δείτε ποτέ', 'What you will never see'), p: t('Τι προτείνεται σε κάποιον ή τι ρωτά τον προπονητή, όσα δεν επιβεβαιώθηκαν, ούτε κατάταξη ανθρώπων. Πείτε το στην ομάδα σας: έτσι στέλνουν άφοβα.', 'What is suggested to someone or what they ask the coach, proofs that were not confirmed, or a ranking of people. Tell your team: it makes them comfortable sending things.') },
  ],
  me: () => [
    { h: t(`Καλώς ήρθες, ${name()}`, `Welcome, ${name()}`), p: t('Το LiveSkill κρατά όσα ξέρεις να κάνεις, με αποδείξεις. Σε ένα λεπτό θα δεις πώς.', 'LiveSkill keeps what you know how to do, with proof. In a minute you will see how.') },
    { at: '[data-w=goal]', h: t('Ένας στόχος τη φορά', 'One goal at a time'), p: t('Διαλέγεις εσύ τι θέλεις να μάθεις. Μόλις το διαλέξεις, το βλέπουν και όσοι είναι πάνω από εσένα.', 'You choose what you want to learn. Once you pick it, the people above you see it too.') },
    { at: '[data-w=tips]', h: t('Δεν ξέρεις τι να διαλέξεις;', 'Not sure what to pick?'), p: t('Γράψε τι θέλεις να πετύχεις. Παίρνεις δεξιότητες που ταιριάζουν και βήματα με ημερομηνία. Τα βλέπεις μόνο εσύ.', 'Write what you want to achieve. You get skills that fit, and steps with dates. Only you see them.') },
    { at: '.shorts > *', h: t('Στείλε μια απόδειξη', 'Send a proof'), p: t('Μια φωτογραφία από τη δουλειά, ένα έντυπο ή ένας σύνδεσμος. Την επιβεβαιώνει ένας συνάδελφος που το κάνει ήδη.', 'A photo from the job, a form or a link. A colleague who already does it confirms it.') },
    { at: '.head .tag', h: t('Το λουκέτο σημαίνει «μόνο εσύ»', 'The lock means “only you”'), p: t('Ό,τι έχει λουκέτο δεν το βλέπει κανείς άλλος, ούτε όσοι είναι πάνω από εσένα.', 'Nobody else sees what has a lock, not even the people above you.') },
    { at: '#nav a[href="/app/coach"]', h: t('Ο προπονητής σου', 'Your coach'), p: t('Προτείνει ασκήσεις και δωρεάν μαθήματα και γράφει κείμενο για το βιογραφικό και το LinkedIn σου.', 'It suggests practice and free courses, and writes text for your CV and LinkedIn.') },
    { at: '#nav a[href="/app/skills"]', h: t('Το αρχείο είναι δικό σου', 'The record is yours'), p: t('Το κρατάς και όταν φύγεις από την εταιρεία. Εκεί θα βρεις και το κουμπί «Τι βλέπουν οι από πάνω».', 'You keep it when you leave the company. There you also find the button “What those above you see”.') },
  ],
};

let list = [], n = 0, side = 'me', dlg = null;
/* what the bar and the menu cover at the top of the page */
const cover = el => el.closest('.top, #nav') ? 0 : Math.max($('.top').getBoundingClientRect().bottom, innerWidth < 980 ? $('#nav').getBoundingClientRect().bottom : 0);
const part = x => x.at ? $(x.at) : null, seen = el => { const r = el?.getBoundingClientRect(); return !!r && r.width > 0 && r.height > 0; };
function place() {
  if (!dlg?.open) return; const el = part(list[n]), spot = $('.spot', dlg), tip = $('.tip', dlg), W = innerWidth, H = innerHeight, w = tip.offsetWidth, h = tip.offsetHeight, m = 12;
  if (!el) { spot.style.cssText = `left:${W / 2}px;top:${H / 2}px;width:0;height:0;box-shadow:0 0 0 200vmax #0b0628c7`; tip.style.cssText = `left:${(W - w) / 2}px;top:${Math.max(m, (H - h) / 2)}px`; return; }
  const r = el.getBoundingClientRect(), x1 = Math.max(4, r.left - 6), y1 = Math.max(4, cover(el) + 4, r.top - 6), x2 = Math.min(W - 4, r.right + 6), y2 = Math.min(H - 4, r.bottom + 6); spot.style.cssText = `left:${x1}px;top:${y1}px;width:${x2 - x1}px;height:${y2 - y1}px`;
  const mid = Math.min(Math.max(m, x1 + (x2 - x1 - w) / 2), W - w - m), up = Math.min(Math.max(m, y1), H - h - m);
  const [left, top] = y2 + h + 2 * m <= H ? [mid, y2 + m] : y1 - h - 2 * m >= 0 ? [mid, y1 - h - m] : x2 + w + 2 * m <= W ? [x2 + m, up] : x1 - w - 2 * m >= 0 ? [x1 - w - m, up] : [mid, H - h - m];
  tip.style.cssText = `left:${left}px;top:${top}px`;
}
function show() {
  const x = list[n], last = n === list.length - 1, go = !D().co.sandbox && side === 'co' ? ['/app/skill-list', t('Πάμε στο πρώτο βήμα', 'Go to the first step')] : side === 'me' && !me().gone ? ['/app/goals', t('Διάλεξε στόχο', 'Pick a goal')] : null;
  dlg.innerHTML = `<div class="spot"></div><div class="tip"><p class="small mut">${n + 1} ${t('από', 'of')} ${list.length}</p><h2 id="tt">${x.h}</h2><p>${x.p}</p><div class="row">${last ? `${go ? `<a class="btn small" href="${go[0]}" data-do="tourgo" data-v="${go[0]}">${go[1]}</a>` : ''}${btn(t('Τέλος', 'Finish'), 'tourend', '', go ? 'line small' : 'small')}` : btn(n ? t('Επόμενο', 'Next') : t('Πάμε', 'Show me'), 'tournext', '', 'small')}${n && !last ? btn(t('Πίσω', 'Back'), 'tourback', '', 'line small') : ''}${last ? '' : `<button type="button" class="link" data-do="tourend">${t('Παράλειψη', 'Skip')}</button>`}</div></div>`;
  if (!dlg.open) dlg.showModal(); const el = part(x), tall = el && (innerHeight - el.offsetHeight) / 2 < $('.tip', dlg).offsetHeight + 30;      /* no room for the card under a part in the middle */
  el?.scrollIntoView({ block: tall ? 'start' : 'center', inline: 'center', behavior: 'instant' }); if (tall) scrollBy({ top: -cover(el) - 14, behavior: 'instant' }); place(); $('.tip .btn', dlg)?.focus({ preventScroll: true });
}
export function startTour(s) {
  side = s; list = STEPS[s]().filter(x => (!x.at || seen(part(x))) && !(x.not && $(x.not)) && !(x.small && innerWidth >= 980)); n = 0;
  if (!dlg) { dlg = document.createElement('dialog'); dlg.id = 'tour'; dlg.setAttribute('aria-labelledby', 'tt'); document.body.append(dlg); addEventListener('resize', place); addEventListener('scroll', place, { passive: true }); dlg.addEventListener('close', () => { scrollTo(0, 0); keep(); }); }
  show();
}
/* remembered with the account, so it does not come back on another device */
function keep() { const k = `tour_${side}`; if (me().prefs?.[k]) return; (S.D.me.prefs ??= {})[k] = true; api('me', { prefs: { [k]: true } }).catch(() => {}); }
export const step = by => { n = Math.min(Math.max(0, n + by), list.length - 1); show(); };
export const endTour = () => dlg?.close();
export const touring = () => !!dlg?.open;
