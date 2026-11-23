import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivateFn, Router } from '@angular/router';
import { UserRole, isUserApproved } from '../../domain/entities/user.entity';
import { waitForVerifiedSession } from './verified-session';

/**
 * Guard funcional para validar roles de acceso (ej. rutas exclusivas de 'admin').
 */
export const roleGuard: CanActivateFn = async (route: ActivatedRouteSnapshot) => {
  const router = inject(Router);
  const { user } = await waitForVerifiedSession();

  if (!user) {
    return router.createUrlTree(['/login']);
  }

  if (!isUserApproved(user)) {
    return router.createUrlTree(['/pending']);
  }

  const allowedRoles = route.data['roles'] as UserRole[] | undefined;
  if (!allowedRoles || allowedRoles.length === 0) {
    return true;
  }

  if (user.role && allowedRoles.includes(user.role)) {
    return true;
  }

  // Las rutas administrativas redirigen a un destino seguro para el usuario normal.
  const redirectTo = (route.data['redirectTo'] as string | undefined) ?? '/dashboard';
  return router.createUrlTree([redirectTo]);
};
