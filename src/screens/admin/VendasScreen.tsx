import { formatarDinheiro } from '../../utils/formatters';
import { colors, fontWeights, radii, spacing } from '../../theme';
import { showAppAlert } from '../../components/AppAlert';
import AdminModalHeader from '../../components/AdminModalHeader';
import TextInput from '../../components/AppTextInput';
import React, { useCallback, useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import {
	View,
	Text,
	StyleSheet,
	FlatList,
	Pressable,
	Platform,
	Modal,
	Image,
	KeyboardAvoidingView,
	ScrollView,
} from 'react-native';

import { useFocusEffect } from '@react-navigation/native';
import { useResponsiveContent } from '../../hooks/useResponsive';
import { sincronizarTudoPendentes } from '../../services/sincronizacaoSeguraService';
import { abrirArquivoPedido } from '../../services/arquivoRemotoService';
import { obterTokenAdministrador } from '../../services/adminAuthService';

import {
	listarPedidos,
	Pedido,
} from '../../services/pedidoService';
import { enviarPagamento, registrarPagamento, determinarTipoPagamento, MetodoPagamento, listarPagamentos, confirmarPagamento as confirmarPagamentoAdmin, rejeitarPagamento, Pagamento } from '../../services/pagamentoService';

// Mesma letra de títulos dos restantes ecrãs.
const FONTE_TITULO = 'FrauncesSemiBold';

export default function VendasScreen() {
	const { isDesktop } = useResponsiveContent(20);
	const [pedidos, setPedidos] = useState<Pedido[]>([]);
	const [pedidoSelecionado, setPedidoSelecionado] =
		useState<Pedido | null>(null);
	const [valor, setValor] = useState('');
	const [metodo, setMetodo] = useState<MetodoPagamento>('Dinheiro');
	const [referencia, setReferencia] = useState('');
	const [comprovativoUri, setComprovativoUri] = useState<string | null>(null);
	const [comprovativoNome, setComprovativoNome] = useState<string | null>(null);
	const [visualizarComprovativo, setVisualizarComprovativo] = useState(false);
	const [pendentes, setPendentes] = useState<(Pagamento & { numero_pedido: string; cliente: string })[]>([]);
	const [pagamentoProcessando, setPagamentoProcessando] = useState<number | null>(null);

	async function carregar(mostrarErro = true) {
		const carregarDadosLocais = async () => {
			const [dados, pagamentos] = await Promise.all([
				listarPedidos(),
				listarPagamentos(),
			]);
			setPedidos(dados);
			setPendentes(pagamentos.filter((item) => item.status === 'PENDENTE'));
		};

		try {
			await carregarDadosLocais();
		} catch (erro) {
			showAppAlert('Vendas indisponíveis', erro instanceof Error ? erro.message : 'Não foi possível carregar as vendas locais.');
			return;
		}

		let erroSincronizacao: unknown;
		try {
			await sincronizarTudoPendentes(1, 1200);
		} catch (erro) {
			erroSincronizacao = erro;
			console.warn('Não foi possível atualizar vendas do servidor.', erro);
		}

		try {
			await carregarDadosLocais();
		} catch (erro) {
			showAppAlert('Vendas indisponíveis', erro instanceof Error ? erro.message : 'Não foi possível carregar as vendas locais.');
			return;
		}

		if (erroSincronizacao && mostrarErro) {
			const detalhe = erroSincronizacao instanceof Error
				? erroSincronizacao.message
				: 'O servidor não conseguiu concluir a sincronização.';
			showAppAlert(
				'Vendas não atualizadas',
				`Os dados guardados neste dispositivo foram carregados, mas não foi possível atualizar os pedidos e pagamentos do servidor.\n\nMotivo: ${detalhe}\n\nVerifique a ligação ou inicie sessão novamente e tente atualizar.`
			);
		}
	}

	useFocusEffect(
		useCallback(() => {
			carregar();
		}, [])
	);

	function abrirPagamento(pedido: Pedido) {
		setPedidoSelecionado(pedido);
		setValor('');
		setReferencia(''); setComprovativoUri(null); setComprovativoNome(null); setMetodo('Dinheiro');
	}

	async function escolherComprovativo() {
		const permissao = await ImagePicker.requestMediaLibraryPermissionsAsync();
		if (!permissao.granted) return showAppAlert('Permissão necessária', 'Permita o acesso às fotografias.');
		const resultado = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8, allowsMultipleSelection: false });
		if (!resultado.canceled) { const imagem = resultado.assets[0]; setComprovativoUri(imagem.uri); setComprovativoNome(imagem.fileName ?? `comprovativo-${Date.now()}.jpg`); }
	}

	async function tirarFotoComprovativo() {
		const permissao = await ImagePicker.requestCameraPermissionsAsync();
		if (!permissao.granted) return showAppAlert('Permissão necessária', 'Permita o acesso à câmera.');
		const resultado = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8, allowsEditing: false });
		if (!resultado.canceled) { const imagem = resultado.assets[0]; setComprovativoUri(imagem.uri); setComprovativoNome(imagem.fileName ?? `comprovativo-${Date.now()}.jpg`); }
	}

	async function confirmarPagamento() {
		if (!pedidoSelecionado) {
			return;
		}

		const valorNumero = Number(
			valor.replace(',', '.')
		);

		if (
			!Number.isFinite(valorNumero) ||
			valorNumero <= 0
		) {
			showAppAlert(
				'Atenção',
				'Informe um valor válido.'
			);

			return;
		}

		// Sinal, saldo ou total conforme o que já foi pago (antes ficava sempre "TOTAL").
		const tipoPagamento = determinarTipoPagamento(
			pedidoSelecionado.total,
			pedidoSelecionado.valor_pago ?? 0,
			valorNumero
		);

		try {
			if (metodo === 'Dinheiro') await registrarPagamento(
				pedidoSelecionado.id,
				valorNumero,
				metodo,
				referencia,
				tipoPagamento
			);
			else await enviarPagamento(pedidoSelecionado.id, valorNumero, metodo, tipoPagamento, referencia, comprovativoNome ?? undefined, comprovativoUri ?? undefined);

			setPedidoSelecionado(null);
			setValor('');
			setReferencia('');
			setMetodo('Dinheiro');
			setComprovativoUri(null); setComprovativoNome(null);

			void carregar(false);

			showAppAlert(
				'Pagamento registado',
				`${formatarDinheiro(valorNumero)} recebidos.`
			);
		} catch (erro) {
			showAppAlert(
				'Erro',
				erro instanceof Error
					? erro.message
					: 'Não foi possível registar o pagamento.'
			);
		}
	}

	async function analisarPagamento(id: number, aprovar: boolean) {
		if (pagamentoProcessando !== null) return;
		setPagamentoProcessando(id);
		try {
			if (aprovar) await confirmarPagamentoAdmin(id);
			else await rejeitarPagamento(id, 'Comprovativo incorreto');
			void carregar(false);
			showAppAlert(aprovar ? 'Pagamento aprovado' : 'Pagamento reprovado', aprovar ? 'O pagamento entrou no Caixa.' : 'O cliente poderá enviar um novo comprovativo.');
		} catch (erro) {
			showAppAlert('Não foi possível processar', erro instanceof Error ? erro.message : 'Pagamento já analisado ou indisponível.');
		} finally {
			setPagamentoProcessando(null);
		}
	}

	async function abrirComprovativoPagamento(pagamento: Pagamento) {
		if (!pagamento.comprovativo_uri) {
			showAppAlert('Comprovativo indisponível', 'Este pagamento não tem um comprovativo anexado.');
			return;
		}

		const nome = pagamento.comprovativo_nome ?? 'comprovativo';
		const extensao = nome.split('.').pop()?.toLowerCase();
		const mimeType = extensao === 'pdf'
			? 'application/pdf'
			: extensao === 'png'
				? 'image/png'
				: 'image/jpeg';

		try {
			const token = pagamento.comprovativo_uri.startsWith('http')
				? await obterTokenAdministrador()
				: null;
			await abrirArquivoPedido(
				pagamento.comprovativo_uri,
				nome,
				mimeType,
				token
			);
		} catch (erro) {
			showAppAlert(
				'Não foi possível abrir o comprovativo',
				erro instanceof Error ? erro.message : 'Verifique a ligação e tente novamente.'
			);
		}
	}

	function renderPedido({
		item,
	}: {
		item: Pedido;
	}) {
		const pago = item.valor_pago ?? 0;
		const faltaCentavos = Math.max(
			Math.round(item.total * 100) - Math.round(pago * 100),
			0
		);
		const falta = faltaCentavos / 100;
		const pagamentoCompleto = falta <= 0;

		let estadoPagamento = 'Não pago';

		if (pago > 0 && !pagamentoCompleto) {
			estadoPagamento = 'Parcial';
		}

		if (pagamentoCompleto) {
			estadoPagamento = 'Pago';
		}

		return (
			<View style={styles.card}>
				<View style={styles.header}>
					<Text style={styles.numero}>
						{item.numero}
					</Text>

					<Text
						style={[
							styles.paymentStatus,
							pagamentoCompleto && styles.paid,
						]}
					>
						{estadoPagamento}
					</Text>
				</View>

				<Text style={styles.cliente}>
					{item.cliente}
				</Text>

				<Text style={styles.servico}>
					{item.servico}
				</Text>

				<View style={styles.line} />

				<View style={styles.row}>
					<Text style={styles.label}>Total</Text>
					<Text style={styles.value}>
						{formatarDinheiro(item.total)}
					</Text>
				</View>

				<View style={styles.row}>
					<Text style={styles.label}>Recebido</Text>
					<Text style={styles.received}>
						{formatarDinheiro(pago)}
					</Text>
				</View>

				<View style={styles.row}>
					<Text style={styles.label}>Em falta</Text>
					<Text style={styles.missing}>
						{formatarDinheiro(falta)}
					</Text>
				</View>

				{!pagamentoCompleto && (
					<View style={styles.waitingPayment}>
						<Text style={styles.waitingPaymentText}>
							O cliente deve enviar o comprovativo. Analise-o na área de pagamentos pendentes.
						</Text>
					</View>
				)}

				{!pagamentoCompleto && (
					<Pressable
						accessibilityRole="button"
						style={styles.registerPaymentButton}
						onPress={() => abrirPagamento(item)}
					>
						<MaterialCommunityIcons name="plus-circle-outline" size={19} color={colors.surface} />
						<Text style={styles.registerPaymentText}>Registar pagamento</Text>
					</Pressable>
				)}

				{pagamentoCompleto && (
					<View style={styles.complete}>
						<MaterialCommunityIcons name="check-circle" size={18} color={colors.success} />
						<Text style={styles.completeText}>
							Pagamento concluído
						</Text>
					</View>
				)}
			</View>
		);
	}

	return (
		<>
			{pendentes.length > 0 && <View style={styles.pendingReview}><Text style={styles.reviewTitle}>Pagamentos para análise</Text>{pendentes.map((pagamento) => <View key={pagamento.id} style={styles.reviewCard}><Text style={styles.numero}>{pagamento.numero_pedido}</Text><Text style={styles.cliente}>{pagamento.cliente}</Text><Text style={styles.reviewAmount}>{formatarDinheiro(pagamento.valor)} • {pagamento.metodo}</Text><Pressable onPress={() => { void abrirComprovativoPagamento(pagamento); }}><Text style={styles.viewProof}>{pagamento.comprovativo_uri ? 'Ver comprovativo' : 'Comprovativo indisponível'}</Text></Pressable><View style={styles.reviewActions}><Pressable disabled={pagamentoProcessando !== null} style={styles.approveButton} onPress={() => { void analisarPagamento(pagamento.id, true); }}><Text style={styles.approveText}>{pagamentoProcessando === pagamento.id ? 'A processar...' : 'Confirmar'}</Text></Pressable><Pressable disabled={pagamentoProcessando !== null} style={styles.rejectButton} onPress={() => { void analisarPagamento(pagamento.id, false); }}><Text style={styles.rejectText}>{pagamentoProcessando === pagamento.id ? 'A processar...' : 'Rejeitar'}</Text></Pressable></View></View>)}</View>}
			<FlatList
				style={styles.container}
				contentContainerStyle={[styles.content, isDesktop && { maxWidth: 1000, width: '100%', alignSelf: 'center' }]}
				data={pedidos}
				keyExtractor={(item) => item.id.toString()}
				renderItem={renderPedido}
				ListEmptyComponent={
					<View style={styles.empty}>
						<Text style={styles.emptyTitle}>Nenhum pedido para apresentar</Text>
						<Text style={styles.emptyText}>
							Os pedidos dos clientes aparecerão aqui quando forem sincronizados.
						</Text>
					</View>
				}
				ListHeaderComponent={
					<View style={styles.pageHeader}>
						<Text style={styles.etapa}>Gestão financeira</Text>
						<Text style={styles.title}>Vendas e pagamentos</Text>
						<Text style={styles.subtitle}>Controle do dinheiro recebido.</Text>
					</View>
				}
			/>

			<Modal
				visible={pedidoSelecionado !== null}
				transparent
				animationType={isDesktop ? 'fade' : 'slide'}
				onRequestClose={() =>
					setPedidoSelecionado(null)
				}
			>
				<KeyboardAvoidingView
					style={[styles.overlay, isDesktop && styles.overlayDesktop]}
					behavior={Platform.OS === 'ios' ? 'padding' : undefined}
				>
					<View style={[styles.modal, isDesktop && styles.modalDesktop]}>
						<ScrollView
							keyboardShouldPersistTaps="handled"
							showsVerticalScrollIndicator={isDesktop}
							contentContainerStyle={styles.modalContent}
						>
						<AdminModalHeader
							title="Registar pagamento"
							subtitle={`Pedido ${pedidoSelecionado?.numero ?? ''}`}
							onClose={() => setPedidoSelecionado(null)}
						/>

						<Text style={styles.modalLabel}>
							Valor recebido
						</Text>

						<TextInput
							style={styles.input}
							placeholder="Valor em MT"
							keyboardType="decimal-pad"
							value={valor}
							onChangeText={setValor}
						/>

						<Text style={styles.modalLabel}>Método</Text>
						<View style={styles.methods}>
							{(['Dinheiro', 'M-Pesa', 'e-Mola', 'Transferência'] as MetodoPagamento[]).map((item) => (
								<Pressable accessibilityRole="button" accessibilityState={{ selected: metodo === item }} key={item} style={[styles.methodButton, metodo === item && styles.methodButtonSelected]} onPress={() => setMetodo(item)}>
									<Text style={[styles.methodText, metodo === item && styles.methodTextSelected]}>{item}</Text>
								</Pressable>
							))}
						</View>
						{metodo !== 'Dinheiro' && <><Text style={styles.modalLabel}>Referência</Text><TextInput style={styles.input} value={referencia} onChangeText={setReferencia} placeholder="Opcional" /></>}
						{metodo !== 'Dinheiro' && <View style={styles.proofSection}><Text style={styles.modalLabel}>Comprovativo</Text>{comprovativoUri ? <View style={styles.proofCard}><Image source={{ uri: comprovativoUri }} style={styles.proofThumbnail} /><View style={styles.proofInfo}><Text style={styles.attachedText}>Comprovativo anexado</Text><Pressable onPress={() => setVisualizarComprovativo(true)}><Text style={styles.viewProof}>Visualizar</Text></Pressable><Pressable onPress={escolherComprovativo}><Text style={styles.changeProof}>Trocar</Text></Pressable></View></View> : <Pressable style={styles.proofButton} onPress={Platform.OS === 'web' ? escolherComprovativo : tirarFotoComprovativo}><Text style={styles.methodText}>{Platform.OS === 'web' ? 'Anexar comprovativo' : 'Fotografar comprovativo'}</Text></Pressable>}</View>}

						<Pressable
							accessibilityRole="button"
							style={styles.confirmButton}
							onPress={confirmarPagamento}
						>
							<MaterialCommunityIcons name="check-circle-outline" size={20} color={colors.surface} />
							<Text style={styles.buttonText}>
								Confirmar pagamento
							</Text>
						</Pressable>

						<Pressable
							accessibilityRole="button"
							style={styles.cancelButton}
							onPress={() =>
								setPedidoSelecionado(null)
							}
						>
							<Text style={styles.cancel}>
								Cancelar
							</Text>
						</Pressable>
						</ScrollView>
					</View>
				</KeyboardAvoidingView>
			</Modal>
			<Modal visible={visualizarComprovativo} transparent animationType="fade" onRequestClose={() => setVisualizarComprovativo(false)}><View style={styles.imageModal}><Pressable style={styles.closeImage} onPress={() => setVisualizarComprovativo(false)}><Text style={styles.closeText}>×</Text></Pressable>{comprovativoUri && <Image source={{ uri: comprovativoUri }} style={styles.fullImage} resizeMode="contain" />}</View></Modal>
		</>
	);
}

