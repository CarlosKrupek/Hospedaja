import React, { memo } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import RatingStars from './RatingStars';
import { formatCurrency } from '../utils/formatters';
import type { AccommodationListItem } from '../types';
import { useThemed } from '../theme/ThemeContext';
import type { ThemeColors } from '../theme/colors';

interface AccommodationCardProps {
  item: AccommodationListItem;
  onPress: (item: AccommodationListItem) => void;
  compact?: boolean;
}

// memo evita re-renderizar cards que não mudaram (lista performática)
function AccommodationCard({ item, onPress, compact = false }: AccommodationCardProps) {
  const { colors, styles } = useThemed(createStyles);
  const imageStyle = compact ? styles.imageCompact : styles.image;
  return (
    <TouchableOpacity
      style={[styles.card, compact && styles.compact]}
      onPress={() => onPress(item)}
      activeOpacity={0.85}
    >
      {item.photo_uri ? (
        <Image source={{ uri: item.photo_uri }} style={imageStyle} />
      ) : (
        <View style={[imageStyle, styles.placeholder]}>
          <Ionicons name="image-outline" size={32} color={colors.muted} />
        </View>
      )}
      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
        <Text style={styles.city} numberOfLines={1}>
          {item.type} · {item.city}/{item.state}
          {item.distance != null ? ` · ${item.distance.toFixed(0)} km` : ''}
        </Text>
        {item.reason ? <Text style={styles.reason} numberOfLines={1}>{item.reason}</Text> : null}
        <View style={styles.footer}>
          <RatingStars value={item.rating} size={14} />
          <Text style={styles.price}>
            {formatCurrency(item.price)}
            <Text style={styles.night}>/noite</Text>
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default memo(AccommodationCard);

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.card,
      borderRadius: 14,
      marginBottom: 14,
      overflow: 'hidden',
      elevation: 2,
      shadowColor: '#000',
      shadowOpacity: 0.08,
      shadowRadius: 6,
      shadowOffset: { width: 0, height: 2 },
    },
    compact: { width: 240, marginRight: 12 },
    image: { width: '100%', height: 170 },
    imageCompact: { width: '100%', height: 120 },
    placeholder: { backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
    body: { padding: 12 },
    title: { fontSize: 16, fontWeight: '700', color: colors.text },
    city: { color: colors.muted, marginTop: 2 },
    reason: { color: colors.primary, marginTop: 4, fontSize: 12, fontWeight: '600' },
    footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
    price: { fontWeight: '700', color: colors.highlight, fontSize: 15 },
    night: { fontWeight: '400', color: colors.muted, fontSize: 12 },
  });
