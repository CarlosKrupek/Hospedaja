import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  RefreshControl,
  SectionList,
  StyleSheet,
  Text,
  View,
  type SectionListData,
  type SectionListRenderItem,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';

import Button from '../../components/Button';
import { EmptyState, ErrorMessage, Loading } from '../../components/Feedback';
import { useAuth, useUser } from '../../context/AuthContext';
import { cancelReservation, listByUser } from '../../database/repositories/reservationRepository';
import { formatDateBR, todayISO } from '../../utils/dates';
import { formatCurrency } from '../../utils/formatters';
import { getErrorMessage } from '../../utils/errors';
import type { RootNavigation } from '../../navigation/types';
import type { Reservation } from '../../types';
import { useThemed } from '../../theme/ThemeContext';
import type { ThemeColors } from '../../theme/colors';

type SectionKey = 'upcoming' | 'finished' | 'cancelled';

interface ReservationSection {
  key: SectionKey;
  title: string;
}

// Lista de reservas agrupada por situação (SectionList)
export default function MyReservationsScreen() {
  const { shared, styles } = useThemed(createStyles);
  const navigation = useNavigation<RootNavigation>();
  const user = useUser();
  const { refreshUser } = useAuth();
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setReservations(await listByUser(user.id));
    } catch {
      setError('Não foi possível carregar suas reservas.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user.id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const sections = useMemo(() => {
    const today = todayISO();
    const groups: Record<SectionKey, Reservation[]> = { upcoming: [], finished: [], cancelled: [] };
    reservations.forEach((r) => {
      if (r.status === 'cancelada') groups.cancelled.push(r);
      else if (r.check_out <= today) groups.finished.push(r);
      else groups.upcoming.push(r);
    });
    const all: SectionListData<Reservation, ReservationSection>[] = [
      { key: 'upcoming', title: 'Próximas viagens', data: groups.upcoming },
      { key: 'finished', title: 'Concluídas', data: groups.finished },
      { key: 'cancelled', title: 'Canceladas', data: groups.cancelled },
    ];
    return all.filter((s) => s.data.length > 0);
  }, [reservations]);

  const confirmCancel = useCallback(
    (reservation: Reservation) => {
      Alert.alert(
        'Cancelar reserva',
        `Cancelar a reserva em ${reservation.accommodation_title}? Os ${reservation.points_earned} pontos ganhos serão estornados.`,
        [
          { text: 'Voltar', style: 'cancel' },
          {
            text: 'Cancelar reserva',
            style: 'destructive',
            onPress: async () => {
              try {
                await cancelReservation(reservation.id, user.id);
                await refreshUser();
                load();
              } catch (e) {
                Alert.alert('Erro', getErrorMessage(e));
              }
            },
          },
        ]
      );
    },
    [user.id, refreshUser, load]
  );

  const renderItem: SectionListRenderItem<Reservation, ReservationSection> = useCallback(
    ({ item, section }) => {
      const canEdit = section.key === 'upcoming' && item.check_in > todayISO();
      const canReview = section.key === 'finished' && !item.reviewed;
      return (
        <View style={shared.card}>
          <Text style={styles.title}>{item.accommodation_title}</Text>
          <Text style={shared.muted}>
            {item.city}/{item.state}
          </Text>
          <Text style={styles.dates}>
            {formatDateBR(item.check_in)} → {formatDateBR(item.check_out)} · {item.nights} noite(s) ·{' '}
            {item.guests} hóspede(s)
          </Text>
          <Text style={styles.total}>{formatCurrency(item.total)}</Text>
          <View style={styles.actions}>
            <Button
              title="Comprovante"
              variant="secondary"
              style={styles.action}
              onPress={() => navigation.navigate('Receipt', { reservationId: item.id })}
            />
            {canEdit && (
              <Button
                title="Alterar"
                variant="secondary"
                style={styles.action}
                onPress={() =>
                  navigation.navigate('Booking', {
                    accommodationId: item.accommodation_id,
                    reservationId: item.id,
                  })
                }
              />
            )}
            {canEdit && (
              <Button title="Cancelar" variant="danger" style={styles.action} onPress={() => confirmCancel(item)} />
            )}
            {canReview && (
              <Button
                title="Avaliar"
                style={styles.action}
                onPress={() => navigation.navigate('Review', { reservationId: item.id })}
              />
            )}
          </View>
        </View>
      );
    },
    [navigation, confirmCancel]
  );

  if (loading) return <Loading />;
  if (error) return <ErrorMessage message={error} onRetry={load} />;

  return (
    <SectionList
      style={shared.screen}
      contentContainerStyle={[shared.content, sections.length === 0 && shared.grow]}
      sections={sections}
      keyExtractor={(item) => String(item.id)}
      renderItem={renderItem}
      renderSectionHeader={({ section }) => (
        <Text style={shared.sectionTitle}>
          {section.title} ({section.data.length})
        </Text>
      )}
      stickySectionHeadersEnabled={false}
      ListEmptyComponent={
        <EmptyState
          icon="calendar-outline"
          title="Nenhuma reserva ainda"
          message="Explore destinos e faça sua primeira reserva!"
        />
      }
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            load();
          }}
        />
      }
      initialNumToRender={6}
    />
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    title: { fontSize: 16, fontWeight: '700', color: colors.text },
    dates: { marginTop: 6, color: colors.text },
    total: { marginTop: 4, fontWeight: '700', color: colors.highlight },
    actions: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 },
    action: { paddingVertical: 8, paddingHorizontal: 12, marginRight: 8 },
  });