const styles = StyleSheet.create({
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
		marginBottom: spacing.lg,
	},
	etapa: { color: '#1A4AA0', fontSize: 11.5, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase' },

	empty: {
		alignItems: 'center',
		paddingHorizontal: spacing.xl,
		paddingVertical: 48,
	},

	emptyTitle: {
		color: '#0B1A33',
		fontSize: 17,
		fontFamily: FONTE_TITULO,
		textAlign: 'center',
	},

	emptyText: {
		color: colors.muted,
		marginTop: spacing.sm,
		textAlign: 'center',
		lineHeight: 20,
	},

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

	card: {
		backgroundColor: colors.surface,
		padding: spacing.lg,
		borderRadius: 16,
		borderWidth: 1,
		borderColor: '#E2E8F0',
		marginBottom: 14,
	},

	header: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'flex-start',
		flexWrap: 'wrap',
		gap: 8,
	},

	numero: {
		color: '#0F172A',
		fontSize: 16,
		fontWeight: '800',
	},

	paymentStatus: {
		color: colors.danger,
		backgroundColor: colors.dangerSoft,
		fontSize: 12,
		fontWeight: '700',
		paddingHorizontal: 10,
		paddingVertical: 4,
		borderRadius: 999,
		overflow: 'hidden',
	},

	paid: {
		color: colors.success,
		backgroundColor: colors.successSoft,
	},

	cliente: {
		fontSize: 15,
		fontWeight: '700',
		color: '#0F172A',
		marginTop: 15,
	},

	servico: {
		color: colors.muted,
		fontSize: 13.5,
		marginTop: spacing.xs,
	},

	line: {
		height: 1,
		backgroundColor: '#EEF2F7',
		marginVertical: 15,
	},

	row: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		marginBottom: 9,
	},

	label: {
		color: colors.muted,
		fontSize: 13.5,
	},

	value: {
		color: '#0F172A',
		fontWeight: '700',
		fontVariant: ['tabular-nums'],
	},

	received: {
		color: colors.success,
		fontWeight: '700',
		fontVariant: ['tabular-nums'],
	},

	missing: {
		color: colors.danger,
		fontWeight: '800',
		fontVariant: ['tabular-nums'],
	},

	button: {
		backgroundColor: colors.brand,
		padding: 15,
		borderRadius: radii.md,
		alignItems: 'center',
		marginTop: spacing.md,
	},

	buttonText: {
		color: colors.surface,
		fontWeight: '700',
		fontSize: 15,
	},

	waitingPayment: {
		backgroundColor: colors.warningSoft,
		borderRadius: radii.sm,
		padding: 11,
		marginTop: 14,
	},

	waitingPaymentText: {
		color: colors.warning,
		fontSize: 12,
		lineHeight: 18,
	},

	complete: {
		backgroundColor: colors.successSoft,
		padding: 13,
		borderRadius: radii.sm,
		flexDirection: 'row',
		gap: spacing.sm,
		alignItems: 'center',
		justifyContent: 'center',
		marginTop: spacing.md,
	},

	completeText: {
		color: colors.success,
		fontWeight: fontWeights.bold,
	},
	registerPaymentButton: {
		minHeight: 48,
		borderRadius: 12,
		backgroundColor: colors.brand,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: spacing.sm,
		marginTop: spacing.md,
	},
	registerPaymentText: { color: colors.surface, fontWeight: '700', fontSize: 15 },

	overlay: {
		flex: 1,
		backgroundColor: 'rgba(16,42,67,0.35)',
		justifyContent: 'flex-end',
	},
	overlayDesktop: { justifyContent: 'center', padding: spacing.xxl },
	modal: {
		width: '100%',
		maxWidth: 640,
		maxHeight: '90%',
		alignSelf: 'center',
		backgroundColor: colors.surface,
		paddingHorizontal: spacing.xl,
		paddingTop: spacing.xl,
		paddingBottom: spacing.xxl,
		borderTopLeftRadius: radii.xl,
		borderTopRightRadius: radii.xl,
	},
	modalDesktop: { borderRadius: radii.xl, padding: spacing.xxl, maxHeight: '86%' },
	modalContent: { paddingBottom: spacing.xs },

	modalLabel: {
		color: colors.text,
		marginBottom: spacing.sm,
	},

	input: {
		borderWidth: 1,
		borderColor: '#D5DEEA',
		borderRadius: 12,
		paddingHorizontal: spacing.md,
		minHeight: 52,
		color: colors.text,
		backgroundColor: colors.surface,
		fontSize: 18,
	},

	methods: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.sm },
	methodButton: { borderWidth: 1, borderColor: '#D5DEEA', borderRadius: 10, minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.md, paddingVertical: 10 },
	methodButtonSelected: { backgroundColor: colors.brand, borderColor: colors.brand },
	methodText: { color: '#334155', fontWeight: '600' },
	methodTextSelected: { color: colors.surface, fontWeight: '700' },
	pendingReview: { margin: spacing.xl, marginBottom: 0 }, reviewTitle: { color: '#334155', fontSize: 13.5, fontWeight: '700', marginBottom: 10 }, reviewCard: { backgroundColor: colors.warningSoft, borderRadius: radii.md, borderWidth: 1, borderColor: '#F6D88A', padding: 14, marginBottom: 10 }, reviewAmount: { color: colors.warning, fontWeight: fontWeights.bold, marginTop: 5 }, reviewActions: { flexDirection: 'row', gap: spacing.sm, marginTop: 10 }, approveButton: { flex: 1, minHeight: 48, backgroundColor: colors.success, padding: 10, borderRadius: 9, alignItems: 'center', justifyContent: 'center' }, approveText: { color: '#FFF', fontWeight: fontWeights.bold }, rejectButton: { flex: 1, minHeight: 48, backgroundColor: colors.dangerSoft, padding: 10, borderRadius: 9, alignItems: 'center', justifyContent: 'center' }, rejectText: { color: colors.danger, fontWeight: fontWeights.bold },
	proofSection: { marginTop: spacing.md }, proofButton: { minHeight: 55, borderWidth: 1, borderColor: colors.border, borderRadius: radii.md, alignItems: 'center', justifyContent: 'center' }, proofCard: { flexDirection: 'row', backgroundColor: '#F8FAFC', padding: spacing.sm, borderRadius: radii.md }, proofThumbnail: { width: 70, height: 70, borderRadius: 8 }, proofInfo: { flex: 1, marginLeft: 10, justifyContent: 'center', gap: 6 }, attachedText: { color: colors.success, fontWeight: fontWeights.bold }, viewProof: { color: colors.brand, fontWeight: fontWeights.bold }, changeProof: { color: colors.text, fontWeight: fontWeights.semibold }, imageModal: { flex: 1, backgroundColor: 'rgba(0,0,0,0.95)', alignItems: 'center', justifyContent: 'center' }, fullImage: { width: '100%', height: '85%' }, closeImage: { position: 'absolute', top: 50, right: 20, zIndex: 10 }, closeText: { color: '#FFF', fontSize: 36 },

	confirmButton: {
		backgroundColor: colors.brand,
		minHeight: 52,
		borderRadius: 12,
		flexDirection: 'row',
		gap: spacing.sm,
		alignItems: 'center',
		justifyContent: 'center',
		marginTop: spacing.lg,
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
});
