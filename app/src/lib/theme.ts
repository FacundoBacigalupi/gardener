import { useColorScheme } from 'react-native';

const light = {
  bg: '#F4F7F2',
  card: '#FFFFFF',
  text: '#16231A',
  muted: '#667A6C',
  border: '#DCE5DC',
  primary: '#2E7D4F',
  onPrimary: '#FFFFFF',
  primarySoft: '#DDEFE3',
  danger: '#B3261E',
  warn: '#B26A00',
  bubbleUser: '#2E7D4F',
  bubbleUserText: '#FFFFFF',
  bubbleAi: '#FFFFFF',
};

const dark: typeof light = {
  bg: '#0F1712',
  card: '#18231C',
  text: '#E8F0EA',
  muted: '#90A596',
  border: '#27362C',
  primary: '#5CC084',
  onPrimary: '#0B1A11',
  primarySoft: '#1F3527',
  danger: '#F2867F',
  warn: '#F0B35A',
  bubbleUser: '#2E7D4F',
  bubbleUserText: '#FFFFFF',
  bubbleAi: '#1F2D24',
};

export type Theme = typeof light;

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}
