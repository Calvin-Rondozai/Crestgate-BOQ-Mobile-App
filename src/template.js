// Crestgate Contracting - Bill of Quantities. Matches the supplied sample PDF (Poppins + Lora, paginated, header repeated).
import { computeQuote, fmt, fmtQty, n } from './calc';
import LOGO, { LOGO_ASPECT } from './logo';
import FONTS from './fonts';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const NAVY = '#12295a';
const PILLS = [['Architectural designs', 135.5], ['Aluminium works', 108], ['Building construction', 136], ['Renovations', 84.6]];
const CAP = 437; // usable row height per page, in 1/595 page-width units
const ROW = 23.1;
// Every px becomes a multiple of 1/595 of the page width, so the layout fills the page at any print width.
const U = (css) => css.replace(/(-?\d*\.?\d+)px/g, (m, v) => `calc(var(--u)*${v})`);

const ico = (inner) => `<span class="ic"><svg viewBox="0 0 24 24" style="width:10px;height:10px" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${inner}</svg></span>`;
const PIN = '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>';
const PHONE = '<path d="M5 4h3.5l1.7 4.2-2.2 1.4a11 11 0 0 0 5.4 5.4l1.4-2.2 4.2 1.7V18a1.5 1.5 0 0 1-1.6 1.5A14.5 14.5 0 0 1 3.5 5.6 1.5 1.5 0 0 1 5 4z"/>';
const MAIL = '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3.5 7l8.5 6 8.5-6"/>';

const est = (text, cpl, base = ROW) => base + (Math.max(1, Math.ceil(String(text || '').length / cpl)) - 1) * 13.5;

function buildRows(c, cur) {
  const out = []; // { h: height, k: rows to keep with, html }
  const P = (h, k, html) => out.push({ h, k, html });
  c.secs.forEach((S, si) => {
    const sec = S.sec;
    if ((sec.title || '').trim()) P(24, 1, `<tr class="sec"><td class="n">${si + 1}</td><td colspan="5">${esc(sec.title)}</td></tr>`);
    S.rows.forEach((r, ri) => {
      if (r.type === 'group') P(est(r.desc, 70), 2, `<tr class="grp"><td class="l">${r.letter ? r.letter + '.' : ''}</td><td colspan="5">${esc(r.desc)}</td></tr>`);
      else if (r.type === 'head') P(est(r.desc, 70), 1, `<tr class="hd"><td></td><td colspan="5">${esc(r.desc)}</td></tr>`);
      else if (r.type === 'note') P(est(r.desc, 85, 20), 0, `<tr class="nt"><td></td><td colspan="5">${esc(r.desc)}</td></tr>`);
      else {
        const sub = r.type === 'sub';
        const priced = String(r.rate).trim() !== '';
        let keep = 0; while (S.rows[ri + 1 + keep]?.type === 'note' && keep < 8) keep++; // keep an item with its notes
        P(est(r.desc, sub ? 31 : 34), keep, `<tr><td class="l">${r.letter ? r.letter + '.' : ''}</td><td${sub ? ' class="ind"' : ''}>${esc(r.desc)}</td><td class="c">${esc(r.unit)}</td><td class="c">${esc(fmtQty(r.qty))}</td><td class="r">${priced ? fmt(n(r.rate)) : ''}</td><td class="r">${priced ? fmt(r.amount) : ''}</td></tr>`);
      }
    });
    if (S.showSub) {
      P(ROW, 2, `<tr class="st"><td></td><td colspan="4">SUB - TOTAL</td><td class="r">${fmt(S.sum)}</td></tr>`);
      P(ROW, 1, `<tr class="tr"><td></td><td colspan="4">ADD: TRANSPORT</td><td class="r">${fmt(S.tr)}</td></tr>`);
    }
    if (S.label) P(est(S.label, 60), 0, `<tr class="tt"><td></td><td colspan="4">${esc(S.label)}</td><td class="r">${fmt(S.total)}</td></tr>`);
  });
  if (out.length) out[out.length - 1].k = 1;
  if (c.disc || c.tax) {
    P(ROW, 1, `<tr class="st"><td></td><td colspan="4">SUB - TOTAL</td><td class="r">${fmt(c.sub)}</td></tr>`);
    if (c.disc) P(ROW, 1, `<tr class="tr"><td></td><td colspan="4">LESS: DISCOUNT</td><td class="r">-${fmt(c.disc)}</td></tr>`);
    if (c.tax) P(ROW, 1, `<tr class="tr"><td></td><td colspan="4">ADD: TAX</td><td class="r">${fmt(c.tax)}</td></tr>`);
  }
  P(28, 0, `<tr class="gt"><td colspan="5" class="r">T O T A L</td><td class="r amt">${esc(cur)} ${fmt(c.total)}</td></tr>`);
  return out;
}

