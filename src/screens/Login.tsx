import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { TextInput, Button, Text, useTheme, ActivityIndicator } from 'react-native-paper';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/RootNavigator';
import { auth } from '../services/firebase';
import GradientTitle from '../components/GradientTitle';

type Props = NativeStackScreenProps<RootStackParamList, 'auth/login'>;

export default function Login({ navigation }: Props) {
  const theme = useTheme();
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [showPwd, setShowPwd] = React.useState(false);

  const onSubmit = async () => {
    setError(null);
    if (!email.trim() || password.length < 6) {
      setError("Email invalide ou mot de passe < 6 caractères");
      return;
    }
    try {
      setLoading(true);
      await auth().signInWithEmailAndPassword(email.trim(), password);
    } catch (e: any) {
      setError(e?.message ?? "Erreur de connexion");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, paddingHorizontal: 24, justifyContent: 'center' }}>
      <GradientTitle size="headline">ShowYourSkill</GradientTitle>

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
        label="Mot de passe"
        value={password}
        onChangeText={setPassword}
        secureTextEntry={!showPwd}
        mode="outlined"
        right={<TextInput.Icon icon={showPwd ? 'eye-off' : 'eye'} onPress={() => setShowPwd(v => !v)} />}
        style={{ marginBottom: 8 }}
      />

      {error ? (
        <Text style={{ color: theme.colors.error, marginBottom: 8 }}>{error}</Text>
      ) : null}

      <Button mode="contained" onPress={onSubmit} disabled={loading} style={{ marginTop: 8 }}>
        {loading ? <ActivityIndicator animating={true} color={theme.colors.onPrimary} /> : 'Se connecter'}
      </Button>

      <TouchableOpacity onPress={() => navigation.navigate('auth/register')} style={{ marginTop: 12 }}>
        <Text style={{ textAlign: 'center' }}>Créer un compte</Text>
      </TouchableOpacity>
    </View>
  );
}