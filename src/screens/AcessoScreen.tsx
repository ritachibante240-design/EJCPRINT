import React from 'react';
import { Image, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '../theme';
import { useDesktopGrid } from '../hooks/useResponsive';

type NomeIcone = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

// Mesma linguagem visual do UCM Card: cartão flutuante com sombra, painel azul-escuro
// à esquerda, linha de destaque curta, etiqueta em maiúsculas e títulos em Fraunces.
const FONTE_TITULO = 'FrauncesSemiBold';
const LOGO = require('../../assets/ejc-print-logo.png');

// Os serviços reais da papelaria, mostrados no painel como faixa de assinatura.
const SERVICOS: { icone: NomeIcone; nome: string }[] = [
  { icone: 'printer-outline', nome: 'Impressão' },
  { icone: 'file-multiple-outline', nome: 'Fotocópia' },
  { icone: 'book-open-page-variant-outline', nome: 'Encadernação' },
  { icone: 'scanner', nome: 'Digitalização' },
];

type CartaoAcessoProps = {
  titulo: string;
  texto: string;
  acao: string;
  icone: NomeIcone;
  cor: string;
  fundoIcone: string;
  accessibilityLabel: string;
  onPress: () => void;
};

function CartaoAcesso({ titulo, texto, acao, icone, cor, fundoIcone, accessibilityLabel, onPress }: CartaoAcessoProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ hovered, pressed }: any) => [
        styles.card,
        hovered && styles.cardHover,
        pressed && styles.cardPressed,
      ]}
    >
      <View style={[styles.iconBox, { backgroundColor: fundoIcone }]}>
        <MaterialCommunityIcons name={icone} size={26} color={cor} />
      </View>
      <View style={styles.cardContent}>
        <Text style={styles.cardTitle}>{titulo}</Text>
        <Text style={styles.cardText}>{texto}</Text>
        <View style={styles.cardAction}>
          <Text style={[styles.cardActionText, { color: cor }]}>{acao}</Text>
          <View style={[styles.setaChip, { backgroundColor: fundoIcone }]}>
            <MaterialCommunityIcons name="arrow-right" size={14} color={cor} />
          </View>
        </View>
      </View>
    </Pressable>
  );
}

