import { Platform } from 'react-native';
import { db, executarTransacaoLocal } from '../database/database';
import { sincronizarPagamentoLocal } from './sincronizacaoPagamentoService';
import { obterTokenAdministrador } from './adminAuthService';
import { formatarDinheiro } from '../utils/formatters';
import { calcularFaltaCentavos, paraCentavos, type TipoPagamento } from '../utils/dinheiro';
import { obterUrlApi } from '../utils/api';

export { determinarTipoPagamento, type TipoPagamento } from '../utils/dinheiro';

// cspell:ignore Metodo
export type MetodoPagamento =
  | 'Dinheiro'
  | 'M-Pesa'
  | 'e-Mola'
  | 'Transferência'
  | 'Outro';

export type StatusPagamento = 'PENDENTE' | 'CONFIRMADO' | 'REJEITADO';

export type Pagamento = {
  id: number;
  pedido_id: number;
  valor: number;
  metodo: MetodoPagamento;
  referencia: string | null;
  data_criacao: string;
  tipo: TipoPagamento;
  status: StatusPagamento;
  comprovativo_nome: string | null;
  comprovativo_uri: string | null;
  data_confirmacao: string | null;
  motivo_rejeicao: string | null;
  sync_chave: string | null;
  remoto_id: string | null;
  sincronizacao_estado: 'PENDENTE' | 'SINCRONIZADO' | 'ERRO';
  sincronizacao_erro: string | null;
};

export type PagamentoPendente = Pagamento & { numero_pedido: string; cliente: string; contacto: string; total_pedido: number; valor_pago: number };


export async function registrarPagamento(
  pedidoId: number,
  valor: number,
  metodo: MetodoPagamento,
  referencia?: string,
  tipo: TipoPagamento = 'TOTAL'
) {
  if (!Number.isFinite(valor) || valor <= 0) {
    throw new Error(
      'O valor do pagamento deve ser maior que zero.'
    );
  }

  await executarTransacaoLocal(async (transacao) => {
    const pedido =
      await transacao.getFirstAsync<{
        id: number;
        numero: string;
        total: number;
        valor_pago: number;
        estado: string;
      }>(
        `
          SELECT
            id,
            numero,
            total,
            valor_pago,
            estado
          FROM pedidos
          WHERE id = ?
        `,
        pedidoId
      );

    if (!pedido) {
      throw new Error(
        'Pedido não encontrado.'
      );
    }

    if (pedido.estado === 'Cancelado') {
      throw new Error(
        'Não é possível receber pagamento de um pedido cancelado.'
      );
    }

    // Contas em centavos: com decimais (ex.: 150,70 - 100,50) o JavaScript dá
    // 50,199999… e recusava o valor exato que faltava pagar.
    const faltaCentavos = calcularFaltaCentavos(pedido.total, pedido.valor_pago ?? 0);

    if (faltaCentavos <= 0) {
      throw new Error(
        'Este pedido já está totalmente pago.'
      );
    }

    if (paraCentavos(valor) > faltaCentavos) {
      throw new Error(
        `O valor máximo a receber é ${formatarDinheiro(faltaCentavos / 100)}.`
      );
    }

    const agora =
      new Date().toISOString();

    await transacao.runAsync(
      `
        INSERT INTO pagamentos (
          pedido_id,
          valor,
          metodo,
        referencia,
        data_criacao,
        tipo,
        status,
        data_confirmacao
      )
      VALUES (?, ?, ?, ?, ?, ?, 'CONFIRMADO', ?)
      `,
      pedidoId,
      valor,
      metodo,
      referencia?.trim() || null,
      agora,
      tipo,
      agora
    );

    await transacao.runAsync(
      `
        UPDATE pedidos
        SET valor_pago = ROUND(valor_pago + ?, 2)
        WHERE id = ?
      `,
      valor,
      pedidoId
    );
  });
}

export async function registrarPagamentoDinheiro(pedidoId: number, valor: number, tipo: TipoPagamento) {
  return registrarPagamento(pedidoId, valor, 'Dinheiro', undefined, tipo);
}

async function converterBlobUrlEmDataUrl(uri: string): Promise<string> {
  const blob = await (await fetch(uri)).blob();
  return await new Promise<string>((resolver, rejeitar) => {
    const leitor = new FileReader();
    leitor.onload = () =>
      typeof leitor.result === 'string'
        ? resolver(leitor.result)
        : rejeitar(new Error('Não foi possível ler o comprovativo.'));
    leitor.onerror = () => rejeitar(leitor.error ?? new Error('Não foi possível ler o comprovativo.'));
    leitor.readAsDataURL(blob);
  });
}

