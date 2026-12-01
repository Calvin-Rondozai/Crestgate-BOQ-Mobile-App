import React, { useState, useEffect, useRef } from 'react';
import { View, Text, ScrollView, Pressable, KeyboardAvoidingView, Platform, FlatList, BackHandler, TextInput, Keyboard, LayoutAnimation, Image, StyleSheet, useWindowDimensions, PanResponder, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { WebView } from 'react-native-webview';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, S, R } from './theme';
import { Group, Field, Btn, Segmented, Toggle, NavRow, Stepper, ProfileRow } from './ui';
import { useDialog } from './dialog';
import { totals, money, newRow, newSection, computeQuote, fmt, n, round2 } from './storage';
import { printQuote, saveFile, sendPdf } from './exporter';
import { buildHtml } from './template';
import { shareBackup, saveBackup, pickBackup } from './backup';
import { tap, select, press } from './haptics';

const AVATAR = require('../assets/icon.png'); // company emblem, used as the round profile picture
const LOGO = require('../assets/company-logo.png'); // transparent-background version of the company logo
const ease = () => { try { LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut); } catch (e) { /* ignore */ } };
const hair = StyleSheet.hairlineWidth;
const FIT = { numberOfLines: 1, adjustsFontSizeToFit: true, minimumFontScale: 0.55 }; // text shrinks to fit, never wraps

/* ------------------------------ Header ------------------------------ */
const HeaderAction = ({ label, icon, onPress, filled }) => {
  const C = useTheme();
  return (
    <Pressable onPress={() => { tap(); if (onPress) onPress(); }} hitSlop={10}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 4, height: 36, paddingHorizontal: filled ? 14 : 6, borderRadius: 18, backgroundColor: filled ? C.blue : 'transparent', opacity: pressed ? 0.6 : 1, flexShrink: 0 })}>
      {icon ? <Ionicons name={icon} size={filled ? 20 : 22} color={filled ? '#fff' : C.blue} /> : null}
      <Text style={{ color: filled ? '#fff' : C.blue, fontSize: 16, fontWeight: '600' }} {...FIT}>{label}</Text>
    </Pressable>
  );
};

// One header for every screen: optional iOS "<" back icon inline with the title, optional action on the same line.
const Header = ({ title, back, right, size = 34 }) => {
  const C = useTheme();
  const titleStyle = { color: C.text, fontSize: size, fontWeight: '700' };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: back ? S.sm : S.md, paddingRight: S.md, paddingTop: S.sm, paddingBottom: S.sm, minHeight: 56, gap: S.sm }}>
      {back ? (
        <Pressable onPress={() => { tap(); back(); }} hitSlop={12} style={{ flexDirection: 'row', alignItems: 'center', flexShrink: 1 }}>
          <Ionicons name="chevron-back" size={size} color={C.blue} />
          <Text style={[titleStyle, { flexShrink: 1 }]} {...FIT}>{title}</Text>
        </Pressable>
      ) : <Text style={[titleStyle, { flexShrink: 1 }]} {...FIT}>{title}</Text>}
      <View style={{ flex: 1 }} />
      {right ? <HeaderAction {...right} /> : null}
    </View>
  );
};

// space the floating nav bar takes at the bottom of the screen
const navSpace = (insets) => 58 + Math.max(insets.bottom, 12) + 4 + 12;

/* ------------------------------ History ------------------------------ */
function SearchBar({ value, onChange }) {
  const C = useTheme();
  return (
    <View style={{ marginHorizontal: S.md, marginBottom: S.sm, flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderRadius: 12, paddingHorizontal: 12, height: 42, gap: 8 }}>
      <Ionicons name="search" size={18} color={C.sub} />
      <TextInput value={value} onChangeText={onChange} placeholder="Search quotes" placeholderTextColor={C.sub} selectionColor={C.blue}
        autoCorrect={false} autoCapitalize="none" returnKeyType="search" style={{ flex: 1, color: C.text, fontSize: 16, paddingVertical: 0 }} />
      {value ? <Pressable onPress={() => { tap(); onChange(''); }} hitSlop={10}><Ionicons name="close-circle" size={19} color={C.sub} /></Pressable> : null}
    </View>
  );
}

