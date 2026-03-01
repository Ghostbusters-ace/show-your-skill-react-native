import OneSignal from 'react-native-onesignal';
import Config from 'react-native-config';

export function initOneSignal() {
  OneSignal.initialize(Config.ONESIGNAL_APP_ID);
  OneSignal.Notifications.requestPermission(true);
}

export function loginOneSignal(uid?: string | null) {
  if (uid) OneSignal.login(uid);
  else OneSignal.logout();
}