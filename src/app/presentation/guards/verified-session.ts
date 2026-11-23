import { inject } from '@angular/core';
import { AppUser } from '../../domain/entities/user.entity';
import { SessionStore } from '../state/session.store';

export interface VerifiedSession {
  readonly store: SessionStore;
  /** `null` también cuando la verificación de la sesión falló: nunca se asume autenticación. */
  readonly user: AppUser | null;
}

/**
 * Punto único de sincronización entre el estado de sesión y el router.
 * Espera a que Firebase haya verificado la sesión y devuelve el estado vigente,
 * no la instantánea resuelta al inicializar: la sesión puede cambiar mientras
 * se resuelve la navegación (por ejemplo, justo después de un login).
 */
export async function waitForVerifiedSession(): Promise<VerifiedSession> {
  const store = inject(SessionStore);
  await store.waitUntilInitialized();

  const user = store.sessionStatus() === 'error' ? null : store.currentUser();
  return { store, user };
}
