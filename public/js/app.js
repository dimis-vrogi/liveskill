/* Starts the app: which page to show, what every button does, and keeping the page up to date. */
import { S, D, $, $$, t, L, H, esc, icon, many, me, mine, skill, person, team, forMe, at, gap, api, toast, save, remember, dot, flat, staff, under, boss, leads, above } from './core.js';
import { kindOf } from './content.js';
import { sectorSeen, sectorOf, lookSector, chosen, lookSkill, skillValues, sift, libMore, libAsk, libBack, libPick, libPicked, fillNames, isOurs, keepLook, tickLook } from './more.js';
import { ME } from './me.js';
import { CO, paper, file, csv, summary, periods, history, fillBar } from './co.js';
import { DASH, bell } from './dash.js';
import { IDEAS, askNow, wantOf, typed, within, forgetTips, planned, newSkill, nextHow, showFound } from './ideas.js';
import { personPage, seenPage } from './person.js';
import { importPage, takeFile, change, heading, sample, send } from './import.js';
import { startTour, step, endTour, touring } from './tour.js';
import { GATE, ready } from './gate.js';
import { answer, showThread, loadThread, askLive, say, canLive, about } from './coach.js';
import { openDialog, closeDialog, leaveDialog, radio, proofKind, proofLevel, goalHint, teamHint, shot, shrink, found, pageList } from './forms.js';

const PAGES = {
  today: { side: 'me', icon: 'home', name: ['Αρχική', 'Dashboard'] }, calendar: { side: 'me', icon: 'cal', name: ['Ημερολόγιο', 'Calendar'] }, skills: { side: 'me', icon: 'steps', name: ['Δεξιότητες', 'Skills'] }, goals: { side: 'me', icon: 'flag', name: ['Στόχοι', 'Goals'] }, ideas: { side: 'me', icon: 'spark', name: ['Προτάσεις', 'Suggestions'] },
  progress: { side: 'me', icon: 'line', name: ['Πρόοδος', 'Progress'] }, coach: { side: 'me', icon: 'talk', name: ['Προπονητής', 'Coach'] }, certs: { side: 'me', icon: 'card', name: ['Πιστοποιητικά', 'Certificates'] },
  account: { side: 'me', icon: 'me', name: ['Λογαριασμός', 'Account'], quiet: 1 },
  home: { side: 'co', icon: 'home', name: ['Αρχική', 'Dashboard'] }, dates: { side: 'co', icon: 'cal', name: ['Ημερολόγιο', 'Calendar'] },
  team: { side: 'co', icon: 'sheet', name: ['Ποιος κάνει τι', 'Who does what'] }, confirm: { side: 'co', icon: 'tick', name: ['Επιβεβαιώσεις', 'Confirmations'] }, 'team-goals': { side: 'co', icon: 'flag', name: ['Στόχοι', 'Goals'] }, advice: { side: 'co', top: 1, icon: 'spark', name: ['Προτάσεις', 'Suggestions'] },
  certificates: { side: 'co', icon: 'card', name: ['Πιστοποιητικά', 'Certificates'] }, audit: { side: 'co', top: 1, icon: 'file', name: ['Φάκελος ελέγχου', 'Audit file'] }, 'skill-list': { side: 'co', top: 1, firm: 1, icon: 'tune', name: ['Λίστα δεξιοτήτων', 'Skill list'] },
  people: { side: 'co', icon: 'people', name: ['Ιεραρχία', 'Hierarchy'] }, settings: { side: 'co', top: 1, firm: 1, icon: 'gear', name: ['Ρυθμίσεις', 'Settings'] },
  person: { side: 'co', icon: 'me', name: ['Εργαζόμενος', 'Employee'], quiet: 1, up: 'people' }, import: { side: 'co', top: 1, icon: 'sheet', name: ['Εισαγωγή από Excel', 'Import from Excel'], quiet: 1, up: 'people' },
  seen: { side: 'me', icon: 'eye', name: ['Τι βλέπουν οι από πάνω', 'What those above you see'], quiet: 1, up: 'skills' },
  summary: { side: 'me', icon: 'line', name: ['Σύνοψη εξαμήνου', 'Six-month summary'], quiet: 1 }, admin: { side: 'me', icon: 'team', name: ['Χρήση', 'Use'], quiet: 1 },
};
/* pages that belong together share one place in the menu, and tabs at the top. The first one opens */
const GROUPS = [['team'], ['people'], ['skill-list'], ['team-goals', 'advice', 'dates'], ['certificates', 'audit'], ['skills', 'progress'], ['goals', 'calendar'], ['coach', 'ideas']];
const TAB = { team: ['Πίνακας', 'Table'], 'team-goals': ['Στόχοι', 'Goals'], certificates: ['Λήξεις', 'Expiry dates'], skills: ['Το αρχείο σου', 'Your record'], coach: ['Ρώτα', 'Ask'] };
const groupOf = k => GROUPS.find(g => g.includes(PAGES[k].up || k)) || [k], open_ = k => D().co && (PAGES[k].side === 'me' ? !me().gone || GONE.includes(k) : leads() && (!PAGES[k].top || boss()));
const tabs = k => { const g = groupOf(k).filter(open_); return g.length > 1 && !PAGES[k].up ? `<nav class="subnav no-print" aria-label="${t('Σε αυτή την ενότητα', 'In this section')}">${g.map(x => `<a href="/app/${x}" ${x === k ? 'aria-current="page"' : ''}>${H(TAB[x] || PAGES[x].name)}</a>`).join('')}</nav>` : ''; };
pageList.get = () => S.D?.co ? Object.entries(PAGES).filter(([k]) => !['admin', 'person'].includes(k) && open_(k)).map(([k, v]) => ({ href: '/app/' + k, icon: v.icon, name: v.name, where: v.firm ? t('Η εταιρεία', 'The company') : v.side === 'co' ? t('Οι άνθρωποί σας', 'Your people') : leads() ? t('Εσείς', 'You') : '' })) : [];
const GONE = ['skills', 'progress', 'coach', 'certs', 'summary', 'account'];

/* ---------- where are we? ---------- */
const parts = () => location.pathname.split('/').filter(Boolean);
function route() {
  const [a, b, id] = parts(); if (GATE[a]) return { gate: a, token: b };
  const lead = leads(), sum = new URLSearchParams(location.search).get('member'), home = !D().co ? 'account' : me().gone ? 'skills' : lead ? 'home' : 'today'; let v = PAGES[b] ? b : home;
  if (v === 'admin' && !me().operator) v = home; if (PAGES[v].side === 'co' && !open_(v)) v = home; if (!D().co && !['account', 'admin'].includes(v)) v = 'account'; if (me().gone && !GONE.includes(v) && v !== 'admin') v = 'skills';
  if (v === 'person' && !under(id)) { history_('/app/people', true); v = 'people'; }
  return { view: v, id, side: v === 'summary' ? (lead && sum && under(sum) ? 'co' : 'me') : PAGES[v].side, sum };
}
export function go(path, replace) { history_(path, replace); draw(); $('#view').focus({ preventScroll: true }); if (location.hash.length > 1) $('#' + CSS.escape(location.hash.slice(1)))?.scrollIntoView(); }
function history_(path, replace) { if (location.pathname + location.search !== path) window.history[replace ? 'replaceState' : 'pushState'](null, '', path); }
addEventListener('popstate', () => { closeDialog(); draw(); });

