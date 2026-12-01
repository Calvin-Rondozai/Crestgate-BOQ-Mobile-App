// Small wrapper around expo-haptics: safe on every device, and can be switched off in Settings.
import * as Haptics from 'expo-haptics';

let enabled = true;
export const setHapticsEnabled = (v) => { enabled = !!v; };
const go = (fn) => { if (!enabled) return; try { const p = fn(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* ignore */ } };

export const tap = () => go(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));      // buttons, rows
export const press = () => go(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium));   // swipe opens
export const select = () => go(() => Haptics.selectionAsync());                                 // toggles, tabs, pickers
export const success = () => go(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
export const warning = () => go(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning));
export const error = () => go(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error));
