import { BadRequestException, ConflictException, Injectable, NotFoundException, StreamableFile } from '@nestjs/common';
import { createHash, randomUUID } from 'node:crypto';
import { basename, extname } from 'node:path';
import { PrismaService } from '../prisma/prisma.service';
import { bloquearPedido, bloquearPedidoDoPagamento } from '../prisma/bloqueios';
import { ObjectStorageService } from '../storage/object-storage.service';
@Injectable()
export class PaymentsService {
  private proofHashBackfill: Promise<void> | null = null;

  constructor(private readonly prisma: PrismaService, private readonly proofStorage: ObjectStorageService) {}
  async create(input: { externalReference: string; orderId: string; amountCents: number; method: string; type: string; reference?: string }, proof?: Express.Multer.File) {
    const reference = input.externalReference.trim();
    if (!reference) throw new BadRequestException('Referência do pagamento inválida.');
    const existing = await this.prisma.payment.findUnique({
      where: { externalReference: reference },
      select: { id: true, orderId: true, status: true, confirmedAt: true, rejectionReason: true },
    });
    if (existing) {
      if (existing.orderId !== input.orderId) {
        throw new ConflictException('A referência deste pagamento já está associada a outro pedido.');
      }
      return existing;
    }
    if (input.method.trim() !== 'Dinheiro' && !proof) throw new BadRequestException('O comprovativo é obrigatório para este método de pagamento.');

    const proofSha256 = proof
      ? createHash('sha256').update(proof.buffer).digest('hex')
      : null;
    if (proofSha256) await this.ensureLegacyProofHashes();

    const storedProof = proof ? await this.storeProof(proof) : null;
    try {
      const result = await this.prisma.$transaction(async (transaction) => {
        await bloquearPedido(transaction, input.orderId);
        const retry = await transaction.payment.findUnique({
          where: { externalReference: reference },
          select: { id: true, orderId: true, status: true, confirmedAt: true, rejectionReason: true },
        });
        if (retry) {
          if (retry.orderId !== input.orderId) {
            throw new ConflictException('A referência deste pagamento já está associada a outro pedido.');
          }
          return { payment: retry, proofWasUsed: false };
        }

        if (proofSha256) {
          const duplicate = await transaction.payment.findUnique({
            where: { proofSha256 },
            select: { id: true },
          });
          if (duplicate) {
            throw new BadRequestException('Este comprovativo já foi enviado noutro pagamento. Anexe um comprovativo diferente.');
          }
        }

        const order = await transaction.order.findUnique({
          where: { id: input.orderId },
          include: { payments: { where: { status: 'CONFIRMED' } } },
        });
        if (!order) throw new NotFoundException('Pedido não encontrado.');

        const hasPending = await transaction.payment.findFirst({
          where: { orderId: order.id, status: 'PENDING' },
        });
        if (hasPending) throw new BadRequestException('Já existe um pagamento aguardando análise.');

        const paidCents = order.payments.reduce((sum, payment) => sum + payment.amountCents, 0);
        if (input.amountCents > order.totalCents - paidCents) {
          throw new BadRequestException('Valor superior ao saldo pendente do pedido.');
        }

        const payment = await transaction.payment.create({
          data: {
            externalReference: reference,
            orderId: order.id,
            amountCents: input.amountCents,
            method: input.method.trim(),
            type: input.type.trim(),
            reference: input.reference?.trim() || null,
            proofSha256,
            proofStorageKey: storedProof?.storageKey,
            proofOriginalName: storedProof?.originalName,
            proofMimeType: storedProof?.mimeType,
            proofSizeBytes: storedProof?.sizeBytes,
          },
          select: { id: true, status: true, confirmedAt: true, rejectionReason: true },
        });
        return { payment, proofWasUsed: Boolean(storedProof) };
      });

      if (storedProof && !result.proofWasUsed) {
        await this.proofStorage.delete(storedProof.storageKey).catch(() => undefined);
      }
      return result.payment;
    } catch (error) {
      if (storedProof) {
        await this.proofStorage.delete(storedProof.storageKey).catch(() => undefined);
      }
      if (this.isProofHashUniqueViolation(error)) {
        throw new BadRequestException('Este comprovativo já foi enviado noutro pagamento. Anexe um comprovativo diferente.');
      }
      throw error;
    }
  }

