import { colors, fontWeights, radii, spacing } from '../../theme';
import { showAppAlert } from '../../components/AppAlert';
import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Network from 'expo-network';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useResponsiveContent } from '../../hooks/useResponsive';
import { useFocusEffect } from '@react-navigation/native';
import { listarPedidos, Pedido } from '../../services/pedidoService';
import { abrirArquivoPedido } from '../../services/arquivoRemotoService';
import { sincronizarPedidosCliente } from '../../services/sincronizacaoPedidoService';
import {
  listarPagamentosPedido,
  TipoPagamento,
  Pagamento,
} from '../../services/pagamentoService';
import { obterEtapasPedido, obterNomeEstado } from '../../utils/estadoPedido';
import PagamentoModal from '../../components/PagamentoModal';
import AvisoOriginal from '../../components/AvisoOriginal';
import { aguardaOriginal } from '../../utils/servicoPresencial';
import { descreverEntrega } from '../../utils/servicos';
import { formatarDinheiro } from '../../utils/formatters';
import BarraCliente from '../../components/BarraCliente';

function ProgressoPedido({ estado, servico }: { estado: string; servico: string }) {
  if (estado === 'Cancelado')
    return (
      <View style={styles.cancelledBox}>
        <MaterialCommunityIcons name="close-circle-outline" size={22} color={colors.danger} />
        <View style={{ flex: 1 }}>
          <Text style={styles.cancelledTitle}>Pedido cancelado</Text>
          <Text style={styles.cancelledDescription}>Este pedido não continuará para produção.</Text>
        </View>
      </View>
    );
  const etapas = obterEtapasPedido(servico);
  const atual = etapas.findIndex((item) => item.estadoInterno === estado);
  return (
    <View style={styles.timeline}>
      {etapas.map((etapa, index) => {
        const concluida = index < atual;
        const corrente = index === atual;
        return (
          <View key={etapa.estadoInterno} style={styles.timelineItem}>
            <View style={styles.timelineLeft}>
              <View
                style={[
                  styles.timelineCircle,
                  concluida && styles.timelineCircleDone,
                  corrente && styles.timelineCircleCurrent,
                ]}
              >
                {concluida ? (
                  <MaterialCommunityIcons name="check" size={15} color="#FFF" />
                ) : corrente ? (
                  <View style={styles.currentDot} />
                ) : null}
              </View>
              {index < etapas.length - 1 && (
                <View style={[styles.timelineLine, concluida && styles.timelineLineDone]} />
              )}
            </View>
            <View style={styles.timelineContent}>
              <Text style={[styles.timelineTitle, (concluida || corrente) && styles.timelineTitleActive]}>
                {etapa.titulo}
              </Text>
              {corrente && <Text style={styles.timelineCurrentText}>Estado atual</Text>}
            </View>
          </View>
        );
      })}
    </View>
  );
}

function EstadoSincronizacaoAcompanhamento({
  ultimaAtualizacao,
  erro,
  sincronizando,
  aoTentarNovamente,
}: {
  ultimaAtualizacao: string | null;
  erro: string | null;
  sincronizando: boolean;
  aoTentarNovamente: () => void;
}) {
  const hora = ultimaAtualizacao
    ? new Date(ultimaAtualizacao).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })
    : null;
  return (
    <View
      style={{
        backgroundColor: erro ? colors.dangerSoft : colors.brandSoft,
        borderRadius: radii.sm,
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing.md,
        marginBottom: spacing.lg,
        gap: 9,
      }}
    >
      <MaterialCommunityIcons
        name={erro ? 'cloud-off-outline' : 'cloud-check-outline'}
        size={20}
        color={erro ? colors.danger : colors.success}
      />
      <View style={{ flex: 1 }}>
        <Text
          style={{
            color: erro ? colors.danger : colors.text,
            fontWeight: fontWeights.semibold,
            fontSize: 12,
          }}
        >
          {erro
            ? 'Não foi possível atualizar'
            : sincronizando
              ? 'A verificar atualizações…'
              : 'Acompanhamento atualizado'}
        </Text>
        <Text style={{ color: erro ? colors.danger : colors.muted, fontSize: 11, marginTop: 3 }}>
          {erro ?? (hora ? `Última atualização: ${hora}` : 'Aguardando a primeira atualização do servidor.')}
        </Text>
      </View>
      {erro && (
        <Pressable
          onPress={aoTentarNovamente}
          accessibilityRole="button"
          accessibilityLabel="Tentar atualizar acompanhamento"
        >
          <Text style={{ color: colors.danger, fontWeight: fontWeights.bold, fontSize: 12 }}>Tentar</Text>
        </Pressable>
      )}
    </View>
  );
}

