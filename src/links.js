/* Links from GitHub, Jira and anywhere else. The website recognises them; it never signs in to those services. */
import { cfg } from './config.js';

export function linkName(link) {
  let x; try { x = new URL(String(link).trim()); } catch { return ''; }
  if (!/^https?:$/.test(x.protocol) || !x.hostname.includes('.')) return '';
  const pr = x.pathname.match(/\/(pull|issues|merge_requests)\/(\d+)/), jira = x.pathname.match(/\/browse\/([A-Z][A-Z0-9_]*-\d+)/i) || x.search.match(/selectedIssue=([A-Z][A-Z0-9_]*-\d+)/i);
  if (/(^|\.)github\.com$/.test(x.hostname) && pr) return `GitHub, ${pr[1] === 'pull' ? 'PR' : 'issue'} ${pr[2]}`;
  if (/gitlab/.test(x.hostname) && pr) return `GitLab, MR ${pr[2]}`;
  if (jira) return `Jira, ${jira[1].toUpperCase()}`;
  return x.hostname.replace(/^www\./, '');
}
/* A public pull request has a title that anyone may read */
export async function linkTitle(link) {
  const m = String(link).match(/^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+)\/(pull|issues)\/(\d+)/); if (!m) return null;
  try {
    const r = await fetch(`${cfg.github}/repos/${m[1]}/${m[2]}/issues/${m[4]}`, { headers: { 'User-Agent': 'LiveSkill', Accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(4000), redirect: 'error' });
    if (!r.ok) return null; const d = await r.json();
    return typeof d.title === 'string' ? `${linkName(link)}: ${d.title}`.slice(0, 120) : null;
  } catch { return null; }
}
