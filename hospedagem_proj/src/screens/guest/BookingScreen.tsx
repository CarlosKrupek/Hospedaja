import React, { useEffect, useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import Input from '../../components/Input';
import DateField from '../../components/DateField';
import Button from '../../components/Button';
import Chip from '../../components/Chip';
import { Loading } from '../../components/Feedback';
import { useAuth, useUser } from '../../context/AuthContext';
import { getAccommodation } from '../../database/repositories/accommodationRepository';
import {
  calculateTotal,
  checkAvailability,
  createReservation,
  getReservation,
  updateReservation,
} from '../../database/repositories/reservationRepository';
import { processPayment } from '../../services/paymentService';
import { addDays, nightsBetween, todayISO } from '../../utils/dates';
import { formatCurrency, maskCard, maskExpiry } from '../../utils/formatters';
import { isValidCardNumber, isValidCvv, isValidExpiry, onlyDigits } from '../../utils/validators';
import { getErrorMessage } from '../../utils/errors';
import { getTier } from '../../utils/loyalty';
import type { RootScreenProps } from '../../navigation/types';
import type { Accommodation, CardData, FormErrors, PaymentMethod, PriceSummary } from '../../types';
import { useThemed } from '../../theme/ThemeContext';
import type { ThemeColors } from '../../theme/colors';

type Field = 'checkIn' | 'checkOut' | 'guests' | keyof CardData;

interface Stay extends PriceSummary {
  checkIn: string;
  checkOut: string;
  nights: number;
}

// RF3 (reservar), RF4 (alterar) e RF5 (pagamento)
export default function BookingScreen({ route, navigation }: RootScreenProps<'Booking'>) {
  const { shared, styles } = useThemed(createStyles);
  const { accommodationId, reservationId } = route.params;
  const isEdit = reservationId != null;
  const user = useUser();
  const { refreshUser } = useAuth();

  const [accommodation, setAccommodation] = useState<Accommodation | null>(null);
  const [checkIn, setCheckIn] = useState<string | null>(null);
  const [checkOut, setCheckOut] = useState<string | null>(null);
  const [guests, setGuests] = useState('1');
  const [method, setMethod] = useState<PaymentMethod>('card');
  const [card, setCard] = useState<CardData>({ number: '', name: '', expiry: '', cvv: '' });
  const [errors, setErrors] = useState<FormErrors<Field>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    navigation.setOptions({ title: isEdit ? 'Alterar reserva' : 'Nova reserva' });
    (async () => {
      try {
        const acc = await getAccommodation(accommodationId);
        if (!acc) throw new Error('Hospedagem não encontrada.');
        setAccommodation(acc);
        if (reservationId != null) {
          const r = await getReservation(reservationId);
          if (!r) throw new Error('Reserva não encontrada.');
          setCheckIn(r.check_in);
          setCheckOut(r.check_out);
          setGuests(String(r.guests));
        }
      } catch (error) {
        Alert.alert('Erro', getErrorMessage(error, 'Não foi possível carregar os dados da reserva.'));
        navigation.goBack();
      } finally {
        setLoading(false);
      }
    })();
  }, [accommodationId, reservationId, isEdit, navigation]);

  // Resumo de valores, recalculado quando as datas mudam
  const stay = useMemo<Stay | null>(() => {
    const ci = checkIn;
    const co = checkOut;
    if (!ci || !co || !accommodation) return null;
    const nights = nightsBetween(ci, co);
    if (nights <= 0) return null;
    return { checkIn: ci, checkOut: co, nights, ...calculateTotal(accommodation.price, nights, user.points) };
  }, [checkIn, checkOut, accommodation, user.points]);

  const tomorrow = addDays(todayISO(), 1);

  // Ao escolher o check-in, sugere o check-out para o dia seguinte (se ainda não houver um check-out válido)
  function handleCheckIn(iso: string) {
    setCheckIn(iso);
    if (!checkOut || checkOut <= iso || nightsBetween(iso, checkOut) > 30) {
      setCheckOut(addDays(iso, 1));
    }
  }

  const setCardField = (field: keyof CardData, mask?: (value: string) => string) => (value: string) =>
    setCard((c) => ({ ...c, [field]: mask ? mask(value) : value }));

  function validate(acc: Accommodation): boolean {
    const e: FormErrors<Field> = {};
    const ci = checkIn;
    const co = checkOut;

    if (!ci) e.checkIn = 'Escolha a data de check-in.';
    else if (ci <= todayISO()) e.checkIn = 'O check-in deve ser a partir de amanhã.';

    if (!co) e.checkOut = 'Escolha a data de check-out.';
    else if (ci && co <= ci) e.checkOut = 'O check-out deve ser depois do check-in.';
    else if (ci && nightsBetween(ci, co) > 30) e.checkOut = 'Máximo de 30 diárias por reserva.';

    const g = Number(guests);
    if (!Number.isInteger(g) || g < 1) e.guests = 'Informe ao menos 1 hóspede.';
    else if (g > acc.max_guests) e.guests = `Máximo de ${acc.max_guests} hóspede(s).`;

    if (!isEdit && method === 'card') {
      if (!isValidCardNumber(card.number)) e.number = 'Número de cartão inválido.';
      if (card.name.trim().length < 3) e.name = 'Informe o nome impresso no cartão.';
      if (!isValidExpiry(card.expiry)) e.expiry = 'Validade inválida ou vencida.';
      if (!isValidCvv(card.cvv)) e.cvv = 'CVV inválido.';
    }

    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit() {
    if (!accommodation || !validate(accommodation) || !stay) return;
    setSubmitting(true);
    try {
      const available = await checkAvailability(accommodation, stay.checkIn, stay.checkOut, reservationId);
      if (!available) throw new Error('Não há vagas para estas datas. Escolha outro período.');

      const data = {
        user,
        accommodation,
        checkIn: stay.checkIn,
        checkOut: stay.checkOut,
        guests: Number(guests),
      };

      if (reservationId != null) {
        await updateReservation({ ...data, reservationId });
        await refreshUser();
        Alert.alert('Reserva alterada', 'As novas datas foram salvas.');
        navigation.replace('Receipt', { reservationId });
      } else {
        const payment = await processPayment({ method, amount: stay.total, card });
        const newId = await createReservation({ ...data, payment });
        await refreshUser();
        navigation.replace('Receipt', { reservationId: newId });
      }
    } catch (error) {
      Alert.alert('Não foi possível concluir', getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading || !accommodation) return <Loading />;

  const buttonTitle = isEdit
    ? 'Salvar alterações'
    : `Pagar e reservar${stay ? ` · ${formatCurrency(stay.total)}` : ''}`;

  return (
    <KeyboardAvoidingView style={shared.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={shared.content} keyboardShouldPersistTaps="handled">
        <View style={shared.card}>
          <Text style={styles.title}>{accommodation.title}</Text>
          <Text style={shared.muted}>
            {accommodation.city}/{accommodation.state} · {formatCurrency(accommodation.price)}/noite
          </Text>
        </View>

        <Text style={shared.sectionTitle}>Datas e hóspedes</Text>
        <View style={shared.row}>
          <DateField
            label="Check-in"
            value={checkIn}
            onChange={handleCheckIn}
            minimumDate={tomorrow}
            maximumDate={addDays(todayISO(), 365)}
            error={errors.checkIn}
            style={styles.half}
          />
          <DateField
            label="Check-out"
            value={checkOut}
            onChange={setCheckOut}
            minimumDate={checkIn ? addDays(checkIn, 1) : addDays(tomorrow, 1)}
            maximumDate={checkIn ? addDays(checkIn, 30) : undefined}
            error={errors.checkOut}
            style={styles.half}
          />
        </View>
        <Input
          label="Hóspedes"
          value={guests}
          keyboardType="numeric"
          onChangeText={(v) => setGuests(onlyDigits(v))}
          error={errors.guests}
        />

        {!isEdit && (
          <>
            <Text style={shared.sectionTitle}>Pagamento</Text>
            <View style={shared.wrap}>
              <Chip label="Cartão de crédito" selected={method === 'card'} onPress={() => setMethod('card')} />
              <Chip label="Pix" selected={method === 'pix'} onPress={() => setMethod('pix')} />
            </View>
            {method === 'card' ? (
              <>
                <Input
                  label="Número do cartão"
                  placeholder="0000 0000 0000 0000"
                  keyboardType="numeric"
                  value={card.number}
                  onChangeText={setCardField('number', maskCard)}
                  error={errors.number}
                />
                <Input
                  label="Nome no cartão"
                  autoCapitalize="characters"
                  value={card.name}
                  onChangeText={setCardField('name')}
                  error={errors.name}
                />
                <View style={shared.row}>
                  <Input
                    label="Validade"
                    placeholder="MM/AA"
                    keyboardType="numeric"
                    style={styles.half}
                    value={card.expiry}
                    onChangeText={setCardField('expiry', maskExpiry)}
                    error={errors.expiry}
                  />
                  <Input
                    label="CVV"
                    keyboardType="numeric"
                    secureTextEntry
                    maxLength={4}
                    style={styles.half}
                    value={card.cvv}
                    onChangeText={setCardField('cvv', onlyDigits)}
                    error={errors.cvv}
                  />
                </View>
                <Text style={styles.hint}>
                  Teste: 4111 1111 1111 1111 (aprovado) · 4200 0000 0000 0000 (recusado)
                </Text>
              </>
            ) : (
              <Text style={shared.muted}>O código Pix é gerado e confirmado na hora (simulação).</Text>
            )}
          </>
        )}

        {stay && (
          <View style={[shared.card, styles.summary]}>
            <View style={shared.between}>
              <Text style={shared.text}>
                {stay.nights} noite(s) x {formatCurrency(accommodation.price)}
              </Text>
              <Text style={shared.text}>{formatCurrency(stay.subtotal)}</Text>
            </View>
            {stay.discount > 0 && (
              <View style={shared.between}>
                <Text style={styles.discount}>
                  Desconto fidelidade {getTier(user.points).name} ({stay.discountRate * 100}%)
                </Text>
                <Text style={styles.discount}>- {formatCurrency(stay.discount)}</Text>
              </View>
            )}
            <View style={[shared.between, styles.totalRow]}>
              <Text style={styles.total}>Total</Text>
              <Text style={styles.total}>{formatCurrency(stay.total)}</Text>
            </View>
          </View>
        )}

        <Button title={buttonTitle} onPress={handleSubmit} loading={submitting} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    title: { fontSize: 18, fontWeight: '700', color: colors.text },
    half: { flex: 1, marginHorizontal: 4 },
    hint: { color: colors.muted, fontSize: 12, marginBottom: 8 },
    summary: { marginTop: 12 },
    discount: { color: colors.success },
    totalRow: { marginTop: 8 },
    total: { fontSize: 18, fontWeight: '800', color: colors.highlight },
  });
