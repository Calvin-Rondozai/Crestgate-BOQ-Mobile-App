import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, Pressable, KeyboardAvoidingView, Platform, FlatList, BackHandler, TextInput, Keyboard, LayoutAnimation, Image, StyleSheet, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { WebView } from 'react-native-webview';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme, S, R } from './theme';
import { Group, Field, Btn, Segmented, NavRow, Stepper } from './ui';
import { useDialog } from './dialog';
import { totals, money, newRow, newSection, computeQuote, fmt, n, round2 } from './storage';
import { printQuote, saveFile, sendPdf } from './exporter';
import { buildHtml } from './template';

const LOGO = require('../assets/company-logo.png'); // transparent-background version of the company logo
const ease = () => { try { LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut); } catch (e) { /* ignore */ } };
const hair = StyleSheet.hairlineWidth;
const FIT = { numberOfLines: 1, adjustsFontSizeToFit: true, minimumFontScale: 0.55 }; // text shrinks to fit, never wraps

/* ------------------------------ Header ------------------------------ */
const Header = ({ title, back, left, right }) => {
  const C = useTheme();
  if (back) { // iOS style: "<" inline with the large title
    return (
      <View style={{ paddingHorizontal: S.sm, paddingTop: S.sm, paddingBottom: S.sm }}>
        <Pressable onPress={back} hitSlop={12} style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Ionicons name="chevron-back" size={34} color={C.blue} />
          <Text style={{ color: C.text, fontSize: 34, fontWeight: '700', flexShrink: 1 }} {...FIT}>{title}</Text>
        </Pressable>
      </View>
    );
  }
  return (
    <View style={{ paddingHorizontal: S.md, paddingTop: S.sm, paddingBottom: S.sm }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', minHeight: 36, alignItems: 'center' }}>
        <Pressable onPress={left?.onPress} hitSlop={12}><Text style={{ color: C.blue, fontSize: 17 }}>{left?.label}</Text></Pressable>
        <Pressable onPress={right?.onPress} hitSlop={12}><Text style={{ color: C.blue, fontSize: 17, fontWeight: '600' }}>{right?.label}</Text></Pressable>
      </View>
      <Text style={{ color: C.text, fontSize: 34, fontWeight: '700', marginTop: 2 }} {...FIT}>{title}</Text>
    </View>
  );
};

/* ------------------------------ History ------------------------------ */
export function History({ quotes, settings, onOpen, onNew, onDelete, onDuplicate }) {
  const C = useTheme(); const dlg = useDialog();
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
      <Header title="Quotes" right={{ label: 'New', onPress: onNew }} />
      <FlatList
        data={[...quotes].sort((a, b) => b.updatedAt - a.updatedAt)}
        keyExtractor={(q) => q.id}
        contentContainerStyle={{ padding: S.md, paddingBottom: 140 }}
        ListEmptyComponent={<View style={{ alignItems: 'center', marginTop: 80 }}>
          <Text style={{ color: C.text, fontSize: 20, fontWeight: '600' }}>No quotes yet</Text>
          <Text style={{ color: C.sub, fontSize: 15, marginTop: 6, marginBottom: S.lg }}>Create your first bill of quantities.</Text>
          <View style={{ width: 200, flexDirection: 'row' }}><Btn tint title="New quote" onPress={onNew} /></View>
        </View>}
        renderItem={({ item: q }) => (
          <Pressable onPress={() => onOpen(q)} onLongPress={() => menu(q)}
            style={({ pressed }) => ({ backgroundColor: pressed ? C.card2 : C.card, padding: S.md, marginBottom: S.sm, borderRadius: R, flexDirection: 'row', alignItems: 'center', gap: S.sm })}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: C.text, fontSize: 17, fontWeight: '600' }} {...FIT}>{q.project || 'Untitled project'}</Text>
              <Text style={{ color: C.sub, fontSize: 15, marginTop: 2 }} {...FIT}>{q.clientName} · {q.number}</Text>
            </View>
            <Text style={{ color: C.text, fontSize: 17, maxWidth: '42%' }} {...FIT}>{money(totals(q).total, settings.currency)}</Text>
          </Pressable>
        )}
        ListFooterComponent={quotes.length ? <Text style={{ color: C.sub, fontSize: 13, textAlign: 'center', marginTop: S.sm }} {...FIT}>Touch and hold a quote to duplicate or delete</Text> : null}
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
  const [q, setQ] = useState(quote);
  const [preview, setPreview] = useState(false);
  const [open, setOpen] = useState(() => ({ [quote.sections[0]?.id]: true })); // first group starts open
  const [kb, setKb] = useState(false);

  // table columns scale with the screen
  const tw = width - 2 * S.md - 2;
  const cols = { menu: Math.round(tw * 0.085), unit: Math.round(tw * 0.115), qty: Math.round(tw * 0.125), rate: Math.round(tw * 0.155), amount: Math.round(tw * 0.19) };
  cols.desc = tw - cols.menu - cols.unit - cols.qty - cols.rate - cols.amount;

  useEffect(() => {
    const a = Keyboard.addListener('keyboardDidShow', () => setKb(true));
    const b = Keyboard.addListener('keyboardDidHide', () => setKb(false));
    return () => { a.remove(); b.remove(); };
  }, []);
  useEffect(() => { // Android back button closes the preview first
    if (!preview) return undefined;
    const h = BackHandler.addEventListener('hardwareBackPress', () => { setPreview(false); return true; });
    return () => h.remove();
  }, [preview]);

  const set = (k) => (v) => setQ((p) => ({ ...p, [k]: v }));
  const toggle = (id) => { ease(); setOpen((o) => ({ ...o, [id]: !o[id] })); };
  const patchSec = (sid, fn) => setQ((p) => ({ ...p, sections: p.sections.map((s) => (s.id === sid ? fn(s) : s)) }));
  const setSec = (sid, patch) => patchSec(sid, (s) => ({ ...s, ...patch }));
  const setRow = (sid, rid, patch) => patchSec(sid, (s) => ({ ...s, rows: s.rows.map((r) => (r.id === rid ? { ...r, ...patch } : r)) }));
  const addRow = (sid, type) => { ease(); patchSec(sid, (s) => ({ ...s, rows: [...s.rows, newRow(type)] })); };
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
    try { await onSave(q); await fn(q, settings); }
    catch (e) { dlg.alert('Could not complete that', String(e.message || e)); }
  };
  const saved = (ok) => ok && dlg.alert('Saved', 'The file was saved to the folder you chose.');
  const pct = parseFloat(settings.transportPct) || 0;

  if (preview) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top', 'bottom']}>
        <Header title="Preview" back={() => setPreview(false)} />
        <View style={{ flex: 1, marginHorizontal: S.md, borderRadius: R, overflow: 'hidden', backgroundColor: '#fff' }}>
          <WebView originWhitelist={['*']} source={{ html: buildHtml(q, settings, { preview: true }) }} style={{ flex: 1, backgroundColor: '#fff' }} />
        </View>
        <View style={{ padding: S.md, gap: S.sm }}>
          <View style={{ flexDirection: 'row', gap: S.sm }}>
            <Btn tint title="Send" onPress={run(sendPdf)} />
            <Btn title="Print" onPress={run(printQuote)} />
          </View>
          <View style={{ flexDirection: 'row', gap: S.sm }}>
            <Btn title="Save as PDF" onPress={run(async (a, b) => saved(await saveFile(a, b, 'pdf')))} />
            <Btn title="Save as Excel" onPress={run(async (a, b) => saved(await saveFile(a, b, 'xlsx')))} />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top', 'bottom']}>
      <Header title={q.number} left={{ label: 'Back', onPress: onClose }} right={{ label: 'Save', onPress: async () => { await onSave(q); onClose(); } }} />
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
                          onChange={(patch) => setRow(sec.id, r.id, patch)} onMenu={() => rowMenu(sec.id, r)} />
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

