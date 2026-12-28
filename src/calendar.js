/* A calendar link: goals, certificates and the steps of the plan inside Google Calendar, Outlook or Apple Calendar.
   Whoever has the link can read the dates, so it is long, it can be replaced, and it stops when the person leaves or has nobody below them any more. */
import { print, random } from './config.js';
import { on, Oops, json, sendJson, send, signIn, noRight, notFound, limit, site, address } from './http.js';

const clean = x => String(x ?? '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
/* the format allows 75 bytes a line; a Greek letter takes two */
export function fold(line) { let out = '', n = 0; for (const ch of line) { const b = Buffer.byteLength(ch); if (n + b > 74) { out += '\r\n '; n = 1; } out += ch; n += b; } return out; }
const next = d => new Date(Date.parse(d + 'T00:00:00Z') + 864e5).toISOString().slice(0, 10);
export function ics(title, events, base) {
  const flat = d => d.replaceAll('-', ''), now = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//LiveSkill//LiveSkill//EL', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', `X-WR-CALNAME:${clean(title)}`, 'REFRESH-INTERVAL;VALUE=DURATION:PT6H', 'X-PUBLISHED-TTL:PT6H',
    ...events.flatMap(e => ['BEGIN:VEVENT', `UID:${e.id}@liveskill`, `DTSTAMP:${now}`, `DTSTART;VALUE=DATE:${flat(e.on)}`, `DTEND;VALUE=DATE:${flat(next(e.on))}`, `SUMMARY:${clean(e.title)}`, `DESCRIPTION:${clean(e.text)}`, `URL:${base}${e.path}`, 'TRANSP:TRANSPARENT', 'END:VEVENT']), 'END:VCALENDAR', ''].map(fold).join('\r\n');
}

export function routes(db) {
  on('POST /api/calendar', async c => {                 /* a new link; the old one stops */
    const me = c.me; if (!me) throw signIn(); if (!me.member || me.gone) throw noRight(); limit(`calendar ${me.user}`, 20, 60);
    if (me.sandbox) throw new Oops(400, 'Στη δοκιμή δεν υπάρχει σύνδεσμος ημερολογίου. Φτιάξτε τη δική σας εταιρεία.', 'There is no calendar link in the trial. Create your own company.', 'sandbox');
    const b = await json(c.req), side = b.side === 'co' ? 'co' : 'me'; if (side === 'co' && !me.manager && !(await db.system(q => q.val(`SELECT below_of($1, false)`, [me.member]))).length) throw noRight();
    const t = random(24);
    await db.system(async q => { await q(`DELETE FROM feeds WHERE user_id = $1 AND member_id = $2 AND side = $3`, [me.user, me.member, side]); if (!b.off) await q(`INSERT INTO feeds (id, user_id, member_id, side) VALUES ($1, $2, $3, $4)`, [print(t), me.user, me.member, side]); });
    sendJson(c.req, c.res, b.off ? { ok: true } : { url: `${site(c.req)}/cal/${t}.ics` });
  });

  on('GET /cal/:file', async c => {
    limit(`cal ${address(c.req)}`, 600, 60); const t = c.p.file.replace(/\.ics$/, '');
    const out = await db.system(async q => {
      const f = await q.one(`SELECT f.side, m.manager, CASE WHEN f.side = 'co' THEN below_of(m.id, m.manager) ELSE ARRAY[m.id] END AS ids, m.id AS member, m.company_id AS company, u.lang, c.name FROM feeds f JOIN users u ON u.id = f.user_id JOIN members m ON m.id = f.member_id AND m.user_id = f.user_id AND m.left_at IS NULL JOIN companies c ON c.id = m.company_id WHERE f.id = $1`, [print(t)]);
      if (!f || (f.side === 'co' && !f.manager && !f.ids.length)) throw notFound();
      const co = f.side === 'co', L = f.lang === 'en' ? 1 : 0, w = (el, en) => [el, en][L], who = f.ids, of = r => (co ? `${r.person}: ` : ''), skill = r => (L ? r.name_en : r.name_el) || r.name_el;
      const goals = await q(`SELECT g.id, g.due, g.level, g.how, m.name AS person, s.name_el, s.name_en FROM goals g JOIN members m ON m.id = g.member_id JOIN skills s ON s.id = g.skill_id WHERE g.company_id = $1 AND g.member_id = ANY($2::uuid[]) AND g.dropped_at IS NULL AND g.reached_at IS NULL AND m.left_at IS NULL AND s.archived_at IS NULL ORDER BY g.due LIMIT 2000`, [f.company, who]);
      const team = await q(`SELECT g.id, g.due, g.level, g.people, s.name_el, s.name_en FROM team_goals g JOIN skills s ON s.id = g.skill_id WHERE g.company_id = $1 AND g.dropped_at IS NULL AND g.reached_at IS NULL AND s.archived_at IS NULL ORDER BY g.due LIMIT 500`, [f.company]);
      const certs = await q(`SELECT c.id, c.expires, c.renew, c.name, m.name AS person FROM certs c JOIN members m ON m.id = c.member_id WHERE c.company_id = $1 AND c.member_id = ANY($2::uuid[]) AND c.removed_at IS NULL AND c.expires IS NOT NULL AND m.left_at IS NULL ORDER BY c.expires LIMIT 2000`, [f.company, who]);
      const plan = await q(`SELECT x.id, x.due, x.text, s.name_el, s.name_en FROM steps x LEFT JOIN skills s ON s.id = x.skill_id WHERE x.company_id = $1 AND x.side = $2 AND CASE WHEN $2 = 'co' THEN $4 ELSE x.member_id = $3 END AND x.done_at IS NULL AND x.due IS NOT NULL AND x.wish = '' ORDER BY x.due LIMIT 500`, [f.company, f.side, f.member, f.manager]);
      return ics(co ? `LiveSkill, ${f.name}` : 'LiveSkill', [
        ...goals.map(g => ({ id: g.id, on: g.due, title: `${of(g)}${skill(g)}, ${w('επίπεδο', 'level')} ${g.level}`, text: `${w('Στόχος', 'Goal')}${g.how ? `: ${g.how}` : ''}`, path: co ? '/app/team-goals' : '/app/goals' })),
        ...team.map(g => ({ id: g.id, on: g.due, title: `${w('Ομαδικός στόχος', 'Team goal')}: ${skill(g)}`, text: w(`${g.people} άτομα στο επίπεδο ${g.level}`, `${g.people} people at level ${g.level}`), path: co ? '/app/team-goals' : '/app/today' })),
        ...certs.map(x => ({ id: x.id, on: x.expires, title: `${of(x)}${x.name}`, text: x.renew ? w('Θεώρηση έως σήμερα', 'Renew by today') : w('Το πιστοποιητικό λήγει', 'The certificate expires'), path: co ? '/app/certificates' : '/app/certs' })),
        ...plan.map(x => ({ id: x.id, on: x.due, title: x.text, text: `${w('Βήμα του πλάνου', 'Step of the plan')}${x.name_el ? `: ${skill(x)}` : ''}`, path: co ? '/app/advice' : '/app/ideas' })),
      ], site(c.req));
    });
    send(c.req, c.res, 200, out, { 'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': 'inline; filename="liveskill.ics"', 'X-Robots-Tag': 'noindex' });
  });
}