/* ------------------------------ Swipe row (swipe left: Duplicate / Delete) ------------------------------ */
const SWIPE_W = 160;
function SwipeRow({ children, isOpen, onOpenChange, onPress, onLongPress, onDuplicate, onDelete }) {
  const C = useTheme();
  const x = useRef(new Animated.Value(0)).current;
  const open = useRef(false);
  const cb = useRef({});
  cb.current = { onOpenChange };
  const snap = (o, notify = true) => {
    const changed = open.current !== o;
    open.current = o;
    Animated.spring(x, { toValue: o ? -SWIPE_W : 0, useNativeDriver: true, bounciness: 0, speed: 20 }).start();
    if (changed && o) press();
    if (notify && changed) cb.current.onOpenChange(o);
  };
  useEffect(() => { if (!isOpen && open.current) snap(false, false); }, [isOpen]); // only one row open at a time
  const pan = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 10 && Math.abs(g.dx) > Math.abs(g.dy) * 1.6,
    onPanResponderMove: (_, g) => { const base = open.current ? -SWIPE_W : 0; x.setValue(Math.max(-SWIPE_W - 24, Math.min(0, base + g.dx))); },
    onPanResponderRelease: (_, g) => { const end = (open.current ? -SWIPE_W : 0) + g.dx; snap(end < -SWIPE_W / 2 || g.vx < -0.6); },
    onPanResponderTerminate: () => snap(open.current),
  })).current;

  const action = (label, icon, bg, fn) => (
    <Pressable onPress={() => { tap(); snap(false); fn(); }} style={{ flex: 1, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', gap: 4 }}>
      <Ionicons name={icon} size={22} color="#fff" />
      <Text style={{ color: '#fff', fontSize: 12, fontWeight: '600' }} {...FIT}>{label}</Text>
    </Pressable>
  );
  return (
    <View style={{ marginBottom: S.sm }}>
      <View style={{ position: 'absolute', top: 0, bottom: 0, right: 0, width: SWIPE_W, flexDirection: 'row', borderRadius: R, overflow: 'hidden' }}>
        {action('Duplicate', 'copy-outline', '#FF9500', onDuplicate)}
        {action('Delete', 'trash-outline', C.red, onDelete)}
      </View>
      <Animated.View {...pan.panHandlers} style={{ transform: [{ translateX: x }] }}>
        <Pressable onPress={() => { if (open.current) snap(false); else onPress(); }} onLongPress={onLongPress}
          style={({ pressed }) => ({ backgroundColor: pressed ? C.card2 : C.card, padding: S.md, borderRadius: R, flexDirection: 'row', alignItems: 'center', gap: 12 })}>
          {children}
        </Pressable>
      </Animated.View>
    </View>
  );
}

export function History({ quotes, settings, onOpen, onNew, onDelete, onDuplicate }) {
  const C = useTheme(); const dlg = useDialog();
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState(null);
  const needle = query.trim().toLowerCase();
  const sorted = [...quotes].sort((a, b) => b.updatedAt - a.updatedAt);
  const list = needle
    ? sorted.filter((q) => [q.project, q.clientName, q.location, q.number, q.date].some((v) => String(v || '').toLowerCase().includes(needle)))
    : sorted;
  const confirmDelete = (q) => dlg.alert('Delete this BOQ?', `${q.number} will be removed from your history.`, [
    { text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => onDelete(q.id) },
  ]);
  const menu = (q) => dlg.sheet(q.project || 'BOQ', q.number, [
    { text: 'Duplicate', onPress: () => onDuplicate(q) },
    { text: 'Delete', style: 'destructive', onPress: () => confirmDelete(q) },
    { text: 'Cancel', style: 'cancel' },
  ]);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top']}>
      <Header title="Quotes" right={{ label: 'New', icon: 'add', filled: true, onPress: onNew }} />
      {quotes.length > 0 && <SearchBar value={query} onChange={setQuery} />}
      <FlatList
        data={list}
        keyExtractor={(q) => q.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: S.md, paddingTop: S.sm, paddingBottom: 140 }}
        ListEmptyComponent={quotes.length === 0 ? (
          <View style={{ alignItems: 'center', marginTop: 80 }}>
            <Text style={{ color: C.text, fontSize: 20, fontWeight: '600' }}>No quotes yet</Text>
            <Text style={{ color: C.sub, fontSize: 15, marginTop: 6, marginBottom: S.lg }}>Create your first bill of quantities.</Text>
            <View style={{ width: 200, flexDirection: 'row' }}><Btn tint title="New quote" onPress={onNew} /></View>
          </View>
        ) : (
          <View style={{ alignItems: 'center', marginTop: 60, paddingHorizontal: S.lg }}>
            <Ionicons name="search-outline" size={40} color={C.sub} />
            <Text style={{ color: C.text, fontSize: 18, fontWeight: '600', marginTop: S.sm }}>No matches</Text>
            <Text style={{ color: C.sub, fontSize: 15, marginTop: 4, textAlign: 'center' }} numberOfLines={2}>Nothing found for "{query.trim()}"</Text>
          </View>
        )}
        extraData={openId}
        renderItem={({ item: q, index }) => (
          <SwipeRow isOpen={openId === q.id} onOpenChange={(o) => setOpenId(o ? q.id : null)}
            onPress={() => onOpen(q)} onLongPress={() => menu(q)} onDuplicate={() => onDuplicate(q)} onDelete={() => confirmDelete(q)}>
            <View style={{ minWidth: 32, height: 32, borderRadius: 16, paddingHorizontal: 6, backgroundColor: C.blue + '24', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: C.blue, fontWeight: '700', fontSize: 14 }} {...FIT}>{index + 1}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: C.text, fontSize: 17, fontWeight: '600' }} {...FIT}>{q.project || 'Untitled project'}</Text>
              <Text style={{ color: C.sub, fontSize: 15, marginTop: 2 }} {...FIT}>{q.clientName} · {q.number}</Text>
            </View>
            <Text style={{ color: C.text, fontSize: 17, maxWidth: '38%' }} {...FIT}>{money(totals(q).total, settings.currency)}</Text>
          </SwipeRow>
        )}
        ListFooterComponent={quotes.length && !needle ? <Text style={{ color: C.sub, fontSize: 13, textAlign: 'center', marginTop: S.sm }} {...FIT}>Swipe a quote left to duplicate or delete</Text> : null}
      />
    </SafeAreaView>
  );
}

