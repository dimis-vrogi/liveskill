/* All settings come from environment variables. .env.example lists them with explanations. */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

/* A .env file next to server.js is read for running on your own computer. Real environment variables win. */
if (fs.existsSync('.env')) for (const line of fs.readFileSync('.env', 'utf8').split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
  if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^(["'])(.*)\1$/, '$2');
}

const env = (name, fallback = '') => (process.env[name] ?? fallback).trim();
const list = name => env(name).split(',').map(x => x.trim().toLowerCase()).filter(Boolean);

export const cfg = {
  port: +env('PORT', '3000'),
  live: env('NODE_ENV') === 'production' || !!env('RENDER'),     /* on a real server, not on your own computer */
  dbUrl: env('DATABASE_URL'),
  dataDir: env('DATA_DIR', './data'),
  appUrl: (env('APP_URL') || env('RENDER_EXTERNAL_URL')).replace(/\/+$/, ''),
  secret: env('SECRET_KEY'),
  operators: list('OPERATOR_EMAILS'),                              /* who may open /admin */
  signupCode: env('SIGNUP_CODE'),                                  /* if set, a company without the code waits until the operator activates it */
  legal: { name: env('LEGAL_NAME'), address: env('LEGAL_ADDRESS'), email: env('LEGAL_EMAIL'), checked: env('LEGAL_CHECKED') === '1' },   /* shown on the legal pages; LEGAL_CHECKED=1 once a lawyer has read them */
  hosting: env('HOSTING_NAME'),                                    /* e.g. Render (Frankfurt), for the privacy page */
  mail: { key: env('RESEND_API_KEY'), from: env('MAIL_FROM'), url: env('RESEND_URL', 'https://api.resend.com') },
  ai: {
    claude: env('ANTHROPIC_API_KEY'), openai: env('OPENAI_API_KEY'), model: env('AI_MODEL'),
    claudeUrl: env('ANTHROPIC_URL', 'https://api.anthropic.com'), openaiUrl: env('OPENAI_URL', 'https://api.openai.com'),
    perPerson: +env('AI_PER_PERSON_A_DAY', '20'), total: +env('AI_TOTAL_A_DAY', '500'),
    searches: +env('AI_RESEARCH_A_DAY', '100'),                    /* how many answers a day may look at the web first. 0 turns it off */
  },
  google: { id: env('GOOGLE_CLIENT_ID'), secret: env('GOOGLE_CLIENT_SECRET'), authUrl: env('GOOGLE_AUTH_URL', 'https://accounts.google.com/o/oauth2/v2/auth'), tokenUrl: env('GOOGLE_TOKEN_URL', 'https://oauth2.googleapis.com/token') },
  slack: { id: env('SLACK_CLIENT_ID'), secret: env('SLACK_CLIENT_SECRET'), signing: env('SLACK_SIGNING_SECRET'), url: env('SLACK_URL', 'https://slack.com') },
  teams: { id: env('TEAMS_APP_ID'), secret: env('TEAMS_APP_SECRET'), tenant: env('TEAMS_TENANT_ID'), login: env('TEAMS_LOGIN_URL', 'https://login.microsoftonline.com'), keys: env('TEAMS_KEYS_URL', 'https://login.botframework.com/v1/.well-known/keys') },
  filesPerCompany: +env('FILES_MB_PER_COMPANY', '100'),
  filesInAll: +env('FILES_MB_TOTAL', '300'),                       /* files are kept in the database, and the free one holds 500 MB. Raise both on a paid plan */
  github: env('GITHUB_URL', 'https://api.github.com'),
  quiet: env('QUIET') === '1',
};

if (!cfg.secret) {
  if (cfg.live) { console.error('SECRET_KEY is missing. Set it to a long random text (Render can generate it).'); process.exit(1); }
  /* on your own computer: make one and remember it, so you stay signed in after a restart */
  const file = path.join(cfg.dataDir, 'secret'), memory = cfg.dataDir === 'memory://';
  if (!memory && fs.existsSync(file)) cfg.secret = fs.readFileSync(file, 'utf8');
  else { cfg.secret = crypto.randomBytes(32).toString('base64'); if (!memory) { fs.mkdirSync(cfg.dataDir, { recursive: true }); fs.writeFileSync(file, cfg.secret, { mode: 0o600 }); } }
}
cfg.base = cfg.appUrl || `http://localhost:${cfg.port}`;           /* the address used in emails and notifications */
cfg.mailOn = !!(cfg.mail.key && cfg.mail.from);
cfg.aiOn = !!(cfg.ai.claude || (cfg.ai.openai && cfg.ai.model));
if (cfg.ai.openai && !cfg.ai.claude && !cfg.ai.model) console.log('OPENAI_API_KEY is set, but AI_MODEL is empty. Set AI_MODEL to the OpenAI model you want, and the coach will answer.');
cfg.googleOn = !!(cfg.google.id && cfg.google.secret);
cfg.slackOn = !!(cfg.slack.id && cfg.slack.secret && cfg.slack.signing);
cfg.teamsOn = !!(cfg.teams.id && cfg.teams.secret);

/* ---- small secrets toolbox ---- */
const key = purpose => crypto.createHash('sha256').update(purpose + '\0' + cfg.secret).digest();
export const print = text => crypto.createHash('sha256').update(text).digest('base64url');      /* a fingerprint: the text cannot be read back from it */
export const random = (bytes = 32) => crypto.randomBytes(bytes).toString('base64url');
export function seal(text) {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key('seal'), iv);
  return Buffer.concat([iv, c.update(text, 'utf8'), c.final(), c.getAuthTag()]).toString('base64url');
}
export function unseal(sealed) {
  const b = Buffer.from(sealed, 'base64url'), d = crypto.createDecipheriv('aes-256-gcm', key('seal'), b.subarray(0, 12));
  d.setAuthTag(b.subarray(-16));
  return Buffer.concat([d.update(b.subarray(12, -16)), d.final()]).toString('utf8');
}
export const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