  async createConfirmed(input: { externalReference: string; orderId: string; amountCents: number; method: string; type: string; reference?: string }, actor = 'Administrador') {
    const externalReference = input.externalReference.trim();
    if (!externalReference) throw new BadRequestException('Referência do pagamento inválida.');

    return this.prisma.$transaction(async (transaction) => {
      await bloquearPedido(transaction, input.orderId);
      const existing = await transaction.payment.findUnique({
        where: { externalReference },
      });
      if (existing) {
        if (existing.orderId !== input.orderId) {
          throw new ConflictException('A referência deste pagamento já está associada a outro pedido.');
        }
        if (existing.status === 'CONFIRMED') return existing;
        if (existing.status !== 'PENDING') {
          throw new BadRequestException('Este pagamento já foi rejeitado.');
        }
      }

      const order = await transaction.order.findUnique({
        where: { id: input.orderId },
        include: { payments: { where: { status: 'CONFIRMED' } } },
      });
      if (!order) throw new NotFoundException('Pedido não encontrado.');

      const paidCents = order.payments.reduce((sum, payment) => sum + payment.amountCents, 0);
      if (input.amountCents > order.totalCents - paidCents) {
        throw new BadRequestException('A aprovação excederia o total do pedido.');
      }

      if (existing) {
        const updated = await transaction.payment.update({
          where: { id: existing.id },
          data: { status: 'CONFIRMED', confirmedAt: new Date() },
        });
        await transaction.adminAuditLog.create({
          data: {
            actor,
            action: 'PAYMENT_CONFIRMED',
            entityType: 'PAYMENT',
            entityId: updated.id,
            summary: `Pagamento ${updated.id} de ${updated.amountCents / 100} MT confirmado para o pedido ${order.number}.`,
          },
        });
        return updated;
      }

      const payment = await transaction.payment.create({
        data: {
          externalReference,
          orderId: order.id,
          amountCents: input.amountCents,
          method: input.method.trim(),
          type: input.type.trim(),
          reference: input.reference?.trim() || null,
          status: 'CONFIRMED',
          confirmedAt: new Date(),
        },
      });
      await transaction.adminAuditLog.create({
        data: {
          actor,
          action: 'PAYMENT_CONFIRMED',
          entityType: 'PAYMENT',
          entityId: payment.id,
          summary: `Pagamento de ${payment.amountCents / 100} MT registado como confirmado para o pedido ${order.number}.`,
        },
      });
      return payment;
    });
  }

  pending() { return this.prisma.payment.findMany({ where: { status: 'PENDING' }, include: { order: true }, orderBy: { createdAt: 'asc' } }); }
  async findOne(id: string) {
    const payment = await this.prisma.payment.findUnique({ where: { id }, include: { order: true } });
    if (!payment) throw new NotFoundException('Pagamento não encontrado.');
    return payment;
  }

  async proof(id: string) {
    const payment = await this.prisma.payment.findUnique({ where: { id } });
    if (!payment?.proofStorageKey) throw new NotFoundException('Comprovativo não encontrado.');
    const file = await this.proofStorage.get(payment.proofStorageKey);
    return { file: new StreamableFile(file), mimeType: payment.proofMimeType ?? 'application/octet-stream', name: payment.proofOriginalName ?? basename(payment.proofStorageKey) };
  }

  private async storeProof(proof: Express.Multer.File) {
    const extension = extname(proof.originalname).toLowerCase() || '.bin';
    const storageKey = `${randomUUID()}${extension}`;
    await this.proofStorage.put(storageKey, proof.buffer, proof.mimetype);
    return {
      storageKey,
      originalName: basename(proof.originalname),
      mimeType: proof.mimetype,
      sizeBytes: proof.size,
    };
  }

