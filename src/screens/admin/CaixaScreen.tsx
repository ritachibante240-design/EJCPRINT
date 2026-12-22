import { formatarDinheiro } from '../../utils/formatters';
import { colors, spacing } from '../../theme';
import React, { useCallback, useState } from 'react';
import {
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { showAppAlert } from '../../components/AppAlert';
import { useResponsiveContent } from '../../hooks/useResponsive';
import {
  MovimentoCaixa,
  listarMovimentosCaixa,
  obterResumoCaixa,
} from '../../services/caixaService';
import { contarPagamentosPendentes } from '../../services/pagamentoService';

// Mesma letra de títulos dos restantes ecrãs.
const FONTE_TITULO = 'FrauncesSemiBold';

export default function CaixaScreen({ navigation }: any) {
  const { isDesktop } = useResponsiveContent(20);
  const [entradas, setEntradas] = useState(0);
  const [saidas, setSaidas] = useState(0);
  const [saldo, setSaldo] = useState(0);
  const [porReceber, setPorReceber] = useState(0);
  const [movimentos, setMovimentos] = useState<MovimentoCaixa[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [pagamentosPendentes, setPagamentosPendentes] = useState(0);

  const carregar = useCallback(async () => {
    try {
      setCarregando(true);
      const [resumo, lista] = await Promise.all([
        obterResumoCaixa(),
        listarMovimentosCaixa(),
      ]);
      setPagamentosPendentes(await contarPagamentosPendentes());
      setEntradas(resumo.entradas);
      setSaidas(resumo.saidas);
      setSaldo(resumo.saldo);
      setPorReceber(resumo.porReceber);
      setMovimentos(lista);
    } catch (error) {
      showAppAlert('Caixa indisponível', error instanceof Error ? error.message : 'Não foi possível carregar os dados online.');
    } finally {
      setCarregando(false);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    carregar();
  }, [carregar]));

  const dinheiro = (valor: number | null | undefined) => formatarDinheiro(valor);

  return (
    <View style={styles.container}>
      <FlatList
        data={movimentos}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl refreshing={carregando} onRefresh={carregar} />
        }
        contentContainerStyle={[styles.content, isDesktop && { maxWidth: 1000, width: '100%', alignSelf: 'center' }]}
        ListHeaderComponent={
          <>
            <View style={styles.pageHeader}>
              <Text style={styles.etapa}>Gestão financeira</Text>
              <Text style={styles.title}>Caixa</Text>
              <Text style={styles.subtitle}>Todo o dinheiro da EJC Print num só lugar.</Text>
            </View>

            {pagamentosPendentes > 0 && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${pagamentosPendentes} pagamentos para analisar. Ver comprovativos.`}
                style={styles.aviso}
                onPress={() => navigation.getParent()?.getParent()?.navigate('PagamentosPendentes')}
              >
                <View style={styles.avisoIcone}>
                  <MaterialCommunityIcons name="receipt-text-outline" size={22} color="#8A5B00" />
                </View>
                <View style={styles.avisoTextos}>
                  <Text style={styles.avisoTitulo}>
                    {pagamentosPendentes === 1 ? '1 pagamento para analisar' : `${pagamentosPendentes} pagamentos para analisar`}
                  </Text>
                  <Text style={styles.avisoSub}>Toque para verificar os comprovativos.</Text>
                </View>
                <MaterialCommunityIcons name="chevron-right" size={24} color="#8A5B00" />
              </Pressable>
            )}

            {/* Cartão de destaque: o saldo é a primeira coisa a ver ao abrir a caixa. */}
            <View style={styles.destaque}>
              <View style={styles.luz} pointerEvents="none" />
              <Text style={styles.destaqueEtapa}>Saldo dos movimentos</Text>
              <Text style={styles.destaqueValor}>{dinheiro(saldo)}</Text>
              <Text style={styles.destaqueNota}>Entradas menos saídas registadas.</Text>
              <View style={styles.destaqueLinha}>
                <View style={styles.destaqueItem}>
                  <Text style={styles.destaqueItemRotulo}>Entrou</Text>
                  <Text style={[styles.destaqueItemValor, styles.verde]}>+ {dinheiro(entradas)}</Text>
                </View>
                <View style={styles.destaqueDivisor} />
                <View style={styles.destaqueItem}>
                  <Text style={styles.destaqueItemRotulo}>Saiu</Text>
                  <Text style={[styles.destaqueItemValor, styles.vermelhoClaro]}>- {dinheiro(saidas)}</Text>
                </View>
              </View>
            </View>

            <View style={styles.aReceber}>
              <View style={styles.aReceberIcone}>
                <MaterialCommunityIcons name="clock-outline" size={22} color={colors.warning} />
              </View>
              <View style={styles.aReceberTextos}>
                <Text style={styles.aReceberRotulo}>A receber de clientes</Text>
                <Text style={styles.aReceberNota}>Pedidos entregues ou em curso ainda por pagar.</Text>
              </View>
              <Text style={styles.aReceberValor}>{dinheiro(porReceber)}</Text>
            </View>

            <View style={styles.actions}>
              <Pressable accessibilityRole="button" style={styles.primaryButton} onPress={() => navigation.navigate('Vendas')}>
                <MaterialCommunityIcons name="plus-circle-outline" size={21} color={colors.surface} />
                <Text style={styles.primaryText}>Receber pagamento</Text>
              </Pressable>
              <Pressable accessibilityRole="button" style={styles.secondaryButton} onPress={() => navigation.navigate('Despesas')}>
                <MaterialCommunityIcons name="minus-circle-outline" size={21} color={colors.brand} />
                <Text style={styles.secondaryText}>Registar saída</Text>
              </Pressable>
            </View>

            <Text style={styles.sectionTitle}>Movimentos recentes</Text>
          </>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <View style={styles.emptyIcone}>
              <MaterialCommunityIcons name="receipt-text-outline" size={34} color="#94A3B8" />
            </View>
            <Text style={styles.emptyTitulo}>Sem movimentos</Text>
            <Text style={styles.emptyText}>Os pagamentos e saídas aparecem aqui assim que forem registados.</Text>
          </View>
        }
        renderItem={({ item }) => {
          const entrada = item.tipo === 'ENTRADA';
          return (
            <View style={styles.movement}>
              <View style={[styles.movementIcon, entrada ? styles.entryIcon : styles.exitIcon]}>
                <MaterialCommunityIcons
                  name={entrada ? 'arrow-bottom-left' : 'arrow-top-right'}
                  size={20}
                  color={entrada ? colors.success : colors.danger}
                />
              </View>
              <View style={styles.movementInfo}>
                <Text style={styles.movementTitle}>{item.descricao}</Text>
                <Text style={styles.movementDetail}>{item.detalhe}</Text>
              </View>
              <Text style={[styles.movementValue, entrada ? styles.green : styles.red]}>
                {entrada ? '+' : '-'} {dinheiro(item.valor)}
              </Text>
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#EEF1F5' },
  content: { padding: 20, paddingTop: 24, paddingBottom: 110, width: '100%' },

  pageHeader: { marginBottom: spacing.lg },
  etapa: { color: '#1A4AA0', fontSize: 11.5, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase' },
  title: { color: '#0B1A33', fontSize: 28, lineHeight: 35, marginTop: 6, fontFamily: FONTE_TITULO },
  subtitle: { color: '#475467', fontSize: 15, lineHeight: 22, marginTop: 4 },

  // Aviso de pagamentos pendentes
  aviso: {
    backgroundColor: colors.warningSoft,
    borderColor: '#F3D08A',
    borderWidth: 1,
    borderRadius: 16,
    padding: spacing.md,
    marginBottom: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 68,
  },
  avisoIcone: { width: 42, height: 42, borderRadius: 12, backgroundColor: '#FBE7BE', alignItems: 'center', justifyContent: 'center' },
  avisoTextos: { flex: 1, minWidth: 0 },
  avisoTitulo: { color: '#8A5B00', fontSize: 14.5, fontWeight: '700' },
  avisoSub: { color: '#8A5B00', fontSize: 12.5, marginTop: 2 },

  // Cartão de destaque (saldo)
  destaque: {
    backgroundColor: colors.brand,
    borderRadius: 18,
    padding: spacing.lg,
    overflow: 'hidden',
  },
  luz: {
    position: 'absolute',
    width: 360,
    height: 360,
    borderRadius: 9999,
    backgroundColor: '#1F4E9C',
    right: -150,
    top: -140,
    opacity: 0.35,
    ...(Platform.OS === 'web' ? ({ filter: 'blur(80px)' } as any) : { opacity: 0.12 }),
  },
  destaqueEtapa: { color: '#A9C3EC', fontSize: 11.5, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase' },
  destaqueValor: { color: '#FFFFFF', fontSize: 32, lineHeight: 40, marginTop: 6, fontFamily: FONTE_TITULO },
  destaqueNota: { color: '#DBE6F6', fontSize: 14, marginTop: 2 },
  destaqueLinha: {
    flexDirection: 'row',
    alignItems: 'stretch',
    marginTop: spacing.lg,
    paddingTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.14)',
  },
  destaqueItem: { flex: 1, minWidth: 0 },
  destaqueDivisor: { width: 1, backgroundColor: 'rgba(255,255,255,0.14)', marginHorizontal: spacing.lg },
  destaqueItemRotulo: { color: '#A9C3EC', fontSize: 12.5 },
  destaqueItemValor: { fontSize: 18, fontWeight: '800', marginTop: 3, fontVariant: ['tabular-nums'] },
  verde: { color: '#57D9A3' },
  vermelhoClaro: { color: '#FF9B9B' },

  // A receber
  aReceber: {
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginTop: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  aReceberIcone: { width: 42, height: 42, borderRadius: 12, backgroundColor: colors.warningSoft, alignItems: 'center', justifyContent: 'center' },
  aReceberTextos: { flex: 1, minWidth: 0 },
  aReceberRotulo: { color: '#0F172A', fontSize: 14.5, fontWeight: '700' },
  aReceberNota: { color: colors.muted, fontSize: 12.5, lineHeight: 18, marginTop: 2 },
  aReceberValor: { color: colors.brand, fontSize: 20, fontWeight: '800', fontVariant: ['tabular-nums'] },

  // Acções
  actions: { marginTop: spacing.lg, gap: spacing.sm },
  primaryButton: { backgroundColor: colors.brand, minHeight: 52, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  primaryText: { color: colors.surface, fontWeight: '700', fontSize: 15 },
  secondaryButton: { backgroundColor: colors.surface, minHeight: 52, borderRadius: 12, borderWidth: 1, borderColor: '#D5DEEA', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  secondaryText: { color: colors.brand, fontWeight: '700', fontSize: 15 },

  sectionTitle: {
    color: '#334155',
    fontSize: 13.5,
    fontWeight: '700',
    marginTop: spacing.xxl,
    marginBottom: spacing.sm,
  },

  // Movimentos
  movement: { backgroundColor: colors.surface, padding: spacing.md, borderRadius: 14, borderWidth: 1, borderColor: '#E2E8F0', marginBottom: spacing.sm, flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  movementIcon: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  entryIcon: { backgroundColor: colors.successSoft },
  exitIcon: { backgroundColor: colors.dangerSoft },
  movementInfo: { flex: 1, minWidth: 0 },
  movementTitle: { color: '#0F172A', fontWeight: '700', fontSize: 14.5 },
  movementDetail: { color: colors.muted, fontSize: 12.5, marginTop: 2 },
  movementValue: { fontWeight: '800', fontSize: 14.5, fontVariant: ['tabular-nums'] },
  green: { color: colors.success },
  red: { color: colors.danger },

  // Estado vazio
  empty: { alignItems: 'center', paddingVertical: 36, paddingHorizontal: 20, backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: '#E2E8F0' },
  emptyIcone: { width: 60, height: 60, borderRadius: 16, backgroundColor: '#EEF2F7', alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md },
  emptyTitulo: { color: '#0B1A33', fontSize: 17, fontFamily: FONTE_TITULO },
  emptyText: { color: colors.muted, fontSize: 13.5, lineHeight: 20, marginTop: 4, textAlign: 'center' },
});
