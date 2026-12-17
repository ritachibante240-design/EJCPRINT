import { InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../src/auth/auth.service';
import { PrismaService } from '../src/prisma/prisma.service';

describe('AuthService', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('sends the password recovery code through the Brevo HTTPS API', async () => {
    const prisma = new PrismaService();
    vi.spyOn(prisma.user, 'findUnique').mockResolvedValue({
      id: 'admin-1',
      name: 'Administrador',
      email: 'admin@example.com',
      role: 'ADMIN',
      passwordHash: 'stored-hash',
    } as never);
    vi.spyOn(prisma.user, 'update').mockResolvedValue({} as never);

    const config = {
      get: (name: string) => ({
        BREVO_API_KEY: 'api-key-for-test',
        SMTP_FROM: 'EJC Print <sender@example.com>',
      })[name],
    } as ConfigService;
    const enviar = vi.fn().mockResolvedValue({ ok: true, status: 201 } as Response);
    vi.stubGlobal('fetch', enviar);

    const resultado = await new AuthService(config, prisma).requestPasswordReset('admin@example.com');

    expect(resultado.message).toContain('receberá um código');
    expect(enviar).toHaveBeenCalledOnce();
    const [url, options] = enviar.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.brevo.com/v3/smtp/email');
    expect(options.method).toBe('POST');
    expect((options.headers as Record<string, string>)['api-key']).toBe('api-key-for-test');
    const payload = JSON.parse(options.body as string);
    expect(payload.sender).toEqual({ name: 'EJC Print', email: 'sender@example.com' });
    expect(payload.to).toEqual([{ email: 'admin@example.com', name: 'Administrador' }]);
    expect(payload.textContent).toMatch(/Código de recuperação: [A-F0-9]{8}/);
  });

  it('reports an error when Brevo rejects the recovery email', async () => {
    const prisma = new PrismaService();
    vi.spyOn(prisma.user, 'findUnique').mockResolvedValue({
      id: 'admin-1',
      name: 'Administrador',
      email: 'admin@example.com',
      role: 'ADMIN',
      passwordHash: 'stored-hash',
    } as never);
    vi.spyOn(prisma.user, 'update').mockResolvedValue({} as never);

    const config = {
      get: (name: string) => ({
        BREVO_API_KEY: 'api-key-for-test',
        SMTP_FROM: 'EJC Print <sender@example.com>',
      })[name],
    } as ConfigService;
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 401 } as Response));

    await expect(new AuthService(config, prisma).requestPasswordReset('admin@example.com'))
      .rejects.toThrow(InternalServerErrorException);
  });
});
