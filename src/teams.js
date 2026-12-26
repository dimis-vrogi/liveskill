/* Microsoft Teams. The same idea as Slack: "Send to LiveSkill" in the menu of one of your own messages.
   Microsoft lets a new bot serve only its own company, unless the app is in the Teams store. So there are two ways:
     - each company makes its own bot and types its details in Settings (works at once), or
     - the website has one bot for everyone (TEAMS_APP_ID), once it is accepted in the Teams store. */
import crypto from 'node:crypto';
import { cfg, seal, unseal } from './config.js';
import { on, Oops, json, send, sendJson, site, text, limit, rawFile } from './http.js';
import { manager, who, note } from './company.js';
import { newToken } from './auth.js';
import { linked } from './slack.js';
import { sendProof } from './work.js';
import { LEVELS } from '../public/js/content.js';

/* ---------- is this really Microsoft? ---------- */
let keys = [], keysAt = 0;
async function key(kid) {
  if (!keys.some(k => k.kid === kid) && Date.now() - keysAt > 60000 || Date.now() - keysAt > 864e5) { keysAt = Date.now(); keys = (await fetch(cfg.teams.keys, { signal: AbortSignal.timeout(8000) }).then(r => r.json())).keys || []; }
  return keys.find(k => k.kid === kid);
}
async function trusted(req, activity) {
  const [h, b, s] = String(req.headers.authorization || '').replace(/^Bearer /, '').split('.'); if (!s) return null;
  const head = JSON.parse(Buffer.from(h, 'base64url')), claims = JSON.parse(Buffer.from(b, 'base64url')), k = head.alg === 'RS256' && await key(head.kid); if (!k) return null;
  if (!crypto.verify('RSA-SHA256', Buffer.from(`${h}.${b}`), crypto.createPublicKey({ key: { kty: k.kty, n: k.n, e: k.e }, format: 'jwk' }), Buffer.from(s, 'base64url'))) return null;
  const now = Date.now() / 1000; if (claims.iss !== 'https://api.botframework.com' || claims.exp < now - 300 || claims.nbf > now + 300) return null;
  if (claims.serviceurl && activity.serviceUrl && claims.serviceurl.replace(/\/$/, '') !== activity.serviceUrl.replace(/\/$/, '')) return null;
  return String(claims.aud);
}
const SERVICE = /^https:\/\/([\w-]+\.)*(trafficmanager\.net|botframework\.com|teams\.microsoft\.com|cloud\.microsoft)(\/|$)/;

