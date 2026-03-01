import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { TextInput, Button, Text, useTheme, ActivityIndicator } from 'react-native-paper';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/RootNavigator';
import { auth, firestore } from '../services/firebase';
import GradientTitle from '../components/GradientTitle';

type Props = NativeStackScreenProps<RootStackParamList, 'auth/register'>;

export default function Register({ navigation }: Props) {
  const theme = useTheme();
  const [displayName, setDisplayName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [showPwd, setShowPwd] = React.useState(false);

  const onSubmit = async () => {
    setError(null);
    if (!displayName.trim() || !email.trim() || password.length < 6) {
      setError('Nom, email ou mot de passe invalide');
      return;
    }
    try {
      setLoading(true);
      const cred = await auth().createUserWithEmailAndPassword(email.trim(), password);
      await cred.user.updateProfile({ displayName: displayName.trim() });
      // Crée un profil users/{uid} minimal
      await firestore().collection('users').doc(cred.user.uid).set({
        uid: cred.user.uid,
        displayName: displayName.trim(),
        email: cred.user.email ?? '',
        createdAt: new Date(),
        lastActive: new Date(),
      }, { merge: true });
      // après succès, on laissera RootNavigator te basculer sur "home"
    } catch (e: any) {
      setError(e?.message ?? "Erreur d’inscription");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, paddingHorizontal: 24, justifyContent: 'center' }}>
      <GradientTitle size="headline">ShowYourSkill</GradientTitle>

      <TextInput
        label="Nom d'affichage"
        value={displayName}
        onChangeText={setDisplayName}
        mode="outlined"
        style={{ marginBottom: 12 }}
      />
      <TextInput
        label="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        mode="outlined"
        style={{ marginBottom: 12 }}
      />
      <TextInput
        label="Mot de passe (>= 6)"
        value={password}
        onChangeText={setPassword}
        secureTextEntry={!showPwd}
        mode="outlined"
        right={<TextInput.Icon icon={showPwd ? 'eye-off' : 'eye'} onPress={() => setShowPwd(v => !v)} />}
        style={{ marginBottom: 8 }}
      />

      {error ? <Text style={{ color: theme.colors.error, marginBottom: 8 }}>{error}</Text> : null}

      <Button mode="contained" onPress={onSubmit} disabled={loading} style={{ marginTop: 8 }}>
        {loading ? <ActivityIndicator animating={true} color={theme.colors.onPrimary} /> : 'Créer le compte'}
      </Button>

      <TouchableOpacity onPress={() => navigation.navigate('auth/login')} style={{ marginTop: 12 }}>
        <Text style={{ textAlign: 'center' }}>J’ai déjà un compte</Text>
      </TouchableOpacity>
    </View>
  );
}