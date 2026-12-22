import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import TextInput from '../../components/AppTextInput';
import { colors } from '../../theme';
import { iniciarSessaoAdministrador } from '../../services/adminAuthService';
import { useDesktopGrid } from '../../hooks/useResponsive';

type NomeIcone = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

// Mesma linguagem visual do ecrã de acesso: cartão flutuante, painel azul-escuro
// com faixa de assinatura em baixo e títulos em Fraunces.
const FONTE_TITULO = 'FrauncesSemiBold';
const LOGO = require('../../../assets/ejc-print-logo.png');

// O que o administrador faz no painel, mostrado como faixa de assinatura.
const CAPACIDADES: { icone: NomeIcone; nome: string }[] = [
  { icone: 'clipboard-list-outline', nome: 'Pedidos' },
  { icone: 'cash-multiple', nome: 'Pagamentos' },
  { icone: 'package-variant-closed', nome: 'Stock' },
  { icone: 'chart-box-outline', nome: 'Relatórios' },
];

export default function LoginAdministradorScreen({ navigation }: any) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [campoAtivo, setCampoAtivo] = useState<'email' | 'password' | null>(null);
  const { isDesktop } = useDesktopGrid();

  async function entrar() {
    if (enviando) return;
    setErro(null);
    try {
      setEnviando(true);
      await iniciarSessaoAdministrador(email, password);
      navigation.replace('Dashboard');
    } catch (error) {
      setErro(error instanceof Error ? error.message : 'Não foi possível iniciar a sessão.');
    } finally {
      setEnviando(false);
    }
  }

  const voltar = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Voltar ao ecrã de acesso"
      onPress={() => navigation.navigate('Acesso')}
      style={({ hovered }: any) => [styles.voltar, hovered && styles.voltarHover]}
    >
      <MaterialCommunityIcons name="arrow-left" size={17} color={colors.muted} />
      <Text style={styles.voltarTexto}>Voltar</Text>
    </Pressable>
  );

  const formulario = (
    <View style={styles.formulario}>
      <Text style={styles.etapa}>Área administrativa</Text>
      <Text style={styles.titulo}>Entrar no painel</Text>
      <Text style={styles.descricao}>Use o seu utilizador para gerir pedidos, pagamentos e stock.</Text>

      <Text style={styles.label}>E-mail</Text>
      <View style={[styles.campo, campoAtivo === 'email' && styles.campoAtivo]}>
        <MaterialCommunityIcons name="email-outline" size={19} color={colors.subtle} />
        <TextInput
          style={styles.entrada}
          value={email}
          onChangeText={setEmail}
          onFocus={() => setCampoAtivo('email')}
          onBlur={() => setCampoAtivo(null)}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          placeholder="nome@ejcprint.co.mz"
          accessibilityLabel="E-mail do administrador"
          editable={!enviando}
        />
      </View>

      <Text style={styles.label}>Palavra-passe</Text>
      <View style={[styles.campo, campoAtivo === 'password' && styles.campoAtivo]}>
        <MaterialCommunityIcons name="lock-outline" size={19} color={colors.subtle} />
        <TextInput
          style={styles.entrada}
          value={password}
          onChangeText={setPassword}
          onFocus={() => setCampoAtivo('password')}
          onBlur={() => setCampoAtivo(null)}
          secureTextEntry={!mostrarPassword}
          placeholder="A sua palavra-passe"
          accessibilityLabel="Palavra-passe"
          editable={!enviando}
          onSubmitEditing={entrar}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={mostrarPassword ? 'Ocultar palavra-passe' : 'Mostrar palavra-passe'}
          style={styles.olho}
          onPress={() => setMostrarPassword((v) => !v)}
        >
          <MaterialCommunityIcons
            name={mostrarPassword ? 'eye-off-outline' : 'eye-outline'}
            size={20}
            color={colors.muted}
          />
        </Pressable>
      </View>

      {erro ? (
        <View style={styles.erroCaixa}>
          <MaterialCommunityIcons name="alert-circle-outline" size={18} color={colors.danger} />
          <Text style={styles.erroTexto}>{erro}</Text>
        </View>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={enviando ? 'A iniciar sessão' : 'Entrar'}
        disabled={enviando}
        onPress={entrar}
        style={({ hovered, pressed }: any) => [
          styles.botao,
          hovered && !enviando && styles.botaoHover,
          pressed && !enviando && styles.botaoPressed,
          enviando && styles.botaoDesativado,
        ]}
      >
        {enviando ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <>
            <Text style={styles.botaoTexto}>Entrar</Text>
            <MaterialCommunityIcons name="arrow-right" size={18} color="#FFFFFF" />
          </>
        )}
      </Pressable>

      <Pressable
        accessibilityRole="button"
        onPress={() => navigation.navigate('RecuperarPassword')}
        style={styles.esqueci}
      >
        <Text style={styles.esqueciTexto}>Esqueci a palavra-passe</Text>
      </Pressable>
    </View>
  );

  if (isDesktop) {
    return (
      <ScrollView style={styles.paginaDesktop} contentContainerStyle={styles.dScroll}>
        <View style={styles.dCartao}>
          <View style={styles.dPainel}>
            <View pointerEvents="none" style={styles.luz} />
            <View style={styles.dTopo}>
              <View style={styles.logoPlaca}>
                <Image source={LOGO} style={styles.logoDesktop} resizeMode="contain" accessibilityLabel="Logótipo EJC Print" />
              </View>
              <View style={styles.linha} />
              <Text style={styles.dEtapa}>Painel de gestão</Text>
              <Text style={styles.dTitulo}>
                A operação da papelaria,{' '}
                <Text style={styles.dTituloDestaque}>sob controlo.</Text>
              </Text>
              <Text style={styles.dDescricao}>
                Acompanhe pedidos, confirme pagamentos, controle o stock e veja os resultados do dia.
              </Text>
              <View style={styles.dSeguro}>
                <MaterialCommunityIcons name="shield-account-outline" size={15} color="#A9C3EC" />
                <Text style={styles.dSeguroTexto}>Entrada reservada à equipa da EJC Print</Text>
              </View>
            </View>

            <View style={styles.capacidades}>
              {CAPACIDADES.map((item, indice) => (
                <View
                  key={item.nome}
                  style={[
                    styles.capacidade,
                    indice === 0 && styles.capacidadePrimeira,
                    indice > 0 && styles.capacidadeDivisor,
                  ]}
                >
                  <View style={styles.capacidadeIcone}>
                    <MaterialCommunityIcons name={item.icone} size={20} color="#C9D8F0" />
                  </View>
                  <Text style={styles.capacidadeNome}>{item.nome}</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={styles.dFormulario}>
            {voltar}
            {formulario}
          </View>
        </View>
        <Text style={styles.rodape}>© {new Date().getFullYear()} EJC Print · Impressão e serviços</Text>
      </ScrollView>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.paginaMobile}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.mScroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {voltar}
        <View style={styles.mMarca}>
          <Image source={LOGO} style={styles.logoMobile} resizeMode="contain" accessibilityLabel="Logótipo EJC Print" />
        </View>
        <View style={styles.mCartao}>{formulario}</View>
        <View style={styles.mSeguro}>
          <MaterialCommunityIcons name="shield-account-outline" size={14} color={colors.subtle} />
          <Text style={styles.mSeguroTexto}>Entrada reservada à equipa da EJC Print</Text>
        </View>
        <Text style={styles.rodape}>© {new Date().getFullYear()} EJC Print · Impressão e serviços</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const sombraCartao =
  Platform.OS === 'web'
    ? ({ boxShadow: '0 8px 20px rgba(15, 23, 42, 0.12)' } as any)
    : { shadowColor: '#0F172A', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.12, shadowRadius: 20, elevation: 8 };

const transicao =
  Platform.OS === 'web'
    ? ({ transitionProperty: 'background-color, border-color, box-shadow', transitionDuration: '180ms' } as any)
    : {};

const styles = StyleSheet.create({
  // ── Formulário (partilhado) ─────────────────────────────────
  formulario: { width: '100%' },
  etapa: { color: '#1A4AA0', fontSize: 11.5, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase' },
  titulo: { color: '#0B1A33', fontSize: 28, lineHeight: 34, marginTop: 6, fontFamily: FONTE_TITULO },
  descricao: { color: '#475467', fontSize: 15, lineHeight: 22, marginTop: 6, marginBottom: 24 },
  label: { color: '#334155', fontSize: 13.5, fontWeight: '600', marginBottom: 7 },
  campo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    minHeight: 52,
    marginBottom: 16,
    ...transicao,
  },
  campoAtivo: {
    borderColor: '#1A4AA0',
    ...(Platform.OS === 'web' ? ({ boxShadow: '0 0 0 3px rgba(26, 74, 160, 0.12)' } as any) : {}),
  },
  entrada: {
    flex: 1,
    // Sem isto, o campo não encolhe no telemóvel e empurra o ícone do olho para fora da caixa.
    minWidth: 0,
    color: '#0F172A',
    fontSize: 15,
    minHeight: 50,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : {}),
  },
  olho: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', marginRight: -8 },
  erroCaixa: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: '#FBD5D5',
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
  },
  erroTexto: { flex: 1, color: colors.danger, fontSize: 13.5, lineHeight: 19 },
  botao: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.brand,
    borderRadius: 12,
    minHeight: 52,
    marginTop: 4,
    ...transicao,
  },
  botaoHover: { backgroundColor: '#1A3A5C' },
  botaoPressed: { opacity: 0.9 },
  botaoDesativado: { opacity: 0.7 },
  botaoTexto: { color: '#FFFFFF', fontSize: 15.5, fontWeight: '700' },
  esqueci: { alignItems: 'center', justifyContent: 'center', minHeight: 48, marginTop: 6 },
  esqueciTexto: { color: '#1A4AA0', fontSize: 14, fontWeight: '600' },

  voltar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginLeft: -12,
    marginBottom: 18,
    borderRadius: 10,
    minHeight: 40,
    ...transicao,
  },
  voltarHover: { backgroundColor: '#EEF2F7' },
  voltarTexto: { color: colors.muted, fontSize: 14, fontWeight: '600' },
  rodape: { textAlign: 'center', color: '#64748B', fontSize: 12, marginTop: 22 },

  // ── Desktop ─────────────────────────────────────────────────
  paginaDesktop: { flex: 1, backgroundColor: '#EAF0F6' },
  dScroll: { flexGrow: 1, justifyContent: 'center', padding: 40 },
  dCartao: {
    width: '100%',
    maxWidth: 1120,
    minHeight: 620,
    alignSelf: 'center',
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    ...sombraCartao,
  },
  dPainel: {
    flex: 1.1,
    justifyContent: 'space-between',
    paddingHorizontal: 58,
    paddingTop: 54,
    backgroundColor: colors.brand,
    overflow: 'hidden',
  },
  dTopo: { flex: 1, justifyContent: 'center', paddingBottom: 36 },
  luz: {
    position: 'absolute',
    width: 520,
    height: 520,
    borderRadius: 9999,
    backgroundColor: '#1F4E9C',
    right: -200,
    top: -160,
    opacity: 0.35,
    ...(Platform.OS === 'web' ? ({ filter: 'blur(100px)' } as any) : { opacity: 0.12 }),
  },
  logoPlaca: { alignSelf: 'flex-start', backgroundColor: '#FFFFFF', borderRadius: 14, paddingHorizontal: 20, paddingVertical: 14 },
  logoDesktop: { width: 260, height: 80 },
  linha: { width: 64, height: 4, borderRadius: 4, backgroundColor: '#5F82C6', marginTop: 30, marginBottom: 26 },
  dEtapa: { color: '#A9C3EC', fontSize: 11.5, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase' },
  dTitulo: { color: '#FFFFFF', fontSize: 32, lineHeight: 39, marginTop: 10, maxWidth: 440, fontFamily: FONTE_TITULO },
  dTituloDestaque: { color: '#8FA3C4' },
  dDescricao: { color: '#DBE6F6', fontSize: 15.5, lineHeight: 24, marginTop: 14, maxWidth: 420 },
  dSeguro: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 30 },
  dSeguroTexto: { color: '#A9C3EC', fontSize: 13 },
  capacidades: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.10)', marginHorizontal: -58 },
  capacidade: { flex: 1, alignItems: 'flex-start', gap: 8, paddingVertical: 22, paddingHorizontal: 20 },
  capacidadePrimeira: { paddingLeft: 58 },
  capacidadeDivisor: { borderLeftWidth: 1, borderLeftColor: 'rgba(255,255,255,0.10)' },
  capacidadeIcone: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
  },
  capacidadeNome: { color: '#DBE6F6', fontSize: 13, fontWeight: '600' },
  dFormulario: { flex: 0.9, justifyContent: 'center', paddingHorizontal: 50, paddingVertical: 44 },

  // ── Mobile ──────────────────────────────────────────────────
  paginaMobile: { flex: 1, backgroundColor: '#EEF1F5' },
  mScroll: { flexGrow: 1, justifyContent: 'center', padding: 20, paddingTop: 28, paddingBottom: 28 },
  mMarca: { alignItems: 'center', marginBottom: 20 },
  logoMobile: { width: 200, height: 62 },
  mCartao: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 20,
    ...(Platform.OS === 'web' ? ({ boxShadow: '0 4px 12px rgba(15, 23, 42, 0.06)' } as any) : {}),
  },
  mSeguro: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 20 },
  mSeguroTexto: { color: colors.subtle, fontSize: 12.5 },
});
