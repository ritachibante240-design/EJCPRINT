import { criarContaAdministrador } from '../../services/adminAuthService';
import { showAppAlert } from '../../components/AppAlert';
import TextInput from '../../components/AppTextInput';
import { colors, spacing } from '../../theme';
import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useResponsiveContent } from '../../hooks/useResponsive';

// Mesma letra de títulos dos restantes ecrãs.
const FONTE_TITULO = 'FrauncesSemiBold';

export default function GerirAdministradoresScreen() {
  const { isDesktop } = useResponsiveContent(20);
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [aGuardar, setAGuardar] = useState(false);

  async function guardar() {
    const nomeLimpo = nome.trim();
    const emailLimpo = email.trim();

    if (nomeLimpo.length < 2) {
      showAppAlert('Atenção', 'Escreva o nome do administrador (mínimo 2 letras).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLimpo)) {
      showAppAlert('Atenção', 'Escreva um email válido.');
      return;
    }
    if (password.length < 8) {
      showAppAlert('Atenção', 'A palavra-passe deve ter pelo menos 8 caracteres.');
      return;
    }
    if (password !== confirmar) {
      showAppAlert('Atenção', 'As palavras-passe não coincidem.');
      return;
    }

    try {
      setAGuardar(true);
      await criarContaAdministrador(nomeLimpo, emailLimpo, password);
      setNome('');
      setEmail('');
      setPassword('');
      setConfirmar('');
      showAppAlert(
        'Administrador criado',
        `${nomeLimpo} já pode entrar com o email ${emailLimpo} e a palavra-passe definida.`,
      );
    } catch (erro) {
      showAppAlert('Não foi possível criar', erro instanceof Error ? erro.message : 'Tente novamente.');
    } finally {
      setAGuardar(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView
        style={styles.container}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, isDesktop && { maxWidth: 720, width: '100%', alignSelf: 'center' }]}
      >
        <View style={styles.pageHeader}>
          <Text style={styles.etapa}>Segurança</Text>
          <Text style={styles.title}>Administradores</Text>
          <Text style={styles.subtitle}>Crie outra conta de administrador, para não depender de uma só.</Text>
        </View>

        {/* Aviso: um admin novo tem acesso total. */}
        <View style={styles.aviso}>
          <View style={styles.avisoIcone}>
            <MaterialCommunityIcons name="shield-account-outline" size={22} color="#8A5B00" />
          </View>
          <Text style={styles.avisoTexto}>
            Um administrador tem acesso total: pedidos, pagamentos, stock e dados dos clientes. Crie contas só para pessoas de confiança e dê a cada uma a sua própria palavra-passe.
          </Text>
        </View>

        <View style={styles.form}>
          <View style={styles.formHeading}>
            <View style={styles.formIcon}>
              <MaterialCommunityIcons name="account-plus-outline" size={21} color={colors.brand} />
            </View>
            <View style={styles.formHeadingCopy}>
              <Text style={styles.formTitle}>Novo administrador</Text>
              <Text style={styles.formDescription}>Preencha os dados da nova conta.</Text>
            </View>
          </View>

          <Text style={styles.label}>Nome</Text>
          <TextInput style={styles.input} placeholder="Nome do administrador" value={nome} onChangeText={setNome} autoCapitalize="words" />

          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            placeholder="email@exemplo.com"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
          />

          <Text style={styles.label}>Palavra-passe</Text>
          <View style={styles.passwordRow}>
            <TextInput
              style={[styles.input, styles.passwordInput]}
              placeholder="Mínimo 8 caracteres"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!mostrarPassword}
              autoCapitalize="none"
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={mostrarPassword ? 'Esconder palavra-passe' : 'Mostrar palavra-passe'}
              style={styles.olho}
              onPress={() => setMostrarPassword((v) => !v)}
            >
              <MaterialCommunityIcons name={mostrarPassword ? 'eye-off-outline' : 'eye-outline'} size={22} color={colors.muted} />
            </Pressable>
          </View>

          <Text style={styles.label}>Confirmar palavra-passe</Text>
          <TextInput
            style={styles.input}
            placeholder="Repita a palavra-passe"
            value={confirmar}
            onChangeText={setConfirmar}
            secureTextEntry={!mostrarPassword}
            autoCapitalize="none"
          />

          <Pressable
            accessibilityRole="button"
            disabled={aGuardar}
            style={[styles.button, aGuardar && styles.buttonDisabled]}
            onPress={guardar}
          >
            <MaterialCommunityIcons name="account-plus-outline" size={20} color={colors.surface} />
            <Text style={styles.buttonText}>{aGuardar ? 'A criar…' : 'Criar administrador'}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#EEF1F5' },
  content: { padding: 20, paddingTop: 24, paddingBottom: 60, width: '100%' },

  pageHeader: { marginBottom: spacing.lg },
  etapa: { color: '#1A4AA0', fontSize: 11.5, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase' },
  title: { color: '#0B1A33', fontSize: 28, lineHeight: 35, marginTop: 6, fontFamily: FONTE_TITULO },
  subtitle: { color: '#475467', fontSize: 15, lineHeight: 22, marginTop: 4 },

  aviso: {
    backgroundColor: colors.warningSoft,
    borderColor: '#F3D08A',
    borderWidth: 1,
    borderRadius: 16,
    padding: spacing.md,
    marginBottom: spacing.md,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  avisoIcone: { width: 42, height: 42, borderRadius: 12, backgroundColor: '#FBE7BE', alignItems: 'center', justifyContent: 'center' },
  avisoTexto: { flex: 1, color: '#8A5B00', fontSize: 13, lineHeight: 19 },

  form: { backgroundColor: colors.surface, padding: spacing.lg, borderRadius: 16, borderWidth: 1, borderColor: '#E2E8F0' },
  formHeading: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.md },
  formIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#EAF0F8', alignItems: 'center', justifyContent: 'center' },
  formHeadingCopy: { flex: 1, minWidth: 0 },
  formTitle: { color: '#0B1A33', fontSize: 17, fontFamily: FONTE_TITULO },
  formDescription: { color: colors.muted, fontSize: 13, lineHeight: 18, marginTop: 2 },

  label: { color: '#334155', fontWeight: '600', fontSize: 13.5, marginBottom: spacing.sm, marginTop: 12 },
  input: {
    borderWidth: 1,
    borderColor: '#D5DEEA',
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    minHeight: 52,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.surface,
  },
  passwordRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  passwordInput: { flex: 1, minWidth: 0 },
  olho: { width: 48, height: 52, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#D5DEEA', borderRadius: 12 },

  button: {
    backgroundColor: colors.brand,
    minHeight: 52,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: 20,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: colors.surface, fontWeight: '700', fontSize: 15 },
});
