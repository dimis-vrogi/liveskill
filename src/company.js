/* The company: its skill list, its people, its settings, its history. Only managers reach these, except where noted. */
import { cfg } from './config.js';
import { on, Oops, json, sendJson, send, limit, text, whole, id, signIn, noRight, notFound, site } from './http.js';
import { TYPES, SHARED, KINDS, kindOf, nearest, sectorName } from '../public/js/content.js';
import { login, newToken, matches, NOPASS } from './auth.js';
import { writeMail } from './mail.js';
import { moreOf } from '../public/js/suggest.js';
import { levelNames, readyNames } from '../public/js/levelnames.js';
import { bare } from '../public/js/words.js';

/* ---------- who may do what ---------- */
export const who = c => ({ user: c.me.user, member: c.me.member, company: c.me.company, manager: c.me.manager });
export function member(c) { if (!c.me) throw signIn(); if (!c.me.member) throw noRight(); return c.me; }
export function active(c) { const me = member(c); if (me.gone) throw new Oops(403, 'Δεν ανήκεις πια σε αυτή την εταιρεία. Το αρχείο σου μένει δικό σου.', 'You are no longer in this company. Your record stays yours.', 'gone'); return me; }
export function manager(c) { const me = active(c); if (!me.manager) throw noRight(); return me; }
/* a company that nobody has activated yet looks around, but does not add people */
export function opened(c) { const me = manager(c); if (!me.active) throw new Oops(403, 'Θα προσθέσετε άτομα μόλις ενεργοποιηθεί η εταιρεία σας. Μέχρι τότε δείτε πώς δουλεύει με τη φανταστική ομάδα.', 'You can add people as soon as your company is activated. Until then, see how it works with the invented team.', 'inactive'); return me; }
/* the rows of whoever is asking and of the people below them (see migrations/007-hierarchy.sql) */
export const UNDER = `(id = mem() OR id = ANY(below()))`;
export const treeRule = e => {
  if (e.code === 'LS005') throw new Oops(400, 'Δεν γίνεται να αναφέρεται σε κάποιον που είναι κάτω από αυτόν.', 'A person cannot report to someone who is below them.', 'circle');
  if (e.code === 'LS004') throw new Oops(403, 'Αυτό το αλλάζει μόνο ο εργοδότης.', 'Only the employer changes this.', 'right'); if (e.code === 'LS003') throw notFound(); throw e;
};
export const note = (q, me, el, en) => q(`INSERT INTO history (company_id, actor, text_el, text_en) VALUES ($1, $2, $3, $4)`, [me.company, me.member_name, el, en]);

/* ---------- skills that a manager adds ---------- */
/* one text for both languages, or [Greek, English] */
const two = (v, most, least, ...say) => { const x = Array.isArray(v) ? [text(v[0], most, least, ...say), text(v[1], most)] : [text(v, most, least, ...say), '']; return [x[0], x[1] || x[0]]; };
const practiceOf = v => { if (!Array.isArray(v)) return null; const p = [two(v[0], 240), two(v[1], 240)]; return p.some(x => x[0]) ? p.map(x => x[0] ? x : null) : null; };
/* the employer's own names for levels 1, 2 and 3. Empty, or the same as the ready one: null */
export function levelsOf(v, key) { if (!Array.isArray(v)) return null; const own = readyNames(key), x = [0, 1, 2].map(i => { const p = two(v[i], 40); return !p[0] || (p[0] === own[i][0] && p[1] === own[i][1]) ? null : p; }); return x.some(Boolean) ? x : null; }
/* ready: the key of one of ours, which is already in both languages. A name that is one of ours counts as that one too */
function readSkill(b) {
  const m = b?.ready ? moreOf(b.ready) : null, need = whole(b?.need ?? 2, 1, 20); if (m) return { key: m.key, name: m.name, good: m.good, safe: m.safe || ['', ''], practice: null, need };
  const name = two(b?.name, 60, 2, 'Γράψτε το όνομα της δεξιότητας.', 'Enter the skill’s name.'); return { key: null, name, good: two(b.good, 160), safe: two(b.safe, 200), practice: practiceOf(b.practice), levels: levelsOf(b.levels), need };
}
async function addSkills(q, me, list) {
  const old = await q(`SELECT key, name_el, name_en FROM skills WHERE archived_at IS NULL`), have = new Set(old.flatMap(s => [bare(s.name_el), bare(s.name_en)])), keys = new Set(old.map(s => s.key).filter(Boolean)), ids = []; let pos = await q.val(`SELECT coalesce(max(pos), 0) FROM skills`);
  for (const s of list) {
    if (s.key && keys.has(s.key) && list.length === 1) { const o = old.find(x => x.key === s.key); throw new Oops(409, `Υπάρχει ήδη στη λίστα με το όνομα «${o.name_el}».`, `It is already on the list, under the name “${o.name_en}”.`, 'twice'); }
    if (s.name.some(n => have.has(bare(n))) || (s.key && keys.has(s.key))) continue; if (old.length + ids.length >= 60) throw new Oops(400, 'Μια λίστα χωρά έως 60 δεξιότητες.', 'A list holds up to 60 skills.', 'many');
    ids.push(await q.val(`INSERT INTO skills (company_id, key, name_el, name_en, good_el, good_en, safe_el, safe_en, practice, need, tech, pos, levels) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, true, $11, $12) RETURNING id`, [me.company, s.key, ...s.name, ...s.good, ...s.safe, s.practice && JSON.stringify(s.practice), s.need, ++pos, s.levels ? JSON.stringify(s.levels) : null])); s.name.forEach(n => have.add(bare(n))); if (s.key) keys.add(s.key);
    await q(`UPDATE steps SET done_at = now() WHERE side = 'co' AND done_at IS NULL AND wish <> '' AND lower(wish) IN (lower($1), lower($2))`, s.name);      /* whoever asked for it got it */
    await note(q, me, `Νέα δεξιότητα: ${s.name[0]}`, `New skill: ${s.name[1]}`);
  }
  return ids;
}

