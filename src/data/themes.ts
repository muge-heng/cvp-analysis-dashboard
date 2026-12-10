export type LightTheme = 'classic' | 'editorial' | 'glass' | 'swiss';

export interface ThemePalette {
  id: LightTheme;
  label: string;
  swatchHex: string;
  accentHex: string;
  secondaryHex: string;
  revenueHex: string;
  costHex: string;
  profitHex: string;
  profitFill: string;
  lossHex: string;
  lossFill: string;
  bepHex: string;
  fixedHex: string;
  ellipseOuterHex: string;
  ellipseOuterFill: string;
  ellipseInnerHex: string;
  ellipseInnerFill: string;
  safetyBandFill: string;
  scatterProfit: string;
  scatterLoss: string;
}

export const THEME_PALETTES: Record<LightTheme, ThemePalette> = {
  classic: {
    id: 'classic',
    label: '经典清透',
    swatchHex: '#2563EB',
    accentHex: '#2563EB',
    secondaryHex: '#0284C7',
    revenueHex: '#2563EB',
    costHex: '#E11D48',
    profitHex: '#059669',
    profitFill: 'rgba(5, 150, 105, 0.10)',
    lossHex: '#E11D48',
    lossFill: 'rgba(225, 29, 72, 0.09)',
    bepHex: '#D97706',
    fixedHex: '#64748B',
    ellipseOuterHex: '#1E40AF',
    ellipseOuterFill: 'rgba(30, 64, 175, 0.06)',
    ellipseInnerHex: '#2563EB',
    ellipseInnerFill: 'rgba(37, 99, 235, 0.14)',
    safetyBandFill: 'rgba(5, 150, 105, 0.08)',
    scatterProfit: 'rgba(5, 150, 105, 0.45)',
    scatterLoss: 'rgba(225, 29, 72, 0.45)',
  },
  editorial: {
    id: 'editorial',
    label: '金融时报',
    swatchHex: '#9F1239',
    accentHex: '#9F1239',
    secondaryHex: '#B45309',
    revenueHex: '#0F766E',
    costHex: '#9F1239',
    profitHex: '#15803D',
    profitFill: 'rgba(21, 128, 61, 0.11)',
    lossHex: '#B91C1C',
    lossFill: 'rgba(185, 28, 28, 0.10)',
    bepHex: '#B45309',
    fixedHex: '#57534E',
    ellipseOuterHex: '#0F766E',
    ellipseOuterFill: 'rgba(15, 118, 110, 0.05)',
    ellipseInnerHex: '#0D9488',
    ellipseInnerFill: 'rgba(13, 148, 136, 0.14)',
    safetyBandFill: 'rgba(21, 128, 61, 0.08)',
    scatterProfit: 'rgba(21, 128, 61, 0.45)',
    scatterLoss: 'rgba(185, 28, 28, 0.48)',
  },
  glass: {
    id: 'glass',
    label: '液态玻璃',
    swatchHex: '#6366F1',
    accentHex: '#6366F1',
    secondaryHex: '#06B6D4',
    revenueHex: '#6366F1',
    costHex: '#F43F5E',
    profitHex: '#10B981',
    profitFill: 'rgba(16, 185, 129, 0.13)',
    lossHex: '#F43F5E',
    lossFill: 'rgba(244, 63, 94, 0.11)',
    bepHex: '#F59E0B',
    fixedHex: '#64748B',
    ellipseOuterHex: '#4F46E5',
    ellipseOuterFill: 'rgba(99, 102, 241, 0.06)',
    ellipseInnerHex: '#06B6D4',
    ellipseInnerFill: 'rgba(6, 182, 212, 0.15)',
    safetyBandFill: 'rgba(16, 185, 129, 0.09)',
    scatterProfit: 'rgba(16, 185, 129, 0.48)',
    scatterLoss: 'rgba(244, 63, 94, 0.50)',
  },
  swiss: {
    id: 'swiss',
    label: '瑞士包豪斯',
    swatchHex: '#EA580C',
    accentHex: '#EA580C',
    secondaryHex: '#0F172A',
    revenueHex: '#1D4ED8',
    costHex: '#DC2626',
    profitHex: '#16A34A',
    profitFill: 'rgba(22, 163, 74, 0.11)',
    lossHex: '#DC2626',
    lossFill: 'rgba(220, 38, 38, 0.10)',
    bepHex: '#0F172A',
    fixedHex: '#475569',
    ellipseOuterHex: '#0F172A',
    ellipseOuterFill: 'rgba(15, 23, 42, 0.04)',
    ellipseInnerHex: '#EA580C',
    ellipseInnerFill: 'rgba(234, 88, 12, 0.14)',
    safetyBandFill: 'rgba(29, 78, 216, 0.07)',
    scatterProfit: 'rgba(22, 163, 74, 0.48)',
    scatterLoss: 'rgba(220, 38, 38, 0.52)',
  },
};

export const THEME_LIST: ThemePalette[] = [
  THEME_PALETTES.classic,
  THEME_PALETTES.editorial,
  THEME_PALETTES.glass,
  THEME_PALETTES.swiss,
];
