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
