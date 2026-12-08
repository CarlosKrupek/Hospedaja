import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import Button from '../../components/Button';
import { ErrorMessage, Loading } from '../../components/Feedback';
import { getReservation } from '../../database/repositories/reservationRepository';
import { formatDateBR } from '../../utils/dates';
import { formatCurrency } from '../../utils/formatters';
import type { RootScreenProps } from '../../navigation/types';
import type { Reservation } from '../../types';
import { useThemed } from '../../theme/ThemeContext';
import type { ThemeColors } from '../../theme/colors';

function paymentLabel(r: Reservation): string {
  return `${r.payment_method}${r.card_last4 ? ` final ${r.card_last4}` : ''}`;
}

function buildReceiptText(r: Reservation): string {
  return [
    'COMPROVANTE DE RESERVA - HospedaJá',
    `Código: ${r.receipt_code}`,
    `Hospedagem: ${r.accommodation_title}`,
    `Endereço: ${r.address}, ${r.city}/${r.state}`,
    `Check-in: ${formatDateBR(r.check_in)}  Check-out: ${formatDateBR(r.check_out)}`,
    `Noites: ${r.nights}  Hóspedes: ${r.guests}`,
    `Pagamento: ${paymentLabel(r)}`,
    `Transação: ${r.transaction_id ?? '-'}`,
    `Total: ${formatCurrency(r.total)}`,
    `Situação: ${r.status.toUpperCase()}`,
  ].join('\n');
}

// RF11 - comprovante eletrônico
export default function ReceiptScreen({ route, navigation }: RootScreenProps<'Receipt'>) {
  const { colors, shared, styles } = useThemed(createStyles);
  const { reservationId } = route.params;
  const [reservation, setReservation] = useState<Reservation | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getReservation(reservationId)
      .then((data) => (data ? setReservation(data) : setError('Reserva não encontrada.')))
      .catch(() => setError('Erro ao carregar o comprovante.'));
  }, [reservationId]);

  async function handleShare(r: Reservation) {
    try {
      await Share.share({ message: buildReceiptText(r) });
    } catch {
      Alert.alert('Erro', 'Não foi possível compartilhar o comprovante.');
    }
  }

  if (error) return <ErrorMessage message={error} />;
  if (!reservation) return <Loading />;

  const r = reservation;
  const cancelled = r.status === 'cancelada';
  const rows: [string, string][] = [
    ['Código', r.receipt_code],
    ['Hospedagem', r.accommodation_title],
    ['Endereço', `${r.address}, ${r.city}/${r.state}`],
    ['Check-in', formatDateBR(r.check_in)],
    ['Check-out', formatDateBR(r.check_out)],
    ['Noites / hóspedes', `${r.nights} / ${r.guests}`],
    ['Pagamento', paymentLabel(r)],
    ['Transação', r.transaction_id ?? '-'],
    ['Pontos ganhos', cancelled ? 'Estornados' : `${r.points_earned} pts`],
  ];

  return (
    <ScrollView style={shared.screen} contentContainerStyle={shared.content}>
      <View style={styles.header}>
        <Ionicons
          name={cancelled ? 'close-circle' : 'checkmark-circle'}
          size={64}
          color={cancelled ? colors.danger : colors.success}
        />
        <Text style={styles.status}>{cancelled ? 'Reserva cancelada' : 'Reserva confirmada!'}</Text>
      </View>

      <View style={shared.card}>
        {rows.map(([label, value]) => (
          <View key={label} style={styles.row}>
            <Text style={shared.label}>{label}</Text>
            <Text style={styles.value}>{value}</Text>
          </View>
        ))}
        <View style={[shared.between, styles.totalRow]}>
          <Text style={styles.total}>Total pago</Text>
          <Text style={styles.total}>{formatCurrency(r.total)}</Text>
        </View>
      </View>

      <Button title="Compartilhar comprovante" onPress={() => handleShare(r)} />
      <Button
        title="Ver minhas reservas"
        variant="secondary"
        onPress={() => navigation.navigate('Main', { screen: 'Reservas' })}
      />
    </ScrollView>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    header: { alignItems: 'center', marginVertical: 16 },
    status: { fontSize: 22, fontWeight: '800', color: colors.text, marginTop: 8 },
    row: { marginBottom: 10 },
    value: { fontSize: 15, color: colors.text, fontWeight: '600' },
    totalRow: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10, marginTop: 4 },
    total: { fontSize: 18, fontWeight: '800', color: colors.highlight },
  });
