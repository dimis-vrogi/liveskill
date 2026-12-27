/* What happens by itself: sending the outbox, reminders before a certificate expires, nudges, clean-up.
   Runs every minute while the server is awake, and whenever /health is visited. Running it twice does no harm:
   every reminder has a key that can exist only once. */
import { cfg } from './config.js';
import { sendMail } from './mail.js';
import { sendPush } from './push.js';
import { sendSlack } from './slack.js';
import { sendTeams } from './teams.js';
import { tell } from './tell.js';
import { tasksFor } from '../public/js/content.js';

/* ---------- the outbox ---------- */
let sending = null;
export function drain(db) { return sending ??= work(db).catch(e => console.log('outbox:', e.message)).finally(() => { sending = null; }); }
async function work(db) {
  for (let round = 0; round < 20; round++) {
    const rows = await db.system(q => q(`UPDATE outbox SET tries = tries + 1, next_at = now() + interval '5 minutes' * (tries + 1) WHERE id IN (SELECT id FROM outbox WHERE state = 'wait' AND next_at <= now() ORDER BY next_at LIMIT 10 FOR UPDATE SKIP LOCKED) RETURNING *`));
    if (!rows.length) return;
    for (const r of rows) {
      let state = 'sent', error = '', gone;
      try {
        if (r.channel === 'email') await sendMail(r); else if (r.channel === 'push') await sendPush(db, r, cfg.legal.email ? `mailto:${cfg.legal.email}` : cfg.appUrl || 'https://example.com');
        else if (r.channel === 'slack') await sendSlack(db, r); else await sendTeams(db, r);
      } catch (e) { state = e.stop || r.tries >= 5 ? 'failed' : 'wait'; error = e.message.slice(0, 300); gone = e.gone; if (!cfg.quiet) console.log(`${r.channel} not delivered:`, error); }
      await db.system(async q => { await q(`UPDATE outbox SET state = $2, error = $3, sent_at = CASE WHEN $2 = 'sent' THEN now() END WHERE id = $1`, [r.id, state, error]); if (gone && r.channel === 'push') await q(`DELETE FROM phones WHERE endpoint = $1`, [r.address]); });
      if (r.channel === 'email') await new Promise(ok => setTimeout(ok, 120));      /* Resend takes up to 10 a second */
    }
  }
}

