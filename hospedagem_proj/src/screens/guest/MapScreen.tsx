import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, type Region } from 'react-native-maps';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { searchAccommodations } from '../../database/repositories/accommodationRepository';
import { getCurrentLocation } from '../../services/locationService';
import { formatCurrency } from '../../utils/formatters';
import { getErrorMessage } from '../../utils/errors';
import type { RootNavigation } from '../../navigation/types';
import type { Accommodation } from '../../types';
import { useThemed } from '../../theme/ThemeContext';
import type { ThemeColors } from '../../theme/colors';

const BRAZIL: Region = { latitude: -15.78, longitude: -47.93, latitudeDelta: 30, longitudeDelta: 30 };

// Mapa com todas as hospedagens + posição do usuário (GPS)
export default function MapScreen() {
  const { colors, isDark, styles } = useThemed(createStyles);
  const navigation = useNavigation<RootNavigation>();
  const mapRef = useRef<MapView>(null);
  const [items, setItems] = useState<Accommodation[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      searchAccommodations('')
        .then(setItems)
        .catch(() => setMessage('Erro ao carregar hospedagens.'));
    }, [])
  );

  useEffect(() => {
    getCurrentLocation()
      .then((coords) => {
        mapRef.current?.animateToRegion({ ...coords, latitudeDelta: 6, longitudeDelta: 6 }, 800);
      })
      .catch((e: unknown) => setMessage(getErrorMessage(e)));
  }, []);

  return (
    <View style={styles.flex}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        userInterfaceStyle={isDark ? 'dark' : 'light'} initialRegion={BRAZIL} showsUserLocation>
        {items.map((a) => (
          <Marker
            key={a.id}
            coordinate={{ latitude: a.latitude, longitude: a.longitude }}
            title={a.title}
            description={`${formatCurrency(a.price)}/noite · toque para ver`}
            pinColor={colors.primary}
            onCalloutPress={() => navigation.navigate('AccommodationDetail', { id: a.id })}
          />
        ))}
      </MapView>
      {message ? (
        <View style={styles.banner}>
          <Text style={styles.bannerText}>{message}</Text>
        </View>
      ) : null}
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    banner: {
      position: 'absolute',
      top: 12,
      left: 12,
      right: 12,
      backgroundColor: colors.card,
      padding: 10,
      borderRadius: 10,
      elevation: 3,
    },
    bannerText: { color: colors.text, textAlign: 'center' },
  });
