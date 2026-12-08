import { StyleSheet } from 'react-native';
import type { ThemeColors } from './colors';

// Estilos compartilhados entre as telas
export const createShared = (colors: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    content: { padding: 16, paddingBottom: 32 },
    card: {
      backgroundColor: colors.card,
      borderRadius: 14,
      padding: 16,
      marginBottom: 14,
      elevation: 1,
      shadowColor: '#000',
      shadowOpacity: 0.06,
      shadowRadius: 4,
      shadowOffset: { width: 0, height: 1 },
    },
    sectionTitle: { fontSize: 18, fontWeight: '700', color: colors.text, marginBottom: 10, marginTop: 8 },
    label: { color: colors.muted, fontSize: 13 },
    text: { color: colors.text },
    row: { flexDirection: 'row', alignItems: 'center' },
    between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    wrap: { flexDirection: 'row', flexWrap: 'wrap' },
    muted: { color: colors.muted },
    error: { color: colors.danger, marginBottom: 8 },
    grow: { flexGrow: 1 },
  });

export type SharedStyles = ReturnType<typeof createShared>;