function paginate(rows) {
  const pages = [[]];
  let used = 0;
  rows.forEach((r, i) => {
    let need = 0;
    for (let k = 0; k <= (r.k || 0) && i + k < rows.length; k++) need += rows[i + k].h;
    const cur = pages[pages.length - 1];
    if (used + need > CAP && cur.length) { pages.push([]); used = 0; }
    pages[pages.length - 1].push(r);
    used += r.h;
  });
  return pages;
}

export function buildHtml(q, s, opts = {}) {
  const c = computeQuote(q);
  const pages = paginate(buildRows(c, s.currency));
  let x = 21;
  const pills = PILLS.map(([t, w]) => { const h = `<div class="pill" style="left:${x}px;width:${w}px">${t}</div>`; x += w + 6.6; return h; }).join('');
  const head = `<div class="logo"></div>
   <div class="crow" style="top:27.5px"><span class="t">${esc(s.address)}</span>${ico(PIN)}</div>
   <div class="crow" style="top:54px"><span class="t">${esc(s.phone)}</span>${ico(PHONE)}</div>
   <div class="crow" style="top:80.5px"><span class="t">${esc(s.email)}</span>${ico(MAIL)}</div>
   ${pills}
   <div class="banner"><div class="bn">BILL OF QUANTITIES (BOQ)</div><div class="s1"></div><div class="s2"></div></div>
   <div class="box" style="left:21px;width:335px"><div class="ir"><span class="k">PROJECT</span><span class="v">${esc(q.project)}</span></div><div class="ir"><span class="k">CLIENT</span><span class="v">${esc(q.clientName)}</span></div><div class="ir"><span class="k">LOCATION</span><span class="v">${esc(q.location)}</span></div></div>
   <div class="box" style="left:367.6px;width:208px"><div class="ir"><span class="k" style="width:63px">BOQ REF</span><span class="v">${esc(q.number)}</span></div><div class="ir"><span class="k" style="width:63px">DATE</span><span class="v">${esc(q.date)}</span></div></div>`;
  const cols = '<colgroup><col style="width:46px"><col><col style="width:49px"><col style="width:47px"><col style="width:78px"><col style="width:104.5px"></colgroup>';
  const thead = '<thead><tr><th class="l">ITEM</th><th>DESCRIPTION</th><th class="c">UNIT</th><th class="c">QTY</th><th class="c">RATE</th><th class="c">AMOUNT</th></tr></thead>';
  const body = pages.map((rows, i) => `<div class="page${i === pages.length - 1 ? ' last' : ''}">${head}
   <div class="wm"></div>
   <div class="tw"><table>${cols}${thead}<tbody>${rows.map((r) => r.html).join('')}</tbody></table></div>
   <div class="pg">Page ${i + 1} of ${pages.length}</div></div>`).join('');

  const html = `<html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/><style>
  @page{size:A4;margin:0}
  :root{--u:calc(100vw/595)}
  html,body{margin:0;background:${opts.preview ? '#d1d1d6' : '#fff'}}
  *{box-sizing:border-box}
  body{font-family:'Poppins',Helvetica,Arial,sans-serif;color:${NAVY};-webkit-print-color-adjust:exact;print-color-adjust:exact}
  .page{position:relative;width:595px;height:841px;overflow:hidden;background:#fff;break-after:page;page-break-after:always;${opts.preview ? 'margin-bottom:10px;' : ''}}
  .page.last{break-after:auto;page-break-after:auto}
  .logo{position:absolute;left:21px;top:${(65 - 261 / LOGO_ASPECT / 2).toFixed(1)}px;width:261px;height:${(261 / LOGO_ASPECT).toFixed(1)}px;background:url(@@LOGO@@) no-repeat left center/contain}
  .crow{position:absolute;right:14px;height:19px;display:flex;align-items:center;white-space:nowrap}
  .crow .t{font-size:9px;font-weight:500;margin-right:8px;color:#1f3a70}
  .ic{display:inline-flex;width:19px;height:19px;border-radius:50%;background:${NAVY};align-items:center;justify-content:center;flex:none}
  .pill{position:absolute;top:125px;height:22.5px;border-radius:12px;background:linear-gradient(180deg,#1d3b78,#0e2352);color:#fff;font-size:6.4px;font-weight:500;letter-spacing:1.2px;text-transform:uppercase;display:flex;align-items:center;justify-content:center;white-space:nowrap;overflow:hidden}
  .banner{position:absolute;left:0;top:178px;width:480px;height:44px;filter:drop-shadow(0 3px 3px rgba(10,25,60,.35))}
  .bn{position:absolute;left:0;top:0;width:430px;height:44px;background:linear-gradient(180deg,rgba(255,255,255,.14),rgba(0,0,0,.16)),linear-gradient(90deg,#102a62,#1f4a8f);clip-path:polygon(0 0,100% 0,calc(100% - 30px) 100%,0 100%);color:#fff;font-family:'Lora',Georgia,serif;font-weight:700;font-size:19.6px;letter-spacing:1.4px;padding:0 0 0 22px;display:flex;align-items:center;white-space:nowrap;text-shadow:0 1px 2px rgba(0,0,0,.4)}
  .s1,.s2{position:absolute;top:0;height:44px;background:linear-gradient(90deg,#d3d9e4,#8e9bb3)}
  .s1{left:402px;width:56px;clip-path:polygon(31px 0,100% 0,calc(100% - 26px) 100%,0 100%)}
  .s2{left:436px;width:40px;clip-path:polygon(26px 0,100% 0,calc(100% - 22px) 100%,0 100%)}
  .box{position:absolute;top:244px;height:82px;background:#f3f6fb;border:1px solid #dbe3ef;border-radius:7px;padding:2px 14px 0}
  .ir{display:flex;align-items:center;height:26.5px;white-space:nowrap}
  .k{display:inline-block;width:70px;flex:none;font-size:6.4px;letter-spacing:1.6px;font-weight:600;color:#7b8499}
  .v{font-size:9px;font-weight:600;min-width:0;overflow:hidden;text-overflow:ellipsis}
  .wm{position:absolute;left:148px;top:${(593 - 300 / LOGO_ASPECT / 2).toFixed(1)}px;width:300px;height:${(300 / LOGO_ASPECT).toFixed(1)}px;opacity:.06;background:url(@@LOGO@@) no-repeat center/contain}
  .tw{position:absolute;left:21px;top:348px;width:553.5px;z-index:1}
  table{width:100%;border-collapse:collapse;table-layout:fixed}
  th{background:linear-gradient(180deg,#1d3b78,#0e2352);color:#fff;font-size:7px;letter-spacing:1.5px;text-align:left;padding:0 6px;height:26.5px;font-weight:600;white-space:nowrap}
  th.l{padding-left:0;text-align:center}th:first-child{border-top-left-radius:6px}th:last-child{border-top-right-radius:6px}
  th.c{text-align:center;padding:0}
  td{height:23.1px;padding:0 6px;border-bottom:.7px solid #e4eaf4;font-size:10.2px;font-weight:400;line-height:1.3;vertical-align:middle;overflow-wrap:anywhere}
  tbody tr:nth-child(even) td{background:rgba(238,243,250,.6)}
  td.l{text-align:center;padding:0;color:#51618a;font-size:9.4px}
  td.c{text-align:center;padding:0 2px;white-space:nowrap}
  td.r{text-align:right;padding-right:8px;white-space:nowrap}
  td.r:last-child{padding-right:10px}
  .ind{padding-left:17px}
  .sec td{background:linear-gradient(180deg,#1f3d78,#13295c)!important;color:#fff;font-weight:600;font-size:10px;letter-spacing:1.8px;text-transform:uppercase;height:24px;border:0}
  .sec td.n{text-align:center;padding:0;font-size:11px;font-weight:700;letter-spacing:0;color:#fff}
  .grp td{background:rgba(233,238,247,.92)!important;font-weight:600;color:${NAVY}}
  .grp td.l{font-weight:500}
  .hd td{font-weight:600;font-size:9.4px}
  .nt td{color:#5b6a8a;font-size:9px;height:20px;padding-left:17px}
  .nt td:first-child{padding-left:6px}
  .st td{font-weight:600;background:transparent!important;font-size:9.6px}
  .tr td{background:transparent!important;font-size:9.6px}
  .tt td{background:rgba(233,238,247,.92)!important;font-weight:600;font-size:9.2px}
  .gt td{background:rgba(233,238,247,.92)!important;border-bottom:2px solid ${NAVY};height:28px;font-weight:600;font-size:7.5px;letter-spacing:3px}
  .gt td.amt{font-size:11.5px;letter-spacing:0;font-weight:700}
  .pg{position:absolute;left:0;right:0;bottom:12px;text-align:center;font-size:7.6px;color:#8a94a8}
  </style></head><body>${body}</body></html>`;
  return html
    .replace(/<style>[\s\S]*?<\/style>/, (m) => U(m).replace('</style>', `${'@@FONTS@@'}</style>`))
    .replace(/style="([^"]*)"/g, (m, v) => `style="${U(v)}"`)
    .split('@@LOGO@@').join(LOGO)
    .replace('@@FONTS@@', FONTS);
}
