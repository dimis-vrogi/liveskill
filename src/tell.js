/* Telling people that something needs them: on their phone, in Slack or Teams, or by email.
   Nothing arrives between 21:00 and 08:00, Athens time. */
import { cfg } from './config.js';
import { post } from './mail.js';

const T = {
  ask: d => ({ s: [`${d.by} ζητά την επιβεβαίωσή σου`, `${d.by} asks for your confirmation`], l: [[`Δεξιότητα: ${d.skill[0]}, επίπεδο ${d.level}. Χρειάζεται ένα λεπτό και μία γραμμή σχόλιο.`], [`Skill: ${d.skill[1]}, level ${d.level}. It takes a minute and one line of feedback.`]], b: ['Δες την απόδειξη', 'See the proof'] }),
  levels: d => ({ s: ['Μια απόδειξη περιμένει τα αρχικά επίπεδα', 'A proof is waiting for the starting levels'], l: [[`Κανείς δεν έχει ακόμη αρκετό επίπεδο στη δεξιότητα «${d.skill[0]}». Βάλτε ποιος την κάνει ήδη, για να μπορεί να επιβεβαιώσει.`], [`Nobody has a high enough level in “${d.skill[1]}” yet. Enter who already does it, so that they can confirm.`]], b: ['Βάλτε τα επίπεδα', 'Enter the levels'] }),
  nudge: d => ({ s: ['Μια απόδειξη σε περιμένει', 'A proof is waiting for you'], l: [[`Δεξιότητα: ${d.skill[0]}, επίπεδο ${d.level}. Ένας συνάδελφος περιμένει την απάντησή σου.`], [`Skill: ${d.skill[1]}, level ${d.level}. A colleague is waiting for your answer.`]], b: ['Δες την απόδειξη', 'See the proof'] }),
  ok: d => ({ s: [`Επιβεβαιώθηκε: ${d.skill[0]}, επίπεδο ${d.level}`, `Confirmed: ${d.skill[1]}, level ${d.level}`], l: [[`${d.by}: «${d.text}»`], [`${d.by}: “${d.text}”`]], b: ['Οι δεξιότητές σου', 'Your skills'] }),
  back: d => ({ s: [`Σχόλιο για: ${d.skill[0]}`, `Comment on: ${d.skill[1]}`], l: [[`${d.by}: «${d.text}»`, 'Το βλέπεις μόνο εσύ. Διόρθωσέ το και στείλε ξανά όποτε θέλεις.'], [`${d.by}: “${d.text}”`, 'Only you see this. Fix it and send again whenever you like.']], b: ['Δες το σχόλιο', 'See the comment'] }),
  void: d => ({ s: [`Ανακλήθηκε μια επιβεβαίωση: ${d.skill[0]}`, `A confirmation was withdrawn: ${d.skill[1]}`], l: [[`Από: ${d.by}. Λόγος: ${d.text}`], [`By ${d.by}. Reason: ${d.text}`]], b: ['Οι δεξιότητές σου', 'Your skills'] }),
  cert: d => {                                          /* a licence is renewed by a date; a certificate expires */
    const n = d.days === 1 ? ['1 ημέρα', '1 day'] : [`${d.days} ημέρες`, `${d.days} days`], s = d.renew ? (d.days < 0 ? [`Πέρασε η προθεσμία θεώρησης: ${d.name}`, `The renewal deadline has passed: ${d.name}`] : d.days === 0 ? [`Θεώρηση έως σήμερα: ${d.name}`, `Renew by today: ${d.name}`] : [`Θεώρηση σε ${n[0]}: ${d.name}`, `Renew within ${n[1]}: ${d.name}`])
      : d.days < 0 ? [`Έληξε: ${d.name}`, `Expired: ${d.name}`] : d.days === 0 ? [`Λήγει σήμερα: ${d.name}`, `Expires today: ${d.name}`] : [`Λήγει σε ${n[0]}: ${d.name}`, `Expires in ${n[1]}: ${d.name}`];
    return { s, l: [[`${d.name}. ${d.renew ? 'Θεώρηση έως' : 'Ημερομηνία λήξης'}: ${d.date}.`, 'Όταν το ανανεώσεις, βάλε τη νέα ημερομηνία.'], [`${d.name}. ${d.renew ? 'Renew by' : 'Expiry date'}: ${d.date}.`, 'When you renew it, enter the new date.']], b: ['Τα πιστοποιητικά σου', 'Your certificates'] };
  },
  certs: d => ({ s: [`Πιστοποιητικά που λήγουν: ${d.rows.length}`, `Certificates about to expire: ${d.rows.length}`], l: [d.rows.map(r => `${r.person}: ${r.name}, ${r.date}`), d.rows.map(r => `${r.person}: ${r.name}, ${r.date}`)], b: ['Δείτε τα πιστοποιητικά', 'See the certificates'] }),
  slow: d => ({ s: ['Η απόδειξή σου περιμένει μία εβδομάδα', 'Your proof has waited a week'], l: [[`Δεξιότητα: ${d.skill[0]}. Μπορείς να ζητήσεις την επιβεβαίωση από άλλον συνάδελφο.`], [`Skill: ${d.skill[1]}. You can ask another colleague to confirm it.`]], b: ['Διάλεξε άλλον', 'Choose someone else'] }),
  weekly: d => ({ s: ['Η άσκηση της εβδομάδας', 'This week’s practice task'], l: [[`${d.skill[0]}: ${d.task[0]}`, ...(d.safe[0] ? [d.safe[0]] : []), 'Μόνο εσύ το βλέπεις.'], [`${d.skill[1]}: ${d.task[1]}`, ...(d.safe[1] ? [d.safe[1]] : []), 'Only you see this.']], b: ['Άνοιξε τη σελίδα σου', 'Open your page'] }),
  wish: d => ({ s: [`Πρόταση για νέα δεξιότητα: ${d.name}`, `A new skill was suggested: ${d.name}`], l: [[`Το πρότεινε: ${d.by}. Αν ταιριάζει, την προσθέτετε στη λίστα με ένα πάτημα.`], [`Suggested by ${d.by}. If it fits, you add it to the list with one press.`]], b: ['Δείτε την πρόταση', 'See the suggestion'] }),
  company: d => ({ s: [`Νέα εταιρεία περιμένει: ${d.name}`, `A new company is waiting: ${d.name}`], l: [['Δείτε ποιος την έφτιαξε και ενεργοποιήστε την, για να προσθέσει τα άτομά της.'], ['See who created it and activate it, so that it can add its people.']], b: ['Δείτε την', 'See it'] }),
  summary: d => ({ s: ['Η σύνοψη του εξαμήνου είναι έτοιμη', 'Your six-month summary is ready'], l: [['Δες τι επιβεβαιώθηκε και ποιοι στόχοι έκλεισαν. Όσοι είναι πάνω από εσένα βλέπουν ακριβώς την ίδια σύνοψη.'], ['See what was confirmed and which goals you reached. The people above you see exactly the same summary.']], b: ['Δες τη σύνοψη', 'See the summary'] }),
};