/* ---------- the daily round ---------- */
const STEPS = [60, 30, 7, 0, -1];
const nice = d => d.split('-').reverse().map(Number).join('/');
export async function daily(db) {
  /* certificates: 60, 30 and 7 days before, on the day, and once after it expired */
  await db.system(async q => {
    const rows = await q(`SELECT c.id, c.name, c.renew, c.expires, c.expires - today() AS days, c.member_id, c.company_id, m.name AS person FROM certs c JOIN members m ON m.id = c.member_id JOIN companies k ON k.id = c.company_id
      WHERE c.removed_at IS NULL AND NOT k.sandbox AND c.expires IS NOT NULL AND c.expires - today() BETWEEN -14 AND 60 AND m.left_at IS NULL`);
    const bosses = {};
    for (const c of rows) {
      const step = STEPS.filter(s => c.days <= s).at(-1); if (step === undefined) continue;
      if (!await q.count(`INSERT INTO cert_reminders (cert_id, expires, days) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`, [c.id, c.expires, step])) continue;
      await tell(q, [c.member_id], 'cert', { key: `cert ${c.id} ${c.expires} ${step}`, name: c.name, renew: c.renew, days: c.days, date: nice(c.expires), path: '/app/certs' });
      (bosses[c.company_id] ??= []).push({ person: c.person, name: c.name, date: nice(c.expires) });
    }
    const day = await q.val(`SELECT today()`);
    for (const [company, list] of Object.entries(bosses)) {
      const ids = (await q(`SELECT id FROM members WHERE company_id = $1 AND manager AND left_at IS NULL AND user_id IS NOT NULL`, [company])).map(r => r.id);
      if (ids.length) await tell(q, ids, 'certs', { key: `certs ${company} ${day}`, rows: list.slice(0, 20), path: '/app/certificates' });
    }
  });
  /* a proof that waits: remind the colleague after three days, tell the sender after seven */
  await db.system(async q => {
    for (const p of await q(`SELECT p.id, p.ask_id, p.member_id, p.level, p.sent_at < now() - interval '7 days' AS week, p.nudged_at IS NULL AS first, s.name_el, s.name_en FROM proofs p JOIN skills s ON s.id = p.skill_id JOIN companies c ON c.id = p.company_id WHERE p.state = 'wait' AND NOT c.sandbox AND p.sent_at < now() - interval '3 days'`)) {
      const d = { skill: [p.name_el, p.name_en], level: p.level, path: '/app/today' };
      if (p.first && p.ask_id) await tell(q, [p.ask_id], 'nudge', { ...d, key: `wait3 ${p.id}` }); if (p.first) await q(`UPDATE proofs SET nudged_at = now() WHERE id = $1`, [p.id]);
      if (p.week) await tell(q, [p.member_id], 'slow', { ...d, key: `wait7 ${p.id}`, path: '/app/skills' });
    }
  });
  /* the weekly practice task, on Mondays, for those who asked for it */
  await db.system(async q => {
    if (await q.val(`SELECT extract(isodow FROM today())::int`) !== 1) return; const day = await q.val(`SELECT today()`), week = Math.floor(Date.parse(day) / 6048e5);
    for (const g of await q(`SELECT DISTINCT ON (m.id) m.id, g.level, s.key, s.practice, s.good_el, s.good_en, s.name_el, s.name_en, s.safe_el, s.safe_en FROM members m JOIN users u ON u.id = m.user_id JOIN companies c ON c.id = m.company_id JOIN goals g ON g.member_id = m.id AND g.reached_at IS NULL AND g.dropped_at IS NULL JOIN skills s ON s.id = g.skill_id AND s.archived_at IS NULL WHERE m.left_at IS NULL AND NOT c.sandbox AND (u.prefs->>'weekly') = 'true' ORDER BY m.id, g.due`)) {
      const list = tasksFor(g.key, g.level, { practice: g.practice, good: [g.good_el, g.good_en] }); await tell(q, [g.id], 'weekly', { key: `week ${day}`, skill: [g.name_el, g.name_en], task: list[week % list.length], safe: [g.safe_el, g.safe_en], path: '/app/today' });
    }
  });
  /* the six-month summary, on 2 January and 1 July */
  await db.system(async q => {
    const day = await q.val(`SELECT today()`); if (!/-(01-02|07-01)$/.test(day)) return;
    const ids = (await q(`SELECT m.id FROM members m JOIN companies c ON c.id = m.company_id WHERE m.left_at IS NULL AND m.user_id IS NOT NULL AND NOT c.sandbox AND c.created_at < now() - interval '30 days'`)).map(r => r.id);
    if (ids.length) await tell(q, ids, 'summary', { key: `half ${day}`, path: '/app/summary' });
  });
}
async function tidy(db) {
  await db.system(async q => {
    await q(`DELETE FROM sessions WHERE expires_at < now()`); await q(`DELETE FROM tokens WHERE expires_at < now() - interval '1 day'`);
    await q(`DELETE FROM users u WHERE u.login LIKE 'try-%' AND u.created_at < now() - interval '1 day'`); await q(`DELETE FROM companies WHERE sandbox AND created_at < now() - interval '1 day'`);
    await q(`DELETE FROM files WHERE proof_id IS NULL AND created_at < now() - interval '1 day'`); await q(`DELETE FROM news WHERE created_at < now() - interval '30 days'`); await q(`DELETE FROM lookups WHERE created_at < now() - interval '30 days'`);
    await q(`UPDATE outbox SET body = '{}', address = '', subject = '' WHERE state <> 'wait' AND created_at < now() - interval '30 days' AND address <> ''`); await q(`DELETE FROM outbox WHERE created_at < now() - interval '400 days'`);
  });
}

/* Is it time? The database remembers, so a restart or a second server does not repeat the work. */
async function due(db, name, minutes) {
  return db.system(async q => !!await q.count(`INSERT INTO settings (key, value) VALUES ($1, to_jsonb(now())) ON CONFLICT (key) DO UPDATE SET value = excluded.value WHERE (settings.value #>> '{}')::timestamptz < now() - make_interval(mins => $2)`, [`job ${name}`, minutes]));
}
export async function tick(db) {
  try { if (await due(db, 'daily', 180)) await daily(db); if (await due(db, 'tidy', 360)) await tidy(db); } catch (e) { console.log('jobs:', e.message); }
  await drain(db);
}
export function start(db) { const run = () => tick(db); const t = setInterval(run, 60000); t.unref(); setTimeout(run, 3000).unref(); }
