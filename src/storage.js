import AsyncStorage from '@react-native-async-storage/async-storage';
import { migrate, newSection, today } from './calc';
export * from './calc';

export const defaultSettings = {
  businessName: 'Crestgate Contracting Pvt Ltd', address: '80 SWK House, Mutare Road, Msasa, Harare', phone: '+263 789 819 187', email: 'crestgate.contracting@gmail.com',
  currency: 'USD', taxRate: '0', transportPct: '25', prefix: 'CC/BOQ', nextNumber: 1, accent: '#0A84FF', theme: 'dark', haptics: true,
};

export const loadQuotes = async () => JSON.parse((await AsyncStorage.getItem('quotes')) || '[]').map(migrate);
export const saveQuotes = (l) => AsyncStorage.setItem('quotes', JSON.stringify(l));
export const loadSettings = async () => ({ ...defaultSettings, ...JSON.parse((await AsyncStorage.getItem('settings')) || '{}') });
export const saveSettings = (s) => AsyncStorage.setItem('settings', JSON.stringify(s));

export const newQuote = (s) => ({
  id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
  number: `${s.prefix}/${String(s.nextNumber).padStart(3, '0')}/${new Date().getFullYear()}`,
  date: today(), project: 'Residential House Construction', clientName: 'Valued Client', location: 'Harare, Zimbabwe',
  v: 2, sections: [newSection()], discount: '', taxRate: s.taxRate, updatedAt: Date.now(),
});
