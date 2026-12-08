import React, { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import { ErrorMessage, Loading, type IconName } from '../../components/Feedback';
import { getIndicators } from '../../database/repositories/adminRepository';
import { formatCurrency } from '../../utils/formatters';
import type { Indicators } from '../../types';
import { useThemed } from '../../theme/ThemeContext';
import type { ThemeColors } from '../../theme/colors';

interface StatCardProps {
  icon: IconName;
  label: string;
  value: string | number;
}

function StatCard({ icon, label, value }: StatCardProps) {
  const { colors, shared, styles } = useThemed(createStyles);
  return (
    <View style={styles.stat}>
      <Ionicons name={icon} size={22} color={colors.primary} />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={shared.label}>{label}</Text>
    </View>
  );
}

// RF12 - administrador monitora indicadores do negócio
export default function DashboardScreen() {
  const { shared, styles } = useThemed(createStyles);
  const [data, setData] = useState<Indicators | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await getIndicators());
    } catch {
      setError('Não foi possível carregar os indicadores.');
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  if (error) return <ErrorMessage message={error} onRetry={load} />;
  if (!data) return <Loading />;

  return (
    <ScrollView
      style={shared.screen}
      contentContainerStyle={shared.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            load();
          }}
        />
      }
    >
      <Text style={shared.sectionTitle}>Financeiro</Text>
      <View style={styles.grid}>
        <StatCard icon="cash-outline" label="Receita confirmada" value={formatCurrency(data.revenue)} />
        <StatCard icon="receipt-outline" label="Ticket médio" value={formatCurrency(data.averageTicket)} />
      </View>

      <Text style={shared.sectionTitle}>Operação</Text>
      <View style={styles.grid}>
        <StatCard icon="calendar-outline" label="Reservas" value={data.reservations} />
        <StatCard
          icon="close-circle-outline"
          label="Taxa de cancelamento"
          value={`${(data.cancelRate * 100).toFixed(1)}%`}
        />
        <StatCard
          icon="business-outline"
          label="Hospedagens ativas"
          value={`${data.activeAccommodations}/${data.accommodations}`}
        />
        <StatCard icon="star-outline" label={`Nota média (${data.reviews})`} value={data.averageRating || '-'} />
      </View>

      <Text style={shared.sectionTitle}>Usuários</Text>
      <View style={styles.grid}>
        <StatCard icon="people-outline" label="Turistas" value={data.guests} />
        <StatCard icon="key-outline" label="Proprietários" value={data.owners} />
      </View>

      <Text style={shared.sectionTitle}>Destinos mais reservados</Text>
      <View style={shared.card}>
        {data.topCities.length === 0 ? (
          <Text style={shared.muted}>Ainda não há reservas.</Text>
        ) : (
          data.topCities.map((c, i) => (
            <View key={`${c.city}-${c.state}`} style={[shared.between, styles.cityRow]}>
              <Text style={styles.cityName}>
                {i + 1}. {c.city}/{c.state}
              </Text>
              <Text style={styles.cityTotal}>{c.total}</Text>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
    stat: {
      width: '48%',
      backgroundColor: colors.card,
      borderRadius: 14,
      padding: 14,
      marginBottom: 12,
      elevation: 1,
      shadowColor: '#000',
      shadowOpacity: 0.06,
      shadowRadius: 4,
      shadowOffset: { width: 0, height: 1 },
    },
    statValue: { fontSize: 20, fontWeight: '800', color: colors.text, marginVertical: 4 },
    cityRow: { paddingVertical: 6 },
    cityName: { color: colors.text },
    cityTotal: { fontWeight: '700', color: colors.highlight },
  });
