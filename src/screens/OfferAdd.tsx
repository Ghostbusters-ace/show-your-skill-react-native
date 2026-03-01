import React from 'react';
import { View, ScrollView, Image, Alert, Platform, PermissionsAndroid } from 'react-native';
import {
  TextInput, Button, Text, Chip, useTheme,
  ActivityIndicator, IconButton, HelperText
} from 'react-native-paper';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/RootNavigator';
import { launchImageLibrary, ImageLibraryOptions, Asset } from 'react-native-image-picker';
import auth from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';
import { uploadToCloudinary } from '../services/cloudinary';
import Geolocation from 'react-native-geolocation-service';
import MapView, { Marker, UrlTile } from 'react-native-maps';


type Props = NativeStackScreenProps<RootStackParamList, 'offer/add'>;

export default function OfferAdd({ navigation }: Props) {
  const theme = useTheme();

  const [title, setTitle] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [tagsText, setTagsText] = React.useState('');
  const [tags, setTags] = React.useState<string[]>([]);
  const [assets, setAssets] = React.useState<Asset[]>([]);

  const [city, setCity] = React.useState('');
  const [loc, setLoc] = React.useState<{ latitude: number; longitude: number } | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);


  React.useEffect(() => {
    const arr = tagsText
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
    setTags(arr);
  }, [tagsText]);

  
    // ---- Géocodage ville -> lat/lng (Nominatim) ----
  const geocodeCity = React.useCallback(async () => {
    const q = city.trim();
    if (!q) return;
    try {
      // Respect Nominatim : User-Agent explicite et usage raisonnable
      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(q)}&addressdetails=1&limit=1`;
      const res = await fetch(url, {
        headers: { 'User-Agent': 'ShowYourSkill/1.0 (+contact@tondomaine.tld)' }
      });
      const arr = await res.json();
      if (!Array.isArray(arr) || arr.length === 0) {
        Alert.alert('Ville introuvable', 'Essaie un autre nom (ex: “Montpellier, France”).');
        return;
      }
      const item = arr[0];
      const latitude = parseFloat(item.lat);
      const longitude = parseFloat(item.lon);
      setLoc({ latitude, longitude });

      
    // On récupère la “meilleure” ville si dispo
      const a = item.address || {};
      const normalized = a.city || a.town || a.village || a.municipality || a.county || q;
      setCity(normalized);
    } catch (e: any) {
      Alert.alert('Erreur', e?.message ?? 'Géocodage indisponible');
    }
  }, [city]);

  
// ---- Reverse: ma position -> ville ----
  const useMyLocation = React.useCallback(async () => {
    try {
      if (Platform.OS === 'android') {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
        );
        if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
          Alert.alert('Permission refusée', 'Active la localisation pour continuer.');
          return;
        }
      }
      Geolocation.getCurrentPosition(async (pos) => {
        const { latitude, longitude } = pos.coords;
        setLoc({ latitude, longitude });

        try {
          const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&addressdetails=1`;
          const res = await fetch(url, {
            headers: { 'User-Agent': 'ShowYourSkill/1.0 (+contact@tondomaine.tld)' }
          });
          const json = await res.json();
          const a = json.address || {};
          const normalized = a.city || a.town || a.village || a.municipality || a.county || '';
          if (normalized) setCity(normalized);
        } catch {
          // si reverse échoue, on garde juste le point
        }
      }, (err: { message: any; }) => {
        Alert.alert('Localisation indisponible', err?.message ?? 'Réessaie plus tard.');
      }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 });
    } catch (e: any) {
      Alert.alert('Erreur', e?.message ?? 'Localisation indisponible');
    }
  }, []);


  const pickImages = async () => {
    const opt: ImageLibraryOptions = {
      mediaType: 'photo',
      selectionLimit: 2  // max 3
      //quality: 0.85,      // compression côté client
    };
    const res = await launchImageLibrary(opt);
    if (res.didCancel) return;
    if (res.errorMessage) {
      Alert.alert('Erreur', res.errorMessage);
      return;
    }
    setAssets(res.assets ?? []);
  };

  const removeImageAt = (index: number) => {
    setAssets(prev => prev.filter((_, i) => i !== index));
  };

  const onSubmit = async () => {
    setError(null);
    const me = auth().currentUser;
    if (!me) {
      setError('Vous devez être connecté pour publier.');
      return;
    }
    if (!title.trim() || !description.trim()) {
      setError('Titre et description sont requis.');
      return;
    }

    setSubmitting(true);
    try {
      // 1) Upload Cloudinary
      const files = (assets || [])
        .map(a => a.uri)
        .filter((u: string | undefined): u is string => !!u);

      const uploads = await Promise.all(files.map((uri, idx) =>
        uploadToCloudinary({ uri, type: 'image/jpeg', fileName: `photo_${idx}.jpg` }, `users/${me.uid}/offers`)
      ));

      // 2) URLs (et public_ids pour suppression ultérieure)
      const photoUrls = uploads.map(u => u.url);
      const publicIds = uploads.map(u => u.public_id);

      // 3) Ecriture Firestore
      const data = {
        ownerId: me.uid,
        title: title.trim(),
        description: description.trim(),
        tags,
        photoUrls,
        publicIds, // utile pour delete plus tard
        city: city || null,
        location: loc ? { latitude: loc.latitude, longitude: loc.longitude } : null,
        status: 'pending' as const,
        createdAt: firestore.FieldValue.serverTimestamp(),
      };

      await firestore().collection('offers').add(data);

      navigation.navigate('home');
    } catch (e: any) {
      setError(e?.message ?? 'Erreur lors de la création de l’offre');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <Text variant="titleLarge" style={{ marginBottom: 16, color: theme.colors.primary, fontWeight: '700' }}>
        Nouvelle offre
      </Text>

      <TextInput
        label="Titre" mode="outlined"
        value={title} onChangeText={setTitle}
        style={{ marginBottom: 12 }}
      />
      <TextInput
        label="Description" mode="outlined"
        value={description} onChangeText={setDescription}
        multiline numberOfLines={5}
        style={{ marginBottom: 12 }}
      />
      <TextInput
        label="Tags (séparés par des virgules)" mode="outlined"
        value={tagsText} onChangeText={setTagsText}
        placeholder="ex: bricolage, jardinage"
        style={{ marginBottom: 8 }}
      />
      {!!tags.length && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
          {tags.map((t, i) => (
            <Chip key={`${t}-${i}`} onClose={() => setTags(prev => prev.filter((_, idx) => idx !== i))}>
              {t}
            </Chip>
          ))}
        </View>
      )}

      {/* Aperçu des images */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 8 }}>
        {assets.map((a, i) => (
          <View key={`${a.fileName}-${i}`} style={{ position: 'relative' }}>
            <Image
              source={{ uri: a.uri }}
              style={{ width: 110, height: 70, borderRadius: 8, backgroundColor: '#EEE' }}
              resizeMode="cover"
            />
            <IconButton
              icon="close" size={18}
              style={{ position: 'absolute', top: -10, right: -10, backgroundColor: '#00000066' }}
              iconColor="#fff"
              onPress={() => removeImageAt(i)}
            />
          </View>
        ))}
      </View>

      <Button mode="outlined" onPress={pickImages} style={{ marginBottom: 16 }} icon="image-multiple-outline">
        Ajouter des photos (max 2)
      </Button>

        {/* -- Ville / Ma position -- */}
      <Text variant="titleMedium" style={{ marginTop: 8 }}>Localisation</Text>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
        <TextInput
          style={{ flex: 1 }}
          mode="outlined"
          label="Ville"
          value={city}
          onChangeText={setCity}
          placeholder="ex: Montpellier"
        />
        <Button mode="outlined" onPress={geocodeCity}>Localiser</Button>
      </View>

      <Button style={{ marginTop: 8 }} mode="text" onPress={useMyLocation} icon="crosshairs-gps">
        Utiliser ma position
      </Button>
      
      {/* Carte OSM (affichage uniquement) */}
      {loc && (
        <View style={{ borderRadius: 12, overflow: 'hidden', marginTop: 12 }}>
          <MapView
            style={{ width: '100%', height: 220 }}
            initialRegion={{ latitude: loc.latitude, longitude: loc.longitude, latitudeDelta: 0.02, longitudeDelta: 0.02 }}
            mapType={Platform.OS === 'android' ? 'none' : 'standard'} // masque Google sous Android
          >
            <UrlTile
              urlTemplate={'https://tile.openstreetmap.org/{z}/{x}/{y}.png'}
              maximumZ={19}
              flipY={false}
            />
            <Marker coordinate={loc} />
          </MapView>
          <View style={{ position: 'absolute', right: 8, bottom: 6, backgroundColor: '#ffffffcc', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 }}>
            <Text variant="labelSmall">© OpenStreetMap contributors</Text>
          </View>
        </View>
      )}

      {error ? <HelperText type="error" visible>{error}</HelperText> : null}

      <Button mode="contained" onPress={onSubmit} disabled={submitting}>
        {submitting ? <ActivityIndicator animating color={theme.colors.onPrimary} /> : 'Publier'}
      </Button>
    </ScrollView>
  );
}