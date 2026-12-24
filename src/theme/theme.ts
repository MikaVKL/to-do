import type { ColorKey } from '@/planner/types';

export const colors = {
  bg: '#F5F2EC',
  card: '#FFFFFF',
  ink: '#2B2A33',
  muted: '#8A8794',
  line: '#ECE7DF',
  stoneLight: '#EFEBE4',
  stone: '#D9D4CB',
  danger: '#B5523B',
};

/** Category palette: base (dots, bars), light (backgrounds), dark (text on light). */
export const palette: Record<ColorKey, { base: string; light: string; dark: string; name: string }> = {
  sage: { base: '#A9C5A0', light: '#E6EFE2', dark: '#5F8656', name: 'Sage' },
  lavender: { base: '#BFB0E6', light: '#EEE9FA', dark: '#6E5BB0', name: 'Lavender' },
  sky: { base: '#A9C9E8', light: '#E7F0F9', dark: '#3F6E9C', name: 'Sky' },
  sand: { base: '#F1D39C', light: '#FBF1DE', dark: '#A57A2A', name: 'Sand' },
  peach: { base: '#F3BCA6', light: '#FCEAE2', dark: '#B0603F', name: 'Peach' },
  rose: { base: '#EBB3C4', light: '#FBE8EE', dark: '#A84C6B', name: 'Rose' },
  mint: { base: '#9FD6CC', light: '#E3F4F1', dark: '#3A8576', name: 'Mint' },
  slate: { base: '#B8C2D9', light: '#E9EDF5', dark: '#4A5A80', name: 'Slate' },
  stone: { base: '#D9D4CB', light: '#EFEBE4', dark: '#6F6A60', name: 'Stone' },
};

export const GOAL_COLORS: ColorKey[] = ['sage', 'lavender', 'sky', 'sand', 'peach', 'rose', 'mint'];
/** Colors for fixed things (events, timetable, shifts): goal colors plus neutral ones. */
export const ALL_COLORS: ColorKey[] = [...GOAL_COLORS, 'slate', 'stone'];

/** Red line that marks the current time. */
export const NOW_COLOR = '#E0533D';

export const radius = { sm: 12, md: 16, lg: 20, xl: 28 };

export const font = {
  title: { fontSize: 30, fontWeight: '700' as const, letterSpacing: -0.6, color: colors.ink },
  h2: { fontSize: 17, fontWeight: '600' as const, color: colors.ink },
  body: { fontSize: 15, color: colors.ink },
  sub: { fontSize: 14, color: colors.muted },
  label: { fontSize: 12, fontWeight: '700' as const, color: colors.muted, letterSpacing: 0.6, textTransform: 'uppercase' as const },
};

export const shadow = {
  shadowColor: '#3C321E',
  shadowOpacity: 0.06,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 2 },
  elevation: 1,
};
