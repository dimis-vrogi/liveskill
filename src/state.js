/* One answer with everything the open page needs. The database decides which rows this person gets. */
import { OUT } from './work.js';
import { cfg } from './config.js';
import { on, Oops, json, sendJson, send, signIn, text, limit, site, id as idOf } from './http.js';
import { member, who } from './company.js';
import { matches, NOPASS } from './auth.js';

const pair = (a, b) => [a, b];
/* what they told the AI about themselves or the company, and what it should not suggest again */
async function fitOf(q, me) {
  const r = Object.fromEntries((await q(`SELECT side, aim, no FROM tastes`)).map(x => [x.side, x]));
  return { me: { about: r.me?.aim || '', no: r.me?.no || [] }, ...(me.manager ? { co: { about: await q.val(`SELECT about FROM companies`) || '', no: r.co?.no || [] } } : {}) };
}
export function routes(db) {
  on('GET /api/state', async c => {
    if (!c.me) throw signIn(); const me = c.me;
    const mine = await db.system(async q => ({
      companies: await q(`SELECT m.id AS member, c.name, m.left_at IS NOT NULL AS gone FROM members m JOIN companies c ON c.id = m.company_id WHERE m.user_id = $1 AND NOT c.sandbox ORDER BY m.left_at IS NOT NULL, c.name`, [me.user]),
      phones: await q.val(`SELECT count(*) FROM phones WHERE user_id = $1`, [me.user]), chat: me.member && await q(`SELECT kind FROM ext_users WHERE member_id = $1`, [me.member]),
      feeds: me.member ? (await q(`SELECT side FROM feeds WHERE user_id = $1 AND member_id = $2`, [me.user, me.member])).map(x => x.side) : [],
      apps: me.company ? await q(`SELECT kind, name, broken_at IS NOT NULL AS broken, data->>'own' AS own FROM integrations WHERE company_id = $1`, [me.company]) : [],
      asks: me.member && !me.gone ? await q(`SELECT p.id, p.skill_id AS s, p.ask_id AS ask, p.sent_at AS at, p.nudged_at AS nudged, NOT EXISTS (SELECT 1 FROM levels l JOIN members m ON m.id = l.member_id WHERE l.skill_id = p.skill_id AND l.level >= p.level AND l.member_id <> p.member_id AND m.left_at IS NULL) AS alone FROM proofs p WHERE p.company_id = $1 AND p.state = 'wait' AND p.member_id = ANY(below_of($2, $3)) ORDER BY p.sent_at`, [me.company, me.member, !!me.manager]) : [],
      cast: me.sandbox ? await q(`SELECT id, name, title, owner, EXISTS (SELECT 1 FROM members x WHERE x.lead_id = m.id AND x.left_at IS NULL) AS leads FROM members m WHERE company_id = $1 AND left_at IS NULL ORDER BY owner DESC, leads DESC, created_at, name`, [me.company]) : undefined,
    }));
    const boss = !!me.email && me.verified && cfg.operators.includes(me.email), waiting = boss ? await db.system(q => q.val(`SELECT count(*) FROM companies WHERE active_at IS NULL AND NOT sandbox`)) : 0;
    const base = { me: { user: me.user, member: me.member, login: me.login, email: me.email, account: me.name, name: me.member_name || me.name, title: me.title || '', lang: me.lang, manager: !!me.manager, owner: !!me.owner, gone: !!me.gone, verified: me.verified, google: !!me.google, hasPass: !!me.has_password, recovery: !!me.recovery, feeds: mine.feeds, aiOk: me.ai_ok, prefs: me.prefs || {}, phones: mine.phones, chat: (mine.chat || []).map(x => x.kind), companies: mine.companies, operator: boss, waiting },
      on: { mail: cfg.mailOn, ai: cfg.aiOn, slack: cfg.slackOn, teams: cfg.teamsOn, google: cfg.googleOn, url: site(c.req) } };
    if (!me.member) return sendJson(c.req, c.res, { ...base, co: null });
    const data = await db.tx(who(c), async q => {
      const skills = (await q(`SELECT * FROM skills ORDER BY tech DESC, pos, created_at`)).map(s => ({ id: s.id, key: s.key, name: pair(s.name_el, s.name_en), good: pair(s.good_el, s.good_en), safe: s.safe_el ? pair(s.safe_el, s.safe_en) : null, practice: s.practice || undefined, levels: s.levels || undefined, need: s.need, tech: s.tech, off: !!s.archived_at }));
      /* rel: me, below (everything they may show), above (a name and a job title) or guest (the name of someone whose proof is in front of me) */
      const people = (await q(`SELECT id, name, title, manager, owner, key, lead_id AS lead, CASE WHEN id = mem() THEN 'me' WHEN id = ANY(below()) THEN 'below' ELSE 'above' END AS rel, left_at IS NOT NULL AS gone, email, user_id IS NOT NULL AS joined, invited_at AS invited, joined_at AS since FROM members${me.gone ? ' WHERE id = mem()' : ''} ORDER BY owner DESC, created_at, name`))
        .map(({ email, joined, invited, since, ...p }) => p.rel === 'above' ? p : me.manager ? { ...p, email, joined, invited, since } : { ...p, joined });
      const lev = {}, start = {}; for (const l of await q(`SELECT member_id AS m, skill_id AS s, level AS n, start AS a FROM levels`)) { (lev[l.m] ??= {})[l.s] = l.n; if (l.a !== null) (start[l.m] ??= {})[l.s] = l.a; }
      const cover = {}; if (!me.gone) for (const x of await q(`SELECT * FROM cover()`)) cover[x.skill_id] = [x.n1, x.n2, x.n3];
      const can = {}; if (!me.gone) for (const l of await q(`SELECT * FROM can_confirm()`)) (can[l.skill_id] ??= {})[l.member_id] = l.level;
      return {
        skills, people, lev, start, can, cover,
        proofs: await q(`SELECT p.id, p.member_id AS who, p.skill_id AS s, p.kind AS k, p.level AS n, p.note, p.ref, p.link, p.source AS src, p.sent_at AS at, p.ask_id AS ask, p.state, p.by_id AS by, p.by_name || CASE WHEN p.outside THEN $1 ELSE '' END AS "byName", p.outside, p.by_title AS "byTitle", p.answered_at AS seen, p.feedback AS fb, p.void_name AS "voidBy", p.void_reason AS "voidWhy", p.void_at AS "voidAt",
            (SELECT jsonb_build_object('id', f.id, 'mime', f.mime, 'name', f.name) FROM files f WHERE f.proof_id = p.id LIMIT 1) AS file FROM proofs p ORDER BY p.sent_at DESC LIMIT 3000`, [OUT(me)]),
        goals: await q(`SELECT id, member_id AS who, skill_id AS s, level AS n, due, how, created_at AS at, reached_at AS reached FROM goals WHERE dropped_at IS NULL ORDER BY due`),
        teamGoals: me.gone ? [] : await q(`SELECT g.id, g.skill_id AS s, g.people, g.level AS n, g.due, g.reached_at AS reached FROM team_goals g WHERE g.dropped_at IS NULL ORDER BY g.due`),
        certs: await q(`SELECT c.id, c.member_id AS who, c.name, c.issued, c.expires, c.renew, c.kept, (SELECT array_agg(days ORDER BY days DESC) FROM cert_reminders r WHERE r.cert_id = c.id AND r.expires = c.expires) AS told FROM certs c WHERE c.removed_at IS NULL ORDER BY c.expires NULLS LAST, c.name`),
        badges: await q(`SELECT id, token, skill_id AS s, level AS n, person, confirmed_on AS day FROM badges WHERE revoked_at IS NULL ORDER BY created_at`),
        steps: await q(`SELECT s.id, s.side, s.skill_id AS s, s.text, s.wish, s.course, s.due, s.done_at AS done, m.name AS by FROM steps s JOIN members m ON m.id = s.member_id WHERE s.done_at IS NULL OR s.done_at > now() - interval '30 days' ORDER BY s.done_at NULLS FIRST, s.due NULLS LAST, s.created_at`),
        fit: await fitOf(q, me),
        tips: Object.fromEntries((await q(`SELECT side, asked, months, data, created_at AS at FROM tips`)).filter(x => x.side === 'me' || me.manager).map(x => [x.side, { ai: true, asked: x.asked, months: x.months, ...x.data, at: x.at }])),
      };
    });
    const count = {}; if (!me.gone) for (const g of data.teamGoals) count[g.s] = data.cover[g.s]?.[g.n - 1] || 0;
    const known = new Set(data.people.map(p => p.id)), away = [...new Set(data.proofs.map(p => p.who))].filter(x => !known.has(x)); if (away.length) data.people.push(...(await db.system(q => q(`SELECT id, name, title, key FROM members WHERE id = ANY($1)`, [away]))).map(p => ({ ...p, rel: 'guest' })));
    for (const p of data.proofs) if (p.ask && !known.has(p.ask)) p.ask = 'someone'; for (const p of mine.asks) if (p.ask && !known.has(p.ask)) p.ask = 'someone';      /* a colleague was asked, whose name this person does not get */
    base.me.leads = !me.gone && (!!me.manager || data.people.some(p => p.rel === 'below' && !p.gone));
    sendJson(c.req, c.res, { ...base, co: { name: me.company_name, type: me.type, sector: me.sector, certs: me.certs, sandbox: me.sandbox, active: !!me.active, ai: me.ai, badgeName: me.badge_name, since: me.company_since, apps: mine.apps }, ...data, asks: mine.asks, count, cast: mine.cast?.map(({ owner, leads, ...p }) => ({ ...p, role: owner ? pair('Εργοδότης', 'Employer') : leads ? pair('Προϊστάμενος', 'Supervisor') : pair('Εργαζόμενος', 'Employee') })) });
  });

  /* ---------- my account ---------- */
  on('POST /api/me', async c => {
    if (!c.me) throw signIn(); const b = await json(c.req), me = c.me;
    await db.system(async q => {
      if (b.lang === 'el' || b.lang === 'en') await q(`UPDATE users SET lang = $2 WHERE id = $1`, [me.user, b.lang]);
      if (b.name !== undefined && !me.sandbox) { const n = text(b.name, 80, 2, 'Γράψε το όνομά σου.', 'Enter your name.'); await q(`UPDATE users SET name = $2 WHERE id = $1`, [me.user, n]); if (me.member && !me.gone) await q(`UPDATE members SET name = $2 WHERE id = $1`, [me.member, n]); }
      if (b.aiOk !== undefined) await q(`UPDATE users SET ai_ok_at = CASE WHEN $2 THEN now() END WHERE id = $1`, [me.user, !!b.aiOk]);
      if (b.prefs && typeof b.prefs === 'object') { const p = {}; for (const k of ['mail', 'chat', 'weekly', 'tour_me', 'tour_co']) if (typeof b.prefs[k] === 'boolean') p[k] = b.prefs[k]; await q(`UPDATE users SET prefs = prefs || $2 WHERE id = $1`, [me.user, JSON.stringify(p)]); }
      if (b.boxes && typeof b.boxes === 'object') {      /* how this person arranged a dashboard */
        const row = k => [...new Set([].concat(b.boxes[k] || []).filter(x => typeof x === 'string' && /^[a-z]{2,12}$/.test(x)))].slice(0, 20), side = b.boxes.side === 'co' ? 'co' : 'me';
        await q(`UPDATE users SET prefs = prefs || $2 WHERE id = $1`, [me.user, JSON.stringify({ [`boxes_${side}`]: b.boxes.reset ? null : { main: row('main'), aside: row('aside'), off: row('off') } })]);
      }
    });
    sendJson(c.req, c.res);
  });
  on('GET /api/me/export', async c => {                 /* everything we hold about me */
    if (!c.me) throw signIn(); const me = c.me; limit(`mine ${me.user}`, 10, 60);
    const data = await db.system(async q => ({
      exported_at: new Date().toISOString(), account: await q.one(`SELECT login, email, name, lang, verified_at, ai_ok_at, prefs, created_at FROM users WHERE id = $1`, [me.user]),
      companies: await q(`SELECT c.name AS company, m.name, m.title, m.manager, m.joined_at, m.left_at, m.id FROM members m JOIN companies c ON c.id = m.company_id WHERE m.user_id = $1`, [me.user]),
      skills: await q(`SELECT l.member_id, s.name_el, s.name_en, l.start, l.level FROM levels l JOIN skills s ON s.id = l.skill_id JOIN members m ON m.id = l.member_id WHERE m.user_id = $1`, [me.user]),
      proofs: await q(`SELECT p.member_id, s.name_el AS skill, p.kind, p.level, p.note, p.ref, p.link, p.source, p.sent_at, p.state, p.by_name, p.by_title, p.answered_at, p.feedback, p.void_reason FROM proofs p JOIN skills s ON s.id = p.skill_id JOIN members m ON m.id = p.member_id WHERE m.user_id = $1 ORDER BY p.sent_at`, [me.user]),
      goals: await q(`SELECT g.member_id, s.name_el AS skill, g.level, g.due, g.how, g.created_at, g.reached_at, g.dropped_at FROM goals g JOIN skills s ON s.id = g.skill_id JOIN members m ON m.id = g.member_id WHERE m.user_id = $1`, [me.user]),
      certificates: await q(`SELECT c.member_id, c.name, c.issued, c.expires, c.kept, c.removed_at FROM certs c JOIN members m ON m.id = c.member_id WHERE m.user_id = $1`, [me.user]),
      badges: await q(`SELECT b.token, b.person, b.skill_el, b.level, b.confirmed_on, b.created_at, b.revoked_at FROM badges b JOIN members m ON m.id = b.member_id WHERE m.user_id = $1`, [me.user]),
      coach: await q(`SELECT question, answer, created_at FROM coach WHERE user_id = $1 ORDER BY id`, [me.user]), ai_suggestions: await q(`SELECT side, asked, months, data, created_at FROM tips WHERE user_id = $1`, [me.user]), about_my_work: await q(`SELECT side, aim, no AS not_suggested FROM tastes WHERE user_id = $1`, [me.user]),
      plan: await q(`SELECT x.member_id, s.name_el AS skill, x.text, x.due, x.done_at, x.created_at FROM steps x JOIN members m ON m.id = x.member_id LEFT JOIN skills s ON s.id = x.skill_id WHERE m.user_id = $1 AND x.side = 'me' ORDER BY x.created_at`, [me.user]), sign_ins: await q(`SELECT agent, created_at, seen_at FROM sessions WHERE user_id = $1`, [me.user]),
      messages_sent: await q(`SELECT channel, subject, created_at, sent_at FROM outbox WHERE user_id = $1 ORDER BY created_at`, [me.user]),
    }));
    send(c.req, c.res, 200, JSON.stringify(data, null, 1), { 'Content-Type': 'application/json', 'Content-Disposition': 'attachment; filename="liveskill-my-data.json"' });
  });
  /* Deleting the account: private things go at once. What the company confirmed stays in its file under the person's name, because it needs it for audits. */
  on('POST /api/me/delete', async c => {
    const me = c.me; if (!me) throw signIn(); limit(`delete ${me.user}`, 5, 60); const b = await json(c.req);
    const u = await db.system(q => q.one(`SELECT password FROM users WHERE id = $1`, [me.user])); if (u.password === NOPASS) throw new Oops(400, 'Μπαίνετε με Google. Βάλτε πρώτα έναν κωδικό στη σελίδα «Λογαριασμός».', 'You sign in with Google. Set a password on the Account page first.', 'nopass'); if (!await matches(b.password || '', u.password)) throw new Oops(400, 'Ο κωδικός δεν είναι σωστός.', 'The password is not right.', 'wrong');
    await db.system(async q => {
      const own = await q(`SELECT c.name FROM members m JOIN companies c ON c.id = m.company_id WHERE m.user_id = $1 AND m.owner AND NOT c.sandbox`, [me.user]);
      if (own.length) throw new Oops(400, `Είστε υπεύθυνος για: ${own.map(x => x.name).join(', ')}. Διαγράψτε πρώτα την εταιρεία από τις ρυθμίσεις της.`, `You are the owner of: ${own.map(x => x.name).join(', ')}. Delete the company from its settings first.`, 'owner');
      await q(`DELETE FROM proofs WHERE state IN ('wait', 'back') AND member_id IN (SELECT id FROM members WHERE user_id = $1)`, [me.user]); await q(`DELETE FROM steps WHERE side = 'me' AND member_id IN (SELECT id FROM members WHERE user_id = $1)`, [me.user]); await q(`UPDATE badges SET revoked_at = now() WHERE revoked_at IS NULL AND member_id IN (SELECT id FROM members WHERE user_id = $1)`, [me.user]);
      await q(`DELETE FROM ext_users WHERE member_id IN (SELECT id FROM members WHERE user_id = $1)`, [me.user]); await q(`UPDATE members SET email = NULL, left_at = coalesce(left_at, now()), manager = false WHERE user_id = $1`, [me.user]);
      await q(`DELETE FROM users WHERE id = $1`, [me.user]);
    });
    sendJson(c.req, c.res);
  });

  /* ---------- for whoever runs LiveSkill: how much each company uses it, without seeing people or proofs ---------- */
  on('GET /api/admin', async c => {
    if (!c.me?.email || !c.me.verified || !cfg.operators.includes(c.me.email)) throw signIn();
    sendJson(c.req, c.res, await db.system(async q => ({
      companies: await q(`SELECT c.id, c.name, c.type, c.sector, c.created_at AS since, c.active_at IS NOT NULL AS active, CASE WHEN c.active_at IS NULL THEN (SELECT u.name || ', ' || u.login FROM members m JOIN users u ON u.id = m.user_id WHERE m.company_id = c.id AND m.owner LIMIT 1) END AS owner, (SELECT count(*) FROM members WHERE company_id = c.id AND left_at IS NULL) AS people, (SELECT count(*) FROM members WHERE company_id = c.id AND left_at IS NULL AND user_id IS NOT NULL) AS joined,
          (SELECT count(*) FROM proofs WHERE company_id = c.id) AS proofs, (SELECT count(*) FROM proofs WHERE company_id = c.id AND state = 'ok') AS confirmed, (SELECT count(*) FROM goals WHERE company_id = c.id) AS goals, (SELECT count(*) FROM certs WHERE company_id = c.id AND removed_at IS NULL) AS certs,
          (SELECT array_agg(n ORDER BY w) FROM (SELECT w, (SELECT count(*)::int FROM proofs p WHERE p.company_id = c.id AND p.sent_at >= now() - make_interval(days => (w + 1) * 7) AND p.sent_at < now() - make_interval(days => w * 7)) AS n FROM generate_series(0, 5) w) x) AS weeks,
          (SELECT max(s.seen_at) FROM sessions s JOIN members m ON m.id = s.member_id WHERE m.company_id = c.id) AS seen FROM companies c WHERE NOT c.sandbox ORDER BY c.active_at IS NULL DESC, c.created_at DESC LIMIT 500`),
      trials: await q.val(`SELECT count(*) FROM companies WHERE sandbox`), outbox: await q(`SELECT channel, state, count(*) AS n FROM outbox WHERE created_at > now() - interval '7 days' GROUP BY 1, 2 ORDER BY 1, 2`),
      errors: await q(`SELECT channel, error, created_at AS at FROM outbox WHERE state = 'failed' ORDER BY created_at DESC LIMIT 5`), size: await q.val(`SELECT coalesce(sum(size), 0) FROM files`),
    })));
  });
  on('POST /api/admin/activate', async c => {           /* a new company may now add its people, or not any more */
    if (!c.me?.email || !c.me.verified || !cfg.operators.includes(c.me.email)) throw signIn(); const b = await json(c.req);
    if (!await db.system(q => q.count(`UPDATE companies SET active_at = CASE WHEN $2 THEN coalesce(active_at, now()) END WHERE id = $1 AND NOT sandbox`, [idOf(b.id), b.on !== false]))) throw new Oops(404, 'Δεν βρέθηκε.', 'Not found.', 'missing');
    sendJson(c.req, c.res);
  });
}