function EstadoPedidosIndisponiveis({
  titulo,
  mensagem,
  aoTentarNovamente,
}: {
  titulo: string;
  mensagem: string;
  aoTentarNovamente: () => void;
}) {
  return (
    <View style={styles.loadError} accessibilityRole="alert">
      <MaterialCommunityIcons name="cloud-off-outline" size={23} color={colors.danger} />
      <View style={styles.loadErrorContent}>
        <Text style={styles.loadErrorTitle}>{titulo}</Text>
        <Text style={styles.loadErrorText}>{mensagem}</Text>
        <Pressable
          style={styles.loadErrorButton}
          onPress={aoTentarNovamente}
          accessibilityRole="button"
          accessibilityLabel="Tentar carregar os pedidos novamente"
        >
          <MaterialCommunityIcons name="refresh" size={17} color={colors.brand} />
          <Text style={styles.loadErrorButtonText}>Tentar novamente</Text>
        </Pressable>
      </View>
    </View>
  );
}

function HistoricoPagamentos({ itens }: { itens: Pagamento[] }) {
  if (itens.length === 0) return null;
  return (
    <View style={styles.paymentHistory}>
      <Text style={styles.historyTitle}>Histórico de pagamentos</Text>
      {itens.map((pagamento) => {
        const confirmado = pagamento.status === 'CONFIRMADO';
        const rejeitado = pagamento.status === 'REJEITADO';
        return (
          <View key={pagamento.id} style={styles.historyItem}>
            <View
              style={[
                styles.historyIcon,
                confirmado && styles.historyIconSuccess,
                rejeitado && styles.historyIconRejected,
              ]}
            >
              <MaterialCommunityIcons
                name={confirmado ? 'check' : rejeitado ? 'close' : 'clock-outline'}
                size={17}
                color={confirmado ? colors.success : rejeitado ? colors.danger : colors.warning}
              />
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.historyTop}>
                <Text style={styles.historyValue}>{formatarDinheiro(pagamento.valor)}</Text>
                <Text
                  style={[
                    styles.historyStatus,
                    confirmado && styles.statusSuccess,
                    rejeitado && styles.statusRejected,
                  ]}
                >
                  {confirmado ? 'Confirmado' : rejeitado ? 'Rejeitado' : 'Em análise'}
                </Text>
              </View>
              <Text style={styles.historyDetails}>
                {pagamento.tipo} • {pagamento.metodo}
              </Text>
              {pagamento.referencia && (
                <Text style={styles.historyReference}>Referência: {pagamento.referencia}</Text>
              )}
              {pagamento.comprovativo_nome && (
                <Text style={styles.historyReference} numberOfLines={2}>
                  Comprovativo enviado: {pagamento.comprovativo_nome}
                </Text>
              )}
              {pagamento.comprovativo_uri && !/^https?:\/\//i.test(pagamento.comprovativo_uri) && (
                <Pressable
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                    minHeight: 40,
                    marginTop: 4,
                  }}
                  onPress={() => {
                    const nome = pagamento.comprovativo_nome ?? 'comprovativo';
                    const nomeMinusculo = nome.toLowerCase();
                    const tipoFicheiro = nomeMinusculo.endsWith('.pdf')
                      ? 'application/pdf'
                      : nomeMinusculo.endsWith('.png')
                        ? 'image/png'
                        : 'image/jpeg';
                    void abrirArquivoPedido(pagamento.comprovativo_uri!, nome, tipoFicheiro).catch(
                      (erro: unknown) =>
                        showAppAlert(
                          'Não foi possível abrir o comprovativo',
                          erro instanceof Error ? erro.message : 'Tente novamente neste dispositivo.',
                        ),
                    );
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`Abrir comprovativo ${pagamento.comprovativo_nome ?? ''}`}
                >
                  <MaterialCommunityIcons name="file-document-outline" size={16} color={colors.brand} />
                  <Text style={{ color: colors.brand, fontSize: 12, fontWeight: fontWeights.semibold }}>
                    Abrir ficheiro neste dispositivo
                  </Text>
                </Pressable>
              )}
              {rejeitado && pagamento.motivo_rejeicao && (
                <Text style={styles.historyReason}>Motivo: {pagamento.motivo_rejeicao}</Text>
              )}
            </View>
          </View>
        );
      })}
    </View>
  );
}

