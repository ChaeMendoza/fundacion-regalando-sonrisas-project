import { Routes } from '@angular/router';
import { MainLayoutComponent } from './presentation/layout/main-layout/main-layout.component';
import { authGuard } from './presentation/guards/auth.guard';
import { guestGuard } from './presentation/guards/guest.guard';
import { roleGuard } from './presentation/guards/role.guard';

/** Las rutas de gestión institucional son exclusivas del administrador aprobado. */
const adminOnly = { canActivate: [roleGuard], data: { roles: ['admin'], redirectTo: '/profile' } };

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./presentation/pages/auth/login.component').then((m) => m.LoginComponent),
    title: 'Iniciar sesión | Fundación Regalando Sonrisas',
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./presentation/pages/auth/register.component').then((m) => m.RegisterComponent),
    title: 'Crear cuenta | Fundación Regalando Sonrisas',
  },
  {
    path: 'pending',
    loadComponent: () =>
      import('./presentation/pages/auth/pending-access.component').then(
        (m) => m.PendingAccessComponent,
      ),
    title: 'Estado de cuenta | Fundación Regalando Sonrisas',
  },
  // Documentos institucionales públicos (sin autenticación)
  {
    path: 'terminos-y-condiciones',
    loadComponent: () =>
      import('./presentation/pages/legal/legal-document.component').then(
        (m) => m.LegalDocumentComponent,
      ),
    data: { legalDocument: 'terms' },
    title: 'Términos y Condiciones de Uso | Fundación Regalando Sonrisas',
  },
  {
    path: 'politica-de-privacidad',
    loadComponent: () =>
      import('./presentation/pages/legal/legal-document.component').then(
        (m) => m.LegalDocumentComponent,
      ),
    data: { legalDocument: 'privacy' },
    title: 'Política de Privacidad | Fundación Regalando Sonrisas',
  },
  // Portal público institucional (Landing Page)
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('./presentation/pages/landing/landing.component').then((m) => m.LandingComponent),
    title: 'Fundación Regalando Sonrisas | Quito, Ecuador',
  },

  // Sistema de Gestión Integral (Módulos Internos dentro de MainLayout)
  {
    path: '',
    component: MainLayoutComponent,
    canActivate: [authGuard],
    children: [
      {
        path: 'dashboard',
        ...adminOnly,
        loadComponent: () =>
          import('./presentation/pages/dashboard/dashboard.component').then(
            (m) => m.DashboardComponent,
          ),
        title: 'Inicio / Panel de Control | Fundación Regalando Sonrisas',
      },
      {
        path: 'beneficiaries',
        ...adminOnly,
        loadComponent: () =>
          import('./presentation/pages/beneficiaries/beneficiaries.component').then(
            (m) => m.BeneficiariesComponent,
          ),
        title: 'Beneficiarios | Fundación Regalando Sonrisas',
      },
      {
        path: 'donations',
        ...adminOnly,
        loadComponent: () =>
          import('./presentation/pages/donations/donations.component').then(
            (m) => m.DonationsComponent,
          ),
        title: 'Donaciones | Fundación Regalando Sonrisas',
      },
      {
        path: 'volunteers',
        ...adminOnly,
        loadComponent: () =>
          import('./presentation/pages/volunteers/volunteers.component').then(
            (m) => m.VolunteersComponent,
          ),
        title: 'Voluntarios | Fundación Regalando Sonrisas',
      },
      {
        path: 'activities',
        ...adminOnly,
        loadComponent: () =>
          import('./presentation/pages/activities/activities.component').then(
            (m) => m.ActivitiesComponent,
          ),
        title: 'Actividades | Fundación Regalando Sonrisas',
      },
      {
        path: 'requests',
        ...adminOnly,
        loadComponent: () =>
          import('./presentation/pages/requests/requests.component').then(
            (m) => m.RequestsComponent,
          ),
        title: 'Solicitudes y Necesidades | Fundación Regalando Sonrisas',
      },
      {
        path: 'documents',
        ...adminOnly,
        loadComponent: () =>
          import('./presentation/pages/documents/documents.component').then(
            (m) => m.DocumentsComponent,
          ),
        title: 'Gestión Documental | Fundación Regalando Sonrisas',
      },
      {
        path: 'reports',
        ...adminOnly,
        loadComponent: () =>
          import('./presentation/pages/reports/reports.component').then((m) => m.ReportsComponent),
        title: 'Reportes e Indicadores | Fundación Regalando Sonrisas',
      },
      {
        path: 'profile',
        loadComponent: () =>
          import('./presentation/pages/profile/profile.component').then((m) => m.ProfileComponent),
        title: 'Mi Perfil | Fundación Regalando Sonrisas',
      },
      {
        path: 'admin',
        ...adminOnly,
        loadComponent: () =>
          import('./presentation/pages/admin/admin.component').then((m) => m.AdminComponent),
        title: 'Administración y Seguridad | Fundación Regalando Sonrisas',
      },
    ],
  },

  // Ruta comodín de redirección
  {
    path: '**',
    redirectTo: '',
  },
];
