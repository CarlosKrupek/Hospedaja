import React from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { useThemed } from '../theme/ThemeContext';
import type { ThemeColors } from '../theme/colors';

interface InputProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  error?: string | null;
  style?: StyleProp<ViewStyle>; // estilo do container
}

export default function Input({ label, error, style, multiline, ...props }: InputProps) {
  const { colors, isDark, styles } = useThemed(createStyles);
  return (
    <View style={[styles.container, style]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TextInput
        style={[styles.input, multiline && styles.multiline, !!error && styles.inputError]}
        placeholderTextColor={colors.muted}
        multiline={multiline}
        keyboardAppearance={isDark ? 'dark' : 'light'}
        {...props}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    container: { marginBottom: 12 },
    label: { fontWeight: '600', color: colors.text, marginBottom: 6 },
    input: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 10,
      paddingHorizontal: 14,
      paddingVertical: 12,
      fontSize: 16,
      color: colors.text,
    },
    multiline: { minHeight: 90, textAlignVertical: 'top' },
    inputError: { borderColor: colors.danger },
    error: { color: colors.danger, marginTop: 4, fontSize: 13 },
  });
