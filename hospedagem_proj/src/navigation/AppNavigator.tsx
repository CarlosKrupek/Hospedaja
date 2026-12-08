import React, { useMemo, type ComponentType } from 'react';
import { DarkTheme, DefaultTheme, NavigationContainer, type Theme } from '@react-navigation/native';
import { createNativeStackNavigator, type NativeStackNavigationOptions } from '@react-navigation/native-stack';
import { createBottomTabNavigator, type BottomTabNavigationOptions } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '../context/AuthContext';
import { ErrorMessage, Loading, type IconName } from '../components/Feedback';
import { useTheme } from '../theme/ThemeContext';
import type { ThemeColors } from '../theme/colors';
import type {
  AdminTabParamList,
  GuestTabParamList,
  OwnerTabParamList,
  RootStackParamList,
} from './types';
import type { Role } from '../types';

import LoginScreen from '../screens/auth/LoginScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';
import HomeScreen from '../screens/guest/HomeScreen';
import MapScreen from '../screens/guest/MapScreen';
import MyReservationsScreen from '../screens/guest/MyReservationsScreen';
import AccommodationDetailScreen from '../screens/guest/AccommodationDetailScreen';
import BookingScreen from '../screens/guest/BookingScreen';
import ReceiptScreen from '../screens/guest/ReceiptScreen';
import ReviewScreen from '../screens/guest/ReviewScreen';
import MyAccommodationsScreen from '../screens/owner/MyAccommodationsScreen';
import AccommodationFormScreen from '../screens/owner/AccommodationFormScreen';
import DashboardScreen from '../screens/admin/DashboardScreen';
import ProfileScreen from '../screens/common/ProfileScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();
const GuestTab = createBottomTabNavigator<GuestTabParamList>();
const OwnerTab = createBottomTabNavigator<OwnerTabParamList>();
const AdminTab = createBottomTabNavigator<AdminTabParamList>();

// Cabeçalho das telas (usa a cor primária do tema ativo)
const buildHeaderOptions = (colors: ThemeColors): NativeStackNavigationOptions => ({
  headerStyle: { backgroundColor: colors.primary },
  headerTintColor: colors.onPrimary,
  headerTitleStyle: { fontWeight: '700' },
});

type TabName = keyof GuestTabParamList | keyof OwnerTabParamList | keyof AdminTabParamList;

const TAB_ICONS: Record<TabName, IconName> = {
  Explorar: 'search',
  Mapa: 'map',
  Reservas: 'calendar',
  Hospedagens: 'business',
  Painel: 'stats-chart',
  Perfil: 'person-circle',
};

// Opções comuns das abas (o ícone muda conforme o nome da aba)
function useTabOptions() {
  const { colors } = useTheme();
  return useMemo(
    () =>
      ({ route }: { route: { name: string } }): BottomTabNavigationOptions => ({
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: colors.onPrimary,
        headerTitleStyle: { fontWeight: '700' },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border },
        tabBarIcon: ({ color, size }) => (
          <Ionicons name={TAB_ICONS[route.name as TabName]} size={size} color={color} />
        ),
      }),
    [colors]
  );
}

// Tema do React Navigation (fundo das telas, cor dos cards e da tab bar)
function buildNavigationTheme(isDark: boolean, colors: ThemeColors): Theme {
  const base = isDark ? DarkTheme : DefaultTheme;
  return {
    ...base,
    colors: {
      ...base.colors,
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.text,
      border: colors.border,
    },
  };
}

// Abas de cada perfil de usuário
function GuestTabs() {
  const screenOptions = useTabOptions();
  return (
    <GuestTab.Navigator screenOptions={screenOptions}>
      <GuestTab.Screen name="Explorar" component={HomeScreen} />
      <GuestTab.Screen name="Mapa" component={MapScreen} />
      <GuestTab.Screen name="Reservas" component={MyReservationsScreen} options={{ title: 'Minhas reservas' }} />
      <GuestTab.Screen name="Perfil" component={ProfileScreen} />
    </GuestTab.Navigator>
  );
}

function OwnerTabs() {
  const screenOptions = useTabOptions();
  return (
    <OwnerTab.Navigator screenOptions={screenOptions}>
      <OwnerTab.Screen name="Hospedagens" component={MyAccommodationsScreen} options={{ title: 'Minhas hospedagens' }} />
      <OwnerTab.Screen name="Perfil" component={ProfileScreen} />
    </OwnerTab.Navigator>
  );
}

function AdminTabs() {
  const screenOptions = useTabOptions();
  return (
    <AdminTab.Navigator screenOptions={screenOptions}>
      <AdminTab.Screen name="Painel" component={DashboardScreen} options={{ title: 'Indicadores' }} />
      <AdminTab.Screen name="Perfil" component={ProfileScreen} />
    </AdminTab.Navigator>
  );
}

const TABS_BY_ROLE: Record<Role, ComponentType> = {
  guest: GuestTabs,
  owner: OwnerTabs,
  admin: AdminTabs,
};

export default function AppNavigator() {
  const { user, loading, initError } = useAuth();
  const { colors, isDark } = useTheme();
  const navigationTheme = useMemo(() => buildNavigationTheme(isDark, colors), [isDark, colors]);
  const headerOptions = useMemo(() => buildHeaderOptions(colors), [colors]);

  if (loading) return <Loading message="Preparando o app..." />;
  if (initError) return <ErrorMessage message={initError} />;

  return (
    <NavigationContainer theme={navigationTheme}>
      <Stack.Navigator screenOptions={headerOptions}>
        {!user ? (
          <>
            <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Register" component={RegisterScreen} options={{ title: 'Criar conta' }} />
          </>
        ) : (
          <>
            <Stack.Screen name="Main" component={TABS_BY_ROLE[user.role]} options={{ headerShown: false }} />
            <Stack.Screen name="AccommodationDetail" component={AccommodationDetailScreen} options={{ title: 'Detalhes' }} />
            <Stack.Screen name="Booking" component={BookingScreen} options={{ title: 'Reserva' }} />
            <Stack.Screen name="Receipt" component={ReceiptScreen} options={{ title: 'Comprovante' }} />
            <Stack.Screen name="Review" component={ReviewScreen} options={{ title: 'Avaliar estadia' }} />
            <Stack.Screen name="AccommodationForm" component={AccommodationFormScreen} options={{ title: 'Hospedagem' }} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
