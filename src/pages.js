/* Pages that the server writes itself: the front page, the legal pages, badges, and the empty page the app starts in. */
import { cfg } from './config.js';
import { on, send, redirect, site, body, limit, address, sendFile } from './http.js';
import { esc, icon, drawing } from '../public/js/art.js';
import { TYPES, LEVELS } from '../public/js/content.js';
import { SAMPLE, PEOPLE } from './sample.js';
import { openSession } from './auth.js';
import { createSandbox } from './sandbox.js';
import { PRIVACY, TERMS, AGREEMENT, DAY, draft } from './legal.js';

const MODULES = ['content', 'art', 'words', 'core', 'me', 'co', 'coach', 'forms', 'gate', 'app'];
const head = ({ L, title, about = '', url, image, extra = '' }) => `<!DOCTYPE html>
<html lang="${L ? 'en' : 'el'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>${about ? `<meta name="description" content="${esc(about)}">` : ''}
<script src="/js/theme.js"></script><link rel="stylesheet" href="/app.css"><link rel="preload" href="/fonts/commissioner-${L ? 'latin' : 'greek'}-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="icon" href="/img/icon-32.png" sizes="32x32" type="image/png"><link rel="icon" href="/img/mark.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/img/icon-180.png"><link rel="manifest" href="/site.webmanifest"><meta name="theme-color" content="#0b0628">
${url ? `<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(about)}"><meta property="og:type" content="website"><meta property="og:url" content="${esc(url)}"><meta property="og:image" content="${esc(image)}"><meta name="twitter:card" content="summary_large_image">` : ''}${extra}</head>`;

/* ---------- the page the app starts in ---------- */
export const shell = L => head({ L, title: 'LiveSkill', extra: `<meta name="robots" content="noindex">${MODULES.map(m => `<link rel="modulepreload" href="/js/${m}.js">`).join('')}<script type="module" src="/js/app.js"></script>` }) +
`<body data-side="gate" ${cfg.signupCode ? 'data-code="1"' : ''}><header class="top"><div id="bar"><span class="brand"><img src="/img/mark.svg" width="38" height="38" alt=""><b>LiveSkill</b></span></div></header>
<nav id="nav"></nav><main id="view" tabindex="-1"><p class="spin">${['Φορτώνει…', 'Loading…'][L]}</p><noscript><p>Το LiveSkill χρειάζεται JavaScript. / LiveSkill needs JavaScript.</p></noscript></main><footer id="foot"></footer>
<dialog id="dlg" aria-labelledby="dt"></dialog><div id="toast" role="status" aria-live="polite"></div></body></html>`;

/* ---------- top and bottom of the public pages ---------- */
const bar = (L, me, here) => `<header class="site-top"><a class="brand" href="${L ? '/en' : '/'}" aria-label="LiveSkill"><img src="/img/mark.svg" width="38" height="38" alt=""><b>LiveSkill</b></a><nav aria-label="${['Κύριο μενού', 'Main menu'][L]}"><a href="${here}" lang="${L ? 'el' : 'en'}" hreflang="${L ? 'el' : 'en'}">${L ? 'Ελληνικά' : 'English'}</a><a class="go" href="${me && !me.sandbox ? '/app' : `/login${L ? '?lang=en' : '?lang=el'}`}">${me && !me.sandbox ? ['Η σελίδα μου', 'My page'][L] : ['Σύνδεση', 'Sign in'][L]}</a></nav></header>`;
const foot = L => `<footer class="site-foot"><span>LiveSkill</span><a href="/privacy${L ? '?lang=en' : ''}">${['Απόρρητο', 'Privacy'][L]}</a><a href="/terms${L ? '?lang=en' : ''}">${['Όροι χρήσης', 'Terms of use'][L]}</a><a href="/data-agreement${L ? '?lang=en' : ''}">${['Συμφωνία δεδομένων', 'Data agreement'][L]}</a>${cfg.legal.email ? `<a href="mailto:${esc(cfg.legal.email)}">${esc(cfg.legal.email)}</a>` : ''}</footer>`;
const page = (L, title, inner, me, here, about) => head({ L, title: `${title}, LiveSkill`, about }) + `<body data-side="home">${bar(L, me, here)}<main class="legal">${inner}</main>${foot(L)}</body></html>`;