export default function MeusPedidosScreen({
  navigation,
}: {
  navigation: { navigate: (rota: string) => void };
}) {
  const { isDesktop } = useResponsiveContent(20);
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erroCarregamento, setErroCarregamento] = useState<string | null>(null);
  const [atualizando, setAtualizando] = useState(false);
  const [pedidoAberto, setPedidoAberto] = useState<number | null>(null);
  const [pagamentos, setPagamentos] = useState<Record<number, Pagamento[]>>({});
  const [pagamentoAberto, setPagamentoAberto] = useState(false);
  const [pedidoParaPagamento, setPedidoParaPagamento] = useState<Pedido | null>(null);
  const [valorPagamento, setValorPagamento] = useState(0);
  const [tipoPagamento, setTipoPagamento] = useState<TipoPagamento>('SALDO');
  const [ultimaAtualizacao, setUltimaAtualizacao] = useState<string | null>(null);
  const [erroAcompanhamento, setErroAcompanhamento] = useState<string | null>(null);
  const [sincronizandoAcompanhamento, setSincronizandoAcompanhamento] = useState(false);
  const sincronizacaoEmCurso = useRef(false);
  const estadosConhecidos = useRef(new Map<number, string>());
  const pedidosProntosNotificados = useRef(new Set<number>());
  const guardarPedidos = useCallback((lista: Pedido[]) => {
    for (const pedido of lista) {
      const estadoAnterior = estadosConhecidos.current.get(pedido.id);
      if (
        estadoAnterior &&
        estadoAnterior !== 'Pronto para levantamento' &&
        pedido.estado === 'Pronto para levantamento' &&
        !pedidosProntosNotificados.current.has(pedido.id)
      ) {
        pedidosProntosNotificados.current.add(pedido.id);
        showAppAlert('Pedido pronto', `O pedido ${pedido.numero} está pronto para levantamento.`);
      }
      estadosConhecidos.current.set(pedido.id, pedido.estado);
    }
    setPedidos(lista);
  }, []);
  const carregarPagamentos = useCallback(async (pedidoId: number) => {
    try {
      const dados = await listarPagamentosPedido(pedidoId);
      setPagamentos((anterior) => ({ ...anterior, [pedidoId]: dados }));
    } catch (error) {
      console.warn('Não foi possível carregar os pagamentos do pedido.', error);
    }
  }, []);
  const atualizarAcompanhamento = useCallback(
    async (pedidoId?: number) => {
      if (sincronizacaoEmCurso.current) return;
      sincronizacaoEmCurso.current = true;
      setSincronizandoAcompanhamento(true);
      try {
        await sincronizarPedidosCliente(pedidoId);
        guardarPedidos(await listarPedidos());
        if (pedidoId !== undefined) await carregarPagamentos(pedidoId);
        setUltimaAtualizacao(new Date().toISOString());
        setErroAcompanhamento(null);
      } catch (erro) {
        const mensagem =
          erro instanceof Error ? erro.message : 'Não foi possível obter o estado mais recente do servidor.';
        console.warn('Não foi possível atualizar o acompanhamento do pedido.', erro);
        setErroAcompanhamento(mensagem);
      } finally {
        sincronizacaoEmCurso.current = false;
        setSincronizandoAcompanhamento(false);
      }
    },
    [carregarPagamentos, guardarPedidos],
  );
  const carregar = useCallback(async () => {
    try {
      guardarPedidos(await listarPedidos());
      setErroCarregamento(null);
      setCarregando(false);
      if (!sincronizacaoEmCurso.current) {
        sincronizacaoEmCurso.current = true;
        setSincronizandoAcompanhamento(true);
        try {
          await sincronizarPedidosCliente();
          guardarPedidos(await listarPedidos());
          setUltimaAtualizacao(new Date().toISOString());
          setErroAcompanhamento(null);
        } catch (erro) {
          console.warn('Não foi possível atualizar os pedidos do servidor.', erro);
          const detalhe =
            erro instanceof Error
              ? erro.message
              : 'Não foi possível obter os estados mais recentes do servidor.';
          setErroAcompanhamento(detalhe);
          showAppAlert(
            'Pedidos não atualizados',
            `Os pedidos guardados neste dispositivo continuam disponíveis, mas a atualização do servidor falhou.\n\nMotivo: ${detalhe}`,
          );
        } finally {
          sincronizacaoEmCurso.current = false;
          setSincronizandoAcompanhamento(false);
        }
      }
      guardarPedidos(await listarPedidos());
      if (pedidoAberto !== null) await carregarPagamentos(pedidoAberto);
    } catch (erro) {
      const detalhe = erro instanceof Error ? erro.message : 'Não foi possível carregar os pedidos.';
      console.warn('Não foi possível carregar os pedidos.', erro);
      setErroCarregamento(detalhe);
    } finally {
      setCarregando(false);
      setAtualizando(false);
    }
  }, [carregarPagamentos, guardarPedidos, pedidoAberto]);
  useFocusEffect(
    useCallback(() => {
      void carregar();
      const intervalo = setInterval(
        () => {
          if (AppState.currentState !== 'active') return;
          void atualizarAcompanhamento(pedidoAberto ?? undefined);
        },
        pedidoAberto === null ? 60_000 : 15_000,
      );
      const appStateSubscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') {
          void atualizarAcompanhamento(pedidoAberto ?? undefined);
        }
      });
      const networkSubscription = Network.addNetworkStateListener((state) => {
        if (state.isConnected && state.isInternetReachable !== false) {
          void atualizarAcompanhamento(pedidoAberto ?? undefined);
        }
      });
      return () => {
        clearInterval(intervalo);
        appStateSubscription.remove();
        networkSubscription.remove();
      };
    }, [atualizarAcompanhamento, carregar, pedidoAberto]),
  );
  function abrirPagamento(pedido: Pedido, valor: number, tipoPagamentoSelecionado: TipoPagamento) {
    if (valor <= 0) return showAppAlert('Pagamento', 'Este pedido já está totalmente pago.');
    setPedidoParaPagamento(pedido);
    setValorPagamento(valor);
    setTipoPagamento(tipoPagamentoSelecionado);
    setPagamentoAberto(true);
  }
  if (carregando)
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
        <Text style={styles.loadingText}>A carregar pedidos...</Text>
      </View>
    );
  return (
    <View style={styles.ecra}>
      <FlatList
        style={styles.container}
        contentContainerStyle={[
          styles.content,
          isDesktop && { maxWidth: 820, width: '100%', alignSelf: 'center', paddingTop: 40, paddingBottom: 150 },
        ]}
        data={pedidos}
        keyExtractor={(item) => item.id.toString()}
        refreshControl={
          <RefreshControl
            refreshing={atualizando}
            onRefresh={() => {
              setAtualizando(true);
              carregar();
            }}
          />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <Image
              source={require('../../../assets/ejc-print-logo.png')}
              style={styles.logo}
              resizeMode="contain"
              accessibilityLabel="Logótipo EJC Print"
            />
            <Text style={styles.etapa}>Acompanhamento</Text>
            <Text style={styles.title}>Meus pedidos</Text>
            <Text style={styles.subtitle}>
              {pedidos.length === 1 ? '1 pedido registado' : `${pedidos.length} pedidos registados`}
            </Text>
            {pedidos.length > 0 && erroCarregamento && (
              <EstadoPedidosIndisponiveis
                titulo="Não foi possível carregar os pedidos mais recentes"
                mensagem={`Os pedidos já carregados continuam visíveis. Motivo: ${erroCarregamento}`}
                aoTentarNovamente={() => {
                  setAtualizando(true);
                  void carregar();
                }}
              />
            )}
          </View>
        }
        ListEmptyComponent={
          erroCarregamento ? (
            <EstadoPedidosIndisponiveis
              titulo="Não foi possível carregar os pedidos"
              mensagem={erroCarregamento}
              aoTentarNovamente={() => {
                setAtualizando(true);
                void carregar();
              }}
            />
          ) : sincronizandoAcompanhamento ? (
            <View style={styles.empty}>
              <ActivityIndicator size="small" color={colors.brand} />
              <Text style={styles.emptyText}>A verificar os pedidos...</Text>
            </View>
          ) : (
            <View style={styles.empty}>
              <MaterialCommunityIcons name="receipt-text-outline" size={34} color={colors.subtle} />
              <Text style={styles.emptyTitle}>Ainda não tem pedidos</Text>
              <Text style={styles.emptyText}>Quando fizer um pedido, poderá acompanhar o estado aqui.</Text>
              <Pressable
                style={styles.emptyButton}
                onPress={() => navigation.navigate('NovoPedido')}
                accessibilityRole="button"
                accessibilityLabel="Fazer o primeiro pedido"
              >
                <MaterialCommunityIcons name="plus" size={20} color={colors.surface} />
                <Text style={styles.emptyButtonText}>Fazer um pedido</Text>
              </Pressable>
            </View>
          )
        }
        renderItem={({ item }) => {
          const aberto = pedidoAberto === item.id;
          const paginas =
            item.servico === 'Digitalização' ? item.numero_paginas : item.numero_paginas * item.numero_copias;
          return (
            <View style={styles.orderCard}>
              <View style={styles.orderHeader}>
                <View>
                  <Text style={styles.orderNumber}>{item.numero}</Text>
                  <Text style={styles.orderDate}>
                    {new Date(item.data_criacao).toLocaleDateString('pt-PT')}
                  </Text>
                </View>
                <View
                  style={[
                    styles.statusBadge,
                    item.estado === 'Pedido recebido' && styles.statusReceived,
                    item.estado === 'Em preparação' && styles.statusPreparing,
                    item.estado === 'Em impressão' && styles.statusPrinting,
                    item.estado === 'Entregue' && styles.statusDelivered,
                    item.estado === 'Pronto para levantamento' && styles.statusReady,
                    item.estado === 'Cancelado' && styles.statusCancelled,
                  ]}
                >
                  <Text
                    style={[
                      styles.statusText,
                      item.estado === 'Pedido recebido' && styles.statusTextReceived,
                      item.estado === 'Em preparação' && styles.statusTextPreparing,
                      item.estado === 'Em impressão' && styles.statusTextPrinting,
                      item.estado === 'Entregue' && styles.statusTextDelivered,
                      item.estado === 'Pronto para levantamento' && styles.statusTextReady,
                      item.estado === 'Cancelado' && styles.statusTextCancelled,
                    ]}
                  >
                    {obterNomeEstado(item.estado, item.servico)}
                  </Text>
                </View>
              </View>
              <View style={styles.serviceArea}>
                <View style={styles.serviceIcon}>
                  <MaterialCommunityIcons
                    name={
                      item.servico === 'Digitalização'
                        ? 'scanner'
                        : item.servico === 'Digitação'
                          ? 'file-document-edit-outline'
                          : 'printer-outline'
                    }
                    size={23}
                    color={colors.brand}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.serviceName}>{item.servico}</Text>
                  <Text style={styles.serviceInfo}>
                    {paginas} páginas • {item.numero_copias} {item.numero_copias === 1 ? 'cópia' : 'cópias'}
                  </Text>
                </View>
              </View>
              {aguardaOriginal(item) && <AvisoOriginal />}
              {(item.intervalo_paginas || (item.numero_paginas_cores ?? 0) > 0) && (
                <Text style={styles.entregaTexto}>
                  {[
                    item.intervalo_paginas ? `Páginas ${item.intervalo_paginas.replace('-', ' a ')}` : null,
                    (item.numero_paginas_cores ?? 0) > 0 ? `A cores: ${item.paginas_cores}` : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
              )}
              {descreverEntrega(item.formato_entrega, item.forma_entrega) && (
                <Text style={styles.entregaTexto}>
                  {descreverEntrega(item.formato_entrega, item.forma_entrega)}
                </Text>
              )}
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Total</Text>
                <Text style={styles.totalValue}>{formatarDinheiro(item.total)}</Text>
              </View>
              <Pressable
                style={styles.trackButton}
                onPress={() => {
                  setPedidoAberto(aberto ? null : item.id);
                  if (!aberto) {
                    setErroAcompanhamento(null);
                    setUltimaAtualizacao(null);
                    void carregarPagamentos(item.id);
                  }
                }}
              >
                <MaterialCommunityIcons name="timeline-text-outline" size={19} color={colors.brand} />
                <Text style={styles.trackButtonText}>
                  {aberto ? 'Fechar acompanhamento' : 'Acompanhar pedido'}
                </Text>
                <MaterialCommunityIcons name={aberto ? 'chevron-up' : 'chevron-down'} size={18} color={colors.brand} />
              </Pressable>
              {aberto && (
                <View style={styles.trackingArea}>
                  <Text style={styles.trackingTitle}>Progresso do pedido</Text>
                  <EstadoSincronizacaoAcompanhamento
                    ultimaAtualizacao={ultimaAtualizacao}
                    erro={erroAcompanhamento}
                    sincronizando={sincronizandoAcompanhamento}
                    aoTentarNovamente={() => {
                      void atualizarAcompanhamento(item.id);
                    }}
                  />
                  <ProgressoPedido estado={item.estado} servico={item.servico} />
                  {item.estado === 'Pronto para levantamento' && (
                    <View style={styles.readyMessage}>
                      <MaterialCommunityIcons name="check-circle" size={23} color={colors.success} />
                      <Text style={styles.readyMessageText}>O seu pedido está pronto para levantamento.</Text>
                    </View>
                  )}
                </View>
              )}
              {aberto && <HistoricoPagamentos itens={pagamentos[item.id] ?? []} />}
              {item.total - (item.valor_pago ?? 0) > 0 && item.estado !== 'Cancelado' && (
                <Pressable
                  style={styles.payButton}
                  onPress={() =>
                    abrirPagamento(
                      item,
                      Math.max(item.total - (item.valor_pago ?? 0), 0),
                      (item.valor_pago ?? 0) >= item.total * 0.5 ? 'SALDO' : 'SINAL',
                    )
                  }
                >
                  <MaterialCommunityIcons name="credit-card-outline" size={18} color={colors.surface} />
                  <Text style={styles.payButtonText}>Pagar pedido</Text>
                </Pressable>
              )}
            </View>
          );
        }}
      />
      {pedidoParaPagamento && (
        <PagamentoModal
          key={`${pedidoParaPagamento.id}-${tipoPagamento}`}
          visible={pagamentoAberto}
          pedidoId={pedidoParaPagamento.id}
          numeroPedido={pedidoParaPagamento.numero}
          cliente={pedidoParaPagamento.cliente}
          total={pedidoParaPagamento.total}
          valorInicial={valorPagamento}
          tipoInicial={tipoPagamento}
          onClose={() => setPagamentoAberto(false)}
          onEnviado={async () => {
            setPagamentoAberto(false);
            await carregarPagamentos(pedidoParaPagamento.id);
            await carregar();
          }}
        />
      )}
      <BarraCliente ativa="Pedidos" isDesktop={isDesktop} navigation={navigation} />
    </View>
  );
}

