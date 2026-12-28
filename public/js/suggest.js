/* Suggestions without AI: which skills to build and what to do about them, worked out by plain rules.
   They read what someone wrote, the person's own record, and how many people can do each job. The AI answers in the same shape (src/suggest.js).
   Nothing here touches the page, so the tests can run it. Texts are ['ελληνικά', 'English']. */
import { TASKS, tasksFor, COURSES, TYPES, KINDS } from './content.js';
import { SECTORS } from './sectors.js';
import { EXTRA } from './extra.js';
import { flat, dot } from './words.js';

/* How people write about each skill: the beginnings of words, small, without accents, with σ at the end. A space at the end means the whole word. */
const WORDS = {
  p1: ['χρονοπρογρ', 'χρονοδιαγρ', 'προγραμμα ', 'προγραμματισμ', 'καθυστερ', 'primavera', 'ms project', 'schedul', 'planning', 'planner', 'delay', 'gantt'],
  p2: ['κοστ', 'προυπολογ', 'πιστοποιησ', 'πληρωμ', 'οικονομ', 'cost', 'budget', 'payment', 'cash'],
  p3: ['συμβασ', 'συμβατικ', 'απαιτησ', 'νομικ', 'fidic', 'contract', 'claim', 'legal'],
  p4: ['εργοταξ', 'επιβλεψ', 'επιβλεπ', 'οικοδομ', 'site', 'supervis'],
  p5: ['ποιοτ', 'επιθεωρ', 'iso ', 'quality', 'inspect', 'qa ', 'qc '],
  p6: ['ασφαλεια', 'ασφαλησ', 'ατυχημ', 'safety', 'accident', 'hse '],
  p7: ['μελετ', 'σχεδι', 'αρχιτεκτ', 'bim ', 'design', 'drawing', 'revit', 'autocad'],
  p8: ['κινδυν', 'ρισκ', 'αβεβαι', 'risk'],
  p9: ['εγγραφ', 'αρχειοθ', 'πρωτοκολλ', 'document', 'filing', 'transmittal'],
  p10: ['παραδοσ', 'παραλαβ', 'δοκιμ', 'handover', 'commission', 'snag', 'testing'],
  c1: ['καλωδ', 'cabl'], c2: ['πινακ', 'panel', 'switchboard'], c3: ['βλαβ', 'επισκευ', 'fault', 'repair'], c4: ['μετρησ', 'δοκιμ', 'measur', 'testing'],
  c5: ['κλιματ', 'ψυξ', 'ψυκτ', 'air con', 'aircon', 'cooling', 'hvac', 'refriger'], c6: ['υδραυλ', 'σωλην', 'plumb', 'pipe'], c7: ['σχεδι', 'drawing'],
  c8: ['υψοσ', 'υψουσ', 'σκαλωσ', 'height', 'ladder', 'scaffold'], c9: ['ανυψωτ', 'γεραν', 'κλαρκ', 'lift', 'crane', 'forklift'], c10: ['παραδοσ', 'handover'],
  d1: ['κωδικ', 'code', 'pull request'], d2: ['δοκιμ', 'test'], d3: ['σφαλμ', 'bug', 'debug'], d4: ['προδιαγρ', 'spec', 'requirement'], d5: ['εκδοσ', 'release', 'deploy'],
  d6: ['εκτιμησ', 'προθεσμ', 'estimat', 'deadline'], d7: ['ασφαλεια', 'gdpr', 'security', 'privacy'], d8: ['παρουσιασ', 'παρουσιαζ', 'present', 'demo '], d9: ['αναφορ', 'στοιχει', 'αναλυ', 'report', 'data', 'analy'], d10: ['υποστηριξ', 'εξυπηρετ', 'support', 'helpdesk'],
  s1: ['πρωτοβουλ', 'βελτιω', 'initiative', 'improve'], s2: ['επαγγελματισμ', 'συνεπ', 'professionalism', 'reliab'], s3: ['οργαν', 'χρονοσ', 'χρονου', 'χρονο ', 'προτεραιοτ', 'organis', 'organiz', 'time manag', 'priorit'],
  s4: ['επικοινων', 'συσκεψ', 'παρουσιασ', 'μιλαω', 'μιλω', 'communicat', 'meeting', 'present', 'speak'], s5: ['σχολι', 'κριτικ', 'feedback', 'criticism'], s6: ['προβλημ', 'λυσεισ', 'λυση ', 'problem', 'solution'],
};

