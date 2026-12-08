import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { IconName } from './Feedback';
import { useThemed } from '../theme/ThemeContext';
import type { ThemeColors } from '../theme/colors';

interface RatingStarsProps {
  value?: number;
  onChange?: (value: number) => void; // se informado, as estrelas ficam clicáveis
  size?: number;
}

export default function RatingStars({ value = 0, onChange, size = 18 }: RatingStarsProps) {
  const { colors, styles } = useThemed(createStyles);
  return (
    <View style={styles.row}>
      {[1, 2, 3, 4, 5].map((n) => {
        const name: IconName = value >= n ? 'star' : value >= n - 0.5 ? 'star-half' : 'star-outline';
        const star = <Ionicons name={name} size={size} color={colors.accent} />;
        return onChange ? (
          <TouchableOpacity key={n} onPress={() => onChange(n)} style={styles.touch}>
            {star}
          </TouchableOpacity>
        ) : (
          <View key={n}>{star}</View>
        );
      })}
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center' },
    touch: { padding: 4 },
  });
