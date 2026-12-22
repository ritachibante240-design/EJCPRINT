// Contas com dinheiro em centavos (inteiros), para evitar erros de arredondamento
// como 150,70 - 100,50 = 50,199999… que faziam recusar pagamentos válidos.

export type TipoPagamento = 'SINAL' | 'SALDO' | 'TOTAL';

export function paraCentavos(valor: number): number {
  return Math.round((valor + Number.EPSILON) * 100);
}

/** Quanto falta pagar, em centavos (nunca negativo). */
export function calcularFaltaCentavos(total: number, valorPago: number): number {
  return Math.max(paraCentavos(total) - paraCentavos(valorPago), 0);
}

export function determinarTipoPagamento(totalPedido: number, valorPago: number, novoPagamento: number): TipoPagamento {
  const pagoCentavos = paraCentavos(valorPago);
  const novoTotalCentavos = pagoCentavos + paraCentavos(novoPagamento);
  if (pagoCentavos === 0 && novoTotalCentavos >= paraCentavos(totalPedido)) return 'TOTAL';
  if (pagoCentavos === 0) return 'SINAL';
  return 'SALDO';
}
