/* When nobody in the company has the level of a proof, its sender can ask someone outside: a customer, a partner, a former employer.
   They get a link that shows this one proof, say who they are, and confirm it or send it back. It is always marked as confirmed from outside. */
import { on, Oops, send, sendJson, body, limit, address, site, redirect, text, id, notFound } from './http.js';
import { active, who, note } from './company.js';
import { newToken, readToken } from './auth.js';
import { page, trouble, lang } from './pages.js';
import { tell } from './tell.js';
import { esc } from '../public/js/art.js';
import { MEANS, TYPES } from '../public/js/content.js';
import { levelNames } from '../public/js/levelnames.js';
import { linkName } from './links.js';

const over = ['Ο σύνδεσμος έληξε ή η απόδειξη έχει ήδη απαντηθεί.', 'This link has expired, or the proof was already answered.'];
/* whoever in the team could confirm it instead */
export const inside = (q, p) => q.sys(x => x(`SELECT l.member_id FROM levels l JOIN members m ON m.id = l.member_id WHERE l.skill_id = $1 AND l.level >= $2 AND l.member_id <> $3 AND m.left_at IS NULL`, [p.skill_id, p.level, p.member_id]));

export function routes(db) {
  on('POST /api/proofs/:id/vouch', async c => {
    const me = active(c), pid = id(c.p.id); limit(`vouch ${me.member}`, 20, 1440); if (me.sandbox) throw new Oops(403, 'Στη δοκιμή δεν βγαίνουν σύνδεσμοι προς τα έξω.', 'A trial does not make links for people outside.', 'sandbox');
    const url = await db.tx(who(c), async q => {
      const p = await q.one(`SELECT id, skill_id, level, member_id FROM proofs WHERE id = $1 AND member_id = $2 AND state = 'wait'`, [pid, me.member]); if (!p) throw notFound();
      if ((await inside(q, p)).length) throw new Oops(400, 'Κάποιος στην ομάδα έχει ήδη αυτό το επίπεδο. Η απόδειξη περιμένει εκείνον.', 'Someone in the team already has this level. The proof is waiting for them.', 'inside');
      return q.sys(async x => { await x(`DELETE FROM tokens WHERE kind = 'vouch' AND data->>'proof' = $1`, [pid]); return `${site(c.req)}/v/${await newToken(x, 'vouch', 24 * 14, { member: me.member, data: { proof: pid } })}`; });
    });
    sendJson(c.req, c.res, { url });
  });

  const find = async (q, t) => { const k = await readToken(q, 'vouch', t); return k && q.one(`SELECT p.id, p.member_id, p.company_id, p.level, p.kind, p.note, p.link, p.ref, p.sent_at, p.skill_id, m.name, m.user_id, m.left_at, c.name AS company, c.type, s.name_el, s.name_en, s.good_el, s.good_en, s.key, s.levels, f.mime, f.name AS file
    FROM proofs p JOIN members m ON m.id = p.member_id JOIN companies c ON c.id = p.company_id JOIN skills s ON s.id = p.skill_id LEFT JOIN files f ON f.proof_id = p.id WHERE p.id = $1 AND p.state = 'wait' AND m.left_at IS NULL LIMIT 1`, [k.data.proof]); };
  const show = (c, p, err = '', was = {}) => {
    const L = lang(c), t = (el, en) => [el, en][L], skill = L ? p.name_en : p.name_el, good = L ? p.good_en : p.good_el, own = c.me?.user && c.me.user === p.user_id, here = `/v/${c.p.token}`, kind = TYPES[p.type].kinds.find(k => k.id === p.kind)?.name[L];
    return page(L, t('Επιβεβαίωση δεξιότητας', 'Confirm a skill'), `<h1>${t(`${esc(p.name)} ζητά τη γνώμη σας`, `${esc(p.name)} asks for your opinion`)}</h1>
      <p style="margin-top:10px">${t(`Στην εταιρεία ${esc(p.company)} δεν υπάρχει ακόμη κάποιος που να μπορεί να το κρίνει. Αν έχετε δει αυτή τη δουλειά και την ξέρετε καλά, χρειάζεται ένα λεπτό.`, `Nobody at ${esc(p.company)} can judge this yet. If you have seen this work and know it well, it takes a minute.`)}</p>
      <div class="mine stack" style="margin-top:20px"><h2 style="margin:0">${esc(skill)}, ${t('επίπεδο', 'level')} ${p.level}</h2><p><b>${t('Αυτό σημαίνει', 'This means')}:</b> ${esc(levelNames({ key: p.key, levels: p.levels })[p.level][L])}, ${esc(MEANS[p.level][L])}</p>${good ? `<p><b>${t('Καλή απόδειξη', 'A good proof')}:</b> ${esc(good)}</p>` : ''}</div>
      <h2 style="margin-top:26px">${t('Τι έστειλε', 'What they sent')}</h2>${kind ? `<p class="mut">${esc(kind)}</p>` : ''}${p.note ? `<p style="white-space:pre-line">${esc(p.note)}</p>` : ''}${p.mime ? p.mime.startsWith('image/') ? `<p style="margin-top:12px"><img src="${here}/file" alt="${t('Η φωτογραφία της απόδειξης', 'The photo of the proof')}" style="max-width:100%;max-height:520px;border-radius:12px"></p>` : `<p><a href="${here}/file">${t('Άνοιγμα εγγράφου', 'Open the document')}: ${esc(p.file)}</a></p>` : ''}${p.link && linkName(p.link) ? `<p><a href="${esc(p.link)}" target="_blank" rel="noopener noreferrer nofollow">${esc(p.ref || p.link)}</a></p>` : ''}
      ${own ? `<p class="mine" style="margin-top:24px">${t('Αυτή είναι η δική σου απόδειξη. Στείλε τον σύνδεσμο σε κάποιον που ξέρει τη δουλειά.', 'This is your own proof. Send the link to someone who knows the work.')}</p>` : `<form method="post" action="${here}" class="stack" style="margin-top:28px;max-width:560px"><h2>${t('Η γνώμη σας', 'Your opinion')}</h2>${err ? `<p class="err" role="alert">${esc(err)}</p>` : ''}
        <div><label for="n">${t('Ονοματεπώνυμο', 'Full name')}</label><input type="text" id="n" name="name" maxlength="80" required autocomplete="name" value="${esc(was.name || '')}"></div>
        <div><label for="r">${t('Πώς γνωρίζετε τη δουλειά;', 'How do you know this work?')}</label><input type="text" id="r" name="role" maxlength="80" required placeholder="${t('π.χ. Πελάτης, Μηχανικός έργου', 'e.g. Customer, Site engineer')}" value="${esc(was.role || '')}"></div>
        <div><label for="f">${t('Μία γραμμή σχόλιο', 'One line of comment')}</label><input type="text" id="f" name="feedback" maxlength="300" required value="${esc(was.feedback || '')}"></div>
        <label style="display:grid;grid-template-columns:22px minmax(0,1fr);gap:12px;font-weight:400"><input type="checkbox" name="true" value="1" required style="width:20px;height:20px"><span>${t('Ξέρω να κάνω αυτή τη δουλειά τουλάχιστον σε αυτό το επίπεδο και λέω τη γνώμη μου ειλικρινά.', 'I can do this work at this level or above, and this is my honest opinion.')}</span></label>
        <div class="row"><button class="btn" name="answer" value="ok">${t('Το επιβεβαιώνω', 'I confirm it')}</button><button class="btn line" name="answer" value="back">${t('Όχι ακόμη', 'Not yet')}</button></div>
        <p class="small mut">${t('Το όνομα, η ιδιότητα και το σχόλιό σας μένουν στο αρχείο, με τη σημείωση «εκτός εταιρείας». Αν επιβεβαιώσετε, τα βλέπουν ο εργαζόμενος και η εταιρεία, αλλιώς μόνο ο εργαζόμενος. Δεν χρειάζεται λογαριασμός.', 'Your name, role and comment stay in the record, marked “outside the company”. If you confirm, the employee and the company see them; otherwise only the employee does. You don’t need an account.')} <a href="/privacy${L ? '?lang=en' : ''}" target="_blank">${t('Απόρρητο', 'Privacy')}</a></p></form>`}`, c.me, `${here}?lang=${t('en', 'el')}`);
  };
  const gone = c => send(c.req, c.res, 410, trouble(c, over));
  on('GET /v/:token', async c => { limit(`v ${address(c.req)}`, 60, 60); const p = await db.system(q => find(q, c.p.token)); return p ? send(c.req, c.res, 200, show(c, p)) : gone(c); });
  on('GET /v/:token/file', async c => {
    limit(`v ${address(c.req)}`, 60, 60); const f = await db.system(async q => { const p = await find(q, c.p.token); return p && q.one(`SELECT name, mime, data FROM files WHERE proof_id = $1 LIMIT 1`, [p.id]); }); if (!f) return gone(c);
    send(c.req, c.res, 200, Buffer.from(f.data), { 'Content-Type': f.mime, 'Cache-Control': 'private, no-store', 'Content-Security-Policy': "default-src 'none'; sandbox", 'Content-Disposition': `${f.mime === 'application/pdf' ? 'attachment' : 'inline'}; filename*=UTF-8''${encodeURIComponent(f.name)}` });
  });
  on('POST /v/:token', async c => {
    limit(`v ${address(c.req)}`, 60, 60); const f = new URLSearchParams((await body(c.req, 8000)).toString()), was = Object.fromEntries(f), p = await db.system(q => find(q, c.p.token)), L = lang(c); if (!p) return gone(c);
    if (c.me?.user && c.me.user === p.user_id) return send(c.req, c.res, 403, show(c, p)); let name, role, fb;
    try {
      name = text(was.name, 80, 3, 'Γράψτε το ονοματεπώνυμό σας.', 'Enter your full name.'); role = text(was.role, 80, 2, 'Γράψτε πώς γνωρίζετε τη δουλειά.', 'Write how you know this work.'); fb = text(was.feedback, 300, 3, 'Γράψτε μία γραμμή σχόλιο.', 'Write one line of comment.');
      if (!f.get('true')) throw new Oops(400, 'Επιβεβαιώστε ότι γνωρίζετε αυτή τη δουλειά.', 'Please state that you know this work.', 'true'); if (!['ok', 'back'].includes(was.answer)) throw new Oops(400, 'Διαλέξτε μία απάντηση.', 'Choose an answer.', 'answer');
    } catch (e) { if (!e.text) throw e; return send(c.req, c.res, 400, show(c, p, e.text[L], was)); }
    const ok = was.answer === 'ok', done = await db.system(async q => {
      if (!await q.count(`UPDATE proofs SET outside = true, state = $2, by_name = $3, by_title = $4, feedback = $5, answered_at = now() WHERE id = $1 AND state = 'wait'`, [p.id, was.answer, name, role, fb])) return false;
      await q(`DELETE FROM tokens WHERE kind = 'vouch' AND data->>'proof' = $1`, [p.id]);
      if (ok) await note(q, { company: p.company_id, member_name: `${name} (${role})` }, `Επιβεβαίωση από άτομο εκτός εταιρείας: ${p.name}, ${p.name_el}, επίπεδο ${p.level}`, `Confirmed by someone outside the company: ${p.name}, ${p.name_en}, level ${p.level}`);
      await tell(q, [p.member_id], was.answer, { key: `answer ${p.id}`, by: name, skill: [p.name_el, p.name_en], level: p.level, text: fb, path: ok ? '/app/skills' : '/app/today' }); return true;
    });
    if (!done) return gone(c); redirect(c.req, c.res, `/v-thanks?lang=${L ? 'en' : 'el'}`);
  });
  on('GET /v-thanks', async c => { const L = lang(c), t = (el, en) => [el, en][L]; send(c.req, c.res, 200, page(L, t('Ευχαριστούμε', 'Thank you'), `<h1>${t('Ευχαριστούμε', 'Thank you')}</h1><p style="margin-top:12px">${t('Η γνώμη σας στάλθηκε. Μπορείτε να κλείσετε τη σελίδα.', 'Your opinion was sent. You can close this page.')}</p><p style="margin-top:20px"><a href="${t('/', '/en')}">${t('Τι είναι το LiveSkill', 'What LiveSkill is')}</a></p>`, c.me, `/v-thanks?lang=${t('en', 'el')}`)); });
}