/* ------------------------------ Editor table ------------------------------ */
const TYPE_LABEL = { group: 'Sub-heading', item: 'Item', sub: 'Detail item', head: 'Heading line', note: 'Note' };
const NAVY = '#12295A';

const cellInput = (C, extra) => ({ color: C.text, fontSize: 13, paddingVertical: 10, paddingHorizontal: 3, ...extra });

function TableHeader({ cols }) {
  const labels = [['ITEM', cols.menu], ['DESCRIPTION', cols.desc], ['UNIT', cols.unit], ['QTY', cols.qty], ['RATE', cols.rate], ['AMOUNT', cols.amount]];
  return (
    <View style={{ flexDirection: 'row', backgroundColor: NAVY, height: 32, alignItems: 'center' }}>
      {labels.map(([t, w], i) => (
        <View key={t} style={{ width: w, paddingHorizontal: 2, alignItems: i === 1 ? 'flex-start' : 'center' }}>
          <Text style={{ color: '#fff', fontSize: 9.5, fontWeight: '700', letterSpacing: 0.4, paddingLeft: i === 1 ? 4 : 0 }} {...FIT}>{t}</Text>
        </View>
      ))}
    </View>
  );
}

function TableRow({ row, letter, cols, zebra, onChange, onMenu }) {
  const C = useTheme();
  if (row.type === 'group') { // lettered sub-heading bar
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: C.blue + '26', borderTopWidth: hair, borderTopColor: C.line, minHeight: 44 }}>
        <View style={{ width: cols.menu, alignItems: 'center' }}><Text style={{ color: C.blue, fontWeight: '700', fontSize: 15 }}>{letter}.</Text></View>
        <TextInput value={row.desc} onChangeText={(v) => onChange({ desc: v })} placeholder="Sub-heading, e.g. Concrete footing" placeholderTextColor={C.sub} multiline
          style={cellInput(C, { flex: 1, fontWeight: '700', fontSize: 14 })} />
        <Pressable onPress={onMenu} hitSlop={8} style={{ width: 38, alignItems: 'center' }}><Ionicons name="ellipsis-vertical" size={20} color={C.sub} /></Pressable>
      </View>
    );
  }
  const priced = row.type === 'item' || row.type === 'sub';
  const amount = priced && String(row.rate).trim() !== '' ? fmt(n(row.qty) * n(row.rate)) : '';
  const bd = { borderRightWidth: hair, borderRightColor: C.line };
  return (
    <View style={{ flexDirection: 'row', backgroundColor: zebra ? C.zebra : 'transparent', borderTopWidth: hair, borderTopColor: C.line, minHeight: 44 }}>
      <Pressable onPress={onMenu} style={[{ width: cols.menu, alignItems: 'center', justifyContent: 'center' }, bd]}>
        {letter ? <Text style={{ color: C.sub, fontSize: 12, fontWeight: '600' }}>{letter}.</Text> : <Ionicons name="ellipsis-vertical" size={18} color={C.sub} />}
      </Pressable>
      <View style={[{ width: cols.desc }, bd]}>
        <TextInput value={row.desc} onChangeText={(v) => onChange({ desc: v })} placeholder={priced ? 'Item' : TYPE_LABEL[row.type]} placeholderTextColor={C.sub} multiline
          style={cellInput(C, { paddingLeft: 6, fontWeight: row.type === 'head' ? '700' : '400', color: row.type === 'note' ? C.sub : C.text })} />
      </View>
      {priced ? (
        <>
          <View style={[{ width: cols.unit, justifyContent: 'center' }, bd]}><TextInput value={row.unit} onChangeText={(v) => onChange({ unit: v })} style={cellInput(C, { textAlign: 'center' })} /></View>
          <View style={[{ width: cols.qty, justifyContent: 'center' }, bd]}><TextInput value={String(row.qty ?? '')} onChangeText={(v) => onChange({ qty: v })} keyboardType="decimal-pad" style={cellInput(C, { textAlign: 'center' })} /></View>
          <View style={[{ width: cols.rate, justifyContent: 'center' }, bd]}><TextInput value={String(row.rate ?? '')} onChangeText={(v) => onChange({ rate: v })} keyboardType="decimal-pad" style={cellInput(C, { textAlign: 'right', paddingRight: 5 })} /></View>
          <View style={{ width: cols.amount, justifyContent: 'center', paddingRight: 5 }}><Text style={{ color: C.text, fontSize: 13, fontWeight: '600', textAlign: 'right' }} {...FIT}>{amount}</Text></View>
        </>
      ) : <View style={{ flex: 1 }} />}
    </View>
  );
}

