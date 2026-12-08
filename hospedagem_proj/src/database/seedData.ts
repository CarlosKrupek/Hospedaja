import type { AccommodationType } from '../types';

export interface SeedAccommodation {
  title: string;
  type: AccommodationType;
  description: string;
  cep: string;
  address: string;
  city: string;
  state: string;
  latitude: number;
  longitude: number;
  price: number;
  rooms: number;
  maxGuests: number;
  photo: string;
}

export const SEED_ACCOMMODATIONS: SeedAccommodation[] = [
  {
    title: 'Pousada Vale das Hortênsias',
    type: 'Pousada',
    description: 'Pousada aconchegante com lareira, café colonial e vista para o vale.',
    cep: '95670-000', address: 'Rua das Hortênsias, 120', city: 'Gramado', state: 'RS',
    latitude: -29.3746, longitude: -50.8764, price: 320, rooms: 4, maxGuests: 3,
    photo: 'https://picsum.photos/seed/gramado/800/500',
  },
  {
    title: 'Hotel Beira-Mar Floripa',
    type: 'Hotel',
    description: 'Hotel pé na areia com piscina, academia e café da manhã incluso.',
    cep: '88015-200', address: 'Av. Beira-Mar Norte, 2000', city: 'Florianópolis', state: 'SC',
    latitude: -27.5954, longitude: -48.548, price: 450, rooms: 10, maxGuests: 4,
    photo: 'https://picsum.photos/seed/floripa/800/500',
  },
  {
    title: 'Chalé Serra Verde',
    type: 'Chalé',
    description: 'Chalé romântico no meio da mata, com hidromassagem e trilhas próximas.',
    cep: '37653-000', address: 'Estrada do Pico, km 3', city: 'Monte Verde', state: 'MG',
    latitude: -22.8625, longitude: -46.0389, price: 280, rooms: 2, maxGuests: 2,
    photo: 'https://picsum.photos/seed/monteverde/800/500',
  },
  {
    title: 'Hotel Copacabana Sol',
    type: 'Hotel',
    description: 'A uma quadra da praia de Copacabana, quartos com varanda.',
    cep: '22070-011', address: 'Av. Atlântica, 1500', city: 'Rio de Janeiro', state: 'RJ',
    latitude: -22.9711, longitude: -43.1822, price: 520, rooms: 12, maxGuests: 4,
    photo: 'https://picsum.photos/seed/copacabana/800/500',
  },
  {
    title: 'Pousada Pelourinho',
    type: 'Pousada',
    description: 'Casarão histórico restaurado no coração do Centro Histórico.',
    cep: '40026-280', address: 'Largo do Pelourinho, 15', city: 'Salvador', state: 'BA',
    latitude: -12.9714, longitude: -38.5014, price: 210, rooms: 6, maxGuests: 3,
    photo: 'https://picsum.photos/seed/salvador/800/500',
  },
  {
    title: 'Hostel Rota de Bonito',
    type: 'Hostel',
    description: 'Hostel econômico com passeios de flutuação e grutas inclusos no balcão.',
    cep: '79290-000', address: 'Rua Pilad Rebuá, 800', city: 'Bonito', state: 'MS',
    latitude: -21.1261, longitude: -56.4836, price: 95, rooms: 8, maxGuests: 1,
    photo: 'https://picsum.photos/seed/bonito/800/500',
  },
  {
    title: 'Pousada Ouro Preto Colonial',
    type: 'Pousada',
    description: 'Arquitetura colonial, café mineiro e localização perto das igrejas históricas.',
    cep: '35400-000', address: 'Rua Direita, 45', city: 'Ouro Preto', state: 'MG',
    latitude: -20.3856, longitude: -43.5035, price: 260, rooms: 5, maxGuests: 2,
    photo: 'https://picsum.photos/seed/ouropreto/800/500',
  },
];