/* Work that a company of each kind often takes on but that is not in its ready list */
export const MORE = {
  pm: [
    { key: 'x1', name: ['Συντονισμός BIM', 'BIM coordination'], good: ['Αναφορά συγκρούσεων που λύθηκαν', 'Clash report with the clashes resolved'], words: ['bim ', 'μοντελ', 'revit', 'navisworks'] },
    { key: 'x2', name: ['Απαιτήσεις και αλλαγές', 'Claims and variations'], good: ['Φάκελος αλλαγής με τον χρόνο και το κόστος της', 'Variation file with its time and cost'], words: ['απαιτησ', 'αλλαγ', 'claim', 'variation', 'change order'] },
    { key: 'x3', name: ['Σύνταξη προσφορών', 'Preparing tenders'], good: ['Προσφορά που κατατέθηκε', 'A tender that was submitted'], words: ['προσφορ', 'διαγωνισμ', 'δημοσι', 'tender', 'bid', 'public'] },
    { key: 'x4', name: ['Βιώσιμη κατασκευή (LEED, BREEAM)', 'Sustainable building (LEED, BREEAM)'], good: ['Τεκμηρίωση για ένα κριτήριο', 'Evidence for one credit'], words: ['leed', 'breeam', 'βιωσιμ', 'πρασιν', 'ενεργει', 'green', 'sustain', 'energy'] },
    { key: 'x5', name: ['Άδειες και υπηρεσίες', 'Permits and authorities'], good: ['Φάκελος αδειοδότησης που εγκρίθηκε', 'Permit file that was approved'], words: ['αδεια ', 'αδειεσ', 'αδειοδοτ', 'πολεοδομ', 'permit', 'authorit'] },
    { key: 'x6', name: ['Συντονισμός εγκαταστάσεων Η/Μ', 'MEP coordination'], good: ['Πρωτόκολλο δοκιμής με υπογραφές', 'Signed test record'], words: ['η/μ', 'μηχανολογ', 'εγκαταστασ', 'κλιματ', 'νοσοκομ', 'mep ', 'hvac', 'hospital'] },
  ],
  con: [
    { key: 'y1', name: ['Εγκατάσταση φωτοβολταϊκών', 'Solar panel installation'], good: ['Φωτογραφία της εγκατάστασης και μετρήσεις', 'Photo of the installation and readings'], words: ['φωτοβολτ', 'ηλιακ', 'solar', 'pv '] },
    { key: 'y2', name: ['Φορτιστές ηλεκτρικών οχημάτων', 'EV charging points'], good: ['Έντυπο δοκιμής του φορτιστή', 'Test form of the charger'], words: ['φορτιστ', 'φορτισ', 'οχηματ', 'charg', 'ev '] },
    { key: 'y3', name: ['Αντλίες θερμότητας', 'Heat pumps'], good: ['Δελτίο έναρξης λειτουργίας', 'Start-up sheet'], words: ['αντλι', 'θερμοτ', 'heat pump', 'heating'] },
    { key: 'y4', name: ['Προληπτική συντήρηση', 'Preventive maintenance'], good: ['Πρόγραμμα επισκέψεων που τηρήθηκε', 'A visit schedule that was kept'], words: ['συντηρησ', 'maintenance', 'service contract'] },
    { key: 'y5', name: ['Πυρανίχνευση', 'Fire detection'], good: ['Έντυπο ελέγχου του συστήματος', 'System check form'], words: ['πυρανιχν', 'πυρασφ', 'ξενοδοχ', 'fire', 'hotel'] },
    { key: 'y6', name: ['Αυτοματισμοί κτιρίων', 'Building automation'], good: ['Φωτογραφία και σενάρια που δοκιμάστηκαν', 'Photo and the scenarios that were tested'], words: ['αυτοματ', 'εξυπν', 'knx', 'automation', 'smart'] },
  ],
  soft: [
    { key: 'z1', name: ['Προσβασιμότητα', 'Accessibility'], good: ['Αναφορά ελέγχου με όσα διορθώθηκαν', 'Audit report with what was fixed'], words: ['προσβασιμ', 'δημοσι', 'accessib', 'wcag', 'public'] },
    { key: 'z2', name: ['Εργαλεία AI στη δουλειά', 'Working with AI tools'], good: ['Μια εργασία με τα βήματα και τον έλεγχό της', 'A task with its steps and how it was checked'], words: ['ai ', 'τεχνητη', 'copilot', 'chatgpt', 'claude'] },
    { key: 'z3', name: ['Υποδομές cloud', 'Cloud infrastructure'], good: ['Αλλαγή υποδομής με σχέδιο επιστροφής', 'Infrastructure change with a way back'], words: ['cloud', 'υποδομ', 'aws ', 'azure', 'εκδοσ', 'infrastructure', 'release'] },
    { key: 'z4', name: ['Σχεδιασμός διεπαφών', 'Interface design'], good: ['Πρωτότυπο που δοκίμασε ένας χρήστης', 'A prototype that a user tried'], words: ['διεπαφ', 'σχεδιασ', 'ux ', 'ui ', 'interface', 'design'] },
    { key: 'z5', name: ['Ταχύτητα εφαρμογής', 'Application speed'], good: ['Μέτρηση πριν και μετά', 'A measurement before and after'], words: ['ταχυτ', 'αργει', 'αργη', 'slow', 'speed', 'performance'] },
  ],
};
for (const [k, x] of Object.entries(SECTORS)) MORE[k] = x.more;
/* every ready skill of every sector, to pick from: [{ key, type, name, good, safe, words }] */
export const LIBRARY = KINDS.flatMap(type => [...MORE[type], ...EXTRA[type], ...TYPES[type].skills.map(s => ({ ...s, key: s.id }))].map(s => ({ ...s, type })));
export const moreOf = key => LIBRARY.find(x => x.key === key);
export const named = name => LIBRARY.find(x => x.name.some(n => flat(n) === flat(name)));