const hour = d => +new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Athens', hour: '2-digit', hourCycle: 'h23' }).format(d);
export function politeTime(now = new Date()) {
  if (hour(now) >= 8 && hour(now) < 21) return now;
  const d = new Date(Math.floor(now / 36e5) * 36e5); do d.setTime(+d + 36e5); while (hour(d) !== 8);
  return d;
}

/* q must have system rights: it reads addresses and writes to the outbox */
export async function tell(q, members, kind, d) {
  const people = await q(`SELECT m.id, m.name, m.company_id, c.sandbox, u.id AS user, u.email, u.lang, u.verified_at IS NOT NULL AS verified, u.prefs,
      (SELECT array_agg(endpoint) FROM phones WHERE user_id = u.id) AS phones,
      (SELECT jsonb_build_object('kind', e.kind, 'user', e.ext_user, 'data', e.data, 'app', i.id) FROM ext_users e JOIN integrations i ON i.company_id = m.company_id AND i.kind = e.kind AND i.broken_at IS NULL WHERE e.member_id = m.id ORDER BY e.created_at DESC LIMIT 1) AS chat
    FROM members m JOIN companies c ON c.id = m.company_id LEFT JOIN users u ON u.id = m.user_id WHERE m.id = ANY($1) AND m.left_at IS NULL`, [members]);
  const when = politeTime(), base = cfg.base;
  for (const p of people) {
    if (p.sandbox || !p.user) continue;
    const L = p.lang === 'en' ? 1 : 0, x = T[kind](d), subject = x.s[L], lines = x.l[L], button = x.b[L], url = base + d.path, key = d.key ? `${d.key} ${p.id}` : null, prefs = p.prefs || {};
    let told = false;
    if (p.phones?.length) {
      const fresh = !key || !await q.one(`SELECT 1 FROM outbox WHERE key LIKE $1 || '%'`, [`push ${key}`.replace(/[%_\\]/g, '\\$&')]);
      if (fresh) { await q(`INSERT INTO news (user_id, title, body, url) VALUES ($1, $2, $3, $4)`, [p.user, subject, lines[0], d.path]);
        for (const [i, end] of p.phones.entries()) await q(`INSERT INTO outbox (key, user_id, company_id, channel, address, subject, body, next_at) VALUES ($1, $2, $3, 'push', $4, $5, '{}', $6) ON CONFLICT (key) DO NOTHING`, [key && `push ${key} ${i}`, p.user, p.company_id, end, subject, when]); }
      told = true;
    }
    if (p.chat && prefs.chat !== false) {
      await q(`INSERT INTO outbox (key, user_id, company_id, channel, address, subject, body, next_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) ON CONFLICT (key) DO NOTHING`, [key && `chat ${key}`, p.user, p.company_id, p.chat.kind, p.chat.user, subject, JSON.stringify({ lines, button, url, app: p.chat.app, data: p.chat.data }), when]);
      told = true;
    }
    /* Email when there is no other way, or when the person asked for it as well */
    if (p.email && p.verified && prefs.mail !== false && (!told || prefs.mail === true)) await post(q, { key: key && `mail ${key}`, user: p.user, company: p.company_id, to: p.email, subject, body: { lang: p.lang, name: p.name, friend: !['certs', 'company', 'wish'].includes(kind), lines, button, url }, when });
  }
}
