import React from 'react';
import { Image, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '../../theme';
import { useResponsiveContent } from '../../hooks/useResponsive';
import PrivacyPolicyLink from '../../components/PrivacyPolicyLink';
import BarraCliente from '../../components/BarraCliente';

type NomeIcone = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

// Mesma linguagem visual dos ecrãs de acesso: azul-escuro com luz suave,
// títulos em Fraunces e ícones da família Material Community.
const FONTE_TITULO = 'FrauncesSemiBold';
const LOGO = require('../../../assets/ejc-print-logo.png');

const VANTAGENS: { icone: NomeIcone; titulo: string; texto: string }[] = [
  { icone: 'lightning-bolt-outline', titulo: 'Rápido', texto: 'Atendimento' },
  { icone: 'check-decagram-outline', titulo: 'Qualidade', texto: 'Garantida' },
  { icone: 'cash-check', titulo: 'Preços', texto: 'Acessíveis' },
];

const SERVICOS: { icone: NomeIcone; nome: string }[] = [
  { icone: 'printer-outline', nome: 'Impressão' },
  { icone: 'file-multiple-outline', nome: 'Fotocópia' },
  { icone: 'book-open-page-variant-outline', nome: 'Encadernação' },
  { icone: 'scanner', nome: 'Digitalização' },
];

export default function InicioScreen({ navigation }: any) {
  const { isDesktop } = useResponsiveContent(20);

  return (
    <View style={styles.ecra}>
      <ScrollView
        style={styles.pagina}
        contentContainerStyle={[styles.conteudo, isDesktop && styles.conteudoDesktop]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.cabecalho}>
          <Pressable
            accessibilityRole="imagebutton"
            accessibilityLabel="Logótipo EJC Print"
            onLongPress={() => navigation.navigate('LoginAdministrador')}
          >
            <Image source={LOGO} style={styles.logo} resizeMode="contain" />
          </Pressable>
          <Text style={styles.subtitulo}>Impressão e serviços</Text>
        </View>

        <View style={[styles.hero, isDesktop && styles.heroDesktop]}>
          <View pointerEvents="none" style={styles.luz} />
          <View style={isDesktop ? styles.heroColunas : undefined}>
            <View style={isDesktop ? styles.heroTexto : undefined}>
              <Text style={styles.heroEtapa}>Bem-vindo</Text>
              <Text style={[styles.heroTitulo, isDesktop && styles.heroTituloDesktop]}>
                Como podemos{'\n'}
                <Text style={styles.heroTituloDestaque}>ajudar hoje?</Text>
              </Text>
              <Text style={styles.heroDescricao}>
                Envie o seu pedido de impressão de forma simples e rápida.
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Fazer um novo pedido de impressão"
                onPress={() => navigation.navigate('NovoPedido')}
                style={({ hovered, pressed }: any) => [
                  styles.botao,
                  isDesktop && styles.botaoDesktop,
                  hovered && styles.botaoHover,
                  pressed && styles.botaoPressed,
                ]}
              >
                <MaterialCommunityIcons name="file-document-outline" size={20} color={colors.brand} />
                <Text style={styles.botaoTexto}>Fazer pedido</Text>
                <MaterialCommunityIcons name="arrow-right" size={19} color={colors.brand} />
              </Pressable>
            </View>

            {isDesktop ? (
              // No computador os serviços ocupam a metade direita, que de outro modo ficava vazia.
              <View style={styles.grelha}>
                {SERVICOS.map((servico) => (
                  <View key={servico.nome} style={styles.grelhaItem}>
                    <MaterialCommunityIcons name={servico.icone} size={22} color="#C9D8F0" />
                    <Text style={styles.grelhaNome}>{servico.nome}</Text>
                  </View>
                ))}
              </View>
            ) : null}
          </View>

          {!isDesktop ? (
            <View style={styles.servicos}>
              {SERVICOS.map((servico) => (
                <View key={servico.nome} style={styles.servico}>
                  <MaterialCommunityIcons name={servico.icone} size={17} color="#C9D8F0" />
                  <Text style={styles.servicoNome}>{servico.nome}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>

        <View style={styles.vantagens}>
          {VANTAGENS.map((item) => (
            <View key={item.titulo} style={styles.vantagem}>
              <View style={styles.vantagemIcone}>
                <MaterialCommunityIcons name={item.icone} size={21} color={colors.success} />
              </View>
              <Text style={styles.vantagemTitulo}>{item.titulo}</Text>
              <Text style={styles.vantagemTexto}>{item.texto}</Text>
            </View>
          ))}
        </View>

        <PrivacyPolicyLink style={styles.privacidade} />
        <Text style={styles.rodape}>© {new Date().getFullYear()} EJC Print · Impressão e serviços</Text>
      </ScrollView>

      <BarraCliente ativa="Inicio" isDesktop={isDesktop} navigation={navigation} />
    </View>
  );
}

const transicao =
  Platform.OS === 'web'
    ? ({ transitionProperty: 'background-color, transform, box-shadow', transitionDuration: '180ms' } as any)
    : {};

const styles = StyleSheet.create({
  ecra: { flex: 1, backgroundColor: '#EEF1F5' },
  pagina: { flex: 1 },
  conteudo: { padding: 20, paddingTop: 28, paddingBottom: 120 },
  conteudoDesktop: { maxWidth: 820, width: '100%', alignSelf: 'center', paddingTop: 40, paddingBottom: 150 },

  cabecalho: { marginBottom: 22 },
  logo: { height: 60, width: 194 },
  subtitulo: { color: colors.muted, fontSize: 13.5, marginTop: 6 },

  // ── Hero ────────────────────────────────────────────────────
  hero: {
    backgroundColor: colors.brand,
    borderRadius: 20,
    paddingHorizontal: 24,
    paddingTop: 26,
    overflow: 'hidden',
    marginBottom: 24,
  },
  heroDesktop: { paddingHorizontal: 40, paddingTop: 36, paddingBottom: 36 },
  heroColunas: { flexDirection: 'row', alignItems: 'center', gap: 32 },
  heroTexto: { flex: 1.15 },
  grelha: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  grelhaItem: {
    width: '47%',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 14,
  },
  grelhaNome: { color: '#DBE6F6', fontSize: 13, fontWeight: '600' },
  luz: {
    position: 'absolute',
    width: 420,
    height: 420,
    borderRadius: 9999,
    backgroundColor: '#1F4E9C',
    right: -170,
    top: -150,
    opacity: 0.35,
    ...(Platform.OS === 'web' ? ({ filter: 'blur(90px)' } as any) : { opacity: 0.12 }),
  },
  heroEtapa: { color: '#A9C3EC', fontSize: 11.5, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase' },
  heroTitulo: { color: '#FFFFFF', fontSize: 30, lineHeight: 37, marginTop: 10, fontFamily: FONTE_TITULO },
  heroTituloDesktop: { fontSize: 36, lineHeight: 44 },
  heroTituloDestaque: { color: '#8FA3C4' },
  heroDescricao: { color: '#DBE6F6', fontSize: 15, lineHeight: 23, marginTop: 12, maxWidth: 420 },
  botao: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    minHeight: 56,
    paddingHorizontal: 18,
    marginTop: 22,
    ...transicao,
  },
  botaoDesktop: { alignSelf: 'flex-start', paddingHorizontal: 26 },
  botaoHover: {
    ...(Platform.OS === 'web'
      ? ({ transform: [{ translateY: -1 }], boxShadow: '0 10px 24px -12px rgba(0, 0, 0, 0.45)' } as any)
      : {}),
  },
  botaoPressed: { opacity: 0.92 },
  botaoTexto: { color: colors.brand, fontSize: 16, fontWeight: '700', flex: 1 },

  servicos: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 24,
    marginHorizontal: -24,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.10)',
  },
  servico: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingRight: 18, paddingVertical: 4 },
  servicoNome: { color: '#DBE6F6', fontSize: 12.5, fontWeight: '600' },

  // ── Vantagens ───────────────────────────────────────────────
  vantagens: { flexDirection: 'row', gap: 10 },
  vantagem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 8,
  },
  vantagemIcone: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.successSoft,
    marginBottom: 4,
  },
  vantagemTitulo: { color: '#0F172A', fontSize: 13.5, fontWeight: '700' },
  vantagemTexto: { color: colors.muted, fontSize: 12, textAlign: 'center' },

  privacidade: { alignSelf: 'center', marginTop: 24 },
  rodape: { textAlign: 'center', color: '#64748B', fontSize: 12, marginTop: 18 },

});