/* ---------- the front page ---------- */
function home(L, me, base) {
  const t = (a, b) => [a, b][L], H = x => esc(x[L]), con = TYPES.con, cols = con.skills.slice(0, 7), order = con.skills.map(s => s.id), star = cols[1];
  const level = (p, s) => { const start = p.lv[order.indexOf(s.id)]; return Math.max(start ?? -1, ...SAMPLE.con.proofs.filter(x => x.ok && x.who === p.id && x.s === s.id).map(x => x.n)); };
  const cell = (p, s) => { const n = level(p, s); return p.id === 'nikos' && s === star ? '<td><span class="v3 hit">3</span></td>' : `<td><span class="${n < 0 ? 'no' : 'v' + n}">${n < 0 ? '' : n}</span></td>`; };
  const show = ['nikos', 'eleni', 'kostas', 'petros', 'sofia', 'anna'].map(id => PEOPLE.find(p => p.id === id)), yes = icon('tick'), no = '<span class="mut">–</span>', note = SAMPLE.con.proofs[0].fb;
  const stairs = `<ol class="stairs">${[1, 2, 3].map(i => `<li class="${i < 3 ? 'on' : 'to'}" style="--h:${[0, 42, 66, 86][i]}%;--c:${['', '#c9ecf5', '#8fdcee', 'transparent'][i]}"><b>${i}</b><span>${H(LEVELS[i])}</span></li>`).join('')}</ol>`;
  const trial = (type, side, label, cls = 'btn line') => `<form method="post" action="/try"><input type="hidden" name="type" value="${type}"><input type="hidden" name="side" value="${side}"><input type="hidden" name="lang" value="${t('el', 'en')}"><button class="${cls}">${label}</button></form>`;
  const signup = `/signup?lang=${t('el', 'en')}`;
  const types = ['con', 'soft'].map(k => { const T = TYPES[k]; return `<div><h3>${H(T.name)}</h3><dl><div><dt>${t('Δεξιότητες', 'Skills')}</dt><dd>${T.skills.slice(0, 6).map(s => H(s.name)).join(', ')}</dd></div><div><dt>${t('Πιστοποιητικά', 'Certificates')}</dt><dd>${T.certs.slice(0, 4).map(x => H(x)).join(', ')}</dd></div><div><dt>${t('Συνηθισμένη απόδειξη', 'Usual proof')}</dt><dd>${H(T.usual)}</dd></div><div><dt>${t('Ποιος επιβεβαιώνει', 'Who confirms')}</dt><dd>${H(T.confirms)}</dd></div><div><dt>${t('Υπενθυμίσεις', 'Reminders')}</dt><dd>${H(T.remind)}</dd></div></dl>${trial(k, 'co', t('Δοκιμάστε αυτή την ομάδα', 'Try this team'))}</div>`; }).join('');
  const gain = (h, list) => `<div><h3>${h}</h3><ul>${list.map(([b, x]) => `<li><b>${b}</b><span class="mut">${x}</span></li>`).join('')}</ul></div>`;
  const faq = [
    [t('Χρειάζεται να κατεβάσουμε εφαρμογή;', 'Do we need to download an app?'), t('Όχι. Ανοίγει στον browser του κινητού ή του υπολογιστή. Όποιος θέλει το προσθέτει στην οθόνη του κινητού του και παίρνει ειδοποιήσεις.', 'No. It opens in the browser of a phone or a computer. Anyone who wants to can add it to their phone’s home screen and get notifications.')],
    [t('Κάποιοι από εμάς δεν έχουν email. Μπορούν να μπουν;', 'Some of us have no email. Can they join?'), t('Ναι, με το κινητό τους. Τους στέλνετε τον σύνδεσμο της πρόσκλησης στο Viber ή στο WhatsApp.', 'Yes, with their mobile number. You send them the invitation link on Viber or WhatsApp.')],
    [t('Πώς αποφασίζεται το επίπεδο του καθενός;', 'How is each person’s level decided?'), t('Στην αρχή το βάζει η εταιρεία, ως εκτίμηση. Μετά ανεβαίνει μόνο με απόδειξη που επιβεβαίωσε κάποιος άλλος, ο οποίος έχει ήδη τουλάχιστον αυτό το επίπεδο.', 'At first the company enters it, as an estimate. After that it goes up only with a proof confirmed by someone else, who already has at least that level.')],
    [t('Πρέπει να συνδέσουμε Slack, Teams, GitHub ή Jira;', 'Do we have to connect Slack, Teams, GitHub or Jira?'), t('Όχι. Αν τα χρησιμοποιείτε, ο εργαζόμενος στέλνει από εκεί ένα δικό του μήνυμα ή έναν σύνδεσμο. Το LiveSkill δεν βλέπει τίποτα άλλο.', 'No. If you use them, an employee can send one of their own messages or a link from there. LiveSkill sees nothing else.')],
    [t('Τι γίνεται όταν φύγει κάποιος;', 'What happens when someone leaves?'), t('Κρατά το αρχείο του για ανάγνωση και τα σήματά του. Η εταιρεία κρατά ό,τι έχει επιβεβαιωθεί, για τους ελέγχους της.', 'They keep a read-only copy of their record, and their badges. The company keeps what was confirmed, for its audits.')],
    [t('Βαθμολογεί το AI τους εργαζομένους;', 'Does AI score employees?'), t('Όχι. Το AI απαντά μόνο στις ερωτήσεις του ίδιου του εργαζομένου, αν το θέλει εκείνος, και η εταιρεία δεν βλέπει τίποτα από εκεί.', 'No. AI only answers the employee’s own questions, if they want it to, and the company sees nothing from there.')],
  ];
  const title = t('LiveSkill: ποιος ξέρει να κάνει τι, με αποδείξεις', 'LiveSkill: who can do what, with proof'), about = t('Οι εργαζόμενοι στέλνουν αποδείξεις από τη δουλειά τους, ένας έμπειρος συνάδελφος τις επιβεβαιώνει και η εταιρεία βλέπει έγκαιρα τα κενά και τα πιστοποιητικά που λήγουν.', 'Employees send proof from their work, an experienced colleague confirms it, and the company sees gaps and expiring certificates in time.');
  return head({ L, title, about, url: base + t('/', '/en'), image: `${base}/img/share-${t('el', 'en')}.png`, extra: `<link rel="canonical" href="${base}${t('/', '/en')}"><link rel="alternate" hreflang="el" href="${base}/"><link rel="alternate" hreflang="en" href="${base}/en">` }) + `<body data-side="home">${bar(L, me, t('/en', '/'))}<main>
  <section class="band hero"><div><h1>${t('Ποιος ξέρει να κάνει τι, με αποδείξεις', 'Who can do what, with proof')}</h1><p>${about}</p>
    <div class="row"><a class="btn" href="${signup}">${t('Δημιουργήστε την εταιρεία σας', 'Create your company')}</a>${trial('con', 'co', t('Δοκιμάστε με φανταστική ομάδα', 'Try it with an invented team'))}</div>
    <p class="small">${t('Η δοκιμή ανοίγει αμέσως, χωρίς λογαριασμό.', 'The trial opens at once, without an account.')}</p></div>
    <div class="board" role="img" aria-label="${t('Πίνακας ομάδας με επίπεδα δεξιοτήτων', 'Team table with skill levels')}"><table><thead><tr><th></th>${cols.map(s => `<th class="up ${s === star ? 'star' : ''}"><span>${H(s.name)}</span></th>`).join('')}</tr></thead><tbody>${show.map(p => `<tr><th>${H(p.n)}</th>${cols.map(s => cell(p, s)).join('')}</tr>`).join('')}</tbody></table>
    <div class="shot">${drawing({ k: 'photo', s: 'c2' })}<b>${H(star.name)}</b>${t('Νίκος Γ., επίπεδο 3', 'Nikos G., level 3')}<span class="ok">${yes}${t('Επιβεβαίωσε ο Γιώργος Α.', 'Confirmed by Giorgos A.')}</span></div></div></section>
  <section class="band"><h2>${t('Πώς δουλεύει', 'How it works')}</h2><ol class="steps">
    <li><div class="demo full">${drawing({ k: 'photo', s: 'c6' })}</div><h3>${t('Ο εργαζόμενος στέλνει μια απόδειξη', 'The employee sends a proof')}</h3><p class="mut">${t('Φωτογραφία, έντυπο, σύνδεσμο ή ένα δικό του μήνυμα. Μία γραμμή αρκεί.', 'A photo, a form, a link or one of their own messages. One line is enough.')}</p></li>
    <li><div class="demo"><div class="say"><span class="face" aria-hidden="true">${t('Γ', 'G')}</span><p><b>${t('Γιώργος Α.', 'Giorgos A.')}</b><br>${t(`«${H(note)}»`, `“${H(note)}”`)}</p></div></div><h3>${t('Ένας έμπειρος συνάδελφος την επιβεβαιώνει', 'An experienced colleague confirms it')}</h3><p class="mut">${t('Μόνο όποιος έχει ήδη αυτό το επίπεδο, και πάντα με μία γραμμή σχόλιο.', 'Only someone who already has that level, and always with one line of feedback.')}</p></li>
    <li><div class="demo">${stairs}</div><h3>${t('Το επίπεδο ανεβαίνει', 'The level goes up')}</h3><p class="mut">${t('Η εταιρεία βλέπει αμέσως ποιες δουλειές κρέμονται από έναν άνθρωπο.', 'The company sees at once which jobs depend on one person.')}</p></li></ol></section>
  <section class="band" style="padding-top:0"><h2>${t('Τι κερδίζει ο καθένας', 'What each side gains')}</h2><div class="gains">${gain(t('Ο εργαζόμενος', 'The employee'), [
    [t('Αρχείο που του ανήκει', 'A record that is theirs'), t('Το κρατά και όταν αλλάξει δουλειά.', 'They keep it when they change jobs.')], [t('Προπονητής μόνο για εκείνον', 'A coach just for them'), t('Μία άσκηση την εβδομάδα, δωρεάν μαθήματα, κείμενα για βιογραφικό και LinkedIn.', 'One task a week, free courses, text for a CV and LinkedIn.')],
    [t('Σήματα για το LinkedIn', 'Badges for LinkedIn'), t('Με επιβεβαιωμένη απόδειξη πίσω τους.', 'With a confirmed proof behind them.')], [t('Στόχοι και σειρές εβδομάδων', 'Goals and weekly streaks'), t('Τον στόχο τον διαλέγει ο ίδιος. Τη σειρά τη βλέπει μόνο εκείνος.', 'They pick the goal. Only they see the streak.')]])}
    ${gain(t('Η εταιρεία', 'The company'), [
    [t('Τα κενά πριν γίνουν πρόβλημα', 'Gaps before they become a problem'), t('Ποιες δουλειές τις κάνει μόνο ένας, και ποιος τις μαθαίνει ήδη.', 'Which jobs only one person can do, and who is already learning them.')], [t('Πιστοποιητικά που δεν ξεχνιούνται', 'Certificates that aren’t forgotten'), t('Υπενθύμιση 60, 30 και 7 ημέρες πριν λήξουν.', 'A reminder 60, 30 and 7 days before they expire.')],
    [t('Φάκελος ελέγχου έτοιμος', 'The audit file, ready'), t('Για το ISO 9001 ή το ISO 27001, με ποιος επιβεβαίωσε τι και πότε.', 'For ISO 9001 or ISO 27001, with who confirmed what and when.')], [t('Ομαδικοί στόχοι', 'Team goals'), t('Π.χ. τρία άτομα στη συρμάτωση πίνακα έως το Πάσχα.', 'For example, three people in panel wiring by Easter.')]])}</div></section>
  <section class="band" style="padding-top:0"><h2>${t('Ποιος βλέπει τι', 'Who sees what')}</h2><div class="split"><table class="sees"><thead><tr><th></th><th>${t('Εργαζόμενος', 'Employee')}</th><th>${t('Εταιρεία', 'Company')}</th></tr></thead><tbody>${[
    [t('Επιβεβαιωμένες δεξιότητες', 'Confirmed skills'), 1, 1], [t('Στόχοι', 'Goals'), 1, 1], [t('Πιστοποιητικά', 'Certificates'), 1, 1], [t('Προπονητής και πρόοδος', 'Coach and progress'), 1, 0], [t('Αποδείξεις που δεν επιβεβαιώθηκαν', 'Proofs that were not confirmed'), 1, 0],
  ].map(r => `<tr><th scope="row">${r[0]}</th><td>${r[1] ? yes : no}</td><td>${r[2] ? yes : no}</td></tr>`).join('')}</tbody></table><div class="mine stack"><p>${t('Μια απόδειξη που περιμένει τη βλέπει μόνο ο συνάδελφος που μπορεί να την επιβεβαιώσει.', 'A proof that is waiting is seen only by the colleague who can confirm it.')}</p><p>${t('Αυτό δεν είναι μόνο υπόσχεση. Η ίδια η βάση δεδομένων αρνείται να δώσει στην εταιρεία τα υπόλοιπα.', 'This is more than a promise. The database itself refuses to give the company the rest.')}</p></div></div></section>
  <section class="band never"><h2>${t('Τι δεν κάνει ποτέ', 'What it never does')}</h2><ul><li>${t('Δεν διαβάζει μηνύματα ή email στο παρασκήνιο.', 'It doesn’t read messages or email in the background.')}</li><li>${t('Δεν δείχνει στην εταιρεία βαθμό από AI.', 'It doesn’t show the company an AI score.')}</li><li>${t('Δεν κατατάσσει τους συναδέλφους.', 'It doesn’t rank colleagues.')}</li></ul></section>
  <section class="band"><h2>${t('Προσαρμόζεται στην εταιρεία σας', 'It adapts to your company')}</h2><div class="types">${types}</div></section>
  <section class="band faq" style="padding-top:0"><h2>${t('Συχνές ερωτήσεις', 'Common questions')}</h2>${faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</section>
  <section class="band last"><h2>${t('Ξεκινήστε με τους ανθρώπους που έχετε', 'Start with the people you have')}</h2><p>${t('Γράφετε την εταιρεία, παίρνετε μια έτοιμη λίστα δεξιοτήτων και στέλνετε τις προσκλήσεις.', 'Enter your company, get a ready skill list and send the invitations.')}</p><a class="btn" href="${signup}">${t('Δημιουργήστε την εταιρεία σας', 'Create your company')}</a></section></main>${foot(L)}</body></html>`;
}

