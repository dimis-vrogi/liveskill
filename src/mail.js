/* Emails: what they say, how they look, and how they leave (through Resend). */
import { cfg } from './config.js';
import { call, first, dot } from '../public/js/words.js';

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/* Letters about the account. Everything else is written in tell.js. */
const LETTERS = {
  verify: d => ({
    subject: ['Επιβεβαιώστε το email σας', 'Confirm your email'],
    lines: [['Πατήστε το κουμπί για να επιβεβαιώσετε ότι αυτό το email είναι δικό σας. Ο σύνδεσμος ισχύει για δύο ημέρες.'], ['Press the button to confirm that this email is yours. The link works for two days.']],
    button: ['Επιβεβαίωση', 'Confirm'], end: ['Αν δεν ανοίξατε εσείς λογαριασμό, αγνοήστε αυτό το μήνυμα.', 'If you did not open an account, ignore this message.'],
  }),
  reset: d => ({
    subject: ['Νέος κωδικός για το LiveSkill', 'New password for LiveSkill'],
    lines: [['Πατήστε το κουμπί για να βάλετε νέο κωδικό. Ο σύνδεσμος ισχύει για δύο ώρες.'], ['Press the button to set a new password. The link works for two hours.']],
    button: ['Νέος κωδικός', 'Set a new password'], end: ['Αν δεν το ζητήσατε εσείς, αγνοήστε αυτό το μήνυμα. Ο κωδικός σας δεν άλλαξε.', 'If you did not ask for this, ignore this message. Your password has not changed.'],
  }),
  invite: d => ({
    subject: [`Πρόσκληση από: ${d.company}`, `Invitation from ${d.company}`],
    lines: [[dot(`${d.by} σε προσκαλεί στο LiveSkill της εταιρείας ${d.company}`), 'Εκεί μαζεύεις αποδείξεις από τη δουλειά σου, τις επιβεβαιώνει ένας έμπειρος συνάδελφος και κρατάς το αρχείο σου ακόμη κι αν αλλάξεις δουλειά.', 'Ο σύνδεσμος ισχύει για 14 ημέρες.'],
      [dot(`${d.by} invites you to the LiveSkill of ${d.company}`), 'There you collect proof from your work, an experienced colleague confirms it, and you keep your record even if you change jobs.', 'The link works for 14 days.']],
    button: ['Μπες στην ομάδα', 'Join the team'], end: ['', ''],
  }),
};

export async function writeMail(q, d) {
  const L = d.lang === 'en' ? 1 : 0, x = LETTERS[d.kind](d);
  return post(q, { key: d.key, user: d.user, company: d.companyId, to: d.to, subject: x.subject[L], body: { lang: d.lang, name: d.name, friend: d.kind === 'invite', lines: x.lines[L], button: x.button[L], url: d.url, end: x.end[L] }, now: true });
}
/* Puts an email in the outbox */
export async function post(q, { key = null, user = null, company = null, to, subject, body, when = null }) {
  await q(`INSERT INTO outbox (key, user_id, company_id, channel, address, subject, body, state, next_at) VALUES ($1, $2, $3, 'email', $4, $5, $6, $7, coalesce($8, now())) ON CONFLICT (key) DO NOTHING`,
    [key, user, company, to, subject, JSON.stringify(body), cfg.mailOn ? 'wait' : 'off', when]);
  if (!cfg.mailOn && !cfg.live && !cfg.quiet) console.log(`email not sent (no RESEND_API_KEY). To: ${to}. ${subject}. ${body.url || ''}`);
}

export function letter(subject, b) {
  const en = b.lang === 'en', hello = en ? `Hello ${first(b.name)},` : b.friend ? `Γεια σου, ${call(b.name)},` : 'Γεια σας,';
  const foot = en ? 'You receive this because you use LiveSkill at work. Change your notifications on your account page.' : b.friend ? 'Το λαμβάνεις επειδή χρησιμοποιείς το LiveSkill στη δουλειά σου. Αλλάζεις τις ειδοποιήσεις στη σελίδα του λογαριασμού σου.' : 'Το λαμβάνετε επειδή χρησιμοποιείτε το LiveSkill στη δουλειά σας. Αλλάζετε τις ειδοποιήσεις στη σελίδα του λογαριασμού σας.';
  const text = [hello, ...b.lines, b.url ? `${b.button}: ${b.url}` : '', b.end || '', '', 'LiveSkill', foot].filter(x => x !== '').join('\n\n');
  const p = x => `<p style="margin:0 0 16px">${esc(x)}</p>`;
  const html = `<!DOCTYPE html><html lang="${en ? 'en' : 'el'}"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(subject)}</title><body style="margin:0;background:#f3f4f9;font:16px/1.5 Arial,sans-serif;color:#14103a"><div style="max-width:560px;margin:0 auto;padding:24px 16px"><div style="background:#0b0628;color:#fff;padding:16px 24px;border-radius:14px 14px 0 0;font-weight:bold;font-size:18px">LiveSkill</div><div style="background:#fff;padding:28px 24px;border-radius:0 0 14px 14px">${p(hello)}${b.lines.map(p).join('')}${b.url ? `<p style="margin:24px 0"><a href="${esc(b.url)}" style="display:inline-block;background:#0f6582;color:#fff;text-decoration:none;font-weight:bold;padding:13px 22px;border-radius:10px">${esc(b.button)}</a></p>` : ''}${b.end ? p(b.end) : ''}</div><p style="font-size:13px;color:#575473;padding:0 8px">${esc(foot)}</p></div></body></html>`;
  return { text, html };
}

/* Sends one email. Returns nothing if all went well, otherwise throws; e.stop means there is no point in trying again. */
export async function sendMail(row) {
  const { text, html } = letter(row.subject, row.body);
  const r = await fetch(`${cfg.mail.url}/emails`, { method: 'POST', headers: { Authorization: `Bearer ${cfg.mail.key}`, 'Content-Type': 'application/json', 'Idempotency-Key': row.id }, body: JSON.stringify({ from: cfg.mail.from, to: [row.address], subject: row.subject, html, text }), signal: AbortSignal.timeout(15000) });
  if (r.ok) return;
  const e = new Error(`${r.status} ${(await r.text()).slice(0, 200)}`); e.stop = r.status === 422 || r.status === 400; throw e;
}
