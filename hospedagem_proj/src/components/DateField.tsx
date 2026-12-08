import React, { useState } from 'react';
import {
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import Button from './Button';
import { formatDateBR, fromISODate, toISODate } from '../utils/dates';
import { useThemed } from '../theme/ThemeContext';
import type { ThemeColors } from '../theme/colors';

interface DateFieldProps {
  label: string;
  value: string | null; 
  onChange: (iso: string) => void;
  minimumDate?: string;
  maximumDate?: string;
  error?: string | null;
  placeholder?: string;
  style?: StyleProp<ViewStyle>;
}

export default function DateField({
  label,
  value,
  onChange,
  minimumDate,
  maximumDate,
  error,
  placeholder = 'Selecionar',
  style,
}: DateFieldProps) {
  const { colors, isDark, styles } = useThemed(createStyles);
  const [open, setOpen] = useState(false);
  const [tempDate, setTempDate] = useState<Date>(new Date());

  const min = minimumDate ? fromISODate(minimumDate) : undefined;
  const max = maximumDate ? fromISODate(maximumDate) : undefined;
  // Data que aparece selecionada ao abrir: a atual, ou a mínima permitida
  const initial = value ? fromISODate(value) : min ?? new Date();

  function openPicker() {
    setTempDate(initial);
    setOpen(true);
  }

  // Android: o diálogo fecha sozinho; event.type diz se o usuário confirmou ("set") ou cancelou
  function handleAndroidChange(event: DateTimePickerEvent, date?: Date) {
    setOpen(false);
    if (event.type === 'set' && date) onChange(toISODate(date));
  }

  function confirmIos() {
    onChange(toISODate(tempDate));
    setOpen(false);
  }

  return (
    <View style={[styles.container, style]}>
      <Text style={styles.label}>{label}</Text>
      <TouchableOpacity
        style={[styles.field, !!error && styles.fieldError]}
        onPress={openPicker}
        activeOpacity={0.7}
      >
        <Ionicons name="calendar-outline" size={20} color={colors.primary} />
        <Text style={value ? styles.value : styles.placeholder}>
          {value ? formatDateBR(value) : placeholder}
        </Text>
      </TouchableOpacity>
      {error ? <Text style={styles.error}>{error}</Text> : null}

      {Platform.OS === 'android' && open && (
        <DateTimePicker
          value={initial}
          mode="date"
          display="calendar"
          minimumDate={min}
          maximumDate={max}
          onChange={handleAndroidChange}
        />
      )}

      {Platform.OS === 'ios' && (
        <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
          <View style={styles.backdrop}>
            <View style={styles.sheet}>
              <Text style={styles.sheetTitle}>{label}</Text>
              <DateTimePicker
                value={tempDate}
                mode="date"
                display="inline"
                locale="pt-BR"
                themeVariant={isDark ? 'dark' : 'light'}
                accentColor={colors.primary}
                minimumDate={min}
                maximumDate={max}
                onChange={(_event: DateTimePickerEvent, date?: Date) => {
                  if (date) setTempDate(date);
                }}
              />
              <View style={styles.actions}>
                <Button title="Cancelar" variant="secondary" onPress={() => setOpen(false)} style={styles.action} />
                <Button title="Confirmar" onPress={confirmIos} style={styles.action} />
              </View>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    container: { marginBottom: 12 },
    label: { fontWeight: '600', color: colors.text, marginBottom: 6 },
    field: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 10,
      paddingHorizontal: 14,
      paddingVertical: 13,
    },
    fieldError: { borderColor: colors.danger },
    value: { fontSize: 16, color: colors.text },
    placeholder: { fontSize: 16, color: colors.muted },
    error: { color: colors.danger, marginTop: 4, fontSize: 13 },
    backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 16 },
    sheet: { backgroundColor: colors.card, borderRadius: 16, padding: 16 },
    sheetTitle: { fontSize: 18, fontWeight: '700', color: colors.text, marginBottom: 8 },
    actions: { flexDirection: 'row', marginTop: 8 },
    action: { flex: 1, marginHorizontal: 4 },
  });
