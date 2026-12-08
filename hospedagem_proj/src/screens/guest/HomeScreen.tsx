import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type ListRenderItem,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import AccommodationCard from '../../components/AccommodationCard';
import Input from '../../components/Input';
import Button from '../../components/Button';
import Chip from '../../components/Chip';
import { EmptyState, ErrorMessage, Loading } from '../../components/Feedback';
import { useUser } from '../../context/AuthContext';
import { searchAccommodations } from '../../database/repositories/accommodationRepository';
import { getRecommendations } from '../../services/recommendationService';
import { getCurrentLocation } from '../../services/locationService';
import { addRecentSearch, getRecentSearches } from '../../services/storageService';
import { distanceKm } from '../../utils/geo';
import { getErrorMessage } from '../../utils/errors';
import type { RootNavigation } from '../../navigation/types';
import type { AccommodationListItem } from '../../types';
import { useThemed } from '../../theme/ThemeContext';
import type { ThemeColors } from '../../theme/colors';

type Mode = 'all' | 'search' | 'nearby';

const TITLES: Record<Mode, string> = {
  all: 'Todas as hospedagens',
  search: 'Resultados da busca',
  nearby: 'Mais perto de você',
};

export default function HomeScreen() {
  const { colors, shared, styles } = useThemed(createStyles);
  const navigation = useNavigation<RootNavigation>();
  const user = useUser();
  const [term, setTerm] = useState('');
  const [results, setResults] = useState<AccommodationListItem[]>([]);
  const [recommended, setRecommended] = useState<AccommodationListItem[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const [mode, setMode] = useState<Mode>('all');
  const [loading, setLoading] = useState(true);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // RF2 - busca por localização (cidade/estado)
  const runSearch = useCallback(async (text: string) => {
    setLoading(true);
    setError(null);
    try {
      const clean = text.trim();
      setResults(await searchAccommodations(clean));
      setMode(clean ? 'search' : 'all');
      if (clean) setRecent(await addRecentSearch(clean));
    } catch {
      setError('Não foi possível carregar as hospedagens.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    runSearch('');
  }, [runSearch]);

  // Recarrega recomendações sempre que a tela ganha foco
  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([getRecommendations(user.id), getRecentSearches()])
        .then(([recs, saved]) => {
          if (active) {
            setRecommended(recs);
            setRecent(saved);
          }
        })
        .catch(() => undefined);
      return () => {
        active = false;
      };
    }, [user.id])
  );

  // RF2 + GPS - hospedagens ordenadas pela distância
  async function handleNearby() {
    setLocating(true);
    try {
      const coords = await getCurrentLocation();
      const all = await searchAccommodations('');
      const sorted = all
        .map((a) => ({ ...a, distance: distanceKm(coords, a) }))
        .sort((a, b) => a.distance - b.distance);
      setResults(sorted);
      setMode('nearby');
      setTerm('');
    } catch (e) {
      Alert.alert('Localização', getErrorMessage(e));
    } finally {
      setLocating(false);
    }
  }

  function selectRecent(value: string) {
    setTerm(value);
    runSearch(value);
  }

  function clearSearch() {
    setTerm('');
    runSearch('');
  }

  const openDetail = useCallback(
    (item: AccommodationListItem) => navigation.navigate('AccommodationDetail', { id: item.id }),
    [navigation]
  );

  const renderItem: ListRenderItem<AccommodationListItem> = useCallback(
    ({ item }) => <AccommodationCard item={item} onPress={openDetail} />,
    [openDetail]
  );

  const renderRecommended: ListRenderItem<AccommodationListItem> = useCallback(
    ({ item }) => <AccommodationCard item={item} onPress={openDetail} compact />,
    [openDetail]
  );

  // Cabeçalho passado como elemento (não como função) para o TextInput não perder o foco
  const header = (
    <View>
      <Text style={styles.greeting}>Olá, {user.name.split(' ')[0]}! Para onde vamos?</Text>
      <Input
        placeholder="Cidade, estado ou nome da hospedagem"
        value={term}
        onChangeText={setTerm}
        onSubmitEditing={() => runSearch(term)}
        returnKeyType="search"
      />
      <View style={shared.row}>
        <Button title="Buscar" onPress={() => runSearch(term)} style={styles.flexButton} />
        <Button
          title="Perto de mim"
          variant="secondary"
          onPress={handleNearby}
          loading={locating}
          style={styles.flexButton}
        />
      </View>

      {recent.length > 0 && (
        <View style={[shared.wrap, styles.recent]}>
          {recent.map((r) => (
            <Chip key={r} label={r} onPress={() => selectRecent(r)} />
          ))}
        </View>
      )}

      {recommended.length > 0 && (
        <>
          <Text style={shared.sectionTitle}>Recomendados para você</Text>
          <FlatList
            data={recommended}
            horizontal
            keyExtractor={(item) => `rec-${item.id}`}
            renderItem={renderRecommended}
            showsHorizontalScrollIndicator={false}
          />
        </>
      )}

      <View style={shared.between}>
        <Text style={shared.sectionTitle}>{TITLES[mode]}</Text>
        {mode !== 'all' && (
          <TouchableOpacity onPress={clearSearch}>
            <Ionicons name="close-circle" size={22} color={colors.muted} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  let empty = (
    <EmptyState icon="search-outline" title="Nenhuma hospedagem encontrada" message="Tente outra cidade." />
  );
  if (loading) empty = <Loading />;
  else if (error) empty = <ErrorMessage message={error} onRetry={() => runSearch(term)} />;

  return (
    <FlatList
      style={shared.screen}
      contentContainerStyle={shared.content}
      data={loading || error ? [] : results}
      keyExtractor={(item) => String(item.id)}
      renderItem={renderItem}
      ListHeaderComponent={header}
      ListEmptyComponent={empty}
      keyboardShouldPersistTaps="handled"
      initialNumToRender={5}
      maxToRenderPerBatch={6}
      windowSize={7}
      removeClippedSubviews
    />
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    greeting: { fontSize: 20, fontWeight: '700', color: colors.text, marginBottom: 12 },
    flexButton: { flex: 1, marginHorizontal: 4 },
    recent: { marginTop: 8 },
  });
