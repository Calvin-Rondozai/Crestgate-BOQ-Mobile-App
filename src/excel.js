// Builds a real .xlsx (with formulas, fills and number formats) using JSZip. Returns base64.
import JSZip from 'jszip';
import { computeQuote, n } from './calc';

const X = (v) => String(v ?? '').replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]));
const COLS = ['A', 'B', 'C', 'D', 'E', 'F'];

// cellXfs style ids (see STYLES below)
const ST = { bold: 1, title: 2, head: 3, sec: 4, grp: 5, txt: 6, num: 7, ctr: 8, note: 9, bTxt: 10, bNum: 11, totTxt: 12, totNum: 13, ind: 14 };

const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.00"/></numFmts>
<fonts count="6">
<font><sz val="10"/><name val="Arial"/></font>
<font><b/><sz val="10"/><name val="Arial"/></font>
<font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Arial"/></font>
<font><b/><sz val="16"/><color rgb="FF12295A"/><name val="Arial"/></font>
<font><i/><sz val="9"/><color rgb="FF5B6A8A"/><name val="Arial"/></font>
<font><b/><sz val="10"/><color rgb="FF12295A"/><name val="Arial"/></font>
</fonts>
<fills count="4">
<fill><patternFill patternType="none"/></fill>
<fill><patternFill patternType="gray125"/></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FF1A3366"/><bgColor indexed="64"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFE8EEF7"/><bgColor indexed="64"/></patternFill></fill>
</fills>
<borders count="2">
<border><left/><right/><top/><bottom/><diagonal/></border>
<border><left/><right/><top/><bottom style="thin"><color rgb="FFE3E9F3"/></bottom><diagonal/></border>
</borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="15">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="0" fontId="2" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="2" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
<xf numFmtId="0" fontId="5" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>
<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"/>
<xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"/>
<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="center"/></xf>
<xf numFmtId="0" fontId="4" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment indent="2"/></xf>
<xf numFmtId="0" fontId="1" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1"/>
<xf numFmtId="164" fontId="1" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1"/>
<xf numFmtId="0" fontId="1" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>
<xf numFmtId="164" fontId="1" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"/>
<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment indent="2"/></xf>
</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;

