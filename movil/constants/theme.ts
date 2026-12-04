import { COLORS } from './colors';

export const SPACING = {
  xs:  4,
  sm:  8,
  md:  16,
  lg:  24,
  xl:  32,
  xxl: 48,
};

export const RADIUS = {
  sm:  8,
  md:  12,
  lg:  16,
  xl:  24,
  full: 999,
};

export const FONT_SIZE = {
  xs:   10,
  sm:   12,
  md:   14,
  lg:   16,
  xl:   18,
  xxl:  22,
  hero: 28,
};

export const FONT_WEIGHT = {
  regular:   '400' as const,
  medium:    '500' as const,
  semibold:  '600' as const,
  bold:      '700' as const,
  extrabold: '800' as const,
  black:     '900' as const,
};

export const SHADOW = {
  sm: {
    elevation: 2,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
  },
  md: {
    elevation: 4,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.10,
    shadowRadius: 6,
  },
  lg: {
    elevation: 8,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 10,
  },
};

/** Height of the bottom tab bar shared by every role layout. */
export const TAB_BAR_HEIGHT = 72;

/** Bottom padding that keeps the last list item above the tab bar. */
export const LIST_BOTTOM_PADDING = TAB_BAR_HEIGHT + SPACING.lg;

export const HIT_SLOP = { top: 8, bottom: 8, left: 8, right: 8 };

export const ICON_SIZE = { sm: 16, md: 20, lg: 24 };
