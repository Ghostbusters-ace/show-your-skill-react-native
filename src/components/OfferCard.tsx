import React from 'react';
import { Pressable, View, Image } from 'react-native';
import { Text, useTheme, Card } from 'react-native-paper';
import { Offer } from '../types/Offer';

type Props = {
  offer: Offer;
  onPress: () => void;
};

export default function OfferCard({ offer, onPress }: Props) {
  const theme = useTheme();
  const cover = offer.photoUrls?.[0];

  return (
    <Pressable onPress={onPress} style={{ flex: 1 }}>
      <Card mode="elevated">
        {/* Image 16:9 */}
        <View style={{ width: '100%', aspectRatio: 16 / 9, backgroundColor: '#EEE' }}>
          {cover ? (
            <Image source={{ uri: cover }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
          ) : null}
        </View>

        <View style={{ padding: 10 }}>
          <Text variant="titleSmall" numberOfLines={1}>{offer.title}</Text>
          <Text variant="bodySmall" numberOfLines={2} style={{ marginTop: 4 }}>
            {offer.description}
          </Text>
          {!!offer.tags?.length && (
            <Text variant="labelSmall" style={{ marginTop: 6, color: theme.colors.onSurface }}>
              {offer.tags.join(' • ')}
            </Text>
          )}
        </View>
      </Card>
    </Pressable>
  );
}