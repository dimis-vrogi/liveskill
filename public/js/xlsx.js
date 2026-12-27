/* Reads an Excel file (.xlsx) or a list saved as .csv. Everything happens on this computer: the file itself is never sent.
   Gives { sheets: [{ name, rows }] }. A row is a list of cells: null, or { t: the text, n: the number, d: 'YYYY-MM-DD' }.
   rows.over is set when the sheet was longer than what is read here.
   It uses only what browsers and Node already have, so the tests can run it too. */
export const ROWS = 5000; const COLS = 200, MOST = 80e6;
export class BadFile extends Error { constructor(code) { super(code); this.code = code; } }
const tidy = x => String(x).replace(/_x([0-9A-Fa-f]{4})_/g, (m, h) => String.fromCharCode(parseInt(h, 16))).replace(/[\s\u00a0\u200b\ufeff]+/g, ' ').trim();
const text = x => { const t = tidy(x); return t ? { t } : null; };

/* ---------- the zip around an .xlsx ---------- */
const u16 = (b, i) => b[i] | b[i + 1] << 8, u32 = (b, i) => (b[i] | b[i + 1] << 8 | b[i + 2] << 16 | b[i + 3] << 24) >>> 0, FULL = 0xffffffff;
async function inflate(raw) {
  let s; try { s = new DecompressionStream('deflate-raw'); } catch { throw new BadFile('browser'); }
  const r = new Blob([raw]).stream().pipeThrough(s).getReader(), parts = []; let n = 0;
  try { for (;;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > MOST) { r.cancel().catch(() => {}); throw new BadFile('big'); } parts.push(value); } }
  catch (e) { throw e instanceof BadFile ? e : new BadFile('broken'); }
  const out = new Uint8Array(n); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; } return out;
}
function unzip(b) {
  let end = b.length - 22; while (end >= 0 && end > b.length - 66000 && u32(b, end) !== 0x06054b50) end--;
  if (end < 0 || u32(b, end) !== 0x06054b50) throw new BadFile('broken');
  const files = new Map(), name = new TextDecoder(); let at = u32(b, end + 16);
  for (let k = u16(b, end + 10); k > 0; k--) {
    if (u32(b, at) !== 0x02014b50) throw new BadFile('broken');
    const n = u16(b, at + 28), x = u16(b, at + 30), f = { locked: u16(b, at + 8) & 1, how: u16(b, at + 10), size: u32(b, at + 20), at: u32(b, at + 42) };
    let big = u32(b, at + 24) === FULL ? 8 : 0;                                             /* very large archives keep the numbers in an extra field */
    for (let i = at + 46 + n; i < at + 46 + n + x; i += 4 + u16(b, i + 2)) if (u16(b, i) === 1) { if (f.size === FULL) { f.size = u32(b, i + 4 + big); big += 8; } if (f.at === FULL) f.at = u32(b, i + 4 + big); }
    files.set(name.decode(b.subarray(at + 46, at + 46 + n)).replace(/^\//, '').toLowerCase(), f); at += 46 + n + x + u16(b, at + 32);
  }
  return {
    has: p => files.has(p.toLowerCase()),
    async read(p) {
      const f = files.get(p.toLowerCase()); if (!f) return null; if (f.locked) throw new BadFile('old'); if (u32(b, f.at) !== 0x04034b50) throw new BadFile('broken');
      const from = f.at + 30 + u16(b, f.at + 26) + u16(b, f.at + 28), raw = b.subarray(from, from + f.size); if (f.how !== 0 && f.how !== 8) throw new BadFile('broken');
      return new TextDecoder().decode(f.how ? await inflate(raw) : raw);
    },
  };
}

/* ---------- the XML inside it ---------- */
const PART = /<(?:(\/)?(?:[\w.-]+:)?([\w.-]+)((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/)?>|\?[\s\S]*?\?>|!--[\s\S]*?-->|!\[CDATA\[([\s\S]*?)\]\]>|![^>]*>)|([^<]+)/g;
const SIGN = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }, plain = s => s.includes('&') ? s.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(\w+));/gi, (m, h, d, n) => h ? String.fromCodePoint(parseInt(h, 16)) : d ? String.fromCodePoint(+d) : SIGN[n] ?? m) : s;
function walk(xml, { open = () => {}, close = () => {}, words = () => {} }) {
  PART.lastIndex = 0; let m; const s = xml ?? '';
  while ((m = PART.exec(s))) { if (m[6] !== undefined) words(plain(m[6])); else if (m[5] !== undefined) words(m[5]); else if (m[2]) { if (m[1]) close(m[2]); else { if (open(m[2], m[3]) === false) return; if (m[4]) close(m[2]); } } }
}
const RX = {}, attr = (raw, name) => { const m = raw.match(RX[name] ??= new RegExp(`\\s(?:[\\w.-]+:)?${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`)); return m ? plain(m[1] ?? m[2]) : null; };

