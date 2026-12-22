import { ConflictException, Injectable, InternalServerErrorException, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';

type AdminSession = {
  sub: string;
  role: 'ADMIN';
  iat: number;
  exp: number;
  sessionVersion?: number;
};

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(private readonly config: ConfigService, private readonly prisma: PrismaService) {}

  async login(email: string, password: string) {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email: normalizedEmail } });
    // Assim que existe um administrador na base de dados (por exemplo, depois de uma
    // recuperação de palavra-passe), a base de dados passa a ser a única fonte de verdade.
    // Deixamos de aceitar a palavra-passe antiga das variáveis de ambiente, para que uma
    // reposição de senha tenha mesmo efeito.
    if (user?.role === 'ADMIN' && user.passwordHash) {
      if (this.matchesPassword(password, user.passwordHash)) {
        return this.createSession(user.id, 'ADMIN', user.sessionVersion);
      }
      throw new UnauthorizedException('Credenciais de administrador inválidas.');
    }
    return this.loginAdmin(email, password);
  }

  async createAdminUser(name: string, email: string, password: string) {
    try {
      return await this.prisma.user.create({
        data: { name: name.trim(), email: email.trim().toLowerCase(), passwordHash: this.hashPassword(password), role: 'ADMIN' },
        select: { id: true, name: true, email: true, role: true, createdAt: true },
      });
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'P2002') throw new ConflictException('Já existe um utilizador com este e-mail.');
      throw error;
    }
  }

  loginAdmin(email: string, password: string) {
    const adminEmail = this.required('ADMIN_EMAIL').toLowerCase();
    const passwordHash = this.required('ADMIN_PASSWORD_HASH');

    if (email.trim().toLowerCase() !== adminEmail || !this.matchesPassword(password, passwordHash)) {
      throw new UnauthorizedException('Credenciais de administrador inválidas.');
    }

    return this.createSession(adminEmail, 'ADMIN');
  }

  async requestPasswordReset(email: string) {
    const normalizedEmail = email.trim().toLowerCase();
    let user = await this.prisma.user.findUnique({ where: { email: normalizedEmail } });
    // O administrador por omissão vem das variáveis de ambiente e pode ainda não existir
    // na base de dados. Se for esse o email, criamo-lo aqui (com a mesma palavra-passe),
    // para que a recuperação de senha possa gerar e enviar o código.
    if (!user && normalizedEmail === this.required('ADMIN_EMAIL').toLowerCase()) {
      user = await this.prisma.user.create({
        data: {
          name: 'Administrador',
          email: normalizedEmail,
          passwordHash: this.required('ADMIN_PASSWORD_HASH'),
          role: 'ADMIN',
        },
      });
    }
    if (user?.role === 'ADMIN' && user.passwordHash) {
      const code = randomBytes(4).toString('hex').toUpperCase();
      const tokenHash = createHash('sha256').update(code).digest('hex');
      await this.prisma.user.update({ where: { id: user.id }, data: { resetTokenHash: tokenHash, resetTokenExpiresAt: new Date(Date.now() + 10 * 60 * 1000), resetTokenUsedAt: null } });
      await this.enviarEmailRecuperacao(user.email!, user.name, code);
    }
    return { message: 'Se o e-mail estiver registado, receberá um código de recuperação.' };
  }

  private async enviarEmailRecuperacao(email: string, nome: string, code: string) {
    const remetenteConfigurado = this.required('SMTP_FROM');
    const remetente = remetenteConfigurado.match(/^\s*(.*?)\s*<([^<>]+)>\s*$/);
    const senderEmail = remetente?.[2].trim() ?? remetenteConfigurado;
    const senderName = remetente?.[1].trim().replace(/^["']|["']$/g, '') || 'EJC Print';
    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'api-key': this.required('BREVO_API_KEY'),
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        sender: { name: senderName, email: senderEmail },
        to: [{ email, name: nome }],
        subject: 'Código de recuperação — EJC Print',
        textContent: `Olá ${nome},\n\nRecebemos um pedido para redefinir a palavra-passe da sua conta administrativa EJC Print.\n\nCódigo de recuperação: ${code}\n\nEste código expira em 10 minutos e só pode ser usado uma vez. Se não fez este pedido, ignore este e-mail.\n\nEJC Print\nImpressão e serviços`,
        htmlContent: `<!doctype html><html lang="pt"><body style="margin:0;background:#f5f7fa;font-family:Arial,sans-serif;color:#102a43"><div style="padding:32px 16px"><div style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #e6eaf0;border-radius:20px;overflow:hidden"><div style="background:#102a43;padding:26px 30px"><div style="font-size:25px;font-weight:800;letter-spacing:1px;color:#fff">EJC <span style="color:#45c4a1">PRINT</span></div><div style="color:#c9d8e6;font-size:13px;margin-top:6px">Impressão e serviços</div></div><div style="padding:32px 30px"><div style="color:#147d64;font-size:12px;font-weight:700;letter-spacing:1px">ÁREA ADMINISTRATIVA</div><h1 style="font-size:26px;margin:12px 0 10px;color:#102a43">Redefinir palavra-passe</h1><p style="font-size:16px;line-height:1.6;color:#627d98;margin:0 0 22px">Olá ${nome}, recebemos um pedido para redefinir a palavra-passe da sua conta.</p><div style="background:#f0f4f8;border-radius:14px;padding:20px;text-align:center"><div style="font-size:12px;color:#627d98;text-transform:uppercase;letter-spacing:1px">Seu código de recuperação</div><div style="font-size:32px;font-weight:800;letter-spacing:6px;color:#102a43;margin-top:10px">${code}</div></div><p style="font-size:14px;line-height:1.6;color:#627d98;margin:22px 0 0">Este código expira em <strong>10 minutos</strong> e só pode ser usado uma vez.</p><p style="font-size:13px;line-height:1.6;color:#829ab1;margin:18px 0 0">Se não solicitou esta alteração, ignore este e-mail. A sua palavra-passe continuará inalterada.</p></div><div style="border-top:1px solid #e6eaf0;padding:20px 30px;color:#829ab1;font-size:12px">EJC Print · Impressão e serviços</div></div></div></body></html>`,
      }),
      signal: AbortSignal.timeout(15_000),
    });

    if (!response.ok) {
      this.logger.error(`Brevo recusou o envio do email de recuperação (HTTP ${response.status}).`);
      throw new InternalServerErrorException('Não foi possível enviar o código de recuperação.');
    }
  }

  async resetPassword(email: string, code: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { email: email.trim().toLowerCase() } });
    const hash = createHash('sha256').update(code.trim().toUpperCase()).digest('hex');
    if (!user || user.role !== 'ADMIN' || !user.resetTokenHash || user.resetTokenHash !== hash || !user.resetTokenExpiresAt || user.resetTokenExpiresAt < new Date() || user.resetTokenUsedAt) throw new UnauthorizedException('Código inválido ou expirado.');
    await this.prisma.user.update({ where: { id: user.id }, data: { passwordHash: this.hashPassword(password), sessionVersion: { increment: 1 }, resetTokenHash: null, resetTokenExpiresAt: null, resetTokenUsedAt: new Date() } });
    return { message: 'Palavra-passe redefinida. Faça login novamente.' };
  }

  private createSession(sub: string, role: 'ADMIN', sessionVersion = 0) {
    const now = Math.floor(Date.now() / 1000);
    const payload: AdminSession = { sub, role, iat: now, exp: now + 60 * 60 * 12, sessionVersion } as AdminSession;
    return { accessToken: this.sign(payload), expiresAt: new Date(payload.exp * 1000).toISOString() };
  }

  verifyAdminToken(token: string): AdminSession {
    const [encodedPayload, signature] = token.split('.');
    if (!encodedPayload || !signature || !this.assinaturasIguais(signature, this.signature(encodedPayload))) {
      throw new UnauthorizedException('Sessão de administrador inválida.');
    }

    try {
      const payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as AdminSession;
      if (payload.role !== 'ADMIN' || !payload.sub || !Number.isFinite(payload.exp) || payload.exp <= Math.floor(Date.now() / 1000)) {
        throw new UnauthorizedException('Sessão de administrador expirada.');
      }
      return payload;
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error;
      throw new UnauthorizedException('Sessão de administrador inválida.');
    }
  }

  // Confirma que a sessão ainda é válida contra a base de dados. Ao trocar a
  // palavra-passe, o número de sessão (sessionVersion) é incrementado, o que
  // invalida de imediato todos os tokens antigos. O administrador por variáveis
  // de ambiente (sub = email) não tem registo na base de dados, por isso é aceite.
  async assertSessaoValida(payload: AdminSession): Promise<void> {
    if (payload.sub.includes('@')) return;
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: { sessionVersion: true, role: true },
    });
    if (!user || user.role !== 'ADMIN') {
      throw new UnauthorizedException('Sessão de administrador inválida.');
    }
    if ((payload.sessionVersion ?? 0) !== user.sessionVersion) {
      throw new UnauthorizedException('Sessão de administrador expirada. Inicie sessão novamente.');
    }
  }

  private matchesPassword(password: string, stored: string) {
    const [salt, expectedHex] = stored.split(':');
    if (!salt || !expectedHex || !/^[a-f0-9]+$/i.test(expectedHex)) {
      throw new InternalServerErrorException('ADMIN_PASSWORD_HASH está mal configurado.');
    }
    const expected = Buffer.from(expectedHex, 'hex');
    const actual = scryptSync(password, salt, expected.length);
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  }

  private hashPassword(password: string) {
    const salt = randomBytes(16).toString('hex');
    return `${salt}:${scryptSync(password, salt, 64).toString('hex')}`;
  }

  private sign(payload: AdminSession) {
    const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
    return `${encoded}.${this.signature(encoded)}`;
  }

  // Comparação à prova de "timing": não revela, pelo tempo de resposta, quantos
  // caracteres da assinatura estão certos.
  private assinaturasIguais(a: string, b: string) {
    const ba = Buffer.from(a);
    const bb = Buffer.from(b);
    return ba.length === bb.length && timingSafeEqual(ba, bb);
  }

  private signature(encodedPayload: string) {
    return createHmac('sha256', this.required('ADMIN_SESSION_SECRET')).update(encodedPayload).digest('base64url');
  }

  private required(name: string) {
    const value = this.config.get<string>(name)?.trim();
    if (!value) throw new InternalServerErrorException(`${name} não foi configurado no servidor.`);
    return value;
  }
}