/* ---------- a badge ---------- */
function badge(L, b, base) {
  const t = (x, y) => [x, y][L], skill = L ? b.skill_en : b.skill_el, d = new Date(b.confirmed_on + 'T12:00:00Z').toLocaleDateString(t('el-GR', 'en-GB'), { day: 'numeric', month: 'long', year: 'numeric' }), title = `${b.person}: ${skill}`, about = t(`Επίπεδο ${b.level}, «${LEVELS[b.level][0]}». Επιβεβαιώθηκε με απόδειξη από τη δουλειά στις ${d}.`, `Level ${b.level}, “${LEVELS[b.level][1]}”. Confirmed with proof from work on ${d}.`);
  return head({ L, title: `${title}, LiveSkill`, about, url: `${base}/b/${b.token}`, image: `${base}/img/share-${t('el', 'en')}.png`, extra: '<meta name="robots" content="noindex">' }) + `<body data-side="home">${bar(L, null, `/b/${b.token}?lang=${t('en', 'el')}`)}<main style="padding:0 16px">${b.sandbox ? `<p class="bar-note" style="max-width:520px;margin:24px auto 0">${t('Δείγμα από τη δοκιμή. Το πρόσωπο και η επιβεβαίωση είναι φανταστικά.', 'A sample from the trial. The person and the confirmation are invented.')}</p>` : ''}<article class="badge"><span class="big">${b.level}</span><div><h1>${esc(skill)}</h1><p style="margin-top:8px;font-size:20px;color:#fff">${esc(b.person)}</p></div>
  <dl><div><dt>${t('Επίπεδο', 'Level')}</dt><dd>${b.level}, ${esc(LEVELS[b.level][L])}</dd></div><div><dt>${t('Επιβεβαιώθηκε', 'Confirmed')}</dt><dd>${d}</dd></div>${b.company ? `<div><dt>${t('Εταιρεία', 'Company')}</dt><dd>${esc(b.company)}</dd></div>` : ''}</dl>
  <p>${t('Την απόδειξη την έλεγξε ένας συνάδελφος που είχε ήδη τουλάχιστον αυτό το επίπεδο. Το σήμα δείχνει την εμπειρία στη δουλειά και δεν αντικαθιστά επαγγελματική άδεια.', 'The proof was checked by a colleague who already had at least this level. The badge shows experience at work and does not replace a professional licence.')}</p><a class="btn" style="background:#fff;color:#0b0628" href="${t('/', '/en')}">${t('Τι είναι το LiveSkill', 'What LiveSkill is')}</a></article></main>${foot(L)}</body></html>`;
}