export async function enviarPagamento(
  pedidoId: number,
  valor: number,
  metodo: MetodoPagamento,
  tipo: TipoPagamento,
  referencia?: string,
  comprovativoNome?: string,
  comprovativoUri?: string
) {
  if (!Number.isFinite(valor) || valor <= 0) throw new Error('O valor deve ser maior que zero.');
  const pedido = await db.getFirstAsync<{ total: number; valor_pago: number; estado: string }>('SELECT total, valor_pago, estado FROM pedidos WHERE id = ?', pedidoId);
  if (!pedido) throw new Error('Pedido não encontrado.');
  if (pedido.estado === 'Cancelado') throw new Error('Este pedido foi cancelado.');
  const faltaCentavos = calcularFaltaCentavos(pedido.total, pedido.valor_pago ?? 0);
  if (faltaCentavos <= 0) throw new Error('Este pedido já está totalmente pago.');
  if (paraCentavos(valor) > faltaCentavos) throw new Error(`Faltam apenas ${formatarDinheiro(faltaCentavos / 100)}.`);
  if (metodo !== 'Dinheiro' && !comprovativoUri) throw new Error('Anexe o comprovativo do pagamento.');
  if (Platform.OS === 'web' && comprovativoUri?.startsWith('blob:')) {
    // Endereços blob: deixam de existir quando a página é recarregada; guardamos o conteúdo.
    comprovativoUri = await converterBlobUrlEmDataUrl(comprovativoUri);
  }
  // Verificação, gravação e chave de sincronização numa só transação: dois toques seguidos
  // não criam dois pagamentos pendentes, e nenhum fica gravado sem chave.
  let pagamentoId = 0;
  await executarTransacaoLocal(async (transacao) => {
    const pagamentoPendente = await transacao.getFirstAsync<{ id: number }>(
      `SELECT id FROM pagamentos WHERE pedido_id = ? AND status = 'PENDENTE' LIMIT 1`,
      pedidoId
    );
    if (pagamentoPendente) {
      throw new Error('Já existe um pagamento aguardando análise. Aguarde a confirmação antes de enviar outro comprovativo.');
    }
    const resultado = await transacao.runAsync(
      `INSERT INTO pagamentos (pedido_id, valor, metodo, referencia, data_criacao, tipo, status, comprovativo_nome, comprovativo_uri)
       VALUES (?, ?, ?, ?, ?, ?, 'PENDENTE', ?, ?)`,
      pedidoId, valor, metodo, referencia?.trim() || null, new Date().toISOString(), tipo, comprovativoNome ?? null, comprovativoUri ?? null
    );
    pagamentoId = resultado.lastInsertRowId;
    await transacao.runAsync(
      'UPDATE pagamentos SET sync_chave = ? WHERE id = ?',
      `pagamento-${pagamentoId}-${Date.now()}`,
      pagamentoId
    );
  });
  const criado = await db.getFirstAsync<Pagamento>('SELECT * FROM pagamentos WHERE id = ?', pagamentoId);
  if (criado) {
    try {
      await sincronizarPagamentoLocal(criado, { propagarErrosDeCliente: true });
    } catch (erro) {
      await db.runAsync('DELETE FROM pagamentos WHERE id = ? AND remoto_id IS NULL', criado.id);
      throw erro;
    }
  }
}

export const enviarPagamentoPendente = enviarPagamento;

