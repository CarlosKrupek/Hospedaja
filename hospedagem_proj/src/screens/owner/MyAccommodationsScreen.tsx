import React, { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type ListRenderItem,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import Button from '../../components/Button';
import { EmptyState, ErrorMessage, Loading } from '../../components/Feedback';
import { useUser } from '../../context/AuthContext';
import { listByOwner, setActive } from '../../database/repositories/accommodationRepository';
import { formatCurrency } from '../../utils/formatters';
import type { RootNavigation } from '../../navigation/types';
import type { Accommodation } from '../../types';
import { useThemed } from '../../theme/ThemeContext';
import type { ThemeColors } from '../../theme/colors';

export default function MyAccommodationsScreen() {
  const { colors, shared, styles } = useThemed(createStyles);
  const navigation = useNavigation<RootNavigation>();
  const user = useUser();
  const [items, setItems] = useState<Accommodation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setItems(await listByOwner(user.id));
    } catch {
      setError('Não foi possível carregar suas hospedagens.');
    } finally {
      setLoading(false);
    }
  }, [user.id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  // RF7 - pausar/reativar a disponibilidade
  const toggleActive = useCallback(
    async (item: Accommodation) => {
      try {
        await setActive(item.id, user.id, !item.active);
        load();
      } catch {
        Alert.alert('Erro', 'Não foi possível alterar o status.');
      }
    },
    [user.id, load]
  );

  const renderItem: ListRenderItem<Accommodation> = useCallback(
    ({ item }) => (
      <View style={[shared.card, !item.active && styles.inactive]}>
        <View style={shared.row}>
          {item.photo_uri ? (
            <Image source={{ uri: item.photo_uri }} style={styles.thumb} />
          ) : (
            <View style={[styles.thumb, styles.placeholder]}>
              <Ionicons name="image-outline" size={24} color={colors.muted} />
            </View>
          )}
          <View style={styles.info}>
            <Text style={styles.title} numberOfLines={1}>
              {item.title}
            </Text>
            <Text style={shared.muted}>
              {item.city}/{item.state}
            </Text>
            <Text style={styles.price}>
              {formatCurrency(item.price)}/noite · {item.rooms_available} vaga(s)
            </Text>
            <Text style={item.active ? styles.statusOn : styles.statusOff}>
              {item.active ? 'Ativa' : 'Pausada'}
            </Text>
          </View>
        </View>
        <View style={shared.row}>
          <Button
            title="Editar"
            variant="secondary"
            style={styles.action}
            onPress={() => navigation.navigate('AccommodationForm', { id: item.id })}
          />
          <Button
            title={item.active ? 'Pausar' : 'Reativar'}
            variant="secondary"
            style={styles.action}
            onPress={() => toggleActive(item)}
          />
        </View>
      </View>
    ),
    [navigation, toggleActive]
  );

  if (loading) return <Loading />;
  if (error) return <ErrorMessage message={error} onRetry={load} />;

  return (
    <View style={shared.screen}>
      <FlatList
        data={items}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderItem}
        contentContainerStyle={[shared.content, styles.listPadding, items.length === 0 && shared.grow]}
        ListEmptyComponent={
          <EmptyState
            icon="business-outline"
            title="Nenhuma hospedagem cadastrada"
            message="Toque no + para anunciar a primeira."
          />
        }
      />
      <TouchableOpacity style={styles.fab} onPress={() => navigation.navigate('AccommodationForm')}>
        <Ionicons name="add" size={32} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    inactive: { opacity: 0.6 },
    thumb: { width: 80, height: 80, borderRadius: 10, marginRight: 12 },
    placeholder: { backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
    info: { flex: 1 },
    title: { fontSize: 16, fontWeight: '700', color: colors.text },
    price: { color: colors.highlight, fontWeight: '600', marginTop: 2 },
    statusOn: { color: colors.success, fontWeight: '600' },
    statusOff: { color: colors.danger, fontWeight: '600' },
    action: { flex: 1, marginHorizontal: 4, paddingVertical: 8 },
    listPadding: { paddingBottom: 100 },
    fab: {
      position: 'absolute',
      right: 20,
      bottom: 24,
      width: 60,
      height: 60,
      borderRadius: 30,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
      elevation: 5,
    },
  });
