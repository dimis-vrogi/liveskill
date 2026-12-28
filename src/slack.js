/* Slack. An employee picks "Send to LiveSkill" on one of their own messages, and only that message is sent.
   LiveSkill asks for no permission to read channels. It can also write a private message to someone who has something to do. */
import crypto from 'node:crypto';
import { cfg, seal, unseal, same } from './config.js';
import { on, Oops, body, send, sendJson, redirect, signIn, site, limit, json } from './http.js';
import { manager, who, note } from './company.js';
import { newToken, readToken, useToken } from './auth.js';
import { sendProof } from './work.js';
import { LEVELS, MEANS } from '../public/js/content.js';

const SCOPES = 'commands,chat:write,users:read,users:read.email';
async function api(method, token, data) {
  const r = await fetch(`${cfg.slack.url}/api/${method}`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify(data), signal: AbortSignal.timeout(8000) });
  const x = await r.json().catch(() => ({ ok: false, error: `http_${r.status}` })); if (!x.ok) { const e = new Error(`slack ${method}: ${x.error}`); e.code = x.error; throw e; } return x;
}
const DEAD = ['invalid_auth', 'account_inactive', 'token_revoked', 'not_authed'];
export async function sendSlack(db, row) {
  const i = await db.system(q => q.one(`SELECT id, secret FROM integrations WHERE id = $1 AND broken_at IS NULL`, [row.body.app])); if (!i) { const e = new Error('Slack is disconnected'); e.stop = true; throw e; }
  const plain = [row.subject, ...row.body.lines].join('\n');
  try {
    await api('chat.postMessage', unseal(i.secret), { channel: row.address, text: plain, unfurl_links: false, blocks: [{ type: 'section', text: { type: 'plain_text', text: plain.slice(0, 2900) } }, { type: 'actions', elements: [{ type: 'button', action_id: 'open', text: { type: 'plain_text', text: row.body.button.slice(0, 70) }, url: row.body.url }] }] });
  } catch (e) { if (DEAD.includes(e.code)) await db.system(q => q(`UPDATE integrations SET broken_at = now() WHERE id = $1`, [i.id])); e.stop = !['ratelimited', 'internal_error', 'service_unavailable'].includes(e.code) && !/http_5|timeout|abort/i.test(e.message); throw e; }
}

/* Which member is this Slack or Teams person? */
export const linked = (q, kind, team, user) => q.one(`SELECT m.id AS member, m.name, m.title, m.manager, m.company_id AS company, m.user_id AS user, u.lang FROM ext_users e JOIN members m ON m.id = e.member_id JOIN users u ON u.id = m.user_id WHERE e.kind = $1 AND e.ext_team = $2 AND e.ext_user = $3 AND m.left_at IS NULL`, [kind, team, user]);

const P = t => ({ type: 'plain_text', text: t }), LV = (n, L) => `${n}. ${LEVELS[n][L]}: ${MEANS[n][L]}`;
function form(L, skills, msg, meta) {
  return { type: 'modal', callback_id: 'proof', private_metadata: JSON.stringify(meta), title: P('LiveSkill'), submit: P(['Στείλε', 'Send'][L]), close: P(['Άκυρο', 'Cancel'][L]), blocks: [
    { type: 'input', block_id: 'skill', label: P(['Για ποια δεξιότητα;', 'For which skill?'][L]), element: { type: 'static_select', action_id: 'v', options: skills.slice(0, 100).map(s => ({ text: P((L ? s.name_en : s.name_el).slice(0, 74)), value: s.id })) } },
    { type: 'input', block_id: 'level', label: P(['Ποιο επίπεδο δείχνει;', 'Which level does it show?'][L]), element: { type: 'radio_buttons', action_id: 'v', options: [1, 2, 3].map(n => ({ text: P(LV(n, L)), value: String(n) })) } },
    { type: 'input', block_id: 'note', label: P(['Το μήνυμά σου', 'Your message'][L]), element: { type: 'plain_text_input', action_id: 'v', multiline: true, max_length: 500, ...(msg ? { initial_value: msg.slice(0, 500) } : {}) } },
    { type: 'context', elements: [P(['Φεύγει μόνο αυτό το μήνυμα. Το LiveSkill δεν διαβάζει τα υπόλοιπα.', 'Only this message is sent. LiveSkill does not read the rest.'][L])] }] };
}
const say = (L, ...lines) => ({ type: 'modal', title: P('LiveSkill'), close: P(['Κλείσιμο', 'Close'][L]), blocks: lines.map(x => typeof x === 'string' ? { type: 'section', text: P(x) } : x) });

