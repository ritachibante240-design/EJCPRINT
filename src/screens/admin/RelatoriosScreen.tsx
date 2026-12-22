import React, { useCallback, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import ActionButton from '../../components/ActionButton';
import { showAppAlert } from '../../components/AppAlert';
import { colors, spacing } from '../../theme';
import { useResponsiveContent } from '../../hooks/useResponsive';
import { criarBackup } from '../../services/backupService';
import { selecionarERestaurarBackup } from '../../services/restaurarBackupService';
import { obterResumoRelatorio, PeriodoRelatorio, ResumoRelatorio } from '../../services/relatorioService';
import { formatarDinheiro } from '../../utils/formatters';

const CAPITAL_INICIAL = 27900;
// Mesma letra de títulos dos restantes ecrãs.
const FONTE_TITULO = 'FrauncesSemiBold';
const resumoInicial: ResumoRelatorio = {
  valorPedidos: 0,
  recebido: 0,
  porReceber: 0,
  saidas: 0,
  saldoMovimentos: 0,
  custosDiretos: 0,
  despesasOperacionais: 0,
  lucroOperacionalEstimado: 0,
  totalPedidos: 0,
  entregues: 0,
  cancelados: 0,
};

function dinheiro(valor: number) {
  return formatarDinheiro(valor);
}

function Linha({
  icone,
  titulo,
  valor,
}: {
  icone: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  titulo: string;
  valor: string;
}) {
  return (
    <View style={styles.row}>
      <View style={styles.rowIcon}>
        <MaterialCommunityIcons name={icone} size={21} color={colors.brand} />
      </View>
      <Text style={styles.rowTitle}>{titulo}</Text>
      <Text style={styles.rowValue}>{valor}</Text>
    </View>
  );
}

function PeriodoButton({
  titulo,
  ativo,
  onPress,
}: {
  titulo: string;
  ativo: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: ativo }}
      style={[styles.periodButton, ativo && styles.periodButtonActive]}
      onPress={onPress}
    >
      <Text style={[styles.periodText, ativo && styles.periodTextActive]}>
        {titulo}
      </Text>
    </Pressable>
  );
}

