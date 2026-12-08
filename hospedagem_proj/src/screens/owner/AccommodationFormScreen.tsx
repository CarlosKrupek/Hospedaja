import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';

import Input from '../../components/Input';
import Button from '../../components/Button';
import Chip from '../../components/Chip';
import CameraCapture from '../../components/CameraCapture';
import { Loading } from '../../components/Feedback';
import { useUser } from '../../context/AuthContext';
import {
  createAccommodation,
  getAccommodation,
  updateAccommodation,
} from '../../database/repositories/accommodationRepository';
import { getAddressByCep } from '../../services/viaCepService';
import { geocodeAddress, getCurrentLocation } from '../../services/locationService';
import { maskCep } from '../../utils/formatters';
import { isPositiveNumber, isValidCep, onlyDigits } from '../../utils/validators';
import { getErrorMessage } from '../../utils/errors';
import type { RootScreenProps } from '../../navigation/types';
import type { Accommodation, AccommodationInput, AccommodationType, Coordinates, FormErrors } from '../../types';
import { useThemed } from '../../theme/ThemeContext';
import type { ThemeColors } from '../../theme/colors';

const TYPES: AccommodationType[] = ['Hotel', 'Pousada', 'Chalé', 'Hostel'];

type TextField = Exclude<keyof AccommodationInput, 'type' | 'photo_uri' | 'latitude' | 'longitude'>;
type Field = TextField | 'location';

const EMPTY: AccommodationInput = {
  title: '',
  description: '',
  type: 'Pousada',
  cep: '',
  address: '',
  city: '',
  state: '',
  price: '',
  rooms_available: '1',
  max_guests: '2',
  photo_uri: null,
  latitude: null,
  longitude: null,
};

// Converte o registro do banco para os campos do formulário
function toForm(a: Accommodation): AccommodationInput {
  return {
    title: a.title,
    description: a.description,
    type: a.type,
    cep: a.cep ?? '',
    address: a.address,
    city: a.city,
    state: a.state,
    price: String(a.price),
    rooms_available: String(a.rooms_available),
    max_guests: String(a.max_guests),
    photo_uri: a.photo_uri,
    latitude: a.latitude,
    longitude: a.longitude,
  };
}

