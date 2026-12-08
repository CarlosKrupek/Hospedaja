import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Input from '../../components/Input';
import Button from '../../components/Button';
import { useAuth } from '../../context/AuthContext';
import { isValidEmail } from '../../utils/validators';
import { getErrorMessage } from '../../utils/errors';
import type { RootScreenProps } from '../../navigation/types';
import type { FormErrors } from '../../types';
import { useThemed } from '../../theme/ThemeContext';
import type { ThemeColors } from '../../theme/colors';

type Field = 'email' | 'password';

export default function LoginScreen({ navigation }: RootScreenProps<'Login'>) {
  const { styles } = useThemed(createStyles);
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FormErrors<Field>>({});
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    const e: FormErrors<Field> = {};
    if (!isValidEmail(email)) e.email = 'Informe um e-mail válido.';
    if (!password) e.password = 'Informe a senha.';
    setErrors(e);
    if (Object.keys(e).length) return;

    setLoading(true);
    try {
      await login(email.trim().toLowerCase(), password);
    } catch (error) {
      Alert.alert('Não foi possível entrar', getErrorMessage(error));
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Ionicons name="airplane" size={56} color="#fff" />
          <Text style={styles.brand}>HospedaJá</Text>
          <Text style={styles.subtitle}>Hospedagens e experiências pelo Brasil</Text>
        </View>

        <View style={styles.form}>
          <Input
            label="E-mail"
            value={email}
            onChangeText={setEmail}
            error={errors.email}
            keyboardType="email-address"
            autoCapitalize="none"
            placeholder="voce@email.com"
          />
          <Input
            label="Senha"
            value={password}
            onChangeText={setPassword}
            error={errors.password}
            secureTextEntry
            placeholder="Sua senha"
          />
          <Button title="Entrar" onPress={handleLogin} loading={loading} />
          <Button title="Criar conta" variant="secondary" onPress={() => navigation.navigate('Register')} />

          <Text style={styles.hint}>
            Contas de teste:{'\n'}turista@hospedaja.com / turista123{'\n'}
            dono@hospedaja.com / dono123{'\n'}admin@hospedaja.com / admin123
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1, backgroundColor: colors.primary },
    container: { flexGrow: 1, justifyContent: 'center', padding: 20 },
    header: { alignItems: 'center', marginBottom: 24 },
    brand: { fontSize: 34, fontWeight: '800', color: colors.onPrimary, marginTop: 8 },
    subtitle: { color: colors.onPrimary, opacity: 0.85, marginTop: 4 },
    form: { backgroundColor: colors.card, borderRadius: 16, padding: 20 },
    hint: { color: colors.muted, fontSize: 12, textAlign: 'center', marginTop: 12 },
  });
