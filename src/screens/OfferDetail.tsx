import React from 'react';
import { View, Linking, Platform, Image } from 'react-native';
import MapView, { Marker, UrlTile } from 'react-native-maps';
import { ActivityIndicator, Button, Chip, Text, useTheme } from 'react-native-paper';
import auth from '@react-native-firebase/auth';
import { Offer } from '../types/Offer';
import { firestore } from '../services/firebase';

export default function OfferDetail({ route, navigation }: any) {
  const theme = useTheme();
  const offerId: string = route.params?.id;

  const [offer, setOffer] = React.useState<Offer | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [cityLabel, setCityLabel] = React.useState<string>('');

  React.useEffect(() => {
    setLoading(true);
    const unsub = firestore()
      .collection('offers')
      .doc(offerId)
      .onSnapshot(
        (snap) => {
          if (snap.exists()) {
            const data = { id: snap.id, ...(snap.data() as any) } as Offer;
            setOffer(data);
          } else {
            setOffer(null);
          }
          setLoading(false);
        },
        () => setLoading(false)
      );
    return () => unsub();
  }, [offerId]);

  React.useEffect(() => {
  if (!offer?.location) return;

  const { latitude, longitude } = offer.location;
  if (typeof latitude !== 'number' || typeof longitude !== 'number') return;

  let cancelled = false;
  const controller = new AbortController();

  (async () => {
    try {
      const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&addressdetails=1`;
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'ShowYourSkill/1.0 (+contact@showyourskill.com)', // Obligatoire pour Nominatim : https://operations.osmfoundation.org/policies/nominatim/
        },
        signal: controller.signal
      });
      const json = await res.json();
      if (cancelled) return;

      const a = json.address || {};
      const name =
        a.city || a.town || a.village || a.municipality || a.county || '';

      if (name) setCityLabel(name);
    } catch {
      // silencieux : si reverse échoue, on n'affiche rien
    }
  })();

  return () => {
    cancelled = true;
    controller.abort();
  };
  // Dépendances : 1 appel par offre (id) et si la position change
}, [offer?.id, offer?.location?.latitude, offer?.location?.longitude]);
 
  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator />
      </View>
    );
  }
  if (!offer) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 }}>
        <Text>Offre introuvable</Text>
      </View>
    );
  }

  const me = auth().currentUser?.uid;
  const isOwner = offer.ownerId === me;
  
  const cover = offer.photoUrls?.[0];
  const lat = offer.location?.latitude;
  const lng = offer.location?.longitude;

  const hasLocation =
  typeof lat === 'number' && !Number.isNaN(lat) &&
  typeof lng === 'number' && !Number.isNaN(lng);

  const openDirections = () => {
    if (!lat || !lng) return;
    // Android: geo: ; iOS: apple maps fallback si besoin
    const label = encodeURIComponent(offer.title || 'Destination');
    if (Platform.OS === 'ios') {
      const url = `http://maps.apple.com/?ll=${lat},${lng}&q=${label}`;
      Linking.openURL(url);
    } else {
      const url = `geo:${lat},${lng}?q=${lat},${lng}(${label})`;
      Linking.openURL(url);
    }
  };
  
  const onContactOwner = React.useCallback(() => {  
if (!isOwner) {
  navigation.navigate('chat', {
    otherUid: offer.ownerId,
    offerId: offer.id,
    offerTitle: offer.title,
    offerCoverUrl: offer.photoUrls?.[0] || undefined
  });
}
}, [isOwner, navigation, offer?.ownerId]);

const onEditOffer = React.useCallback(() => {
  navigation.navigate('offer/edit', { id: offer.id });
}, [navigation, offer?.id]);

  return (
    <View style={{ flex: 1, padding: 16 }}>
      
    {/* Image principale 16:9 */}
      <View style={{ width: '100%', aspectRatio: 16 / 9, borderRadius: 12, overflow: 'hidden', backgroundColor: '#EEE' }}>
        {cover ? (
          <Image source={{ uri: cover }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
        ) : (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <Text variant="labelSmall">Aperçu indisponible</Text>
          </View>
        )}
      </View>

    {/* Titre / Description / Tags */}
      <Text
        variant="headlineSmall"
        numberOfLines={2}
        style={{ marginTop: 16, fontWeight: '700' }}
      >
        {offer.title}
      </Text>

      <Text
        variant="bodyMedium"
        style={{ marginTop: 8 }}
      >
        {offer.description}
      </Text>

      {!!offer.tags?.length && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
          {offer.tags.map((t, i) => (
            <Chip key={`${t}-${i}`}>{t}</Chip>
          ))}
        </View>
      )}
      
      {!!cityLabel && (
  <Text variant="labelMedium" style={{ marginTop: 4, opacity: 0.7 }}>
    {cityLabel}
  </Text>
      )}
      
      {/* Carte OSM via UrlTile + attribution + Itinéraire */}
      {hasLocation ? (
        <View style={{ marginTop: 16 }}>
          <View style={{ borderRadius: 12, overflow: 'hidden' }}>
            <MapView
              style={{ width: '100%', height: 220 }}
              initialRegion={{ latitude: lat, longitude: lng, latitudeDelta: 0.01, longitudeDelta: 0.01 }}
            >
              <UrlTile
                // OSM officiel – policy: attribution visible, cache, UA, etc.
                urlTemplate={'https://tile.openstreetmap.org/{z}/{x}/{y}.png'}
                maximumZ={19}
                flipY={false}
              />
              <Marker coordinate={{ latitude: lat, longitude: lng }} title={offer.title} />
            </MapView>

            {/* Attribution OSM (obligatoire) */}
            <View style={{ position: 'absolute', right: 8, bottom: 6, backgroundColor: '#ffffffcc', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 }}>
              <Text variant="labelSmall">© OpenStreetMap contributors</Text>
            </View>
          </View>

          <Button style={{ marginTop: 12 }} mode="contained" onPress={openDirections}>
            Itinéraire
          </Button>
        </View>
      ) : null}

      <View style={{ flex: 1 }} />

      
    <View style={{ flexDirection: 'row', gap: 12 }}>
        <Button
          mode="contained"
          style={{ flex: 1 }}
          disabled={isOwner}
          onPress={onContactOwner}
          accessibilityLabel={isOwner ? "Contacter (désactivé : c'est votre annonce)" : "Contacter"}
        >
          Contacter
        </Button>

        {isOwner ? (
          <Button
            mode="outlined"
            style={{ flex: 1 }}
            onPress={onEditOffer}
          >
            Modifier
          </Button>
        ) : null}
      </View>

      {/* petite info si propriétaire */}
      {isOwner ? (
        <Text variant="labelSmall" style={{ marginTop: 8, color: theme.colors.onSurface }}>
          Ceci est votre annonce.
        </Text>
      ) : null}
    </View>
  );
}