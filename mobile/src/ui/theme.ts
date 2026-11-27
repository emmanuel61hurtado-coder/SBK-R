// Copia de design/tokens.json (Metro no lee fuera del proyecto). theme.test.ts comprueba que coinciden.
export const color = {
  bg: '#0B0E13',
  surface: '#141A22',
  surfaceHigh: '#1D2530',
  border: '#2B3644',
  borderStrong: '#66778C',
  text: '#F2F5F8',
  textMuted: '#9DACBD',
  accent: '#C6F432',
  onAccent: '#0B0E13',
  danger: '#FF7B72',
  onDanger: '#0B0E13',
  warning: '#FBBF24',
  success: '#4ADE80',
} as const;

export const chart = { primary: '#3987E5', secondary: '#D95926', tertiary: '#199E70', grid: '#2B3644' } as const;
export const size = { xs: 12, s: 14, m: 16, l: 20, xl: 28, metric: 40, driving: 112 } as const;
export const space = { xxs: 4, xs: 8, s: 12, m: 16, l: 24, xl: 32, xxl: 48 } as const;
export const radius = { s: 8, m: 14, l: 22, pill: 999 } as const;
export const touch = { default: 48, driving: 72 } as const;
