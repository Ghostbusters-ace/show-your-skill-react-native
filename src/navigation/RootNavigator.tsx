import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Appbar, useTheme } from 'react-native-paper';
import auth from '@react-native-firebase/auth';
import { loginOneSignal } from '../services/onesignal';

import Login from '../screens/Login';
import Register from '../screens/Register';
import Home from '../screens/Home';
import OfferDetail from '../screens/OfferDetail';
import Chat from '../screens/Chat';
import Settings from '../screens/Settings';
import Profile from '../screens/Profile';
import OfferAdd from '../screens/OfferAdd';

export type RootStackParamList = {
  'auth/login': undefined;
  'auth/register': undefined;
  home: undefined;
  'offer/detail': { id: string };
  'offer/add': undefined;
  chat: { otherUid: string; offerId: string; offerTitle?: string; offerCoverUrl?: string };
  settings: undefined;
  profile: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

const CenterTitleBar = ({
  title,
  canGoBack,
  onBack,
  showLogout,
  onLogout,
  onOpenMessages,
  onOpenSettings,
  onOpenProfile
}: {
  title: string; canGoBack?: boolean; onBack?: () => void;
  showLogout?: boolean; onLogout?: () => void;
  onOpenMessages?: () => void; onOpenSettings?: () => void; onOpenProfile?: () => void;
}) => {
  const theme = useTheme();
  return (
    <Appbar.Header mode="center-aligned">
      {canGoBack ? <Appbar.BackAction onPress={onBack} /> : null}
      <Appbar.Content title={title} titleStyle={{ fontWeight: '700', color: theme.colors.primary }} />
      {onOpenMessages ? <Appbar.Action icon="message-outline" onPress={onOpenMessages} /> : null}
      {onOpenProfile ? <Appbar.Action icon="account-circle-outline" onPress={onOpenProfile} /> : null}
      {onOpenSettings ? <Appbar.Action icon="cog-outline" onPress={onOpenSettings} /> : null}
      {showLogout && onLogout ? <Appbar.Action icon="logout" onPress={onLogout} /> : null}
    </Appbar.Header>
  );
};

export default function RootNavigator() {
  const [user, setUser] = React.useState(auth().currentUser);

  React.useEffect(() => {
    const sub = auth().onAuthStateChanged(u => {
      setUser(u || null);
      loginOneSignal(u?.uid);
    });
    return () => sub();
  }, []);

  const loggedIn = !!user;

  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName={loggedIn ? 'home' : 'auth/login'}
        screenOptions={{ header: () => null }}
      >
        {!loggedIn ? (
          <>
            <Stack.Screen name="auth/login" component={Login} />
            <Stack.Screen name="auth/register" component={Register} />
          </>
        ) : (
          <>
            <Stack.Screen name="home" options={{}} children={(props) => (
              <>
                <CenterTitleBar
                  title="ShowYourSkill"
                  showLogout
                  onLogout={() => auth().signOut()}
                  onOpenMessages={() => props.navigation.navigate('chat', { otherUid: 'dummy' })}
                  onOpenSettings={() => props.navigation.navigate('settings')}
                  onOpenProfile={() => props.navigation.navigate('profile')}
                />
                <Home {...props} />
              </>
            )} />
            <Stack.Screen name="offer/detail" children={(props) => (
              <>
                <CenterTitleBar
                  title="Détail de l’offre"
                  canGoBack onBack={() => props.navigation.goBack()}
                  onOpenSettings={() => props.navigation.navigate('settings')}
                  onOpenProfile={() => props.navigation.navigate('profile')}
                />
                <OfferDetail {...props} />
              </>
            )} />
            <Stack.Screen name="chat" children={(props) => (
              <>
                <CenterTitleBar
                  title="Discussion"
                  canGoBack onBack={() => props.navigation.goBack()}
                />
                <Chat {...props} />
              </>
            )} />
            <Stack.Screen name="profile" children={(props) => (
              <>
                <CenterTitleBar
                  title="Mon profil"
                  canGoBack onBack={() => props.navigation.goBack()}
                  onOpenSettings={() => props.navigation.navigate('settings')}
                />
                <Profile  />
              </>
            )} />
            <Stack.Screen name="settings" children={(props) => (
              <>
                <CenterTitleBar
                  title="Paramètres"
                  canGoBack onBack={() => props.navigation.goBack()}
                />
                <Settings />
              </>
            )} />
<Stack.Screen name="offer/add" children={(props) => (
  <>
    <CenterTitleBar title="Publier une offre" canGoBack onBack={() => props.navigation.goBack()} />
    <OfferAdd {...props} />
  </>
)} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}