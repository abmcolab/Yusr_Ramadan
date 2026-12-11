/**
 * Semantic design tokens for Ramadan Companion.
 * Supports automatic light and dark modes via useColors().
 */

export interface ColorPalette {
  text: string;
  tint: string;
  background: string;
  foreground: string;
  card: string;
  cardForeground: string;
  primary: string;
  primaryForeground: string;
  gold: string;
  goldMuted: string;
  secondary: string;
  secondaryForeground: string;
  muted: string;
  mutedForeground: string;
  accent: string;
  accentForeground: string;
  destructive: string;
  destructiveForeground: string;
  border: string;
  input: string;
}

const colors: { light: ColorPalette; dark: ColorPalette; radius: number } = {
  light: {
    text: '#141918',
    tint: '#0F6B52',
    background: '#F7F5F0',
    foreground: '#141918',
    card: '#FFFFFF',
    cardForeground: '#141918',
    primary: '#0F6B52',
    primaryForeground: '#FFFFFF',
    gold: '#B5832A',
    goldMuted: '#F6EEDB',
    secondary: '#ECE8DF',
    secondaryForeground: '#1C2422',
    muted: '#EFECE4',
    mutedForeground: '#5D6662',
    accent: '#E4EFEA',
    accentForeground: '#0B4F3C',
    destructive: '#C93B3B',
    destructiveForeground: '#FFFFFF',
    border: '#E2DDD3',
    input: '#DCD6C9',
  },
  dark: {
    text: '#F2F4F2',
    tint: '#2EB886',
    background: '#0B1110',
    foreground: '#F2F4F2',
    card: '#131C1A',
    cardForeground: '#F2F4F2',
    primary: '#2EB886',
    primaryForeground: '#061A13',
    gold: '#E5B454',
    goldMuted: '#2A2315',
    secondary: '#1B2724',
    secondaryForeground: '#E5ECE9',
    muted: '#182320',
    mutedForeground: '#8FA19A',
    accent: '#153328',
    accentForeground: '#7CE0B9',
    destructive: '#E55353',
    destructiveForeground: '#FFFFFF',
    border: '#22312D',
    input: '#293B36',
  },
  radius: 12,
};

export default colors;