/* Search in the ready skills, best first: the name, then the words people use for it, then what a good proof is. type: their own sector comes first */
export function search(list, text, type) {
  const w = flat(text).split(/[^\p{L}\p{N}/]+/u).filter(Boolean), out = [], seen = new Set(); if (!w.length) return out;
  const stem = x => x.length > 5 ? x.slice(0, Math.max(5, x.length - 2)) : x;                 /* εκτυπώσεις finds εκτύπωση */
  for (const s of list) {
    const name = ` ${s.name.map(flat).join(' ')} `, first = s.name.some(n => flat(n).startsWith(w[0])), words = (s.words || WORDS[s.key] || []), good = ` ${s.good.map(flat).join(' ')} `; let score = 0;
    for (const q of w) { const n = name.includes(' ' + q) ? 6 : name.includes(' ' + stem(q)) ? 5 : words.some(x => x.trim().startsWith(q) || (x.trim().length > 2 && q.startsWith(x.trim()))) ? 3 : good.includes(' ' + stem(q)) ? 1 : 0; if (!n) { score = 0; break; } score += n; }
    if (score && !seen.has(flat(s.name[0]))) { seen.add(flat(s.name[0])); out.push([score + (first ? 2 : 0) + (s.type === type ? 2.5 : 0), s]); }
  }
  return out.sort((a, b) => b[0] - a[0]).map(x => x[1]);
}
/* What to show first in the library: what is often missing in their sector, then one of each topic in turn */
export function firstPicks(list, type) {
  const own = list.filter(s => s.type === type), more = own.filter(s => MORE[type].some(m => m.key === s.key)), topics = [more]; for (const s of own) if (s.topic !== undefined) (topics[s.topic + 1] ??= []).push(s);
  const out = [], rows = topics.filter(Boolean); for (let i = 0; rows.some(r => r[i]); i++) for (const r of rows) if (r[i]) out.push(r[i]); return out;
}

