import React, { useMemo } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, Switch, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, S, R } from './theme';
import { tap, select } from './haptics';

const hair = StyleSheet.hairlineWidth;
const FIT = { numberOfLines: 1, adjustsFontSizeToFit: true, minimumFontScale: 0.6 };

const useSt = () => {
  const C = useTheme();
  return useMemo(() => StyleSheet.create({
    gt: { color: C.sub, fontSize: 13, letterSpacing: 0.2, marginLeft: S.md, marginBottom: 7 }, // iOS: small uppercase section header
    gf: { color: C.sub, fontSize: 13, marginHorizontal: S.md, marginTop: 7 },
    group: { backgroundColor: C.card, borderRadius: R, overflow: 'hidden' },
    row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: S.md, minHeight: 48 },
    label: { color: C.text, fontSize: 17, width: 104 },
    input: { flex: 1, color: C.text, fontSize: 17, paddingVertical: 12, textAlign: 'right' },
    btn: { flex: 1, minHeight: 48, borderRadius: R, alignItems: 'center', justifyContent: 'center', paddingHorizontal: S.sm },
  }), [C]);
};

// iOS-style separator: hairline that starts at the text, not at the screen edge
export const Sep = ({ inset = S.md }) => {
  const C = useTheme();
  return <View pointerEvents="none" style={{ position: 'absolute', left: inset, right: 0, bottom: 0, height: hair, backgroundColor: C.line }} />;
};

export const Group = ({ title, footer, children }) => {
  const st = useSt();
  return (
    <View style={{ marginBottom: S.lg }}>
      {title ? <Text style={st.gt}>{String(title).toUpperCase()}</Text> : null}
      <View style={st.group}>{children}</View>
      {footer ? <Text style={st.gf}>{footer}</Text> : null}
    </View>
  );
};

export const Field = ({ label, last, multiline, ...p }) => {
  const st = useSt(); const C = useTheme();
  return (
    <View style={[st.row, multiline && { alignItems: 'flex-start' }]}>
      <Text style={st.label} {...FIT}>{label}</Text>
      <TextInput placeholderTextColor={C.sub} selectionColor={C.blue} multiline={multiline}
        style={[st.input, multiline && { minHeight: 64, textAlignVertical: 'top' }]} {...p} />
      {!last && <Sep />}
    </View>
  );
};

export const Btn = ({ title, onPress, tint }) => {
  const st = useSt(); const C = useTheme();
  return (
    <Pressable onPress={(e) => { tap(); if (onPress) onPress(e); }} style={({ pressed }) => [st.btn, { backgroundColor: tint ? C.blue : C.card }, pressed && { opacity: 0.6 }]}>
      <Text style={{ fontSize: 17, fontWeight: '600', color: tint ? '#fff' : C.blue }} {...FIT}>{title}</Text>
    </Pressable>
  );
};

// iOS segmented control: 32pt tall, grey track, raised white/grey selected segment
export const Segmented = ({ value, options, onChange }) => {
  const C = useTheme();
  return (
    <View style={{ flexDirection: 'row', backgroundColor: C.card2, borderRadius: 9, padding: 2, margin: S.md }}>
      {options.map(([k, label]) => {
        const on = value === k;
        return (
          <Pressable key={k} onPress={() => { if (!on) select(); onChange(k); }}
            style={{ flex: 1, height: 32, borderRadius: 7, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.seg : 'transparent', elevation: on ? 2 : 0, shadowColor: '#000', shadowOpacity: on ? 0.12 : 0, shadowRadius: 2, shadowOffset: { width: 0, height: 1 } }}>
            <Text style={{ color: C.text, fontSize: 14, fontWeight: on ? '600' : '400' }} {...FIT}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
};

export const Toggle = ({ label, value, onChange, last }) => {
  const st = useSt(); const C = useTheme();
  return (
    <View style={[st.row, { justifyContent: 'space-between' }]}>
      <Text style={{ color: C.text, fontSize: 17, flex: 1 }} {...FIT}>{label}</Text>
      <Switch value={!!value} onValueChange={(v) => { select(); onChange(v); }} trackColor={{ true: C.green, false: C.card2 }} thumbColor="#fff" />
      {!last && <Sep />}
    </View>
  );
};

// Settings-style row: 29pt coloured icon, title, grey value, small chevron, inset separator
export const NavRow = ({ icon, color, title, value, onPress, last, chevron: showChevron = true }) => {
  const st = useSt(); const C = useTheme();
  const chevron = C.mode === 'dark' ? '#5E5E62' : '#C4C4C7';
  return (
    <Pressable onPress={() => { tap(); if (onPress) onPress(); }} style={({ pressed }) => [st.row, { gap: 12, backgroundColor: pressed ? C.card2 : 'transparent' }]}>
      <View style={{ width: 29, height: 29, borderRadius: 7, backgroundColor: color || C.blue, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={17} color="#fff" />
      </View>
      <Text style={{ color: C.text, fontSize: 17, flex: 1 }} {...FIT}>{title}</Text>
      {value ? <Text style={{ color: C.sub, fontSize: 17, maxWidth: '45%' }} {...FIT}>{value}</Text> : null}
      {showChevron ? <Ionicons name="chevron-forward" size={16} color={chevron} /> : null}
      {!last && <Sep inset={S.md + 29 + 12} />}
    </Pressable>
  );
};

// Large account-style row at the top of Settings (like the Apple ID row)
export const ProfileRow = ({ image, title, subtitle, onPress }) => {
  const C = useTheme();
  const chevron = C.mode === 'dark' ? '#5E5E62' : '#C4C4C7';
  return (
    <Pressable onPress={() => { tap(); if (onPress) onPress(); }} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: pressed ? C.card2 : C.card, borderRadius: R, padding: 12, marginBottom: S.lg })}>
      <Image source={image} resizeMode="cover" style={{ width: 62, height: 62, borderRadius: 31, backgroundColor: '#fff' }} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: C.text, fontSize: 20, fontWeight: '500' }} {...FIT}>{title}</Text>
        {subtitle ? <Text style={{ color: C.sub, fontSize: 13, marginTop: 2 }} {...FIT}>{subtitle}</Text> : null}
      </View>
      <Ionicons name="chevron-forward" size={16} color={chevron} />
    </Pressable>
  );
};

export const Stepper = ({ label, value, onChange, step = 1, last }) => {
  const st = useSt(); const C = useTheme();
  const num = parseFloat(String(value ?? '').replace(',', '.')) || 0;
  const bump = (d) => { select(); onChange(String(Math.max(0, Math.round((num + d) * 100) / 100))); };
  const round = { width: 34, height: 34, borderRadius: 17, backgroundColor: C.card2, alignItems: 'center', justifyContent: 'center' };
  return (
    <View style={[st.row, { justifyContent: 'space-between', minHeight: 58 }]}>
      <Text style={{ color: C.text, fontSize: 17 }} {...FIT}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Pressable onPress={() => bump(-step)} style={round} hitSlop={6}><Ionicons name="remove" size={20} color={C.blue} /></Pressable>
        <TextInput value={String(value ?? '')} onChangeText={onChange} keyboardType="decimal-pad" selectionColor={C.blue}
          style={{ width: 70, height: 38, textAlign: 'center', color: C.text, fontSize: 17, fontWeight: '600', backgroundColor: C.card2, borderRadius: 10 }} />
        <Pressable onPress={() => bump(step)} style={round} hitSlop={6}><Ionicons name="add" size={20} color={C.blue} /></Pressable>
      </View>
      {!last && <Sep />}
    </View>
  );
};
