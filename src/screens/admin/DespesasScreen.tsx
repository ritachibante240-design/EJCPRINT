import { formatarDinheiro } from '../../utils/formatters';
import { showAppAlert } from '../../components/AppAlert';
import TextInput from '../../components/AppTextInput';
import { colors, spacing } from '../../theme';
import React, { useCallback, useState } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  FlatList,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';

import { useFocusEffect } from '@react-navigation/native';
import { useResponsiveContent } from '../../hooks/useResponsive';

import {
  criarDespesa,
  listarDespesas,
  Despesa,
  TipoSaida,
} from '../../services/despesaService';

// Mesma letra de títulos dos restantes ecrãs.
const FONTE_TITULO = 'FrauncesSemiBold';

const tipos: { id: TipoSaida; nome: string }[] = [
  { id: 'COMPRA_STOCK', nome: 'Compra de stock' },
  { id: 'DESPESA_OPERACIONAL', nome: 'Despesa operacional' },
  { id: 'OUTRO', nome: 'Outro' },
];

const categorias = [
  'Papel',
  'Tinta',
  'Encadernação',
  'Manutenção',
  'Equipamento',
  'Outros',
];

export default function DespesasScreen() {
  const { isDesktop } = useResponsiveContent(20);
  const [descricao, setDescricao] = useState('');
  const [valor, setValor] = useState('');
  const [tipo, setTipo] = useState<TipoSaida>('DESPESA_OPERACIONAL');
  const [categoria, setCategoria] = useState('Papel');
  const [despesas, setDespesas] = useState<Despesa[]>([]);

  async function carregar() {
    try {
      const dados = await listarDespesas();
      setDespesas(dados);
    } catch (erro) {
      showAppAlert('Despesas indisponíveis', erro instanceof Error ? erro.message : 'Não foi possível carregar as despesas online.');
    }
  }

  useFocusEffect(
    useCallback(() => {
      carregar();
    }, [])
  );

  async function guardar() {
    const valorNumero = Number(valor.replace(',', '.'));

    if (!descricao.trim()) {
      showAppAlert('Atenção', 'Informe a descrição da despesa.');
      return;
    }

    if (!Number.isFinite(valorNumero) || valorNumero <= 0) {
      showAppAlert('Atenção', 'Informe um valor válido.');
      return;
    }

    try {
      await criarDespesa(descricao.trim(), categoria, tipo, valorNumero);
      setDescricao('');
      setValor('');
      await carregar();
      showAppAlert('Despesa registada', `${formatarDinheiro(valorNumero)}`);
    } catch (erro) {
      console.error(erro);
      showAppAlert('Erro', 'Não foi possível guardar a despesa.');
    }
  }

  const totalCentavos = despesas.reduce(
    (soma, item) => soma + Math.round(item.valor * 100),
    0
  );
  const total = totalCentavos / 100;

  function nomeTipo(t: TipoSaida) {
    return t === 'COMPRA_STOCK'
      ? 'Compra de stock'
      : t === 'DESPESA_OPERACIONAL'
        ? 'Despesa operacional'
        : 'Outro';
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <FlatList
        keyboardShouldPersistTaps="handled"
        style={styles.container}
        contentContainerStyle={[styles.content, isDesktop && { maxWidth: 1000, width: '100%', alignSelf: 'center' }]}
        data={despesas}
        keyExtractor={(item) => item.id.toString()}
        ListHeaderComponent={
          <>
            <View style={styles.pageHeader}>
              <Text style={styles.etapa}>Gestão financeira</Text>
              <Text style={styles.title}>Despesas</Text>
              <Text style={styles.subtitle}>Registe os gastos da EJC Print.</Text>
            </View>

            {/* Cartão de destaque: total de saídas registadas. */}
            <View style={styles.destaque}>
              <View style={styles.luz} pointerEvents="none" />
              <Text style={styles.destaqueRotulo}>Total de despesas</Text>
              <Text style={styles.destaqueValor}>{formatarDinheiro(total)}</Text>
              <Text style={styles.destaqueNota}>Soma de tudo o que saiu da papelaria.</Text>
            </View>

            <View style={[styles.form, isDesktop && styles.formDesktop]}>
              <View style={styles.formHeading}>
                <View style={styles.formIcon}>
                  <MaterialCommunityIcons name="receipt-text-outline" size={21} color={colors.brand} />
                </View>
                <View style={styles.formHeadingCopy}>
                  <Text style={styles.formTitle}>Registar despesa</Text>
                  <Text style={styles.formDescription}>Preencha os detalhes do gasto para o guardar no histórico.</Text>
                </View>
              </View>

              <Text style={styles.label}>Descrição</Text>
              <TextInput
                style={styles.input}
                placeholder="Descrição da despesa"
                value={descricao}
                onChangeText={setDescricao}
              />

              <Text style={styles.label}>Tipo de saída</Text>
              <View style={styles.categories}>
                {tipos.map((item) => (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: tipo === item.id }}
                    key={item.id}
                    style={[styles.category, tipo === item.id && styles.categorySelected]}
                    onPress={() => setTipo(item.id)}
                  >
                    <Text style={[styles.categoryText, tipo === item.id && styles.categoryTextSelected]}>
                      {item.nome}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text style={styles.label}>Categoria</Text>
              <View style={styles.categories}>
                {categorias.map((item) => (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: categoria === item }}
                    key={item}
                    style={[styles.category, categoria === item && styles.categorySelected]}
                    onPress={() => setCategoria(item)}
                  >
                    <Text style={[styles.categoryText, categoria === item && styles.categoryTextSelected]}>
                      {item}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text style={styles.label}>Valor</Text>
              <TextInput
                style={styles.input}
                placeholder="Valor em MT"
                keyboardType="decimal-pad"
                value={valor}
                onChangeText={setValor}
              />

              <Pressable accessibilityRole="button" style={styles.button} onPress={guardar}>
                <MaterialCommunityIcons name="plus-circle-outline" size={20} color={colors.surface} />
                <Text style={styles.buttonText}>Registar despesa</Text>
              </Pressable>
            </View>

            <Text style={styles.sectionTitle}>Histórico</Text>
          </>
        }
        renderItem={({ item }) => (
          <View style={styles.expenseCard}>
            <View style={styles.expenseIcon}>
              <MaterialCommunityIcons name="arrow-top-right" size={20} color={colors.danger} />
            </View>
            <View style={styles.expenseDetails}>
              <Text style={styles.expenseName}>{item.descricao}</Text>
              <Text style={styles.expenseCategory}>
                {nomeTipo(item.tipo)} · {item.categoria}
              </Text>
            </View>
            <Text style={styles.expenseValue}>- {formatarDinheiro(item.valor)}</Text>
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <View style={styles.emptyIcone}>
              <MaterialCommunityIcons name="receipt-text-outline" size={32} color="#94A3B8" />
            </View>
            <Text style={styles.emptyTitulo}>Sem despesas</Text>
            <Text style={styles.emptyText}>As saídas que registar aparecem aqui.</Text>
          </View>
        }
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#EEF1F5' },
  content: { padding: 20, paddingTop: 24, paddingBottom: 110 },

  pageHeader: { marginBottom: spacing.lg },
  etapa: { color: '#1A4AA0', fontSize: 11.5, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase' },
  title: { color: '#0B1A33', fontSize: 28, lineHeight: 35, marginTop: 6, fontFamily: FONTE_TITULO },
  subtitle: { color: '#475467', fontSize: 15, lineHeight: 22, marginTop: 4 },

  // Cartão de destaque (total)
  destaque: { backgroundColor: colors.brand, borderRadius: 18, padding: spacing.lg, marginBottom: spacing.md, overflow: 'hidden' },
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
  destaqueRotulo: { color: '#A9C3EC', fontSize: 11.5, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase' },
  destaqueValor: { color: '#FFFFFF', fontSize: 32, lineHeight: 40, marginTop: 6, fontFamily: FONTE_TITULO },
  destaqueNota: { color: '#DBE6F6', fontSize: 14, marginTop: 2 },

  // Formulário
  form: {
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  formDesktop: { width: '100%', maxWidth: 720, alignSelf: 'center' },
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

  categories: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  category: {
    borderWidth: 1,
    borderColor: '#D5DEEA',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 10,
    minHeight: 44,
    justifyContent: 'center',
  },
  categorySelected: { backgroundColor: colors.brand, borderColor: colors.brand },
  categoryText: { color: '#334155', fontSize: 13.5 },
  categoryTextSelected: { color: colors.surface, fontWeight: '700' },

  button: {
    backgroundColor: colors.brand,
    minHeight: 52,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: 18,
  },
  buttonText: { color: colors.surface, fontWeight: '700', fontSize: 15 },

  sectionTitle: { color: '#334155', fontSize: 13.5, fontWeight: '700', marginTop: spacing.xxl, marginBottom: spacing.sm },

  expenseCard: {
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  expenseIcon: { width: 42, height: 42, borderRadius: 12, backgroundColor: colors.dangerSoft, alignItems: 'center', justifyContent: 'center' },
  expenseDetails: { flex: 1, minWidth: 0 },
  expenseName: { color: '#0F172A', fontWeight: '700', fontSize: 14.5 },
  expenseCategory: { color: colors.muted, fontSize: 12.5, marginTop: 2 },
  expenseValue: { color: colors.danger, fontWeight: '800', fontSize: 14.5, fontVariant: ['tabular-nums'] },

  empty: { alignItems: 'center', paddingVertical: 32, paddingHorizontal: 20, backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: '#E2E8F0' },
  emptyIcone: { width: 58, height: 58, borderRadius: 16, backgroundColor: '#EEF2F7', alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md },
  emptyTitulo: { color: '#0B1A33', fontSize: 17, fontFamily: FONTE_TITULO },
  emptyText: { color: colors.muted, fontSize: 13.5, lineHeight: 20, marginTop: 4, textAlign: 'center' },
});
