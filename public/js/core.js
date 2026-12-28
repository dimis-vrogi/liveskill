/* The small tools that every page uses: language, dates, talking to the server, and quick answers about the open company. */
import { LEVELS, MEANS, TYPES } from './content.js';
import { levelNames } from './levelnames.js';
import { esc, icon } from './art.js';
import { first, call, dot, flat, bare, contact } from './words.js';
export { esc, icon, first, call, dot, flat, bare, contact };

export const $ = (q, e = document) => e.querySelector(q);
export const $$ = (q, e = document) => [...e.querySelectorAll(q)];

/* What the page knows. D is the server's last answer; the rest is about the open page. */
export const S = { D: null, lang: remember('lang') || (document.documentElement.lang === 'en' ? 'en' : 'el'), view: '', per: 30, turn: 0, audit: null, about: null, thread: [], fill: false, open: null };
export function remember(k, v) { try { if (v === undefined) return localStorage.getItem('liveskill-' + k); localStorage.setItem('liveskill-' + k, v); } catch { /* private window: fine without */ } return null; }

/* ---------- language ---------- */
export const t = (el, en) => S.lang === 'el' ? el : en;
export const L = x => Array.isArray(x) ? x[S.lang === 'el' ? 0 : 1] : (x ?? '');
export const H = x => esc(L(x));
export const quote = x => t(`«${H(x)}»`, `“${H(x)}”`);
export const many = (n, one, more) => `${n} ${n === 1 ? one : more}`;

