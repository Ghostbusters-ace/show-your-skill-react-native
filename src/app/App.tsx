import React from 'react';
import { Provider as PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import RootNavigator from '../navigation/RootNavigator';
import auth from '@react-native-firebase/auth';
import { buildTheme } from '../theme/paperTheme';
import { ThemeProvider, useThemeStore } from '../stores/ThemeProvider';

function AppWithTheme() {
  const { dark } = useThemeStore();
  const theme = React.useMemo(() => buildTheme(dark), [dark]);
  const [user, setUser] = React.useState(auth().currentUser);

  React.useEffect(() => {
    const sub = auth().onAuthStateChanged(u => setUser(u || null));
    return () => sub();
  }, []);

  return (
    <PaperProvider theme={theme}>
      <RootNavigator />
    </PaperProvider>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AppWithTheme />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}