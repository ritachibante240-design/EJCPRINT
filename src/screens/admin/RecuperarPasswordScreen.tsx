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
import {
  redefinirPasswordAdministrador,
  solicitarRecuperacaoAdministrador,
} from '../../services/adminAuthService';
import { useDesktopGrid } from '../../hooks/useResponsive';

type NomeIcone = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

// Mesma linguagem visual do login: cartão flutuante, painel azul-escuro com faixa
// de assinatura em baixo e títulos em Fraunces.
const FONTE_TITULO = 'FrauncesSemiBold';
const LOGO = require('../../../assets/ejc-print-logo.png');

const ETAPAS: { numero: 1 | 2; nome: string; icone: NomeIcone }[] = [
  { numero: 1, nome: 'Pedir código', icone: 'email-fast-outline' },
  { numero: 2, nome: 'Nova palavra-passe', icone: 'lock-reset' },
];

type CampoProps = {
  label: string;
  icone: NomeIcone;
  ativo: boolean;
  children: React.ReactNode;
};

function Campo({ label, icone, ativo, children }: CampoProps) {
  return (
    <>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.campo, ativo && styles.campoAtivo]}>
        <MaterialCommunityIcons name={icone} size={19} color={colors.subtle} />
        {children}
      </View>
    </>
  );
}

