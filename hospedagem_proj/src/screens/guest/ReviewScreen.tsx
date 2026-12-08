import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';

import Input from '../../components/Input';
import Button from '../../components/Button';
import RatingStars from '../../components/RatingStars';
import { Loading } from '../../components/Feedback';
import { useUser } from '../../context/AuthContext';
import { getReservation } from '../../database/repositories/reservationRepository';
import { createReview } from '../../database/repositories/reviewRepository';
import { getErrorMessage } from '../../utils/errors';
import type { RootScreenProps } from '../../navigation/types';
import type { FormErrors, Reservation } from '../../types';
import { useThemed } from '../../theme/ThemeContext';
import type { ThemeColors } from '../../theme/colors';

const LABELS = ['', 'Péssima', 'Ruim', 'Regular', 'Boa', 'Excelente'];

// RF9 - avaliar hospedagem
export default function ReviewScreen({ route, navigation }: RootScreenProps<'Review'>) {
  const { shared, styles } = useThemed(createStyles);
  const { reservationId } = route.params;
  const user = useUser();
  const [reservation, setReservation] = useState<Reservation | null>(null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [errors, setErrors] = useState<FormErrors<'rating' | 'comment'>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getReservation(reservationId)
      .then((data) => (data ? setReservation(data) : navigation.goBack()))
      .catch(() => navigation.goBack());
  }, [reservationId, navigation]);

  async function handleSave(current: Reservation) {
    const e: FormErrors<'rating' | 'comment'> = {};
    const text = comment.trim();
    if (rating < 1) e.rating = 'Escolha de 1 a 5 estrelas.';
    if (text.length > 0 && text.length < 10) e.comment = 'Escreva ao menos 10 caracteres ou deixe em branco.';
    setErrors(e);
    if (Object.keys(e).length) return;

    setSaving(true);
    try {
      await createReview({ userId: user.id, reservation: current, rating, comment: text });
      Alert.alert('Obrigado!', 'Sua avaliação foi publicada.');
      navigation.goBack();
    } catch (error) {
      Alert.alert('Não foi possível avaliar', getErrorMessage(error));
      setSaving(false);
    }
  }

  if (!reservation) return <Loading />;

  return (
    <ScrollView style={shared.screen} contentContainerStyle={shared.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>{reservation.accommodation_title}</Text>
      <Text style={shared.muted}>Como foi sua estadia?</Text>

      <View style={styles.stars}>
        <RatingStars value={rating} onChange={setRating} size={40} />
        <Text style={styles.ratingLabel}>{LABELS[rating]}</Text>
        {errors.rating ? <Text style={shared.error}>{errors.rating}</Text> : null}
      </View>

      <Input
        label="Comentário (opcional)"
        multiline
        maxLength={500}
        placeholder="Conte o que achou da hospedagem..."
        value={comment}
        onChangeText={setComment}
        error={errors.comment}
      />
      <Button title="Publicar avaliação" onPress={() => handleSave(reservation)} loading={saving} />
    </ScrollView>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    title: { fontSize: 20, fontWeight: '800', color: colors.text },
    stars: { alignItems: 'center', marginVertical: 20 },
    ratingLabel: { marginTop: 8, fontSize: 16, fontWeight: '600', color: colors.text, minHeight: 22 },
  });