const styles = StyleSheet.create({
  paymentHistory: {
    marginTop: spacing.xl,
    paddingTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: '#E4E7EB',
  },
  historyTitle: { fontSize: 14, fontWeight: fontWeights.bold, color: colors.brand, marginBottom: spacing.md },
  historyItem: { flexDirection: 'row', marginBottom: 15 },
  historyIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.warningSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  historyIconSuccess: { backgroundColor: colors.successSoft },
  historyIconRejected: { backgroundColor: colors.dangerSoft },
  historyTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  historyValue: { color: colors.brand, fontWeight: fontWeights.bold, fontSize: 14 },
  historyStatus: { color: colors.warning, fontSize: 12, fontWeight: fontWeights.bold },
  statusSuccess: { color: colors.success },
  statusRejected: { color: colors.danger },
  historyDetails: { color: colors.muted, fontSize: 12, marginTop: 3 },
  historyReference: { color: colors.subtle, fontSize: 11, marginTop: 3 },
  historyReason: { color: colors.danger, fontSize: 12, marginTop: spacing.xs },
  ecra: { flex: 1, backgroundColor: '#EEF1F5' },
  container: { flex: 1, backgroundColor: '#EEF1F5' },
  content: { padding: 20, paddingTop: 28, paddingBottom: 120 },
  header: { marginBottom: 20 },
  logo: { height: 60, width: 194, marginBottom: 20 },
  etapa: { color: '#1A4AA0', fontSize: 11.5, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase' },
  title: { fontSize: 30, lineHeight: 37, color: '#0B1A33', marginTop: 6, fontFamily: 'FrauncesSemiBold' },
  subtitle: { color: '#475467', fontSize: 15, marginTop: 6 },
  orderCard: { backgroundColor: '#FFFFFF', borderRadius: 16, borderWidth: 1, borderColor: '#E2E8F0', padding: 18, marginBottom: 14 },
  // Em ecrãs estreitos a etiqueta de estado passa para a linha de baixo, em vez de
  // chocar com o número do pedido.
  orderHeader: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  orderNumber: { color: '#0F172A', fontSize: 16, fontWeight: '800' },
  orderDate: { color: colors.subtle, fontSize: 12, marginTop: 3 },
  statusBadge: {
    backgroundColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radii.pill,
  },
  statusReceived: { backgroundColor: colors.infoSoft },
  statusPreparing: { backgroundColor: colors.accentSoft },
  statusPrinting: { backgroundColor: colors.accentSoft },
  statusDelivered: { backgroundColor: colors.successSoft },
  statusReady: { backgroundColor: colors.warningSoft },
  statusCancelled: { backgroundColor: colors.dangerSoft },
  statusTextReceived: { color: colors.info },
  statusTextPreparing: { color: colors.accent },
  statusTextPrinting: { color: colors.accent },
  statusTextDelivered: { color: colors.success },
  statusTextReady: { color: colors.warning },
  statusTextCancelled: { color: colors.danger },
  statusText: { color: '#334E68', fontSize: 11, fontWeight: fontWeights.bold, textAlign: 'center' },
  serviceArea: { flexDirection: 'row', alignItems: 'center', marginTop: 18 },
  serviceIcon: {
    width: 45,
    height: 45,
    borderRadius: 13,
    backgroundColor: '#EAF0F8',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11,
  },
  serviceName: { color: '#0F172A', fontWeight: '700', fontSize: 15 },
  serviceInfo: { color: colors.subtle, fontSize: 13, marginTop: 3 },
  entregaTexto: { color: colors.brand, fontWeight: fontWeights.bold, fontSize: 13, marginTop: 10 },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 18,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  totalLabel: { color: colors.muted },
  totalValue: { color: colors.brand, fontSize: 19, fontWeight: '800' },
  trackButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    marginTop: spacing.lg,
    paddingHorizontal: 14,
    gap: 7,
  },
  trackButtonText: { color: colors.brand, fontWeight: fontWeights.bold, flex: 1, textAlign: 'center' },
  trackingArea: { marginTop: 18 },
  trackingTitle: { color: '#0F172A', fontSize: 15.5, fontWeight: '700', marginBottom: 16 },
  timeline: { paddingHorizontal: 5 },
  timelineItem: { flexDirection: 'row', minHeight: 58 },
  timelineLeft: { width: 35, alignItems: 'center' },
  timelineCircle: {
    width: 25,
    height: 25,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: '#FFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineCircleDone: { backgroundColor: colors.success, borderColor: colors.success },
  timelineCircleCurrent: { borderColor: colors.brand },
  currentDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.brand },
  timelineLine: { width: 2, flex: 1, backgroundColor: colors.border },
  timelineLineDone: { backgroundColor: colors.success },
  timelineContent: { flex: 1, paddingLeft: spacing.sm },
  timelineTitle: { color: colors.subtle, fontSize: 14 },
  timelineTitleActive: { color: colors.text, fontWeight: fontWeights.semibold },
  timelineCurrentText: { color: colors.muted, fontSize: 11, marginTop: 3 },
  readyMessage: {
    backgroundColor: colors.successSoft,
    borderRadius: radii.md,
    padding: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginTop: 5,
  },
  readyMessageText: { color: colors.success, flex: 1, fontWeight: fontWeights.semibold },
  cancelledBox: {
    backgroundColor: colors.dangerSoft,
    padding: 14,
    borderRadius: radii.md,
    flexDirection: 'row',
    gap: 10,
  },
  cancelledTitle: { color: colors.danger, fontWeight: fontWeights.bold },
  cancelledDescription: { color: colors.danger, fontSize: 12, marginTop: 3 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
  loadingText: { marginTop: 10, color: colors.muted },
  empty: { alignItems: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 16, paddingVertical: 36, paddingHorizontal: 24 },
  emptyTitle: { fontSize: 21, color: '#0B1A33', marginTop: 10, fontFamily: 'FrauncesSemiBold' },
  emptyText: { color: colors.subtle, marginTop: 5, lineHeight: 20, textAlign: 'center', maxWidth: 340 },
  emptyButton: {
    backgroundColor: colors.brand,
    minHeight: 50,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: spacing.lg,
    paddingHorizontal: spacing.xl,
  },
  emptyButtonText: { color: colors.surface, fontWeight: fontWeights.bold },
  loadError: {
    backgroundColor: colors.dangerSoft,
    borderRadius: radii.md,
    padding: spacing.md,
    marginTop: spacing.lg,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  loadErrorContent: { flex: 1 },
  loadErrorTitle: { color: colors.danger, fontWeight: fontWeights.bold },
  loadErrorText: { color: colors.text, fontSize: 12, lineHeight: 18, marginTop: spacing.xs },
  loadErrorButton: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surface,
    borderRadius: radii.sm,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  loadErrorButtonText: { color: colors.brand, fontWeight: fontWeights.semibold, fontSize: 13 },
  payButton: {
    backgroundColor: colors.brand,
    minHeight: 50,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginTop: spacing.md,
  },
  payButtonText: { color: '#FFF', fontWeight: fontWeights.bold },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  paymentModal: { backgroundColor: '#FFF', padding: 22, borderTopLeftRadius: 22, borderTopRightRadius: 22 },
  modalTitle: { color: colors.brand, fontSize: 23, fontWeight: fontWeights.bold },
  modalSubtitle: { color: colors.muted, marginTop: spacing.xs, marginBottom: 18 },
  modalLabel: { color: colors.text, fontWeight: fontWeights.semibold, marginTop: 10, marginBottom: 7 },
  modalInput: { borderWidth: 1, borderColor: colors.border, borderRadius: 11, padding: 14 },
  methods: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  method: { borderWidth: 1, borderColor: colors.border, borderRadius: 9, padding: 10 },
  methodSelected: { backgroundColor: colors.accentSoft, borderColor: colors.brand },
  proofActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  proofPreview: { width: 80, height: 80, borderRadius: 9, marginTop: 10 },
  confirmButton: {
    backgroundColor: colors.brand,
    minHeight: 52,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
  },
  confirmText: { color: '#FFF', fontWeight: fontWeights.bold },
  cancel: { textAlign: 'center', color: colors.muted, marginTop: 15 },
});
