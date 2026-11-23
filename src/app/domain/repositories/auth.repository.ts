import { LegalAcceptanceVersions } from '../entities/legal-document.entity';
import { AppUser } from '../entities/user.entity';

export type AuthStateListener = (user: AppUser | null, error?: Error) => void;
export type Unsubscribe = () => void;

/** Contrato de autenticación y sesión. La implementación vive en infraestructura. */
export abstract class AuthRepository {
  abstract getCurrentUser(): AppUser | null;
  abstract waitForInitialState(): Promise<AppUser | null>;
  /** Notifica el estado inicial de Firebase y cada cambio posterior de sesión. */
  abstract observeAuthState(listener: AuthStateListener): Unsubscribe;
  /** Resuelve con el usuario verificado para que la navegación no dependa del orden de actualización de la UI. */
  abstract login(email: string, password: string): Promise<AppUser>;
  abstract register(
    displayName: string,
    email: string,
    password: string,
    legal: LegalAcceptanceVersions,
  ): Promise<void>;
  abstract logout(): Promise<void>;
  abstract sendPasswordResetEmail(email: string): Promise<void>;
}
