import { formatarDinheiro } from '../../utils/formatters';
import React, { useCallback, useState } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import {
  View,
  Text,
  StyleSheet,
  Platform,
  Pressable,
  ScrollView,
  ActivityIndicator,
} from 'react-native';

import { useFocusEffect } from '@react-navigation/native';
import { useResponsiveContent } from '../../hooks/useResponsive';
import { showAppAlert } from '../../components/AppAlert';
import { contarPagamentosPendentes } from '../../services/pagamentoService';
import { ItemStock, listarStock } from '../../services/stockService';
import { colors, spacing } from '../../theme';


import {
  obterEstatisticasPedidos,
  obterPedidosHoje,
  obterResumoFinanceiro,
  EstatisticasPedidos,
  ResumoFinanceiro,
} from '../../services/pedidoService';
import {
  obterResumoSaidas,
  ResumoSaidas,
} from '../../services/despesaService';

type NomeIcone = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

// Mesma letra de títulos dos restantes ecrãs.
const FONTE_TITULO = 'FrauncesSemiBold';

// Capital posto no negócio, fora do resultado das operações.
const INVESTIMENTO_INICIAL = 27900;

/** Linha de uma lista do painel: ícone, texto, valor opcional e seta. */
function LinhaPainel({
  icone,
  cor,
  fundo,
  titulo,
  descricao,
  valor,
  corValor,
  valorPequeno = false,
  ultima = false,
  aoAbrir,
  etiqueta,
}: {
  icone: NomeIcone;
  cor: string;
  fundo: string;
  titulo: string;
  descricao: string;
  valor?: string;
  corValor?: string;
  valorPequeno?: boolean;
  ultima?: boolean;
  aoAbrir: () => void;
  etiqueta?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiqueta ?? `${titulo}. ${descricao}`}
      onPress={aoAbrir}
      style={({ hovered }: any) => [styles.linha, ultima && styles.linhaUltima, hovered && styles.linhaHover]}
    >
      <View style={[styles.linhaIcone, { backgroundColor: fundo }]}>
        <MaterialCommunityIcons name={icone} size={21} color={cor} />
      </View>
      <View style={styles.linhaTextos}>
        <Text style={styles.linhaTitulo}>{titulo}</Text>
        <Text style={styles.linhaDescricao}>{descricao}</Text>
      </View>
      {valor !== undefined && (
        <Text
          style={[
            styles.linhaValor,
            valorPequeno && styles.linhaValorPequeno,
            corValor ? { color: corValor } : null,
          ]}
        >
          {valor}
        </Text>
      )}
      <MaterialCommunityIcons name="chevron-right" size={20} color={colors.subtle} />
    </Pressable>
  );
}

/** Linha de valor do bloco financeiro. */
function LinhaValor({
  rotulo,
  valor,
  cor,
  destaque = false,
}: {
  rotulo: string;
  valor: string;
  cor?: string;
  destaque?: boolean;
}) {
  return (
    <View style={styles.valorLinha}>
      <Text style={[styles.valorRotulo, destaque && styles.valorRotuloDestaque]}>{rotulo}</Text>
      <Text style={[styles.valorValor, cor ? { color: cor } : null]}>{valor}</Text>
    </View>
  );
}

const estatisticasIniciais: EstatisticasPedidos = {
  totalPedidos: 0,
  pedidosPendentes: 0,
  pedidosEntregues: 0,
  emProducao: 0,
  valorTotal: 0,
  cancelados: 0,
};

