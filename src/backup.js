// Backup and restore of all quotes + settings as one JSON file.
import * as FS from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { migrate } from './calc';

const name = () => `crestgate-boq-backup-${new Date().toISOString().slice(0, 10)}`;
const build = (quotes, settings) => JSON.stringify({ app: 'crestgate-boq', version: 1, exportedAt: new Date().toISOString(), settings, quotes }, null, 1);

// Opens the share sheet (Drive, WhatsApp, Gmail...) with the backup file
export async function shareBackup(quotes, settings) {
  const uri = FS.cacheDirectory + name() + '.json';
  await FS.writeAsStringAsync(uri, build(quotes, settings));
  await Sharing.shareAsync(uri, { mimeType: 'application/json', dialogTitle: 'Share backup' });
}

// Saves the backup into a folder the user picks on the phone
export async function saveBackup(quotes, settings) {
  const perm = await FS.StorageAccessFramework.requestDirectoryPermissionsAsync();
  if (!perm.granted) return false;
  const dest = await FS.StorageAccessFramework.createFileAsync(perm.directoryUri, name(), 'application/json');
  await FS.writeAsStringAsync(dest, build(quotes, settings));
  return true;
}

// Lets the user pick a backup file; returns { quotes, settings } or null if cancelled
export async function pickBackup() {
  const res = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
  if (res.canceled || !res.assets?.length) return null;
  const text = await FS.readAsStringAsync(res.assets[0].uri);
  let data;
  try { data = JSON.parse(text); } catch (e) { throw new Error('That file is not a Crestgate BOQ backup.'); }
  if (data?.app !== 'crestgate-boq' || !Array.isArray(data.quotes)) throw new Error('That file is not a Crestgate BOQ backup.');
  return { settings: data.settings || null, quotes: data.quotes.map(migrate) };
}
