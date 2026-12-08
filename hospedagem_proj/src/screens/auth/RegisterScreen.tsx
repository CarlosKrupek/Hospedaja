import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import Input from '../../components/Input';
import Button from '../../components/Button';
import Chip from '../../components/Chip';
import { useAuth } from '../../context/AuthContext';
import { isValidEmail } from '../../utils/validators';
import { getErrorMessage } from '../../utils/errors';
import type { FormErrors, Role } from '../../types';
import { useThemed } from '../../theme/ThemeContext';
import type { ThemeColors } from '../../theme/colors';

interface RegisterForm {
  name: string;
  email: string;
  password: string;
  confirm: string;
  role: Extract<Role, 'guest' | 'owner'>; // admin não pode se cadastrar pelo app
}

type TextField = Exclude<keyof RegisterForm, 'role'>;

// RF1 - criar conta
export default function RegisterScreen() {
  const { shared, styles } = useThemed(createStyles);
  const { register } = useAuth();
  const [form, setForm] = useState<RegisterForm>({
    name: '',
    email: '',
    password: '',
    confirm: '',
    role: 'guest',
  });
  const [errors, setErrors] = useState<FormErrors<TextField>>({});
  const [loading, setLoading] = useState(false);

  const setField = (field: TextField) => (value: string) => setForm((f) => ({ ...f, [field]: value }));

  function validate(): boolean {
    const e: FormErrors<TextField> = {};
    if (form.name.trim().length < 3) e.name = 'Informe seu nome completo.';
    if (!isValidEmail(form.email)) e.email = 'Informe um e-mail válido.';
    if (form.password.length < 6) e.password = 'A senha deve ter ao menos 6 caracteres.';
    if (form.confirm !== form.password) e.confirm = 'As senhas não conferem.';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleRegister() {
    if (!validate()) return;
    setLoading(true);
    try {
      await register({
        name: form.name,
        email: form.email.trim().toLowerCase(),
        password: form.password,
        role: form.role,
      });
    } catch (error) {
      Alert.alert('Não foi possível criar a conta', getErrorMessage(error));
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView style={shared.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={shared.content} keyboardShouldPersistTaps="handled">
        <Text style={shared.sectionTitle}>Como você vai usar o app?</Text>
        <Text style={[shared.muted, styles.help]}>
          Turistas reservam hospedagens; proprietários anunciam as suas.
        </Text>
        <View style={[shared.wrap, styles.roles]}>
          <Chip label="Sou turista" selected={form.role === 'guest'} onPress={() => setForm((f) => ({ ...f, role: 'guest' }))} />
          <Chip label="Sou proprietário" selected={form.role === 'owner'} onPress={() => setForm((f) => ({ ...f, role: 'owner' }))} />
        </View>

        <Input label="Nome" value={form.name} onChangeText={setField('name')} error={errors.name} />
        <Input
          label="E-mail"
          value={form.email}
          onChangeText={setField('email')}
          error={errors.email}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <Input label="Senha" value={form.password} onChangeText={setField('password')} error={errors.password} secureTextEntry />
        <Input label="Confirmar senha" value={form.confirm} onChangeText={setField('confirm')} error={errors.confirm} secureTextEntry />

        <Button title="Criar conta" onPress={handleRegister} loading={loading} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    help: { marginBottom: 8 },
    roles: { marginBottom: 12 },
  });
