import React from 'react';
import { Platform, PermissionsAndroid, View, Linking } from 'react-native';
import { Text, Switch, List, Divider, Button, useTheme } from 'react-native-paper';
import auth from '@react-native-firebase/auth';
import { useThemeStore } from '../stores/ThemeProvider';
import OneSignal from 'react-native-onesignal';

export default function Settings() {
  const theme = useTheme();
  const { dark, setDark } = useThemeStore();
  const [notifGranted, setNotifGranted] = React.useState<boolean | null>(null);
  const [busy, setBusy] = React.useState(false);

  // Android 13+ : permission POST_NOTIFICATIONS
  const requestAndroidNotif = async () => {
    if (Platform.OS !== 'android') return true;
    if (Platform.Version < 33) return true; // pas nécessaire < 13
    const res = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
    );
    return res === PermissionsAndroid.RESULTS.GRANTED;
  };

  const requestNotifications = async () => {
    try {
      setBusy(true);
      if (Platform.OS === 'android') {
        const ok = await requestAndroidNotif();
        setNotifGranted(ok);
      } else {
        // iOS (et Android via OneSignal) : prompt système
        const ok = await OneSignal.Notifications.requestPermission(true);
        setNotifGranted(!!ok);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <List.Section>
        <List.Subheader>Apparence</List.Subheader>
        <List.Item
          title="Mode sombre"
          right={() => (
            <Switch value={dark} onValueChange={setDark} />
          )}
        />
      </List.Section>

      <Divider />

      <List.Section>
        <List.Subheader>Notifications</List.Subheader>

        <List.Item
          title="Autoriser les notifications"
          description={
            notifGranted === null
              ? "Statut: inconnu"
              : notifGranted
              ? "Statut: autorisées"
              : "Statut: refusées"
          }
          right={() => (
            <Button
              mode="outlined"
              loading={busy}
              onPress={requestNotifications}
            >
              Demander
            </Button>
          )}
        />

        <List.Item
          title="Ouvrir les réglages système"
          description="Gérer la permission directement dans l’OS"
          right={() => (
            <Button mode="text" onPress={() => Linking.openSettings()}>
              Ouvrir
            </Button>
          )}
        />
      </List.Section>

      <Divider />

      <List.Section>
        <List.Subheader>Compte</List.Subheader>
        <List.Item
          title="Déconnexion"
          right={() => (
            <Button mode="contained" onPress={() => auth().signOut()}>
              Se déconnecter
            </Button>
          )}
        />
      </List.Section>
    </View>
  );
}