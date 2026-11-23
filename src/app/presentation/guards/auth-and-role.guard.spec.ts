import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
  UrlTree,
  provideRouter,
} from '@angular/router';
import { AppUser } from '../../domain/entities/user.entity';
import { SessionStore } from '../state/session.store';
import { authGuard } from './auth.guard';
import { guestGuard } from './guest.guard';
import { roleGuard } from './role.guard';

type SessionStatus = 'initializing' | 'authenticated' | 'unauthenticated' | 'error';

describe('guards de autenticación y navegación', () => {
  let mockUser: AppUser | null = null;
  let status: SessionStatus = 'unauthenticated';
  let initialization: Promise<void> = Promise.resolve();
  let resolveInitialization: (() => void) | undefined;

  const makeUser = (overrides: Partial<AppUser> = {}): AppUser => ({
    uid: 'u-1',
    email: 'test@fundacion.org',
    displayName: 'Usuario Prueba',
    role: 'user',
    status: 'approved',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  });

  beforeEach(() => {
    mockUser = null;
    status = 'unauthenticated';
    initialization = Promise.resolve();
    resolveInitialization = undefined;
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: SessionStore,
          useValue: {
            waitUntilInitialized: () => initialization,
            currentUser: () => mockUser,
            sessionStatus: () => status,
          },
        },
      ],
    });
  });

  const runAuthGuard = () =>
    TestBed.runInInjectionContext(() =>
      authGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );
  const runGuestGuard = () =>
    TestBed.runInInjectionContext(() =>
      guestGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );
  const runRoleGuard = (route: ActivatedRouteSnapshot) =>
    TestBed.runInInjectionContext(() => roleGuard(route, {} as RouterStateSnapshot));
  const serialized = (result: unknown): string => {
    const router = TestBed.inject(Router);
    return result instanceof UrlTree ? router.serializeUrl(result) : '';
  };

  it('redirects unauthenticated users to /login', async () => {
    mockUser = null;
    expect(serialized(await runAuthGuard())).toBe('/login');
  });

  it('does not trust a stale user when session verification failed', async () => {
    mockUser = makeUser({ role: 'admin' });
    status = 'error';
    expect(serialized(await runAuthGuard())).toBe('/login');
  });

  it('redirects pending, rejected, and disabled users to /pending', async () => {
    for (const userStatus of ['pending', 'rejected', 'disabled'] as const) {
      mockUser = makeUser({ status: userStatus });
      expect(serialized(await runAuthGuard())).toBe('/pending');
    }
  });

  it('allows approved users through authGuard', async () => {
    mockUser = makeUser();
    status = 'authenticated';
    expect(await runAuthGuard()).toBe(true);
  });

  it('decides with the live session after initialization, not with the initial snapshot', async () => {
    initialization = new Promise<void>((resolve) => {
      resolveInitialization = resolve;
    });
    mockUser = null;
    status = 'unauthenticated';

    // La navegación se inicia con una instantánea sin sesión (caso del login).
    const pendingDecision = runAuthGuard();
    mockUser = makeUser({ role: 'admin' });
    status = 'authenticated';
    resolveInitialization?.();

    await expect(pendingDecision).resolves.toBe(true);
  });

  it('blocks regular approved users from /admin via roleGuard and allows approved admins', async () => {
    const adminRoute = { data: { roles: ['admin'] } } as unknown as ActivatedRouteSnapshot;
    status = 'authenticated';

    mockUser = makeUser();
    expect(serialized(await runRoleGuard(adminRoute))).toBe('/dashboard');

    mockUser = makeUser({ role: 'admin' });
    expect(await runRoleGuard(adminRoute)).toBe(true);
  });

  it('redirects regular users from institutional modules to their profile', async () => {
    const moduleRoute = {
      data: { roles: ['admin'], redirectTo: '/profile' },
    } as unknown as ActivatedRouteSnapshot;
    status = 'authenticated';
    mockUser = makeUser();

    expect(serialized(await runRoleGuard(moduleRoute))).toBe('/profile');
  });

  it('lets visitors without a session access login and register', async () => {
    mockUser = null;
    status = 'unauthenticated';
    expect(await runGuestGuard()).toBe(true);
  });

  it('redirects an active session away from login and register to its home route', async () => {
    status = 'authenticated';

    mockUser = makeUser({ role: 'admin' });
    expect(serialized(await runGuestGuard())).toBe('/dashboard');

    mockUser = makeUser();
    expect(serialized(await runGuestGuard())).toBe('/profile');
  });

  it('sends pending accounts to their status screen instead of internal modules', async () => {
    status = 'authenticated';
    mockUser = makeUser({ status: 'pending' });
    expect(serialized(await runGuestGuard())).toBe('/pending');
  });

  it('keeps login reachable when session verification failed', async () => {
    status = 'error';
    mockUser = makeUser({ role: 'admin' });
    expect(await runGuestGuard()).toBe(true);
  });

  it('waits for session verification before protecting public routes', async () => {
    initialization = new Promise<void>((resolve) => {
      resolveInitialization = resolve;
    });
    mockUser = null;
    status = 'initializing';

    const pendingDecision = runGuestGuard();
    mockUser = makeUser({ role: 'admin' });
    status = 'authenticated';
    resolveInitialization?.();

    expect(serialized(await pendingDecision)).toBe('/dashboard');
  });
});
