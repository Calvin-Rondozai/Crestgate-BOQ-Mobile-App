import React, { useMemo } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, Switch } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, S, R } from './theme';

const useSt = () => {
  const C = useTheme();
  return useMemo(() => StyleSheet.create({
    gt: { color: C.sub, fontSize: 13, marginLeft: S.md, marginBottom: 6 },
    gf: { color: C.sub, fontSize: 13, marginHorizontal: S.md, marginTop: 6 },
    group: { backgroundColor: C.card, borderRadius: R, overflow: 'hidden' },
    row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: S.md, minHeight: 48 },
    sep: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line },
    label: { color: C.text, fontSize: 17, width: 104 },
    input: { flex: 1, color: C.text, fontSize: 17, paddingVertical: 12, textAlign: 'right' },
    btn: { flex: 1, minHeight: 48, borderRadius: R, alignItems: 'center', justifyContent: 'center', paddingHorizontal: S.sm },
  }), [C]);
};

export const Group = ({ title, footer, children }) => {
  const st = useSt();
  return (
    <View style={{ marginBottom: S.lg }}>
      {title ? <Text style={st.gt}>{title}</Text> : null}
      <View style={st.group}>{children}</View>
      {footer ? <Text style={st.gf}>{footer}</Text> : null}
    </View>
  );
};

export const Field = ({ label, last, multiline, ...p }) => {
  const st = useSt(); const C = useTheme();
  return (
    <View style={[st.row, !last && st.sep, multiline && { alignItems: 'flex-start' }]}>
      <Text style={st.label} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{label}</Text>
      <TextInput placeholderTextColor={C.sub} selectionColor={C.blue} multiline={multiline}
        style={[st.input, multiline && { minHeight: 64, textAlignVertical: 'top' }]} {...p} />
    </View>
  );
};

export const Btn = ({ title, onPress, tint }) => {
  const st = useSt(); const C = useTheme();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [st.btn, { backgroundColor: tint ? C.blue : C.card }, pressed && { opacity: 0.6 }]}>
      <Text style={{ fontSize: 17, fontWeight: '600', color: tint ? '#fff' : C.blue }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{title}</Text>
    </Pressable>
  );
};

export const Segmented = ({ value, options, onChange }) => {
  const C = useTheme();
  return (
    <View style={{ flexDirection: 'row', backgroundColor: C.card2, borderRadius: 10, padding: 2, margin: S.md }}>
      {options.map(([k, label]) => (
        <Pressable key={k} onPress={() => onChange(k)}
          style={{ flex: 1, paddingVertical: 9, borderRadius: 8, alignItems: 'center', backgroundColor: value === k ? C.seg : 'transparent' }}>
          <Text style={{ color: C.text, fontSize: 14, fontWeight: value === k ? '600' : '400' }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
};

export const Toggle = ({ label, value, onChange, last }) => {
  const st = useSt(); const C = useTheme();
  return (
    <View style={[st.row, !last && st.sep, { justifyContent: 'space-between' }]}>
      <Text style={{ color: C.text, fontSize: 17 }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{label}</Text>
      <Switch value={!!value} onValueChange={onChange} trackColor={{ true: C.green, false: C.card2 }} thumbColor="#fff" />
    </View>
  );
};

export const NavRow = ({ icon, color, title, subtitle, onPress, last }) => {
  const st = useSt(); const C = useTheme();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [st.row, !last && st.sep, { minHeight: 64, gap: 12, backgroundColor: pressed ? C.card2 : 'transparent' }]}>
      <View style={{ width: 36, height: 36, borderRadius: 9, backgroundColor: color || C.blue, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={20} color="#fff" />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: C.text, fontSize: 17 }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{title}</Text>
        {subtitle ? <Text style={{ color: C.sub, fontSize: 13, marginTop: 2 }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{subtitle}</Text> : null}
      </View>
      <Ionicons name="chevron-forward" size={20} color={C.sub} />
    </Pressable>
  );
};

export const Stepper = ({ label, value, onChange, step = 1, last }) => {
  const st = useSt(); const C = useTheme();
  const num = parseFloat(String(value ?? '').replace(',', '.')) || 0;
  const bump = (d) => onChange(String(Math.max(0, Math.round((num + d) * 100) / 100)));
  const round = { width: 34, height: 34, borderRadius: 17, backgroundColor: C.card2, alignItems: 'center', justifyContent: 'center' };
  return (
    <View style={[st.row, !last && st.sep, { justifyContent: 'space-between', minHeight: 58 }]}>
      <Text style={{ color: C.text, fontSize: 17 }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Pressable onPress={() => bump(-step)} style={round} hitSlop={6}><Ionicons name="remove" size={20} color={C.blue} /></Pressable>
        <TextInput value={String(value ?? '')} onChangeText={onChange} keyboardType="decimal-pad" selectionColor={C.blue}
          style={{ width: 70, height: 38, textAlign: 'center', color: C.text, fontSize: 17, fontWeight: '600', backgroundColor: C.card2, borderRadius: 10 }} />
        <Pressable onPress={() => bump(step)} style={round} hitSlop={6}><Ionicons name="add" size={20} color={C.blue} /></Pressable>
      </View>
    </View>
  );
};
