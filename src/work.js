/* The daily work: proofs, confirmations, goals, certificates, badges, summaries. */
import { cfg, random } from './config.js';
import { on, Oops, json, sendJson, send, body, limit, text, whole, day, id, notFound, noRight } from './http.js';
import { who, member, active, manager, note, UNDER } from './company.js';
import { TYPES, RENEWED } from '../public/js/content.js';
import { tell } from './tell.js';
import { linkName, linkTitle } from './links.js';

export const OUT = me => me.lang === 'en' ? ' (outside the company)' : ' (εκτός εταιρείας)';
const ruleBroken = e => {
  if (e.code === 'LS001') throw new Oops(403, 'Την απόδειξη την επιβεβαιώνει κάποιος άλλος.', 'Someone else has to confirm this proof.', 'self');
  if (e.code === 'LS002') throw new Oops(403, 'Επιβεβαιώνει μόνο όποιος έχει ήδη αυτό το επίπεδο.', 'Only someone who already has this level can confirm it.', 'level');
  if (e.code === 'LS003') throw notFound();
  throw e;
};

/* What a certificate may hold: name, issued, expires, renewed by law, where the paper is */
export const certOf = b => { const name = text(b.name, 80, 2, 'Γράψτε το όνομα του πιστοποιητικού.', 'Enter the certificate’s name.'), issued = day(b.issued, true), expires = day(b.expires, true); if (issued && expires && expires < issued) throw new Oops(400, 'Η λήξη είναι πριν από την έκδοση.', 'It expires before it was issued.', 'date'); return [name, issued, expires, !!(expires && RENEWED.test(name)), text(b.kept, 80)]; };