export default function DashboardScreen({
  navigation,
}: any) {
  const { contentStyle } = useResponsiveContent(20);
  const [pedidosHoje, setPedidosHoje] = useState(0);
  const [pagamentosPendentes, setPagamentosPendentes] = useState(0);
  const [stockBaixo, setStockBaixo] = useState(0);
  const [itensStockBaixo, setItensStockBaixo] = useState<ItemStock[]>([]);
  const [estatisticas, setEstatisticas] =
    useState<EstatisticasPedidos>(estatisticasIniciais);

  const [financeiro, setFinanceiro] =
    useState<ResumoFinanceiro>({
      valorPedidos: 0,
      valorRecebido: 0,
      valorPendente: 0,
    });

  const [resumoSaidas, setResumoSaidas] =
    useState<ResumoSaidas>({
      comprasStock: 0,
      despesasOperacionais: 0,
      outros: 0,
      totalSaidas: 0,
    });

  const [carregando, setCarregando] =
    useState(true);

  async function carregarDashboard() {
    try {
      const [dadosEstatisticas, dadosFinanceiros, saidas, totalHoje, pendentes, stock] = await Promise.all([
        obterEstatisticasPedidos(),
        obterResumoFinanceiro(),
        obterResumoSaidas(),
        obterPedidosHoje(),
        contarPagamentosPendentes(),
        listarStock(),
      ]);

      setEstatisticas(dadosEstatisticas);
      setFinanceiro(dadosFinanceiros);
      setResumoSaidas(saidas);
      setPedidosHoje(totalHoje);
      setPagamentosPendentes(pendentes);
      const itensBaixos = stock.filter((item) => item.quantidade <= item.stock_minimo);
      setItensStockBaixo(itensBaixos);
      setStockBaixo(itensBaixos.length);
    } catch (erro) {
      console.error(
        'Erro ao carregar Dashboard:',
        erro
      );
      showAppAlert('Dashboard indisponível', erro instanceof Error ? erro.message : 'Não foi possível carregar os dados online.');
    } finally {
      setCarregando(false);
    }
  }

  useFocusEffect(
    useCallback(() => {
      carregarDashboard();
    }, [])
  );

  const resultadoAtualCentavos =
    Math.round(financeiro.valorRecebido * 100) -
    Math.round(resumoSaidas.totalSaidas * 100);
  const resultadoAtual = resultadoAtualCentavos / 100;

  if (carregando) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" />

        <Text style={styles.loadingText}>
          A carregar Dashboard...
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.content, contentStyle]}
    >
      <Text style={styles.etapa}>Painel de gestão</Text>
      <Text style={styles.title}>Visão geral</Text>
      <Text style={styles.subtitle}>Como está a EJC Print hoje.</Text>

      {/* Cartão de destaque: o que o administrador precisa de saber ao abrir o painel. */}
      <View style={styles.destaque}>
        <View pointerEvents="none" style={styles.luz} />
        <Text style={styles.destaqueEtapa}>Hoje</Text>
        <Text style={styles.destaqueValor}>
          {pedidosHoje} {pedidosHoje === 1 ? 'pedido' : 'pedidos'}
        </Text>
        <Text style={styles.destaqueNota}>Recebidos hoje na papelaria.</Text>
        <View style={styles.destaqueLinha}>
          <View style={styles.destaqueItem}>
            <Text style={styles.destaqueItemRotulo}>Recebido</Text>
            <Text style={styles.destaqueItemValor}>{formatarDinheiro(financeiro.valorRecebido)}</Text>
          </View>
          <View style={styles.destaqueDivisor} />
          <View style={styles.destaqueItem}>
            <Text style={styles.destaqueItemRotulo}>Por receber</Text>
            <Text style={styles.destaqueItemValor}>{formatarDinheiro(financeiro.valorPendente)}</Text>
          </View>
        </View>
      </View>

      <Text style={styles.sectionTitle}>A precisar de atenção</Text>
      <View style={styles.lista}>
        <LinhaPainel
          icone="clipboard-list-outline"
          cor={colors.info}
          fundo="#E0F2FE"
          titulo="Pedidos de hoje"
          descricao="Pedidos recebidos hoje"
          valor={String(pedidosHoje)}
          aoAbrir={() => navigation.getParent()?.navigate('PedidosAdmin')}
          etiqueta={`${pedidosHoje} pedidos recebidos hoje. Abrir pedidos.`}
        />
        <LinhaPainel
          icone="clock-outline"
          cor={colors.warning}
          fundo={colors.warningSoft}
          titulo="Pagamentos pendentes"
          descricao="Aguardam análise"
          valor={String(pagamentosPendentes)}
          corValor={pagamentosPendentes > 0 ? colors.warning : undefined}
          aoAbrir={() => navigation.getParent()?.navigate('PagamentosPendentes')}
          etiqueta={`${pagamentosPendentes} pagamentos pendentes. Abrir pagamentos pendentes.`}
        />
        <LinhaPainel
          icone="cash-multiple"
          cor={colors.success}
          fundo={colors.successSoft}
          titulo="Vendas recebidas"
          descricao="Total acumulado"
          valor={formatarDinheiro(financeiro.valorRecebido)}
          valorPequeno
          aoAbrir={() => navigation.getParent()?.navigate('Vendas')}
          etiqueta={`Vendas recebidas: ${formatarDinheiro(financeiro.valorRecebido)}. Abrir vendas.`}
        />
        <LinhaPainel
          icone="package-variant-closed"
          cor={colors.danger}
          fundo={colors.dangerSoft}
          titulo="Stock baixo"
          descricao="Materiais no mínimo ou abaixo"
          valor={String(stockBaixo)}
          corValor={stockBaixo > 0 ? colors.danger : undefined}
          ultima
          aoAbrir={() => navigation.getParent()?.navigate('Stock')}
          etiqueta={`${stockBaixo} materiais com stock baixo. Abrir materiais.`}
        />
      </View>

      {itensStockBaixo.length > 0 && (
        <Pressable
          style={({ hovered }: any) => [styles.aviso, hovered && styles.avisoHover]}
          onPress={() => navigation.getParent()?.navigate('Stock')}
          accessibilityRole="button"
          accessibilityLabel={`${itensStockBaixo.length} materiais com stock baixo. Abrir gestão de stock.`}
        >
          <View style={styles.avisoTopo}>
            <MaterialCommunityIcons name="alert-outline" size={20} color={colors.warning} />
            <Text style={styles.avisoTitulo}>Atenção: stock baixo</Text>
            <View style={styles.avisoContador}>
              <Text style={styles.avisoContadorTexto}>{itensStockBaixo.length}</Text>
            </View>
          </View>
          {itensStockBaixo.slice(0, 4).map((item) => (
            <View key={String(item.id)} style={styles.avisoItem}>
              <Text style={styles.avisoItemNome}>{item.nome}</Text>
              <Text style={styles.avisoItemValor}>
                {item.quantidade} {item.unidade} (mínimo {item.stock_minimo})
              </Text>
            </View>
          ))}
          {itensStockBaixo.length > 4 && (
            <Text style={styles.avisoMais}>
              +{itensStockBaixo.length - 4} {itensStockBaixo.length - 4 === 1 ? 'material' : 'materiais'} com stock baixo
            </Text>
          )}
          <View style={styles.avisoAcao}>
            <Text style={styles.avisoAcaoTexto}>Abrir materiais para repor</Text>
            <MaterialCommunityIcons name="arrow-right" size={16} color={colors.brand} />
          </View>
        </Pressable>
      )}

      <Text style={styles.sectionTitle}>Estado dos pedidos</Text>
      <View style={styles.estados}>
        <View style={styles.estado}>
          <Text style={styles.estadoRotulo}>Em produção</Text>
          <Text style={styles.estadoValor}>{estatisticas.emProducao}</Text>
        </View>
        <View style={styles.estadoDivisor} />
        <View style={styles.estado}>
          <Text style={styles.estadoRotulo}>Por acompanhar</Text>
          <Text style={styles.estadoValor}>{estatisticas.pedidosPendentes}</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Financeiro</Text>
      <View style={styles.financeiro}>
        <Text style={styles.financeiroGrupo}>Entradas</Text>
        <LinhaValor rotulo="Valor dos pedidos" valor={formatarDinheiro(financeiro.valorPedidos)} />
        <LinhaValor rotulo="Recebido" valor={formatarDinheiro(financeiro.valorRecebido)} cor={colors.success} />
        <LinhaValor rotulo="Por receber" valor={formatarDinheiro(financeiro.valorPendente)} cor={colors.warning} />

        <Text style={[styles.financeiroGrupo, styles.financeiroGrupoSaidas]}>Saídas</Text>
        <LinhaValor rotulo="Compra de stock" valor={`- ${formatarDinheiro(resumoSaidas.comprasStock)}`} cor={colors.warning} />
        <LinhaValor rotulo="Despesas operacionais" valor={`- ${formatarDinheiro(resumoSaidas.despesasOperacionais)}`} cor={colors.danger} />
        <LinhaValor rotulo="Outros" valor={`- ${formatarDinheiro(resumoSaidas.outros)}`} />
        <LinhaValor rotulo="Total de saídas" valor={`- ${formatarDinheiro(resumoSaidas.totalSaidas)}`} cor={colors.danger} destaque />

        <View style={styles.separador} />
        <View style={styles.resultado}>
          <Text style={styles.resultadoRotulo}>Resultado atual</Text>
          <Text style={[styles.resultadoValor, resultadoAtual < 0 && styles.resultadoNegativo]}>
            {formatarDinheiro(resultadoAtual)}
          </Text>
        </View>
      </View>

      <View style={styles.investimento}>
        <View style={styles.investimentoTopo}>
          <MaterialCommunityIcons name="bank-outline" size={18} color={colors.muted} />
          <Text style={styles.investimentoRotulo}>Investimento inicial</Text>
        </View>
        <Text style={styles.investimentoValor}>{formatarDinheiro(INVESTIMENTO_INICIAL)}</Text>
        <Text style={styles.investimentoNota}>Mantido separadamente do resultado operacional.</Text>
      </View>

      <Text style={styles.sectionTitle}>Acesso rápido</Text>
      <View style={styles.lista}>
        <LinhaPainel
          icone="clipboard-list-outline"
          cor={colors.brand}
          fundo="#EAF0F8"
          titulo="Gerir pedidos"
          descricao="Consultar e atualizar pedidos dos clientes"
          aoAbrir={() => navigation.navigate('PedidosAdmin')}
        />
        <LinhaPainel
          icone="cash-multiple"
          cor={colors.brand}
          fundo="#EAF0F8"
          titulo="Vendas e pagamentos"
          descricao="Registar e consultar pagamentos"
          aoAbrir={() => navigation.navigate('Vendas')}
        />
        <LinhaPainel
          icone="receipt-text-outline"
          cor={colors.brand}
          fundo="#EAF0F8"
          titulo="Despesas"
          descricao="Registar papel, tinta e outros gastos"
          aoAbrir={() => navigation.navigate('Despesas')}
        />
        <LinhaPainel
          icone="package-variant-closed"
          cor={colors.brand}
          fundo="#EAF0F8"
          titulo="Stock"
          descricao="Controlar papel, tinta e materiais"
          aoAbrir={() => navigation.navigate('Stock')}
        />
        <LinhaPainel
          icone="history"
          cor={colors.brand}
          fundo="#EAF0F8"
          titulo="Histórico de alterações"
          descricao="Consultar alterações de pedidos, pagamentos e stock"
          ultima
          aoAbrir={() => navigation.getParent()?.navigate('HistoricoAdmin')}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#EEF1F5' },
  content: { padding: 20, paddingTop: 24, paddingBottom: 48, width: '100%' },

  etapa: { color: '#1A4AA0', fontSize: 11.5, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase' },
  title: { color: '#0B1A33', fontSize: 28, lineHeight: 35, marginTop: 6, fontFamily: FONTE_TITULO },
  subtitle: { color: '#475467', fontSize: 15, lineHeight: 22, marginTop: 4 },
  sectionTitle: {
    color: '#334155',
    fontSize: 13.5,
    fontWeight: '700',
    marginTop: spacing.xxl,
    marginBottom: spacing.sm,
  },

  // Cartão de destaque
  destaque: {
    backgroundColor: colors.brand,
    borderRadius: 18,
    padding: spacing.lg,
    marginTop: spacing.xl,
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
  destaqueValor: { color: '#FFFFFF', fontSize: 30, lineHeight: 38, marginTop: 6, fontFamily: FONTE_TITULO },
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
  destaqueItemValor: { color: '#FFFFFF', fontSize: 17, fontWeight: '800', marginTop: 3, fontVariant: ['tabular-nums'] },

  // Listas de linhas
  lista: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
  },
  linha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 72,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF2F7',
    ...(Platform.OS === 'web'
      ? ({ transitionProperty: 'background-color', transitionDuration: '150ms' } as any)
      : {}),
  },
  linhaUltima: { borderBottomWidth: 0 },
  linhaHover: { backgroundColor: '#F8FAFC' },
  linhaIcone: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  linhaTextos: { flex: 1, minWidth: 0 },
  linhaTitulo: { color: '#0F172A', fontSize: 14.5, fontWeight: '700' },
  linhaDescricao: { color: colors.muted, fontSize: 12.5, lineHeight: 18, marginTop: 2 },
  linhaValor: { color: colors.brand, fontSize: 20, fontWeight: '800', fontVariant: ['tabular-nums'] },
  linhaValorPequeno: { fontSize: 15 },

  // Aviso de stock
  aviso: {
    backgroundColor: colors.warningSoft,
    borderColor: '#F3D08A',
    borderWidth: 1,
    borderRadius: 16,
    padding: spacing.lg,
    marginTop: spacing.md,
  },
  avisoHover: { ...(Platform.OS === 'web' ? ({ backgroundColor: '#FDF2DC' } as any) : {}) },
  avisoTopo: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  avisoTitulo: { color: '#8A5B00', fontSize: 14.5, fontWeight: '700', flex: 1 },
  avisoContador: { backgroundColor: '#8A5B00', borderRadius: 999, minWidth: 24, paddingHorizontal: 7, paddingVertical: 2 },
  avisoContadorTexto: { color: '#FFFFFF', fontSize: 12, fontWeight: '700', textAlign: 'center' },
  avisoItem: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginTop: 5 },
  avisoItemNome: { color: '#573A00', fontSize: 13, flexShrink: 1 },
  avisoItemValor: { color: '#573A00', fontSize: 13, fontWeight: '600', fontVariant: ['tabular-nums'] },
  avisoMais: { color: '#8A5B00', fontSize: 12.5, marginTop: 6 },
  avisoAcao: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: spacing.md },
  avisoAcaoTexto: { color: colors.brand, fontSize: 13, fontWeight: '700' },

  // Estado dos pedidos
  estados: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: spacing.lg,
  },
  estado: { flex: 1, minWidth: 0 },
  estadoDivisor: { width: 1, backgroundColor: '#EEF2F7', marginHorizontal: spacing.lg },
  estadoRotulo: { color: colors.muted, fontSize: 13 },
  estadoValor: { color: colors.brand, fontSize: 26, fontWeight: '800', marginTop: 4, fontVariant: ['tabular-nums'] },

  // Financeiro
  financeiro: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: spacing.lg,
  },
  financeiroGrupo: {
    color: colors.subtle,
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: spacing.sm,
  },
  financeiroGrupoSaidas: { marginTop: spacing.lg },
  valorLinha: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, paddingVertical: 5 },
  valorRotulo: { color: colors.muted, fontSize: 14, flexShrink: 1 },
  valorRotuloDestaque: { color: '#0F172A', fontWeight: '700' },
  valorValor: { color: '#0F172A', fontSize: 14, fontWeight: '700', fontVariant: ['tabular-nums'] },
  separador: { height: 1, backgroundColor: '#E2E8F0', marginVertical: spacing.md },
  resultado: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  resultadoRotulo: { color: '#0F172A', fontSize: 16, fontWeight: '700' },
  resultadoValor: { color: colors.success, fontSize: 22, fontWeight: '800', fontVariant: ['tabular-nums'] },
  resultadoNegativo: { color: colors.danger },

  // Investimento
  investimento: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: spacing.lg,
    marginTop: spacing.md,
  },
  investimentoTopo: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  investimentoRotulo: { color: colors.muted, fontSize: 13 },
  investimentoValor: { color: colors.brand, fontSize: 24, fontWeight: '800', marginTop: 6, fontVariant: ['tabular-nums'] },
  investimentoNota: { color: colors.subtle, fontSize: 12, lineHeight: 17, marginTop: 4 },

  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#EEF1F5' },
  loadingText: { marginTop: 10, color: colors.muted },
});