function TotalRow({ label, value, cols, bold, shaded, children }) {
  const C = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 38, backgroundColor: shaded ? C.blue + '1F' : 'transparent', borderTopWidth: hair, borderTopColor: C.line }}>
      <View style={{ flex: 1, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text style={{ color: C.text, fontSize: 12, fontWeight: bold ? '700' : '500', flexShrink: 1 }} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.6}>{label}</Text>
        {children}
      </View>
      <View style={{ width: cols.amount + 6, paddingRight: 5 }}>
        {typeof value === 'string' ? <Text style={{ color: C.text, fontSize: 13, fontWeight: bold ? '700' : '500', textAlign: 'right' }} {...FIT}>{value}</Text> : value}
      </View>
    </View>
  );
}

/* ------------------------------ Editor ------------------------------ */
export function Editor({ quote, settings, onSave, onClose }) {
  const C = useTheme(); const dlg = useDialog();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState(quote);
  const [preview, setPreview] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [open, setOpen] = useState(() => ({ [quote.sections[0]?.id]: true })); // first group starts open
  const [kb, setKb] = useState(false);

  // autosave: the quote is saved shortly after you stop typing, and whenever you leave the screen
  const qRef = useRef(q); qRef.current = q;
  const saveRef = useRef(onSave); saveRef.current = onSave;
  const lastSaved = useRef(JSON.stringify(quote));
  const flush = async () => {
    const cur = qRef.current; const snap = JSON.stringify(cur);
    if (snap === lastSaved.current) return;
    lastSaved.current = snap;
    await saveRef.current(cur);
  };
  useEffect(() => {
    if (JSON.stringify(q) === lastSaved.current) return undefined;
    const tmr = setTimeout(() => { flush().catch(() => {}); }, 800);
    return () => clearTimeout(tmr);
  }, [q]);
  const leave = async () => { try { await flush(); } catch (e) { /* ignore */ } onClose(); };

  // table columns scale with the screen
  const tw = width - 2 * S.md - 2;
  const cols = { menu: Math.round(tw * 0.085), unit: Math.round(tw * 0.115), qty: Math.round(tw * 0.125), rate: Math.round(tw * 0.155), amount: Math.round(tw * 0.19) };
  cols.desc = tw - cols.menu - cols.unit - cols.qty - cols.rate - cols.amount;

  useEffect(() => {
    const a = Keyboard.addListener('keyboardDidShow', () => setKb(true));
    const b = Keyboard.addListener('keyboardDidHide', () => setKb(false));
    return () => { a.remove(); b.remove(); };
  }, []);
  useEffect(() => { // Android back button: close the Share menu, then the preview, then leave (autosaving)
    const h = BackHandler.addEventListener('hardwareBackPress', () => { if (menuOpen) setMenuOpen(false); else if (preview) setPreview(false); else leave(); return true; });
    return () => h.remove();
  }, [preview, menuOpen]);

  const set = (k) => (v) => setQ((p) => ({ ...p, [k]: v }));
  const toggle = (id) => { select(); ease(); setOpen((o) => ({ ...o, [id]: !o[id] })); };
  const patchSec = (sid, fn) => setQ((p) => ({ ...p, sections: p.sections.map((s) => (s.id === sid ? fn(s) : s)) }));
  const setSec = (sid, patch) => patchSec(sid, (s) => ({ ...s, ...patch }));
  const setRow = (sid, rid, patch) => patchSec(sid, (s) => ({ ...s, rows: s.rows.map((r) => (r.id === rid ? { ...r, ...patch } : r)) }));
  const addRow = (sid, type) => { tap(); ease(); patchSec(sid, (s) => ({ ...s, rows: [...s.rows, newRow(type)] })); };
  const delRow = (sid, rid) => { ease(); patchSec(sid, (s) => ({ ...s, rows: s.rows.filter((r) => r.id !== rid) })); };
  const moveRow = (sid, rid, d) => patchSec(sid, (s) => {
    const i = s.rows.findIndex((r) => r.id === rid); const j = i + d;
    if (j < 0 || j >= s.rows.length) return s;
    const rows = [...s.rows]; [rows[i], rows[j]] = [rows[j], rows[i]];
    return { ...s, rows };
  });
  const rowMenu = (sid, r) => dlg.sheet(TYPE_LABEL[r.type], r.desc || null, [
    { text: 'Move up', onPress: () => moveRow(sid, r.id, -1) },
    { text: 'Move down', onPress: () => moveRow(sid, r.id, 1) },
    { text: 'Delete row', style: 'destructive', onPress: () => delRow(sid, r.id) },
    { text: 'Cancel', style: 'cancel' },
  ]);
  const addSection = () => {
    const sec = newSection(); ease();
    setQ((p) => ({ ...p, sections: [...p.sections, sec] }));
    setOpen((o) => ({ ...o, [sec.id]: true }));
  };
  const delSection = (sec, i) => dlg.alert('Delete this group?', `Group ${i + 1}${sec.title ? ' (' + sec.title + ')' : ''} and all its rows will be removed.`, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: () => { ease(); setQ((p) => ({ ...p, sections: p.sections.filter((s) => s.id !== sec.id) })); } },
  ]);

  const comp = computeQuote(q);
  const run = (fn) => async () => {
    try { await flush(); await fn(qRef.current, settings); }
    catch (e) { dlg.alert('Could not complete that', String(e.message || e)); }
  };
  const saved = (ok) => ok && dlg.alert('Saved', 'The file was saved to the folder you chose.');
  const pct = parseFloat(settings.transportPct) || 0;

  const actions = [
    ['Send as PDF', 'paper-plane-outline', sendPdf],
    ['Print', 'print-outline', printQuote],
    ['Save as PDF', 'document-text-outline', async (a, b) => saved(await saveFile(a, b, 'pdf'))],
    ['Save as Excel', 'grid-outline', async (a, b) => saved(await saveFile(a, b, 'xlsx'))],
  ];
  const act = (fn) => () => { setMenuOpen(false); setTimeout(() => run(fn)(), 200); };

  if (preview) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top', 'bottom']}>
          <Header title="Preview" back={() => setPreview(false)} />
          <View style={{ flex: 1, marginHorizontal: S.md, marginBottom: S.md }}>
            <View style={{ flex: 1, borderRadius: R, overflow: 'hidden', backgroundColor: '#fff' }}>
              <WebView originWhitelist={['*']} source={{ html: buildHtml(q, settings, { preview: true }) }} style={{ flex: 1, backgroundColor: '#fff' }} />
            </View>
            <Pressable onPress={() => { tap(); setMenuOpen(true); }}
              style={({ pressed }) => ({ position: 'absolute', right: S.md, bottom: S.md, flexDirection: 'row', alignItems: 'center', gap: 8, height: 52, paddingHorizontal: 22, borderRadius: 26, backgroundColor: C.blue, opacity: pressed ? 0.8 : 1, elevation: 8, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } })}>
              <Ionicons name="share-outline" size={24} color="#fff" />
              <Text style={{ color: '#fff', fontSize: 17, fontWeight: '600' }} numberOfLines={1}>Share</Text>
            </Pressable>
          </View>
        </SafeAreaView>

        {menuOpen && (
          <View style={[StyleSheet.absoluteFill, { justifyContent: 'flex-end', zIndex: 50, elevation: 50 }]}>
            <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: C.backdrop }]} onPress={() => setMenuOpen(false)} />
            <View style={{ marginHorizontal: S.sm, marginBottom: Math.max(insets.bottom, S.sm), gap: S.sm }}>
              <View style={{ backgroundColor: C.dialog, borderRadius: 16, overflow: 'hidden' }}>
                <View style={{ paddingVertical: 14, alignItems: 'center' }}>
                  <Text style={{ color: C.text, fontSize: 15, fontWeight: '600' }}>Share & export</Text>
                  <Text style={{ color: C.sub, fontSize: 13, marginTop: 2 }} {...FIT}>{q.number}</Text>
                </View>
                {actions.map(([label, icon, fn]) => (
                  <Pressable key={label} onPress={() => { select(); act(fn)(); }}
                    style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 54, paddingHorizontal: S.lg, borderTopWidth: hair, borderTopColor: C.line, backgroundColor: pressed ? C.line + '66' : 'transparent' })}>
                    <Ionicons name={icon} size={24} color={C.blue} />
                    <Text style={{ color: C.text, fontSize: 17, flex: 1 }} {...FIT}>{label}</Text>
                  </Pressable>
                ))}
              </View>
              <Pressable onPress={() => setMenuOpen(false)} style={({ pressed }) => ({ backgroundColor: C.dialog, borderRadius: 16, minHeight: 54, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
                <Text style={{ color: C.blue, fontSize: 17, fontWeight: '600' }}>Cancel</Text>
              </Pressable>
            </View>
          </View>
        )}
      </View>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top', 'bottom']}>
      <Header title={q.number} size={28} back={leave} right={{ label: 'Done', onPress: leave }} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ padding: S.md, paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
          <Group title="Project details">
            <Field label="Project" value={q.project} onChangeText={set('project')} placeholder="Residential House Construction" />
            <Field label="Client" value={q.clientName} onChangeText={set('clientName')} placeholder="Valued Client" />
            <Field label="Location" value={q.location} onChangeText={set('location')} placeholder="Harare, Zimbabwe" />
            <Field label="BOQ ref" value={q.number} onChangeText={set('number')} />
            <Field label="Date" value={q.date} onChangeText={set('date')} last />
          </Group>

          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginHorizontal: S.sm, marginBottom: 6, gap: S.sm }}>
            <Text style={{ color: C.sub, fontSize: 13 }} {...FIT}>Groups ({q.sections.length})</Text>
            <Text style={{ color: C.sub, fontSize: 12, flexShrink: 1 }} {...FIT}>Tap the first column of a row for options</Text>
          </View>

          {q.sections.map((sec, si) => {
            const cs = comp.secs[si];
            const isOpen = !!open[sec.id];
            return (
              <View key={sec.id} style={{ backgroundColor: C.card, borderRadius: 16, marginBottom: S.md, overflow: 'hidden' }}>
                <Pressable onPress={() => toggle(sec.id)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', padding: S.md, gap: 12, backgroundColor: pressed ? C.card2 : 'transparent' })}>
                  <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: C.blue + '26', alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ color: C.blue, fontWeight: '700', fontSize: 16 }}>{si + 1}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: C.text, fontSize: 17, fontWeight: '600' }} {...FIT}>{sec.title || 'Untitled group'}</Text>
                    <Text style={{ color: C.sub, fontSize: 13, marginTop: 2 }} {...FIT}>{sec.rows.length} rows</Text>
                  </View>
                  <Text style={{ color: C.text, fontSize: 15, fontWeight: '600', maxWidth: '34%' }} {...FIT}>{fmt(cs.total)}</Text>
                  <Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={22} color={C.sub} />
                </Pressable>

                {isOpen && (
                  <View style={{ paddingBottom: S.md }}>
                    <TextInput value={sec.title} onChangeText={(v) => setSec(sec.id, { title: v })} placeholder="Group title, e.g. Foundations" placeholderTextColor={C.sub}
                      style={{ color: C.text, fontSize: 17, fontWeight: '600', marginHorizontal: S.md, marginBottom: S.sm, paddingVertical: 10, borderBottomWidth: hair, borderBottomColor: C.line }} />
                    <View style={{ marginHorizontal: 1, borderRadius: 10, overflow: 'hidden', borderWidth: hair, borderColor: C.line }}>
                      <TableHeader cols={cols} />
                      {sec.rows.map((r, ri) => (
                        <TableRow key={r.id} row={r} letter={cs.rows[ri]?.letter} cols={cols} zebra={ri % 2 === 1}
                          onChange={(patch) => setRow(sec.id, r.id, patch)} onMenu={() => { tap(); rowMenu(sec.id, r); }} />
                      ))}
                      <TotalRow label="SUB - TOTAL" value={fmt(cs.sum)} cols={cols} bold />
                      <TotalRow label="ADD: TRANSPORT" cols={cols}
                        value={<TextInput value={String(sec.transport ?? '')} onChangeText={(v) => setSec(sec.id, { transport: v })} keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor={C.sub}
                          style={{ color: C.text, fontSize: 13, fontWeight: '600', textAlign: 'right', paddingVertical: 6, backgroundColor: C.bg, borderRadius: 6, paddingHorizontal: 4 }} />}>
                        {pct > 0 && cs.sum > 0 ? (
                          <Pressable onPress={() => setSec(sec.id, { transport: String(round2((cs.sum * pct) / 100)) })} hitSlop={6}>
                            <Text style={{ color: C.blue, fontSize: 11, fontWeight: '600' }}>use {pct}%</Text>
                          </Pressable>
                        ) : null}
                      </TotalRow>
                      <TotalRow label={cs.label || 'GROUP TOTAL'} value={fmt(cs.total)} cols={cols} bold shaded />
                    </View>

                    <View style={{ flexDirection: 'row', gap: S.sm, marginHorizontal: S.md, marginTop: S.md }}>
                      <Btn title="+ Sub-heading" onPress={() => addRow(sec.id, 'group')} />
                      <Btn title="+ Item" onPress={() => addRow(sec.id, 'item')} />
                    </View>
                    {q.sections.length > 1 && (
                      <Pressable onPress={() => delSection(sec, si)} style={{ alignSelf: 'center', marginTop: S.md, padding: 6 }}>
                        <Text style={{ color: C.red, fontSize: 15 }}>Delete this group</Text>
                      </Pressable>
                    )}
                  </View>
                )}
              </View>
            );
          })}

          <View style={{ flexDirection: 'row', marginBottom: S.lg }}>
            <Btn tint title="+ Add group" onPress={addSection} />
          </View>

          <Group title="Whole quotation" footer="Applied after all groups are added together.">
            <Field label="Discount" value={q.discount} onChangeText={set('discount')} keyboardType="decimal-pad" placeholder="0.00" />
            <Field label="Tax %" value={String(q.taxRate)} onChangeText={set('taxRate')} keyboardType="decimal-pad" last />
          </Group>
        </ScrollView>
      </KeyboardAvoidingView>

      {!kb && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, paddingHorizontal: S.md, paddingTop: S.sm, paddingBottom: S.sm, backgroundColor: C.nav, borderTopWidth: 0.5, borderTopColor: C.line }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: C.sub, fontSize: 12 }}>Total</Text>
            <Text style={{ color: C.text, fontSize: 22, fontWeight: '700' }} {...FIT}>{money(comp.total, settings.currency)}</Text>
          </View>
          <View style={{ width: 150, flexDirection: 'row' }}><Btn tint title="Preview" onPress={() => setPreview(true)} /></View>
        </View>
      )}
    </SafeAreaView>
  );
}