// RF6 (cadastrar) e RF7 (atualizar preço e disponibilidade)
export default function AccommodationFormScreen({ route, navigation }: RootScreenProps<'AccommodationForm'>) {
  const { colors, isDark, shared, styles } = useThemed(createStyles);
  const id = route.params?.id;
  const user = useUser();
  const [form, setForm] = useState<AccommodationInput>(EMPTY);
  const [errors, setErrors] = useState<FormErrors<Field>>({});
  const [loading, setLoading] = useState(id != null);
  const [saving, setSaving] = useState(false);
  const [loadingCep, setLoadingCep] = useState(false);
  const [locating, setLocating] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);

  useEffect(() => {
    navigation.setOptions({ title: id != null ? 'Editar hospedagem' : 'Nova hospedagem' });
    if (id == null) return;
    getAccommodation(id)
      .then((a) => {
        if (!a || a.owner_id !== user.id) throw new Error('Hospedagem não encontrada.');
        setForm(toForm(a));
      })
      .catch((e: unknown) => {
        Alert.alert('Erro', getErrorMessage(e));
        navigation.goBack();
      })
      .finally(() => setLoading(false));
  }, [id, navigation, user.id]);

  const setField = (field: TextField) => (value: string) => setForm((f) => ({ ...f, [field]: value }));
  const setCoords = (coords: Coordinates) => setForm((f) => ({ ...f, ...coords }));

  // API externa ViaCEP + conversão do endereço em coordenadas
  async function handleCep() {
    if (!isValidCep(form.cep)) {
      setErrors((e) => ({ ...e, cep: 'Informe um CEP com 8 dígitos.' }));
      return;
    }
    setLoadingCep(true);
    try {
      const data = await getAddressByCep(form.cep);
      const address = data.street
        ? `${data.street}${data.neighborhood ? ` - ${data.neighborhood}` : ''}`
        : form.address;
      setForm((f) => ({ ...f, address, city: data.city, state: data.state }));
      setErrors((e) => ({ ...e, cep: null }));
      const coords = await geocodeAddress(`${data.street}, ${data.city} - ${data.state}, Brasil`);
      if (coords) setCoords(coords);
    } catch (error) {
      setErrors((e) => ({ ...e, cep: getErrorMessage(error) }));
    } finally {
      setLoadingCep(false);
    }
  }

  async function handleGps() {
    setLocating(true);
    try {
      setCoords(await getCurrentLocation());
    } catch (error) {
      Alert.alert('Localização', getErrorMessage(error));
    } finally {
      setLocating(false);
    }
  }

  function validate(): boolean {
    const e: FormErrors<Field> = {};
    if (form.title.trim().length < 5) e.title = 'Informe um nome com ao menos 5 caracteres.';
    if (form.description.trim().length < 20) e.description = 'Descreva a hospedagem (mín. 20 caracteres).';
    if (form.cep && !isValidCep(form.cep)) e.cep = 'CEP inválido.';
    if (!form.address.trim()) e.address = 'Informe o endereço.';
    if (!form.city.trim()) e.city = 'Informe a cidade.';
    if (!/^[A-Za-z]{2}$/.test(form.state.trim())) e.state = 'UF com 2 letras.';
    if (!isPositiveNumber(form.price)) e.price = 'Informe um preço maior que zero.';
    const rooms = Number(form.rooms_available);
    if (form.rooms_available === '' || !Number.isInteger(rooms) || rooms < 0) {
      e.rooms_available = 'Número inteiro (0 = sem vagas).';
    }
    const max = Number(form.max_guests);
    if (!Number.isInteger(max) || max < 1) e.max_guests = 'Mínimo 1 hóspede.';
    if (form.latitude == null || form.longitude == null) e.location = 'Defina a localização pelo CEP ou pelo GPS.';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSave() {
    if (!validate()) {
      Alert.alert('Verifique os campos', 'Alguns campos estão inválidos.');
      return;
    }
    setSaving(true);
    try {
      if (id != null) await updateAccommodation(id, user.id, form);
      else await createAccommodation(user.id, form);
      Alert.alert('Pronto!', id != null ? 'Hospedagem atualizada.' : 'Hospedagem cadastrada.');
      navigation.goBack();
    } catch (error) {
      Alert.alert('Erro ao salvar', getErrorMessage(error));
      setSaving(false);
    }
  }

  if (loading) return <Loading />;

  const { latitude, longitude } = form;

  return (
    <KeyboardAvoidingView style={shared.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={shared.content} keyboardShouldPersistTaps="handled">
        <TouchableOpacity style={styles.photoBox} onPress={() => setCameraOpen(true)}>
          {form.photo_uri ? (
            <Image source={{ uri: form.photo_uri }} style={styles.photo} />
          ) : (
            <View style={styles.photoEmpty}>
              <Ionicons name="camera-outline" size={40} color={colors.primary} />
              <Text style={styles.photoText}>Tirar foto da hospedagem</Text>
            </View>
          )}
        </TouchableOpacity>

        <Input label="Nome" value={form.title} onChangeText={setField('title')} error={errors.title} />
        <Text style={styles.label}>Tipo</Text>
        <View style={shared.wrap}>
          {TYPES.map((t) => (
            <Chip key={t} label={t} selected={form.type === t} onPress={() => setForm((f) => ({ ...f, type: t }))} />
          ))}
        </View>
        <Input
          label="Descrição"
          multiline
          value={form.description}
          onChangeText={setField('description')}
          error={errors.description}
        />

        <Text style={shared.sectionTitle}>Endereço</Text>
        <View style={styles.cepRow}>
          <Input
            label="CEP"
            keyboardType="numeric"
            value={form.cep}
            style={styles.cepInput}
            onChangeText={(v) => setField('cep')(maskCep(v))}
            error={errors.cep}
            onSubmitEditing={handleCep}
          />
          <Button title="Buscar" onPress={handleCep} loading={loadingCep} style={styles.cepButton} />
        </View>
        <Input label="Endereço" value={form.address} onChangeText={setField('address')} error={errors.address} />
        <View style={shared.row}>
          <Input
            label="Cidade"
            value={form.city}
            onChangeText={setField('city')}
            error={errors.city}
            style={styles.city}
          />
          <Input
            label="UF"
            value={form.state}
            maxLength={2}
            autoCapitalize="characters"
            onChangeText={setField('state')}
            error={errors.state}
            style={styles.flex1}
          />
        </View>

        <Text style={shared.sectionTitle}>Localização no mapa</Text>
        {latitude != null && longitude != null ? (
          <MapView
            style={styles.map}
            userInterfaceStyle={isDark ? 'dark' : 'light'}
            region={{ latitude, longitude, latitudeDelta: 0.02, longitudeDelta: 0.02 }}
          >
            <Marker
              draggable
              coordinate={{ latitude, longitude }}
              onDragEnd={(e) => setCoords(e.nativeEvent.coordinate)}
            />
          </MapView>
        ) : (
          <Text style={shared.muted}>Busque o CEP ou use o GPS. Depois você pode arrastar o marcador.</Text>
        )}
        {errors.location ? <Text style={shared.error}>{errors.location}</Text> : null}
        <Button
          title="Usar minha localização atual (GPS)"
          variant="secondary"
          onPress={handleGps}
          loading={locating}
        />

        <Text style={shared.sectionTitle}>Preço e disponibilidade</Text>
        <Input
          label="Preço por noite (R$)"
          keyboardType="decimal-pad"
          value={form.price}
          onChangeText={setField('price')}
          error={errors.price}
        />
        <View style={shared.row}>
          <Input
            label="Unidades disponíveis"
            keyboardType="numeric"
            value={form.rooms_available}
            onChangeText={(v) => setField('rooms_available')(onlyDigits(v))}
            error={errors.rooms_available}
            style={[styles.flex1, styles.gap]}
          />
          <Input
            label="Máx. hóspedes"
            keyboardType="numeric"
            value={form.max_guests}
            onChangeText={(v) => setField('max_guests')(onlyDigits(v))}
            error={errors.max_guests}
            style={styles.flex1}
          />
        </View>

        <Button
          title={id != null ? 'Salvar alterações' : 'Cadastrar hospedagem'}
          onPress={handleSave}
          loading={saving}
        />
      </ScrollView>

      <CameraCapture
        visible={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCapture={(uri) => {
          setForm((f) => ({ ...f, photo_uri: uri }));
          setCameraOpen(false);
        }}
      />
    </KeyboardAvoidingView>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    photoBox: { height: 190, borderRadius: 14, overflow: 'hidden', marginBottom: 16, backgroundColor: colors.surfaceAlt },
    photo: { width: '100%', height: '100%' },
    photoEmpty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    photoText: { color: colors.primary, fontWeight: '600' },
    label: { fontWeight: '600', color: colors.text, marginBottom: 6 },
    cepRow: { flexDirection: 'row', alignItems: 'flex-start' },
    cepInput: { flex: 1, marginRight: 8 },
    cepButton: { marginTop: 26 },
    city: { flex: 3, marginRight: 8 },
    flex1: { flex: 1 },
    gap: { marginRight: 8 },
    map: { height: 180, borderRadius: 14, marginBottom: 8 },
  });
