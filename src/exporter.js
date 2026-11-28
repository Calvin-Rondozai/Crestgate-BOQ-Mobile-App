import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FS from 'expo-file-system/legacy';
import { buildHtml } from './template';
import { buildXlsx } from './excel';

const fname = (q) => `BOQ-${q.number.replace(/[^A-Za-z0-9-]/g, '-')}`;
const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
export const printQuote = (q, s) => Print.printAsync({ html: buildHtml(q, s), width: 595, height: 842 });

// Ask for the PDF as base64 and write it ourselves. We never read or copy the print cache
// file, because Expo Go isn't allowed to access it ("isn't readable").
async function makePdf(q, s) {
  const { base64 } = await Print.printToFileAsync({ html: buildHtml(q, s), width: 595, height: 842, base64: true });
  const uri = FS.cacheDirectory + fname(q) + '.pdf';
  await FS.writeAsStringAsync(uri, base64, { encoding: 'base64' });
  return { uri, base64 };
}

// Opens the share sheet (WhatsApp, Gmail, Drive...) with the PDF attached
export async function sendPdf(q, s) {
  const { uri } = await makePdf(q, s);
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'Send quotation', UTI: 'com.adobe.pdf' });
}

// Lets the user pick a folder on the phone and writes the file there. type: 'pdf' | 'xlsx'
export async function saveFile(q, s, type) {
  const perm = await FS.StorageAccessFramework.requestDirectoryPermissionsAsync();
  if (!perm.granted) return false;
  const isPdf = type === 'pdf';
  const base64 = isPdf ? (await makePdf(q, s)).base64 : await buildXlsx(q, s);
  const dest = await FS.StorageAccessFramework.createFileAsync(perm.directoryUri, fname(q), isPdf ? 'application/pdf' : XLSX_MIME);
  await FS.writeAsStringAsync(dest, base64, { encoding: 'base64' });
  return true;
}