export default function RecuperarPasswordScreen({ navigation }: any) {
  const { isDesktop } = useDesktopGrid();
  const [etapa, setEtapa] = useState<1 | 2>(1);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [mostrar, setMostrar] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);
  const [campoAtivo, setCampoAtivo] = useState<string | null>(null);

  async function enviarEmail() {
    if (!email.trim()) return setErro('Informe o e-mail do administrador.');
    setErro(null);
    setSucesso(null);
    setCarregando(true);
    try {
      const resultado = await solicitarRecuperacaoAdministrador(email);
      setEtapa(2);
      setSucesso(resultado.message);
    } catch (error) {
      setErro(error instanceof Error ? error.message : 'Não foi possível enviar o código.');
    } finally {
      setCarregando(false);
    }
  }

  async function redefinir() {
    if (password.length < 8) return setErro('A nova palavra-passe deve ter pelo menos 8 caracteres.');
    if (password !== confirmacao) return setErro('As palavras-passe não coincidem.');
    setErro(null);
    setCarregando(true);
    try {
      await redefinirPasswordAdministrador(email, code, password);
      setSucesso('Palavra-passe redefinida. Pode entrar novamente.');
      setTimeout(() => navigation.replace('LoginAdministrador'), 1200);
    } catch (error) {
      setErro(error instanceof Error ? error.message : 'Não foi possível redefinir a palavra-passe.');
    } finally {
      setCarregando(false);
    }
  }

  const voltar = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Voltar ao login"
      onPress={() => navigation.goBack()}
      style={({ hovered }: any) => [styles.voltar, hovered && styles.voltarHover]}
    >
      <MaterialCommunityIcons name="arrow-left" size={17} color={colors.muted} />
      <Text style={styles.voltarTexto}>Voltar ao login</Text>
    </Pressable>
  );

  // Indicador compacto de etapa, usado no telemóvel (no computador fica na faixa do painel).
  const passos = (
    <View style={styles.passos}>
      {ETAPAS.map((item) => {
        const atual = item.numero === etapa;
        const concluida = item.numero < etapa;
        return (
          <View key={item.numero} style={styles.passo}>
            <View style={[styles.passoBola, (atual || concluida) && styles.passoBolaAtiva]}>
              {concluida ? (
                <MaterialCommunityIcons name="check" size={13} color="#FFFFFF" />
              ) : (
                <Text style={[styles.passoNumero, atual && styles.passoNumeroAtivo]}>{item.numero}</Text>
              )}
            </View>
            <Text style={[styles.passoNome, atual && styles.passoNomeAtivo]}>{item.nome}</Text>
          </View>
        );
      })}
    </View>
  );

  const formulario = (
    <View style={styles.formulario}>
      <Text style={styles.etapaLabel}>Recuperação de acesso</Text>
      <Text style={styles.titulo}>
        {etapa === 1 ? 'Redefinir palavra-passe' : 'Criar nova palavra-passe'}
      </Text>
      <Text style={styles.descricao}>
        {etapa === 1
          ? 'Informe o e-mail do administrador para receber o código.'
          : 'Digite o código recebido e crie uma nova palavra-passe.'}
      </Text>

      <Campo label="E-mail" icone="email-outline" ativo={campoAtivo === 'email'}>
        <TextInput
          style={styles.entrada}
          value={email}
          onChangeText={setEmail}
          onFocus={() => setCampoAtivo('email')}
          onBlur={() => setCampoAtivo(null)}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          editable={etapa === 1 && !carregando}
          placeholder="nome@ejcprint.co.mz"
          accessibilityLabel="E-mail do administrador"
        />
      </Campo>

      {etapa === 2 && (
        <>
          <Campo label="Código de recuperação" icone="shield-key-outline" ativo={campoAtivo === 'code'}>
            <TextInput
              style={styles.entrada}
              value={code}
              onChangeText={setCode}
              onFocus={() => setCampoAtivo('code')}
              onBlur={() => setCampoAtivo(null)}
              autoCapitalize="characters"
              autoCorrect={false}
              placeholder="Código recebido por e-mail"
              editable={!carregando}
              accessibilityLabel="Código de recuperação"
            />
          </Campo>

          <Campo label="Nova palavra-passe" icone="lock-outline" ativo={campoAtivo === 'password'}>
            <TextInput
              style={styles.entrada}
              value={password}
              onChangeText={setPassword}
              onFocus={() => setCampoAtivo('password')}
              onBlur={() => setCampoAtivo(null)}
              secureTextEntry={!mostrar}
              placeholder="Mínimo de 8 caracteres"
              editable={!carregando}
              accessibilityLabel="Nova palavra-passe"
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={mostrar ? 'Ocultar palavra-passe' : 'Mostrar palavra-passe'}
              style={styles.olho}
              onPress={() => setMostrar((value) => !value)}
            >
              <MaterialCommunityIcons
                name={mostrar ? 'eye-off-outline' : 'eye-outline'}
                size={20}
                color={colors.muted}
              />
            </Pressable>
          </Campo>

          <Campo label="Confirmar palavra-passe" icone="lock-check-outline" ativo={campoAtivo === 'confirmacao'}>
            <TextInput
              style={styles.entrada}
              value={confirmacao}
              onChangeText={setConfirmacao}
              onFocus={() => setCampoAtivo('confirmacao')}
              onBlur={() => setCampoAtivo(null)}
              secureTextEntry={!mostrar}
              placeholder="Repita a nova palavra-passe"
              editable={!carregando}
              accessibilityLabel="Confirmar palavra-passe"
            />
          </Campo>
        </>
      )}

      {erro ? (
        <View style={styles.erroCaixa}>
          <MaterialCommunityIcons name="alert-circle-outline" size={18} color={colors.danger} />
          <Text style={styles.erroTexto}>{erro}</Text>
        </View>
      ) : null}

      {sucesso ? (
        <View style={styles.sucessoCaixa}>
          <MaterialCommunityIcons name="check-circle-outline" size={18} color={colors.success} />
          <Text style={styles.sucessoTexto}>{sucesso}</Text>
        </View>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          carregando ? 'A processar pedido' : etapa === 1 ? 'Enviar código' : 'Redefinir palavra-passe'
        }
        disabled={carregando}
        onPress={etapa === 1 ? enviarEmail : redefinir}
        style={({ hovered, pressed }: any) => [
          styles.botao,
          hovered && !carregando && styles.botaoHover,
          pressed && !carregando && styles.botaoPressed,
          carregando && styles.botaoDesativado,
        ]}
      >
        {carregando ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <>
            <Text style={styles.botaoTexto}>
              {etapa === 1 ? 'Enviar código' : 'Redefinir palavra-passe'}
            </Text>
            <MaterialCommunityIcons name="arrow-right" size={18} color="#FFFFFF" />
          </>
        )}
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
              <Text style={styles.dEtapa}>Recuperação de acesso</Text>
              <Text style={styles.dTitulo}>
                Perdeu a palavra-passe?{' '}
                <Text style={styles.dTituloDestaque}>Recupere em dois passos.</Text>
              </Text>
              <Text style={styles.dDescricao}>
                Enviamos um código para o e-mail do administrador. Com esse código, cria uma nova
                palavra-passe e volta ao painel.
              </Text>
              <View style={styles.dSeguro}>
                <MaterialCommunityIcons name="shield-account-outline" size={15} color="#A9C3EC" />
                <Text style={styles.dSeguroTexto}>O código é pessoal. Não o partilhe com ninguém.</Text>
              </View>
            </View>

            <View style={styles.faixa}>
              {ETAPAS.map((item, indice) => {
                const atual = item.numero === etapa;
                const concluida = item.numero < etapa;
                return (
                  <View
                    key={item.numero}
                    style={[
                      styles.faixaItem,
                      indice === 0 && styles.faixaItemPrimeiro,
                      indice > 0 && styles.faixaDivisor,
                    ]}
                  >
                    <View style={[styles.faixaIcone, (atual || concluida) && styles.faixaIconeAtivo]}>
                      <MaterialCommunityIcons
                        name={concluida ? 'check' : item.icone}
                        size={20}
                        color={atual || concluida ? '#FFFFFF' : '#C9D8F0'}
                      />
                    </View>
                    <Text style={[styles.faixaNome, atual && styles.faixaNomeAtivo]}>
                      {item.numero}. {item.nome}
                    </Text>
                  </View>
                );
              })}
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
        <View style={styles.mCartao}>
          {passos}
          {formulario}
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
  etapaLabel: { color: '#1A4AA0', fontSize: 11.5, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase' },
  titulo: { color: '#0B1A33', fontSize: 27, lineHeight: 33, marginTop: 6, fontFamily: FONTE_TITULO },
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
  sucessoCaixa: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: colors.successSoft,
    borderWidth: 1,
    borderColor: '#B7E4D3',
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
  },
  sucessoTexto: { flex: 1, color: colors.success, fontSize: 13.5, lineHeight: 19 },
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

  // ── Passos (telemóvel) ──────────────────────────────────────
  passos: { flexDirection: 'row', gap: 18, marginBottom: 20 },
  passo: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  passoBola: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E2E8F0',
  },
  passoBolaAtiva: { backgroundColor: '#1A4AA0' },
  passoNumero: { color: '#64748B', fontSize: 12, fontWeight: '700' },
  passoNumeroAtivo: { color: '#FFFFFF' },
  passoNome: { color: '#64748B', fontSize: 12.5, fontWeight: '600' },
  passoNomeAtivo: { color: '#0F172A' },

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
  dTitulo: { color: '#FFFFFF', fontSize: 32, lineHeight: 39, marginTop: 10, maxWidth: 450, fontFamily: FONTE_TITULO },
  dTituloDestaque: { color: '#8FA3C4' },
  dDescricao: { color: '#DBE6F6', fontSize: 15.5, lineHeight: 24, marginTop: 14, maxWidth: 430 },
  dSeguro: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 30 },
  dSeguroTexto: { color: '#A9C3EC', fontSize: 13 },
  faixa: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.10)', marginHorizontal: -58 },
  faixaItem: { flex: 1, alignItems: 'flex-start', gap: 10, paddingVertical: 22, paddingHorizontal: 20 },
  faixaItemPrimeiro: { paddingLeft: 58 },
  faixaDivisor: { borderLeftWidth: 1, borderLeftColor: 'rgba(255,255,255,0.10)' },
  faixaIcone: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
  },
  faixaIconeAtivo: { backgroundColor: '#1A4AA0', borderColor: '#2E5FB8' },
  faixaNome: { color: '#8FA3C4', fontSize: 13, fontWeight: '600' },
  faixaNomeAtivo: { color: '#FFFFFF' },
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
});