export default function RelatoriosScreen() {
  const { isDesktop } = useResponsiveContent(20);
  const [periodo, setPeriodo] = useState<PeriodoRelatorio>('MES');
  const [resumo, setResumo] = useState(resumoInicial);
  const [criandoBackup, setCriandoBackup] = useState(false);
  const [restaurando, setRestaurando] = useState(false);

  const carregar = useCallback(async () => {
    try {
      setResumo(await obterResumoRelatorio(periodo));
    } catch (error) {
      showAppAlert(
        'Relatórios indisponíveis',
        error instanceof Error ? error.message : 'Não foi possível carregar os dados online.',
      );
    }
  }, [periodo]);

  useFocusEffect(useCallback(() => { void carregar(); }, [carregar]));

  async function fazerBackup() {
    if (criandoBackup) return;
    try {
      setCriandoBackup(true);
      const resultado = await criarBackup();
      showAppAlert(
        'Backup criado',
        Platform.OS === 'web'
          ? `O ficheiro "${resultado.nome}" foi transferido para o seu computador.`
          : `O backup ${resultado.nome} foi criado. Escolha onde deseja guardá-lo.`,
      );
    } catch (error) {
      showAppAlert('Erro no backup', error instanceof Error ? error.message : 'Não foi possível criar o backup.');
    } finally {
      setCriandoBackup(false);
    }
  }

  async function restaurarBackup() {
    if (restaurando) return;
    try {
      setRestaurando(true);
      const resultado = await selecionarERestaurarBackup();
      if (resultado.cancelado) return;
      const comoAtualizar =
        Platform.OS === 'web'
          ? 'Recarregue a página para atualizar os dados.'
          : 'Feche completamente a aplicação e abra novamente.';
      const sobreEmergencia =
        Platform.OS === 'web'
          ? resultado.backupEmergencia
            ? ` Guardámos os dados anteriores em "${resultado.backupEmergencia}" (na pasta de transferências). Guarde esse ficheiro: é a forma de voltar atrás se restaurou o backup errado.`
            : ''
          : ' Os dados anteriores foram guardados numa cópia de emergência no dispositivo.';
      showAppAlert(
        'Backup restaurado',
        `O backup "${resultado.nome}" foi restaurado. ${comoAtualizar}${sobreEmergencia}`,
      );
    } catch (error) {
      showAppAlert('Erro na restauração', error instanceof Error ? error.message : 'Não foi possível restaurar o backup.');
    } finally {
      setRestaurando(false);
    }
  }

  function pedirRestauracao() {
    if (restaurando || criandoBackup) return;
    showAppAlert(
      'Restaurar uma cópia de segurança?',
      'Os dados atuais deste dispositivo serão substituídos pelos dados do backup que escolher a seguir.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Escolher backup', style: 'destructive', onPress: restaurarBackup },
      ],
      {
        tone: 'danger',
        note:
          Platform.OS === 'web'
            ? 'Antes de restaurar, descarregamos automaticamente uma cópia dos dados atuais para o seu computador, para poder voltar atrás.'
            : 'Antes de restaurar, é criada automaticamente uma cópia de segurança dos dados atuais.',
      },
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[
        styles.content,
        isDesktop && { maxWidth: 1000, width: '100%', alignSelf: 'center' },
      ]}
    >
      <View style={styles.pageHeader}>
        <Text style={styles.etapa}>Desempenho</Text>
        <Text style={styles.title}>Relatórios</Text>
        <Text style={styles.subtitle}>Acompanhe o desempenho da EJC Print.</Text>
      </View>
      <View style={styles.periodContainer}>
        <PeriodoButton titulo="Hoje" ativo={periodo === 'HOJE'} onPress={() => setPeriodo('HOJE')} />
        <PeriodoButton titulo="Este mês" ativo={periodo === 'MES'} onPress={() => setPeriodo('MES')} />
        <PeriodoButton titulo="Geral" ativo={periodo === 'GERAL'} onPress={() => setPeriodo('GERAL')} />
      </View>

      <Text style={styles.sectionTitle}>Vendas</Text>
      <View style={styles.card}>
        <Linha icone="receipt-text-outline" titulo="Valor dos pedidos" valor={dinheiro(resumo.valorPedidos)} />
        <View style={styles.separator} />
        <Linha icone="check-circle-outline" titulo="Recebido" valor={dinheiro(resumo.recebido)} />
        <View style={styles.separator} />
        <Linha icone="clock-outline" titulo="Por receber" valor={dinheiro(resumo.porReceber)} />
      </View>

      <Text style={styles.sectionTitle}>Lucro operacional estimado</Text>
      <View style={styles.card}>
        <Linha icone="wrench-outline" titulo="Custos diretos de produção" valor={`-${dinheiro(resumo.custosDiretos)}`} />
        <View style={styles.separator} />
        <Linha icone="office-building-outline" titulo="Despesas operacionais e outras" valor={`-${dinheiro(resumo.despesasOperacionais)}`} />
        <View style={styles.profitArea}>
          <Text style={styles.balanceLabel}>Estimativa: valor dos pedidos não cancelados menos custos</Text>
          <Text style={[styles.profitValue, resumo.lucroOperacionalEstimado < 0 && styles.negativeProfit]}>
            {dinheiro(resumo.lucroOperacionalEstimado)}
          </Text>
        </View>
        <Text style={styles.profitNote}>
          Compras de stock não são abatidas aqui; o custo é considerado quando o material é consumido na produção.
          Pedidos ainda não iniciados na impressão podem não ter custo direto lançado. Os custos de tinta são estimativas
          e podem não refletir o consumo real.
        </Text>
      </View>

      <Text style={styles.sectionTitle}>Movimento financeiro</Text>
      <View style={styles.card}>
        <Linha icone="arrow-down-circle-outline" titulo="Entradas confirmadas" valor={`+${dinheiro(resumo.recebido)}`} />
        <View style={styles.separator} />
        <Linha icone="arrow-up-circle-outline" titulo="Todas as saídas" valor={`-${dinheiro(resumo.saidas)}`} />
        <View style={styles.balanceArea}>
          <Text style={styles.balanceLabel}>Saldo de caixa no período</Text>
          <Text style={styles.balanceValue}>{dinheiro(resumo.saldoMovimentos)}</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Pedidos</Text>
      <View style={styles.orderStats}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{resumo.totalPedidos}</Text>
          <Text style={styles.statTitle}>Realizados</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{resumo.entregues}</Text>
          <Text style={styles.statTitle}>Entregues</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{resumo.cancelados}</Text>
          <Text style={styles.statTitle}>Cancelados</Text>
        </View>
      </View>

      {periodo === 'GERAL' && (
        <>
          <Text style={styles.sectionTitle}>Capital inicial</Text>
          <View style={styles.capitalCard}>
            <View style={styles.cardIconTile}>
              <MaterialCommunityIcons name="office-building-outline" size={24} color={colors.brand} />
            </View>
            <View style={styles.capitalTextos}>
              <Text style={styles.capitalLabel}>Investimento inicial</Text>
              <Text style={styles.capitalValue}>{dinheiro(CAPITAL_INICIAL)}</Text>
              <Text style={styles.capitalInfo}>Registado como capital inicial</Text>
            </View>
          </View>
        </>
      )}

      <View style={styles.backupCard}>
        <View style={styles.backupHeader}>
          <View style={styles.cardIconTile}>
            <MaterialCommunityIcons name="shield-check-outline" size={24} color={colors.brand} />
          </View>
          <View style={styles.backupHeaderText}>
            <Text style={styles.backupTitle}>Segurança dos dados</Text>
            <Text style={styles.backupDescription}>Crie uma cópia dos dados da EJC Print para evitar perdas.</Text>
          </View>
        </View>
        <ActionButton title="Criar backup agora" loading={criandoBackup} onPress={fazerBackup} />
        <View style={{ height: 12 }} />
        <ActionButton
          title="Restaurar backup"
          loading={restaurando}
          disabled={criandoBackup || restaurando}
          onPress={pedirRestauracao}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#EEF1F5' },
  content: { padding: 20, paddingTop: 24, paddingBottom: 110 },

  pageHeader: { marginBottom: spacing.lg },
  etapa: { color: '#1A4AA0', fontSize: 11.5, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase' },
  title: { color: '#0B1A33', fontSize: 28, lineHeight: 35, marginTop: 6, fontFamily: FONTE_TITULO },
  subtitle: { color: '#475467', fontSize: 15, lineHeight: 22, marginTop: 4 },

  periodContainer: { flexDirection: 'row', backgroundColor: colors.surface, borderWidth: 1, borderColor: '#E2E8F0', padding: 4, borderRadius: 14, marginBottom: spacing.xl, gap: 4 },
  periodButton: { flex: 1, minHeight: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 10 },
  periodButtonActive: { backgroundColor: colors.brand },
  periodText: { color: '#475467', fontWeight: '600', fontSize: 14 },
  periodTextActive: { color: colors.surface, fontWeight: '700' },

  sectionTitle: { color: '#334155', fontSize: 13.5, fontWeight: '700', marginBottom: spacing.sm, marginTop: spacing.xl },

  card: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: '#E2E8F0', padding: spacing.lg, marginBottom: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 48 },
  rowIcon: { width: 40, height: 40, borderRadius: 11, backgroundColor: '#EAF0F8', alignItems: 'center', justifyContent: 'center' },
  rowTitle: { flex: 1, color: '#334155', marginLeft: 12, fontSize: 13.5 },
  rowValue: { color: '#0F172A', fontWeight: '700', fontSize: 13.5, fontVariant: ['tabular-nums'] },
  separator: { height: 1, backgroundColor: '#EEF2F7', marginVertical: 5 },

  // Destaque navy para o saldo de caixa
  balanceArea: { backgroundColor: colors.brand, borderRadius: 14, padding: 16, marginTop: 14, overflow: 'hidden' },
  balanceLabel: { color: '#A9C3EC', fontSize: 12.5 },
  balanceValue: { color: '#FFFFFF', fontSize: 28, fontWeight: '800', marginTop: 4, fontFamily: FONTE_TITULO, fontVariant: ['tabular-nums'] },

  profitArea: { backgroundColor: colors.successSoft, borderRadius: 14, padding: 16, marginTop: 14 },
  profitValue: { color: colors.success, fontSize: 27, fontWeight: '800', marginTop: 4, fontVariant: ['tabular-nums'] },
  negativeProfit: { color: colors.danger },
  profitNote: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: spacing.md },

  orderStats: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  statCard: { flex: 1, backgroundColor: colors.surface, borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 14, padding: spacing.md, minHeight: 92, justifyContent: 'space-between' },
  statValue: { color: '#0B1A33', fontSize: 26, fontFamily: FONTE_TITULO, fontVariant: ['tabular-nums'] },
  statTitle: { color: colors.muted, fontSize: 12.5 },

  cardIconTile: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#EAF0F8', alignItems: 'center', justifyContent: 'center' },
  capitalCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 16, padding: spacing.lg, flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  capitalTextos: { flex: 1, minWidth: 0 },
  capitalLabel: { color: colors.muted, fontSize: 12.5 },
  capitalValue: { color: '#0F172A', fontSize: 22, fontWeight: '800', marginTop: 2, fontVariant: ['tabular-nums'] },
  capitalInfo: { color: colors.muted, fontSize: 12, marginTop: spacing.xs },

  backupCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 16, padding: spacing.lg, marginTop: spacing.xl, marginBottom: 30 },
  backupHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: 18 },
  backupHeaderText: { flex: 1, minWidth: 0 },
  backupTitle: { fontSize: 16, fontFamily: FONTE_TITULO, color: '#0B1A33' },
  backupDescription: { fontSize: 13, color: colors.muted, marginTop: 2, lineHeight: 19 },
});
