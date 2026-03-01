import React from 'react';

type ThemeCtx = {
  dark: boolean;
  setDark: (v: boolean) => void;
};

const Ctx = React.createContext<ThemeCtx | null>(null);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [dark, setDark] = React.useState(false);
  const value = React.useMemo(() => ({ dark, setDark }), [dark]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
};

export function useThemeStore() {
  const ctx = React.useContext(Ctx);
  if (!ctx) throw new Error('useThemeStore must be used within ThemeProvider');
  return ctx;
}