  private async ensureLegacyProofHashes() {
    if (!this.proofHashBackfill) {
      this.proofHashBackfill = this.backfillLegacyProofHashes().catch((error) => {
        this.proofHashBackfill = null;
        throw error;
      });
    }
    await this.proofHashBackfill;
  }

  private async backfillLegacyProofHashes() {
    const payments = await this.prisma.payment.findMany({
      where: { proofStorageKey: { not: null }, proofSha256: null },
      select: { id: true, proofStorageKey: true },
    });
    for (const payment of payments) {
      if (!payment.proofStorageKey) continue;
      let buffer: Buffer;
      try {
        buffer = await this.proofStorage.get(payment.proofStorageKey);
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') continue;
        throw error;
      }
      const proofSha256 = createHash('sha256').update(buffer).digest('hex');
      try {
        await this.prisma.payment.update({ where: { id: payment.id }, data: { proofSha256 } });
      } catch (error) {
        if (!this.isProofHashUniqueViolation(error)) throw error;
      }
    }
  }

  private isProofHashUniqueViolation(error: unknown) {
    const prismaError = error as { code?: string; meta?: { target?: string | string[] } };
    if (prismaError.code !== 'P2002') return false;
    const target = Array.isArray(prismaError.meta?.target)
      ? prismaError.meta.target.join(' ')
      : String(prismaError.meta?.target ?? '');
    return target.includes('proofSha256');
  }

  async approve(id: string, actor = 'Administrador') {
    return this.prisma.$transaction(async (transaction) => {
      await bloquearPedidoDoPagamento(transaction, id);
      const payment = await transaction.payment.findUnique({ where: { id }, include: { order: true } });
      if (!payment) throw new NotFoundException('Pagamento não encontrado.');
      if (payment.status === 'CONFIRMED') return payment;
      if (payment.status !== 'PENDING') throw new BadRequestException('Este pagamento já foi rejeitado.');

      const confirmed = await transaction.payment.aggregate({
        where: { orderId: payment.orderId, status: 'CONFIRMED' },
        _sum: { amountCents: true },
      });
      const paidCents = confirmed._sum.amountCents ?? 0;
      if (payment.amountCents > payment.order.totalCents - paidCents) {
        throw new BadRequestException('A aprovação excederia o total do pedido.');
      }

      const updated = await transaction.payment.update({ where: { id }, data: { status: 'CONFIRMED', confirmedAt: new Date() } });
      await transaction.adminAuditLog.create({
        data: {
          actor,
          action: 'PAYMENT_CONFIRMED',
          entityType: 'PAYMENT',
          entityId: updated.id,
          summary: `Pagamento de ${updated.amountCents / 100} MT confirmado para o pedido ${payment.order.number}.`,
        },
      });
      return updated;
    });
  }

  async reject(id: string, reason: string, actor = 'Administrador') {
    const motivo = reason.trim();
    if (!motivo) throw new BadRequestException('Informe o motivo.');
    return this.prisma.$transaction(async (transaction) => {
      const payment = await transaction.payment.findUnique({ where: { id }, include: { order: true } });
      if (!payment) throw new NotFoundException('Pagamento não encontrado.');
      if (payment.status === 'REJECTED') return payment;
      if (payment.status !== 'PENDING') throw new BadRequestException('Um pagamento confirmado não pode ser reprovado.');
      const updated = await transaction.payment.update({ where: { id }, data: { status: 'REJECTED', rejectionReason: motivo } });
      await transaction.adminAuditLog.create({
        data: {
          actor,
          action: 'PAYMENT_REJECTED',
          entityType: 'PAYMENT',
          entityId: updated.id,
          summary: `Pagamento de ${updated.amountCents / 100} MT rejeitado para o pedido ${payment.order.number}. Motivo: ${motivo}`,
        },
      });
      return updated;
    });
  }
}
