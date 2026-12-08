import type { NavigatorScreenParams } from '@react-navigation/native';
import type {
  NativeStackNavigationProp,
  NativeStackScreenProps,
} from '@react-navigation/native-stack';

// Parâmetros de cada rota: o TypeScript avisa se você navegar com parâmetros errados
export type GuestTabParamList = {
  Explorar: undefined;
  Mapa: undefined;
  Reservas: undefined;
  Perfil: undefined;
};

export type OwnerTabParamList = {
  Hospedagens: undefined;
  Perfil: undefined;
};

export type AdminTabParamList = {
  Painel: undefined;
  Perfil: undefined;
};

export type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  Main: NavigatorScreenParams<GuestTabParamList> | undefined;
  AccommodationDetail: { id: number };
  Booking: { accommodationId: number; reservationId?: number };
  Receipt: { reservationId: number };
  Review: { reservationId: number };
  AccommodationForm: { id?: number } | undefined;
};

// Props das telas do Stack: ({ route, navigation })
export type RootScreenProps<T extends keyof RootStackParamList> = NativeStackScreenProps<
  RootStackParamList,
  T
>;

// Usado com useNavigation<RootNavigation>() nas telas que ficam dentro das abas
export type RootNavigation = NativeStackNavigationProp<RootStackParamList>;

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace ReactNavigation {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface RootParamList extends RootStackParamList {}
  }
}
