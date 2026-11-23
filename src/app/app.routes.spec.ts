import { routes } from './app.routes';
import { authGuard } from './presentation/guards/auth.guard';
import { guestGuard } from './presentation/guards/guest.guard';
import { roleGuard } from './presentation/guards/role.guard';

describe('app.routes access control', () => {
  const layout = routes.find((route) => Array.isArray(route.children));
  const children = layout?.children ?? [];

  it('keeps login and register inaccessible for an already verified session', () => {
    for (const path of ['login', 'register']) {
      const route = routes.find((candidate) => candidate.path === path);
      expect(route, `Ruta ${path} no encontrada`).toBeDefined();
      expect(route?.canActivate).toContain(guestGuard);
    }
  });

  it('keeps pending, legal and landing routes public', () => {
    for (const path of ['pending', 'terminos-y-condiciones', 'politica-de-privacidad', '']) {
      const route = routes.find((candidate) => candidate.path === path && !candidate.children);
      expect(route, `Ruta ${path} no encontrada`).toBeDefined();
      expect(route?.canActivate).toBeUndefined();
    }
  });

  it('requires an authenticated session for the internal layout', () => {
    expect(layout?.canActivate).toContain(authGuard);
  });

  const adminPaths = [
    'dashboard',
    'beneficiaries',
    'donations',
    'volunteers',
    'activities',
    'requests',
    'documents',
    'reports',
    'admin',
  ];

  it('protects every institutional module with the admin role guard', () => {
    for (const path of adminPaths) {
      const route = children.find((child) => child.path === path);
      expect(route, `Ruta ${path} no encontrada`).toBeDefined();
      expect(route?.canActivate).toContain(roleGuard);
      expect(route?.data?.['roles']).toContain('admin');
      expect(route?.data?.['redirectTo']).toBe('/profile');
    }
  });

  it('keeps the profile available to any approved user', () => {
    const profile = children.find((child) => child.path === 'profile');
    expect(profile).toBeDefined();
    expect(profile?.canActivate).not.toContain(roleGuard);
  });

  it('exposes both legal documents as public routes', () => {
    const legalPaths = [
      { path: 'terminos-y-condiciones', document: 'terms' },
      { path: 'politica-de-privacidad', document: 'privacy' },
    ];

    for (const expected of legalPaths) {
      const route = routes.find((candidate) => candidate.path === expected.path);
      expect(route, `Ruta ${expected.path} no encontrada`).toBeDefined();
      expect(route?.canActivate).toBeUndefined();
      expect(route?.data?.['legalDocument']).toBe(expected.document);
      expect(route?.loadComponent).toBeTypeOf('function');
    }
  });
});
