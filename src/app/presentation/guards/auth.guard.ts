import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { isUserApproved } from '../../domain/entities/user.entity';
import { waitForVerifiedSession } from './verified-session';

/**
 * Guard funcional para proteger rutas internas que requieren sesión autenticada y cuenta aprobada.
 */
export const authGuard: CanActivateFn = async () => {
  const router = inject(Router);
  const { user } = await waitForVerifiedSession();

  if (!user) {
    return router.createUrlTree(['/login']);
  }

  if (isUserApproved(user)) {
    return true;
  }

  return router.createUrlTree(['/pending']);
};
