import { COLORS } from './colors';
import { FONT_SIZE, FONT_WEIGHT, SHADOW, SPACING, TAB_BAR_HEIGHT } from './theme';

/** Shared bottom-tab look; each role passes its accent color. */
export function tabScreenOptions(activeColor: string) {
  return {
    headerShown: false,
    tabBarActiveTintColor: activeColor,
    tabBarInactiveTintColor: COLORS.textMuted,
    tabBarStyle: {
      backgroundColor: COLORS.white,
      borderTopColor: COLORS.border,
      borderTopWidth: 1,
      height: TAB_BAR_HEIGHT,
      paddingBottom: SPACING.sm,
      paddingTop: SPACING.xs + 2,
      ...SHADOW.lg,
    },
    tabBarLabelStyle: { fontSize: FONT_SIZE.xs, fontWeight: FONT_WEIGHT.semibold, marginTop: 2 },
  };
}
