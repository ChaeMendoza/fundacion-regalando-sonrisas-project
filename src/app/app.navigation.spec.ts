import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, Routes, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AppUser } from './domain/entities/user.entity';
import { authGuard } from './presentation/guards/auth.guard';
import { guestGuard } from './presentation/guards/guest.guard';
import { roleGuard } from './presentation/guards/role.guard';
import { SessionStore } from './presentation/state/session.store';

@Component({ standalone: true, selector: 'app-login-stub', template: 'login' })
class LoginStub {}
@Component({ standalone: true, selector: 'app-register-stub', template: 'register' })
class RegisterStub {}
@Component({ standalone: true, selector: 'app-pending-stub', template: 'pending' })
class PendingStub {}
@Component({ standalone: true, selector: 'app-dashboard-stub', template: 'dashboard' })
class DashboardStub {}
@Component({ standalone: true, selector: 'app-profile-stub', template: 'profile' })
class ProfileStub {}
@Component({ standalone: true, selector: 'app-landing-stub', template: 'landing' })
class LandingStub {}

type SessionStatus = 'initializing' | 'authenticated' | 'unauthenticated' | 'error';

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
const pendingUser: AppUser = { ...regularUser, status: 'pending' };

const routes: Routes = [
  { path: 'login', component: LoginStub, canActivate: [guestGuard] },
  { path: 'register', component: RegisterStub, canActivate: [guestGuard] },
  { path: 'pending', component: PendingStub },
  {
    path: 'dashboard',
    component: DashboardStub,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['admin'], redirectTo: '/profile' },
  },
  { path: 'profile', component: ProfileStub, canActivate: [authGuard] },
  { path: '', pathMatch: 'full', component: LandingStub },
];

/** Navegación real con el store controlado para simular verificación de sesión. */
describe('navegación protegida (integración)', () => {
  const user = signal<AppUser | null>(null);
  const status = signal<SessionStatus>('initializing');
  let initialization: Promise<void> = Promise.resolve();
  let resolveInitialization: () => void = () => undefined;
  let router: Router;
  let harness: RouterTestingHarness;

  const makeInitializationPending = () => {
    initialization = new Promise<void>((resolve) => {
      resolveInitialization = resolve;
    });
  };

  const setSession = (nextUser: AppUser | null) => {
    user.set(nextUser);
    status.set(nextUser ? 'authenticated' : 'unauthenticated');
  };

  beforeEach(async () => {
    user.set(null);
    status.set('unauthenticated');
    makeInitializationPending();
    resolveInitialization();

    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        {
          provide: SessionStore,
          useValue: {
            currentUser: user.asReadonly(),
            sessionStatus: status.asReadonly(),
            waitUntilInitialized: () => initialization,
          },
        },
      ],
    });
    router = TestBed.inject(Router);
    harness = await RouterTestingHarness.create();
  });

  const goTo = async (path: string) => {
    await harness.navigateByUrl(path);
    return router.url;
  };

  it('permite login y registro sin sesión', async () => {
    expect(await goTo('/login')).toBe('/login');
    expect(harness.routeNativeElement?.textContent).toContain('login');
    expect(await goTo('/register')).toBe('/register');
  });

  it('redirige al login una ruta protegida sin sesión', async () => {
    expect(await goTo('/dashboard')).toBe('/login');
  });

  it('redirige al inicio correspondiente un login o registro con sesión activa', async () => {
    setSession(adminUser);
    expect(await goTo('/login')).toBe('/dashboard');
    expect(await goTo('/register')).toBe('/dashboard');

    setSession(regularUser);
    expect(await goTo('/login')).toBe('/profile');
  });

  it('envía una cuenta pendiente a su estado en lugar de módulos internos', async () => {
    setSession(pendingUser);
    expect(await goTo('/login')).toBe('/pending');
    expect(await goTo('/dashboard')).toBe('/pending');
  });

  it('permite el dashboard directo a un administrativo con sesión activa', async () => {
    setSession(adminUser);
    expect(await goTo('/dashboard')).toBe('/dashboard');
    expect(harness.routeNativeElement?.textContent).toContain('dashboard');
  });

  it('respeta roles en otras rutas protegidas', async () => {
    setSession(regularUser);
    expect(await goTo('/dashboard')).toBe('/profile');
    expect(await goTo('/profile')).toBe('/profile');
  });

  it('no redirige prematuramente mientras se verifica una sesión de recarga', async () => {
    makeInitializationPending();
    status.set('initializing');
    user.set(null);

    const navigating = harness.navigateByUrl('/dashboard');
    setSession(adminUser);
    status.set('authenticated');
    resolveInitialization();
    await navigating;

    expect(router.url).toBe('/dashboard');
  });

  it('no confía en un usuario obsoleto cuando el token es inválido', async () => {
    setSession(adminUser);
    status.set('error');

    expect(await goTo('/dashboard')).toBe('/login');
    expect(await goTo('/login')).toBe('/login');
  });

  it('vuelve a exigir autenticación después del logout', async () => {
    setSession(adminUser);
    expect(await goTo('/dashboard')).toBe('/dashboard');

    // Tras el logout la app navega a /login; desde ahí se reintentan las rutas protegidas.
    setSession(null);
    expect(await goTo('/login')).toBe('/login');
    expect(await goTo('/dashboard')).toBe('/login');
    expect(await goTo('/profile')).toBe('/login');
  });

  it('mantiene una única decisión al navegar rápido durante la inicialización', async () => {
    makeInitializationPending();
    status.set('initializing');
    user.set(null);

    const first = harness.navigateByUrl('/dashboard');
    const second = harness.navigateByUrl('/profile');
    setSession(adminUser);
    status.set('authenticated');
    resolveInitialization();
    await Promise.all([first, second]);

    expect(['/dashboard', '/profile']).toContain(router.url);
    expect(router.url).not.toBe('/login');
  });
});