export function routes(db) {
  on('GET /slack/install', async c => {
    const me = manager(c); if (!cfg.slackOn) throw new Oops(503, 'Το Slack δεν έχει ρυθμιστεί ακόμη.', 'Slack is not set up yet.');
    if (me.sandbox) throw new Oops(400, 'Στη δοκιμή δεν συνδέεται Slack.', 'The trial team cannot connect Slack.');
    const state = await db.system(q => newToken(q, 'slack', 1, { member: me.member }));
    redirect(c.req, c.res, `${cfg.slack.url}/oauth/v2/authorize?${new URLSearchParams({ client_id: cfg.slack.id, scope: SCOPES, state, redirect_uri: `${site(c.req)}/slack/callback` })}`);
  });
  on('GET /slack/callback', async c => {
    const me = manager(c), p = c.url.searchParams, back = x => redirect(c.req, c.res, `/app/settings?slack=${x}`);
    const t = await db.system(q => readToken(q, 'slack', p.get('state'))); if (!t || t.member_id !== me.member || !p.get('code')) return back('no'); await db.system(q => useToken(q, p.get('state')));
    const r = await fetch(`${cfg.slack.url}/api/oauth.v2.access`, { method: 'POST', body: new URLSearchParams({ code: p.get('code'), client_id: cfg.slack.id, client_secret: cfg.slack.secret, redirect_uri: `${site(c.req)}/slack/callback` }), signal: AbortSignal.timeout(10000) }).then(x => x.json()).catch(() => ({}));
    if (!r.ok || !r.access_token || !r.team?.id) return back('no');
    const ok = await db.system(async q => {
      const other = await q.one(`SELECT company_id FROM integrations WHERE kind = 'slack' AND ext_id = $1`, [r.team.id]); if (other && other.company_id !== me.company) return false;
      await q(`DELETE FROM integrations WHERE company_id = $1 AND kind = 'slack'`, [me.company]); await q(`INSERT INTO integrations (company_id, kind, ext_id, name, secret) VALUES ($1, 'slack', $2, $3, $4)`, [me.company, r.team.id, String(r.team.name || '').slice(0, 80), seal(r.access_token)]); return true;
    });
    if (ok) await db.tx(who(c), q => note(q, me, `Συνδέθηκε το Slack «${r.team.name}»`, `Slack workspace “${r.team.name}” connected`)); back(ok ? 'yes' : 'taken');
  });
  on('POST /api/integrations/remove', async c => {
    const me = manager(c), b = await json(c.req), kind = b.kind === 'teams' ? 'teams' : 'slack';
    await db.system(async q => { const i = await q.one(`DELETE FROM integrations WHERE company_id = $1 AND kind = $2 RETURNING ext_id`, [me.company, kind]); if (i) await q(`DELETE FROM ext_users WHERE kind = $1 AND member_id IN (SELECT id FROM members WHERE company_id = $2)`, [kind, me.company]); });
    await db.tx(who(c), q => note(q, me, `Αποσυνδέθηκε το ${kind === 'teams' ? 'Teams' : 'Slack'}`, `${kind === 'teams' ? 'Teams' : 'Slack'} disconnected`)); sendJson(c.req, c.res);
  });
  /* a person links their own Slack or Teams account, once */
  on('GET /api/link', async c => { if (!c.me) throw signIn(); const t = await db.system(q => readToken(q, 'link', c.url.searchParams.get('t'))); sendJson(c.req, c.res, t ? { kind: t.data.kind, name: t.data.name, fits: t.data.company === c.me.company || (t.data.kind === 'teams' && !t.data.company) } : { gone: true }); });
  on('POST /api/link', async c => {
    if (!c.me) throw signIn(); const b = await json(c.req);
    await db.system(async q => {
      const t = await readToken(q, 'link', b.token); if (!t || c.me.gone || c.me.sandbox || (t.data.company && t.data.company !== c.me.company)) throw new Oops(410, 'Ο σύνδεσμος έληξε ή ανήκει σε άλλη εταιρεία.', 'This link has expired or belongs to another company.', 'expired');
      await useToken(q, b.token); await q(`INSERT INTO ext_users (kind, ext_team, ext_user, member_id, data) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (kind, ext_team, ext_user) DO UPDATE SET member_id = excluded.member_id, data = ext_users.data || excluded.data`, [t.data.kind, t.data.team, t.data.user, c.me.member, JSON.stringify(t.data.ref || {})]);
    });
    sendJson(c.req, c.res);
  });

  on('POST /slack/interact', async c => {
    const raw = await body(c.req, 1e6), ts = String(c.req.headers['x-slack-request-timestamp'] || '');
    const good = cfg.slackOn && Math.abs(Date.now() / 1000 - +ts) < 300 && same(`v0=${crypto.createHmac('sha256', cfg.slack.signing).update(`v0:${ts}:${raw}`).digest('hex')}`, String(c.req.headers['x-slack-signature'] || ''));
    if (!good) return send(c.req, c.res, 401, 'signature');
    let p; try { p = JSON.parse(new URLSearchParams(raw.toString('utf8')).get('payload')); } catch { return send(c.req, c.res, 400, 'payload'); }
    const team = p.team?.id || p.user?.team_id, ok = x => x ? sendJson(c.req, c.res, x) : send(c.req, c.res, 200, '');
    const app = await db.system(q => q.one(`SELECT id, company_id, secret FROM integrations WHERE kind = 'slack' AND ext_id = $1`, [team])); if (!app) return ok();

    if (p.type === 'view_submission' && p.view?.callback_id === 'proof') {
      const me = await db.system(q => linked(q, 'slack', team, p.user.id)); if (!me || me.company !== app.company_id) return ok();
      const L = me.lang === 'en' ? 1 : 0, v = p.view.state.values, meta = JSON.parse(p.view.private_metadata || '{}');
      try {
        limit(`proof ${me.member}`, 60, 60);
        const r = await sendProof(db, { user: me.user, member: me.member, company: me.company, manager: false, name: me.name }, { skill: v.skill.v.selected_option?.value, level: v.level.v.selected_option?.value, note: v.note.v.value, link: meta.link || '', ref: meta.ref || 'Slack', kind: 'chat', source: 'slack', choose: true });
        return ok({ response_action: 'update', view: say(L, (r.alone ? [`Στάλθηκε: ${r.skill[0]}. Περιμένει, γιατί δεν έχει ακόμη κανείς το επίπεδο για να την επιβεβαιώσει.`, `Sent: ${r.skill[1]}. It waits, because nobody has the level to confirm it yet.`] : [`Στάλθηκε: ${r.skill[0]}. Τη βλέπει μόνο ο συνάδελφος που θα την επιβεβαιώσει.`, `Sent: ${r.skill[1]}. Only the colleague who confirms it can see it.`])[L]) });
      } catch (e) { return ok({ response_action: 'errors', errors: { level: (e.text?.[L] || ['Κάτι πήγε στραβά. Δοκίμασε ξανά.', 'Something went wrong. Try again.'][L]).slice(0, 180) } }); }
    }
    ok();                                               /* Slack wants an answer within three seconds; the window opens right after */
    if (p.type !== 'message_action' || p.callback_id !== 'send_to_liveskill') return;
    try {
      const token = unseal(app.secret); let me = await db.system(q => linked(q, 'slack', team, p.user.id));
      if (!me) {                                        /* the first time, the same email is enough */
        const email = (await api('users.info', token, { user: p.user.id }).catch(() => ({})))?.user?.profile?.email?.toLowerCase();
        if (email) await db.system(async q => { const m = await q.one(`SELECT m.id FROM members m JOIN users u ON u.id = m.user_id WHERE m.company_id = $1 AND u.email = $2 AND u.verified_at IS NOT NULL AND m.left_at IS NULL`, [app.company_id, email]); if (m) await q(`INSERT INTO ext_users (kind, ext_team, ext_user, member_id) VALUES ('slack', $1, $2, $3) ON CONFLICT DO NOTHING`, [team, p.user.id, m.id]); });
        me = await db.system(q => linked(q, 'slack', team, p.user.id));
      }
      if (!me) {
        const t = await db.system(q => newToken(q, 'link', 24, { data: { kind: 'slack', team, user: p.user.id, name: p.user.name || p.user.username || '', company: app.company_id } }));
        return await api('views.open', token, { trigger_id: p.trigger_id, view: say(0, 'Σύνδεσε μία φορά τον λογαριασμό σου στο LiveSkill και δοκίμασε ξανά.\nLink your LiveSkill account once, then try again.', { type: 'actions', elements: [{ type: 'button', action_id: 'open', style: 'primary', text: P('LiveSkill'), url: `${site(c.req)}/link/${t}` }] }) });
      }
      const L = me.lang === 'en' ? 1 : 0;
      if (p.message?.user !== p.user.id) return await api('views.open', token, { trigger_id: p.trigger_id, view: say(L, ['Μπορείς να στείλεις μόνο δικά σου μηνύματα.', 'You can only send your own messages.'][L]) });
      const skills = await db.tx({ user: me.user, member: me.member, company: me.company }, q => q(`SELECT id, name_el, name_en FROM skills WHERE archived_at IS NULL ORDER BY tech DESC, pos`));
      const link = p.team?.domain && p.channel?.id && p.message.ts ? `https://${p.team.domain}.slack.com/archives/${p.channel.id}/p${String(p.message.ts).replace('.', '')}` : '';
      await api('views.open', token, { trigger_id: p.trigger_id, view: form(L, skills, String(p.message.text || ''), { link, ref: p.channel?.name && !['directmessage', 'privategroup'].includes(p.channel.name) ? `Slack, #${p.channel.name}`.slice(0, 80) : 'Slack' }) });
    } catch (e) { console.log(e.message); if (DEAD.includes(e.code)) await db.system(q => q(`UPDATE integrations SET broken_at = now() WHERE id = $1`, [app.id])); }
  });
}