/* What people often want. The ones with say are offered as ready sentences under the field. leaving: somebody is about to go. */
export const WANTS = {
  pm: {
    me: [
      { say: ['Θέλω να γίνω διευθυντής έργου', 'I want to become a project manager'], words: ['διευθυντ', 'υπευθυνοσ εργου', 'project manager'], skills: ['p1', 'p3', 'p2', 's4', 'p8'] },
      { say: ['Θέλω να αναλάβω ένα εργοτάξιο', 'I want to run a site'], words: ['αναλαβ', 'εργοταξιαρχ', 'run a site', 'site manager'], skills: ['p4', 'p6', 'p5'] },
      { say: ['Θέλω να μάθω έλεγχο κόστους', 'I want to learn cost control'], words: ['κοστ', 'cost'], skills: ['p2', 'p3'] },
    ],
    co: [
      { say: ['Την άνοιξη ξεκινά έργο ξενοδοχείου', 'A hotel project starts in spring'], words: ['ξενοδοχ', 'hotel', 'resort'], skills: ['p10', 'p2', 'p1'], more: ['x6', 'x5'] },
      { say: ['Ο πελάτης ζητά BIM', 'The client asks for BIM'], words: ['bim '], skills: ['p7', 'p9'], more: ['x1'] },
      { say: ['Φεύγει ένας έμπειρος μηχανικός', 'An experienced engineer is leaving'], leaving: 1 },
      { words: ['δημοσι', 'διαγωνισμ', 'public', 'tender'], skills: ['p3', 'p9'], more: ['x3'] },
    ],
  },
  con: {
    me: [
      { say: ['Θέλω να γίνω εργοδηγός', 'I want to become a foreman'], words: ['εργοδηγ', 'foreman'], skills: ['c7', 'c10', 's3', 's4'] },
      { say: ['Θέλω να φτιάχνω πίνακες χωρίς βοήθεια', 'I want to wire panels on my own'], words: ['πινακ', 'panel'], skills: ['c2', 'c4', 'c3'] },
      { say: ['Θέλω να μάθω κλιματισμό', 'I want to learn air conditioning'], words: ['κλιματ', 'air con'], skills: ['c5', 'c3'] },
    ],
    co: [
      { say: ['Αναλαμβάνουμε συντήρηση ξενοδοχείου', 'We are taking on the maintenance of a hotel'], words: ['ξενοδοχ', 'συντηρησ', 'hotel', 'maintenance'], skills: ['c5', 'c6', 'c3'], more: ['y4', 'y5'] },
      { say: ['Θέλουμε να μπούμε στα φωτοβολταϊκά', 'We want to move into solar'], words: ['φωτοβολτ', 'solar'], skills: ['c4', 'c8'], more: ['y1'] },
      { say: ['Φεύγει ένας έμπειρος τεχνικός', 'An experienced technician is leaving'], leaving: 1 },
    ],
  },
  soft: {
    me: [
      { say: ['Θέλω να γίνω επικεφαλής ομάδας', 'I want to become a team lead'], words: ['επικεφαλ', 'team lead', 'tech lead'], skills: ['d1', 'd6', 's4', 's3'] },
      { say: ['Θέλω να παρουσιάζω σε πελάτες', 'I want to present to clients'], words: ['παρουσιαζ', 'παρουσιασ', 'present'], skills: ['d8', 's4'] },
      { say: ['Θέλω να γράφω καλύτερες δοκιμές', 'I want to write better tests'], words: ['δοκιμ', 'test'], skills: ['d2', 'd3'] },
    ],
    co: [
      { say: ['Έρχεται πελάτης από το δημόσιο', 'A public-sector client is coming'], words: ['δημοσι', 'public'], skills: ['d7', 'd4'], more: ['z1'] },
      { say: ['Θέλουμε πιο συχνές εκδόσεις', 'We want to release more often'], words: ['εκδοσ', 'release', 'deploy'], skills: ['d5', 'd2'], more: ['z3'] },
      { say: ['Φεύγει ένας έμπειρος προγραμματιστής', 'An experienced developer is leaving'], leaving: 1 },
    ],
  },
};
for (const [k, x] of Object.entries(SECTORS)) WANTS[k] = x.wants;
const LEAVING = ['φευγ', 'φυγει', 'φυγουν', 'αποχωρ', 'συνταξ', 'παραιτ', 'leav', 'retir', 'resign'];

const pad = x => ` ${flat(x).replace(/[^\p{L}\p{N}/]+/gu, ' ')} `;
const says = (text, words) => (words || []).some(w => text.includes(' ' + w));
const uniq = list => [...new Set(list)];

/* What the rules need to know, taken from the server's answer about the open company: who can do what, the open goals (one person's, or everybody's),
   how many certificates expired or expire within 60 days, and how many proofs have waited for more than five days. */
