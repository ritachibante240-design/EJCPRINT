// Tradução entre os estados do pedido no servidor e os nomes usados na app.
// Um só sítio (antes havia três cópias desta tabela).

export type EstadoPedidoRemoto =
  | 'RECEIVED'
  | 'PREPARING'
  | 'PRINTING'
  | 'READY_FOR_PICKUP'
  | 'DELIVERED'
  | 'CANCELLED';

export const ESTADO_REMOTO_PARA_LOCAL: Readonly<Record<EstadoPedidoRemoto, string>> = {
  RECEIVED: 'Pedido recebido',
  PREPARING: 'Em preparação',
  PRINTING: 'Em impressão',
  READY_FOR_PICKUP: 'Pronto para levantamento',
  DELIVERED: 'Entregue',
  CANCELLED: 'Cancelado',
};

export const ESTADO_LOCAL_PARA_REMOTO: Readonly<Record<string, EstadoPedidoRemoto>> = Object.fromEntries(
  Object.entries(ESTADO_REMOTO_PARA_LOCAL).map(([remoto, local]) => [local, remoto as EstadoPedidoRemoto])
);

export function ehEstadoPedidoRemoto(valor: unknown): valor is EstadoPedidoRemoto {
  return typeof valor === 'string' && Object.prototype.hasOwnProperty.call(ESTADO_REMOTO_PARA_LOCAL, valor);
}

/** Nome do estado na app para um estado vindo do servidor, ou undefined se for desconhecido. */
export function estadoLocalDoRemoto(valor: unknown): string | undefined {
  return ehEstadoPedidoRemoto(valor) ? ESTADO_REMOTO_PARA_LOCAL[valor] : undefined;
}

/** Estado do servidor para um nome de estado da app, ou undefined se for desconhecido. */
export function estadoRemotoDoLocal(valor: string): EstadoPedidoRemoto | undefined {
  return Object.prototype.hasOwnProperty.call(ESTADO_LOCAL_PARA_REMOTO, valor)
    ? ESTADO_LOCAL_PARA_REMOTO[valor]
    : undefined;
}