/* ---------- pictures and documents ---------- */
const magic = b => b.length > 12 && (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? 'image/jpeg' : b.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')) ? 'image/png'
  : b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP' ? 'image/webp' : b.subarray(0, 5).toString() === '%PDF-' ? 'application/pdf' : null);

/* everyone in the company who can confirm this for somebody else. The sender does not get their names */
const ables = (q, skill, level, not) => q.sys(async x => (await x(`SELECT l.member_id FROM levels l JOIN members m ON m.id = l.member_id WHERE l.skill_id = $1 AND l.level >= $2 AND l.member_id <> $3 AND m.left_at IS NULL ORDER BY l.level DESC, m.created_at`, [skill, level, not])).map(r => r.member_id));
/* Sends a proof. Used by the website, by Slack and by Teams. */
export async function sendProof(db, w, p) {
  const out = await db.tx(w, async q => {
    const s = await q.one(`SELECT id, name_el, name_en FROM skills WHERE id = $1 AND archived_at IS NULL`, [id(p.skill)]); if (!s) throw notFound();
    const level = whole(p.level, 1, 3), able = await ables(q, s.id, level, w.member);
    /* nobody has the level yet: the proof waits for the starting levels, or for someone outside the company */
    let ask = p.ask ? id(p.ask) : null; if (ask && !(able.includes(ask) && await q.one(`SELECT 1 FROM can_confirm() WHERE skill_id = $1 AND member_id = $2`, [s.id, ask]))) throw new Oops(400, 'Αυτός ο συνάδελφος δεν μπορεί να επιβεβαιώσει αυτό το επίπεδο.', 'This colleague cannot confirm this level.', 'ask');
    if (!ask && p.choose && able.length) {                             /* from Slack and Teams: ask whoever has the fewest waiting */
      const load = Object.fromEntries((await q.sys(x => x(`SELECT ask_id, count(*) AS n FROM proofs WHERE state = 'wait' AND ask_id = ANY($1) GROUP BY ask_id`, [able]))).map(r => [r.ask_id, r.n]));
      ask = able.sort((a, b) => (load[a] || 0) - (load[b] || 0))[0];
    }
    const file = p.file ? await q.one(`SELECT id FROM files WHERE id = $1 AND member_id = $2 AND proof_id IS NULL`, [id(p.file), w.member]) : null;
    const note = text(p.note, 500), link = text(p.link, 600), ref = text(p.ref, 120) || (link ? linkName(link) : '');
    if (link && !linkName(link)) throw new Oops(400, 'Ο σύνδεσμος δεν μοιάζει σωστός. Πρέπει να αρχίζει με https://', 'The link doesn’t look right. It should start with https://', 'link');
    if (!note && !link && !file) throw new Oops(400, 'Πρόσθεσε μια φωτογραφία, έναν σύνδεσμο ή μία γραμμή για το τι έκανες.', 'Add a photo, a link or one line about what you did.', 'empty');
    const pid = await q.val(`INSERT INTO proofs (company_id, member_id, skill_id, kind, level, note, ref, link, source, ask_id) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id`,
      [w.company, w.member, s.id, text(p.kind, 20, 2) || 'other', level, note, ref, link, p.source || 'web', ask]);
    if (file) await q(`UPDATE files SET proof_id = $2 WHERE id = $1`, [file.id, pid]);
    if (!able.length) await q.sys(async x => tell(x, await x.val(`SELECT above_of($1)`, [w.member]), 'levels', { key: `levels ${s.id} ${new Date().toISOString().slice(0, 10)}`, skill: [s.name_el, s.name_en], path: '/app/confirm' }));
    else await q.sys(x => tell(x, ask ? [ask] : able.slice(0, 5), 'ask', { key: `ask ${pid}`, by: w.name, skill: [s.name_el, s.name_en], level, path: ask ? '/app/today' : '/app/today' }));
    return { id: pid, ask, alone: !able.length, link, ref, skill: [s.name_el, s.name_en] };
  }).catch(ruleBroken);
  if (out.link) linkTitle(out.link).then(t => t && db.system(q => q(`UPDATE proofs SET ref = $2 WHERE id = $1`, [out.id, t])).catch(() => {}));   /* a public pull request gets its title, a little later */
  return out;
}

export function routes(db) {
  on('POST /api/files', async c => {
    const me = active(c); limit(`file ${me.member}`, 60, 60);
    const b = await body(c.req, 8e6), mime = magic(b);
    if (!mime) throw new Oops(415, 'Ανεβάστε φωτογραφία (JPG, PNG) ή PDF.', 'Upload a photo (JPG, PNG) or a PDF.', 'type');
    const name = text(decodeURIComponent(String(c.req.headers['x-name'] || '')), 120).replace(/[\\/:*?"<>|]/g, ' ') || (mime === 'application/pdf' ? 'file.pdf' : 'photo.jpg');
    const used = await db.system(q => q.one(`SELECT count(*) AS n, coalesce(sum(size), 0) AS size, (SELECT coalesce(sum(size), 0) FROM files) AS everyone FROM files WHERE company_id = $1`, [me.company]));
    if (+used.everyone + b.length > cfg.filesInAll * 1e6) { console.log('files: the space for everyone is full (FILES_MB_TOTAL)'); throw new Oops(413, 'Δεν χωρούν άλλα αρχεία αυτή τη στιγμή. Στείλε την απόδειξη με έναν σύνδεσμο ή μία γραμμή.', 'There is no room for more files right now. Send the proof with a link or one line.', 'full'); }
    if (me.sandbox ? used.n >= 10 : used.size + b.length > cfg.filesPerCompany * 1e6) throw new Oops(413, me.sandbox ? 'Η δοκιμή χωρά έως 10 αρχεία.' : 'Ο χώρος της εταιρείας για αρχεία γέμισε. Μιλήστε με τον υπεύθυνο.', me.sandbox ? 'A trial holds up to 10 files.' : 'The company’s space for files is full. Talk to your manager.', 'full');
    const f = await db.tx(who(c), q => q.val(`INSERT INTO files (company_id, member_id, name, mime, size, data) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`, [me.company, me.member, name, mime, b.length, b]));
    sendJson(c.req, c.res, { id: f, mime, name });
  });
  on('GET /api/files/:id', async c => {
    member(c); const f = await db.tx(who(c), q => q.one(`SELECT name, mime, data FROM files WHERE id = $1`, [id(c.p.id)])); if (!f) throw notFound();
    send(c.req, c.res, 200, Buffer.from(f.data), { 'Content-Type': f.mime, 'Cache-Control': 'private, max-age=86400, immutable', 'Content-Security-Policy': "default-src 'none'; sandbox", 'Content-Disposition': `${f.mime === 'application/pdf' ? 'attachment' : 'inline'}; filename*=UTF-8''${encodeURIComponent(f.name)}` });
  });

  on('POST /api/proofs', async c => {
    const me = active(c); limit(`proof ${me.member}`, 60, 60); const b = await json(c.req);
    if (!TYPES[me.type].kinds.some(k => k.id === b.kind) && !['photo', 'file', 'link'].includes(b.kind)) b.kind = 'other';
    sendJson(c.req, c.res, await sendProof(db, { ...who(c), name: me.member_name }, { ...b, source: 'web', choose: false }));
  });
  on('POST /api/proofs/:id/answer', async c => {
    const me = active(c), b = await json(c.req), pid = id(c.p.id), fb = text(b.feedback, 300, 3, 'Γράψε μία γραμμή πρώτα, έστω «Πολύ καθαρή δουλειά».', 'Write one line first, even “Very clean work”.');
    await answerProof(db, { ...who(c), name: me.member_name, title: me.title }, pid, !!b.ok, fb); sendJson(c.req, c.res);
  });
  on('POST /api/proofs/:id/ask', async c => {           /* the sender asks someone else */
    const me = active(c), b = await json(c.req), pid = id(c.p.id), to = b.member ? id(b.member) : null; limit(`ask ${me.member}`, 30, 60);
    await db.tx(who(c), async q => {
      const p = await q.one(`SELECT p.*, s.name_el, s.name_en FROM proofs p JOIN skills s ON s.id = p.skill_id WHERE p.id = $1 AND p.member_id = $2 AND p.state = 'wait'`, [pid, me.member]); if (!p) throw notFound();
      const all = await ables(q, p.skill_id, p.level, me.member), ok = to ? await q.one(`SELECT 1 FROM can_confirm() WHERE skill_id = $1 AND member_id = $2 AND level >= $3`, [p.skill_id, to, p.level]) && to !== me.member : all.length;      /* no name: anyone who has the level */
      if (!ok) throw new Oops(400, 'Αυτός ο συνάδελφος δεν μπορεί να επιβεβαιώσει αυτό το επίπεδο.', 'This colleague cannot confirm this level.', 'ask');
      await q(`UPDATE proofs SET ask_id = $2, nudged_at = NULL WHERE id = $1`, [pid, to]);
      await q.sys(x => tell(x, to ? [to] : all.slice(0, 5), 'ask', { key: `ask ${pid} ${to || 'any'}`, by: me.member_name, skill: [p.name_el, p.name_en], level: p.level, path: '/app/today' }));
    }).catch(ruleBroken);
    sendJson(c.req, c.res);
  });
  on('POST /api/proofs/:id/remove', async c => {        /* the sender takes back a proof that is not confirmed */
    const me = member(c); if (!await db.tx(who(c), q => q.count(`DELETE FROM proofs WHERE id = $1 AND member_id = $2 AND state IN ('wait', 'back')`, [id(c.p.id), me.member]))) throw notFound(); sendJson(c.req, c.res);
  });
  on('POST /api/proofs/:id/void', async c => {          /* a confirmation given by mistake: only whoever gave it, or someone above */
    const me = active(c), b = await json(c.req), pid = id(c.p.id), why = text(b.reason, 200, 3, 'Γράψτε έναν σύντομο λόγο.', 'Write a short reason.');
    await db.tx(who(c), async q => {
      const p = await q.one(`SELECT p.member_id, p.by_id, p.level, coalesce(m.name, '–') AS name, s.name_el, s.name_en FROM proofs p LEFT JOIN members m ON m.id = p.member_id JOIN skills s ON s.id = p.skill_id WHERE p.id = $1 AND p.state = 'ok'`, [pid]);
      if (!p || p.member_id === me.member) throw notFound(); if (p.by_id !== me.member && !await q.one(`SELECT 1 WHERE $1::uuid = ANY(below())`, [p.member_id])) throw noRight();
      await q(`UPDATE proofs SET state = 'void', void_name = $2, void_at = now(), void_reason = $3 WHERE id = $1`, [pid, me.member_name, why]);
      await note(q, me, `Ανακλήθηκε επιβεβαίωση: ${p.name}, ${p.name_el}, επίπεδο ${p.level}. Λόγος: ${why}`, `Confirmation withdrawn: ${p.name}, ${p.name_en}, level ${p.level}. Reason: ${why}`);
      await q.sys(x => tell(x, [p.member_id], 'void', { key: `void ${pid}`, by: me.member_name, skill: [p.name_el, p.name_en], level: p.level, text: why, path: '/app/skills' }));
    }).catch(ruleBroken);
    sendJson(c.req, c.res);
  });
  on('POST /api/proofs/:id/nudge', async c => {         /* someone above reminds the colleague who was asked; the content stays hidden */
    const me = active(c), pid = id(c.p.id); if (!await db.tx(who(c), async q => { const of = await q.sys(x => x.val(`SELECT member_id FROM proofs WHERE id = $1 AND company_id = $2`, [pid, me.company])); return of && q.one(`SELECT 1 WHERE $1::uuid = ANY(below())`, [of]); })) throw me.manager ? notFound() : noRight(); limit(`nudge ${pid}`, 1, 720);
    await db.system(async q => {
      const p = await q.one(`SELECT p.ask_id, p.level, s.name_el, s.name_en FROM proofs p JOIN skills s ON s.id = p.skill_id WHERE p.id = $1 AND p.company_id = $2 AND p.state = 'wait'`, [pid, me.company]); if (!p) throw notFound();
      if (p.ask_id) await tell(q, [p.ask_id], 'nudge', { key: `nudge ${pid} ${new Date().toISOString().slice(0, 10)}`, skill: [p.name_el, p.name_en], level: p.level, path: '/app/today' });
      await q(`UPDATE proofs SET nudged_at = now() WHERE id = $1`, [pid]);
    });
    sendJson(c.req, c.res);
  });

  /* ---------- goals ---------- */
  const later = async (q, d) => { if (d <= await q.val(`SELECT today()`)) throw new Oops(400, 'Διάλεξε μια μελλοντική ημερομηνία.', 'Choose a future date.', 'date'); return d; };
  on('POST /api/goals', async c => {
    const me = active(c), b = await json(c.req), sid = id(b.skill), level = whole(b.level, 1, 3), due = day(b.due), how = text(b.how, 160, 3, 'Γράψε ένα μικρό βήμα, π.χ. «Δύο δουλειές μαζί με έναν συνάδελφο».', 'Write one small step, e.g. “Two jobs with a colleague”.');
    await db.tx(who(c), async q => {
      await later(q, due); if (!await q.one(`SELECT 1 FROM skills WHERE id = $1 AND archived_at IS NULL`, [sid])) throw notFound();
      if (((await q.one(`SELECT level FROM levels WHERE member_id = $1 AND skill_id = $2`, [me.member, sid]))?.level ?? 0) >= level) throw new Oops(400, 'Έχεις ήδη αυτό το επίπεδο. Διάλεξε το επόμενο.', 'You already have this level. Choose the next one.', 'level');
      if (await q.val(`SELECT count(*) FROM goals WHERE member_id = $1 AND reached_at IS NULL AND dropped_at IS NULL`, [me.member]) >= 10) throw new Oops(400, 'Δέκα στόχοι μαζί είναι πολλοί. Κλείσε πρώτα έναν.', 'Ten goals at once is a lot. Finish one first.', 'many');
      await q(`UPDATE goals SET dropped_at = now() WHERE member_id = $1 AND skill_id = $2 AND reached_at IS NULL AND dropped_at IS NULL`, [me.member, sid]);
      await q(`INSERT INTO goals (company_id, member_id, skill_id, level, due, how) VALUES ($1, $2, $3, $4, $5, $6)`, [me.company, me.member, sid, level, due, how]);
    }).catch(ruleBroken);
    sendJson(c.req, c.res);
  });
  on('POST /api/goals/:id', async c => {
    active(c); const b = await json(c.req);
    await db.tx(who(c), async q => {
      if (b.due !== undefined) await later(q, day(b.due));
      if (!await q.count(`UPDATE goals SET due = coalesce($2, due), how = coalesce($3, how) WHERE id = $1 AND member_id = mem() AND dropped_at IS NULL`, [id(c.p.id), b.due ? day(b.due) : null, b.how ? text(b.how, 160) : null])) throw notFound();
    });
    sendJson(c.req, c.res);
  });
  on('POST /api/goals/:id/remove', async c => { member(c); if (!await db.tx(who(c), q => q.count(`UPDATE goals SET dropped_at = now() WHERE id = $1 AND member_id = mem() AND dropped_at IS NULL`, [id(c.p.id)]))) throw notFound(); sendJson(c.req, c.res); });

  on('POST /api/team-goals', async c => {
    const me = manager(c), b = await json(c.req), sid = id(b.skill), people = whole(b.people, 1, 100), level = whole(b.level ?? 2, 1, 3), due = day(b.due);
    await db.tx(who(c), async q => {
      await later(q, due); const s = await q.one(`SELECT name_el, name_en FROM skills WHERE id = $1 AND archived_at IS NULL`, [sid]); if (!s) throw notFound();
      const all = await q.sys(x => x.val(`SELECT count(*) FROM members WHERE left_at IS NULL AND company_id = $1`, [me.company])); if (people > all) throw new Oops(400, `Η ομάδα έχει ${all} άτομα.`, `The team has ${all} people.`, 'number');
      if ((await ables(q, sid, level, '00000000-0000-0000-0000-000000000000')).length >= people) throw new Oops(400, 'Αυτό το έχετε ήδη πετύχει. Βάλτε μεγαλύτερο αριθμό.', 'You have already reached this. Set a higher number.', 'done');
      await q(`UPDATE team_goals SET dropped_at = now() WHERE skill_id = $1 AND reached_at IS NULL AND dropped_at IS NULL`, [sid]);
      await q(`INSERT INTO team_goals (company_id, skill_id, people, level, due) VALUES ($1, $2, $3, $4, $5)`, [me.company, sid, people, level, due]);
      await note(q, me, `Ομαδικός στόχος: ${people} άτομα στη δεξιότητα «${s.name_el}», επίπεδο ${level}`, `Team goal: ${people} people in “${s.name_en}”, level ${level}`);
    }).catch(ruleBroken);
    sendJson(c.req, c.res);
  });
  on('POST /api/team-goals/:id/remove', async c => { manager(c); if (!await db.tx(who(c), q => q.count(`UPDATE team_goals SET dropped_at = now() WHERE id = $1 AND dropped_at IS NULL`, [id(c.p.id)]))) throw notFound(); sendJson(c.req, c.res); });

  /* ---------- certificates ---------- */
  on('POST /api/certs', async c => {
    const me = active(c), b = await json(c.req), pid = b.member ? id(b.member) : me.member;
    await db.tx(who(c), async q => { const p = await q.one(`SELECT name FROM members WHERE id = $1 AND ${UNDER}`, [pid]); if (!p) throw me.manager ? notFound() : noRight(); const v = certOf(b); await q(`INSERT INTO certs (company_id, member_id, name, issued, expires, renew, kept) VALUES ($1, $2, $3, $4, $5, $6, $7)`, [me.company, pid, ...v]); await note(q, me, `Νέο πιστοποιητικό, ${p.name}: ${v[0]}`, `New certificate, ${p.name}: ${v[0]}`); }).catch(ruleBroken);
    sendJson(c.req, c.res);
  });
  on('POST /api/certs/:id', async c => {
    const me = active(c), b = await json(c.req), cid = id(c.p.id);
    await db.tx(who(c), async q => {
      const x = await q.one(`SELECT c.*, m.name AS person FROM certs c JOIN members m ON m.id = c.member_id WHERE c.id = $1 AND c.removed_at IS NULL`, [cid]); if (!x) throw notFound();
      const v = certOf({ name: x.name, issued: x.issued, expires: x.expires, kept: x.kept, ...b }); await q(`UPDATE certs SET name = $2, issued = $3, expires = $4, renew = $5, kept = $6 WHERE id = $1`, [cid, ...v]);
      await note(q, me, `Πιστοποιητικό, ${x.person}: ${v[0]}, ισχύει έως ${v[2] || 'χωρίς λήξη'} (πριν: ${x.expires || 'χωρίς λήξη'})`, `Certificate, ${x.person}: ${v[0]}, valid until ${v[2] || 'no expiry'} (before: ${x.expires || 'no expiry'})`);
    });
    sendJson(c.req, c.res);
  });
  on('POST /api/certs/:id/remove', async c => {
    const me = active(c); await db.tx(who(c), async q => { const x = await q.one(`UPDATE certs SET removed_at = now() WHERE id = $1 AND removed_at IS NULL RETURNING name, member_id`, [id(c.p.id)]); if (!x) throw notFound(); const p = await q.one(`SELECT name FROM members WHERE id = $1`, [x.member_id]); await note(q, me, `Αφαιρέθηκε πιστοποιητικό, ${p.name}: ${x.name}`, `Certificate removed, ${p.name}: ${x.name}`); });
    sendJson(c.req, c.res);
  });

  /* ---------- badges ---------- */
  on('POST /api/badges', async c => {
    const me = member(c), b = await json(c.req), sid = id(b.skill);
    const t = await db.tx(who(c), async q => {
      const p = await q.one(`SELECT p.level, p.answered_at::date AS day, s.name_el, s.name_en FROM proofs p JOIN skills s ON s.id = p.skill_id WHERE p.member_id = $1 AND p.skill_id = $2 AND p.state = 'ok' AND p.level >= 2 ORDER BY p.level DESC, p.answered_at LIMIT 1`, [me.member, sid]);
      if (!p) throw new Oops(400, 'Σήμα παίρνει μια δεξιότητα με επιβεβαιωμένη απόδειξη, από το επίπεδο 2 και πάνω.', 'A badge needs a confirmed proof at level 2 or above.', 'level');
      await q(`UPDATE badges SET revoked_at = now() WHERE member_id = $1 AND skill_id = $2 AND revoked_at IS NULL`, [me.member, sid]); const token = random(12);
      await q(`INSERT INTO badges (token, company_id, member_id, skill_id, person, skill_el, skill_en, level, confirmed_on) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`, [token, me.company, me.member, sid, (!me.sandbox && text(b.person, 80)) || me.member_name, p.name_el, p.name_en, p.level, p.day]); return token;
    });
    sendJson(c.req, c.res, { token: t });
  });
  on('POST /api/badges/:id/remove', async c => { member(c); if (!await db.tx(who(c), q => q.count(`UPDATE badges SET revoked_at = now() WHERE id = $1 AND revoked_at IS NULL`, [id(c.p.id)]))) throw notFound(); sendJson(c.req, c.res); });

  /* ---------- six-month summary: the employee and those above them see exactly the same ---------- */
  on('GET /api/summary', async c => {
    const me = member(c), pid = id(c.url.searchParams.get('member') || me.member), from = day(c.url.searchParams.get('from')), to = day(c.url.searchParams.get('to'));
    sendJson(c.req, c.res, await db.tx(who(c), async q => {
      const p = await q.one(`SELECT id, name, title FROM members WHERE id = $1 AND ${UNDER}`, [pid]); if (!p) throw me.manager ? notFound() : noRight();
      const at = d => q(`SELECT s.id, s.name_el, s.name_en, l.start, (SELECT max(p.level) FROM proofs p WHERE p.member_id = $1 AND p.skill_id = s.id AND p.state = 'ok' AND (p.answered_at AT TIME ZONE 'Europe/Athens')::date < $2::date) AS proof FROM levels l JOIN skills s ON s.id = l.skill_id WHERE l.member_id = $1 AND s.archived_at IS NULL ORDER BY s.tech DESC, s.pos`, [pid, d]);
      const next = new Date(Date.parse(to) + 864e5).toISOString().slice(0, 10), a = await at(from), z = await at(next);
      return {
        person: p, from, to, skills: z.map((s, i) => ({ id: s.id, name: [s.name_el, s.name_en], before: Math.max(a[i].start ?? 0, a[i].proof ?? 0), after: Math.max(s.start ?? 0, s.proof ?? 0) })),
        proofs: await q(`SELECT p.skill_id AS s, p.level AS n, p.kind AS k, p.ref, p.note, p.answered_at AS at, p.by_name || CASE WHEN p.outside THEN $4 ELSE '' END AS by, p.feedback AS fb FROM proofs p WHERE p.member_id = $1 AND p.state = 'ok' AND (p.answered_at AT TIME ZONE 'Europe/Athens')::date BETWEEN $2 AND $3 ORDER BY p.answered_at`, [pid, from, to, OUT(me)]),
        goals: await q(`SELECT skill_id AS s, level AS n, due, reached_at FROM goals WHERE member_id = $1 AND dropped_at IS NULL AND ((reached_at IS NOT NULL AND reached_at::date BETWEEN $2 AND $3) OR (due BETWEEN $2 AND $3)) ORDER BY due`, [pid, from, to]),
        certs: await q(`SELECT name, issued, expires FROM certs WHERE member_id = $1 AND removed_at IS NULL AND issued BETWEEN $2 AND $3 ORDER BY issued`, [pid, from, to]),
      };
    }));
  });
}

/* Someone confirms a proof or sends it back with a comment */
export async function answerProof(db, w, pid, ok, feedback) {
  await db.tx(w, async q => {
    const p = await q.one(`SELECT p.member_id, p.level, p.skill_id, s.name_el, s.name_en FROM proofs p JOIN skills s ON s.id = p.skill_id WHERE p.id = $1 AND p.state = 'wait'`, [pid]);
    if (!p) throw new Oops(409, 'Η απόδειξη δεν περιμένει πια. Ίσως απάντησε ήδη κάποιος άλλος.', 'This proof is no longer waiting. Someone else may have answered it.', 'answered');
    const n = await q.count(`UPDATE proofs SET state = $2, by_id = $3, by_name = $4, by_title = $5, answered_at = now(), feedback = $6 WHERE id = $1 AND state = 'wait'`, [pid, ok ? 'ok' : 'back', w.member, w.name, w.title || '', feedback]);
    if (!n) throw new Oops(409, 'Η απόδειξη δεν περιμένει πια.', 'This proof is no longer waiting.', 'answered');
    await q.sys(x => tell(x, [p.member_id], ok ? 'ok' : 'back', { key: `answer ${pid}`, by: w.name, skill: [p.name_el, p.name_en], level: p.level, text: feedback, path: ok ? '/app/skills' : '/app/today' }));
  }).catch(ruleBroken);
}