export function world(D, side) {
  const co = side === 'co', me = D.me.member, gone = new Set(D.people.filter(p => p.gone).map(p => p.id)), off = new Set(D.skills.filter(s => s.off).map(s => s.id));
  const days = v => { const a = new Date(/^\d{4}-\d\d-\d\d$/.test(v) ? v + 'T00:00:00' : v), b = new Date(); a.setHours(0, 0, 0, 0); b.setHours(0, 0, 0, 0); return Math.round((a - b) / 864e5); };
  return {
    type: D.co.type, me, skills: D.skills.filter(s => !s.off), can: D.can, cover: D.cover, mine: D.lev[me] || {}, names: Object.fromEntries(D.people.map(p => [p.id, p.name])),
    goals: D.goals.filter(g => !g.reached && !off.has(g.s) && (co ? !gone.has(g.who) : g.who === me)).sort((a, b) => a.due < b.due ? -1 : 1), teamGoals: D.teamGoals.filter(g => !g.reached),
    seen: Object.fromEntries(D.proofs.filter(p => p.who === me && p.state === 'ok').map(p => [p.s, p.seen])), certs: D.certs.filter(c => c.expires && !gone.has(c.who) && days(c.expires) <= 60).length, waits: D.asks.filter(p => days(p.at) < -5).length,
  };
}

const alone = (w, s, not) => Object.entries(w.can[s.id] || {}).filter(([id, n]) => n >= 2 && id !== not);
/* how many do it alone in the whole company. can holds only the people whose names this person may know */
const alones = (w, s) => w.cover ? w.cover[s.id]?.[1] || 0 : alone(w, s).length, rated = (w, s) => w.cover ? !!w.cover[s.id] : Object.keys(w.can[s.id] || {}).length > 0;
const short = (w, s) => s.tech && alones(w, s) < s.need;
const people = (n, el = ['άτομο', 'άτομα']) => [`${n} ${n === 1 ? el[0] : el[1]}`, `${n} ${n === 1 ? 'person' : 'people'}`];

/* what somebody wrote, read as skills of this company, its missing ones, and whether someone is leaving */
export function read(w, side, text) {
  const x = pad(text), byKey = Object.fromEntries(w.skills.filter(s => s.key).map(s => [s.key, s])), hits = text.trim() ? (WANTS[w.type]?.[side] || []).filter(a => says(x, a.words)) : [];
  const own = w.skills.filter(s => says(x, WORDS[s.key] || moreOf(s.key)?.words) || (!s.key && uniq([...pad(s.name[0]).split(' '), ...pad(s.name[1]).split(' ')]).some(q => q.length > 4 && says(x, [q.slice(0, Math.max(5, q.length - 3))]))));
  const have = new Set(w.skills.map(s => s.key)), extra = (MORE[w.type] || []).filter(m => !have.has(m.key) && !w.skills.some(s => flat(s.name[0]) === flat(m.name[0]) || flat(s.name[1]) === flat(m.name[1])));
  /* first what they named, then what usually goes with it. A skill of MORE that is already on the list counts like the others */
  const near = extra.filter(m => hits.some(a => a.more?.includes(m.key)) || (text.trim() && says(x, m.words)));
  /* the large library speaks up only when nothing closer fits, and with two skills at most */
  const more = near.length || !text.trim() ? near : EXTRA[w.type].filter(m => says(x, m.words) && !have.has(m.key) && !w.skills.some(s => flat(s.name[0]) === flat(m.name[0]))).slice(0, 2);
  return { skills: uniq([...own, ...hits.flatMap(a => [...(a.skills || []), ...(a.more || [])].map(k => byKey[k]))].filter(Boolean)), more, extra, leaving: side === 'co' && says(x, LEAVING), empty: !text.trim() };
}

