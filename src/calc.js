// Pure helpers: no React / storage imports, so they are easy to test.
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const n = (v) => parseFloat(String(v ?? '').replace(/,/g, '')) || 0;
export const round2 = (x) => Math.round(x * 100 + 1e-6) / 100;
const commas = (s) => s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
export const fmt = (x) => commas(round2(x).toFixed(2));
export const fmtQty = (v) => {
  const s = String(v ?? '').trim().replace(/,/g, '');
  if (!s) return '';
  if (Number.isNaN(Number(s))) return String(v);
  const [i, d] = s.split('.');
  return commas(i) + (d !== undefined ? '.' + d : '');
};
export const money = (x, cur) => `${cur} ${fmt(x)}`;
const letterOf = (i) => (i < 26 ? String.fromCharCode(97 + i) : String.fromCharCode(96 + Math.floor(i / 26)) + String.fromCharCode(97 + (i % 26)));

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const today = () => { const d = new Date(); return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };

// Row types: group (a. heading), item (priced), sub (indented priced item), head (bold line), note (grey line)
export const newRow = (type = 'item') => ({ id: uid(), type, desc: '', unit: '', qty: type === 'item' || type === 'sub' ? '1' : '', rate: '' });
export const newSection = () => ({ id: uid(), title: '', transport: '', rows: [newRow('item')] }); // transport is an amount in dollars

// v2 = transport in dollars. Older quotes are converted once: legacy item lists become one section,
// and a transport percentage becomes the equivalent dollar amount.
export const migrate = (q) => {
  if (q.v >= 2) return q;
  const sections = q.sections
    ? q.sections.map((sec) => {
      const sum = round2(sec.rows.reduce((a, r) => ((r.type === 'item' || r.type === 'sub') ? a + round2(n(r.qty) * n(r.rate)) : a), 0));
      const pct = n(sec.transport);
      return { ...sec, transport: pct > 0 ? String(round2((sum * pct) / 100)) : '' };
    })
    : [{ id: uid(), title: '', transport: '', rows: (q.items || []).map((i) => ({ id: i.id || uid(), type: 'item', desc: i.desc || '', unit: i.unit || '', qty: i.qty ?? '', rate: i.rate ?? i.price ?? '' })) }];
  return { ...q, v: 2, sections };
};

export function computeQuote(q) {
  const secs = (q.sections || []).map((sec) => {
    let li = 0;
    const hasGroup = sec.rows.some((r) => r.type === 'group');
    const rows = sec.rows.map((r) => {
      const priced = r.type === 'item' || r.type === 'sub';
      // sub-headings are always lettered; a group with no sub-headings letters its items instead
      const lettered = r.type === 'group' || (r.type === 'item' && !hasGroup);
      return { ...r, letter: lettered ? letterOf(li++) : '', amount: priced ? round2(n(r.qty) * n(r.rate)) : 0 };
    });
    const sum = round2(rows.reduce((a, r) => a + r.amount, 0));
    const tr = Math.max(0, round2(n(sec.transport)));
    const total = round2(sum + tr);
    const title = (sec.title || '').trim().toUpperCase();
    const label = (sec.totalLabel || '').trim() || (title ? (tr > 0 ? `TOTAL SUM OF MATERIALS & TRANSPORT FOR ${title}` : `TOTAL SUM OF MATERIALS FOR ${title}`) : '');
    return { sec, rows, sum, tr, total, label, showSub: tr > 0 };
  });
  const sub = round2(secs.reduce((a, s) => a + s.total, 0));
  const disc = n(q.discount);
  const tax = round2((Math.max(sub - disc, 0) * n(q.taxRate)) / 100);
  return { secs, sub, disc, tax, total: round2(Math.max(sub - disc, 0) + tax) };
}
export const totals = computeQuote;
