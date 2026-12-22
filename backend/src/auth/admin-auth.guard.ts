import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Request } from 'express';
import { AuthService } from './auth.service';

export type AdminAuthenticatedRequest = Request & { adminActor?: string };

@Injectable()
export class AdminAuthGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<Request>();
    const authorization = request.headers.authorization;
    if (!authorization?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Autenticação de administrador obrigatória.');
    }
    const session = this.auth.verifyAdminToken(authorization.slice('Bearer '.length));
    await this.auth.assertSessaoValida(session);
    (request as AdminAuthenticatedRequest).adminActor = session.sub;
    return true;
  }
}