const lang = c => { const w = c.url.searchParams.get('lang'); if (w === 'en' || w === 'el') return w === 'en' ? 1 : 0; if (c.me) return c.me.lang === 'en' ? 1 : 0; const a = String(c.req.headers['accept-language'] || '').toLowerCase(); return !a || a === '*' || /(^|,)\s*el\b/.test(a) ? 0 : 1; };
export const missing = (c, L = lang(c)) => page(L, ['Δεν βρέθηκε', 'Not found'][L], `<h1>${['Αυτή η σελίδα δεν υπάρχει', 'This page does not exist'][L]}</h1><p style="margin-top:12px">${['Ίσως ο σύνδεσμος να άλλαξε ή το σήμα να αποσύρθηκε.', 'The link may have changed, or the badge was withdrawn.'][L]}</p><p style="margin-top:20px"><a class="btn" href="${L ? '/en' : '/'}">${['Στην αρχή', 'To the front page'][L]}</a></p>`, c.me, L ? '/' : '/en');
export const trouble = (c, text, L = lang(c)) => page(L, 'LiveSkill', `<h1>${esc(text[L])}</h1><p style="margin-top:20px"><a class="btn" href="${c.me ? '/app' : L ? '/en' : '/'}">${['Συνέχεια', 'Continue'][L]}</a></p>`, c.me, L ? '/' : '/en');

