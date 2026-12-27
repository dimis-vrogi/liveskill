/* Greek names change when you call someone: Νίκος, but "Γεια σου, Νίκο". Used by the browser and by the server. */
export const first = name => String(name || '').trim().split(/\s+/)[0] || '';
export function call(name) {
  const n = first(name); if (/[αάηή]ς$/.test(n)) return n.slice(0, -1);
  if (!/ος$/.test(n)) return n;
  const i = n.search(/[άέήίόύώΆΈΉΊΌΎΏΐΰ](?!.*[άέήίόύώΐΰ])/); if (i < 0) return n;                                  /* written without an accent: leave it */
  const after = n.slice(i + 1).match(/αι|ει|οι|ου|υι|αυ|ευ|[αεηιουωϊϋ]/g) || [];
  return n.slice(0, -2) + (after.length === 1 ? 'ο' : 'ε');      /* Νίκος, Νίκο. Αλέξανδρος, Αλέξανδρε */
}
/* a full stop, unless the name already ends with one: "Παράδειγμα Α.Ε." */
export const dot = x => /[.!?;…]$/.test(x) ? x : x + '.';
/* for comparing: small letters, no accents, one kind of sigma */
export const flat = x => String(x ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ς/g, 'σ');
/* and without signs: "Ημ/νία λήξης:" becomes "ημ νια ληξησ" */
export const bare = x => flat(x).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/* People sign in with an email or, if they have none, with their mobile number. Gives the tidy form, or '' when it is neither. */
export function contact(v) {
  const x = String(v ?? '').trim(); if (x.length > 200) return '';
  if (/^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/.test(x)) return x.toLowerCase();
  let p = x.replace(/[\s().-]/g, ''); if (/^69\d{8}$/.test(p)) p = '+30' + p; if (/^00\d{8,}$/.test(p)) p = '+' + p.slice(2);
  return /^\+\d{8,15}$/.test(p) ? p : '';
}