/* ---------- a new company ---------- */
export async function addReadySkills(q, company, type) {
  const have = new Set((await q(`SELECT key FROM skills WHERE company_id = $1 AND key IS NOT NULL AND archived_at IS NULL`, [company])).map(r => r.key));
  const ready = [...TYPES[type].skills.map(s => ({ ...s, tech: true })), ...SHARED.map(s => ({ ...s, tech: false }))];
  let pos = await q.val(`SELECT coalesce(max(pos), 0) FROM skills WHERE company_id = $1`, [company]);
  for (const s of ready) if (!have.has(s.id)) await q(`INSERT INTO skills (company_id, key, name_el, name_en, good_el, good_en, safe_el, safe_en, tech, pos) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
    [company, s.id, s.name[0], s.name[1], s.good[0], s.good[1], s.safe?.[0] || '', s.safe?.[1] || '', s.tech, ++pos]);
}
/* the ready skills of a sector go, unless someone already has a level, a proof or a goal in them. What the company picked or wrote itself stays */
export const dropUnused = (q, type) => q(`UPDATE skills s SET archived_at = now() WHERE key = ANY($1) AND archived_at IS NULL AND NOT EXISTS (SELECT 1 FROM levels WHERE skill_id = s.id AND level > 0) AND NOT EXISTS (SELECT 1 FROM proofs WHERE skill_id = s.id) AND NOT EXISTS (SELECT 1 FROM goals WHERE skill_id = s.id AND dropped_at IS NULL)`, [TYPES[type].skills.map(x => x.id)]);
/* what they do: one of our sectors, or their own words. Their own words keep their name and start from the nearest ready list */
export function sectorOf(b) { if (b.type !== 'other') return { type: kindOf(b.type), sector: '' }; const sector = text(b.sector, 60, 3, 'Γράψτε με τι ασχολείται η εταιρεία.', 'Write what the company does.'); return { type: nearest(sector) || 'other', sector }; }
export async function createCompany(q, { name, type, sector = '', user, person, title, sandbox = false, active = true }) {
  const company = await q.val(`INSERT INTO companies (name, type, sandbox, active_at, sector) VALUES ($1, $2, $3, CASE WHEN $4 THEN now() END, $5) RETURNING id`, [name, type, sandbox, active || sandbox, sector]);
  await addReadySkills(q, company, type);
  if (sandbox) return { company };
  const m = await q.val(`INSERT INTO members (company_id, user_id, name, title, email, manager, owner, joined_at) VALUES ($1, $2, $3, $4, (SELECT email FROM users WHERE id = $2), true, true, now()) RETURNING id`, [company, user, person, title]);
  await q(`INSERT INTO history (company_id, actor, text_el, text_en) VALUES ($1, $2, 'Δημιουργία εταιρείας', 'Company created')`, [company, person]);
  return { company, member: m };
}

export function routes(db) {
  /* ---------- skill list ---------- */
  on('POST /api/skills', async c => {
    const me = manager(c), one = await json(c.req), s = readSkill(one), added = await db.tx(who(c), q => addSkills(q, me, [s])); if (!added.length) throw new Oops(409, 'Αυτή η δεξιότητα υπάρχει ήδη.', 'This skill is already on the list.', 'twice');
    sendJson(c.req, c.res, { id: added[0] });
  });
  /* several at once: from the ready ones, or from what the AI proposed. certs: the certificates that are usual in their own sector */
  on('POST /api/skills/many', async c => {
    const me = manager(c), b = await json(c.req), list = (Array.isArray(b.skills) ? b.skills : []).slice(0, 30).map(readSkill), certs = me.sandbox || !Array.isArray(b.certs) ? null : b.certs.slice(0, 8).map(x => two(x, 80)).filter(x => x[0]);
    const added = await db.tx(who(c), async q => {
      if (b.tidy && !me.sandbox) await dropUnused(q, me.type); if (certs) await q(`UPDATE companies SET certs = $2 WHERE id = $1`, [me.company, JSON.stringify(certs)]);
      return addSkills(q, me, list);
    });
    sendJson(c.req, c.res, { added: added.length });
  });
  on('POST /api/skills/:id', async c => {
    const me = manager(c), b = await json(c.req), sid = id(c.p.id);
    await db.tx(who(c), async q => {
      const s = await q.one(`SELECT * FROM skills WHERE id = $1 AND archived_at IS NULL`, [sid]); if (!s) throw notFound();
      if (b.name !== undefined) {
        /* a pair sets both languages. One text sets the language of whoever writes it, and the other one too if both said the same */
        const say = ['Γράψτε το όνομα της δεξιότητας.', 'Enter the skill’s name.'], en = me.lang === 'en', one = Array.isArray(b.name) ? null : text(b.name, 60, 2, ...say), same = s.name_el === s.name_en;
        const n = one === null ? two(b.name, 60, 2, ...say) : same ? [one, one] : en ? [s.name_el, one] : [one, s.name_en];
        if (n[0] !== s.name_el || n[1] !== s.name_en) {
          const x = (await q(`SELECT name_el, name_en FROM skills WHERE id <> $1 AND archived_at IS NULL`, [sid])).some(o => [o.name_el, o.name_en].some(y => n.some(z => bare(y) === bare(z)))); if (x) throw new Oops(409, 'Υπάρχει ήδη δεξιότητα με αυτό το όνομα.', 'Another skill already has this name.', 'twice');
          await q(`UPDATE skills SET name_el = $2, name_en = $3 WHERE id = $1`, [sid, ...n]); await note(q, me, `Η δεξιότητα «${s.name_el}» έγινε «${n[0]}»`, `The skill “${s.name_en}” became “${n[1]}”`);
        }
      }
      if (b.need !== undefined) await q(`UPDATE skills SET need = $2 WHERE id = $1`, [sid, whole(b.need, 1, 20)]);
      /* a plain text that is what one of the two languages already says changes nothing, so the other one is kept */
      const put = async (k, most) => { if (b[k] === undefined) return; const v = two(b[k], most); if (!Array.isArray(b[k]) && [s[`${k}_el`], s[`${k}_en`]].includes(v[0])) return; await q(`UPDATE skills SET ${k}_el = $2, ${k}_en = $3 WHERE id = $1`, [sid, ...v]); };
      await put('good', 160); await put('safe', 200); if (b.practice !== undefined) await q(`UPDATE skills SET practice = $2 WHERE id = $1`, [sid, b.practice && practiceOf(b.practice) ? JSON.stringify(practiceOf(b.practice)) : null]);
      if (b.levels !== undefined) { const v = levelsOf(b.levels, s.key), was = levelNames({ key: s.key, levels: s.levels }), now = levelNames({ key: s.key, levels: v }); if (JSON.stringify(was) !== JSON.stringify(now)) { await q(`UPDATE skills SET levels = $2 WHERE id = $1`, [sid, v ? JSON.stringify(v) : null]); const say = i => now.slice(1).map((x, n) => `${n + 1} ${x[i]}`).join(', '); await note(q, me, `Επίπεδα της δεξιότητας «${s.name_el}»: ${say(0)}`, `Levels of the skill “${s.name_en}”: ${say(1)}`); } }
    });
    sendJson(c.req, c.res);
  });
  on('POST /api/skills/:id/remove', async c => {
    const me = manager(c), sid = id(c.p.id);
    await db.tx(who(c), async q => { const s = await q.one(`UPDATE skills SET archived_at = now() WHERE id = $1 AND archived_at IS NULL RETURNING name_el, name_en`, [sid]); if (!s) throw notFound(); await note(q, me, `Αφαιρέθηκε η δεξιότητα «${s.name_el}»`, `Skill removed: “${s.name_en}”`); });
    sendJson(c.req, c.res);
  });
  on('POST /api/skills/:id/restore', async c => {
    manager(c); await db.tx(who(c), async q => { if (!await q.count(`UPDATE skills SET archived_at = NULL WHERE id = $1`, [id(c.p.id)])) throw notFound(); }); sendJson(c.req, c.res);
  });

  /* ---------- people ---------- */
  on('POST /api/people', async c => {                   /* one person or a pasted list */
    const me = opened(c);
    const b = await json(c.req), rows = Array.isArray(b.people) ? b.people : [b];
    if (!rows.length || rows.length > 150) throw new Oops(400, 'Προσθέστε από 1 έως 150 άτομα τη φορά.', 'Add between 1 and 150 people at a time.', 'many');
    const clean = rows.map(r => ({ name: text(r.name, 80, 2, 'Κάθε άτομο χρειάζεται όνομα.', 'Every person needs a name.'), title: text(r.title, 60), email: r.email ? login(r.email) : null, lead: r.lead ? id(r.lead) : null }));
    const ids = await db.tx(who(c), async q => {
      const n = await q.sys(s => s.val(`SELECT count(*) FROM members WHERE left_at IS NULL AND company_id = $1`, [me.company])); if (n + clean.length > 300) throw new Oops(400, 'Μια εταιρεία χωρά έως 300 άτομα.', 'A company holds up to 300 people.', 'many');
      const have = new Set((await q.sys(s => s(`SELECT lower(email) AS e FROM members WHERE left_at IS NULL AND email IS NOT NULL AND company_id = $1`, [me.company]))).map(r => r.e)), out = [];
      for (const p of clean) {
        if (p.email && have.has(p.email)) throw new Oops(409, `Το ${p.email} υπάρχει ήδη στην ομάδα.`, `${p.email} is already in the team.`, 'twice');
        if (p.email) have.add(p.email);
        const m = await q.val(`INSERT INTO members (company_id, name, title, email, lead_id) VALUES ($1, $2, $3, $4, $5) RETURNING id`, [me.company, p.name, p.title, p.email, p.lead]); out.push(m);
      }
      await note(q, me, clean.length === 1 ? `Νέο άτομο: ${clean[0].name}` : `Προστέθηκαν ${clean.length} άτομα`, clean.length === 1 ? `New person: ${clean[0].name}` : `${clean.length} people added`);
      return out;
    }).catch(treeRule);
    sendJson(c.req, c.res, { ids });
  });
  on('POST /api/people/:id', async c => {
    const me = manager(c), b = await json(c.req), pid = id(c.p.id);
    await db.tx(who(c), async q => {
      const p = await q.one(`SELECT * FROM members WHERE id = $1 AND ${UNDER}`, [pid]); if (!p) throw notFound();
      const name = b.name === undefined ? p.name : text(b.name, 80, 2, 'Γράψτε το όνομα.', 'Enter the name.'), title = b.title === undefined ? p.title : text(b.title, 60);
      const email = b.email === undefined || p.user_id ? p.email : (b.email ? login(b.email) : null);
      let boss = p.manager;
      if (b.manager !== undefined && !!b.manager !== p.manager) {
        if (p.owner) throw new Oops(400, 'Ο εργοδότης έχει πάντα πλήρη πρόσβαση.', 'The employer always has full access.', 'owner'); if (!me.owner) throw noRight();
        boss = !!b.manager; await note(q, me, boss ? `${p.name}: απέκτησε πλήρη πρόσβαση στην εταιρεία` : `${p.name}: δεν έχει πια πλήρη πρόσβαση στην εταιρεία`, boss ? `${p.name} now has full access to the company` : `${p.name} no longer has full access to the company`);
      }
      let lead = p.lead_id;
      if (b.lead !== undefined && !p.owner && id(b.lead) !== lead) {
        lead = id(b.lead); const to = await q.one(`SELECT name FROM members WHERE id = $1 AND left_at IS NULL`, [lead]); if (!to) throw notFound(); if (pid === me.member) throw noRight();
        await note(q, me, `${p.name}: αναφέρεται πλέον σε: ${to.name}`, `${p.name} now reports to ${to.name}`);
      }
      await q(`UPDATE members SET name = $2, title = $3, email = $4, manager = $5, lead_id = $6 WHERE id = $1`, [pid, name, title, email, boss, lead]);
    }).catch(treeRule);
    sendJson(c.req, c.res);
  });
  /* Starting levels: the company's own estimate before there is any proof. null means "not part of the job". */
  on('POST /api/people/:id/levels', async c => {        /* whoever is above, or the employer for themselves */
    const me = active(c), b = await json(c.req), pid = id(c.p.id), set = Object.entries(b.levels || {}).slice(0, 80);
    await db.tx(who(c), async q => {
      const p = await q.one(`SELECT name FROM members WHERE id = $1 AND left_at IS NULL AND ${UNDER}`, [pid]); if (!p) throw me.manager ? notFound() : noRight(); if (pid === me.member && !me.manager) throw noRight();
      const said = [[], []];
      for (const [sid, v] of set) {
        const s = await q.one(`SELECT id, name_el, name_en FROM skills WHERE id = $1 AND archived_at IS NULL`, [id(sid)]); if (!s) throw notFound();
        const n = v === null ? null : whole(v, 0, 3), old = (await q.one(`SELECT start FROM levels WHERE member_id = $1 AND skill_id = $2`, [pid, s.id]))?.start ?? null;
        if (n === old) continue;
        await q(`INSERT INTO levels (company_id, member_id, skill_id, start) VALUES ($1, $2, $3, $4) ON CONFLICT (member_id, skill_id) DO UPDATE SET start = excluded.start`, [me.company, pid, s.id, n]);
        said[0].push(`${s.name_el} ${old ?? '–'} → ${n ?? '–'}`); said[1].push(`${s.name_en} ${old ?? '–'} → ${n ?? '–'}`);
      }
      if (said[0].length) await note(q, me, `Αρχικά επίπεδα, ${p.name}: ${said[0].join(', ')}`.slice(0, 600), `Starting levels, ${p.name}: ${said[1].join(', ')}`.slice(0, 600));
    });
    sendJson(c.req, c.res);
  });
  /* An invitation link. By email if there is an address and email is on, otherwise a link to send by Viber, WhatsApp or on paper. */
  on('POST /api/people/:id/invite', async c => {
    const me = manager(c), b = await json(c.req), pid = id(c.p.id); limit(`invite ${me.company}`, 300, 1440);
    if (me.sandbox) throw new Oops(400, 'Στη δοκιμή δεν στέλνονται προσκλήσεις.', 'The trial team does not send invitations.', 'sandbox');
    const out = await db.system(async q => {
      const p = await q.one(`SELECT m.*, u.email AS user_email FROM members m LEFT JOIN users u ON u.id = m.user_id WHERE m.id = $1 AND m.company_id = $2 AND m.left_at IS NULL AND (m.id = $3 OR m.id = ANY(below_of($3, true)))`, [pid, me.company, me.member]); if (!p) throw notFound();
      if (p.user_id && p.user_email) throw new Oops(400, 'Έχει ήδη μπει. Αν ξέχασε τον κωδικό, τον αλλάζει από τη σελίδα σύνδεσης.', 'This person already joined. A forgotten password is changed from the sign-in page.', 'joined');
      if (b.mail) {
        if (!cfg.mailOn) throw new Oops(503, 'Τα email δεν έχουν ρυθμιστεί. Αντιγράψτε τον σύνδεσμο.', 'Email is not set up. Copy the link instead.', 'mail');
        if (!me.verified) throw new Oops(403, 'Επιβεβαιώστε πρώτα το δικό σας email. Μέχρι τότε αντιγράψτε τον σύνδεσμο.', 'Confirm your own email first. Until then, copy the link.', 'verify');
        if (!p.email?.includes('@')) throw new Oops(400, 'Δεν υπάρχει email γι’ αυτό το άτομο.', 'There is no email for this person.', 'login');
      }
      const t = await newToken(q, 'invite', 24 * 14, { member: pid, data: { mailed: !!b.mail, again: !!p.user_id } }), url = `${site(c.req)}/join/${t}`;
      await q(`UPDATE members SET invited_at = now() WHERE id = $1`, [pid]);
      if (p.user_id) await q(`INSERT INTO history (company_id, actor, text_el, text_en) VALUES ($1, $2, $3, $4)`, [me.company, me.member_name, `Νέος σύνδεσμος εισόδου για: ${p.name}`, `New sign-in link for: ${p.name}`]);
      if (b.mail) await writeMail(q, { to: p.email, lang: me.lang, name: p.name, kind: 'invite', url, company: me.company_name, by: me.member_name });
      return b.mail ? { sent: p.email } : { url };
    });
    sendJson(c.req, c.res, out);
  });
  on('POST /api/people/:id/leave', async c => {         /* left the company: keeps the record, loses the company's pages */
    const me = manager(c), pid = id(c.p.id);
    await db.tx(who(c), async q => {
      const p = await q.one(`SELECT name, owner FROM members WHERE id = $1 AND left_at IS NULL AND ${UNDER}`, [pid]); if (!p) throw notFound();
      if (p.owner) throw new Oops(400, 'Ο εργοδότης δεν μπορεί να αφαιρεθεί.', 'The employer cannot be removed.', 'owner');
      await q(`UPDATE members SET left_at = now(), manager = false WHERE id = $1`, [pid]); await note(q, me, `${p.name}: έφυγε από την εταιρεία`, `${p.name} left the company`);
      await q.sys(async s => {
        await s(`DELETE FROM tokens WHERE member_id = $1`, [pid]); await s(`DELETE FROM ext_users WHERE member_id = $1`, [pid]);
        await s(`UPDATE proofs SET ask_id = NULL WHERE ask_id = $1 AND state = 'wait'`, [pid]); await s(`DELETE FROM proofs WHERE member_id = $1 AND state = 'wait'`, [pid]);
        await s(`UPDATE goals SET dropped_at = now() WHERE member_id = $1 AND reached_at IS NULL AND dropped_at IS NULL`, [pid]);
      });
    });
    sendJson(c.req, c.res);
  });
  on('POST /api/people/:id/back', async c => {
    const me = manager(c), pid = id(c.p.id);
    await db.tx(who(c), async q => { const p = await q.one(`UPDATE members SET left_at = NULL WHERE id = $1 AND left_at IS NOT NULL AND ${UNDER} RETURNING name`, [pid]); if (!p) throw notFound(); await note(q, me, `${p.name}: επέστρεψε στην εταιρεία`, `${p.name} came back to the company`); });
    sendJson(c.req, c.res);
  });
  on('POST /api/people/:id/delete', async c => {        /* remove a person who never joined, e.g. added by mistake */
    const me = manager(c), pid = id(c.p.id);
    await db.tx(who(c), async q => {
      const p = await q.one(`SELECT name, user_id, owner, lead_id FROM members WHERE id = $1 AND ${UNDER}`, [pid]); if (!p) throw notFound();
      if (p.user_id || p.owner || await q.one(`SELECT 1 FROM proofs WHERE member_id = $1`, [pid])) throw new Oops(400, 'Έχει ήδη μπει στην εταιρεία. Επιλέξτε «Έφυγε», ώστε να μείνει το αρχείο.', 'This person already joined. Choose “Left the company” so the record stays.', 'joined');
      await q.sys(async s => { await s(`UPDATE members SET lead_id = $2 WHERE lead_id = $1`, [pid, p.lead_id]); await s(`DELETE FROM members WHERE id = $1`, [pid]); }); await note(q, me, `Διαγράφηκε από τη λίστα: ${p.name}`, `Removed from the list: ${p.name}`);
    });
    sendJson(c.req, c.res);
  });

  /* ---------- settings ---------- */
  on('POST /api/company', async c => {
    const me = manager(c), b = await json(c.req);
    await db.tx(who(c), async q => {
      if (b.name !== undefined) await q(`UPDATE companies SET name = $2 WHERE id = $1`, [me.company, text(b.name, 80, 2, 'Γράψτε το όνομα της εταιρείας.', 'Enter the company’s name.')]);
      if (b.badge_name !== undefined) await q(`UPDATE companies SET badge_name = $2 WHERE id = $1`, [me.company, !!b.badge_name]);
      if (b.ai !== undefined) { await q(`UPDATE companies SET ai = $2 WHERE id = $1`, [me.company, !!b.ai]); await note(q, me, b.ai ? 'Επιτράπηκε το AI για προτάσεις και προπονητή' : 'Απενεργοποιήθηκε το AI για προτάσεις και προπονητή', b.ai ? 'AI was allowed for suggestions and the coach' : 'AI was turned off for suggestions and the coach'); }
      const now = KINDS.includes(b.type) && !me.sandbox && sectorOf(b);
      if (now && (now.type !== me.type || now.sector !== me.sector)) {
        await q(`UPDATE companies SET type = $2, sector = $3, certs = '[]' WHERE id = $1`, [me.company, now.type, now.sector]); const label = sectorName(now.type, now.sector);
        if (now.type !== me.type) { await dropUnused(q, me.type); await addReadySkills(q, me.company, now.type); }
        await note(q, me, `Κλάδος: ${label[0]}`, `Sector: ${label[1]}`);
      }
    });
    sendJson(c.req, c.res);
  });
  on('GET /api/history', async c => { manager(c); sendJson(c.req, c.res, await db.tx(who(c), q => q(`SELECT actor, text_el, text_en, at FROM history ORDER BY id DESC LIMIT 300`))); });

  on('GET /api/company/export', async c => {            /* everything the company may see, in one file */
    const me = manager(c); limit(`export ${me.company}`, 10, 60);
    const data = await db.tx(who(c), async q => ({
      company: await q.one(`SELECT name, type, sector, about, certs, created_at FROM companies`), exported_at: new Date().toISOString(),
      people: await q(`SELECT id, name, title, email, lead_id AS reports_to, manager AS full_access, joined_at, left_at FROM members WHERE ${UNDER} ORDER BY name`), skills: await q(`SELECT id, name_el, name_en, good_el, good_en, safe_el, safe_en, practice, levels, need, tech, archived_at FROM skills ORDER BY pos`),
      levels: await q(`SELECT member_id, skill_id, start, proof, level FROM levels`),
      confirmed_proofs: await q(`SELECT id, member_id, skill_id, kind, level, note, ref, link, sent_at, state, by_name, by_title, outside, answered_at, feedback, void_name, void_at, void_reason FROM proofs WHERE state IN ('ok', 'void') ORDER BY sent_at`),
      goals: await q(`SELECT member_id, skill_id, level, due, how, created_at, reached_at, dropped_at FROM goals`), team_goals: await q(`SELECT skill_id, people, level, due, reached_at, dropped_at FROM team_goals`),
      certificates: await q(`SELECT member_id, name, issued, expires, kept, removed_at FROM certs`), plan: await q(`SELECT text, wish, due, done_at, created_at FROM steps WHERE side = 'co' ORDER BY created_at`), history: await q(`SELECT actor, text_el, text_en, at FROM history ORDER BY id`),
    }));
    await db.tx(who(c), q => note(q, me, 'Εξαγωγή όλων των στοιχείων', 'All data exported'));
    send(c.req, c.res, 200, JSON.stringify(data, null, 1), { 'Content-Type': 'application/json', 'Content-Disposition': 'attachment; filename="liveskill-company.json"' });
  });
  on('POST /api/company/delete', async c => {
    const me = manager(c), b = await json(c.req); if (!me.owner) throw noRight(); limit(`delete ${me.user}`, 5, 60);
    const u = await db.system(q => q.one(`SELECT password FROM users WHERE id = $1`, [me.user]));
    if (u.password === NOPASS) throw new Oops(400, 'Μπαίνετε με Google. Βάλτε πρώτα έναν κωδικό στη σελίδα «Λογαριασμός».', 'You sign in with Google. Set a password on the Account page first.', 'nopass'); if (!await matches(b.password || '', u.password)) throw new Oops(400, 'Ο κωδικός δεν είναι σωστός.', 'The password is not right.', 'wrong');
    if (String(b.name || '').trim() !== me.company_name) throw new Oops(400, 'Γράψτε το όνομα της εταιρείας ακριβώς όπως φαίνεται.', 'Type the company’s name exactly as shown.', 'name');
    await db.system(q => q(`DELETE FROM companies WHERE id = $1`, [me.company])); sendJson(c.req, c.res);
  });
}