/* ------------------------------ Settings ------------------------------ */
const CURRENCIES = ['USD', 'ZWG', 'ZAR', 'EUR', 'GBP'];

export function Settings({ settings, onChange, quotes = [], onImport = () => {}, active = true }) {
  const C = useTheme();
  const dlg = useDialog();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [page, setPage] = useState('main');
  const [editCompany, setEditCompany] = useState(false);
  useEffect(() => { // Android back button goes back to the main Settings list (only while this tab is showing)
    if (page === 'main' || !active) return undefined;
    const h = BackHandler.addEventListener('hardwareBackPress', () => { setPage('main'); return true; });
    return () => h.remove();
  }, [page, active]);
  const set = (k) => (v) => onChange({ ...settings, [k]: v });
  const back = () => { setEditCompany(false); setPage('main'); };

  if (page === 'company') {
    const year = new Date().getFullYear();
    const nextRef = `${settings.prefix}/${String(settings.nextNumber).padStart(3, '0')}/${year}`;
    const info = (icon, text, lines = 1) => (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 }}>
        <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: C.blue + '24', alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name={icon} size={20} color={C.blue} />
        </View>
        <Text style={{ flex: 1, color: text ? C.text : C.sub, fontSize: 16 }} numberOfLines={lines} adjustsFontSizeToFit minimumFontScale={0.6}>{text || 'Not set'}</Text>
      </View>
    );
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top']}>
        <Header title="Company" back={back} right={editCompany ? { label: 'Done', onPress: () => setEditCompany(false) } : { label: 'Edit', icon: 'create-outline', onPress: () => setEditCompany(true) }} />
        <ScrollView contentContainerStyle={{ padding: S.md, paddingBottom: navSpace(insets) + 16 }} keyboardShouldPersistTaps="handled">
          <View style={{ alignItems: 'center', marginBottom: S.md }}>
            {(() => { // works with any logo size: keeps the picture's own proportions
              const src = Image.resolveAssetSource(LOGO) || {};
              const ratio = src.width && src.height ? src.width / src.height : 3;
              const w = Math.min(300, width - 2 * S.md);
              return <Image source={LOGO} resizeMode="contain" style={{ width: w, height: w / ratio }} />;
            })()}
          </View>
          {editCompany ? (
            <>
              <Group title="Business details" footer="Appears at the top of every quotation.">
                <Field label="Name" value={settings.businessName} onChangeText={set('businessName')} />
                <Field label="Address" value={settings.address} onChangeText={set('address')} multiline />
                <Field label="Phone" value={settings.phone} onChangeText={set('phone')} keyboardType="phone-pad" />
                <Field label="Email" value={settings.email} onChangeText={set('email')} autoCapitalize="none" keyboardType="email-address" last />
              </Group>
              <Group title="Quote numbering" footer="New quotes are numbered like CC/BOQ/001/2026.">
                <Field label="Ref prefix" value={settings.prefix} onChangeText={set('prefix')} autoCapitalize="characters" last />
              </Group>
            </>
          ) : (
            <>
              <View style={{ backgroundColor: C.card, borderRadius: 16, paddingHorizontal: S.md, paddingTop: S.md, paddingBottom: S.sm, marginBottom: S.md }}>
                <Text style={{ color: C.text, fontSize: 22, fontWeight: '700', textAlign: 'center', marginBottom: S.sm }} {...FIT}>{settings.businessName || 'Your company'}</Text>
                <View style={{ height: hair, backgroundColor: C.line, marginBottom: 4 }} />
                {info('location', settings.address, 2)}
                {info('call', settings.phone)}
                {info('mail', settings.email)}
              </View>
              <View style={{ backgroundColor: C.card, borderRadius: 16, paddingHorizontal: S.md, paddingVertical: 4 }}>
                {info('document-text', `Next quote no. ${nextRef}`)}
              </View>
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (page === 'backup') {
    const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const d = settings.lastBackup ? new Date(settings.lastBackup) : null;
    const last = d ? `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}` : null;
    const stamp = () => onChange({ ...settings, lastBackup: new Date().toISOString() });
    const guard = (fn) => async () => { try { await fn(); } catch (e) { dlg.alert('Something went wrong', String(e.message || e)); } };
    const doShare = guard(async () => { await shareBackup(quotes, settings); stamp(); });
    const doSave = guard(async () => { if (await saveBackup(quotes, settings)) { stamp(); dlg.alert('Backup saved', 'The backup file was saved to the folder you chose.'); } });
    const doRestore = guard(async () => {
      const data = await pickBackup();
      if (!data) return;
      const cnt = data.quotes.length;
      dlg.sheet('Restore backup', `${cnt} quote${cnt === 1 ? '' : 's'} found in this file`, [
        { text: 'Merge with my quotes', icon: 'git-merge-outline', onPress: () => { onImport(data, 'merge'); dlg.alert('Restored', 'The quotes were merged with your existing ones.'); } },
        { text: 'Replace everything', icon: 'swap-horizontal-outline', style: 'destructive', onPress: () => dlg.alert('Replace everything?', 'Your current quotes will be removed and replaced by this backup.', [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Replace', style: 'destructive', onPress: () => { onImport(data, 'replace'); dlg.alert('Restored', 'Your quotes were replaced with the backup.'); } },
        ]) },
        { text: 'Cancel', style: 'cancel' },
      ]);
    });
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top']}>
        <Header title="Backup" back={back} />
        <ScrollView contentContainerStyle={{ padding: S.md, paddingBottom: navSpace(insets) + 16 }}>
          <View style={{ backgroundColor: C.card, borderRadius: R, padding: S.md, marginBottom: S.lg, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: (last ? C.green : '#FF9500') + '26', alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name={last ? 'checkmark-circle' : 'alert-circle'} size={24} color={last ? C.green : '#FF9500'} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: C.text, fontSize: 17, fontWeight: '600' }} {...FIT}>{quotes.length} quote{quotes.length === 1 ? '' : 's'} on this phone</Text>
              <Text style={{ color: C.sub, fontSize: 14, marginTop: 2 }} {...FIT}>{last ? `Last backup: ${last}` : 'Not backed up yet'}</Text>
            </View>
          </View>
          <Group title="Back up" footer="Your quotes are stored only on this phone. Keep a copy somewhere safe, such as Google Drive or WhatsApp.">
            <NavRow icon="share" color={C.blue} title="Share backup" chevron={false} onPress={doShare} />
            <NavRow icon="download" color="#34C759" title="Save to phone" chevron={false} onPress={doSave} last />
          </Group>
          <Group title="Restore" footer="Choose a backup file you saved earlier. You can merge it with your current quotes or replace them.">
            <NavRow icon="folder-open" color="#FF9500" title="Restore from backup file" chevron={false} onPress={doRestore} last />
          </Group>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (page === 'rates') {
    const tile = (k, v) => (
      <View key={k} style={{ flex: 1, backgroundColor: C.card, borderRadius: R, paddingVertical: S.md, paddingHorizontal: S.sm, alignItems: 'center' }}>
        <Text style={{ color: C.sub, fontSize: 12 }} {...FIT}>{k}</Text>
        <Text style={{ color: C.text, fontSize: 22, fontWeight: '700', marginTop: 4 }} {...FIT}>{v}</Text>
      </View>
    );
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top']}>
        <Header title="Rates" back={back} />
        <ScrollView contentContainerStyle={{ padding: S.md, paddingBottom: navSpace(insets) + 16 }} keyboardShouldPersistTaps="handled">
          <View style={{ flexDirection: 'row', gap: S.sm, marginBottom: S.lg }}>
            {tile('Currency', settings.currency || '-')}
            {tile('Tax', `${parseFloat(settings.taxRate) || 0}%`)}
            {tile('Transport', `${parseFloat(settings.transportPct) || 0}%`)}
          </View>
          <Group title="Currency" footer="Shown on totals and the printed quotation.">
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S.sm, padding: S.md }}>
              {CURRENCIES.map((c) => {
                const on = settings.currency === c;
                return (
                  <Pressable key={c} onPress={() => { select(); set('currency')(c); }} style={{ paddingHorizontal: 16, height: 38, borderRadius: 19, justifyContent: 'center', backgroundColor: on ? C.blue : C.card2 }}>
                    <Text style={{ color: on ? '#fff' : C.text, fontWeight: '600', fontSize: 15 }}>{c}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Field label="Other" value={settings.currency} onChangeText={set('currency')} autoCapitalize="characters" placeholder="Code" last />
          </Group>
          <Group title="Defaults" footer="Tax is set on each new quote. Transport is entered in dollars in each group; the % here powers the quick 'use 25%' shortcut next to it.">
            <Stepper label="Tax %" value={settings.taxRate} onChange={set('taxRate')} />
            <Stepper label="Transport %" value={settings.transportPct} onChange={set('transportPct')} step={5} last />
          </Group>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top']}>
      <Header title="Settings" />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: S.md, paddingTop: S.sm }}>
        <ProfileRow image={AVATAR} title={settings.businessName || 'Your company'} subtitle="Company details, logo and contact" onPress={() => setPage('company')} />
        <Group title="Quotations">
          <NavRow icon="pricetag" color="#FF9500" title="Rates" value={settings.currency || '-'} onPress={() => setPage('rates')} last />
        </Group>
        <Group title="Data">
          <NavRow icon="cloud-upload" color="#34C759" title="Backup & restore" value={settings.lastBackup ? 'Backed up' : 'Not yet'} onPress={() => setPage('backup')} last />
        </Group>
        <Group title="Appearance" footer="System follows your phone's light or dark setting.">
          <Segmented value={settings.theme} onChange={set('theme')} options={[['dark', 'Dark'], ['light', 'Light'], ['system', 'System']]} />
        </Group>
        <Group title="Feedback" footer="A light vibration when you tap, switch and confirm.">
          <Toggle label="Haptic feedback" value={settings.haptics !== false} onChange={set('haptics')} last />
        </Group>
      </ScrollView>
      <Text style={{ color: C.sub, fontSize: 13, textAlign: 'center', paddingTop: S.sm, paddingBottom: navSpace(insets) }}>Powered by Hello C</Text>
    </SafeAreaView>
  );
}
