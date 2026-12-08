import React, { useCallback } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import Button from '../../components/Button';
import Chip from '../../components/Chip';
import { useAuth, useUser } from '../../context/AuthContext';
import { getNextTier, getTier, TIERS } from '../../utils/loyalty';
import type { Role } from '../../types';
import { useThemed, type ThemePreference } from '../../theme/ThemeContext';
import type { ThemeColors } from '../../theme/colors';

// Opções de aparência que o usuário pode escolher
const THEME_OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Escuro' },
  { value: 'system', label: 'Automático' },
];

const ROLE_LABEL: Record<Role, string> = {
  guest: 'Turista',
  owner: 'Proprietário',
  admin: 'Administrador',
};

// Perfil + RF10 (programa de fidelidade)
export default function ProfileScreen() {
  const { colors, shared, styles, preference, setPreference } = useThemed(createStyles);
  const user = useUser();
  const { logout, refreshUser } = useAuth();

  useFocusEffect(
    useCallback(() => {
      refreshUser();
    }, [refreshUser])
  );

  const tier = getTier(user.points);
  const next = getNextTier(user.points);
  const progress = next ? (user.points - tier.min) / (next.min - tier.min) : 1;

  function confirmLogout() {
    Alert.alert('Sair', 'Deseja sair da sua conta?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sair', style: 'destructive', onPress: () => logout() },
    ]);
  }

  return (
    <ScrollView style={shared.screen} contentContainerStyle={shared.content}>
      <View style={styles.header}>
        <Ionicons name="person-circle" size={80} color={colors.primary} />
        <Text style={styles.name}>{user.name}</Text>
        <Text style={shared.muted}>{user.email}</Text>
        <Text style={styles.role}>{ROLE_LABEL[user.role]}</Text>
      </View>

      {user.role === 'guest' && (
        <View style={[shared.card, styles.loyalty]}>
          <View style={shared.between}>
            <Text style={styles.loyaltyTitle}>Fidelidade HospedaJá</Text>
            <Text style={styles.tier}>{tier.name}</Text>
          </View>
          <Text style={styles.points}>{user.points} pontos</Text>
          <View style={styles.bar}>
            <View style={[styles.barFill, { width: `${Math.min(progress, 1) * 100}%` }]} />
          </View>
          <Text style={styles.loyaltyText}>
            {next
              ? `Faltam ${next.min - user.points} pontos para o nível ${next.name} (${next.discount * 100}% de desconto).`
              : 'Você está no nível máximo!'}
          </Text>
          <Text style={styles.loyaltyText}>
            {tier.discount > 0
              ? `Seu desconto atual: ${tier.discount * 100}% em todas as reservas.`
              : 'Ganhe 1 ponto a cada R$ 10 em reservas.'}
          </Text>
          <View style={[shared.row, styles.levels]}>
            {TIERS.map((t) => (
              <Text key={t.name} style={[styles.level, t.name === tier.name && styles.levelActive]}>
                {t.name} {t.min}+
              </Text>
            ))}
          </View>
        </View>
      )}

      <Text style={shared.sectionTitle}>Aparência</Text>
      <View style={shared.card}>
        <View style={shared.wrap}>
          {THEME_OPTIONS.map((option) => (
            <Chip
              key={option.value}
              label={option.label}
              selected={preference === option.value}
              onPress={() => setPreference(option.value)}
            />
          ))}
        </View>
        <Text style={shared.muted}>
          {preference === 'system'
            ? 'O app segue o tema claro/escuro configurado no celular.'
            : 'Sua escolha fica salva neste aparelho.'}
        </Text>
      </View>

      <Button title="Sair da conta" variant="danger" onPress={confirmLogout} />
    </ScrollView>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    header: { alignItems: 'center', marginBottom: 16 },
    name: { fontSize: 22, fontWeight: '800', color: colors.text },
    role: { marginTop: 6, color: colors.primary, fontWeight: '700' },
    loyalty: { backgroundColor: colors.primaryDark },
    loyaltyTitle: { color: colors.onDark, fontWeight: '700', fontSize: 16 },
    tier: { color: colors.accent, fontWeight: '800', fontSize: 16 },
    points: { color: colors.onDark, fontSize: 28, fontWeight: '800', marginVertical: 8 },
    bar: { height: 8, backgroundColor: 'rgba(255,255,255,0.25)', borderRadius: 4, overflow: 'hidden' },
    barFill: { height: 8, backgroundColor: colors.accent },
    loyaltyText: { color: colors.onDarkMuted, marginTop: 8 },
    levels: { marginTop: 8 },
    level: { color: colors.onDarkMuted, marginRight: 12, fontSize: 12 },
    levelActive: { color: colors.accent, fontWeight: '800' },
  });
