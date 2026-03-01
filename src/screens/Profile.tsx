import React from 'react';
import { View, Image, Alert } from 'react-native';
import { Button, Text, TextInput, ActivityIndicator, useTheme } from 'react-native-paper';
import { launchImageLibrary } from 'react-native-image-picker';
import auth from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';
import { uploadToCloudinary } from '../services/cloudinary';

export default function Profile() {
  const theme = useTheme();
  const me = auth().currentUser!;
  const [user, setUser] = React.useState<AppUser>({
    uid: me.uid,
    displayName: me.displayName ?? '',
    email: me.email ?? '',
    photoUrl: me.photoURL ?? null
  });
  const [saving, setSaving] = React.useState(false);

  // Charger users/{uid} et hydrater (displayName/photoUrl) si dispo
  React.useEffect(() => {
    const unsub = firestore().collection('users').doc(me.uid).onSnapshot(snap => {
      if (snap.exists()) {
        const d = snap.data() as any;
        setUser(prev => ({
          ...prev,
          displayName: d.displayName ?? prev.displayName,
          photoUrl: d.photoUrl ?? prev.photoUrl
        }));
      }
    });
    return () => unsub();
  }, [me.uid]);

  const onPickAvatar = async () => {
    const res = await launchImageLibrary({ mediaType: 'photo', selectionLimit: 1, quality: 0.9 });
    if (res.didCancel) return;
    const a = res.assets?.[0];
    if (!a?.uri) return;

    try {
      setSaving(true);
      // Upload Cloudinary dans un dossier dédié
      const up = await uploadToCloudinary(
        { uri: a.uri, type: a.type ?? 'image/jpeg', fileName: a.fileName ?? 'avatar.jpg' },
        `users/${me.uid}/avatar`
      );

      // Met à jour profil Firebase Auth + Firestore
      await me.updateProfile({ photoURL: up.url });
      await firestore().collection('users').doc(me.uid).set({ photoUrl: up.url }, { merge: true });

      setUser(prev => ({ ...prev, photoUrl: up.url }));
    } catch (e: any) {
      Alert.alert('Erreur', e?.message ?? 'Échec du changement de photo');
    } finally {
      setSaving(false);
    }
  };

  const onSaveDisplayName = async () => {
    const dn = (user.displayName ?? '').trim();
    if (!dn) return;
    try {
      setSaving(true);
      await me.updateProfile({ displayName: dn });
      await firestore().collection('users').doc(me.uid).set({ displayName: dn }, { merge: true });
      Alert.alert('OK', 'Nom mis à jour');
    } catch (e: any) {
      Alert.alert('Erreur', e?.message ?? 'Échec de la mise à jour');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={{ flex: 1, padding: 16 }}>
      <Text variant="titleLarge" style={{ marginBottom: 16, color: theme.colors.primary, fontWeight: '700' }}>
        Mon profil
      </Text>

      {/* Avatar */}
      <View style={{ alignItems: 'center', marginBottom: 16 }}>
        <View style={{ width: 120, height: 120, borderRadius: 60, overflow: 'hidden', backgroundColor: '#EEE' }}>
          {user.photoUrl ? (
            <Image source={{ uri: user.photoUrl }} style={{ width: '100%', height: '100%' }} />
          ) : null}
        </View>
        <Button style={{ marginTop: 12 }} mode="outlined" onPress={onPickAvatar} disabled={saving}>
          Changer la photo
        </Button>
      </View>

      {/* Email (read only) */}
      <TextInput
        label="Email"
        value={user.email ?? ''}
        mode="outlined"
        editable={false}
        style={{ marginBottom: 12 }}
      />

      {/* Nom d’affichage */}
      <TextInput
        label="Nom d'affichage"
        value={user.displayName ?? ''}
        onChangeText={(v) => setUser(prev => ({ ...prev, displayName: v }))}
        mode="outlined"
        style={{ marginBottom: 12 }}
      />

      <Button mode="contained" onPress={onSaveDisplayName} disabled={saving}>
        {saving ? <ActivityIndicator color={theme.colors.onPrimary} /> : 'Enregistrer'}
      </Button>
    </View>
  );
}