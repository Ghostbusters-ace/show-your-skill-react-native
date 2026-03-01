import React from 'react';
import { View, FlatList, RefreshControl } from 'react-native';
import { Searchbar, FAB, Text } from 'react-native-paper';
import firestore from '@react-native-firebase/firestore';
import { Offer } from '../types/Offer';
import OfferCard from '../components/OfferCard';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/RootNavigator';

type Props = NativeStackScreenProps<RootStackParamList, 'home'>;

export default function Home({ navigation }: Props) {
  const [query, setQuery] = React.useState('');
  const [allOffers, setAllOffers] = React.useState<Offer[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);

  // Abonnement Firestore (offers), tri desc par createdAt
  React.useEffect(() => {
    setLoading(true);
    const unsub = firestore()
      .collection('offers')
      .where('status', '==', 'approved')
      .orderBy('createdAt', 'desc')
      .limit(100)
      .onSnapshot(
        (snap) => {
          const list: Offer[] = snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
          setAllOffers(list);
          setLoading(false);
        },
        () => setLoading(false)
      );
    return () => unsub();
  }, []);

  // Filtre local simple (titre + desc + tags)
  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allOffers;
    return allOffers.filter((o) => {
      const inTitle = o.title?.toLowerCase().includes(q);
      const inDesc = o.description?.toLowerCase().includes(q);
      const inTags = (o.tags || []).some((t) => t.toLowerCase().includes(q));
      return inTitle || inDesc || inTags;
    });
  }, [query, allOffers]);

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 600);
  }, []);

  const renderItem = React.useCallback(
    ({ item }: { item: Offer }) => (
      <View style={{ flex: 1, padding: 6 }}>
        <OfferCard
          offer={item}
          onPress={() => navigation.navigate('offer/detail', { id: item.id })}
        />
      </View>
    ),
    [navigation]
  );

  return (
    <View style={{ flex: 1, paddingHorizontal: 10, paddingTop: 12 }}>
      {/* Barre de recherche */}
      <Searchbar
        placeholder="Rechercher une compétence, un mot-clé…"
        value={query}
        onChangeText={setQuery}
        style={{ marginHorizontal: 6, marginBottom: 10 }}
      />

      {/* Liste / Grille 2 colonnes */}
      {(!loading && filtered.length === 0) ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Text>Aucune offre pour le moment.</Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          numColumns={2}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={{ paddingBottom: 90 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        />
      )}

      {/* FAB pour publier une offre */}
      <FAB 
      icon="plus"
        onPress={() => navigation.navigate('offer/add')}
     style={{ position: 'absolute', right: 16, bottom: 16 }} />
    </View>
  );
}