import { TestBed } from '@angular/core/testing';
import { LoginUseCase } from '../../application/use-cases/auth/login.use-case';
import { LogoutUseCase } from '../../application/use-cases/auth/logout.use-case';
import { ObserveSessionUseCase } from '../../application/use-cases/auth/observe-session.use-case';
import { RegisterUseCase } from '../../application/use-cases/auth/register.use-case';
import { SendPasswordResetEmailUseCase } from '../../application/use-cases/auth/send-password-reset-email.use-case';
import { AppUser } from '../../domain/entities/user.entity';
import { AuthStateListener } from '../../domain/repositories/auth.repository';
import { SessionStore } from './session.store';

describe('SessionStore', () => {
  const adminUser: AppUser = {
    uid: 'admin-1',
    email: 'admin@fundacion.org',
    displayName: 'Admin',
    role: 'admin',
    status: 'approved',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
  const regularUser: AppUser = { ...adminUser, uid: 'user-1', role: 'user' };

  let listener: AuthStateListener;
  let initialState: Promise<AppUser | null>;
  let resolveInitialState: (user: AppUser | null) => void;
  let login: ReturnType<typeof vi.fn>;
  let store: SessionStore;

  beforeEach(() => {
    listener = () => undefined;
    initialState = new Promise<AppUser | null>((resolve) => {
      resolveInitialState = resolve;
    });
    login = vi.fn();

    TestBed.configureTestingModule({
      providers: [
        SessionStore,
        {
          provide: ObserveSessionUseCase,
          useValue: {
            execute: (callback: AuthStateListener) => {
              listener = callback;
              return () => undefined;
            },
            waitForInitialState: () => initialState,
          },
        },
        { provide: LoginUseCase, useValue: { execute: login } },
        { provide: LogoutUseCase, useValue: { execute: vi.fn() } },
        { provide: RegisterUseCase, useValue: { execute: vi.fn() } },
        { provide: SendPasswordResetEmailUseCase, useValue: { execute: vi.fn() } },
      ],
    });
    store = TestBed.inject(SessionStore);
  });

  const completeInitialization = async (user: AppUser | null) => {
    listener(user);
    resolveInitialState(user);
    await store.waitUntilInitialized();
  };

  it('keeps the session in initializing state until Firebase resolves it', async () => {
    expect(store.isInitialized()).toBe(false);
    expect(store.sessionStatus()).toBe('initializing');
    expect(store.currentUser()).toBeNull();

    await completeInitialization(adminUser);

    expect(store.isInitialized()).toBe(true);
    expect(store.sessionStatus()).toBe('authenticated');
    expect(store.currentUser()).toBe(adminUser);
    expect(store.isAdmin()).toBe(true);
    expect(store.homeRoute()).toBe('/dashboard');
  });

  it('does not overwrite a newer session with the stale initial snapshot', async () => {
    // Sesión iniciada mientras la verificación inicial aún estaba en curso.
    listener(adminUser);
    resolveInitialState(null);

    await store.waitUntilInitialized();

    expect(store.currentUser()).toBe(adminUser);
    expect(store.homeRoute()).toBe('/dashboard');
  });

  it('marks an expired or invalid session as unauthenticated without trusting stale data', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    listener(null, new Error('token inválido'));
    resolveInitialState(null);

    await store.waitUntilInitialized();

    expect(store.isInitialized()).toBe(true);
    expect(store.currentUser()).toBeNull();
    expect(store.sessionStatus()).toBe('error');
    expect(store.sessionError()).toContain('No fue posible verificar');
  });

  it('routes a non-admin approved account to its profile', async () => {
    await completeInitialization(regularUser);
    expect(store.homeRoute()).toBe('/profile');
  });

  it('returns the verified user from login so navigation does not depend on UI timing', async () => {
    login.mockResolvedValue(adminUser);

    await expect(store.login('admin@fundacion.org', 'secret')).resolves.toBe(adminUser);
    expect(login).toHaveBeenCalledWith('admin@fundacion.org', 'secret');
  });

  it('drops the session when Firebase reports sign out', async () => {
    await completeInitialization(adminUser);
    listener(null);

    expect(store.currentUser()).toBeNull();
    expect(store.isAuthenticated()).toBe(false);
    expect(store.sessionStatus()).toBe('unauthenticated');
  });
});