/* ideas for one person's next goals, best first. asked: the skills that match what they wrote */
export function ideas(w, asked = []) {
  const taken = new Set(w.goals.map(g => g.s)), out = [], blank = !w.skills.some(s => s.tech && (w.mine[s.id] ?? null) !== null), known = w.skills.some(s => s.tech && rated(w, s));      /* somebody new starts from the trade */
  for (const s of w.skills) {
    const had = w.mine[s.id] ?? null, n = had ?? 0, i = asked.indexOf(s); if (n >= 3 || (i < 0 && (taken.has(s.id) || (had === null && s.tech && !blank)))) continue;
    const to = Math.min(3, n + 1), have = alones(w, s), gap = known && short(w, s) && n < 2, team = [`Η ομάδα χρειάζεται ${people(s.need)[0]} και έχει ${have}.`, `The team needs ${people(s.need)[1]} and has ${have}.`];
    if (i >= 0) out.push({ s, to, w: 10 - i / 10 + (gap ? .05 : 0), why: gap ? [`Ταιριάζει με αυτό που έγραψες. ${team[0]}`, `It fits what you wrote. ${team[1]}`] : had === null ? ['Ταιριάζει με αυτό που έγραψες και θα το ξεκινήσεις από την αρχή.', 'It fits what you wrote, and you would start from the beginning.'] : ['Ταιριάζει με αυτό που έγραψες και έχεις ήδη μια βάση.', 'It fits what you wrote, and you already have a base.'] });
    else if (gap) out.push({ s, to, w: 3, why: team });
    else if (w.seen?.[s.id]) out.push({ s, to, w: 2, why: ['Η τελευταία σου απόδειξη επιβεβαιώθηκε. Είσαι σε καλό σημείο για το επόμενο.', 'Your last proof was confirmed. You are in a good place for the next one.'], seen: w.seen[s.id] });
    else if (s.tech && had === null) out.push({ s, to, w: 1.6 - w.skills.indexOf(s) / 100, why: ['Από τις βασικές δεξιότητες του κλάδου. Καλή αρχή.', 'One of the basic skills of the trade. A good place to start.'] });
    else out.push({ s, to, w: s.tech ? 1.5 - n / 10 : 1 - n / 10, why: s.tech ? ['Το κάνεις ήδη. Μένει ένα βήμα ακόμη.', 'You already do it. One more step remains.'] : ['Βοηθά σε κάθε δουλειά, όποιο κι αν είναι το επάγγελμα.', 'It helps in every job, whatever the trade.'] });
  }
  out.sort((a, b) => b.w - a.w); if (asked.length) return out.filter(x => asked.includes(x.s)).slice(0, 3); const shared = out.find(x => !x.s.tech), pick = out.slice(0, 3);
  if (shared && !pick.includes(shared) && pick.length === 3) pick[2] = shared; return pick;
}

/* what to do to reach a level, as separate steps */
export function way(w, s, to, days) {
  const who = alone(w, s, w.me).concat(Object.entries(w.can[s.id] || {}).filter(([id, n]) => n >= to && n < 2 && id !== w.me)).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id]) => w.names[id]).filter(Boolean), course = COURSES.find(c => c.s.includes(s.key)), task = tasksFor(s.key, to, s), last = Math.max(21, days - 14);
  return [
    { days: 7, skill: s.id, text: task[0] },
    who.length && to < 3 && { days: 12, skill: s.id, text: [dot(`Ζήτησε να δουλέψετε μαζί μία φορά. ${who.length > 1 ? 'Το ξέρουν' : 'Το ξέρει'} ήδη: ${who.join(', ')}`), dot(`Ask to work together once. ${who.length > 1 ? 'They already know it' : 'Already knows it'}: ${who.join(', ')}`)] },
    course && { days: Math.min(21, last), skill: s.id, course: course.url, text: [`Δες το δωρεάν υλικό: ${course.name[0]} (${course.by}).`, `Go through the free material: ${course.name[1]} (${course.by}).`] },
    { days: Math.min(28, last), skill: s.id, text: task[1], spare: 1 },
    { days: last, skill: s.id, text: [`Στείλε μια απόδειξη για το επίπεδο ${to}${s.good[0] ? `: ${low(s.good[0])}` : ''}.`, `Send a proof for level ${to}${s.good[1] ? `: ${low(s.good[1])}` : ''}.`] },
  ].filter(Boolean);
}
const low = x => /^[^\p{Ll}]{2}/u.test(x) ? x : x[0].toLowerCase() + x.slice(1);        /* PMP stays PMP */

