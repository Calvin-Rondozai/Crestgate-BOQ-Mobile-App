import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, StyleSheet, useColorScheme, Animated, Easing } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { DARK, LIGHT, ThemeCtx, useTheme } from './src/theme';
import { DialogProvider } from './src/dialog';
import { defaultSettings, loadQuotes, saveQuotes, loadSettings, saveSettings, newQuote, uid } from './src/storage';
import { History, Editor, Settings } from './src/screens';
import { setHapticsEnabled, select } from './src/haptics';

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
            <Pressable key={k} onPress={() => { if (!on) select(); setTab(k); }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 46, paddingHorizontal: 20, borderRadius: 23, backgroundColor: on ? C.blue + '26' : 'transparent' }}>
              <Ionicons name={on ? icon : icon + '-outline'} size={22} color={on ? C.blue : C.sub} />
              <Text style={{ color: on ? C.blue : C.sub, fontSize: 15, fontWeight: on ? '600' : '500' }} numberOfLines={1}>{label}</Text>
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
  const quotesRef = useRef([]);
  const settingsRef = useRef(defaultSettings);
  const fade = useRef(new Animated.Value(0)).current; // 0 = Quotes, 1 = Settings

  useEffect(() => {
    Promise.all([loadQuotes(), loadSettings()]).then(([q, s]) => { quotesRef.current = q; settingsRef.current = s; setQuotes(q); setSettings(s); setReady(true); });
  }, []);
  useEffect(() => { setHapticsEnabled(settings.haptics !== false); }, [settings.haptics]);
  useEffect(() => { // both tabs stay mounted and cross-fade, so switching never reloads or flashes
    Animated.timing(fade, { toValue: tab === 'settings' ? 1 : 0, duration: 240, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [tab]);

  // white while loading, matching the white splash screen (no black flash)
  if (!ready) return <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}><StatusBar style="dark" /></View>;

  const mode = settings.theme === 'system' ? (scheme === 'light' ? 'light' : 'dark') : settings.theme;
  const C = mode === 'light' ? LIGHT : DARK;

  const persist = (list) => { quotesRef.current = list; setQuotes(list); saveQuotes(list); };
  const onSettings = (s) => { settingsRef.current = s; setSettings(s); saveSettings(s); };
  const onSave = async (q) => {
    const cur = quotesRef.current;
    const isNew = !cur.some((x) => x.id === q.id);
    const next = { ...q, updatedAt: Date.now() };
    persist(isNew ? [...cur, next] : cur.map((x) => (x.id === q.id ? next : x)));
    if (isNew) onSettings({ ...settingsRef.current, nextNumber: settingsRef.current.nextNumber + 1 });
  };
  const duplicate = (q) => {
    const fresh = newQuote(settingsRef.current);
    persist([...quotesRef.current, { ...q, id: uid(), number: fresh.number, date: fresh.date, updatedAt: Date.now() }]);
    onSettings({ ...settingsRef.current, nextNumber: settingsRef.current.nextNumber + 1 });
  };
  // restore from a backup file: 'merge' keeps both (newer copy wins), 'replace' swaps everything
  const onImport = (data, mode) => {
    if (mode === 'replace') {
      persist(data.quotes);
      if (data.settings) onSettings({ ...defaultSettings, ...data.settings, theme: settingsRef.current.theme });
    } else {
      const byId = new Map(quotesRef.current.map((q) => [q.id, q]));
      data.quotes.forEach((q) => { const c = byId.get(q.id); if (!c || (q.updatedAt || 0) > (c.updatedAt || 0)) byId.set(q.id, q); });
      persist([...byId.values()]);
      if (data.settings) onSettings({ ...settingsRef.current, nextNumber: Math.max(settingsRef.current.nextNumber, data.settings.nextNumber || 1) });
    }
  };

  return (
    <ThemeCtx.Provider value={C}>
      <DialogProvider>
        <StatusBar style={mode === 'light' ? 'dark' : 'light'} />
        {editing ? (
          <Editor key={editing.id} quote={editing} settings={settings} onSave={onSave} onClose={() => setEditing(null)} />
        ) : (
          <View style={{ flex: 1, backgroundColor: C.bg }}>
            <Animated.View pointerEvents={tab === 'history' ? 'auto' : 'none'}
              style={[StyleSheet.absoluteFill, { opacity: fade.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }), transform: [{ translateX: fade.interpolate({ inputRange: [0, 1], outputRange: [0, -24] }) }] }]}>
              <History quotes={quotes} settings={settings} onOpen={setEditing} onNew={() => setEditing(newQuote(settings))}
                onDelete={(id) => persist(quotes.filter((q) => q.id !== id))} onDuplicate={duplicate} />
            </Animated.View>
            <Animated.View pointerEvents={tab === 'settings' ? 'auto' : 'none'}
              style={[StyleSheet.absoluteFill, { opacity: fade, transform: [{ translateX: fade.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }] }]}>
              <Settings settings={settings} onChange={onSettings} quotes={quotes} onImport={onImport} active={tab === 'settings'} />
            </Animated.View>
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
