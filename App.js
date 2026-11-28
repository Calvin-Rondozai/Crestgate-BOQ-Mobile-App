import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, BackHandler, StyleSheet, useColorScheme } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { DARK, LIGHT, ThemeCtx, useTheme } from './src/theme';
import { DialogProvider } from './src/dialog';
import { defaultSettings, loadQuotes, saveQuotes, loadSettings, saveSettings, newQuote, uid } from './src/storage';
import { History, Editor, Settings } from './src/screens';


function FloatingNav({ tab, setTab }) {
  const C = useTheme();
  const insets = useSafeAreaInsets();
  const items = [['history', 'Quotes', 'document-text'], ['settings', 'Settings', 'settings']];
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: Math.max(insets.bottom, 12) + 4, alignItems: 'center' }}>
      <View style={{
        flexDirection: 'row', backgroundColor: C.nav, borderRadius: 32, padding: 6, gap: 4,
        borderWidth: StyleSheet.hairlineWidth, borderColor: C.line,
        elevation: 12, shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 16, shadowOffset: { width: 0, height: 6 },
      }}>
        {items.map(([k, label, icon]) => {
          const on = tab === k;
          return (
            <Pressable key={k} onPress={() => setTab(k)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 46, paddingHorizontal: 20, borderRadius: 23, backgroundColor: on ? C.blue + '26' : 'transparent' }}>
              <Ionicons name={on ? icon : icon + '-outline'} size={22} color={on ? C.blue : C.sub} />
              <Text style={{ color: on ? C.blue : C.sub, fontSize: 15, fontWeight: on ? '600' : '500' }}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function Root() {
  const scheme = useColorScheme();
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState('history');
  const [quotes, setQuotes] = useState([]);
  const [settings, setSettings] = useState(defaultSettings);
  const [editing, setEditing] = useState(null);

  useEffect(() => {
    Promise.all([loadQuotes(), loadSettings()]).then(([q, s]) => { setQuotes(q); setSettings(s); setReady(true); });
  }, []);
  useEffect(() => {
    const h = BackHandler.addEventListener('hardwareBackPress', () => { if (editing) { setEditing(null); return true; } return false; });
    return () => h.remove();
  }, [editing]);

  if (!ready) return <View style={{ flex: 1, backgroundColor: '#000' }} />;

  const mode = settings.theme === 'system' ? (scheme === 'light' ? 'light' : 'dark') : settings.theme;
  const C = mode === 'light' ? LIGHT : DARK;

  const persist = (list) => { setQuotes(list); saveQuotes(list); };
  const onSettings = (s) => { setSettings(s); saveSettings(s); };
  const onSave = async (q) => {
    const isNew = !quotes.some((x) => x.id === q.id);
    persist(isNew ? [...quotes, { ...q, updatedAt: Date.now() }] : quotes.map((x) => (x.id === q.id ? { ...q, updatedAt: Date.now() } : x)));
    if (isNew) onSettings({ ...settings, nextNumber: settings.nextNumber + 1 });
  };
  const duplicate = (q) => {
    const fresh = newQuote(settings);
    persist([...quotes, { ...q, id: uid(), number: fresh.number, date: fresh.date, updatedAt: Date.now() }]);
    onSettings({ ...settings, nextNumber: settings.nextNumber + 1 });
  };

  return (
    <ThemeCtx.Provider value={C}>
      <DialogProvider>
        <StatusBar style={mode === 'light' ? 'dark' : 'light'} />
        {editing ? (
          <Editor key={editing.id} quote={editing} settings={settings} onSave={onSave} onClose={() => setEditing(null)} />
        ) : (
          <View style={{ flex: 1, backgroundColor: C.bg }}>
            {tab === 'history'
              ? <History quotes={quotes} settings={settings} onOpen={setEditing} onNew={() => setEditing(newQuote(settings))}
                  onDelete={(id) => persist(quotes.filter((q) => q.id !== id))} onDuplicate={duplicate} />
              : <Settings settings={settings} onChange={onSettings} />}
            <FloatingNav tab={tab} setTab={setTab} />
          </View>
        )}
      </DialogProvider>
    </ThemeCtx.Provider>
  );
}

export default function App() {
  return <SafeAreaProvider><Root /></SafeAreaProvider>;
}
