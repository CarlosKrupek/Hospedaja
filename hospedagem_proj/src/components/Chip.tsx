import React from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import { useThemed } from '../theme/ThemeContext';
import type { ThemeColors } from '../theme/colors';

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress: () => void;
}

export default function Chip({ label, selected = false, onPress }: ChipProps) {
  const { styles } = useThemed(createStyles);
  return (
    <TouchableOpacity style={[styles.chip, selected && styles.selected]} onPress={onPress}>
      <Text style={[styles.text, selected && styles.textSelected]}>{label}</Text>
    </TouchableOpacity>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    chip: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: colors.primary,
      marginRight: 8,
      marginBottom: 8,
      backgroundColor: colors.card,
    },
    selected: { backgroundColor: colors.primary },
    text: { color: colors.primary, fontWeight: '600' },
    textSelected: { color: colors.onPrimary },
  });
