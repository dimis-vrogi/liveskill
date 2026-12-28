/* Takes the names of the company and its people out of a text before it goes to an AI service, and puts them back in the answer.
   Greek names change form (Γιώργος, του Γιώργου, τον Γιώργο), so a name is found by its beginning. */
const LETTERS = { α: 'αάΑΆ', ε: 'εέΕΈ', η: 'ηήΗΉ', ι: 'ιίϊΐΙΊΪ', ο: 'οόΟΌ', υ: 'υύϋΰΥΎΫ', ω: 'ωώΩΏ', σ: 'σςΣ' };
const plain = x => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ς/g, 'σ');
const any = c => LETTERS[c] ? `[${LETTERS[c]}]` : /\p{L}/u.test(c) ? `[${c}${c.toUpperCase()}]` : c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const big = c => { const up = [...(LETTERS[c] || c.toUpperCase())].filter(x => x !== x.toLowerCase()).join(''); return up ? `[${up}]` : any(c); };
const whole = x => [...plain(x)].map(any).join('');

/* every name in the company, also of people whom whoever asks does not see: all of them are taken out */
export const everyone = (q, me, now) => q.sys(x => x(`SELECT name FROM members WHERE company_id = $1${now ? ' AND left_at IS NULL' : ''}`, [me.company]));
export function hider(people, company) {
  const long = [], short = new Set();
  const bare = company.replace(/[\s,]+(Α\.?Ε\.?|Ε\.?Π\.?Ε\.?|Ι\.?Κ\.?Ε\.?|Ο\.?Ε\.?|Ε\.?Ε\.?|Ltd\.?|S\.?A\.?|Inc\.?)$/i, '');
  for (const x of [company, bare, ...people]) if (x && x.trim().length > 2) long.push(x.trim());
  for (const p of people) for (const w of p.split(/[\s.,\-–]+/)) {
    if (w.length < 3) continue; const x = plain(w);
    if (/[α-ω]/.test(x)) { const stem = x.replace(/(ουσ|οσ|ασ|ησ|εσ|ου|α|η|ο|ω|ε|ι|υ|σ)$/, ''), s = stem.length >= 3 ? stem : x; short.add(`${big(s[0])}${[...s.slice(1)].map(any).join('')}\\p{L}{0,3}`); }
    else short.add(`${big(x[0])}${[...x.slice(1)].map(any).join('')}(?:'s|s)?`);
  }
  const parts = [...long.sort((a, b) => b.length - a.length).map(whole), ...[...short].sort((a, b) => b.length - a.length)]; if (!parts.length) return { hide: x => x, bring: x => x };
  const re = new RegExp(`(?<!\\p{L})(?:${parts.join('|')})(?!\\p{L})`, 'gu'), found = [];
  return {
    hide: x => x.replace(re, m => { let i = found.indexOf(m); if (i < 0) i = found.push(m) - 1; return `{${i + 1}}`; }),
    bring: x => x.replace(/\{(\d+)\}/g, (m, i) => found[i - 1] ?? ''),
  };
}
