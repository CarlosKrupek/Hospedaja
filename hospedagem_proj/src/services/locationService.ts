import * as Location from 'expo-location';
import type { Coordinates } from '../types';

// GPS do aparelho, com tratamento de permissão e de GPS desligado
export async function getCurrentLocation(): Promise<Coordinates> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') {
    throw new Error('Permissão de localização negada. Ative nas configurações do aparelho.');
  }

  const enabled = await Location.hasServicesEnabledAsync();
  if (!enabled) throw new Error('A localização (GPS) está desligada. Ative e tente novamente.');

  const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  return { latitude: position.coords.latitude, longitude: position.coords.longitude };
}

// Converte endereço em coordenadas (retorna null se não conseguir)
export async function geocodeAddress(address: string): Promise<Coordinates | null> {
  try {
    const results = await Location.geocodeAsync(address);
    const first = results[0];
    return first ? { latitude: first.latitude, longitude: first.longitude } : null;
  } catch {
    return null;
  }
}
