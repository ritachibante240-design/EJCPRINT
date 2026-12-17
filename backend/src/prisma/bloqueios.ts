import { Prisma } from '@prisma/client';

// Bloqueios de linha para operações que leem um valor e depois gravam outro calculado
// a partir dele (quantidade em stock, total pago de um pedido).
//
// Sem isto, no MySQL, duas operações ao mesmo tempo liam o mesmo valor antigo e a
// segunda apagava o efeito da primeira (por exemplo, duas compras de papel e só uma
// somada ao stock, mas as duas registadas como despesa).
//
// Cada função faz um UPDATE que não altera nada, só para ficar com o bloqueio da linha
// até ao fim da transação. TEM DE SER A PRIMEIRA instrução da transação: no MySQL, as
// leituras seguintes só veem os dados atualizados se começarem depois do bloqueio.
// Funciona também no SQLite usado em desenvolvimento.

type Transacao = Prisma.TransactionClient;

export async function bloquearMaterial(transacao: Transacao, stockItemId: string) {
  await transacao.$executeRaw`UPDATE \`StockItem\` SET \`updatedAt\` = \`updatedAt\` WHERE \`id\` = ${stockItemId}`;
}

export async function bloquearMateriaisPorNome(transacao: Transacao, nomesNormalizados: string[]) {
  if (nomesNormalizados.length === 0) return;
  await transacao.$executeRaw`UPDATE \`StockItem\` SET \`updatedAt\` = \`updatedAt\` WHERE \`normalizedName\` IN (${Prisma.join(nomesNormalizados)})`;
}

export async function bloquearPedido(transacao: Transacao, orderId: string) {
  await transacao.$executeRaw`UPDATE \`Order\` SET \`updatedAt\` = \`updatedAt\` WHERE \`id\` = ${orderId}`;
}

export async function bloquearPedidoDoPagamento(transacao: Transacao, paymentId: string) {
  await transacao.$executeRaw`UPDATE \`Order\` SET \`updatedAt\` = \`updatedAt\` WHERE \`id\` = (SELECT \`orderId\` FROM \`Payment\` WHERE \`id\` = ${paymentId})`;
}