export function routes(db) {
  on('GET /', async c => send(c.req, c.res, 200, home(0, c.me, site(c.req)), { 'Cache-Control': 'private, no-cache' }));
  on('GET /en', async c => send(c.req, c.res, 200, home(1, c.me, site(c.req)), { 'Cache-Control': 'private, no-cache' }));
  for (const [path, doc] of [['/privacy', PRIVACY], ['/terms', TERMS], ['/data-agreement', AGREEMENT]]) on(`GET ${path}`, async c => { const L = lang(c); send(c.req, c.res, 200, page(L, doc.title[L], `${draft(L)}<h1>${doc.title[L]}</h1><p class="mut">${['Τελευταία αλλαγή', 'Last changed'][L]}: ${DAY[L]}</p>${doc.body(L)}`, c.me, `${path}?lang=${L ? 'el' : 'en'}`)); });
  on('POST /try', async c => {                          /* the "try it" buttons on the front page */
    limit(`try ${address(c.req)}`, 60, 60); const f = new URLSearchParams((await body(c.req, 2000)).toString()), L = f.get('lang') === 'en' ? 'en' : 'el', side = f.get('side') === 'me' ? 'nikos' : 'giorgos';
    if (c.me && !c.me.sandbox) return redirect(c.req, c.res, '/app');          /* someone with an account stays signed in */
    await db.system(async q => { const { user, member } = await createSandbox(q, f.get('type') === 'soft' ? 'soft' : 'con', L, side); await openSession(q, c.req, c.res, user, member); });
    redirect(c.req, c.res, side === 'nikos' ? '/app/today' : '/app/team');
  });
  on('GET /b/:token', async c => {
    const b = await db.system(q => q.one(`SELECT b.token, b.person, b.skill_el, b.skill_en, b.level, b.confirmed_on, c.sandbox, CASE WHEN c.badge_name THEN c.name END AS company FROM badges b JOIN companies c ON c.id = b.company_id WHERE b.token = $1 AND b.revoked_at IS NULL`, [c.p.token]));
    if (!b) return send(c.req, c.res, 404, missing(c)); send(c.req, c.res, 200, badge(lang(c), b, site(c.req)));
  });
  on('GET /robots.txt', async c => send(c.req, c.res, 200, `User-agent: *\nDisallow: /app\nDisallow: /api\nDisallow: /b/\nDisallow: /join/\nSitemap: ${site(c.req)}/sitemap.xml\n`, { 'Content-Type': 'text/plain; charset=utf-8' }));
  on('GET /sitemap.xml', async c => send(c.req, c.res, 200, `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['/', '/en', '/privacy', '/terms'].map(x => `<url><loc>${esc(site(c.req) + x)}</loc></url>`).join('')}</urlset>`, { 'Content-Type': 'application/xml' }));
  on('GET /favicon.ico', async c => sendFile(c.req, c.res, '/img/icon-32.png') || send(c.req, c.res, 404, ''));
}
export const isApp = p => /^\/(app(\/.*)?|login|signup|forgot|(reset|verify|join|link)\/[\w-]+)$/.test(p);
export { lang };