export default function AcessoScreen({ navigation }: any) {
  const { isDesktop } = useDesktopGrid();

  const cartoes = (
    <View style={styles.cards}>
      <CartaoAcesso
        titulo="Área do cliente"
        texto="Faça pedidos, consulte serviços e acompanhe o seu atendimento."
        acao="Continuar como cliente"
        icone="account-outline"
        cor="#1A4AA0"
        fundoIcone="#EAF4FB"
        accessibilityLabel="Abrir a área do cliente"
        onPress={() => navigation.replace('Inicio')}
      />
      <CartaoAcesso
        titulo="Área administrativa"
        texto="Faça a gestão de pedidos, pagamentos, despesas e stock."
        acao="Entrar no painel"
        icone="shield-account-outline"
        cor={colors.success}
        fundoIcone={colors.successSoft}
        accessibilityLabel="Abrir a área administrativa"
        onPress={() => navigation.navigate('LoginAdministrador')}
      />
    </View>
  );

  if (isDesktop) {
    return (
      <ScrollView style={styles.paginaDesktop} contentContainerStyle={styles.dScroll}>
        <View style={styles.dCartao}>
          <View style={styles.dPainel}>
            {/* Luz suave por trás do texto, como no UCM Card. */}
            <View pointerEvents="none" style={styles.luz} />
            <View style={styles.dTopo}>
            <View style={styles.logoPlaca}>
              <Image source={LOGO} style={styles.logoDesktop} resizeMode="contain" accessibilityLabel="Logótipo EJC Print" />
            </View>
            <View style={styles.linha} />
            <Text style={styles.dEtapa}>Impressão e serviços</Text>
            <Text style={styles.dTitulo}>
              Toda a gestão da sua impressão,{' '}
              <Text style={styles.dTituloDestaque}>num só lugar.</Text>
            </Text>
            <Text style={styles.dDescricao}>
              Faça pedidos, acompanhe o estado e gira o seu atendimento na plataforma digital da EJC.
            </Text>
            <View style={styles.dSeguro}>
              <MaterialCommunityIcons name="lock-outline" size={14} color="#A9C3EC" />
              <Text style={styles.dSeguroTexto}>Acesso seguro e separado por função</Text>
            </View>
            </View>

            <View style={styles.servicos}>
              {SERVICOS.map((servico, indice) => (
                <View key={servico.nome} style={[styles.servico, indice === 0 && styles.servicoPrimeiro, indice > 0 && styles.servicoDivisor]}>
                  <View style={styles.servicoIcone}>
                    <MaterialCommunityIcons name={servico.icone} size={20} color="#C9D8F0" />
                  </View>
                  <Text style={styles.servicoNome}>{servico.nome}</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={styles.dFormulario}>
            <Text style={styles.etapa}>Bem-vindo</Text>
            <Text style={styles.titulo}>Como deseja entrar?</Text>
            <Text style={styles.descricao}>Escolha o seu tipo de acesso para continuar.</Text>
            {cartoes}
          </View>
        </View>
        <Text style={styles.rodape}>© {new Date().getFullYear()} EJC Print · Impressão e serviços</Text>
      </ScrollView>
    );
  }

  return (
    <ScrollView
      style={styles.paginaMobile}
      contentContainerStyle={styles.mScroll}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.mMarca}>
        <Image source={LOGO} style={styles.logoMobile} resizeMode="contain" accessibilityLabel="Logótipo EJC Print" />
      </View>
      <Text style={styles.etapa}>Bem-vindo</Text>
      <Text style={styles.titulo}>Como deseja entrar?</Text>
      <Text style={styles.descricao}>Escolha o seu tipo de acesso para continuar.</Text>
      {cartoes}
      <View style={styles.mServicos}>
        {SERVICOS.map((servico) => (
          <View key={servico.nome} style={styles.mServico}>
            <View style={styles.mServicoIcone}>
              <MaterialCommunityIcons name={servico.icone} size={20} color={colors.brand} />
            </View>
            <Text style={styles.mServicoNome}>{servico.nome}</Text>
          </View>
        ))}
      </View>
      <View style={styles.mSeguro}>
        <MaterialCommunityIcons name="lock-outline" size={14} color={colors.subtle} />
        <Text style={styles.mSeguroTexto}>Acesso seguro e separado por função</Text>
      </View>
      <Text style={styles.rodape}>© {new Date().getFullYear()} EJC Print · Impressão e serviços</Text>
    </ScrollView>
  );
}

const sombraCartao =
  Platform.OS === 'web'
    ? ({ boxShadow: '0 8px 20px rgba(15, 23, 42, 0.12)' } as any)
    : { shadowColor: '#0F172A', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.12, shadowRadius: 20, elevation: 8 };

const transicao =
  Platform.OS === 'web'
    ? ({ transitionProperty: 'transform, border-color, box-shadow', transitionDuration: '180ms' } as any)
    : {};

const styles = StyleSheet.create({
  // ── Partilhados ─────────────────────────────────────────────
  etapa: { color: '#1A4AA0', fontSize: 11.5, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase' },
  titulo: { color: '#0B1A33', fontSize: 28, lineHeight: 34, marginTop: 6, fontFamily: FONTE_TITULO },
  descricao: { color: '#475467', fontSize: 15, lineHeight: 22, marginTop: 6, marginBottom: 22 },
  cards: { gap: 12 },
  card: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E2E8F0',
    borderWidth: 1,
    borderRadius: 14,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'flex-start',
    ...transicao,
  },
  cardHover: {
    borderColor: '#CBD5E1',
    ...(Platform.OS === 'web'
      ? ({ transform: [{ translateY: -2 }], boxShadow: '0 10px 24px -12px rgba(15, 23, 42, 0.25)' } as any)
      : {}),
  },
  cardPressed: { opacity: 0.9 },
  iconBox: { alignItems: 'center', justifyContent: 'center', borderRadius: 12, height: 48, width: 48 },
  cardContent: { flex: 1, marginLeft: 14 },
  cardTitle: { color: '#0F172A', fontSize: 17, fontWeight: '700', marginTop: 2 },
  cardText: { color: '#475569', fontSize: 14, lineHeight: 20, marginTop: 4 },
  cardAction: { alignItems: 'center', flexDirection: 'row', gap: 6, marginTop: 12 },
  cardActionText: { fontSize: 14, fontWeight: '700' },
  setaChip: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  rodape: { textAlign: 'center', color: '#64748B', fontSize: 12, marginTop: 22 },

  // ── Desktop ─────────────────────────────────────────────────
  paginaDesktop: { flex: 1, backgroundColor: '#EAF0F6' },
  dScroll: { flexGrow: 1, justifyContent: 'center', padding: 40 },
  dCartao: {
    width: '100%',
    maxWidth: 1120,
    minHeight: 580,
    alignSelf: 'center',
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    ...sombraCartao,
  },
  dPainel: { flex: 1.1, justifyContent: 'space-between', paddingHorizontal: 58, paddingTop: 54, paddingBottom: 0, backgroundColor: colors.brand, overflow: 'hidden' },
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
  dTituloDestaque: { color: '#8FA3C4' },
  servicos: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.10)', marginHorizontal: -58 },
  servico: { flex: 1, alignItems: 'flex-start', gap: 8, paddingVertical: 22, paddingHorizontal: 20 },
  servicoPrimeiro: { paddingLeft: 58 },
  servicoDivisor: { borderLeftWidth: 1, borderLeftColor: 'rgba(255,255,255,0.10)' },
  servicoIcone: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.10)' },
  servicoNome: { color: '#DBE6F6', fontSize: 13, fontWeight: '600' },
  logoPlaca: { alignSelf: 'flex-start', backgroundColor: '#FFFFFF', borderRadius: 14, paddingHorizontal: 20, paddingVertical: 14 },
  logoDesktop: { width: 260, height: 80 },
  linha: { width: 64, height: 4, borderRadius: 4, backgroundColor: '#5F82C6', marginTop: 30, marginBottom: 26 },
  dEtapa: { color: '#A9C3EC', fontSize: 11.5, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase' },
  dTitulo: { color: '#FFFFFF', fontSize: 32, lineHeight: 39, marginTop: 10, maxWidth: 440, fontFamily: FONTE_TITULO },
  dDescricao: { color: '#DBE6F6', fontSize: 15.5, lineHeight: 24, marginTop: 14, maxWidth: 420 },
  dSeguro: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 30 },
  dSeguroTexto: { color: '#A9C3EC', fontSize: 13 },
  dFormulario: { flex: 0.9, justifyContent: 'center', paddingHorizontal: 50, paddingVertical: 44 },

  // ── Mobile ──────────────────────────────────────────────────
  paginaMobile: { flex: 1, backgroundColor: '#EEF1F5' },
  mScroll: { flexGrow: 1, justifyContent: 'center', padding: 20, paddingTop: 40, paddingBottom: 28 },
  mMarca: { alignItems: 'center', marginBottom: 28 },
  logoMobile: { width: 230, height: 70 },
  mServicos: { flexDirection: 'row', marginTop: 24, borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#DFE5EE' },
  mServico: { flex: 1, alignItems: 'center', gap: 6, paddingVertical: 14 },
  mServicoIcone: { width: 38, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#DFE5EE' },
  mServicoNome: { color: '#334155', fontSize: 11.5, fontWeight: '600' },
  mSeguro: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 24 },
  mSeguroTexto: { color: colors.muted, fontSize: 13 },
});
