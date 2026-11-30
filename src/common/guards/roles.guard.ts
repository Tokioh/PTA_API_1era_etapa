import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { Role } from '../enums/role.enum';
import type { AuthenticatedUser } from '../decorators/current-user.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = ctxToRequest(context);
    const user = request.user;

    if (!user || !user.role) {
      throw new ForbiddenException(
        'No se pudo determinar el rol del usuario autenticado.',
      );
    }

    const hasRole = requiredRoles.includes(user.role);
    if (!hasRole) {
      throw new ForbiddenException(
        `Acceso denegado. Se requiere alguno de los roles: [${requiredRoles.join(', ')}]. Tu rol actual es "${user.role}".`,
      );
    }

    return true;
  }
}

function ctxToRequest(context: ExecutionContext): { user?: AuthenticatedUser } {
  return context.switchToHttp().getRequest<{ user?: AuthenticatedUser }>();
}