/* note: 'none' when nothing matches what they wrote, 'top' when they already have the highest level in all of it */
export function suggest(w, side, text = '', months = 3) {
  const r = read(w, side, text), days = months * 30, out = { ai: false, asked: text.trim(), months, skills: [], steps: [], note: r.empty || r.skills.length || r.more.length || r.leaving ? '' : 'none' };
  const fresh = (m, why) => ({ ready: m.key, name: m.name, good: m.good, why });
  if (side === 'me') {
    const hit = r.skills.length ? ideas(w, r.skills) : [], more = r.more.slice(0, 1); if (r.skills.length && !hit.length && !more.length) out.note = 'top';
    const list = hit.length || more.length ? hit : ideas(w), main = r.empty && w.goals[0] && w.skills.find(s => s.id === w.goals[0].s), last = Math.max(21, days - 14);
    out.skills = [...list.slice(0, 3 - more.length).map(x => ({ id: x.s.id, to: x.to, why: x.why })), ...more.map(m => fresh(m, ['Ταιριάζει με αυτό που έγραψες, αλλά δεν είναι ακόμη στη λίστα της εταιρείας.', 'It fits what you wrote, but it is not on the company’s list yet.']))];
    const first = main ? { s: main, to: w.goals[0].n } : list[0], second = list.find(x => x.s !== first?.s);
    if (first) out.steps = [...way(w, first.s, first.to, days).filter((x, i, all) => !(x.spare && second && all.length > 4)), ...(second ? [{ days: Math.min(35, days - 1), skill: second.s.id, text: tasksFor(second.s.key, second.to, second.s)[0] }] : [])];
    else for (const m of more) out.steps = [TASKS[1][0], TASKS[1][1], ['Γράψε σε μία σελίδα τι έμαθες και δείξε το στον υπεύθυνό σου.', 'Write one page on what you learned and show it to your manager.']].map((x, i) => ({ days: [7, 14, last][i], text: x.map((y, j) => `${m.name[j]}: ${low(y)}`) }));
    out.steps = out.steps.sort((a, b) => a.days - b.days).slice(0, 5); return out;
  }
  const at = s => alones(w, s), risky = w.skills.filter(s => short(w, s)).sort((a, b) => at(a) - at(b)), wanted = r.leaving ? uniq([...risky, ...w.skills.filter(s => s.tech && at(s) === s.need)]) : r.skills.length || r.more.length ? r.skills.filter(s => s.tech) : risky;
  const blank = !w.skills.some(s => s.tech && rated(w, s));
  const state = s => { if (blank) return { have: 0, need: s.need, why: ['Δεν έχουν μπει ακόμη επίπεδα, άρα δεν ξέρουμε ποιος την κάνει.', 'No levels are entered yet, so we don’t know who does it.'] }; const n = at(s), busy = w.goals.filter(g => g.s === s.id).length; return { have: n, need: s.need, why: [`${n ? `Χωρίς βοήθεια: ${people(n)[0]}. Χρειάζεστε ${s.need}.` : 'Δεν το κάνει κανείς χωρίς βοήθεια.'}${busy ? ` Το έχουν στόχο: ${busy}.` : ''}`, `${n ? `${people(n)[1]} ${n === 1 ? 'works' : 'work'} alone. You need ${s.need}.` : 'Nobody does it alone.'}${busy ? ` Working towards it: ${busy}.` : ''}`] }; };
  const list = wanted.slice(0, r.more.length ? 2 : 3).map(s => ({ id: s.id, ...state(s) })), news = (r.empty ? r.extra.slice(0, 1) : r.more.slice(0, 2)).map(m => fresh(m, r.empty ? ['Δουλειά του κλάδου σας που δεν είναι ακόμη στη λίστα.', 'Work in your line of business that is not on your list yet.'] : ['Ταιριάζει με αυτό που γράψατε και δεν είναι στη λίστα σας.', 'It fits what you wrote and is not on your list.']));
  out.skills = [...list, ...news]; const steps = [], gaps = wanted.filter(s => short(w, s)), goalFor = s => w.teamGoals.some(g => g.s === s.id);
  const free = r.empty || out.note;      /* they asked nothing in particular: then the open ends come first */
  if (w.waits && free) steps.push({ days: 2, text: [`Υπενθυμίστε όσες αποδείξεις περιμένουν πάνω από 5 ημέρες: ${w.waits}.`, `Send a reminder for the proofs that have waited over 5 days: ${w.waits}.`], go: 'confirm' });
  if (w.certs && free) steps.push({ days: 7, text: [`Κλείστε ανανέωση για όσα πιστοποιητικά έληξαν ή λήγουν σε 60 ημέρες: ${w.certs}.`, `Book the renewal of the certificates that expired or expire within 60 days: ${w.certs}.`], go: 'certificates' });
  if (r.leaving) steps.push({ days: 7, text: ['Πριν φύγει, γράψτε μαζί σε μία σελίδα όσα κάνει μόνο εκείνο το άτομο.', 'Before they leave, write down together on one page what only that person does.'] });
  for (const m of news.slice(0, r.empty ? 0 : 1)) steps.push({ days: 7, text: [`Προσθέστε στη λίστα: ${m.name[0]}. Βάλτε και ποιος την κάνει σήμερα.`, `Add to the list: ${m.name[1]}. Enter who does it today as well.`] },
    { days: 14, text: [`Ρωτήστε ποιοι θέλουν να τη μάθουν και να τη βάλουν στόχο: ${m.name[0]}.`, `Ask who wants to learn it and set it as a goal: ${m.name[1]}.`] },
    { days: 30, text: [`Αν δεν την ξέρει κανείς, κλείστε μία ημέρα με κάποιον έμπειρο απ’ έξω: ${m.name[0]}.`, `If nobody knows it, book a day with someone experienced from outside: ${m.name[1]}.`] });
  if (blank) steps.push({ days: 3, text: ['Βάλτε στη σελίδα «Ομάδα» ποιος κάνει τι σήμερα. Τότε φαίνονται τα πραγματικά κενά.', 'Enter who does what today on the Team page. Then the real gaps show.'] });
  for (const s of blank ? [] : gaps.slice(0, 2)) {
    if (!goalFor(s)) steps.push({ days: 10, skill: s.id, goal: 1, text: [`Βάλτε ομαδικό στόχο για «${s.name[0]}»: ${people(s.need)[0]} χωρίς βοήθεια.`, `Set a team goal for “${s.name[1]}”: ${people(s.need)[1]} working alone.`] });
    steps.push(at(s) ? { days: 21, skill: s.id, text: ['Στην επόμενη τέτοια δουλειά να πάει και δεύτερο άτομο, για να τη μάθει.', 'Send a second person along to the next such job, to learn it.'] } : { days: 30, skill: s.id, text: ['Φέρτε κάποιον έμπειρο απ’ έξω για μία ημέρα, να το δείξει σε δύο άτομα.', 'Bring in someone experienced for a day, to show two people how it is done.'] });
  }
  if (!steps.length) steps.push({ days: 14, text: ['Κάθε δουλειά έχει αρκετούς ανθρώπους. Ζητήστε από την ομάδα μία απόδειξη τον μήνα, για να μένει το αρχείο ζωντανό.', 'Every job has enough people. Ask the team for one proof a month, to keep the record alive.'] });
  out.steps = steps.sort((a, b) => a.days - b.days).slice(0, 5); return out;
}