export function Settings({ settings, onChange }) {
  const C = useTheme();
  const [page, setPage] = useState('main');
  useEffect(() => { // Android back button goes back to the main Settings list
    if (page === 'main') return undefined;
    const h = BackHandler.addEventListener('hardwareBackPress', () => { setPage('main'); return true; });
    return () => h.remove();
  }, [page]);
  const set = (k) => (v) => onChange({ ...settings, [k]: v });
  const back = () => setPage('main');

  if (page === 'company') {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top']}>
        <Header title="Company" back={back} />
        <ScrollView contentContainerStyle={{ padding: S.md, paddingBottom: 140 }} keyboardShouldPersistTaps="handled">
          <View style={{ alignItems: 'center', marginBottom: S.lg }}>
            <Image source={LOGO} resizeMode="contain" style={{ width: 240, height: 240 }} />
          </View>
          <Group title="Business details" footer="Appears at the top of every quotation.">
            <Field label="Name" value={settings.businessName} onChangeText={set('businessName')} />
            <Field label="Address" value={settings.address} onChangeText={set('address')} multiline />
            <Field label="Phone" value={settings.phone} onChangeText={set('phone')} keyboardType="phone-pad" />
            <Field label="Email" value={settings.email} onChangeText={set('email')} autoCapitalize="none" keyboardType="email-address" last />
          </Group>
          <Group title="Quote numbering" footer="New quotes are numbered like CC/BOQ/001/2026.">
            <Field label="Ref prefix" value={settings.prefix} onChangeText={set('prefix')} autoCapitalize="characters" last />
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
        <ScrollView contentContainerStyle={{ padding: S.md, paddingBottom: 140 }} keyboardShouldPersistTaps="handled">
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
                  <Pressable key={c} onPress={() => set('currency')(c)} style={{ paddingHorizontal: 16, height: 38, borderRadius: 19, justifyContent: 'center', backgroundColor: on ? C.blue : C.card2 }}>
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

  const company = settings.businessName || 'Business details and logo';
  const rates = `${settings.currency || '-'} · Tax ${parseFloat(settings.taxRate) || 0}% · Transport ${parseFloat(settings.transportPct) || 0}%`;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top']}>
      <Header title="Settings" />
      <ScrollView contentContainerStyle={{ padding: S.md, paddingBottom: 140 }}>
        <Group title="Appearance" footer="System follows your phone's light or dark setting.">
          <Segmented value={settings.theme} onChange={set('theme')} options={[['dark', 'Dark'], ['light', 'Light'], ['system', 'System']]} />
        </Group>
        <Group title="Options">
          <NavRow icon="business" color="#12295A" title="Company" subtitle={company} onPress={() => setPage('company')} />
          <NavRow icon="pricetag" color={C.blue} title="Rates" subtitle={rates} onPress={() => setPage('rates')} last />
        </Group>
        <Text style={{ color: C.sub, fontSize: 13, textAlign: 'center', marginTop: S.sm }}>Powered by Hello C</Text>
      </ScrollView>
    </SafeAreaView>
  );
}
