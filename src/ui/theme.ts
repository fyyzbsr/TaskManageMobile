import { useColorScheme } from 'react-native';

const light = {
  background: '#F4F6F8',
  card: '#FFFFFF',
  text: '#17212B',
  muted: '#66727E',
  border: '#E1E6EB',
  primary: '#0F766E',
  onPrimary: '#FFFFFF',
  danger: '#C23B3B',
  snackbar: '#26313C',
};
const dark: typeof light = {
  background: '#0F151B',
  card: '#182029',
  text: '#EEF2F5',
  muted: '#9AA6B2',
  border: '#2A343F',
  primary: '#2DA99C',
  onPrimary: '#06211E',
  danger: '#F07171',
  snackbar: '#34414E',
};

export type Theme = typeof light;
export const useTheme = (): Theme => (useColorScheme() === 'dark' ? dark : light);