function strings(xml) {                                 /* the shared list of texts; small print above Japanese words is left out */
  const out = []; let now = '', on = false, skip = false;
  walk(xml, { open: tag => { if (tag === 'si') now = ''; else if (tag === 'rPh') skip = true; else if (tag === 't') on = !skip; }, words: x => { if (on) now += x; }, close: tag => { if (tag === 'si') out.push(now); else if (tag === 'rPh') skip = false; else if (tag === 't') on = false; } });
  return out;
}
function dateStyles(xml) {                              /* which cell styles show a number as a date */
  const own = {}, out = []; let inside = false; const ready = id => (id >= 14 && id <= 17) || id === 22 || (id >= 27 && id <= 36) || (id >= 50 && id <= 58);
  walk(xml, {
    open: (tag, a) => { if (tag === 'numFmt') own[attr(a, 'numFmtId')] ??= attr(a, 'formatCode') || ''; else if (tag === 'cellXfs') inside = true; else if (tag === 'xf' && inside) { const id = +attr(a, 'numFmtId'), f = own[id]; out.push(f === undefined ? ready(id) : !/general/i.test(f) && /[dy]|m{3}/i.test(f.replace(/"[^"]*"|\\.|\[[^\]]*\]|[_*]./g, ''))); } },
    close: tag => { if (tag === 'cellXfs') inside = false; },
  });
  return out;
}
const pad = n => String(n).padStart(2, '0'), day = ms => { const d = new Date(ms); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`; };
export const fromSerial = (n, mac) => day((mac ? Date.UTC(1904, 0, 1) : n < 60 ? Date.UTC(1899, 11, 31) : Date.UTC(1899, 11, 30)) + Math.floor(n) * 864e5);
export const shown = d => d.split('-').reverse().map(Number).join('/');
const column = ref => { let n = 0; for (const ch of ref) { const k = ch.charCodeAt(0) & 95; if (k < 65 || k > 90) break; n = n * 26 + k - 64; } return n - 1; };

function sheetRows(xml, texts, dated, mac) {
  const rows = [], joined = []; let row = null, far = false, c = -1, kind = '', style = 0, val = '', on = false, skip = false;
  const cell = () => {
    if (kind === 's') return text(texts[+val] ?? ''); if (kind === 'inlineStr' || kind === 'str') return text(val); if (kind === 'e' || val.trim() === '') return null;
    if (kind === 'b') return { t: val.trim() === '1' ? 'TRUE' : 'FALSE' }; if (kind === 'd') return { t: shown(val.slice(0, 10)), d: val.slice(0, 10) };
    const n = +val; if (!Number.isFinite(n)) return text(val); if (dated[style] && n >= 1 && n < 2.9e6) { const d = fromSerial(n, mac); return { t: shown(d), n, d }; }
    return { t: String(+n.toPrecision(15)), n };
  };
  walk(xml, {
    open: (tag, a) => {
      if (tag === 'row') { const r = +attr(a, 'r'); const at = r ? r - 1 : rows.length; far = at >= ROWS; if (far) { row = null; return; } while (rows.length <= at) rows.push([]); row = rows[at]; c = -1; }
      else if (tag === 'c') { const r = attr(a, 'r'); c = r ? column(r) : c + 1; kind = attr(a, 't') || ''; style = +attr(a, 's') || 0; val = ''; }
      else if (tag === 'v') on = true; else if (tag === 'rPh') skip = true; else if (tag === 't') on = !skip; else if (tag === 'mergeCell') joined.push(attr(a, 'ref') || '');
    },
    words: x => { if (on) val += x; },
    close: tag => { if (tag === 'v' || tag === 't') on = false; else if (tag === 'rPh') skip = false; else if (tag === 'c' && (far || c >= COLS)) { if (cell()) rows.over = true; } else if (tag === 'c' && row && c >= 0) { const x = cell(); if (x) { while (row.length < c) row.push(null); row[c] = x; } } },
  });
  /* a name that was merged down over several rows belongs to all of them */
  for (const ref of joined) { const m = ref.match(/^([A-Z]+)(\d+):[A-Z]+(\d+)$/i); if (!m) continue; const col = column(m[1]), x = rows[m[2] - 1]?.[col]; if (x) for (let r = +m[2]; r < Math.min(+m[3], rows.length); r++) { while (rows[r].length <= col) rows[r].push(null); rows[r][col] ??= x; } }
  return rows;
}

const near = (from, to) => { if (to.startsWith('/')) return to.slice(1); const out = from.split('/').slice(0, -1); for (const p of to.split('/')) if (p === '..') out.pop(); else if (p !== '.') out.push(p); return out.join('/'); };
async function links(z, path) { const cut = path.lastIndexOf('/') + 1, out = []; walk(await z.read(`${path.slice(0, cut)}_rels/${path.slice(cut)}.rels`), { open: (tag, a) => { if (tag === 'Relationship') out.push({ id: attr(a, 'Id'), type: (attr(a, 'Type') || '').split('/').at(-1), to: near(path, attr(a, 'Target') || '') }); } }); return out; }
async function excel(b) {
  const z = unzip(b), main = []; walk(await z.read('_rels/.rels'), { open: (tag, a) => { if (tag === 'Relationship' && /officeDocument$/.test(attr(a, 'Type') || '')) main.push(near('', attr(a, 'Target') || '')); } });
  const book = main[0] || 'xl/workbook.xml'; if (/\.bin$/i.test(book) || z.has('content.xml')) throw new BadFile('kind'); if (!z.has(book)) throw new BadFile('type');
  const rel = await links(z, book), of = type => rel.find(x => x.type === type)?.to, texts = strings(of('sharedStrings') && await z.read(of('sharedStrings'))), dated = dateStyles(of('styles') && await z.read(of('styles'))), list = []; let mac = false;
  walk(await z.read(book), { open: (tag, a) => { if (tag === 'workbookPr') mac = /^(1|true)$/.test(attr(a, 'date1904') || ''); else if (tag === 'sheet' && !/hidden/i.test(attr(a, 'state') || '')) list.push({ name: attr(a, 'name') || '', to: rel.find(x => x.id === attr(a, 'id'))?.to }); } });
  if (!list.length) throw new BadFile('type');
  const sheets = []; for (const s of list.slice(0, 30)) { const xml = s.to && await z.read(s.to); if (xml) sheets.push({ name: s.name, rows: sheetRows(xml, texts, dated, mac) }); }
  return { sheets };
}

/* ---------- a list saved as text ---------- */
export function csv(all) {
  const told = all.match(/^sep=(.)\r?\n/i), s = told ? all.slice(told[0].length) : all, top = s.slice(0, 6000).replace(/"[^"]*"/g, ''), n = x => top.split(x).length - 1;
  const sep = told ? told[1] : [';', '\t', ','].sort((a, b) => n(b) - n(a))[0], rows = [[]]; let x = '', quoted = false, i = 0;
  const put = () => { const c = text(x); if (c && /^-?\d+([.,]\d+)?$/.test(c.t) && c.t.length < 16) c.n = +c.t.replace(',', '.'); if (rows.at(-1).length < COLS) rows.at(-1).push(c); x = ''; };
  for (; i < s.length && rows.length <= ROWS; i++) {
    const ch = s[i];
    if (quoted) { if (ch !== '"') x += ch; else if (s[i + 1] === '"') { x += '"'; i++; } else quoted = false; }
    else if (ch === '"' && !x.trim()) { quoted = true; x = ''; } else if (ch === sep) put(); else if (ch === '\n' || ch === '\r') { if (ch === '\r' && s[i + 1] === '\n') i++; put(); rows.push([]); } else x += ch;
  }
  if (x || rows.at(-1).length) put(); const out = rows.slice(0, ROWS); if (s.slice(i).trim()) out.over = true; return out;
}
function words(b) {                                     /* a Greek Excel saves .csv in the old Windows letters */
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b); if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(b);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return new TextDecoder('windows-1253').decode(b); }
}

/* bytes: the file's content */
export async function readBook(bytes) {
  const b = new Uint8Array(bytes); if (!b.length) throw new BadFile('empty'); if (b.length > 15e6) throw new BadFile('big');
  if (u32(b, 0) === 0x04034b50) return excel(b);
  if (u32(b, 0) === 0xe011cfd0) throw new BadFile('old');                                    /* .xls, or a file with a password */
  const s = words(b); if (/[\0-\x08]/.test(s.slice(0, 4000)) || /^\s*(%PDF|\{\\rtf)/.test(s)) throw new BadFile('type'); if (/^\s*(<!doctype|<html|<\?xml|<table|<meta)/i.test(s)) throw new BadFile('kind');
  return { sheets: [{ name: '', rows: csv(s) }] };
}