/* ---------- dates ---------- */
export const day0 = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
export const plus = n => { const d = day0(); d.setDate(d.getDate() + n); return d; };
export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const at = v => { if (v instanceof Date) return v; if (/^\d{4}-\d\d-\d\d$/.test(v)) { const [y, m, d] = v.split('-').map(Number); return new Date(y, m - 1, d); } const d = new Date(v); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
export const gap = v => Math.round((at(v) - day0()) / 864e5);
export const date = (v, year) => { const d = at(v); return d.toLocaleDateString(S.lang === 'el' ? 'el-GR' : 'en-GB', { day: 'numeric', month: 'short', ...(year || d.getFullYear() !== day0().getFullYear() ? { year: 'numeric' } : {}) }); };
export const ago = v => { const n = -gap(v); return n <= 0 ? t('σήμερα', 'today') : n === 1 ? t('χθες', 'yesterday') : t(`πριν από ${n} ημέρες`, `${n} days ago`); };

/* ---------- the server ---------- */
export class Fail extends Error { constructor(status, text, code) { super(L(text)); this.status = status; this.code = code; } }
const LOST = ['Δεν υπάρχει σύνδεση. Ό,τι έγραψες είναι ακόμη εδώ, δοκίμασε ξανά.', 'No connection. What you wrote is still here, try again.'];
export async function api(path, data, raw) {
  let r; try { r = await fetch('/api/' + path, data === undefined ? { headers: { Accept: 'application/json' } } : { method: 'POST', headers: raw || { 'Content-Type': 'application/json' }, body: raw ? data : JSON.stringify(data) }); } catch { throw new Fail(0, LOST, 'lost'); }
  const x = await r.json().catch(() => null);
  if (!r.ok) throw new Fail(r.status, x?.text || (r.status >= 500 ? ['Κάτι πήγε στραβά σε εμάς. Δοκίμασε ξανά σε λίγο.', 'Something went wrong on our side. Try again shortly.'] : LOST), x?.code);
  return x;
}

/* ---------- questions about the open company ---------- */
export const D = () => S.D;
export const me = () => S.D.me;
export const mine = () => S.D.me.member;
export const type = () => TYPES[S.D.co.type];
export const usualCerts = () => S.D.co.certs?.length ? S.D.co.certs : type().certs;
export const skills = () => S.D.skills.filter(s => !s.off);
export const skill = id => S.D.skills.find(s => s.id === id) || { id, name: ['Παλιά δεξιότητα', 'Old skill'], good: ['', ''], need: 1, off: true };
/* the hierarchy: people carry rel, which is me, below, above (only a name) or guest (somebody whose proof I was asked about) */
export const team = () => S.D.people.filter(p => !p.gone && (p.rel === 'me' || p.rel === 'below'));
export const staff = () => S.D.people.filter(p => !p.gone && p.rel === 'below');
export const under = id => S.D.people.some(p => p.id === id && p.rel === 'below');
export const boss = () => S.D.me.manager, leads = () => S.D.me.leads;      /* the employer (or full access), and anyone with people below */
export const above = () => { const all = S.D.people.filter(p => p.rel === 'above'), out = []; let at = S.D.people.find(p => p.rel === 'me')?.lead; while (at) { const p = all.find(x => x.id === at); if (!p || out.includes(p)) break; out.push(p); at = p.lead; } return [...out, ...all.filter(p => !out.includes(p))]; };
/* the people below, as a tree in one list: each with how deep it is and how many are under it */
export function tree(root = S.D.me.member) {
  const all = staff(), out = [], add = (id, d) => { for (const p of all.filter(x => x.lead === id)) { const row = { p, d, n: 0 }; out.push(row); const was = out.length; add(p.id, d + 1); row.n = out.length - was; } };
  add(root, 0); if (root === S.D.me.member) for (const p of all) if (!out.some(x => x.p === p) && !all.some(x => x.id === p.lead)) { const row = { p, d: 0, n: 0 }; out.push(row); const was = out.length; add(p.id, 1); row.n = out.length - was; } return out;
}
export const person = id => S.D.people.find(p => p.id === id) || { id, name: '–', title: '' };
export const lvl = (p, s) => S.D.lev[p]?.[s] ?? null;
export const able = s => Object.entries(S.D.can[s] || {}).filter(([, n]) => n >= 2).map(([id]) => person(id));
export const masters = (s, n, not) => Object.entries(S.D.can[s] || {}).filter(([id, k]) => id !== not && k >= n).sort((a, b) => b[1] - a[1]).map(([id]) => person(id));
/* how many in the whole company have at least this level, without names. others: the same without me */
export const count = (s, n) => S.D.cover[s]?.[n - 1] || 0;
export const others = (s, n) => count(s, n) - ((lvl(mine(), s) ?? 0) >= n ? 1 : 0);
export const asked = id => { const p = person(id); return p.name === '–' ? t('έναν συνάδελφο που το κάνει ήδη', 'a colleague who already does it') : p.name; };
/* a company where nobody has entered who does what yet: it has no gaps to show, only nothing known */
export const fresh = () => !skills().some(s => s.tech && S.D.cover[s.id]);
export const risks = () => fresh() ? [] : skills().filter(s => s.tech && count(s.id, 2) < s.need);
/* what level n is called on this skill. Without a skill: the general name */
export const own = (n, s) => L(s ? levelNames(typeof s === 'string' ? skill(s) : s)[n] : LEVELS[n]);
export const means = n => S.side !== 'co' && S.lang === 'el' && MEANS[n][2] || L(MEANS[n]);      /* on the employee's own pages: το διδάσκεις */
export const goalState = g => g.reached ? 'done' : gap(g.due) < 0 ? 'late' : 'on';
export const goalsOf = p => S.D.goals.filter(g => g.who === p && !skill(g.s).off);
export const openGoals = p => goalsOf(p).filter(g => !g.reached);
export const mainGoal = p => openGoals(p).sort((a, b) => at(a.due) - at(b.due))[0];
export const proofsOf = p => S.D.proofs.filter(x => x.who === p && !skill(x.s).off);
export const forMe = () => S.D.me.gone ? [] : S.D.proofs.filter(p => p.state === 'wait' && p.who !== mine() && (p.ask === mine() || !p.ask));
export const left = c => c.expires ? gap(c.expires) : Infinity;
export const KINDS = { photo: ['Φωτογραφία', 'Photo'], file: ['Αρχείο', 'File'], link: ['Σύνδεσμος', 'Link'], chat: ['Μήνυμα', 'Message'], other: ['Άλλο', 'Other'] };
export const kind = k => H((type().kinds.find(x => x.id === k) || {}).name || KINDS[k] || KINDS.other);
export const what = p => kind(p.k) + (p.ref || p.note ? `: ${esc(p.ref || p.note)}` : '');

/* ---------- drawn parts ---------- */
export const lv = n => `<span class="lv v${n}">${n}</span>`;
export const track = (n, goal) => `<span class="bar3" role="img" aria-label="${t('Επίπεδο', 'Level')} ${n ?? 0}">${[1, 2, 3].map(i => `<i class="${i <= n ? 'v' + n : goal && i <= goal ? 'to' : ''}"></i>`).join('')}</span>`;
export const stairs = (n, goal) => `<ol class="stairs" aria-label="${t('Επίπεδο', 'Level')} ${n}${goal ? t(', στόχος ', ', goal ') + goal : ''}">${[1, 2, 3].map(i =>
  `<li class="${i <= n ? 'on' : i === goal ? 'to' : ''}" style="--h:${[0, 42, 66, 86][i]}%;--c:${['', '#c9ecf5', '#8fdcee', '#4ccfe6'][i]}"><b>${i}</b><span>${esc(means(i))}</span></li>`).join('')}</ol>`;
export const only = () => `<span class="tag">${icon('lock')}${t('Μόνο εσύ το βλέπεις', 'Only you see this')}</span>`;
export const both = () => above().length ? `<span class="tag">${icon('eye')}${t('Το βλέπουν και όσοι είναι πάνω από εσένα', 'The people above you see this too')}</span>` : only();
export const face = p => `<span class="face" aria-hidden="true">${esc((p.name || '?')[0])}</span>`;
/* on the company's pages a name opens that person's page */
export const named = p => S.side === 'co' && under(p.id) ? `<a class="name" href="/app/person/${p.id}">${esc(p.name)}</a>` : esc(p.name);
export const chip = (c, x) => `<span class="chip ${c}">${x}</span>`;
export const goalChip = g => ({ done: chip('', t('Επιτεύχθηκε', 'Reached')), late: chip('bad', t('Εκπρόθεσμος', 'Overdue')), on: chip('plain', t('Σε εξέλιξη', 'In progress')) })[goalState(g)];
export const daysLeft = c => { const n = left(c); return n === Infinity ? chip('plain', t('Χωρίς λήξη', 'No expiry')) : n < 0 ? chip('bad', c.renew ? t('Πέρασε η προθεσμία', 'Deadline passed') : t('Έληξε', 'Expired')) : n > 120 ? chip('plain', t('Ισχύει', 'Valid')) : chip(n <= 7 ? 'bad' : n <= 60 ? 'wait' : 'plain', n === 0 ? t('σήμερα', 'today') : n > 730 ? t(`σε ${Math.floor(n / 365)} χρόνια`, `in ${Math.floor(n / 365)} years`) : t(`σε ${many(n, 'ημέρα', 'ημέρες')}`, `in ${many(n, 'day', 'days')}`)); };
export const head = (h, p = '', extra = '') => `<div class="head"><div><h1>${h}</h1>${p ? `<p>${p}</p>` : ''}</div>${extra}</div>`;
export const btn = (label, does, attrs = '', cls = '', ic = '') => `<button type="button" class="btn ${cls}" data-do="${does}" ${attrs}>${ic ? icon(ic) : ''}${label}</button>`;

/* ---------- messages at the bottom ---------- */
export function toast(msg, undo, label) {
  const b = $('#toast'); toast.undo = undo; b.innerHTML = `<span>${esc(msg)}</span>${undo ? `<button data-do="undo">${label || t('Αναίρεση', 'Undo')}</button>` : ''}`;
  b.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => b.classList.remove('on'), 7000);
}
export function save(name, content, mime) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([content], { type: mime })); a.download = name.replace(/[\\/:*?"<>|]/g, ' '); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
