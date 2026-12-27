/* "Continue with Google". Works when GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are set. We ask Google only for the name and the email. */
import crypto from 'node:crypto';
import { cfg, random, seal, unseal } from './config.js';
import { on, Oops, cookies, redirect, site, limit, address, text } from './http.js';
import { openSession, NOPASS } from './auth.js';

const NAME = 'liveskill_google', flags = age => `Path=/auth/google; HttpOnly; SameSite=Lax; Max-Age=${age}${cfg.live ? '; Secure' : ''}`;
const safe = p => (/^\/(app|join|link|signup)(\/|$|\?)/.test(p || '') ? p : '');
const failed = () => new Oops(400, 'Η σύνδεση με Google δεν ολοκληρώθηκε. Δοκιμάστε ξανά.', 'Signing in with Google was not completed. Please try again.', 'google');
const add = (res, value) => { const now = res.getHeader('Set-Cookie'); res.setHeader('Set-Cookie', [...(now ? [].concat(now) : []), value]); };

export function routes(db) {
  on('GET /auth/google', async c => {
    if (!cfg.googleOn) throw new Oops(404, 'Η σύνδεση με Google δεν είναι διαθέσιμη.', 'Signing in with Google is not available.');
    limit(`google ${address(c.req)}`, 60, 15);
    const p = c.url.searchParams, state = random(16), nonce = random(16), verifier = random(48), to = new URL(cfg.google.authUrl);
    const keep = { state, nonce, verifier, next: safe(p.get('next')), lang: p.get('lang') === 'en' ? 'en' : 'el', link: p.get('link') === '1' && c.me && !c.me.sandbox ? c.me.user : null, until: Date.now() + 600e3 };
    for (const [k, v] of Object.entries({ client_id: cfg.google.id, redirect_uri: `${site(c.req)}/auth/google/back`, response_type: 'code', scope: 'openid email profile', state, nonce, code_challenge: crypto.createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256', prompt: 'select_account', hl: keep.lang })) to.searchParams.set(k, v);
    add(c.res, `${NAME}=${seal(JSON.stringify(keep))}; ${flags(600)}`); redirect(c.req, c.res, to.href);
  });

  on('GET /auth/google/back', async c => {
    if (!cfg.googleOn) throw failed(); limit(`google ${address(c.req)}`, 60, 15);
    let keep; try { keep = JSON.parse(unseal(cookies(c.req)[NAME])); } catch { throw failed(); }
    add(c.res, `${NAME}=; ${flags(0)}`);
    const p = c.url.searchParams; if (keep.until < Date.now() || !p.get('state') || p.get('state') !== keep.state) throw failed();
    if (p.get('error') || !p.get('code')) return redirect(c.req, c.res, `/login?lang=${keep.lang}`);          /* the person pressed Cancel */
    let who;
    try {
      const r = await fetch(cfg.google.tokenUrl, { method: 'POST', signal: AbortSignal.timeout(15000), body: new URLSearchParams({ code: p.get('code'), client_id: cfg.google.id, client_secret: cfg.google.secret, redirect_uri: `${site(c.req)}/auth/google/back`, grant_type: 'authorization_code', code_verifier: keep.verifier }) });
      if (!r.ok) throw new Error(`token ${r.status}`);
      who = JSON.parse(Buffer.from((await r.json()).id_token.split('.')[1], 'base64url'));                    /* straight from Google over https, so its signature needs no second check */
    } catch (e) { console.error('google sign-in:', e.message); throw failed(); }
    if (!['https://accounts.google.com', 'accounts.google.com'].includes(who.iss) || who.aud !== cfg.google.id || who.exp * 1000 < Date.now() || who.nonce !== keep.nonce || !who.sub) throw failed();
    if (!who.email || who.email_verified !== true) throw new Oops(400, 'Αυτός ο λογαριασμός Google δεν έχει επιβεβαιωμένο email.', 'This Google account has no confirmed email.', 'google');
    const mail = who.email.toLowerCase(), sure = mail.endsWith('@gmail.com') || !!who.hd;                      /* only then does Google itself own the address */

    const out = await db.system(async q => {
      const known = await q.one(`SELECT id FROM users WHERE google_id = $1`, [who.sub]);
      if (keep.link) {                                  /* from the account page: connect Google to the account that is open */
        if (c.me?.user !== keep.link) throw failed();
        if (known && known.id !== keep.link) throw new Oops(409, 'Αυτός ο λογαριασμός Google ανήκει ήδη σε άλλον λογαριασμό LiveSkill.', 'This Google account already belongs to another LiveSkill account.', 'google');
        await q(`UPDATE users SET google_id = $2, verified_at = CASE WHEN email = $3 AND $4 THEN coalesce(verified_at, now()) ELSE verified_at END WHERE id = $1`, [keep.link, who.sub, mail, sure]); return { to: '/app/account?google=on' };
      }
      let user = known?.id;
      if (!user) {
        const old = await q.one(`SELECT id, verified_at, google_id FROM users WHERE login = $1`, [mail]);
        if (old) {
          if (old.google_id || !sure) throw new Oops(409, 'Υπάρχει ήδη λογαριασμός με αυτό το email. Συνδεθείτε με τον κωδικό σας και συνδέστε το Google από τη σελίδα «Λογαριασμός».', 'There is already an account with this email. Sign in with your password and connect Google from the Account page.', 'exists');
          /* The address was never proven before, so someone else may have typed it. Google has proven it now: the old password and its open sessions stop working. */
          if (!old.verified_at) { await q(`UPDATE users SET password = $2, recovery = NULL WHERE id = $1`, [old.id, NOPASS]); await q(`DELETE FROM feeds WHERE user_id = $1`, [old.id]); await q(`DELETE FROM sessions WHERE user_id = $1`, [old.id]); }
          await q(`UPDATE users SET google_id = $2, verified_at = coalesce(verified_at, now()) WHERE id = $1`, [old.id, who.sub]); user = old.id;
        } else user = await q.val(`INSERT INTO users (login, email, name, password, lang, verified_at, google_id) VALUES ($1, $1, $2, $3, $4, now(), $5) RETURNING id`, [mail, text(String(who.name || '').slice(0, 80), 80) || mail.split('@')[0], NOPASS, keep.lang, who.sub]);
      }
      const m = await q.one(`SELECT id FROM members WHERE user_id = $1 ORDER BY left_at IS NOT NULL, created_at DESC LIMIT 1`, [user]);
      await openSession(q, c.req, c.res, user, m?.id); add(c.res, `${NAME}=; ${flags(0)}`);
      return { to: m ? (keep.next.startsWith('/signup') ? '/app' : keep.next || '/app') : /^\/(join|link)\//.test(keep.next) ? keep.next : `/signup?lang=${keep.lang}` };
    });
    redirect(c.req, c.res, out.to);
  });
}
