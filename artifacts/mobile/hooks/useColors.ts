import { useColorScheme } from 'react-native';
import colors, { type ColorPalette } from '@/constants/colors';

export function useColors(): ColorPalette & { radius: number; isDark: boolean } {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  const palette = isDark ? colors.dark : colors.light;
  return { ...palette, radius: colors.radius, isDark };
}
