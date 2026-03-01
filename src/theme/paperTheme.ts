import { MD3LightTheme, MD3DarkTheme, configureFonts, MD3Theme } from 'react-native-paper';
import { light, dark } from './colors';

const fontConfig = configureFonts({}); // par défaut; customize si besoin

export const buildTheme = (isDark: boolean): MD3Theme => {
  const base = isDark ? MD3DarkTheme : MD3LightTheme;
  return {
    ...base,
    fonts: fontConfig,
    colors: {
      ...base.colors,
      primary: (isDark ? dark : light).primary,
      secondary: (isDark ? dark : light).secondary,
      background: (isDark ? dark : light).background,
      surface: (isDark ? dark : light).surface,
      onPrimary: (isDark ? dark : light).onPrimary,
      onSurface: (isDark ? dark : light).onSurface,
    },
  };
};