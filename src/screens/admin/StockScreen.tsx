import { formatarDinheiro } from '../../utils/formatters';
import { colors } from '../../theme';
import { styles } from './StockScreen.styles';
import MaterialCard from './stock/MaterialCard';
import CalculadoraModal from './stock/CalculadoraModal';
import CompraModal from './stock/CompraModal';
import EditarStockModal from './stock/EditarStockModal';
import { formatarQuantidade, formatarCustoUnitario } from '../../utils/stockFormat';
import { showAppAlert } from '../../components/AppAlert';
import ActionButton from '../../components/ActionButton';
import AdminModalHeader from '../../components/AdminModalHeader';
import TextInput from '../../components/AppTextInput';
import React, { useCallback, useState } from 'react';

import {
  View,
  Text,
  FlatList,
  ActivityIndicator,
  Pressable,
  Modal,
  ScrollView,
} from 'react-native';

import { MaterialCommunityIcons } from '@expo/vector-icons';

import { useFocusEffect } from '@react-navigation/native';
import { useResponsiveContent } from '../../hooks/useResponsive';

import {
  criarItemStock,
  listarStock,
  removerStock,
  registrarCompraStock,
  definirCustoUnitarioStock,
  configurarStockTinta,
  configurarCapacidadeEspiral,
  aplicarCustosPadraoImpressao,
  ajustarQuantidadeStock,
  registrarDesperdicio,
  listarPerdasStock,
  ItemStock,
  PerdaStock,
} from '../../services/stockService';

const categoriasDisponiveis = [
  'Papel',
  'Tinta',
  'Encadernação',
  'Manutenção',
  'Equipamento',
  'Outros',
];

const unidadesDisponiveis = [
  'folhas',
  'resmas',
  'unidades',
  'caixas',
  'pacotes',
  'frascos',
  'litros',
];