/* ---------- writing to someone ---------- */
const tokens = new Map();
async function token(app) {
  const have = tokens.get(app.id); if (have && have.until > Date.now()) return have.token;
  const r = await fetch(`${cfg.teams.login}/${app.tenant || 'botframework.com'}/oauth2/v2.0/token`, { method: 'POST', body: new URLSearchParams({ grant_type: 'client_credentials', client_id: app.id, client_secret: app.secret, scope: 'https://api.botframework.com/.default' }), signal: AbortSignal.timeout(10000) });
  const x = await r.json().catch(() => ({})); if (!x.access_token) { const e = new Error(`teams sign-in ${r.status}`); e.stop = r.status < 500; throw e; }
  tokens.set(app.id, { token: x.access_token, until: Date.now() + (x.expires_in - 300) * 1000 }); return x.access_token;
}
const botOf = i => i.data.own ? { id: i.ext_id, secret: unseal(i.secret), tenant: i.data.tenant } : { id: cfg.teams.id, secret: cfg.teams.secret, tenant: cfg.teams.tenant };
export async function sendTeams(db, row, anyHost = process.env.TEST_HOSTS === '1') {
  const i = await db.system(q => q.one(`SELECT ext_id, secret, data FROM integrations WHERE id = $1`, [row.body.app])), ref = row.body.data || {};
  if (!i || !ref.conversation || (!SERVICE.test(ref.serviceUrl || '') && !anyHost)) { const e = new Error('no Teams conversation yet'); e.stop = true; throw e; }
  const r = await fetch(`${ref.serviceUrl.replace(/\/$/, '')}/v3/conversations/${encodeURIComponent(ref.conversation)}/activities`, { method: 'POST', headers: { Authorization: `Bearer ${await token(botOf(i))}`, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(10000),
    body: JSON.stringify({ type: 'message', attachments: [card([{ type: 'TextBlock', text: plain(row.subject), weight: 'Bolder', wrap: true }, ...row.body.lines.map(x => ({ type: 'TextBlock', text: plain(x), wrap: true }))], [{ type: 'Action.OpenUrl', title: row.body.button, url: row.body.url }])] }) });
  if (!r.ok) { const e = new Error(`teams ${r.status}`); e.stop = r.status < 500 && r.status !== 429; throw e; }
}

/* ---------- cards ---------- */
const plain = s => String(s).replace(/([\\*_[\]()#~`>])/g, '\\$1');      /* Teams reads markdown; people's words must stay as they typed them */
const card = (body, actions = []) => ({ contentType: 'application/vnd.microsoft.card.adaptive', content: { type: 'AdaptiveCard', $schema: 'http://adaptivecards.io/schemas/adaptive-card.json', version: '1.4', body, actions } });
const show = (c, title = 'LiveSkill') => ({ task: { type: 'continue', value: { title, height: 'medium', width: 'medium', card: c } } });
const message = t => ({ task: { type: 'message', value: t } });
const words = html => String(html || '').replace(/<(br|\/p|\/div|\/li)[^>]*>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\n{2,}/g, '\n').trim();
function form(L, skills, msg, error) {
  const t = (a, b) => [a, b][L];
  return card([...(error ? [{ type: 'TextBlock', text: plain(error), color: 'Attention', wrap: true }] : []),
    { type: 'Input.ChoiceSet', id: 'skill', label: t('Για ποια δεξιότητα;', 'For which skill?'), isRequired: true, errorMessage: t('Διάλεξε μία', 'Choose one'), choices: skills.map(s => ({ title: L ? s.name_en : s.name_el, value: s.id })) },
    { type: 'Input.ChoiceSet', id: 'level', style: 'expanded', label: t('Ποιο επίπεδο δείχνει;', 'Which level does it show?'), isRequired: true, errorMessage: t('Διάλεξε ένα', 'Choose one'), choices: [1, 2, 3].map(n => ({ title: `${n}. ${LEVELS[n][L]}`, value: String(n) })) },
    { type: 'Input.Text', id: 'note', isMultiline: true, maxLength: 500, label: t('Το μήνυμά σου', 'Your message'), value: msg.slice(0, 500) },
    { type: 'TextBlock', text: t('Φεύγει μόνο αυτό το μήνυμα. Το LiveSkill δεν διαβάζει τα υπόλοιπα.', 'Only this message is sent. LiveSkill does not read the rest.'), isSubtle: true, wrap: true, size: 'Small' }],
  [{ type: 'Action.Submit', title: t('Στείλε', 'Send') }]);
}

export function routes(db) {
  /* the company's own bot */
  on('POST /api/teams', async c => {
    const me = manager(c), b = await json(c.req); if (me.sandbox) throw new Oops(400, 'Στη δοκιμή δεν συνδέεται Teams.', 'The trial team cannot connect Teams.');
    const guid = v => { const x = text(v, 40); if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(x)) throw new Oops(400, 'Το App ID και το Tenant ID μοιάζουν με 00000000-0000-0000-0000-000000000000.', 'The App ID and Tenant ID look like 00000000-0000-0000-0000-000000000000.', 'guid'); return x.toLowerCase(); };
    const own = !!b.app, app = own ? guid(b.app) : null, tenant = guid(b.tenant), secret = own ? text(b.secret, 200, 8, 'Συμπληρώστε το client secret.', 'Fill in the client secret.') : '-';
    if (!own && !cfg.teamsOn) throw new Oops(400, 'Συμπληρώστε τα στοιχεία του bot της εταιρείας σας.', 'Fill in the details of your company’s bot.', 'guid');
    if (own) await token({ id: app, secret, tenant }).catch(() => { throw new Oops(400, 'Η Microsoft δεν δέχτηκε αυτά τα στοιχεία. Ελέγξτε App ID, Tenant ID και secret.', 'Microsoft did not accept these details. Check the App ID, Tenant ID and secret.', 'refused'); });
    await db.system(async q => {
      const ext = own ? app : tenant, other = await q.one(`SELECT company_id FROM integrations WHERE kind = 'teams' AND ext_id = $1`, [ext]); if (other && other.company_id !== me.company) throw new Oops(409, 'Αυτά τα στοιχεία τα χρησιμοποιεί ήδη άλλη εταιρεία.', 'Another company already uses these details.', 'taken');
      await q(`DELETE FROM integrations WHERE company_id = $1 AND kind = 'teams'`, [me.company]); await q(`INSERT INTO integrations (company_id, kind, ext_id, name, secret, data) VALUES ($1, 'teams', $2, 'Microsoft Teams', $3, $4)`, [me.company, ext, seal(secret), JSON.stringify({ own, tenant })]);
    });
    await db.tx(who(c), q => note(q, me, 'Συνδέθηκε το Microsoft Teams', 'Microsoft Teams connected')); sendJson(c.req, c.res);
  });
  /* the small app file that someone uploads to Teams */
  on('GET /teams/app.zip', async c => {
    const me = manager(c), i = await db.system(q => q.one(`SELECT ext_id, data FROM integrations WHERE company_id = $1 AND kind = 'teams'`, [me.company])), bot = i?.data.own ? i.ext_id : cfg.teams.id; if (!i || !bot) throw new Oops(404, 'Συνδέστε πρώτα το Teams.', 'Connect Teams first.');
    const url = site(c.req), id = bot, manifest = {
      $schema: 'https://developer.microsoft.com/en-us/json-schemas/teams/v1.16/MicrosoftTeams.schema.json', manifestVersion: '1.16', version: '1.0.0', id,
      developer: { name: cfg.legal.name || 'LiveSkill', websiteUrl: url, privacyUrl: `${url}/privacy`, termsOfUseUrl: `${url}/terms` }, name: { short: 'LiveSkill', full: 'LiveSkill' },
      description: { short: 'Send one of your messages to LiveSkill as proof', full: 'Choose “Send to LiveSkill” on one of your own messages to add it to your skills record. LiveSkill receives only the message you choose. It also reminds you when a colleague asks for your confirmation.' },
      icons: { color: 'color.png', outline: 'outline.png' }, accentColor: '#0B0628',
      bots: [{ botId: bot, scopes: ['personal'], supportsFiles: false, isNotificationOnly: true }],
      composeExtensions: [{ botId: bot, commands: [{ id: 'proof', type: 'action', title: 'Send to LiveSkill', description: 'Add this message to your skills record', context: ['message'], fetchTask: true, parameters: [{ name: 'note', title: 'Note', description: 'Note', inputType: 'text' }] }] }],
      permissions: ['identity'], validDomains: [new URL(url).host],
    };
    send(c.req, c.res, 200, zip({ 'manifest.json': Buffer.from(JSON.stringify(manifest, null, 2)), 'color.png': rawFile('/img/teams-color.png'), 'outline.png': rawFile('/img/teams-outline.png') }), { 'Content-Type': 'application/zip', 'Content-Disposition': 'attachment; filename="liveskill-teams.zip"' });
  });

  on('POST /teams/messages', async c => {
    const a = await json(c.req); let aud; try { aud = await trusted(c.req, a); } catch { aud = null; } if (!aud) return send(c.req, c.res, 401, '');
    const tenant = a.channelData?.tenant?.id || a.conversation?.tenantId, user = a.from?.aadObjectId;
    const app = await db.system(q => q.one(`SELECT id, company_id, data FROM integrations WHERE kind = 'teams' AND ((ext_id = $1 AND (data->>'own')::boolean) OR (ext_id = $2 AND NOT (data->>'own')::boolean AND $1 = $3))`, [aud, tenant || '', cfg.teams.id || '-']));
    if (!app || !tenant || !user || (app.data.own && app.data.tenant !== tenant)) return sendJson(c.req, c.res, a.type === 'invoke' ? message('LiveSkill: Teams is not connected for this company yet.') : {});
    let me = await db.system(q => linked(q, 'teams', tenant, user)); if (me && me.company !== app.company_id) me = null;
    /* the app was added for this person: remember where to write to them */
    if (a.conversation?.conversationType === 'personal' && a.serviceUrl) {
      const ref = { serviceUrl: a.serviceUrl, conversation: a.conversation.id };
      if (me) await db.system(q => q(`UPDATE ext_users SET data = data || $4 WHERE kind = 'teams' AND ext_team = $1 AND ext_user = $2 AND member_id = $3`, [tenant, user, me.member, JSON.stringify(ref)]));
      else await db.system(q => q(`INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = excluded.value`, [`teams ${tenant} ${user}`, JSON.stringify(ref)]));
    }
    if (a.type !== 'invoke' || !/^composeExtension\/(fetchTask|submitAction)$/.test(a.name || '')) return sendJson(c.req, c.res, {});
    if (!me) {
      const ref = await db.system(q => q.val(`SELECT value FROM settings WHERE key = $1`, [`teams ${tenant} ${user}`])) || {};
      const t = await db.system(q => newToken(q, 'link', 24, { data: { kind: 'teams', team: tenant, user, name: a.from.name || '', company: app.company_id, ref } }));
      return sendJson(c.req, c.res, show(card([{ type: 'TextBlock', wrap: true, text: 'Σύνδεσε μία φορά τον λογαριασμό σου στο LiveSkill και δοκίμασε ξανά.' }, { type: 'TextBlock', wrap: true, text: 'Link your LiveSkill account once, then try again.' }], [{ type: 'Action.OpenUrl', title: 'LiveSkill', url: `${site(c.req)}/link/${t}` }])));
    }
    const L = me.lang === 'en' ? 1 : 0, m = a.value?.messagePayload || {}, w = { user: me.user, member: me.member, company: me.company, manager: false, name: me.name };
    if (m.from?.user?.id !== user) return sendJson(c.req, c.res, message(['Μπορείς να στείλεις μόνο δικά σου μηνύματα.', 'You can only send your own messages.'][L]));
    const skills = await db.tx(w, q => q(`SELECT id, name_el, name_en FROM skills WHERE archived_at IS NULL ORDER BY tech DESC, pos`)), msg = words(m.body?.content);
    if (a.name.endsWith('fetchTask')) return sendJson(c.req, c.res, show(form(L, skills, msg)));
    const d = a.value.data || {};
    try {
      limit(`proof ${me.member}`, 60, 60);
      const r = await sendProof(db, w, { skill: d.skill, level: d.level, note: d.note || msg, link: /^https:\/\/teams\.(microsoft|cloud\.microsoft)/.test(m.linkToMessage || '') ? m.linkToMessage : '', ref: 'Microsoft Teams', kind: 'chat', source: 'teams', choose: true });
      sendJson(c.req, c.res, message([`Στάλθηκε: ${r.skill[0]}. Τη βλέπει μόνο ο συνάδελφος που θα την επιβεβαιώσει.`, `Sent: ${r.skill[1]}. Only the colleague who confirms it can see it.`][L]));
    } catch (e) { sendJson(c.req, c.res, show(form(L, skills, d.note || msg, e.text?.[L] || ['Κάτι πήγε στραβά. Δοκίμασε ξανά.', 'Something went wrong. Try again.'][L]))); }
  });
}

/* ---------- a zip file without compression ---------- */
const TABLE = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = b => { let c = ~0; for (const x of b) c = TABLE[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
export function zip(files) {
  const parts = [], dir = []; let at = 0;
  for (const [name, data] of Object.entries(files)) {
    const n = Buffer.from(name), h = Buffer.alloc(30), d = Buffer.alloc(46);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x5b99, 12); h.writeUInt32LE(crc(data), 14); h.writeUInt32LE(data.length, 18); h.writeUInt32LE(data.length, 22); h.writeUInt16LE(n.length, 26);
    d.writeUInt32LE(0x02014b50, 0); d.writeUInt16LE(20, 4); d.writeUInt16LE(20, 6); h.copy(d, 12, 10, 28); d.writeUInt32LE(at, 42);
    parts.push(h, n, data); dir.push(d, n); at += 30 + n.length + data.length;
  }
  const size = dir.reduce((s, b) => s + b.length, 0), e = Buffer.alloc(22), k = Object.keys(files).length; e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(k, 8); e.writeUInt16LE(k, 10); e.writeUInt32LE(size, 12); e.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, ...dir, e]);
}
