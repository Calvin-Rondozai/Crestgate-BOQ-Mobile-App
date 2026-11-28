import { createContext, useContext } from 'react';

// iOS system colours, dark and light
export const DARK = {
  mode: 'dark', bg: '#000000', card: '#1C1C1E', card2: '#2C2C2E', line: '#38383A', text: '#FFFFFF', sub: '#8E8E93',
  blue: '#0A84FF', green: '#30D158', red: '#FF453A', nav: 'rgba(28,28,30,0.97)', dialog: '#2C2C2E', backdrop: 'rgba(0,0,0,0.55)', seg: '#636366', zebra: '#202022',
};
export const LIGHT = {
  mode: 'light', bg: '#F2F2F7', card: '#FFFFFF', card2: '#E9E9EE', line: '#D1D1D6', text: '#000000', sub: '#6C6C70',
  blue: '#007AFF', green: '#34C759', red: '#FF3B30', nav: 'rgba(255,255,255,0.98)', dialog: '#FFFFFF', backdrop: 'rgba(0,0,0,0.35)', seg: '#FFFFFF', zebra: '#F5F7FA',
};
export const ThemeCtx = createContext(DARK);
export const useTheme = () => useContext(ThemeCtx);
export const S = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };
export const R = 12;
