import React, { useCallback, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import Button from '../../components/Button';
import RatingStars from '../../components/RatingStars';
import { ErrorMessage, Loading } from '../../components/Feedback';
import { useUser } from '../../context/AuthContext';
import { getAccommodation } from '../../database/repositories/accommodationRepository';
import { listReviews } from '../../database/repositories/reviewRepository';
import { getWeather } from '../../services/weatherService';
import { formatCurrency } from '../../utils/formatters';
import { formatDateBR } from '../../utils/dates';
import { getErrorMessage } from '../../utils/errors';
import type { RootScreenProps } from '../../navigation/types';
import type { Accommodation, Review, Weather } from '../../types';
import { useThemed } from '../../theme/ThemeContext';
import type { ThemeColors } from '../../theme/colors';

export default function AccommodationDetailScreen({ route, navigation }: RootScreenProps<'AccommodationDetail'>) {
  const { colors, isDark, shared, styles } = useThemed(createStyles);
  const { id } = route.params;
  const user = useUser();
  const [item, setItem] = useState<Accommodation | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [weather, setWeather] = useState<Weather | null>(null);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [acc, revs] = await Promise.all([getAccommodation(id), listReviews(id)]);
      if (!acc) throw new Error('Hospedagem não encontrada.');
      setItem(acc);
      setReviews(revs);
      navigation.setOptions({ title: acc.title });

      setWeatherError(null);
      getWeather(acc.latitude, acc.longitude)
        .then(setWeather)
        .catch((e: unknown) => setWeatherError(getErrorMessage(e)));
    } catch (e) {
      setError(getErrorMessage(e, 'Erro ao carregar a hospedagem.'));
    } finally {
      setLoading(false);
    }
  }, [id, navigation]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  if (error) return <ErrorMessage message={error} onRetry={load} />;
  if (loading && !item) return <Loading />;
  if (!item) return null;

  const region = {
    latitude: item.latitude,
    longitude: item.longitude,
    latitudeDelta: 0.03,
    longitudeDelta: 0.03,
  };

  return (
    <ScrollView style={shared.screen}>
      {item.photo_uri ? <Image source={{ uri: item.photo_uri }} style={styles.image} /> : null}

      <View style={shared.content}>
        <Text style={styles.title}>{item.title}</Text>
        <Text style={shared.muted}>
          {item.type} · {item.address}, {item.city}/{item.state}
        </Text>
        <View style={[shared.row, styles.ratingRow]}>
          <RatingStars value={item.rating} />
          <Text style={[shared.muted, styles.ratingText]}>
            {item.review_count ? `${item.rating} (${item.review_count} avaliações)` : 'Sem avaliações'}
          </Text>
        </View>
        <Text style={styles.price}>
          {formatCurrency(item.price)} <Text style={shared.muted}>por noite</Text>
        </Text>
        <Text style={styles.description}>{item.description}</Text>
        <Text style={shared.muted}>
          Até {item.max_guests} hóspede(s) · {item.rooms_available} unidade(s) disponível(is)
        </Text>

        {user.role === 'guest' && (
          <Button
            title={item.rooms_available > 0 ? 'Reservar agora' : 'Sem disponibilidade'}
            disabled={item.rooms_available === 0}
            onPress={() => navigation.navigate('Booking', { accommodationId: item.id })}
            style={styles.bookButton}
          />
        )}

        <Text style={shared.sectionTitle}>Clima no destino</Text>
        <View style={shared.card}>
          {weather ? (
            <>
              <View style={shared.row}>
                <Ionicons name="partly-sunny-outline" size={28} color={colors.accent} />
                <Text style={styles.temp}>{weather.temperature}°C</Text>
                <Text style={shared.muted}>{weather.description}</Text>
              </View>
              <View style={[shared.between, styles.days]}>
                {weather.days.map((d) => (
                  <View key={d.date} style={styles.day}>
                    <Text style={shared.muted}>{formatDateBR(d.date).slice(0, 5)}</Text>
                    <Text style={styles.dayTemp}>
                      {d.min}° / {d.max}°
                    </Text>
                  </View>
                ))}
              </View>
            </>
          ) : weatherError ? (
            <Text style={shared.muted}>Previsão indisponível: {weatherError}</Text>
          ) : (
            <Text style={shared.muted}>Carregando previsão...</Text>
          )}
        </View>

        <Text style={shared.sectionTitle}>Localização</Text>
        <MapView
          style={styles.map}
          userInterfaceStyle={isDark ? 'dark' : 'light'}
          initialRegion={region} scrollEnabled={false}>
          <Marker coordinate={{ latitude: item.latitude, longitude: item.longitude }} title={item.title} />
        </MapView>

        <Text style={shared.sectionTitle}>Avaliações</Text>
        {reviews.length === 0 ? (
          <Text style={shared.muted}>Ainda não há avaliações.</Text>
        ) : (
          reviews.map((r) => (
            <View key={r.id} style={shared.card}>
              <View style={shared.between}>
                <Text style={styles.reviewer}>{r.user_name}</Text>
                <RatingStars value={r.rating} size={14} />
              </View>
              {r.comment ? <Text style={styles.comment}>{r.comment}</Text> : null}
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    image: { width: '100%', height: 240 },
    title: { fontSize: 24, fontWeight: '800', color: colors.text },
    ratingRow: { marginVertical: 8 },
    ratingText: { marginLeft: 6 },
    price: { fontSize: 20, fontWeight: '700', color: colors.highlight, marginVertical: 4 },
    description: { color: colors.text, marginVertical: 10, lineHeight: 21 },
    bookButton: { marginTop: 16 },
    temp: { fontSize: 24, fontWeight: '700', marginHorizontal: 10, color: colors.text },
    days: { marginTop: 10 },
    day: { alignItems: 'center' },
    dayTemp: { fontWeight: '600', color: colors.text },
    map: { height: 180, borderRadius: 14, marginBottom: 8 },
    reviewer: { fontWeight: '700', color: colors.text },
    comment: { marginTop: 6, color: colors.text },
  });
