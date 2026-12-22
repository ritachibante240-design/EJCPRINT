import React from 'react';
import { Image, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '../../theme';
import { useResponsiveContent } from '../../hooks/useResponsive';
import BarraCliente from '../../components/BarraCliente';

type NomeIcone = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

// Mesma linguagem visual dos ecrãs de acesso: títulos em Fraunces e ícones
// da família Material Community.
const FONTE_TITULO = 'FrauncesSemiBold';
const LOGO = require('../../../assets/ejc-print-logo.png');

const GRUPOS: {
  titulo: string;
  itens: { id: string; titulo: string; icone: NomeIcone; preco: string; unidade: string; descricao: string }[];
}[] = [
  {
    titulo: 'Impressão e cópias',
    itens: [
      {
        id: 'impressao-pb',
        titulo: 'Impressão P/B',
        icone: 'printer-outline',
        preco: '3 MT',
        unidade: '/ página',
        descricao: 'Envia o documento (PDF ou Word) e imprimimos a preto e branco.',
      },
      {
        id: 'fotocopia-pb',
        titulo: 'Fotocópia P/B',
        icone: 'file-multiple-outline',
        preco: '2 MT',
        unidade: '/ página',
        descricao: 'Traz o papel à papelaria e fazemos cópias a preto e branco.',
      },
      {
        id: 'colorida-simples',
        titulo: 'Colorida simples',
        icone: 'palette-outline',
        preco: '5 MT',
        unidade: '/ página',
        descricao: 'Impressão a cores de texto, títulos, tabelas e gráficos simples.',
      },
      {
        id: 'colorida-imagens',
        titulo: 'Colorida com imagens',
        icone: 'image-outline',
        preco: '10 MT',
        unidade: '/ página',
        descricao: 'Impressão a cores de páginas com fotografias ou imagens grandes.',
      },
    ],
  },
  {
    titulo: 'Outros serviços',
    itens: [
      {
        id: 'digitalizacao',
        titulo: 'Digitalização',
        icone: 'scanner',
        preco: '15 MT',
        unidade: '/ página',
        descricao:
          'Passamos o seu papel (BI, certificado, documento assinado) para PDF ou imagem. Traga o original.',
      },
      {
        id: 'digitacao',
        titulo: 'Digitação',
        icone: 'file-document-edit-outline',
        preco: '15 MT',
        unidade: '/ página',
        descricao:
          'Escrevemos o seu texto no computador (carta, requerimento, trabalho) e entregamos em PDF ou Word.',
      },
    ],
  },
];

export default function ServicosScreen({ navigation }: any) {
  const { isDesktop } = useResponsiveContent(20);

  return (
    <View style={styles.ecra}>
      <ScrollView
        style={styles.pagina}
        contentContainerStyle={[styles.conteudo, isDesktop && styles.conteudoDesktop]}
        showsVerticalScrollIndicator={isDesktop}
      >
        <View style={styles.cabecalho}>
          <Image source={LOGO} style={styles.logo} resizeMode="contain" accessibilityLabel="Logótipo EJC Print" />
          <Text style={styles.subtitulo}>Impressão e serviços</Text>
        </View>

        <Text style={styles.etapa}>Tabela de preços</Text>
        <Text style={styles.titulo}>Serviços</Text>
        <Text style={styles.descricao}>Escolha o serviço que precisa.</Text>

        {GRUPOS.map((grupo) => (
          <View key={grupo.titulo} style={styles.grupo}>
            <Text style={styles.grupoTitulo}>{grupo.titulo}</Text>
            <View style={styles.lista}>
              {grupo.itens.map((servico, indice) => (
                <View key={servico.id} style={[styles.linha, indice > 0 && styles.linhaDivisor]}>
                  <View style={styles.linhaIcone}>
                    <MaterialCommunityIcons name={servico.icone} size={21} color={colors.brand} />
                  </View>
                  <View style={styles.linhaInfo}>
                    <Text style={styles.servicoTitulo}>{servico.titulo}</Text>
                    <Text style={styles.servicoDescricao}>{servico.descricao}</Text>
                  </View>
                  <View style={styles.preco}>
                    <Text style={styles.precoValor}>{servico.preco}</Text>
                    <Text style={styles.precoUnidade}>{servico.unidade}</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        ))}

        <View style={styles.guia}>
          <View style={styles.guiaTopo}>
            <View style={styles.guiaIcone}>
              <MaterialCommunityIcons name="calculator-variant-outline" size={20} color="#C9D8F0" />
            </View>
            <Text style={styles.guiaTitulo}>Como é calculado o valor</Text>
          </View>
          <Text style={styles.guiaTexto}>
            O serviço é cobrado por página: preço por página × páginas do documento × número de cópias.
            Frente e verso reduz as folhas utilizadas, mas as páginas continuam a ser contabilizadas.
          </Text>
          <Text style={styles.guiaTexto}>
            Encadernação é opcional e cobrada por exemplar: 30 MT de 1 a 50 folhas, 40 MT de 51 a 100 folhas
            e 50 MT de 101 a 200 folhas. Acima de 200 folhas, solicite uma cotação.
          </Text>
        </View>

        <Text style={styles.rodape}>© {new Date().getFullYear()} EJC Print · Impressão e serviços</Text>
      </ScrollView>

      <BarraCliente ativa="Servicos" isDesktop={isDesktop} navigation={navigation} />
    </View>
  );
}

const styles = StyleSheet.create({
  ecra: { flex: 1, backgroundColor: '#EEF1F5' },
  pagina: { flex: 1 },
  conteudo: { padding: 20, paddingTop: 28, paddingBottom: 120 },
  conteudoDesktop: { maxWidth: 820, width: '100%', alignSelf: 'center', paddingTop: 40, paddingBottom: 150 },

  cabecalho: { marginBottom: 24 },
  logo: { height: 60, width: 194 },
  subtitulo: { color: colors.muted, fontSize: 13.5, marginTop: 6 },

  etapa: { color: '#1A4AA0', fontSize: 11.5, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase' },
  titulo: { color: '#0B1A33', fontSize: 30, lineHeight: 37, marginTop: 6, fontFamily: FONTE_TITULO },
  descricao: { color: '#475467', fontSize: 15, lineHeight: 22, marginTop: 6, marginBottom: 26 },

  grupo: { marginBottom: 24 },
  grupoTitulo: { color: '#334155', fontSize: 13.5, fontWeight: '700', letterSpacing: 0.3, marginBottom: 10 },
  lista: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    ...(Platform.OS === 'web' ? ({ boxShadow: '0 1px 2px rgba(15, 23, 42, 0.04)' } as any) : {}),
  },
  linha: { flexDirection: 'row', alignItems: 'flex-start', gap: 14, paddingHorizontal: 16, paddingVertical: 16 },
  linhaDivisor: { borderTopWidth: 1, borderTopColor: '#EEF2F7' },
  linhaIcone: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EAF0F8',
  },
  linhaInfo: { flex: 1, minWidth: 0 },
  servicoTitulo: { color: '#0F172A', fontSize: 15.5, lineHeight: 21, fontWeight: '700' },
  servicoDescricao: { color: colors.muted, fontSize: 13, lineHeight: 19, marginTop: 3 },
  preco: {
    minWidth: 78,
    alignItems: 'center',
    backgroundColor: '#EAF0F8',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  precoValor: { color: colors.brand, fontSize: 16, fontWeight: '800' },
  precoUnidade: { color: colors.muted, fontSize: 11, marginTop: 1 },

  guia: {
    backgroundColor: colors.brand,
    borderRadius: 18,
    padding: 20,
    marginTop: 4,
    overflow: 'hidden',
  },
  guiaTopo: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 6 },
  guiaIcone: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
  },
  guiaTitulo: { color: '#FFFFFF', fontSize: 16.5, fontFamily: FONTE_TITULO },
  guiaTexto: { color: '#DBE6F6', fontSize: 14, lineHeight: 21, marginTop: 10 },

  rodape: { textAlign: 'center', color: '#64748B', fontSize: 12, marginTop: 20 },
});
