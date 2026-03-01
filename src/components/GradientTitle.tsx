import React from 'react';
import { Text, useTheme } from 'react-native-paper';
import MaskedView from '@react-native-masked-view/masked-view';
import LinearGradient from 'react-native-linear-gradient';
import { View } from 'react-native';

type Props = {
  children: string;
  size?: 'display' | 'headline' | 'title';
};

export default function GradientTitle({ children, size = 'headline' }: Props) {
  const theme = useTheme();
  const variant =
    size === 'display'  ? 'displaySmall'
  : size === 'headline' ? 'headlineLarge'
  :                       'titleLarge';

  const start = theme.colors.primary;
  const end   = theme.colors.secondary;

  return (
    <MaskedView maskElement={
      <Text variant={variant} style={{ fontWeight: '800', textAlign: 'center' }}>
        {children}
      </Text>
    }>
      <LinearGradient
        colors={[start, end]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
      >
        {/* même visibilité que le masque */}
        <View>
          <Text variant={variant} style={{ opacity: 0, fontWeight: '800' }}>
            {children}
          </Text>
        </View>
      </LinearGradient>
    </MaskedView>
  );
}