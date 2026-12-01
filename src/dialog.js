import React, { createContext, useContext, useMemo, useState } from 'react';
import { Modal, View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, S } from './theme';
import { select, warning, success, error } from './haptics';

const Ctx = createContext(null);
export const useDialog = () => useContext(Ctx);
const hair = StyleSheet.hairlineWidth;

// Custom iOS-style alert and action sheet (replaces the default Android dialogs)
export function DialogProvider({ children }) {
  const C = useTheme();
  const insets = useSafeAreaInsets();
  const [d, setD] = useState(null);
  const api = useMemo(() => ({
    alert: (title, message, buttons) => { if (/^(Saved|Backup saved|Restored)$/.test(title)) success(); else if (/^(Could not|Something went)/.test(title)) error(); setD({ kind: 'alert', title, message, buttons: buttons?.length ? buttons : [{ text: 'OK' }] }); },
    sheet: (title, message, buttons) => setD({ kind: 'sheet', title, message, buttons }),
  }), []);
  const press = (b) => { if (b.style === 'destructive') warning(); else if (b.style !== 'cancel') select(); setD(null); if (b.onPress) setTimeout(b.onPress, 250); };
  const col = (b) => (b.style === 'destructive' ? C.red : C.blue);
  const weight = (b, n) => (b.style === 'cancel' || n === 1 ? '600' : '400');

  const btn = (b, i, n, vertical) => (
    <Pressable key={i} onPress={() => press(b)}
      style={({ pressed }) => ({
        flex: vertical ? undefined : 1, minHeight: 46, alignItems: 'center', justifyContent: 'center',
        backgroundColor: pressed ? C.line + '66' : 'transparent', borderColor: C.line,
        borderLeftWidth: !vertical && i > 0 ? hair : 0, borderTopWidth: vertical && i > 0 ? hair : 0,
      })}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        {b.icon ? <Ionicons name={b.icon} size={22} color={col(b)} /> : null}
        <Text style={{ color: col(b), fontSize: 17, fontWeight: weight(b, n) }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{b.text}</Text>
      </View>
    </Pressable>
  );

  const head = (d) => (d?.title || d?.message) ? (
    <View style={{ padding: S.md, paddingTop: 20, alignItems: 'center', borderBottomWidth: d.kind === 'sheet' ? hair : 0, borderColor: C.line }}>
      {d.title ? <Text style={{ color: C.text, fontSize: d.kind === 'sheet' ? 13 : 17, fontWeight: '600', textAlign: 'center' }}>{d.title}</Text> : null}
      {d.message ? <Text style={{ color: C.sub, fontSize: 13, textAlign: 'center', marginTop: 4, lineHeight: 18 }}>{d.message}</Text> : null}
    </View>
  ) : null;

  let body = null;
  if (d?.kind === 'alert') {
    const vertical = d.buttons.length > 2;
    body = (
      <View style={{ flex: 1, backgroundColor: C.backdrop, alignItems: 'center', justifyContent: 'center', padding: S.lg }}>
        <View style={{ width: '100%', maxWidth: 300, backgroundColor: C.dialog, borderRadius: 16, overflow: 'hidden' }}>
          {head(d)}
          <View style={{ flexDirection: vertical ? 'column' : 'row', borderTopWidth: hair, borderColor: C.line }}>
            {d.buttons.map((b, i) => btn(b, i, d.buttons.length, vertical))}
          </View>
        </View>
      </View>
    );
  } else if (d?.kind === 'sheet') {
    const cancel = d.buttons.find((b) => b.style === 'cancel') || { text: 'Cancel', style: 'cancel' };
    const actions = d.buttons.filter((b) => b.style !== 'cancel');
    body = (
      <Pressable style={{ flex: 1, backgroundColor: C.backdrop, justifyContent: 'flex-end' }} onPress={() => setD(null)}>
        <Pressable style={{ padding: S.sm, paddingBottom: Math.max(insets.bottom, S.sm) }}>
          <View style={{ backgroundColor: C.dialog, borderRadius: 14, overflow: 'hidden' }}>
            {head(d)}
            {actions.map((b, i) => btn(b, i, 2, true))}
          </View>
          <View style={{ backgroundColor: C.dialog, borderRadius: 14, overflow: 'hidden', marginTop: S.sm }}>{btn(cancel, 0, 1, true)}</View>
        </Pressable>
      </Pressable>
    );
  }

  return (
    <Ctx.Provider value={api}>
      {children}
      <Modal visible={!!d} transparent statusBarTranslucent animationType={d?.kind === 'sheet' ? 'slide' : 'fade'} onRequestClose={() => setD(null)}>
        {body}
      </Modal>
    </Ctx.Provider>
  );
}