/** "folhas" → "folha", "unidades" → "unidade", "frascos" → "frasco". */
export default function StockScreen() {
  const { isDesktop } = useResponsiveContent(20);
  const [itens, setItens] = useState<ItemStock[]>([]);
  const [perdas, setPerdas] = useState<PerdaStock[]>([]);

  const [modalNovo, setModalNovo] = useState(false);
  const [modalCompra, setModalCompra] = useState(false);
  const [modalCustoUnitario, setModalCustoUnitario] = useState(false);
  const [modalDesperdicio, setModalDesperdicio] = useState(false);
  const [modalAjuste, setModalAjuste] = useState(false);
  const [modalConfigurarTinta, setModalConfigurarTinta] = useState(false);
  const [modalCapacidadeEspiral, setModalCapacidadeEspiral] = useState(false);
  const [modalCalculadora, setModalCalculadora] = useState(false);
  const [itemSelecionado, setItemSelecionado] =
    useState<ItemStock | null>(null);

  const [nome, setNome] = useState('');
  const [categoria, setCategoria] = useState('Papel');
  const [unidade, setUnidade] = useState('folhas');
  const [quantidade, setQuantidade] = useState('');
  const [stockMinimo, setStockMinimo] = useState('');

  const [valorCompra, setValorCompra] = useState('');
  const [quantidadeCompra, setQuantidadeCompra] = useState('');
  const [valorCustoUnitario, setValorCustoUnitario] = useState('');
  const [quantidadeFrascos, setQuantidadeFrascos] = useState('');
  const [minimoFrascos, setMinimoFrascos] = useState('');
  const [custoPorFrasco, setCustoPorFrasco] = useState('');
  const [minimoFolhasEspiral, setMinimoFolhasEspiral] = useState('');
  const [maximoFolhasEspiral, setMaximoFolhasEspiral] = useState('');
  const [quantidadeDesperdicio, setQuantidadeDesperdicio] = useState('');
  const [motivoDesperdicio, setMotivoDesperdicio] = useState('');
  const [quantidadeReal, setQuantidadeReal] = useState('');
  const [processandoStock, setProcessandoStock] = useState(false);
  const [modalSaida, setModalSaida] = useState(false);
  const [quantidadeSaida, setQuantidadeSaida] = useState('');
  const [motivoSaida, setMotivoSaida] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [erroCarregamento, setErroCarregamento] = useState(false);

  /** Fecha um formulário e larga o material escolhido (evita que outra janela abra sozinha). */
  function fecharModal(fechar: (aberto: boolean) => void) {
    fechar(false);
    setItemSelecionado(null);
  }

  function abrirSaida(item: ItemStock) {
    setItemSelecionado(item);
    setQuantidadeSaida('');
    setMotivoSaida('');
    setModalSaida(true);
  }

  function abrirDesperdicio(item: ItemStock) {
    setItemSelecionado(item);
    setQuantidadeDesperdicio('');
    setMotivoDesperdicio('');
    setModalDesperdicio(true);
  }

  async function confirmarSaida() {
    if (processandoStock || !itemSelecionado) return;
    const quantidade = Number(quantidadeSaida.replace(',', '.'));
    try {
      setProcessandoStock(true);
      const { nome, unidade } = itemSelecionado;
      await removerStock(itemSelecionado.id, quantidade, motivoSaida.trim() || undefined);
      setModalSaida(false);
      setQuantidadeSaida('');
      setMotivoSaida('');
      setItemSelecionado(null);
      await carregar();
      showAppAlert('Saída registada', `${quantidade} ${unidade} de ${nome} retiradas do stock.`);
    } catch (erro) {
      showAppAlert('Erro', erro instanceof Error ? erro.message : 'Não foi possível registar a saída.');
    } finally {
      setProcessandoStock(false);
    }
  }

  function pedirConfirmacaoSaida() {
    if (!itemSelecionado || processandoStock) return;
    const quantidade = Number(quantidadeSaida.replace(',', '.'));
    if (!Number.isFinite(quantidade) || quantidade <= 0) {
      showAppAlert('Quantidade inválida', 'Informe a quantidade a retirar.');
      return;
    }
    if (itemSelecionado.unidade.trim().toLocaleLowerCase() === 'folhas' && !Number.isSafeInteger(quantidade)) {
      showAppAlert('Quantidade inválida', 'A quantidade de folhas deve ser um número inteiro.');
      return;
    }
    if (quantidade > itemSelecionado.quantidade) {
      showAppAlert(
        'Stock insuficiente',
        `Só existem ${itemSelecionado.quantidade} ${itemSelecionado.unidade} de ${itemSelecionado.nome}.`,
      );
      return;
    }
    showAppAlert(
      'Registar saída de material?',
      'Verifique os dados antes de continuar.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Registar saída', onPress: confirmarSaida },
      ],
      {
        tone: 'warning',
        details: [
          { label: 'Material', value: itemSelecionado.nome },
          { label: 'Stock atual', value: formatarQuantidade(itemSelecionado.quantidade, itemSelecionado.unidade) },
          { label: 'A retirar', value: formatarQuantidade(quantidade, itemSelecionado.unidade) },
          ...(motivoSaida.trim() ? [{ label: 'Motivo', value: motivoSaida.trim() }] : []),
          {
            label: 'Stock após a saída',
            value: formatarQuantidade(itemSelecionado.quantidade - quantidade, itemSelecionado.unidade),
            destaque: true,
          },
        ],
        note: 'A saída fica registada no histórico do material.',
      },
    );
  }

  async function carregar() {
    setCarregando(true);
    try {
      const [dados, historicoPerdas] = await Promise.all([
        listarStock(),
        listarPerdasStock(),
      ]);
      setItens(dados);
      setPerdas(historicoPerdas);
      setErroCarregamento(false);
    } catch (erro) {
      console.error(erro);
      setErroCarregamento(true);
      showAppAlert('Stock indisponível', erro instanceof Error ? erro.message : 'Não foi possível carregar o stock online.');
    } finally {
      setCarregando(false);
    }
  }

  function abrirConfiguracaoCapacidadeEspiral(item: ItemStock) {
    setItemSelecionado(item);
    setMinimoFolhasEspiral(item.capacidade_minima_folhas?.toString() ?? '');
    setMaximoFolhasEspiral(item.capacidade_maxima_folhas?.toString() ?? '');
    setModalCapacidadeEspiral(true);
  }

  async function guardarCapacidadeEspiral() {
    if (processandoStock || !itemSelecionado) return;
    const minimumSheets = Number(minimoFolhasEspiral);
    const maximumSheets = Number(maximoFolhasEspiral);
    if (
      !Number.isSafeInteger(minimumSheets) ||
      minimumSheets < 1 ||
      !Number.isSafeInteger(maximumSheets) ||
      maximumSheets < minimumSheets
    ) {
      showAppAlert('Capacidade inválida', 'Informe uma faixa inteira válida: mínimo maior que zero e máximo igual ou superior ao mínimo.');
      return;
    }
    showAppAlert(
      'Confirmar capacidade da espiral',
      `A espiral “${itemSelecionado.nome}” será considerada compatível com documentos de ${minimumSheets} a ${maximumSheets} folhas físicas por exemplar. Use apenas os limites confirmados na embalagem ou pelo fornecedor.`,
      [
        { text: 'Voltar', style: 'cancel' },
        {
          text: 'Confirmar capacidade',
          onPress: () => void (async () => {
            try {
              setProcessandoStock(true);
              await configurarCapacidadeEspiral(itemSelecionado.id, minimumSheets, maximumSheets);
              setModalCapacidadeEspiral(false);
              setItemSelecionado(null);
              await carregar();
              showAppAlert('Compatibilidade guardada', 'A espiral só será apresentada em pedidos dentro desta faixa e com stock suficiente.');
            } catch (erro) {
              showAppAlert('Erro', erro instanceof Error ? erro.message : 'Não foi possível guardar a capacidade.');
            } finally {
              setProcessandoStock(false);
            }
          })(),
        },
      ],
    );
  }

  useFocusEffect(
    useCallback(() => {
      carregar();
    }, [])
  );

  const materiaisARepor = itens.filter(
    (item) => item.quantidade <= item.stock_minimo,
  ).length;
  const resumoDisponivel = itens.length > 0 || (!carregando && !erroCarregamento);

  async function guardarItem() {
    // Evita criar o mesmo material duas vezes com um duplo clique.
    if (processandoStock) return;
    const quantidadeNumero =
      Number(quantidade.replace(',', '.'));

    const minimoNumero =
      Number(stockMinimo.replace(',', '.'));

    if (
      !nome.trim() ||
      !categoria.trim() ||
      !unidade.trim()
    ) {
      showAppAlert(
        'Atenção',
        'Preencha nome, categoria e unidade.'
      );
      return;
    }

    if (
      !Number.isFinite(quantidadeNumero) ||
      quantidadeNumero < 0
    ) {
      showAppAlert(
        'Atenção',
        'Informe uma quantidade válida.'
      );
      return;
    }

    if (
      !Number.isFinite(minimoNumero) ||
      minimoNumero < 0
    ) {
      showAppAlert(
        'Atenção',
        'Informe um stock mínimo válido.'
      );
      return;
    }

    if (
      unidade === 'folhas' &&
      (!Number.isSafeInteger(quantidadeNumero) ||
        !Number.isSafeInteger(minimoNumero))
    ) {
      showAppAlert(
        'Atenção',
        'As quantidades de folhas devem ser números inteiros.'
      );
      return;
    }

    try {
      setProcessandoStock(true);
      await criarItemStock(
        nome.trim(),
        categoria.trim(),
        unidade.trim(),
        quantidadeNumero,
        minimoNumero
      );

      setNome('');
      setCategoria('Papel');
      setUnidade('folhas');
      setQuantidade('');
      setStockMinimo('');
      setModalNovo(false);

      await carregar();

      showAppAlert(
        'Sucesso',
        'Material adicionado ao stock.'
      );
    } catch (erro) {
      console.error(erro);

      showAppAlert(
        'Erro',
        erro instanceof Error && erro.message
          ? erro.message
          : 'Não foi possível criar o material.'
      );
    } finally {
      setProcessandoStock(false);
    }
  }

  function abrirNovoMaterial() {
    setNome('');
    setCategoria('Papel');
    setUnidade('folhas');
    setQuantidade('');
    setStockMinimo('');
    setModalNovo(true);
  }

  function alterarNomeMaterial(novoNome: string) {
    setNome(novoNome);
    if (novoNome.trim().toLocaleLowerCase() === 'papel a4') {
      setCategoria('Papel');
      setUnidade('folhas');
    } else if (['tinta-epson l3252', 'tinta epson l3252'].includes(novoNome.trim().toLocaleLowerCase())) {
      setCategoria('Tinta');
      setUnidade('frascos');
    }
  }

  async function confirmarCompra() {
    if (processandoStock || !itemSelecionado) return;
    const quantidadeNumero = Number(quantidadeCompra.replace(',', '.'));
    const valorNumero = Number(valorCompra.replace(',', '.'));
    if (!Number.isFinite(quantidadeNumero) || quantidadeNumero <= 0) {
      showAppAlert('Quantidade inválida', 'Informe quanto material foi comprado.');
      return;
    }
    if (itemSelecionado.unidade.toLowerCase() === 'folhas' && !Number.isSafeInteger(quantidadeNumero)) {
      showAppAlert('Quantidade inválida', 'A quantidade de folhas deve ser um número inteiro.');
      return;
    }
    if (!Number.isFinite(valorNumero) || valorNumero <= 0) {
      showAppAlert('Valor inválido', 'Informe quanto pagou pela compra.');
      return;
    }
    try {
      setProcessandoStock(true);
      await registrarCompraStock(itemSelecionado.id, quantidadeNumero, valorNumero);
      const unidade = itemSelecionado.unidade;
      setQuantidadeCompra('');
      setValorCompra('');
      setModalCompra(false);
      setItemSelecionado(null);
      await carregar();
      showAppAlert('Compra registada', `${quantidadeNumero} ${unidade} adicionadas ao stock.`);
    } catch (erro) {
      showAppAlert('Erro', erro instanceof Error ? erro.message : 'Não foi possível registar a compra.');
    } finally {
      setProcessandoStock(false);
    }
  }

  function pedirConfirmacaoCompra() {
    if (!itemSelecionado || processandoStock) return;
    const quantidade = Number(quantidadeCompra.replace(',', '.'));
    const valor = Number(valorCompra.replace(',', '.'));
    if (!Number.isFinite(quantidade) || quantidade <= 0 || !Number.isFinite(valor) || valor <= 0) {
      showAppAlert('Dados inválidos', 'Verifique a quantidade e o valor da compra.');
      return;
    }
    showAppAlert(
      'Registar compra de material?',
      'Verifique os dados antes de continuar.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Registar compra', onPress: confirmarCompra },
      ],
      {
        details: [
          { label: 'Material', value: itemSelecionado.nome },
          { label: 'Quantidade', value: formatarQuantidade(quantidade, itemSelecionado.unidade) },
          { label: 'Custo unitário', value: formatarCustoUnitario(valor / quantidade, itemSelecionado.unidade) },
          {
            label: 'Stock após a compra',
            value: formatarQuantidade(itemSelecionado.quantidade + quantidade, itemSelecionado.unidade),
          },
          { label: 'Valor pago', value: formatarDinheiro(valor), destaque: true },
        ],
        note: `O stock aumenta e é registada uma saída de ${formatarDinheiro(valor)} no Caixa.`,
      },
    );
  }

  async function confirmarCustoUnitario() {
    if (processandoStock || !itemSelecionado) return;
    const valor = Number(valorCustoUnitario.replace(',', '.'));
    if (!Number.isFinite(valor) || valor < 0) {
      showAppAlert('Valor inválido', 'Informe um custo unitário igual ou superior a zero.');
      return;
    }
    try {
      setProcessandoStock(true);
      await definirCustoUnitarioStock(itemSelecionado.id, valor);
      setModalCustoUnitario(false);
      setValorCustoUnitario('');
      setItemSelecionado(null);
      await carregar();
      showAppAlert(
        'Custo atualizado',
        'O novo custo será usado nos próximos cálculos. A quantidade, o Caixa e os custos guardados nas impressões anteriores não foram alterados.',
      );
    } catch (erro) {
      showAppAlert('Erro', erro instanceof Error ? erro.message : 'Não foi possível atualizar o custo.');
    } finally {
      setProcessandoStock(false);
    }
  }

  function abrirEdicaoCusto(item: ItemStock) {
    setItemSelecionado(item);
    setValorCustoUnitario(item.custo_medio.toFixed(2));
    setModalCustoUnitario(true);
  }

  function abrirConfiguracaoTinta(item: ItemStock) {
    setItemSelecionado(item);
    setQuantidadeFrascos('');
    setMinimoFrascos('');
    setCustoPorFrasco('');
    setModalConfigurarTinta(true);
  }

  async function confirmarConfiguracaoTinta() {
    if (processandoStock || !itemSelecionado) return;
    const quantidade = Number(quantidadeFrascos.replace(',', '.'));
    const minimo = Number(minimoFrascos.replace(',', '.'));
    const custo = Number(custoPorFrasco.replace(',', '.'));
    if (!Number.isFinite(quantidade) || quantidade < 0 || !Number.isFinite(minimo) || minimo < 0 || !Number.isFinite(custo) || custo < 0) {
      showAppAlert('Dados inválidos', 'Informe o número de frascos atual, o mínimo e o custo por frasco.');
      return;
    }
    try {
      setProcessandoStock(true);
      await configurarStockTinta(itemSelecionado.id, quantidade, minimo, custo);
      setModalConfigurarTinta(false);
      setItemSelecionado(null);
      setQuantidadeFrascos('');
      setMinimoFrascos('');
      setCustoPorFrasco('');
      await carregar();
      showAppAlert('Stock de tinta configurado', 'O material passa a ser controlado em frascos. A configuração não regista compra nem altera o Caixa.');
    } catch (erro) {
      showAppAlert('Erro', erro instanceof Error ? erro.message : 'Não foi possível configurar o stock de tinta.');
    } finally {
      setProcessandoStock(false);
    }
  }

  function pedirConfirmacaoConfiguracaoTinta() {
    if (!itemSelecionado || processandoStock) return;
    const quantidade = Number(quantidadeFrascos.replace(',', '.'));
    const minimo = Number(minimoFrascos.replace(',', '.'));
    const custo = Number(custoPorFrasco.replace(',', '.'));
    if (!Number.isFinite(quantidade) || quantidade < 0 || !Number.isFinite(minimo) || minimo < 0 || !Number.isFinite(custo) || custo < 0) {
      showAppAlert('Dados inválidos', 'Informe o número de frascos atual, o mínimo e o custo por frasco.');
      return;
    }
    showAppAlert(
      'Guardar stock da tinta?',
      itemSelecionado.nome,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Guardar configuração', onPress: confirmarConfiguracaoTinta },
      ],
      {
        details: [
          { label: 'Frascos disponíveis', value: formatarQuantidade(quantidade, 'frascos') },
          { label: 'Avisar para repor com', value: formatarQuantidade(minimo, 'frascos') },
          { label: 'Custo por frasco', value: formatarDinheiro(custo), destaque: true },
        ],
        note: 'A quantidade antiga não é convertida automaticamente. Não cria despesa nem altera o Caixa.',
      },
    );
  }

  function pedirConfirmacaoCustoUnitario() {
    if (processandoStock || !itemSelecionado) return;
    const novoCusto = Number(valorCustoUnitario.replace(',', '.'));
    if (!Number.isFinite(novoCusto) || novoCusto < 0) {
      showAppAlert('Valor inválido', 'Informe um custo unitário igual ou superior a zero.');
      return;
    }
    showAppAlert(
      'Alterar o custo unitário?',
      itemSelecionado.nome,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Guardar custo', onPress: confirmarCustoUnitario },
      ],
      {
        details: [
          { label: 'Custo atual', value: formatarCustoUnitario(itemSelecionado.custo_medio, itemSelecionado.unidade) },
          { label: 'Novo custo', value: formatarCustoUnitario(novoCusto, itemSelecionado.unidade), destaque: true },
        ],
        note: 'Vale para os próximos cálculos. Os custos das impressões anteriores mantêm-se.',
      },
    );
  }

  async function confirmarDesperdicio() {
    if (processandoStock || !itemSelecionado) return;
    const quantidade = Number(quantidadeDesperdicio.replace(',', '.'));
    if (!Number.isInteger(quantidade) || quantidade <= 0) {
      showAppAlert('Quantidade inválida', 'Informe uma quantidade inteira maior que zero.'); return;
    }
    if (!motivoDesperdicio.trim()) {
      showAppAlert('Informe o motivo', 'Descreva o que aconteceu ao material.'); return;
    }
    try {
      setProcessandoStock(true);
      await registrarDesperdicio(itemSelecionado.id, quantidade, motivoDesperdicio.trim());
      setModalDesperdicio(false); setQuantidadeDesperdicio(''); setMotivoDesperdicio(''); setItemSelecionado(null);
      await carregar();
      showAppAlert('Desperdício registado', `${quantidade} unidade(s) retiradas do stock.`);
    } catch (erro) { showAppAlert('Erro', erro instanceof Error ? erro.message : 'Não foi possível registar.'); }
    finally { setProcessandoStock(false); }
  }

  function pedirConfirmacaoDesperdicio() {
    if (!itemSelecionado || processandoStock) return;
    const quantidade = Number(quantidadeDesperdicio.replace(',', '.'));
    if (!Number.isFinite(quantidade) || quantidade <= 0) {
      showAppAlert('Quantidade inválida', 'Informe uma quantidade maior que zero.');
      return;
    }
    showAppAlert(
      'Registar desperdício?',
      'O material perdido sai do stock.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Registar desperdício', onPress: confirmarDesperdicio },
      ],
      {
        tone: 'warning',
        details: [
          { label: 'Material', value: itemSelecionado.nome },
          { label: 'Quantidade perdida', value: formatarQuantidade(quantidade, itemSelecionado.unidade) },
          ...(motivoDesperdicio.trim() ? [{ label: 'Motivo', value: motivoDesperdicio.trim() }] : []),
          {
            label: 'Stock após o registo',
            value: formatarQuantidade(itemSelecionado.quantidade - quantidade, itemSelecionado.unidade),
            destaque: true,
          },
        ],
      },
    );
  }

  async function confirmarAjuste() {
    if (processandoStock || !itemSelecionado) return;
    const quantidade = Number(quantidadeReal.replace(',', '.'));
    if (!Number.isFinite(quantidade) || quantidade < 0) {
      showAppAlert('Quantidade inválida', 'Informe a quantidade física encontrada.'); return;
    }
    try {
      setProcessandoStock(true);
      const antes = itemSelecionado.quantidade;
      const unidade = itemSelecionado.unidade;
      await ajustarQuantidadeStock(itemSelecionado.id, quantidade, 'Ajuste de inventário');
      setModalAjuste(false); setQuantidadeReal(''); setItemSelecionado(null);
      await carregar();
      showAppAlert('Stock corrigido', `Antes: ${antes} ${unidade}\nDepois: ${quantidade} ${unidade}`);
    } catch (erro) { showAppAlert('Erro', erro instanceof Error ? erro.message : 'Não foi possível corrigir o stock.'); }
    finally { setProcessandoStock(false); }
  }

  async function confirmarAplicacaoCustos() {
    if (processandoStock) return;
    try {
      setProcessandoStock(true);
      await aplicarCustosPadraoImpressao();
      setModalCalculadora(false);
      await carregar();
      showAppAlert(
        'Custos corrigidos',
        'Os custos de Papel A4 e Tinta Epson L3252 foram atualizados no servidor. A alteração vale para novas impressões; os custos dos pedidos já impressos foram mantidos.'
      );
    } catch (erro) {
      showAppAlert('Erro', erro instanceof Error ? erro.message : 'Não foi possível atualizar os custos.');
    } finally {
      setProcessandoStock(false);
    }
  }

  function pedirConfirmacaoAplicacaoCustos() {
    showAppAlert(
      'Aplicar os custos de referência?',
      'Os valores abaixo passam a ser usados nas próximas impressões.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Aplicar custos', onPress: confirmarAplicacaoCustos },
      ],
      {
        details: [
          { label: 'Papel A4', value: '0,70 MT por folha' },
          { label: 'Tinta Epson L3252', value: '200,00 MT por frasco' },
        ],
        note: 'A tinta passa a ser controlada em frascos. Não altera quantidades, o Caixa nem os custos dos pedidos antigos.',
      },
    );
  }

  function pedirConfirmacaoAjuste() {
    if (!itemSelecionado || processandoStock) return;
    const quantidade = Number(quantidadeReal.replace(',', '.'));
    if (!Number.isFinite(quantidade) || quantidade < 0) {
      showAppAlert('Quantidade inválida', 'Informe uma quantidade válida.');
      return;
    }
    if (
      itemSelecionado.unidade.trim().toLocaleLowerCase() === 'folhas' &&
      !Number.isSafeInteger(quantidade)
    ) {
      showAppAlert('Quantidade inválida', 'A quantidade de folhas deve ser um número inteiro.');
      return;
    }
    showAppAlert(
      'Corrigir o stock?',
      'Use quando a contagem física não coincide com o sistema.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Guardar correção', onPress: confirmarAjuste },
      ],
      {
        tone: 'warning',
        details: [
          { label: 'Material', value: itemSelecionado.nome },
          { label: 'No sistema', value: formatarQuantidade(itemSelecionado.quantidade, itemSelecionado.unidade) },
          { label: 'Contagem física', value: formatarQuantidade(quantidade, itemSelecionado.unidade) },
          {
            label: 'Diferença',
            value: `${quantidade - itemSelecionado.quantidade > 0 ? '+' : ''}${formatarQuantidade(quantidade - itemSelecionado.quantidade, itemSelecionado.unidade)}`,
            destaque: true,
          },
        ],
        note: 'A diferença fica registada como ajuste de inventário (não conta como desperdício).',
      },
    );
  }

  function abrirEdicaoStock(item: ItemStock) {
    setItemSelecionado(item);
    setQuantidadeReal(String(item.quantidade));
    setModalAjuste(true);
  }

  function renderItem({ item }: { item: ItemStock }) {
    return (
      <MaterialCard
        item={item}
        onConfigEspiral={abrirConfiguracaoCapacidadeEspiral}
        onConfigTinta={abrirConfiguracaoTinta}
        onEditarCusto={abrirEdicaoCusto}
        onComprar={(it) => {
          setItemSelecionado(it);
          setQuantidadeCompra('');
          setValorCompra('');
          setModalCompra(true);
        }}
        onEditarStock={abrirEdicaoStock}
        onSaida={abrirSaida}
        onDesperdicio={abrirDesperdicio}
      />
    );
  }

  const modalOverlayStyle = [
    styles.modalOverlay,
    isDesktop && styles.modalOverlayDesktop,
  ];
  const modalContentStyle = [
    styles.modalContent,
    isDesktop && styles.modalContentDesktop,
  ];

  return (
    <>
      <FlatList
        style={styles.container}
        contentContainerStyle={[styles.content, isDesktop && { maxWidth: 1000, width: '100%', alignSelf: 'center' }]}
        data={itens}
        keyExtractor={(item) =>
          item.id.toString()
        }
        renderItem={renderItem}
        ListHeaderComponent={
          <>
            <View style={styles.pageHeader}>
              <View style={styles.pageHeaderTextos}>
                <Text style={styles.etapa}>Gestão de inventário</Text>
                <Text style={styles.title}>Materiais</Text>
                <Text style={styles.subtitle}>Inventário, custos e movimentos.</Text>
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Adicionar novo material"
                style={styles.addButton}
                onPress={abrirNovoMaterial}
              >
                <MaterialCommunityIcons name="plus" size={19} color={colors.surface} />
                <Text style={styles.addButtonText}>
                  {isDesktop ? 'Novo material' : 'Novo'}
                </Text>
              </Pressable>
            </View>

            {/* Cartão de destaque: quantos materiais há e quantos precisam de reposição. */}
            <View style={styles.destaque}>
              <View style={styles.luz} pointerEvents="none" />
              <View style={styles.destaqueMetric}>
                <Text style={styles.destaqueValor}>{resumoDisponivel ? itens.length : '—'}</Text>
                <Text style={styles.destaqueRotulo}>Materiais registados</Text>
              </View>
              <View style={styles.destaqueDivisor} />
              <View style={styles.destaqueMetric}>
                <Text style={[styles.destaqueValor, materiaisARepor > 0 && styles.destaqueValorAviso]}>
                  {resumoDisponivel ? materiaisARepor : '—'}
                </Text>
                <Text style={styles.destaqueRotulo}>A repor</Text>
              </View>
            </View>

            <Pressable accessibilityRole="button" style={styles.calculatorButton} onPress={() => setModalCalculadora(true)}>
              <View style={styles.calculatorIcone}>
                <MaterialCommunityIcons name="calculator-variant-outline" size={20} color={colors.brand} />
              </View>
              <Text style={styles.calculatorButtonText}>Calculadora de custos de impressão</Text>
              <MaterialCommunityIcons name="chevron-right" size={20} color={colors.subtle} />
            </Pressable>

            <Text style={styles.sectionTitle}>Materiais em stock</Text>
          </>
        }
        ListEmptyComponent={
          carregando ? (
            <View style={styles.empty}>
              <ActivityIndicator size="large" color={colors.brand} />
              <Text style={styles.emptyText}>A carregar materiais...</Text>
            </View>
          ) : erroCarregamento ? (
            <View style={styles.empty}>
              <MaterialCommunityIcons name="cloud-off-outline" size={40} color={colors.warning} />
              <Text style={styles.emptyTitle}>Materiais indisponíveis</Text>
              <Text style={styles.emptyText}>
                Verifique a ligação e tente novamente.
              </Text>
              <Pressable
                accessibilityRole="button"
                style={styles.emptyAction}
                onPress={() => void carregar()}
              >
                <MaterialCommunityIcons name="refresh" size={18} color={colors.surface} />
                <Text style={styles.emptyActionText}>Tentar novamente</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.empty}>
              <MaterialCommunityIcons name="cube-outline" size={44} color={colors.brand} />
              <Text style={styles.emptyTitle}>Nenhum material registado</Text>
              <Text style={styles.emptyText}>
                Adicione o primeiro material para começar o controlo do inventário.
              </Text>
              <Pressable
                accessibilityRole="button"
                style={styles.emptyAction}
                onPress={abrirNovoMaterial}
              >
                <MaterialCommunityIcons name="plus" size={19} color={colors.surface} />
                <Text style={styles.emptyActionText}>Adicionar material</Text>
              </Pressable>
            </View>
          )
        }
        ListFooterComponent={
          perdas.length > 0 ? (
            <View style={styles.lossHistory}>
              <Text style={styles.lossHistoryTitle}>
                Perdas/Desperdícios registados
              </Text>

              {perdas.map((perda) => (
                <View
                  key={perda.id}
                  style={styles.lossCard}
                >
                  <View>
                    <Text style={styles.lossMaterial}>
                      {perda.material}
                    </Text>
                    <Text style={styles.lossDetail}>
                      {perda.motivo} · {perda.data_criacao.slice(0, 10)}
                    </Text>
                  </View>

                  <Text style={styles.lossQuantity}>
                    - {perda.quantidade} {perda.unidade}
                  </Text>
                </View>
              ))}
            </View>
          ) : null
        }
      />

      {/* NOVO MATERIAL */}

      <Modal
        visible={modalNovo}
        transparent
        animationType={isDesktop ? 'fade' : 'slide'}
        onRequestClose={() =>
          setModalNovo(false)
        }
      >
        <View style={modalOverlayStyle}>
          <View style={[modalContentStyle, styles.formModal]}>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.formContent}
            >
            <AdminModalHeader
              title="Novo material"
              subtitle="Adicione o material e defina o nível para reposição."
              onClose={() => setModalNovo(false)}
            />
            <Text style={styles.formHint}>
              Cadastre as capas e espirais com a categoria Encadernação e unidade unidades. Espirais sem capacidade confirmada na embalagem/fornecedor não serão oferecidas nos pedidos.
            </Text>

            <Text style={styles.formLabel}>Nome do material</Text>
            <TextInput
              style={styles.input}
              placeholder="Nome do material"
              value={nome}
              onChangeText={alterarNomeMaterial}
            />

            <Text style={styles.formLabel}>Categoria</Text>
            <View style={styles.choiceGroup}>
              {categoriasDisponiveis.map((opcao) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: categoria === opcao }}
                  key={opcao}
                  style={[
                    styles.choiceButton,
                    categoria === opcao && styles.choiceSelected,
                  ]}
                  onPress={() => setCategoria(opcao)}
                >
                  <Text
                    style={[
                      styles.choiceText,
                      categoria === opcao && styles.choiceTextSelected,
                    ]}
                  >
                    {opcao}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.formLabel}>Unidade de contagem</Text>
            <View style={styles.choiceGroup}>
              {unidadesDisponiveis.map((opcao) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: unidade === opcao }}
                  key={opcao}
                  style={[
                    styles.choiceButton,
                    unidade === opcao && styles.choiceSelected,
                  ]}
                  onPress={() => setUnidade(opcao)}
                >
                  <Text
                    style={[
                      styles.choiceText,
                      unidade === opcao && styles.choiceTextSelected,
                    ]}
                  >
                    {opcao}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.formLabel}>Quantidade inicial</Text>
            <TextInput
              style={styles.input}
              placeholder={`Quantidade em ${unidade}`}
              keyboardType="decimal-pad"
              value={quantidade}
              onChangeText={setQuantidade}
            />

            <Text style={styles.formLabel}>Avisar quando chegar a</Text>
            <TextInput
              style={styles.input}
              placeholder={`Mínimo em ${unidade}`}
              keyboardType="decimal-pad"
              value={stockMinimo}
              onChangeText={setStockMinimo}
            />

            <ActionButton
              title="Guardar material"
              loading={processandoStock}
              onPress={guardarItem}
              style={styles.confirmButton}
            />
            <Pressable
              accessibilityRole="button"
              style={styles.cancelButton}
              onPress={() => setModalNovo(false)}
            >
              <Text style={styles.cancel}>Cancelar</Text>
            </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={modalSaida} transparent animationType="slide" onRequestClose={() => fecharModal(setModalSaida)}>
        <View style={modalOverlayStyle}>
          <View style={modalContentStyle}>
            <AdminModalHeader
              title="Saída manual"
              subtitle={`${itemSelecionado?.nome} · Stock atual: ${itemSelecionado?.quantidade} ${itemSelecionado?.unidade}`}
              onClose={() => fecharModal(setModalSaida)}
            />
            <Text style={styles.initialCostHint}>
              Use para material retirado fora dos pedidos (uso interno, oferta, transferência). Material estragado deve ser registado como desperdício.
            </Text>
            <Text style={styles.inputLabel}>Quantidade a retirar ({itemSelecionado?.unidade})</Text>
            <TextInput
              style={styles.input}
              keyboardType={itemSelecionado?.unidade.trim().toLocaleLowerCase() === 'folhas' ? 'number-pad' : 'decimal-pad'}
              accessibilityLabel={`Quantidade a retirar (${itemSelecionado?.unidade ?? ''})`}
              value={quantidadeSaida}
              onChangeText={setQuantidadeSaida}
            />
            <Text style={styles.inputLabel}>Motivo (opcional)</Text>
            <TextInput style={styles.input} accessibilityLabel="Motivo da saída" value={motivoSaida} onChangeText={setMotivoSaida} maxLength={120} />
            <ActionButton title="Registar saída" loading={processandoStock} onPress={pedirConfirmacaoSaida} style={styles.confirmButton} />
          </View>
        </View>
      </Modal>

      <CompraModal
        visible={modalCompra}
        onClose={() => fecharModal(setModalCompra)}
        overlayStyle={modalOverlayStyle}
        contentStyle={modalContentStyle}
        item={itemSelecionado}
        quantidade={quantidadeCompra}
        onQuantidade={setQuantidadeCompra}
        valor={valorCompra}
        onValor={setValorCompra}
        processando={processandoStock}
        onConfirmar={pedirConfirmacaoCompra}
      />

      <Modal visible={modalCustoUnitario} transparent animationType="slide" onRequestClose={() => fecharModal(setModalCustoUnitario)}>
        <View style={modalOverlayStyle}>
          <View style={modalContentStyle}>
            <AdminModalHeader
              title="Editar custo unitário"
              subtitle={itemSelecionado?.nome}
              onClose={() => fecharModal(setModalCustoUnitario)}
            />
            <Text style={styles.inputLabel}>Custo por {itemSelecionado?.unidade} (MT)</Text>
            <TextInput
              style={styles.input}
              keyboardType="decimal-pad"
              placeholder="0,00"
              value={valorCustoUnitario}
              onChangeText={setValorCustoUnitario}
            />
            <Text style={styles.initialCostHint}>Este custo será usado nos próximos cálculos. Não altera a quantidade, o Caixa nem os custos guardados nas impressões anteriores.</Text>
            <ActionButton title="Guardar custo" loading={processandoStock} onPress={pedirConfirmacaoCustoUnitario} style={styles.confirmButton} />
          </View>
        </View>
      </Modal>

      <Modal visible={modalConfigurarTinta} transparent animationType="slide" onRequestClose={() => fecharModal(setModalConfigurarTinta)}>
        <View style={modalOverlayStyle}>
          <ScrollView contentContainerStyle={[styles.configInkOverlay, isDesktop && styles.configInkOverlayDesktop]} keyboardShouldPersistTaps="handled">
            <View style={modalContentStyle}>
              <AdminModalHeader
                title="Configurar tinta em frascos"
                subtitle={itemSelecionado?.nome}
                onClose={() => fecharModal(setModalConfigurarTinta)}
              />
              <Text style={styles.initialCostHint}>Conte o total de frascos que quer controlar neste stock único. A quantidade anterior, que pode estar em pacotes, não será convertida automaticamente.</Text>
              <Text style={styles.inputLabel}>Frascos disponíveis agora</Text>
              <TextInput style={styles.input} keyboardType="decimal-pad" placeholder="Número de frascos" value={quantidadeFrascos} onChangeText={setQuantidadeFrascos} />
              <Text style={styles.inputLabel}>Avisar para repor quando restarem</Text>
              <TextInput style={styles.input} keyboardType="decimal-pad" placeholder="Número de frascos" value={minimoFrascos} onChangeText={setMinimoFrascos} />
              <Text style={styles.inputLabel}>Custo de um frasco (MT)</Text>
              <TextInput style={styles.input} keyboardType="decimal-pad" placeholder="0,00" value={custoPorFrasco} onChangeText={setCustoPorFrasco} />
              <Text style={styles.initialCostHint}>Esta configuração regista uma contagem/custo inicial; não cria despesa nem altera o Caixa.</Text>
              <ActionButton title="Guardar configuração" loading={processandoStock} onPress={pedirConfirmacaoConfiguracaoTinta} style={styles.confirmButton} />
            </View>
          </ScrollView>
        </View>
      </Modal>

      <Modal visible={modalCapacidadeEspiral} transparent animationType="slide" onRequestClose={() => fecharModal(setModalCapacidadeEspiral)}>
        <View style={modalOverlayStyle}>
          <View style={modalContentStyle}>
            <AdminModalHeader
              title="Compatibilidade da espiral"
              subtitle={itemSelecionado?.nome}
              onClose={() => fecharModal(setModalCapacidadeEspiral)}
            />
            <Text style={styles.initialCostHint}>
              Preencha somente a capacidade real indicada na embalagem ou confirmada pelo fornecedor. O sistema compara com as folhas físicas que serão usadas no pedido; não existe valor padrão.
            </Text>
            <Text style={styles.inputLabel}>Mínimo de folhas físicas por exemplar</Text>
            <TextInput
              style={styles.input}
              keyboardType="number-pad"
              placeholder="Número de folhas"
              value={minimoFolhasEspiral}
              onChangeText={setMinimoFolhasEspiral}
            />
            <Text style={styles.inputLabel}>Máximo de folhas físicas por exemplar</Text>
            <TextInput
              style={styles.input}
              keyboardType="number-pad"
              placeholder="Número de folhas"
              value={maximoFolhasEspiral}
              onChangeText={setMaximoFolhasEspiral}
            />
            <ActionButton title="Guardar capacidade confirmada" loading={processandoStock} onPress={guardarCapacidadeEspiral} style={styles.confirmButton} />
          </View>
        </View>
      </Modal>

      <CalculadoraModal
        visible={modalCalculadora}
        onClose={() => setModalCalculadora(false)}
        overlayStyle={modalOverlayStyle}
        contentStyle={modalContentStyle}
        processando={processandoStock}
        onAplicar={pedirConfirmacaoAplicacaoCustos}
      />

      <Modal visible={modalDesperdicio} transparent animationType="slide" onRequestClose={() => fecharModal(setModalDesperdicio)}>
        <View style={modalOverlayStyle}><View style={modalContentStyle}>
          <AdminModalHeader
            title="Registar desperdício"
            subtitle={`${itemSelecionado?.nome} · Stock atual: ${itemSelecionado?.quantidade} ${itemSelecionado?.unidade}`}
            onClose={() => fecharModal(setModalDesperdicio)}
          />
          <Text style={styles.inputLabel}>Quantidade perdida</Text><TextInput style={styles.input} keyboardType="number-pad" value={quantidadeDesperdicio} onChangeText={setQuantidadeDesperdicio} placeholder="Quantidade" />
          <Text style={styles.inputLabel}>Motivo</Text><TextInput style={styles.input} value={motivoDesperdicio} onChangeText={setMotivoDesperdicio} placeholder="Descreva o que aconteceu" />
          <ActionButton title="Confirmar desperdício" loading={processandoStock} onPress={pedirConfirmacaoDesperdicio} style={styles.confirmButton} />
        </View></View>
      </Modal>

      <EditarStockModal
        visible={modalAjuste}
        onClose={() => fecharModal(setModalAjuste)}
        overlayStyle={modalOverlayStyle}
        contentStyle={modalContentStyle}
        item={itemSelecionado}
        quantidade={quantidadeReal}
        onQuantidade={setQuantidadeReal}
        processando={processandoStock}
        onConfirmar={pedirConfirmacaoAjuste}
      />
    </>
  );
}