/* short answers to "What will you do to get there?", one after the other */
export function hows(w, s, to) {
  const who = alone(w, s, w.me).map(([id]) => w.names[id]).filter(Boolean)[0], c = COURSES.find(x => x.s.includes(s.key));
  return [
    ...(to === 3 ? [['Δείχνω σε έναν συνάδελφο μια τέτοια δουλειά από την αρχή', 'Show a colleague one such job from start to finish'], ['Γράφω οδηγό μισής σελίδας και τον δοκιμάζει ένας συνάδελφος', 'Write a half-page guide and have a colleague try it']] : to === 2 ? [['Δύο δουλειές χωρίς βοήθεια, με έλεγχο πριν τις παραδώσω', 'Two jobs without help, checked before I hand them over']] : [['Παρακολουθώ δύο τέτοιες δουλειές και κρατώ σημειώσεις', 'Watch two such jobs and take notes']]),
    ...(who && to < 3 ? [[`Δύο δουλειές μαζί με: ${who}`, `Two jobs together with ${who}`]] : []), ...(c ? [[`${c.by}: ${c.name[0]}, και μία δουλειά στην πράξη`, `${c.by}: ${c.name[1]}, and one job in practice`]] : []),
  ].map(x => x.map(y => y.slice(0, 160)));
}