export async function buildXlsx(q, s) {
  const c = computeQuote(q);
  const rows = [];
  let r = 0;
  const add = (cells = []) => { r += 1; if (cells.length) rows.push({ r, cells }); return r; };
  const T = (col, text, st = 0) => ({ col, t: 's', v: text, st });
  const Nm = (col, num, st) => ({ col, t: 'n', v: num, st });
  const F = (col, f, v, st) => ({ col, t: 'f', f, v, st });
  const E = (col, st) => ({ col, t: 'e', st });
  const fill = (from, st) => COLS.slice(from).map((col) => E(col, st));

  add([T('A', s.businessName, ST.title)]);
  add([T('A', s.address)]);
  add([T('A', [s.phone, s.email].filter(Boolean).join('   |   '))]);
  add();
  add([T('A', 'BILL OF QUANTITIES (BOQ)', ST.title)]);
  add();
  [['Project', q.project], ['Client', q.clientName], ['Location', q.location], ['BOQ Ref', q.number], ['Date', q.date]]
    .forEach(([k, v]) => add([T('A', k, ST.bold), T('B', v)]));
  add();
  add(['ITEM', 'DESCRIPTION', 'UNIT', 'QTY', 'RATE', 'AMOUNT'].map((h, i) => T(COLS[i], h, ST.head)));

  const refs = [];
  c.secs.forEach((S, si) => {
    if ((S.sec.title || '').trim()) add([T('A', String(si + 1), ST.sec), T('B', S.sec.title.toUpperCase(), ST.sec), ...fill(2, ST.sec)]);
    const first = r + 1;
    S.rows.forEach((row) => {
      if (row.type === 'group') add([T('A', row.letter ? row.letter + '.' : '', ST.grp), T('B', row.desc, ST.grp), ...fill(2, ST.grp)]);
      else if (row.type === 'head') add([E('A', ST.txt), T('B', row.desc, ST.bTxt), ...fill(2, ST.txt)]);
      else if (row.type === 'note') add([E('A', ST.txt), T('B', row.desc, ST.note), ...fill(2, ST.txt)]);
      else {
        const rn = r + 1;
        const priced = String(row.rate).trim() !== '';
        const qtyNum = String(row.qty).trim() !== '' && !Number.isNaN(Number(String(row.qty).replace(/,/g, '')));
        add([
          T('A', row.letter ? row.letter + '.' : '', ST.txt),
          T('B', row.desc, row.type === 'sub' ? ST.ind : ST.txt),
          T('C', row.unit, ST.ctr),
          qtyNum ? Nm('D', n(row.qty), ST.ctr) : T('D', row.qty, ST.ctr),
          priced ? Nm('E', n(row.rate), ST.num) : E('E', ST.txt),
          priced ? F('F', `ROUND(N(D${rn})*N(E${rn}),2)`, row.amount, ST.num) : E('F', ST.txt),
        ]);
      }
    });
    const last = r;
    let sumRef = `SUM(F${first}:F${last})`;
    if (S.showSub) {
      const sr = add([E('A', ST.txt), T('B', 'SUB - TOTAL', ST.bTxt), ...['C', 'D', 'E'].map((x) => E(x, ST.txt)), F('F', sumRef, S.sum, ST.bNum)]);
      const tr = add([E('A', ST.txt), T('B', 'ADD: TRANSPORT'), ...['C', 'D', 'E'].map((x) => E(x, ST.txt)), Nm('F', S.tr, ST.num)]);
      sumRef = `F${sr}+F${tr}`;
    }
    if (S.label) {
      const tt = add([E('A', ST.totTxt), T('B', S.label, ST.totTxt), ...['C', 'D', 'E'].map((x) => E(x, ST.totTxt)), F('F', sumRef, S.total, ST.totNum)]);
      refs.push(`F${tt}`);
    } else refs.push(`(${sumRef})`);
  });

  add();
  let grandF = refs.join('+') || '0';
  if (c.disc || c.tax) {
    const sub = add([E('A', ST.txt), T('B', 'SUB - TOTAL', ST.bTxt), ...['C', 'D', 'E'].map((x) => E(x, ST.txt)), F('F', grandF, c.sub, ST.bNum)]);
    let g = `F${sub}`;
    if (c.disc) { const d = add([E('A', ST.txt), T('B', 'LESS: DISCOUNT'), ...['C', 'D', 'E'].map((x) => E(x, ST.txt)), Nm('F', -c.disc, ST.num)]); g += `+F${d}`; }
    if (c.tax) { const t = add([E('A', ST.txt), T('B', `ADD: TAX (${q.taxRate}%)`), ...['C', 'D', 'E'].map((x) => E(x, ST.txt)), F('F', `ROUND((F${sub}${c.disc ? `-${c.disc}` : ''})*${n(q.taxRate)}/100,2)`, c.tax, ST.num)]); g += `+F${t}`; }
    grandF = g;
  }
  add([E('A', ST.totTxt), T('B', `TOTAL (${s.currency})`, ST.totTxt), ...['C', 'D', 'E'].map((x) => E(x, ST.totTxt)), F('F', grandF, c.total, ST.totNum)]);

  const cellXml = (cell, rn) => {
    const ref = `${cell.col}${rn}`;
    if (cell.t === 's') return `<c r="${ref}" s="${cell.st}" t="inlineStr"><is><t xml:space="preserve">${X(cell.v)}</t></is></c>`;
    if (cell.t === 'n') return `<c r="${ref}" s="${cell.st}"><v>${cell.v}</v></c>`;
    if (cell.t === 'f') return `<c r="${ref}" s="${cell.st}"><f>${X(cell.f)}</f><v>${cell.v}</v></c>`;
    return `<c r="${ref}" s="${cell.st}"/>`;
  };
  const sheetData = rows.map(({ r: rn, cells }) => `<row r="${rn}">${cells.map((cell) => cellXml(cell, rn)).join('')}</row>`).join('');
  const sheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0" showGridLines="0"/></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols><col min="1" max="1" width="8" customWidth="1"/><col min="2" max="2" width="62" customWidth="1"/><col min="3" max="3" width="9" customWidth="1"/><col min="4" max="4" width="10" customWidth="1"/><col min="5" max="5" width="12" customWidth="1"/><col min="6" max="6" width="16" customWidth="1"/></cols><sheetData>${sheetData}</sheetData><pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="portrait" fitToWidth="1" fitToHeight="0"/></worksheet>`;

  const zip = new JSZip();
  zip.file('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`);
  zip.file('_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
  zip.file('xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="BOQ" sheetId="1" r:id="rId1"/></sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`);
  zip.file('xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`);
  zip.file('xl/styles.xml', STYLES);
  zip.file('xl/worksheets/sheet1.xml', sheet);
  return zip.generateAsync({ type: 'base64', compression: 'DEFLATE' });
}
