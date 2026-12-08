export type Role = 'guest' | 'owner' | 'admin';

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  points: number;
  created_at: string;
}

export interface UserRow extends User {
  password_hash: string;
}

export interface NewUser {
  name: string;
  email: string;
  password: string;
  role: Role;
}

export type AccommodationType = 'Hotel' | 'Pousada' | 'Chalé' | 'Hostel';

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface Accommodation extends Coordinates {
  id: number;
  owner_id: number;
  title: string;
  description: string;
  type: AccommodationType;
  cep: string | null;
  address: string;
  city: string;
  state: string;
  price: number;
  rooms_available: number;
  max_guests: number;
  photo_uri: string | null;
  active: number;
  created_at: string;
  owner_name: string;
  rating: number;
  review_count: number;
}

// Item exibido nas listas (pode ter distância ou motivo da recomendação)
export interface AccommodationListItem extends Accommodation {
  distance?: number;
  reason?: string;
  score?: number;
}

// Dados do formulário de cadastro/edição (campos numéricos vêm como texto)
export interface AccommodationInput {
  title: string;
  description: string;
  type: AccommodationType;
  cep: string;
  address: string;
  city: string;
  state: string;
  price: string;
  rooms_available: string;
  max_guests: string;
  photo_uri: string | null;
  latitude: number | null;
  longitude: number | null;
}

export type ReservationStatus = 'confirmada' | 'cancelada';

export interface Reservation {
  id: number;
  user_id: number;
  accommodation_id: number;
  check_in: string; // AAAA-MM-DD
  check_out: string;
  guests: number;
  nights: number;
  total: number;
  status: ReservationStatus;
  payment_method: string;
  card_last4: string | null;
  transaction_id: string | null;
  receipt_code: string;
  points_earned: number;
  created_at: string;
  accommodation_title: string;
  city: string;
  state: string;
  address: string;
  photo_uri: string | null;
  nightly_price: number;
  reviewed: number;
}

export interface StayData {
  user: User;
  accommodation: Accommodation;
  checkIn: string;
  checkOut: string;
  guests: number;
}

export interface PriceSummary {
  subtotal: number;
  discount: number;
  discountRate: number;
  total: number;
}

export interface Review {
  id: number;
  user_id: number;
  accommodation_id: number;
  reservation_id: number;
  rating: number;
  comment: string | null;
  created_at: string;
  user_name: string;
}

export type PaymentMethod = 'card' | 'pix';

export interface CardData {
  number: string;
  name: string;
  expiry: string;
  cvv: string;
}

export interface PaymentResult {
  method: string;
  last4: string | null;
  transactionId: string;
}

export interface Address {
  street: string;
  neighborhood: string;
  city: string;
  state: string;
}

export interface WeatherDay {
  date: string;
  min: number;
  max: number;
}

export interface Weather {
  temperature: number;
  description: string;
  days: WeatherDay[];
}

export interface LoyaltyTier {
  name: 'Bronze' | 'Prata' | 'Ouro';
  min: number;
  discount: number;
}

export interface CityStat {
  city: string;
  state: string;
  total: number;
}

export interface Indicators {
  guests: number;
  owners: number;
  accommodations: number;
  activeAccommodations: number;
  reservations: number;
  cancelled: number;
  cancelRate: number;
  revenue: number;
  averageTicket: number;
  averageRating: number;
  reviews: number;
  topCities: CityStat[];
}

// Mapa de erros de formulário: { campo: 'mensagem' }
export type FormErrors<K extends string = string> = Partial<Record<K, string | null>>;