/* ---------- drawing ---------- */
const theme = () => document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
function bellMenu(side) {
  if (!D().co || me().gone) return ''; const list = bell(side === 'co' && leads());
  return `<details class="bell"><summary class="ghost" aria-label="${t('Ειδοποιήσεις', 'Notifications')}: ${list.length}">${icon('bell')}${list.length ? `<b>${list.length > 9 ? '9+' : list.length}</b>` : ''}</summary><div><h2>${t('Θέλουν προσοχή', 'Needs attention')}</h2>${list.length ? `<ul>${list.slice(0, 8).map(x => `<li><a href="${x.href}">${x.text}</a></li>`).join('')}</ul>${list.length > 8 ? `<p class="small mut">${t(`και άλλα ${list.length - 8}`, `and ${list.length - 8} more`)}</p>` : ''}` : `<p class="mut">${t('Δεν υπάρχει κάτι τώρα.', 'Nothing right now.')}</p>`}</div></details>`;
}
function bar(side) {
  const at_gate = !!GATE[parts()[0]], inside = S.D && !(at_gate && D().co?.sandbox), lead = inside && !at_gate && D().co && leads();
  $('#bar').innerHTML = `<a class="brand" href="${inside ? '/app' : S.lang === 'en' ? '/en' : '/'}" ${inside ? '' : 'data-out'} aria-label="LiveSkill"><img src="/img/mark.svg" width="38" height="38" alt=""><b>LiveSkill</b></a>` +
    (lead ? `<div class="seg" role="group" aria-label="${t('Ποια σελίδα βλέπεις', 'Which page you are viewing')}"><button type="button" data-do="side" data-v="me" aria-pressed="${side === 'me'}">${t('Εγώ', 'Me')}</button><button type="button" data-do="side" data-v="co" aria-pressed="${side === 'co'}">${t('Οι άνθρωποί μου', 'My people')}</button></div>` : '') +
    (inside && D().co ? `<button type="button" class="ghost seek" data-do="dialog" data-v="find" aria-label="${t('Αναζήτηση', 'Search')}">${icon('find')}<span>${t('Αναζήτηση', 'Search')}</span></button>` : '') +
    `<button type="button" class="ghost far wide" data-do="lang" lang="${S.lang === 'el' ? 'en' : 'el'}">${S.lang === 'el' ? 'English' : 'Ελληνικά'}</button><button type="button" class="ghost" data-do="theme" aria-label="${theme() === 'dark' ? t('Φωτεινό θέμα', 'Light theme') : t('Σκούρο θέμα', 'Dark theme')}">${icon(theme() === 'dark' ? 'sun' : 'moon')}</button>` +
    (inside ? `${bellMenu(side)}<a class="ghost me" href="/app/account"><span class="face" aria-hidden="true">${esc((me().name || '?')[0])}</span><span class="nm">${esc(me().name)}</span><span class="vh">${t('Λογαριασμός', 'Account')}</span></a>` : `<button type="button" class="ghost small-lang" data-do="lang" lang="${S.lang === 'el' ? 'en' : 'el'}">${S.lang === 'el' ? 'EN' : 'ΕΛ'}</button>`);
}
/* the yellow line on top: a trial team, or an email that is not confirmed yet */
function notice(r) {
  const c = D().co; if (!c) return '';
  if (c.sandbox) return `<div class="bar-note no-print"><label for="as" style="margin:0">${t('Δοκιμή. Βλέπετε ως', 'Trial. Viewing as')}</label><select id="as">${(D().cast || team()).map(p => `<option value="${p.id}" ${p.id === mine() ? 'selected' : ''}>${p.role ? `${H(p.role)}: ` : ''}${esc(p.name)}${p.title ? `, ${esc(p.title)}` : ''}</option>`).join('')}</select><span class="grow"></span><button type="button" class="btn line small" data-do="tour">${t('Ξενάγηση', 'Tour')}</button><a class="btn small" href="/signup" data-out>${t('Φτιάξτε τη δική σας', 'Create your own')}</a></div>`;
  if (!c.active && boss() && r.view !== 'account') return `<div class="bar-note no-print"><span class="grow">${t('Ο λογαριασμός σας είναι έτοιμος. Προσαρμόστε τη λίστα δεξιοτήτων και δείτε τις σελίδες. Άτομα προσθέτετε μόλις ενεργοποιήσουμε την εταιρεία σας.', 'Your account is ready. Adjust the skill list and look around. You can add people as soon as we activate your company.')}</span>${me().owner ? `<form id="factivate" class="copy"><input type="text" id="acode" aria-label="${t('Κωδικός πρόσκλησης', 'Invitation code')}" placeholder="${t('Κωδικός πρόσκλησης', 'Invitation code')}" autocomplete="off"><button class="btn small" id="go">${t('Ενεργοποίηση', 'Activate')}</button></form>` : ''}</div>`;
  if (D().on.mail && me().email && !me().verified && r.view !== 'account') return `<div class="bar-note no-print"><span class="grow">${t(`Επιβεβαιώστε το email σας: ${esc(me().email)}. Μέχρι τότε δεν στέλνουμε προσκλήσεις και υπενθυμίσεις με email.`, `Confirm your email: ${esc(me().email)}. Until then we don’t send invitations and reminders by email.`)}</span><button type="button" class="btn small" data-do="verifyagain">${t('Στείλτε ξανά τον σύνδεσμο', 'Send the link again')}</button></div>`;
  return '';
}
const foot = () => `<a href="/privacy" target="_blank">${t('Απόρρητο', 'Privacy')}</a><a href="/terms" target="_blank">${t('Όροι χρήσης', 'Terms of use')}</a>${S.D?.co?.sandbox && !GATE[parts()[0]] ? `<span>${t('Τα πρόσωπα και οι δουλειές είναι φανταστικά. Η δοκιμή σβήνεται μετά από μία ημέρα.', 'The people and jobs are invented. The trial is deleted after a day.')}</span>` : ''}`;
/* The menu. An employee has one short row of pages. Whoever has people below sees three parts: their people, the company (the employer only) and themselves */
function menu(view, side, badge) {
  if (!D().co) return ''; const link = (k, name = PAGES[k].name) => `<a href="/app/${k}" ${groupOf(view).includes(k) ? 'aria-current="page"' : ''}>${icon(PAGES[k].icon)}${H(name)}${badge[k] ? `<b>${badge[k]}</b>` : ''}</a>`;
  const of = f => Object.entries(PAGES).filter(([k, v]) => !v.quiet && f(v) && open_(k) && groupOf(k).filter(open_)[0] === k).map(([k]) => k), mine_ = of(v => v.side === 'me'); if (!leads()) return mine_.map(k => link(k)).join('');
  const part = (id, name, list, on) => list.length ? `<div class="sec ${on ? '' : 'away'}" data-s="${id}" role="group" aria-label="${name}"><h2>${name}</h2>${list.join('')}</div>` : '';
  return part('co', t('Οι άνθρωποί σας', 'Your people'), of(v => v.side === 'co' && !v.firm).map(k => link(k)), side === 'co') + part('firm', t('Η εταιρεία', 'The company'), of(v => v.firm).map(k => link(k)), side === 'co') +
    part('me', t('Εσείς', 'You'), side === 'me' ? mine_.map(k => link(k, k === 'today' ? ['Η σελίδα μου', 'My page'] : undefined)) : [link('today', ['Η σελίδα μου', 'My page'])], side === 'me');
}
/* one line on top that says whom the page is about. Only for those who have both kinds */
function about_(view, side) {
  if (!leads() || me().gone || ['account', 'admin'].includes(view)) return ''; const n = staff().length, firm = PAGES[view].firm;
  return side === 'co' ? `<p class="whose ${firm ? 'firm' : 'co'} no-print">${icon(firm ? 'gear' : 'people')}<span><b>${firm ? t('Αφορά όλη την εταιρεία.', 'About the whole company.') : t('Αφορά τους ανθρώπους σας.', 'About your people.')}</b> ${firm ? t('Το αλλάζετε μόνο εσείς, ως εργοδότης.', 'Only you change it, as the employer.') : boss() ? t('Τους βλέπετε όλους. Ο καθένας τους βλέπει μόνο όσους είναι από κάτω του.', 'You see all of them. Each of them sees only the people below them.') : t(`Βλέπετε μόνο όσους είναι από κάτω σας: ${n}.`, `You see only the people below you: ${n}.`)}</span></p>`
    : `<p class="whose me no-print">${icon('me')}<span><b>${t('Αφορά μόνο εσένα.', 'About you only.')}</b> ${t('Οι άνθρωποι από κάτω σου δεν βλέπουν τίποτα από εδώ.', 'The people below you see nothing from here.')}</span></p>`;
}
function draw(stay) {
  document.documentElement.lang = S.lang; const y = scrollY, x = $('.scroll')?.scrollLeft || 0, now = document.activeElement?.id;
  if (!S.D && !GATE[parts()[0]]) { location.replace(`/login?next=${encodeURIComponent(location.pathname + location.search)}`); return; }
  const r = route(); $('#foot').innerHTML = foot();
  if (r.gate) {
    const g = GATE[r.gate]; S.type ||= kindOf(new URLSearchParams(location.search).get('type')); S.me = S.D ? { ...me(), sandbox: D().co?.sandbox } : null;
    document.body.dataset.side = 'gate'; document.body.dataset.role = ''; document.title = `${L(g.name)}, LiveSkill`; bar(''); $('#nav').innerHTML = ''; $('#view').innerHTML = g.draw(); if (!stay) scrollTo(0, 0);
    if (g.then && S.ran !== location.pathname) { S.ran = location.pathname; g.then(r.token).then(again => again && draw(true)); } return;
  }
  const { view, side } = r, badge = { confirm: forMe().length }; S.view = view; S.side = side; if (!PAGES[view].quiet) S.last = { ...S.last, [side]: view };
  if (view !== 'team') S.fill = null; if (view !== 'audit') S.hist = null; if (view !== 'import' && S.imp?.done) S.imp = null; if (S.seen !== location.pathname) { S.seen = location.pathname; S.more = false; } if (view === 'skill-list' && !S.checked) { S.checked = true; remember('checked ' + D().co.since, '1'); }
  if (view === 'audit') { const p = new URLSearchParams(location.search).get('person'); if (p) { S.audit = p; history_('/app/audit', true); } }
  if (view === 'summary') { const p = periods()[0], m = r.sum && under(r.sum) ? r.sum : mine(); if (!S.sum || S.sum.member !== m) S.sum = { member: m, from: p.from, to: p.to }; }
  document.body.dataset.side = side; document.body.dataset.role = !leads() ? 'emp' : boss() ? 'top' : 'lead'; document.title = `${view === 'person' ? person(r.id).name : L(PAGES[view].name)}, LiveSkill`; bar(side);
  $('#nav').setAttribute('aria-label', t('Σελίδες', 'Pages'));
  $('#nav').classList.remove('all'); $('#nav').innerHTML = (D().co ? `<button type="button" id="allnav" data-do="menu" aria-expanded="false">${t('Όλα', 'All')}</button>` : '') + `<a class="brand" href="/app" aria-label="LiveSkill"><img src="/img/mark.svg" width="36" height="36" alt=""><b>LiveSkill</b></a>` + menu(view, side, badge) + (D().co ? `<small>${esc(me().name)}<br>${esc(side === 'co' || !me().title ? D().co.name : me().title)}</small>` : '');
  $('#view').innerHTML = notice(r) + about_(view, side) + tabs(view) + (view === 'summary' ? `<div class="sheet">${summary()}</div>` : (DASH[view] || IDEAS[view] ? (DASH[view] || IDEAS[view])() : view === 'person' ? personPage(r.id) : view === 'seen' ? seenPage() : view === 'import' ? importPage() : `<div class="sheet">${(side === 'co' ? CO[view] : ME[view] || CO[view])()}</div>`));
  if (view === 'coach') { showThread(); loadThread(); } if (view === 'account') phoneBox(); if (view === 'summary' && !S.sum.data) loadSummary(); if (view === 'admin' && !S.admin) api('admin').then(a => { S.admin = a; draw(true); }).catch(fail);
  if (view === 'account' && new URLSearchParams(location.search).get('google') === 'on') { history_('/app/account', true); toast(t('Το Google συνδέθηκε.', 'Google is connected.')); }
  if (view === 'settings') { const s = new URLSearchParams(location.search).get('slack'); if (s) { history_('/app/settings', true); toast({ yes: t('Το Slack συνδέθηκε.', 'Slack is connected.'), no: t('Το Slack δεν συνδέθηκε. Δοκιμάστε ξανά.', 'Slack was not connected. Try again.'), taken: t('Αυτό το Slack το χρησιμοποιεί ήδη άλλη εταιρεία.', 'Another company already uses this Slack.') }[s] || ''); } }
  $('#nav [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); firstTour();
  if (stay) { scrollTo(0, y); if ($('.scroll')) $('.scroll').scrollLeft = x; if (now && !$('#dlg').open) $('#' + CSS.escape(now))?.focus({ preventScroll: true }); } else scrollTo(0, 0);
}
/* once, on the first dashboard someone sees. The trial has a button for it instead. */
function firstTour() {
  const side = S.view === 'home' ? 'co' : S.view === 'today' && !leads() ? 'me' : ''; if (!side || S.toured || D().co.sandbox || me().prefs?.[`tour_${side}`]) return;
  S.toured = true; setTimeout(() => { if (['home', 'today'].includes(S.view) && !$('#dlg').open) startTour(side); }, 500);
}
async function loadSummary() { const s = S.sum; try { s.data = await api(`summary?member=${s.member}&from=${s.from}&to=${s.to}`); if (S.sum === s && S.view === 'summary') draw(true); } catch (e) { fail(e); } }

/* ---------- talking to the server ---------- */
async function reload() {
  const d = await api('state'), other = S.D && (S.D.me.member !== d.me.member || S.D.me.user !== d.me.user);
  if (other) Object.assign(S, { thread: [], past: undefined, about: null, sum: null, hist: null, fill: null, more: false, imp: null, sug: {}, shown: {}, wished: null, look: {} }); if (S.sum) S.sum = { ...S.sum, data: null };
  S.D = { skills: [], people: [], lev: {}, start: {}, can: {}, proofs: [], goals: [], teamGoals: [], certs: [], badges: [], asks: [], count: {}, cover: {}, steps: [], tips: {}, fit: { me: { about: '', no: [] } }, ...d }; S.lang = d.me.lang; S.checked = !!(d.co && remember('checked ' + d.co.since)); remember('lang', S.lang); S.at = Date.now();
}
function fail(e) { if (e.code === 'signin') { location.href = `/login?next=${encodeURIComponent(location.pathname)}`; return; } toast(e.message); }
/* Sends something, refreshes the page and says what happened. Errors of a form stay inside the form. */
async function act(path, data, msg, { keep, box = '#de', button = '#go', then } = {}) {
  const b = $(button), was = b?.innerHTML; if (b) { if (b.disabled) return; b.disabled = true; }
  try { const r = await api(path, data); if (!keep) closeDialog(); await reload(); draw(true); if (msg) toast(typeof msg === 'function' ? msg(r) : msg); then?.(r); return r; }
  catch (e) { const el = $(box); if (el && $('#dlg').open) { el.textContent = e.message; el.scrollIntoView({ block: 'nearest' }); } else fail(e); if (e.code === 'answered' || e.code === 'missing') { reload().then(() => draw(true)).catch(() => {}); } }
  finally { const c = $(button); if (c && c === b) { c.disabled = false; c.innerHTML = was; } }
}
addEventListener('visibilitychange', async () => {
  if (document.hidden || !S.D || Date.now() - S.at < 30000 || S.fill || $('#dlg').open || touring() || GATE[parts()[0]]) return;
  if ($$('#view input,#view textarea').some(x => !['checkbox', 'radio'].includes(x.type) && x.value !== x.defaultValue)) return;
  try { await reload(); draw(true); } catch (e) { if (e.code === 'signin') fail(e); }
});

const copy = async x => { try { await navigator.clipboard.writeText(x); toast(t('Αντιγράφηκε.', 'Copied.')); } catch { toast(t('Η αντιγραφή δεν επιτρέπεται εδώ. Επίλεξε το κείμενο.', 'Copying is blocked here. Select the text instead.')); } };
const cleanName = x => x.replace(/[\\/:*?"<>|.]/g, ' ').trim();

/* ---------- what the buttons do ---------- */
const DO = {
  side: d => go('/app/' + (S.last?.[d.v] || (d.v === 'co' ? 'home' : 'today'))), close: closeDialog, dialog: d => openDialog(d.v, { ...d }),
  lang: async () => { S.lang = S.lang === 'el' ? 'en' : 'el'; remember('lang', S.lang); S.thread = []; S.past = undefined; if (S.D) { S.D.me.lang = S.lang; api('me', { lang: S.lang }).catch(() => {}); } keepForm(() => draw(true)); },
  theme: (d, b) => { const top = !!b.closest('#bar'); const x = theme() === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = x; remember('theme', x); bar(S.side); if (top) $('#bar [data-do=theme]')?.focus(); },
  peek: (d, b) => { const i = b.previousElementSibling, on = i.type === 'password'; i.type = on ? 'text' : 'password'; b.textContent = on ? t('Απόκρυψη', 'Hide') : t('Εμφάνιση', 'Show'); },
  undo: () => { $('#toast').classList.remove('on'); toast.undo?.(); }, copy: d => copy(d.text), print: () => print(),
  logout: async () => { try { await api('logout', {}); } catch { /* the cookie goes anyway */ } location.href = S.lang === 'en' ? '/en' : '/'; },
  logoutall: () => act('logout-all', {}, t('Έγινε αποσύνδεση από τις άλλες συσκευές.', 'Signed out on your other devices.')),
  switch: async d => { await act('switch', { member: d.id }); go('/app'); },
  verifyagain: () => act('verify/again', {}, t('Στείλαμε νέο σύνδεσμο. Κοιτάξτε και στα ανεπιθύμητα.', 'We sent a new link. Check your spam folder too.')),

  /* employee */
  when: d => { S.pastDates = !!d.v; draw(true); }, month: d => { S.month = +d.v ? (S.month || 0) + +d.v : 0; draw(true); }, allboxes: () => act('me', { boxes: { side: S.side, reset: true } }),
  tour: d => { const v = d.v || S.side; go(v === 'co' ? '/app/home' : '/app/today'); closeDialog(); startTour(v); }, tournext: () => step(1), tourback: () => step(-1), tourend: endTour, tourgo: d => { endTour(); go(d.v); },
  impsample: () => { sample(); draw(); }, impclear: () => { S.imp = null; draw(); }, impall: () => { S.imp.all = true; draw(true); },
  impsave: async (d, b) => { b.disabled = true; try { const done = await send(); S.imp = { done }; await reload(); S.imp = { done }; draw(); } catch (e) { if (e.code === 'signin') return fail(e); b.disabled = false; $('#imperr').textContent = e.message; } },
  boxup: (d, b) => shift(b, -1), boxdown: (d, b) => shift(b, 1),
  feed: async (d, b) => { b.disabled = true; try { const { url } = await api('calendar', { side: d.side }); await reload(); openDialog('feed', { side: d.side, url }); } catch (e) { $('#de').textContent = e.message; b.disabled = false; } },
  feedoff: d => act('calendar', { side: d.side, off: true }, t('Ο σύνδεσμος έκλεισε.', 'The link is off.')),
  savecode: d => save('LiveSkill recovery code.txt', `LiveSkill\r\n${location.origin}/recover\r\n${me().login}\r\n\r\n${t('Κωδικός ανάκτησης', 'Recovery code')}: ${d.code}\r\n`, 'text/plain'),
  turn: () => { S.turn++; draw(true); }, per: d => { S.per = +d.v; draw(true); }, more: () => { S.more = true; draw(true); }, allrisks: () => { S.allrisks = true; draw(true); },
  unsend: d => act(`proofs/${d.id}/remove`, {}, t('Η απόδειξη διαγράφηκε.', 'The proof was deleted.')),
  dropgoal: d => { const g = D().goals.find(x => x.id === d.id); act(`goals/${d.id}/remove`, {}, null, { then: () => toast(t('Ο στόχος διαγράφηκε.', 'Goal deleted.'), gap(g.due) > 0 ? () => act('goals', { skill: g.s, level: g.n, due: g.due, how: g.how }, t('Ο στόχος επέστρεψε.', 'The goal is back.')) : null) }); },
  answer: (d, b) => {
    const p = D().proofs.find(x => x.id === d.id), fb = $(`#fb-${d.id}`).value.trim(), formal = S.side === 'co';
    if (fb.length < 3) { $(`#er-${d.id}`).textContent = formal ? t('Γράψτε μία γραμμή πρώτα, έστω «Πολύ καθαρή δουλειά».', 'Write one line first, even “Very clean work”.') : t('Γράψε μία γραμμή πρώτα, έστω «Πολύ καθαρή δουλειά».', 'Write one line first, even “Very clean work”.'); $(`#fb-${d.id}`).focus(); return; }
    b.id = 'go'; const w = person(p.who).name, s = L(skill(p.s).name);
    act(`proofs/${d.id}/answer`, { ok: !!d.ok, feedback: fb }, d.ok ? t(`${w}: «${s}», επίπεδο ${p.n}.`, `${w}: “${s}”, level ${p.n}.`) : t('Το σχόλιο στάλθηκε. Το βλέπει μόνο όποιος έστειλε την απόδειξη.', 'Your comment was sent. Only the sender sees it.'), { box: `#er-${d.id}` });
  },
  ask: d => { S.about = about(); say(answer(d.v)); }, copythread: d => copy(S.thread[d.v].a),
  polish: d => askLive(t('Γράψ’ το πιο φυσικά', 'Make it read better'), { mode: 'polish', text: S.thread[d.v].a }, 1),
  review: async () => {
    if (!canLive()) return go('/app/progress'); if (S.view !== 'coach') { S.thread = []; go('/app/coach'); await new Promise(ok => setTimeout(ok, 400)); }
    askLive(S.per === 7 ? t('Πώς με βοήθησε η δουλειά μου αυτή την εβδομάδα;', 'How did my work help me this week?') : t('Πώς με βοήθησε η δουλειά μου αυτόν τον μήνα;', 'How did my work help me this month?'), { mode: 'review', days: S.per });
  },
  aiyes: () => act('me', { aiOk: true }, S.view === 'ideas' ? t('Έγινε. Γράψε τι θέλεις και πάτα «Προτάσεις από AI».', 'Done. Write what you want and press “Suggest with AI”.') : t('Έγινε. Κάνε την πρώτη σου ερώτηση.', 'Done. Ask your first question.')),

  /* suggestions and the plan, on both sides */
  want: d => { typed(S.side, wantOf(S.side, +d.i)); suggestNow(S.side); }, within: d => { within(S.side, +d.v); draw(true); }, how: (d, b) => { $('#gh').value = nextHow($('#gs')?.value || b.dataset.s, +(radio('gl') || b.dataset.n)); $('#gh').focus(); },
  notfit: d => { const x = S.shown[S.side].skills[+d.i], name = x.id ? skill(x.id).name[0] : [x.name].flat()[0]; act('suggest/fit', { side: S.side, no: name }, null, { then: () => toast(t('Δεν θα προταθεί ξανά.', 'It won’t be suggested again.'), () => DO.fitback({ v: name })) }); }, fitback: d => act('suggest/fit', { side: S.side, back: d.v }, t('Μπορεί να προταθεί ξανά.', 'It can be suggested again.')),
  cleartips: () => { const ai = !!S.shown[S.side]?.ai, side = S.side; forgetTips(side); if (ai) api('suggest/clear', { side }).catch(fail); draw(true); },
  addstep: d => addSteps(planned(S.side, +d.i)), addsteps: () => addSteps(planned(S.side)),
  dropstep: d => { const x = D().steps.find(s => s.id === d.id); act(`steps/${d.id}/remove`, {}, null, { then: () => x.wish ? toast(t('Η πρόταση αφαιρέθηκε.', 'The suggestion was removed.')) : toast(t('Το βήμα διαγράφηκε.', 'The step was deleted.'), () => act('steps', { side: x.side, steps: [{ text: x.text, due: x.due, skill: x.s, course: x.course }] }, t('Το βήμα επέστρεψε.', 'The step is back.'))) }); },
  wish: d => { const name = L(S.shown.me.skills[+d.i].name); act('wish', { name }, t('Στάλθηκε στον εργοδότη, με το όνομά σου.', 'Sent to your employer, with your name.'), { then: () => { (S.wished ??= new Set()).add(flat(name)); draw(true); } }); },
  addskill: d => { const x = S.shown.co.skills[+d.i]; bringSkill(newSkill(L(x.name), L(x.good))); }, addwish: d => bringSkill(newSkill(D().steps.find(s => s.id === d.id).wish)),
  forget: async () => { await act('coach/clear', {}); S.thread = []; S.past = 0; draw(true); toast(t('Η συνομιλία διαγράφηκε.', 'The conversation was deleted.')); },
  record: () => { save(`LiveSkill ${cleanName(me().name)}.html`, file(t('Αρχείο δεξιοτήτων', 'Skills record'), [paper(person(mine()))]), 'text/html'); },
  unbadge: d => act(`badges/${d.id}/remove`, {}, t('Το σήμα αποσύρθηκε. Ο σύνδεσμος δεν ανοίγει πια.', 'The badge was withdrawn. Its link no longer opens.')),
  rebadge: d => act('badges', { skill: d.s, person: me().name }, null, { keep: true, then: () => openDialog('badge', { s: d.s }) }),
  certoff: d => act(`certs/${d.id}/remove`, {}, S.side === 'co' ? t('Το πιστοποιητικό αφαιρέθηκε.', 'The certificate was removed.') : t('Το πιστοποιητικό αφαιρέθηκε.', 'The certificate was removed.')),
  activate: d => act('admin/activate', { id: d.id, on: d.on === '1' }, d.on === '1' ? t('Η εταιρεία ενεργοποιήθηκε.', 'The company is active.') : t('Η εταιρεία περιμένει ξανά.', 'The company is waiting again.'), { then: () => { S.admin = null; draw(true); } }),
  joinas: async () => { try { await api('join', { token: S.invite.token, asMe: true }); location.href = '/app'; } catch (e) { $('#ge2').textContent = e.message; } },

  /* company */
  nudge: d => act(`proofs/${d.id}/nudge`, {}, t('Η υπενθύμιση στάλθηκε.', 'The reminder was sent.')),
  fill: () => { S.fill = {}; go('/app/team'); }, endfill: () => { S.fill = null; draw(); },
  cycle: (d, b) => {
    const start = D().start[d.who]?.[d.s] ?? null, f = S.fill[d.who] ??= {}, now = d.s in f ? f[d.s] : start, next = now === null ? 0 : now === 3 ? null : now + 1;
    if (next === start) { delete f[d.s]; if (!Object.keys(f).length) delete S.fill[d.who]; } else f[d.s] = next;
    b.className = next === null ? 'no' : 'v' + next; b.textContent = next ?? '–'; b.setAttribute('aria-label', b.getAttribute('aria-label').replace(/: [^:]*$/, `: ${next ?? t('κενό', 'blank')}`)); const box = document.createElement('div'); box.innerHTML = fillBar(); $('#fillcount').textContent = box.querySelector('#fillcount').textContent;
  },
  savefill: async (d, b) => {
    const list = Object.entries(S.fill); b.disabled = true;
    try { for (const [id, levels] of list) { await api(`people/${id}/levels`, { levels }); delete S.fill[id]; } S.fill = null; await reload(); draw(); toast(t('Τα επίπεδα αποθηκεύτηκαν.', 'The levels were saved.')); } catch (e) { b.disabled = false; toast(e.message); }
  },
  dropteam: d => act(`team-goals/${d.id}/remove`, {}, t('Ο ομαδικός στόχος διαγράφηκε.', 'The team goal was deleted.')),
  vouch: async (d, b) => { b.disabled = true; try { openDialog('outside', { id: d.id, url: (await api(`proofs/${d.id}/vouch`, {})).url }); } catch (e) { b.disabled = false; $('#de').textContent = e.message; } },
  menu: () => { const n = $('#nav'), on = n.classList.toggle('all'); $('#allnav').setAttribute('aria-expanded', on); },
  libmore: libMore, libask: (d, b) => libAsk(b), libback: libBack, looksector: () => lookSector(redraw), nolook: () => { keepLook({}); draw(true); }, lookskill: (d, b) => lookSkill(b, b.form?.dataset.id), ownskill: () => { const name = $('#lq')?.value.trim() || ''; openDialog('ownskill', { name, picks: $('#lq') ? libPicked() : [] }); },
  dropskill: d => act(`skills/${d.id}/remove`, {}, null, { then: () => toast(t('Η δεξιότητα αφαιρέθηκε.', 'Skill removed.'), () => DO.backskill(d)) }), backskill: d => act(`skills/${d.id}/restore`, {}, t('Η δεξιότητα επέστρεψε.', 'The skill is back.')),
  erase: d => act(`people/${d.id}/delete`, {}, t('Διαγράφηκε από τη λίστα.', 'Removed from the list.')), back: d => act(`people/${d.id}/back`, {}, t('Επέστρεψε στην ομάδα.', 'Back in the team.')),
  invite: d => act(`people/${d.id}/invite`, {}, null, { then: r => openDialog('invite', { id: d.id, url: r.url }) }),
  invitemail: d => act(`people/${d.id}/invite`, { mail: true }, r => t(`Η πρόσκληση πήγε στο ${r.sent}. Ο προηγούμενος σύνδεσμος ισχύει ακόμη.`, `The invitation went to ${r.sent}. The earlier link still works.`)),
  inviteall: async (d, b) => {
    const list = team().filter(p => !p.joined && p.id !== mine()), out = []; let mailed = 0; b.disabled = true;
    try { for (const [i, p] of list.entries()) { b.textContent = `${i + 1}/${list.length}`; const mail = D().on.mail && me().verified && p.email?.includes('@'), r = await api(`people/${p.id}/invite`, { mail }); if (mail) mailed++; else out.push(`${p.name}: ${r.url}`); } } catch (e) { toast(e.message); }
    await reload(); draw(true); if (mailed) toast(t(`${many(mailed, 'πρόσκληση στάλθηκε', 'προσκλήσεις στάλθηκαν')} με email.`, `${many(mailed, 'invitation', 'invitations')} sent by email.`)); if (out.length) openDialog('links', { text: out.join('\n') });
  },
  disconnect: d => act('integrations/remove', { kind: d.v }, t('Αποσυνδέθηκε.', 'Disconnected.')),
  audit: d => { const who = d.v === 'all' ? team() : [person($('#aud').value)]; save(d.v === 'all' ? t('LiveSkill φάκελος ομάδας.html', 'LiveSkill team audit file.html') : `LiveSkill ${cleanName(who[0].name)}.html`, file(t('Φάκελος ελέγχου', 'Audit file'), who.map(paper)), 'text/html'); },
  csv: () => save(t('LiveSkill δεξιότητες.csv', 'LiveSkill skills.csv'), csv(), 'text/csv;charset=utf-8'),
  history: async () => { try { S.hist = await api('history'); $('#hist').innerHTML = history(); } catch (e) { fail(e); } },
};
document.addEventListener('keydown', e => { const m = e.key === 'Escape' && $('.bell[open]'); if (m) { m.open = false; m.querySelector('summary').focus(); } });
document.addEventListener('click', e => {
  const menu = $('.bell[open]'); if (menu && !e.target.closest('.bell summary')) menu.open = false;
  const b = e.target.closest('[data-do]'); if (b) { e.preventDefault(); DO[b.dataset.do]?.(b.dataset, b); return; }
  if (e.target === $('#dlg')) return leaveDialog();
  const a = e.target.closest('a[href^="/"]'); if (!a || a.target || a.hasAttribute('download') || a.hasAttribute('data-out') || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
  const p = a.getAttribute('href'), first = p.split(/[/?]/)[1]; if ((first === 'app' && S.D) || GATE[first]) { e.preventDefault(); closeDialog(); if (!toast.undo) $('#toast').classList.remove('on'); go(p); }
});
$('#dlg').addEventListener('cancel', e => { if (S.typed && !S.warned) { e.preventDefault(); leaveDialog(); } });
$('#dlg').addEventListener('input', () => { if (S.open?.name !== 'find' && S.open?.name !== 'library') S.typed = true; });
$('#dlg').addEventListener('close', () => { S.open = null; });
/* keep what was typed on a sign-in page when the language changes */
function keepForm(work) { const v = $$('#view form input, #view form select').map(x => [x.id, x.value, x.checked]); work(); for (const [id, value, on] of v) { const x = id && document.getElementById(id); if (x && !x.readOnly) { x.value = value; x.checked = on; } } if ($('#type')) $('#ready').innerHTML = ready(sectorSeen('type')); }

document.addEventListener('change', async e => {
  const x = e.target;
  if (x.name === 'pk') proofKind(); if (x.id === 'ps' || x.name === 'pl') proofLevel(); if (x.id === 'gs' && x.value !== 'more') goalHint(); if (x.id === 'ts' || x.name === 'tl') teamHint();
  if (x.name === 'how') { $('#one').hidden = x.value !== 'one'; $('#many').hidden = x.value === 'one'; }
  if (x.id === 'type') { S.type = x.value; $('#ready').innerHTML = ready(sectorSeen('type')); if (x.value === 'other') $('#type-own').focus(); }
  if (x.id === 'gs' && x.value === 'more') { openDialog('askskill', {}); return; }
  if (x.id === 'about') S.about = x.value;
  if (x.id === 'as') { await act('switch', { member: x.value }); go('/app'); }
  if (x.id === 'aud') { S.audit = x.value; draw(true); }
  if (x.id === 'sumwho') go(`/app/summary?member=${x.value}`); if (x.id === 'sumper') { const [from, to] = x.value.split(' '); S.sum = { member: S.sum.member, from, to }; draw(true); }
  if (x.id === 'ty') { sectorSeen('ty'); if (x.value === 'other') $('#ty-own').focus(); else saveSector(); }
  if (x.name === 'lang') { if (x.value !== S.lang) DO.lang(); }
  if (x.dataset.pref === 'ai') act('me', { aiOk: x.checked }, x.checked ? t('Οι απαντήσεις AI άνοιξαν.', 'AI answers are on.') : t('Οι απαντήσεις AI έκλεισαν.', 'AI answers are off.')); else if (x.dataset.pref) act('me', { prefs: { [x.dataset.pref]: x.checked } }, t('Αποθηκεύτηκε.', 'Saved.'));
  if (x.dataset.co) act('company', { [x.dataset.co]: x.checked }, t('Αποθηκεύτηκε.', 'Saved.'));
  if (x.id === 'phone') phone(x); if (x.dataset.step) tick(x);
  if (x.id === 'pf' && x.files[0]) {
    const f = x.files[0]; $('#de').textContent = '';
    if (f.type === 'application/pdf' || /\.pdf$/i.test(f.name)) { if (f.size > 8e6) { $('#de').textContent = t('Το PDF είναι πάνω από 8 MB.', 'The PDF is over 8 MB.'); return; } shot.file = f; $('#pv').innerHTML = `<span class="doc">${icon('file')}${esc(f.name)}</span>`; return; }
    try { shot.file = await shrink(f); $('#pv').innerHTML = `<img class="pic" src="${URL.createObjectURL(shot.file)}" alt="${t('Η φωτογραφία που διάλεξες', 'The photo you chose')}">`; } catch { shot.file = null; $('#pv').innerHTML = ''; $('#de').textContent = t('Αυτή η εικόνα δεν ανοίγει. Δοκίμασε JPG ή PNG.', 'This picture won’t open. Try JPG or PNG.'); }
  }
  if (x.id === 'impfile' && x.files[0]) bringIn(x.files[0]);
  if (x.dataset.map) { const [i, j] = x.dataset.map.split(' ').map(Number); change(i, j, x.value); draw(true); }
  if (x.dataset.head) { heading(+x.dataset.head, +x.value); draw(true); } if (x.dataset.sheet) { S.imp.sheets[+x.dataset.sheet].on = x.checked; S.imp.ask = true; draw(true); }
  if (x.dataset.imp) { S.imp.off[x.checked ? 'delete' : 'add'](x.dataset.imp); draw(true); }
  if (x.name === 'of' || x.id === 'otidy') tickLook(); if (x.name === 'lib') libPick(x);
  if (x.dataset.edit) { const s = skill(x.dataset.id), need = x.dataset.edit === 'need', v = need ? Math.min(20, Math.max(1, Math.round(+x.value) || s.need)) : x.value.trim(); if (v && v !== (need ? s.need : L(s.name))) act(`skills/${s.id}`, { [x.dataset.edit]: v }, need || s.name[0] === s.name[1] ? t('Η λίστα άλλαξε.', 'The list changed.') : null, need || s.name[0] === s.name[1] ? {} : { then: () => toast(t(`Το ελληνικό όνομα άλλαξε. Στα αγγλικά λέγεται ακόμη: ${s.name[1]}.`, `The English name changed. In Greek it is still: ${s.name[0]}.`), () => openDialog('skill', { id: s.id }), t('Αλλαγή', 'Change')) }); else draw(true); }
});
/* ---------- suggestions ---------- */
async function suggestNow(side) { const page = side === 'co' ? 'advice' : 'ideas'; if (S.view !== page) go('/app/' + page); await askNow(side, () => { if (S.view === page) draw(true); }); showFound(); }
function addSteps(list) { if (list.length) act('steps', { side: S.side, steps: list }, r => r.added === 1 ? t('Μπήκε στο πλάνο.', 'Added to the plan.') : t(`Μπήκαν στο πλάνο: ${r.added}.`, `Added to the plan: ${r.added}.`)); }
const saveSector = () => { keepLook({}); return act('company', sectorOf('ty'), t('Ο κλάδος άλλαξε. Ό,τι έχει ήδη χρησιμοποιηθεί έμεινε στη λίστα.', 'The sector changed. Everything already in use stayed on the list.')); };
const redraw = () => { if (S.view === 'skill-list') draw(true); };
/* one of ours goes straight in. Anything else first gets its proof, safety rule and practice */
const bringSkill = x => x.ready ? addSkill(x) : openDialog('ownskill', x);
const addSkill = x => act('skills', x, null, { then: () => toast(t('Προστέθηκε στη λίστα. Βάλτε και ποιος την κάνει σήμερα.', 'Added to the list. Enter who does it today as well.'), () => DO.fill(), t('Συμπλήρωση', 'Fill in')) });
function tick(box) {
  const x = D().steps.find(s => s.id === box.dataset.step), done = box.checked;
  act(`steps/${x.id}`, { done }, null, { then: () => !done ? toast(t('Το βήμα είναι πάλι ανοιχτό.', 'The step is open again.')) : x.side === 'me' && x.s && !skill(x.s).off ? toast(t('Έγινε. Έχεις κάτι να στείλεις ως απόδειξη;', 'Done. Do you have something to send as proof?'), () => openDialog('proof', { s: x.s }), t('Στείλε απόδειξη', 'Send proof')) : toast(t('Έγινε.', 'Done.'), () => act(`steps/${x.id}`, { done: false })) });
}

/* a spreadsheet, chosen or dropped */
async function bringIn(f) { const p = takeFile(f); draw(); await p; if (S.view === 'import') draw(); }
for (const kind of ['dragover', 'dragleave', 'drop']) document.addEventListener(kind, e => {
  if (S.view !== 'import' || !$('#drop')) return; e.preventDefault(); const on = kind === 'dragover' && !!e.target.closest?.('#drop, #view'); $('#drop').classList.toggle('over', on); if (kind === 'drop' && e.dataTransfer?.files[0]) bringIn(e.dataTransfer.files[0]);
});
const linkName = u => { try { const x = new URL(u.trim()), g = x.pathname.match(/\/(pull|issues)\/(\d+)/), j = x.pathname.match(/\/browse\/([A-Z][A-Z0-9_]*-\d+)/i) || x.search.match(/selectedIssue=([A-Z][A-Z0-9_]*-\d+)/i); return !/^https?:$/.test(x.protocol) ? '' : /(^|\.)github\.com$/.test(x.hostname) && g ? `GitHub, ${g[1] === 'pull' ? 'PR' : 'issue'} ${g[2]}` : j ? `Jira, ${j[1].toUpperCase()}` : x.hostname; } catch { return ''; } };
document.addEventListener('input', e => { if (e.target.id === 'wt') typed(e.target.form.dataset.side, e.target.value); if (e.target.id === 'fq') found(e.target.value); if (e.target.id === 'whoq') { const q = flat(e.target.value).trim(); let any = 0; for (const x of $$('#view [data-find]')) { x.hidden = !!q && !x.dataset.find.includes(q); any += !x.hidden; } $('#whonone').hidden = !!any; } if (e.target.id === 'lq') sift(e.target.value); if (['new', 'aq'].includes(e.target.id)) fillNames(e.target); if (e.target.id === 'ty-own') sectorSeen('ty'); if (e.target.id === 'type-own') $('#ready').innerHTML = ready(sectorSeen('type')); if (e.target.id === 'pu') { const n = linkName(e.target.value); $('#pw').textContent = n ? `${t('Αναγνωρίστηκε', 'Recognised')}: ${n}` : $('#pw').dataset.hint; } });

/* ---------- forms ---------- */
const val = id => $('#' + id)?.value.trim() ?? '';
/* A pasted list. Excel gives tabs; people type commas or semicolons. An email or a phone may be in any column. */
export function parsePeople(text) {
  return text.split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(l => {
    const c = l.split(l.includes('\t') ? '\t' : l.includes(';') ? ';' : ',').map(x => x.trim()).filter(Boolean), i = c.findIndex(x => /@/.test(x) || /^\+?[\d\s().-]{8,}$/.test(x)), email = i > 0 ? c.splice(i, 1)[0] : '';
    return { name: c[0], title: c[1] || '', email };
  });
}
/* the gates: sign in, sign up and the rest leave this page when they are done */
async function gate(path, data, done) { const b = $('#go'); b.disabled = true; $('#ge1').textContent = ''; try { const r = await api(path, data); await done(r); } catch (e) { $('#ge1').textContent = e.message; b.disabled = false; $('#ge1').scrollIntoView({ block: 'nearest' }); } }
const next = () => { const n = new URLSearchParams(location.search).get('next') || ''; return /^\/(app|join|link)(\/|$|\?)/.test(n) ? n : '/app'; };
/* moving a box on the "arrange" window: with the arrows, or by dragging its handle */
function shift(b, by) {
  const li = b.closest('li'), lists = $$('#fboxes .order'), next = by < 0 ? li.previousElementSibling : li.nextElementSibling;
  if (next) next[by < 0 ? 'before' : 'after'](li); else { const to = lists[lists.indexOf(li.parentElement) + by]; if (!to) return; to[by < 0 ? 'append' : 'prepend'](li); }
  b.focus();
}
document.addEventListener('pointerdown', e => {
  const grip = e.target.closest?.('.grip'); if (!grip || e.button) return; e.preventDefault(); const li = grip.closest('li'); li.classList.add('held');
  const move = m => {
    const el = document.elementFromPoint(m.clientX, m.clientY), over = el?.closest('.order li'), list = el?.closest('.order');
    if (over && over !== li) { const r = over.getBoundingClientRect(); over[m.clientY < r.top + r.height / 2 ? 'before' : 'after'](li); } else if (!over && list && !list.contains(li)) list.append(li);
  }, stop = () => { li.classList.remove('held'); removeEventListener('pointermove', move); removeEventListener('pointerup', stop); removeEventListener('pointercancel', stop); };
  addEventListener('pointermove', move); addEventListener('pointerup', stop); addEventListener('pointercancel', stop);
});
document.addEventListener('keydown', e => { if (e.target.matches?.('textarea#wt') && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (!$('#wgo').disabled) e.target.form.requestSubmit(); } });
document.addEventListener('keydown', e => { if (e.target.id === 'fq' && e.key === 'Enter') { e.preventDefault(); $('#fr a, #fr button')?.click(); } });
document.addEventListener('keydown', e => { if ((e.key === '/' || (e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey))) && S.D?.co && !$('#dlg').open && !GATE[parts()[0]] && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) { e.preventDefault(); openDialog('find'); } });
const FORM = {
  frecover: () => gate('recover', { login: val('login'), code: val('code'), password: $('#password').value }, () => { location.href = '/app'; }),
  frecovery: async () => { const b = $('#go'); b.disabled = true; try { const { code } = await api('recovery', { password: $('#rpw').value }); await reload(); draw(true); openDialog('recovery', { code }); } catch (e) { $('#de').textContent = e.message; b.disabled = false; } },
  flogin: () => gate('login', { login: val('login'), password: $('#password').value }, () => { location.href = next(); }),
  fsignup: f => gate(f.dataset.more ? 'companies' : 'signup', { company: val('company'), ...sectorOf('type'), name: val('name'), title: val('title'), login: val('login'), password: $('#password')?.value, agree: $('#ok1')?.checked, code: val('code'), lang: S.lang }, () => { location.href = '/app/home'; }),
  finvite: f => { const m = f.querySelector('input').value.trim().match(/\/join\/([\w-]{20,})/); if (m) go(`/join/${m[1]}`); else $('#ge3').textContent = t('Αυτό δεν μοιάζει με πρόσκληση. Ο σύνδεσμος έχει μέσα του τη λέξη «join».', 'This does not look like an invitation. The link has the word “join” in it.'); },
  factivate: () => act('activate', { code: val('acode') }, t('Η εταιρεία σας ενεργοποιήθηκε. Προσθέστε τα άτομα.', 'Your company is active. Add your people.')),
  flevels: f => { const levels = {}; for (const x of $$('#flevels input:checked')) if (x.value !== x.dataset.was) levels[x.name.slice(2)] = x.value === '' ? null : +x.value; if (!Object.keys(levels).length) return closeDialog(); act(`people/${f.dataset.id}/levels`, { levels }, t('Τα επίπεδα αποθηκεύτηκαν.', 'The levels were saved.')); },
  fboxes: () => { const col = k => $$(`#fboxes [data-col=${k}] li`).map(x => x.dataset.id); act('me', { boxes: { side: S.side, main: col('main'), aside: col('aside'), off: $$('#fboxes input:not(:checked)').map(x => x.value) } }); },
  fforgot: () => gate('forgot', { login: val('login') }, () => { $('#fforgot').innerHTML = `<p class="mine">${t('Αν υπάρχει λογαριασμός με αυτό το email, ο σύνδεσμος είναι ήδη καθ’ οδόν. Κοιτάξτε και στα ανεπιθύμητα.', 'If there is an account with this email, the link is on its way. Check your spam folder too.')}</p>`; }),
  freset: () => gate('reset', { token: parts()[1], password: $('#password').value }, () => { location.href = '/app'; }),
  fjoin: () => gate('join', { token: S.invite.token, name: val('name'), login: val('login'), password: $('#password').value, agree: $('#ok1').checked, lang: S.lang }, () => { location.href = '/app/today'; }),
  flink: () => gate('link', { token: S.link.token }, () => { $('#view').innerHTML = `<div class="gate"><h1>${t('Έτοιμο', 'Done')}</h1><p>${t('Γύρνα στο μήνυμά σου και πάτα ξανά «Send to LiveSkill».', 'Go back to your message and press “Send to LiveSkill” again.')}</p><div><a class="btn" href="/app" data-out>${t('Στη σελίδα σου', 'To your page')}</a></div></div>`; }),

  fproof: async () => {
    const k = radio('pk'), b = $('#go'), link = val('pu'); $('#de').textContent = '';
    if (link && !linkName(link)) { $('#de').textContent = t('Ο σύνδεσμος δεν μοιάζει σωστός. Πρέπει να αρχίζει με https://', 'The link doesn’t look right. It should start with https://'); return; }
    const ask = $('#pb')?.value || '', alone = !$('#pb'), data = { skill: $('#ps').value, kind: k, level: +radio('pl'), note: val('pn'), link, ask: ask || null };
    if (shot.file) { b.disabled = true; try { data.file = (await api('files', shot.file, { 'Content-Type': shot.file.type || 'application/octet-stream', 'X-Name': encodeURIComponent(shot.file.name) })).id; } catch (e) { $('#de').textContent = e.message; b.disabled = false; return; } b.disabled = false; }
    if (alone) return act('proofs', data, t('Στάλθηκε. Θα περιμένει μέχρι να μπορεί κάποιος να την επιβεβαιώσει.', 'Sent. It waits until someone can confirm it.'), { then: r => { if (r?.id && !D().co.sandbox) openDialog('outside', { id: r.id }); } });
    act('proofs', data, ask ? dot(t(`Στάλθηκε. Τη βλέπει μόνο: ${person(ask).name}`, `Sent. Seen only by ${person(ask).name}`)) : t('Στάλθηκε. Τη βλέπουν μόνο όσοι μπορούν να την επιβεβαιώσουν.', 'Sent. Only those who can confirm it see it.'));
  },
  fgoal: f => f.dataset.id ? act(`goals/${f.dataset.id}`, { due: val('gd'), how: val('gh') }, t('Ο στόχος άλλαξε.', 'The goal changed.')) : act('goals', { skill: $('#gs').value, level: +radio('gl'), due: val('gd'), how: val('gh') }, above().length ? t('Ο στόχος μπήκε. Τον βλέπουν και όσοι είναι πάνω από εσένα.', 'Goal set. The people above you see it too.') : t('Ο στόχος μπήκε.', 'Goal set.')),
  ffit: f => { const about = val('fa'); $('#fit').open = false; act('suggest/fit', { side: f.dataset.side, about }, t('Αποθηκεύτηκε. Οι επόμενες προτάσεις θα το λάβουν υπόψη.', 'Saved. The next suggestions will take it into account.')); },
  fideas: f => { typed(f.dataset.side, val('wt')); suggestNow(f.dataset.side); },
  fstep: f => { const text = val('sx'); if (text.length < 3) { $('#serr').textContent = f.dataset.side === 'co' ? t('Γράψτε τι θα γίνει.', 'Write what will be done.') : t('Γράψε τι θα κάνεις.', 'Write what you will do.'); $('#sx').focus(); return; } act('steps', { side: f.dataset.side, steps: [{ text, due: val('sd') || null }] }, t('Μπήκε στο πλάνο.', 'Added to the plan.'), { button: '#sgo' }); },
  freask: f => act(`proofs/${f.dataset.id}/ask`, { member: $('#rm').value || null }, t('Το αίτημα στάλθηκε.', 'The request was sent.')),
  fvoid: f => act(`proofs/${f.dataset.id}/void`, { reason: val('vr') }, t('Η επιβεβαίωση ανακλήθηκε.', 'The confirmation was withdrawn.')),
  fcert: f => {
    if (f.dataset.renew && !val('ce')) { $('#de').textContent = t('Βάλτε τη νέα ημερομηνία.', 'Enter the new date.'); return; }
    const d = { issued: val('ci') || null, expires: val('ce') || null, ...(f.dataset.renew ? {} : { name: val('cn'), kept: val('ck') }), ...($('#cw') ? { member: $('#cw').value } : {}) };
    act(f.dataset.id ? `certs/${f.dataset.id}` : 'certs', d, t('Το πιστοποιητικό αποθηκεύτηκε.', 'The certificate was saved.'));
  },
  fbadge: f => act('badges', { skill: f.dataset.s, person: val('bn') }, null, { keep: true, then: () => openDialog('badge', { s: f.dataset.s }) }),
  fpeople: () => { const list = radio('how') === 'one' ? [{ name: val('an'), title: val('at'), email: val('ae') }] : parsePeople($('#al').value); for (const p of list) p.lead = $('#apl').value; if (!list.length) { $('#de').textContent = t('Γράψτε τουλάχιστον ένα άτομο.', 'Enter at least one person.'); return; } act('people', { people: list }, t(list.length === 1 ? 'Προστέθηκε 1 άτομο.' : `Προστέθηκαν ${list.length} άτομα.`, `${many(list.length, 'person', 'people')} added.`)); },
  fperson: f => act(`people/${f.dataset.id}`, { name: val('pn1'), title: val('pt1'), ...($('#pe1') ? { email: val('pe1') } : {}), ...($('#pm1') ? { manager: $('#pm1').checked } : {}), ...($('#ppl') ? { lead: $('#ppl').value } : {}) }, t('Αποθηκεύτηκε.', 'Saved.')),
  fleave: f => act(`people/${f.dataset.id}/leave`, {}, t('Έγινε. Το αρχείο μένει.', 'Done. The record stays.')),
  fteamgoal: () => act('team-goals', { skill: $('#ts').value, people: val('tp'), level: +radio('tl'), due: val('td') }, t('Ο ομαδικός στόχος μπήκε. Τον βλέπουν όλοι.', 'Team goal set. Everyone sees it.')),
  fskill: f => act(`skills/${f.dataset.id}`, skillValues(skill(f.dataset.id)), t('Η λίστα άλλαξε.', 'The list changed.')),
  fteams: () => act('teams', { app: val('ta'), tenant: val('tt'), secret: $('#tc').value }, t('Το Teams συνδέθηκε. Κατεβάστε τώρα την εφαρμογή του.', 'Teams is connected. Now download its app.')),
  fdeleteco: async () => { try { await api('company/delete', { name: val('dn'), password: $('#dp').value }); location.href = '/app'; } catch (e) { $('#de').textContent = e.message; } },
  fdeleteme: async () => { try { await api('me/delete', { password: $('#mp').value }); location.href = '/'; } catch (e) { $('#de').textContent = e.message; } },
  free: () => { const q = val('q'); if (!q) return; $('#q').value = ''; askLive(q, { q }); },
  fadd: () => { const v = val('new'), m = v && isOurs(v); if (m) addSkill({ ready: m.key, need: 2 }); else if (v) openDialog('ownskill', { name: v }); },
  fsector: () => { if (sectorOf('ty').sector.length < 3) { $('#tyerr').textContent = t('Γράψτε με τι ασχολείται η εταιρεία.', 'Write what the company does.'); return; } saveSector(); },
  fadapt: () => { const x = chosen(); if (!x.skills.length) { $('#oerr').textContent = t('Διαλέξτε τουλάχιστον μία.', 'Pick at least one.'); return; } act('skills/many', x, null, { button: '#ogo', then: () => { keepLook({}); draw(true); toast(t('Η λίστα προσαρμόστηκε. Βάλτε και ποιος κάνει τι σήμερα.', 'The list now fits your sector. Enter who does what today as well.'), () => DO.fill(), t('Συμπλήρωση', 'Fill in')); } }); },
  flib: () => { const keys = libPicked(); if (!keys.length) { $('#de').textContent = t('Διαλέξτε τουλάχιστον μία.', 'Pick at least one.'); return; } act('skills/many', { skills: keys }, r => t(`Προστέθηκαν στη λίστα: ${r.added}.`, `Added to the list: ${r.added}.`)); },
  fown: () => { const also = S.carry || []; act('skills', skillValues(), t('Προστέθηκε στη λίστα και στον πίνακα.', 'Added to the list and the team table.'), { then: () => { S.carry = []; if (also.length) act('skills/many', { skills: also }, r => t(`Προστέθηκαν στη λίστα: ${r.added + 1}.`, `Added to the list: ${r.added + 1}.`)); } }); },
  fask: () => { const name = val('aq'); act('wish', { name }, t('Στάλθηκε στον εργοδότη, με το όνομά σου.', 'Sent to your employer, with your name.')); },
  fname: () => act('me', { name: val('myname') }, t('Αποθηκεύτηκε.', 'Saved.')), fco: () => act('company', { name: val('coname') }, t('Αποθηκεύτηκε.', 'Saved.')),
  fpass: async () => { $('#passerr').textContent = ''; try { await api('password', { old: $('#pold')?.value || '', password: $('#pnew').value }); $('#pnew').value = ''; if ($('#pold')) $('#pold').value = ''; else { await reload(); draw(true); } toast(t('Ο κωδικός άλλαξε. Οι άλλες συσκευές αποσυνδέθηκαν.', 'Password changed. Your other devices were signed out.')); } catch (e) { $('#passerr').textContent = e.message; } },
};
document.addEventListener('submit', e => { if (e.target.dataset.plain !== undefined) return; e.preventDefault(); FORM[e.target.id]?.(e.target); });

/* ---------- notifications on this device ---------- */
const canPush = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
async function phoneBox() {
  const x = $('#phone'); if (!x) return; const hint = m => { $('#phonehint').textContent = m; };
  if (!canPush()) { x.disabled = true; hint(/iPhone|iPad/.test(navigator.userAgent) ? t('Στο iPhone: πάτα Κοινή χρήση, «Προσθήκη στην οθόνη Αφετηρίας», και άνοιξέ το από εκεί.', 'On iPhone: press Share, “Add to Home Screen”, and open it from there.') : t('Αυτός ο browser δεν υποστηρίζει ειδοποιήσεις.', 'This browser does not support notifications.')); return; }
  if (Notification.permission === 'denied') { x.disabled = true; hint(t('Τις έχεις κλείσει για αυτόν τον ιστότοπο. Άνοιξέ τες από τις ρυθμίσεις του browser.', 'You have blocked them for this website. Allow them in the browser’s settings.')); return; }
  const reg = await navigator.serviceWorker.getRegistration(); x.checked = !!(await reg?.pushManager.getSubscription());
}
async function phone(x) {
  try {
    const reg = await navigator.serviceWorker.register('/sw.js'); await navigator.serviceWorker.ready; const have = await reg.pushManager.getSubscription();
    if (!x.checked) { if (have) { await api('push/off', { endpoint: have.endpoint }); await have.unsubscribe(); } toast(t('Οι ειδοποιήσεις έκλεισαν σε αυτή τη συσκευή.', 'Notifications are off on this device.')); }
    else {
      if (await Notification.requestPermission() !== 'granted') { x.checked = false; return phoneBox(); }
      const { key } = await api('push'), raw = Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), sub = have || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: raw });
      await api('push', { endpoint: sub.endpoint }); toast(t('Οι ειδοποιήσεις άνοιξαν σε αυτή τη συσκευή.', 'Notifications are on for this device.'));
    }
    await reload(); draw(true);
  } catch (e) { x.checked = !x.checked; toast(e.status !== undefined ? e.message : t('Οι ειδοποιήσεις δεν άνοιξαν σε αυτόν τον browser.', 'Notifications could not be turned on in this browser.')); }
}

/* ---------- start ---------- */
(async () => {
  const want = new URLSearchParams(location.search).get('lang'), th = remember('theme'); if (th) document.documentElement.dataset.theme = th; if (want === 'el' || want === 'en') { S.lang = want; remember('lang', want); }
  try { const lang = S.lang; await reload(); if (GATE[parts()[0]] && (want === 'el' || want === 'en')) S.lang = lang; } catch (e) { if (e.code !== 'signin') { $('#view').innerHTML = `<div class="spin"><div class="stack" style="justify-items:center"><p>${esc(e.message)}</p><button type="button" class="btn" id="retry">${t('Δοκίμασε ξανά', 'Try again')}</button></div></div>`; $('#retry').onclick = () => location.reload(); return; } }
  if (S.D && ['login', 'forgot'].includes(parts()[0]) && !D().co?.sandbox) return location.replace(next());
  draw();
})();
