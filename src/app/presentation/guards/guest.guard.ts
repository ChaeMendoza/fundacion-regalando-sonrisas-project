import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { getSessionLandingRoute } from '../../domain/entities/user.entity';
import { waitForVerifiedSession } from './verified-session';

/**
 * Protege las rutas públicas de autenticación (login/registro).
 * Una sesión ya verificada no vuelve a mostrar estos formularios; una sesión
 * pendiente de aprobación se envía a su pantalla de estado, no a módulos internos.
 */
export const guestGuard: CanActivateFn = async () => {
  const router = inject(Router);
  const { user } = await waitForVerifiedSession();

  if (!user) {
    return true;
  }

  return router.createUrlTree([getSessionLandingRoute(user)]);
};