export async function confirmarPagamento(id: number) {
  let pagamentoConfirmado: Pagamento | null = null;
  await executarTransacaoLocal(async (transacao) => {
    const pagamento = await transacao.getFirstAsync<Pagamento>('SELECT * FROM pagamentos WHERE id = ?', id);
    if (!pagamento) throw new Error('Pagamento não encontrado.');
    // O painel pode receber uma atualização enquanto o utilizador ainda tem a lista aberta.
    // Nesse caso, tornar a aprovação idempotente evita uma rejeição não tratada ao tocar duas vezes.
    if (pagamento.status !== 'PENDENTE') return;
    const agora = new Date().toISOString();
    await transacao.runAsync("UPDATE pagamentos SET status = 'CONFIRMADO', data_confirmacao = ? WHERE id = ?", agora, id);
    await transacao.runAsync('UPDATE pedidos SET valor_pago = ROUND(valor_pago + ?, 2) WHERE id = ?', pagamento.valor, pagamento.pedido_id);
    await transacao.runAsync("UPDATE pagamentos SET sincronizacao_estado = 'PENDENTE' WHERE id = ?", id);
    pagamentoConfirmado = await transacao.getFirstAsync<Pagamento>('SELECT * FROM pagamentos WHERE id = ?', id);
  });
  if (pagamentoConfirmado) {
    try {
      await sincronizarPagamentoLocal(pagamentoConfirmado, { propagarErros: true });
    } catch (erro) {
      await executarTransacaoLocal(async (transacao) => {
        const atual = await transacao.getFirstAsync<Pagamento>(
          'SELECT * FROM pagamentos WHERE id = ?',
          id
        );
        if (atual?.status !== 'CONFIRMADO') return;
        await transacao.runAsync(
          `UPDATE pagamentos
           SET status = 'PENDENTE', data_confirmacao = NULL, sincronizacao_estado = 'PENDENTE'
           WHERE id = ?`,
          id
        );
        await transacao.runAsync(
          'UPDATE pedidos SET valor_pago = MAX(ROUND(valor_pago - ?, 2), 0) WHERE id = ?',
          atual.valor,
          atual.pedido_id
        );
      });
      throw new Error(
        `Não foi possível confirmar o pagamento no servidor. Verifique a ligação e tente novamente. ${erro instanceof Error ? erro.message : ''}`.trim()
      );
    }
  }
}

export async function rejeitarPagamento(id: number, motivo: string) {
  if (!motivo.trim()) throw new Error('Selecione ou informe o motivo da reprovação.');
  // Estado e marca de sincronização na mesma instrução: a rejeição nunca fica por enviar ao servidor.
  const result = await db.runAsync(
    "UPDATE pagamentos SET status = 'REJEITADO', motivo_rejeicao = ?, sincronizacao_estado = 'PENDENTE' WHERE id = ? AND status = 'PENDENTE'",
    motivo.trim(),
    id
  );
  if (result.changes === 0) throw new Error('Pagamento não encontrado ou já analisado.');
  const rejeitado = await db.getFirstAsync<Pagamento>('SELECT * FROM pagamentos WHERE id = ?', id);
  if (rejeitado) await sincronizarPagamentoLocal(rejeitado);
}

export async function listarPagamentos() {
  return db.getAllAsync<Pagamento & { numero_pedido: string; cliente: string }>(`
    SELECT pg.*, p.numero AS numero_pedido, p.cliente
    FROM pagamentos pg INNER JOIN pedidos p ON p.id = pg.pedido_id
    ORDER BY pg.data_criacao DESC
  `);
}

export async function listarPagamentosPedido(pedidoId: number) {
  return db.getAllAsync<Pagamento>(
    'SELECT * FROM pagamentos WHERE pedido_id = ? ORDER BY data_criacao DESC',
    pedidoId
  );
}

export async function obterPagamentoPendentePedido(pedidoId: number) {
  return db.getFirstAsync<Pagamento>(
    `SELECT * FROM pagamentos WHERE pedido_id = ? AND status = 'PENDENTE' ORDER BY data_criacao DESC LIMIT 1`,
    pedidoId
  );
}

export async function listarPagamentosPendentes() {
  return db.getAllAsync<PagamentoPendente>(`SELECT pg.*, p.numero AS numero_pedido, p.cliente, p.contacto, p.total AS total_pedido, p.valor_pago FROM pagamentos pg INNER JOIN pedidos p ON p.id = pg.pedido_id WHERE pg.status = 'PENDENTE' ORDER BY pg.data_criacao ASC`);
}

export async function contarPagamentosPendentes() {
  const apiUrl = obterUrlApi();
  if (apiUrl) {
    const token = await obterTokenAdministrador();
    if (!token) throw new Error('Inicie sessão como administrador para consultar pagamentos pendentes.');
    const response = await fetch(`${apiUrl}/payments/pending`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) throw new Error(`Não foi possível consultar pagamentos pendentes (API ${response.status}).`);
    const pagamentosRemotos: unknown = await response.json();
    if (!Array.isArray(pagamentosRemotos)) throw new Error('Resposta inválida do backend ao consultar pagamentos pendentes.');
    return pagamentosRemotos.length;
  }

  const resultado = await db.getFirstAsync<{ total: number }>("SELECT COUNT(*) AS total FROM pagamentos WHERE status = 'PENDENTE'");
  return resultado?.total ?? 0;
}
