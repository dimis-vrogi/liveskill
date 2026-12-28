/* People, certificates and starting levels from the company's own spreadsheet.
   The browser reads the file. Only the rows that the manager approved arrive here, and they are saved all together or not at all. */
import crypto from 'node:crypto';
import { on, Oops, json, send, sendJson, limit, text, whole, id, notFound } from './http.js';
import { opened, manager, who, UNDER, treeRule } from './company.js';
import { login } from './auth.js';
import { certOf } from './work.js';
import { template } from './template.js';
import { bare } from '../public/js/words.js';

const some = (x, most) => (Array.isArray(x) ? x : []).slice(0, most), many = (n, one, more) => `${n} ${n === 1 ? one : more}`;
/* say whose row it was */
const of = (name, work) => { try { return work(); } catch (e) { if (e instanceof Oops && e.status === 400) throw new Oops(400, `${name}: ${e.text[0]}`, `${name}: ${e.text[1]}`, e.code); throw e; } };

export function routes(db) {
  on('POST /api/import', async c => {
    const me = opened(c); limit(`import ${me.company}`, 40, 60); const b = await json(c.req, 3e6), rows = some(b.people, 1000);
    if (!rows.length || rows.length > 300) throw new Oops(400, 'Ένα αρχείο μπορεί να φέρει από 1 έως 300 άτομα.', 'A file can bring in between 1 and 300 people.', 'many');
    const people = rows.map(r => {
      const name = text(r?.name, 80, 2, 'Κάθε άτομο χρειάζεται όνομα.', 'Every person needs a name.');
      return of(name, () => ({ id: r.id ? id(r.id) : null, name, title: text(r.title, 60), lead: text(r.lead, 80), email: r.email ? login(r.email) : null, certs: some(r.certs, 80).map(x => certOf(x || {})), levels: Object.entries(r.levels || {}).slice(0, 80).map(([k, n]) => [k, whole(n, 0, 3)]) }));
    });

    const out = await db.tx(who(c), async q => {
      const team = new Map((await q(`SELECT id, name, title, email, user_id FROM members WHERE left_at IS NULL AND ${UNDER}`)).map(m => [m.id, m])), fresh = people.filter(p => !p.id), said = [];
      for (const p of people) if (p.id && !team.has(p.id)) throw notFound();
      if (team.size + fresh.length > 300) throw new Oops(400, `Μια εταιρεία χωρά έως 300 άτομα. Έχετε ήδη ${team.size}.`, `A company holds up to 300 people. You already have ${team.size}.`, 'many');

      /* people */
      const mails = new Map([...team.values()].filter(m => m.email).map(m => [m.email.toLowerCase(), m.id])); let changed = 0;
      for (const p of people) {
        const old = p.id && team.get(p.id); if (old?.user_id) p.email = null; p.id ||= crypto.randomUUID();
        if (p.email) { const has = mails.get(p.email); if (has && has !== p.id) throw new Oops(409, `Το ${p.email} υπάρχει ήδη στην ομάδα.`, `${p.email} is already in the team.`, 'twice'); mails.set(p.email, p.id); }
        if (old && ((p.title && p.title !== old.title) || (p.email && p.email !== old.email))) { changed++; await q(`UPDATE members SET title = coalesce(nullif($2, ''), title), email = coalesce($3, email) WHERE id = $1`, [p.id, p.title, p.email]); }
        if (old) p.name = old.name;
      }
      if (fresh.length) {
        await q(`INSERT INTO members (id, company_id, name, title, email) SELECT x.id, $1, x.name, x.title, x.email FROM unnest($2::uuid[], $3::text[], $4::text[], $5::text[]) AS x(id, name, title, email)`, [me.company, fresh.map(p => p.id), fresh.map(p => p.name), fresh.map(p => p.title), fresh.map(p => p.email)]);
        const names = fresh.map(p => p.name).join(', '); said.push([`${fresh.length === 1 ? 'Νέο άτομο' : 'Νέα άτομα'} από Excel: ${names}`, `${fresh.length === 1 ? 'New person' : 'New people'} from Excel: ${names}`]);
      }

      /* who is above whom, by name: someone who was already here, or somebody else in the same file */
      const key = x => bare(x).split(' ').sort().join(' ');
      if (people.some(p => p.lead)) {
        const all = await q(`SELECT id, name, lead_id, owner FROM members WHERE left_at IS NULL AND ${UNDER}`);
        for (const p of people.filter(p => p.lead)) {
          const to = all.filter(m => key(m.name) === key(p.lead)), own = all.find(m => m.id === p.id); if (to.length !== 1 || !own || own.owner || own.id === me.member || to[0].id === own.id || to[0].id === own.lead_id) continue;
          await q(`UPDATE members SET lead_id = $2 WHERE id = $1`, [p.id, to[0].id]); said.push([`${p.name}: αναφέρεται πλέον σε: ${to[0].name}`, `${p.name} now reports to ${to[0].name}`]); if (!fresh.includes(p)) changed++;
        }
      }

      /* certificates: a later expiry date renews the one with the same name */
      const ids = people.map(p => p.id), held = await q(`SELECT id, member_id, name, issued, expires, kept FROM certs WHERE member_id = ANY($1::uuid[]) AND removed_at IS NULL ORDER BY expires DESC NULLS FIRST`, [ids]), add = []; let renewed = 0;
      for (const p of people) {
        const mine = held.filter(x => x.member_id === p.id), got = [];
        for (const v of p.certs) {
          const [name, issued, expires, renew, kept] = v, old = mine.find(x => bare(x.name) === bare(name)); if (got.some(x => bare(x) === bare(name))) continue; got.push(name);
          if (!old) { add.push([p.id, ...v]); p.new = [...(p.new || []), name]; continue; } if (!expires || (old.expires && expires <= old.expires)) continue;
          await q(`UPDATE certs SET issued = coalesce($2, issued), expires = $3, renew = $4, kept = CASE WHEN $5 = '' THEN kept ELSE $5 END WHERE id = $1`, [old.id, issued, expires, renew, kept]); renewed++;
          said.push([`Πιστοποιητικό, ${p.name}: ${old.name}, ισχύει έως ${expires} (πριν: ${old.expires || 'χωρίς λήξη'})`, `Certificate, ${p.name}: ${old.name}, valid until ${expires} (before: ${old.expires || 'no expiry'})`]);
        }
        if (p.new) said.push([`Νέα πιστοποιητικά, ${p.name}: ${p.new.join(', ')}`, `New certificates, ${p.name}: ${p.new.join(', ')}`]);
      }
      if (add.length) await q(`INSERT INTO certs (company_id, member_id, name, issued, expires, renew, kept) SELECT $1, x.m, x.n, x.i, x.e, x.r, x.k FROM unnest($2::uuid[], $3::text[], $4::date[], $5::date[], $6::boolean[], $7::text[]) AS x(m, n, i, e, r, k)`, [me.company, ...[0, 1, 2, 3, 4, 5].map(i => add.map(x => x[i]))]);

      /* starting levels. "+Name" is a skill that the list did not have */
      const skills = new Map((await q(`SELECT id, name_el, name_en FROM skills WHERE archived_at IS NULL`)).map(s => [s.id, s])), own = new Map(); let born = 0;
      for (const key of new Set(people.flatMap(p => p.levels.map(x => x[0])).filter(k => k[0] === '+'))) {
        const name = text(key.slice(1), 60, 2, 'Γράψτε το όνομα της δεξιότητας.', 'Enter the skill’s name.'), have = [...skills.values()].find(s => [s.name_el, s.name_en].some(x => bare(x) === bare(name))); if (have) { own.set(key, have.id); continue; }
        if (skills.size >= 60) throw new Oops(400, 'Μια λίστα χωρά έως 60 δεξιότητες.', 'A list holds up to 60 skills.', 'many');
        const sid = await q.val(`INSERT INTO skills (company_id, name_el, name_en, good_el, good_en, need, tech, pos) VALUES ($1, $2, $2, '', '', 2, true, (SELECT coalesce(max(pos), 0) + 1 FROM skills)) RETURNING id`, [me.company, name]);
        skills.set(sid, { id: sid, name_el: name, name_en: name }); own.set(key, sid); born++; said.push([`Νέα δεξιότητα: ${name}`, `New skill: ${name}`]);
      }
      const start = new Map((await q(`SELECT member_id, skill_id, start FROM levels WHERE member_id = ANY($1::uuid[])`, [ids])).map(l => [`${l.member_id} ${l.skill_id}`, l.start])), set = new Map();
      for (const p of people) {
        const el = [], en = [];
        for (const [k, n] of p.levels) { const s = skills.get(own.get(k) || k); if (!s) throw notFound(); const at = `${p.id} ${s.id}`, was = set.get(at)?.[2] ?? start.get(at) ?? null; if (was === n) continue; set.set(at, [p.id, s.id, n]); el.push(`${s.name_el} ${was ?? '–'} → ${n}`); en.push(`${s.name_en} ${was ?? '–'} → ${n}`); }
        if (el.length) said.push([`Αρχικά επίπεδα, ${p.name}: ${el.join(', ')}`, `Starting levels, ${p.name}: ${en.join(', ')}`]);
      }
      const levels = [...set.values()]; if (levels.length) await q(`INSERT INTO levels (company_id, member_id, skill_id, start) SELECT $1, x.m, x.s, x.n FROM unnest($2::uuid[], $3::uuid[], $4::smallint[]) AS x(m, s, n) ON CONFLICT (member_id, skill_id) DO UPDATE SET start = excluded.start`, [me.company, ...[0, 1, 2].map(i => levels.map(x => x[i]))]);

      const sum = [[fresh.length, 'νέο άτομο', 'νέα άτομα', 'new person', 'new people'], [add.length, 'νέο πιστοποιητικό', 'νέα πιστοποιητικά', 'new certificate', 'new certificates'], [renewed, 'ανανέωση', 'ανανεώσεις', 'renewal', 'renewals'], [levels.length, 'αρχικό επίπεδο', 'αρχικά επίπεδα', 'starting level', 'starting levels'], [changed, 'αλλαγή στοιχείων', 'αλλαγές στοιχείων', 'changed detail', 'changed details']].filter(x => x[0]);
      if (sum.length) { said.push([`Εισαγωγή από Excel: ${sum.map(x => many(x[0], x[1], x[2])).join(', ')}`, `Import from Excel: ${sum.map(x => many(x[0], x[3], x[4])).join(', ')}`]);
        await q(`INSERT INTO history (company_id, actor, text_el, text_en) SELECT $1, $2, x.el, x.en FROM unnest($3::text[], $4::text[]) AS x(el, en)`, [me.company, me.member_name, said.map(x => x[0].slice(0, 900)), said.map(x => x[1].slice(0, 900))]); }
      return { people: fresh.length, changed, certs: add.length, renewed, levels: levels.length, skills: born };
    }).catch(treeRule);
    sendJson(c.req, c.res, out);
  });

  /* An Excel file with the right headings. It already holds the team, so it is also a way to change many things at once. */
  on('GET /api/import/template', async c => {
    const me = manager(c); limit(`template ${me.user}`, 60, 60); const L = me.lang === 'en' ? 1 : 0;
    const file = await db.tx(who(c), async q => template(L, {
      type: me.type, usual: me.certs, company: me.company_name, people: await q(`SELECT id, name, title, email, (SELECT name FROM members x WHERE x.id = m.lead_id) AS lead FROM members m WHERE left_at IS NULL AND ${UNDER} ORDER BY owner DESC, created_at, name`), skills: await q(`SELECT id, name_el, name_en, tech FROM skills WHERE archived_at IS NULL ORDER BY tech DESC, pos, created_at`),
      levels: await q(`SELECT member_id, skill_id, start FROM levels WHERE start IS NOT NULL`), certs: await q(`SELECT c.name, c.issued, c.expires, c.kept, m.name AS person FROM certs c JOIN members m ON m.id = c.member_id WHERE c.removed_at IS NULL AND m.left_at IS NULL ORDER BY m.name, c.name`),
    }));
    const name = ['LiveSkill ομάδα', 'LiveSkill team'][L];
    send(c.req, c.res, 200, file, { 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Content-Disposition': `attachment; filename="LiveSkill team.xlsx"; filename*=UTF-8''${encodeURIComponent(name)}.xlsx` });
  });
}
