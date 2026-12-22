import { Platform, StyleSheet } from 'react-native';
import { colors, fontWeights, radii, spacing } from '../../theme';

// Mesma letra de títulos dos restantes ecrãs.
export const FONTE_TITULO = 'FrauncesSemiBold';

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#EEF1F5',
  },

  content: {
    padding: 20,
    paddingTop: 24,
    paddingBottom: 110,
  },

  pageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  pageHeaderTextos: { flex: 1, minWidth: 0 },
  etapa: { color: '#1A4AA0', fontSize: 11.5, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase' },

  title: {
    fontSize: 28,
    lineHeight: 35,
    marginTop: 6,
    fontFamily: FONTE_TITULO,
    color: '#0B1A33',
  },

  subtitle: {
    color: '#475467',
    fontSize: 15,
    lineHeight: 22,
    marginTop: 4,
  },

  addButton: {
    backgroundColor: colors.brand,
    paddingHorizontal: spacing.lg,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderRadius: 12,
    marginTop: 4,
  },

  addButtonText: {
    color: colors.surface,
    fontWeight: '700',
  },

  // Cartão de destaque (resumo do inventário)
  destaque: {
    backgroundColor: colors.brand,
    borderRadius: 18,
    padding: spacing.lg,
    marginTop: spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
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
  destaqueMetric: { flex: 1, minWidth: 0 },
  destaqueValor: { color: '#FFFFFF', fontSize: 30, lineHeight: 38, fontFamily: FONTE_TITULO },
  destaqueValorAviso: { color: '#FFD08A' },
  destaqueRotulo: { color: '#A9C3EC', fontSize: 12.5, marginTop: 2 },
  destaqueDivisor: { width: 1, alignSelf: 'stretch', backgroundColor: 'rgba(255,255,255,0.14)', marginHorizontal: spacing.lg },

  calculatorButton: { minHeight: 56, borderRadius: 14, borderWidth: 1, borderColor: '#E2E8F0', backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: spacing.md, paddingHorizontal: spacing.md, marginTop: spacing.md },
  calculatorIcone: { width: 40, height: 40, borderRadius: 11, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' },
  calculatorButtonText: { color: '#0F172A', fontWeight: '700', flex: 1, fontSize: 14.5 },

  sectionTitle: {
    color: '#334155',
    fontSize: 13.5,
    fontWeight: '700',
    marginTop: spacing.xxl,
    marginBottom: spacing.sm,
  },

  card: {
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },

  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },

  quantityRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 10,
    marginTop: 14,
  },

  itemName: {
    color: colors.brand,
    fontSize: 17,
    fontWeight: fontWeights.bold,
  },

  category: {
    color: colors.text,
    marginTop: 3,
  },

  quantity: {
    fontSize: 26,
    fontWeight: fontWeights.bold,
    color: colors.success,
  },

  unitBadge: {
    backgroundColor: colors.brandSoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },

  unitText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: fontWeights.semibold,
  },

  lowQuantity: {
    color: colors.warning,
  },

  minimumRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.sm,
  },

  minimumLabel: {
    color: colors.text,
    fontSize: 12,
  },

  minimum: {
    color: colors.text,
    fontSize: 12,
    fontWeight: fontWeights.semibold,
  },

  cost: {
    color: colors.text,
    fontSize: 12,
    marginTop: 5,
  },

  warning: {
    backgroundColor: colors.dangerSoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.xxl,
  },

  warningText: {
    color: colors.danger,
    fontSize: 11,
    fontWeight: fontWeights.bold,
  },

  empty: {
    alignItems: 'center',
    marginTop: 48,
    paddingHorizontal: spacing.lg,
  },

  emptyTitle: {
    color: '#0B1A33',
    fontSize: 18,
    fontFamily: FONTE_TITULO,
    marginTop: 10,
  },

  emptyText: { color: colors.muted, lineHeight: 20, marginTop: spacing.xs, textAlign: 'center' },
  emptyAction: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    marginTop: spacing.lg,
    borderRadius: 12,
    backgroundColor: colors.brand,
  },
  emptyActionText: { color: colors.surface, fontWeight: fontWeights.semibold },

  formModal: {
    maxHeight: '88%',
    width: '100%',
  },

  formContent: {
    paddingBottom: spacing.sm,
  },

  formHint: {
    color: colors.text,
    fontSize: 13,
    lineHeight: 19,
    marginBottom: spacing.md,
  },

  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    minHeight: 50,
    paddingHorizontal: spacing.md,
    color: colors.text,
    backgroundColor: colors.surface,
    marginBottom: 10,
  },

  formLabel: {
    color: colors.text,
    fontWeight: fontWeights.semibold,
    marginTop: spacing.sm,
    marginBottom: 7,
  },

  choiceGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginBottom: spacing.sm,
  },

  choiceButton: {
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 10,
    minHeight: 44,
    justifyContent: 'center',
    paddingVertical: spacing.xs,
    borderRadius: radii.sm,
  },

  choiceSelected: {
    backgroundColor: colors.brand,
    borderColor: colors.brand,
  },

  choiceText: {
    color: colors.text,
    fontSize: 12,
  },

  choiceTextSelected: {
    color: colors.surface,
    fontWeight: fontWeights.bold,
  },

  lossHistory: {
    marginTop: spacing.xl,
  },

  lossHistoryTitle: {
    color: colors.brand,
    fontSize: 18,
    fontWeight: fontWeights.bold,
    marginBottom: 10,
  },

  lossCard: {
    backgroundColor: colors.warningSoft,
    padding: 14,
    borderRadius: radii.md,
    marginBottom: spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  lossMaterial: {
    color: colors.text,
    fontWeight: fontWeights.semibold,
  },

  lossDetail: {
    color: colors.text,
    fontSize: 12,
    marginTop: spacing.xs,
  },

  lossQuantity: {
    color: colors.warning,
    fontWeight: fontWeights.bold,
  },

  cancelButton: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xs,
  },

  cancel: {
    textAlign: 'center',
    color: colors.text,
    fontWeight: fontWeights.semibold,
  },

  materialCard: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: '#E2E8F0', padding: spacing.lg, marginBottom: spacing.md },
  materialHeader: { flexDirection: 'row', alignItems: 'center' },
  materialIcon: { width: 46, height: 46, borderRadius: 13, backgroundColor: '#EAF0F8', alignItems: 'center', justifyContent: 'center' },
  materialInfo: { flex: 1, marginLeft: spacing.md },
  materialName: { color: '#0F172A', fontSize: 17, fontWeight: '700' },
  materialCategory: { color: colors.muted, fontSize: 13, marginTop: 2 },
  lowBadge: { backgroundColor: colors.warningSoft, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radii.xxl },
  lowBadgeText: { color: colors.warning, fontSize: 12, fontWeight: fontWeights.bold },
  stockArea: { flexDirection: 'row', alignItems: 'baseline', marginTop: spacing.xl },
  stockNumber: { color: colors.success, fontSize: 34, fontWeight: '800', fontVariant: ['tabular-nums'] },
  stockUnit: { color: colors.muted, fontSize: 16, marginLeft: 7 },
  availableText: { color: colors.muted, fontSize: 13, marginTop: 2 },
  divider: { height: 1, backgroundColor: '#EEF2F7', marginVertical: spacing.lg },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 9 },
  detailLabel: { color: colors.muted, fontSize: 13.5 },
  detailValue: { color: '#0F172A', fontWeight: '600', fontSize: 13.5, fontVariant: ['tabular-nums'] },
  materialActions: { flexDirection: 'row', gap: 8, marginTop: 14 },
  buyButton: { flex: 1, backgroundColor: colors.brand, minHeight: 48, borderRadius: 12, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 7 },
  buyButtonText: { color: colors.surface, fontWeight: '700' },
  editStockButton: { flex: 1, minHeight: 48, borderWidth: 1, borderColor: '#D5DEEA', borderRadius: 12, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 5 },
  editStockText: { color: colors.brand, fontSize: 12, fontWeight: fontWeights.bold },
  moreButton: { width: 48, minHeight: 48, borderWidth: 1, borderColor: '#D5DEEA', borderRadius: 12, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(16,42,67,0.35)',
    justifyContent: 'flex-end',
  },
  modalOverlayDesktop: {
    justifyContent: 'center',
    padding: spacing.xxl,
  },
  configInkOverlay: { flexGrow: 1, justifyContent: 'flex-end' },
  configInkOverlayDesktop: { justifyContent: 'center', padding: spacing.xxl },
  modalContent: {
    backgroundColor: colors.surface,
    padding: spacing.xl,
    paddingBottom: spacing.xxl,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  modalContentDesktop: {
    borderRadius: radii.xl,
    padding: spacing.xxl,
  },
  inputLabel: { color: colors.text, fontWeight: fontWeights.semibold, marginBottom: 7, marginTop: 10 },
  calculationBox: { backgroundColor: colors.brandSoft, borderRadius: radii.md, padding: 14, marginTop: 15 },
  calculationLabel: { color: colors.text, fontSize: 12 },
  calculationValue: { color: colors.brand, fontSize: 18, fontWeight: fontWeights.bold, marginTop: 3 },
  calculatorDetail: { color: colors.text, marginTop: 7 },
  confirmButton: { backgroundColor: colors.brand, minHeight: 52, borderRadius: radii.md, marginTop: spacing.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  confirmButtonText: { color: colors.surface, fontSize: 16, fontWeight: fontWeights.bold },
  initialCostButton: { minHeight: 44, borderWidth: 1, borderColor: '#D5DEEA', borderRadius: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, marginTop: 6 },
  initialCostText: { color: colors.brand, fontWeight: '700', fontSize: 13.5 },
  initialCostHint: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: spacing.md },
});
