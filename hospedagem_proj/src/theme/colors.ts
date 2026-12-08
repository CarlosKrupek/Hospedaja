export interface ThemeColors {
  primary: string; 
  primaryDark: string; 
  highlight: string; 
  onPrimary: string; 
  accent: string; 
  background: string; 
  card: string; 
  surfaceAlt: string; 
  text: string;
  muted: string;
  border: string;
  danger: string;
  success: string;
  onDark: string; 
  onDarkMuted: string;
}

export const lightColors: ThemeColors = {
  primary: '#0E7C86',
  primaryDark: '#0A5C63',
  highlight: '#0A5C63',
  onPrimary: '#FFFFFF',
  accent: '#F2A541',
  background: '#F5F7F8',
  card: '#FFFFFF',
  surfaceAlt: '#E6F2F3',
  text: '#1F2933',
  muted: '#6B7280',
  border: '#E5E7EB',
  danger: '#DC2626',
  success: '#16A34A',
  onDark: '#FFFFFF',
  onDarkMuted: '#B2DFDB',
};

export const darkColors: ThemeColors = {
  primary: '#14A3AF',
  primaryDark: '#0B3F44',
  highlight: '#5FD3DC',
  onPrimary: '#FFFFFF',
  accent: '#F2B45C',
  background: '#0F1417',
  card: '#1A2226',
  surfaceAlt: '#22303A',
  text: '#E6EDF0',
  muted: '#93A1AA',
  border: '#2C3A42',
  danger: '#F05252',
  success: '#34D399',
  onDark: '#FFFFFF',
  onDarkMuted: '#9FD9DE',
};
