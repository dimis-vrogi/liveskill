/* The invented team of ten that a visitor can try. Each visitor gets a fresh copy, which is deleted after a day. */
import { random } from './config.js';
import { Oops } from './http.js';
import { SAMPLE, PEOPLE, LEADS, startOf } from './sample.js';
import { TYPES } from '../public/js/content.js';
import { createCompany } from './company.js';

const day = v => typeof v === 'string' ? v : new Date(Date.now() + v * 864e5).toISOString().slice(0, 10);
export async function createSandbox(q, type, lang, as) {
  const L = lang === 'en' ? 1 : 0, t = x => Array.isArray(x) ? x[L] : x ?? '', T = SAMPLE[type];
  if (await q.val(`SELECT count(*) FROM companies WHERE sandbox`) >= 1500) throw new Oops(503, 'Η δοκιμή είναι γεμάτη αυτή τη στιγμή. Δοκιμάστε ξανά αργότερα ή δημιουργήστε την εταιρεία σας.', 'The trial is full right now. Try again later, or create your company.', 'full');
  const user = await q.val(`INSERT INTO users (login, name, password, lang, verified_at) VALUES ($1, $2, 'none', $3, now()) RETURNING id`, [`try-${random(12)}`, ['Επισκέπτης', 'Visitor'][L], lang]);
  const { company } = await createCompany(q, { name: t(T.company || ['Παράδειγμα Α.Ε.', 'Example Ltd']), type, sandbox: true });
  if (type === 'pm') await q(`UPDATE companies SET about = $2 WHERE id = $1`, [company, ['Διαχειριζόμαστε την κατασκευή γραφείων και καταστημάτων στην Αττική. Τις εργασίες τις κάνουν υπεργολάβοι.', 'We manage the construction of offices and shops in Attica. Subcontractors do the work.'][L]]);
  const skills = Object.fromEntries((await q(`SELECT id, key, tech, pos FROM skills WHERE company_id = $1 ORDER BY tech DESC, pos`, [company])).map(s => [s.key, s.id]));
  const order = [...TYPES[type].skills.map(s => s.id), 's1', 's2', 's3', 's4', 's5', 's6'], ids = {};
  for (const p of PEOPLE) {
    ids[p.id] = await q.val(`INSERT INTO members (company_id, user_id, name, title, manager, owner, key, joined_at) VALUES ($1, $2, $3, $4, $5, $5, $6, now()) RETURNING id`, [company, p.id === as ? user : null, t(p.n), t(p[type]), p.id === 'giorgos', p.id]);
    const have = startOf(p, type).map((n, i) => [skills[order[i]], n]).filter(x => x[1] !== null);
    await q(`INSERT INTO levels (company_id, member_id, skill_id, start) SELECT $1, $2, x.s, x.n FROM unnest($3::uuid[], $4::smallint[]) AS x(s, n)`, [company, ids[p.id], have.map(x => x[0]), have.map(x => x[1])]);
  }
  for (const [who, under] of Object.entries(LEADS)) await q(`UPDATE members SET lead_id = $1 WHERE id = ANY($2)`, [ids[who], under.map(x => ids[x])]);
  for (const p of T.proofs) {
    const at = `${day(p.d)}T09:30:00Z`, by = PEOPLE.find(x => x.id === p.by);
    await q(`INSERT INTO proofs (company_id, member_id, skill_id, kind, level, note, ref, sent_at, ask_id, state, by_id, by_name, by_title, answered_at, feedback) VALUES ($1, $2, $3, $4, $5, $6, $7, $8::timestamptz, $9, $10, $11, $12, $13, CASE WHEN $10 = 'ok' THEN $8::timestamptz END, $14)`,
      [company, ids[p.who], skills[p.s], p.k, p.n, t(p.note), t(p.ref), at, p.by ? ids[p.by] : null, p.ok ? 'ok' : 'wait', p.ok ? ids[p.by] : null, p.ok ? t(by.n) : '', p.ok ? t(by[type]) : '', p.ok ? t(p.fb) : '']);
  }
  for (const g of T.goals) await q(`INSERT INTO goals (company_id, member_id, skill_id, level, due, how, created_at, reached_at) VALUES ($1, $2, $3, $4, $5, $6, now() - interval '40 days', (SELECT coalesce((SELECT max(answered_at) FROM proofs WHERE member_id = $2 AND skill_id = $3 AND state = 'ok'), now() - interval '20 days') FROM levels WHERE member_id = $2 AND skill_id = $3 AND level >= $4))`, [company, ids[g.who], skills[g.s], g.to, day(g.d), t(g.how)]);
  for (const h of T.held) await q(`INSERT INTO certs (company_id, member_id, name, issued, expires, renew, kept) VALUES ($1, $2, $3, $4, $5, $6, $7)`, [company, ids[h.who], t(TYPES[type].certs[h.c]), day(h.from), h.to === null ? null : day(h.to), !!h.renew, ['Φάκελος προσωπικού', 'Staff folder'][L]]);
  await q(`INSERT INTO cert_reminders (cert_id, expires, days) SELECT c.id, c.expires, d FROM certs c, unnest(ARRAY[60, 30, 7, 0]) AS d WHERE c.company_id = $1 AND c.expires - today() <= d`, [company]);
  await q(`INSERT INTO team_goals (company_id, skill_id, people, level, due) VALUES ($1, $2, 2, 2, $3)`, [company, skills[T.teamGoal], day(80)]);
  for (const [side, by] of [['me', 'nikos'], ['co', 'giorgos']]) for (const x of T.plan[side]) await q(`INSERT INTO steps (company_id, member_id, side, skill_id, text, due, done_at) VALUES ($1, $2, $3, $4, $5, $6, CASE WHEN $7 THEN now() - interval '3 days' END)`, [company, ids[by], side, x.s && skills[x.s], t(x.text), day(x.d), !!x.done]);
  return { user, member: ids[as], company };
}
