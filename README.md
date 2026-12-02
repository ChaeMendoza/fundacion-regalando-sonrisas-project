<p align="center">
  <img src="public/images/logo-fundacion.jpg" alt="Fundación Regalando Sonrisas" width="360" />
</p>

<h1 align="center">Sistema de Gestión Integral</h1>

<p align="center">
  <strong>Fundación Regalando Sonrisas · Quito, Ecuador</strong>
</p>

<p align="center">
  Plataforma web para centralizar la gestión operativa e institucional de la fundación.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Angular-22-DD0031?logo=angular&logoColor=white" alt="Angular" />
  <img src="https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Firebase-13-FFCA28?logo=firebase&logoColor=black" alt="Firebase" />
  <img src="https://img.shields.io/badge/Vitest-5-6E9F18?logo=vitest&logoColor=white" alt="Vitest" />
  <img src="https://img.shields.io/badge/Estado-Prototipo%20funcional-F59E0B" alt="Estado: prototipo funcional" />
</p>

## Descripción

El **Sistema de Gestión Integral** reúne en una sola aplicación la información que la Fundación Regalando Sonrisas administraba de forma dispersa entre documentos, hojas de cálculo y mensajería. El proyecto incluye el portal público, la autenticación de usuarios, el panel administrativo, los módulos de gestión institucional y la base de seguridad sobre Firebase.

## Características

| Área             | Qué resuelve                                                                                        |
| ---------------- | --------------------------------------------------------------------------------------------------- |
| Portal público   | Landing institucional, términos y condiciones, política de privacidad, inicio de sesión y registro. |
| Cuentas y acceso | Registro con aceptación legal, aprobación de cuentas, roles y sesión persistente.                   |
| Panel de control | Vista general del estado de la fundación.                                                           |
| Beneficiarios    | Registro y seguimiento de fichas socioeconómicas.                                                   |
| Donaciones       | Control de donantes, donaciones y destino.                                                          |
| Voluntarios      | Información, disponibilidad y participación.                                                        |
| Actividades      | Planificación de eventos y responsables.                                                            |
| Solicitudes      | Registro de necesidades y requerimientos.                                                           |
| Documentos       | Organización de la gestión documental.                                                              |
| Reportes         | Indicadores para la toma de decisiones.                                                             |
| Auditoría        | Bitácora de eventos y control de accesos.                                                           |

> El proyecto se encuentra en evolución: la interfaz de los módulos está implementada y la persistencia de algunos flujos se completa por iteraciones.

## Tecnologías

| Capa           | Tecnología                                                                    |
| -------------- | ----------------------------------------------------------------------------- |
| Frontend       | Angular 22 con componentes standalone y Signals, TypeScript y SCSS.           |
| Backend        | Firebase Authentication, Cloud Firestore, Cloud Functions y Firebase Hosting. |
| Calidad        | Vitest, ESLint y Prettier.                                                    |
| Almacenamiento | Cloud Storage está previsto para la gestión documental.                       |

## Arquitectura

El frontend sigue los principios de **Clean Architecture**. Las dependencias apuntan hacia el dominio y la infraestructura implementa los contratos definidos en él. `app.providers.ts` es la raíz de composición que conecta casos de uso con adaptadores.

```text
src/app/
├── domain/          # Entidades y contratos de repositorio
├── application/     # Casos de uso de autenticación, auditoría y usuarios
├── infrastructure/  # Adaptadores de Firebase y Firestore
└── presentation/    # Páginas, layouts, guards, estado y componentes

functions/           # Cloud Functions
docs/                # Documentación técnica
```

El detalle de las capas, el modelo de datos y las decisiones de diseño está en [`docs/architecture.md`](docs/architecture.md).

## Empezar

### Requisitos

- Node.js 22.22.3+ de la serie 22 o 24.15.0+ de la serie 24.
- npm 11.19.1.
- Java 21+ para el emulador de Firestore y las pruebas de reglas.
- Git.

> Cloud Functions usa Node.js 20; solo es necesario si trabajas dentro de `functions/`. Las pruebas de reglas (`npm run test:rules`) requieren Node.js 24.12+ además de Java 21+.

### Instalación

```bash
git clone https://github.com/ChaeMendoza/fundacion-regalando-sonrisas-project.git
cd fundacion-regalando-sonrisas-project
npm ci
```

### Desarrollo local

El entorno de desarrollo usa los emuladores de Firebase. Ejecuta cada comando en una terminal distinta:

```bash
# Terminal 1: emuladores de Firebase
npm run emulators:start
```

```bash
# Terminal 2: aplicación Angular
npm start
```

| Servicio             | URL                     |
| -------------------- | ----------------------- |
| Aplicación           | `http://localhost:4200` |
| Firebase Emulator UI | `http://localhost:4000` |

El frontend no requiere variables de entorno: la configuración pública de Firebase se resuelve desde `src/environments/`.

### Primer administrador

Las cuentas nuevas quedan pendientes de aprobación. Para habilitar el primer administrador en local:

1. Regístrate en `http://localhost:4200/register`.
2. Instala las dependencias de Cloud Functions (solo la primera vez) y ejecuta el bootstrap con el correo registrado:

   ```bash
   npm --prefix functions install
   INITIAL_ADMIN_EMAIL="tu-correo@ejemplo.com" npm run admin:bootstrap:emulator
   ```

3. Vuelve a iniciar sesión. Desde `/admin` podrás aprobar las demás cuentas.

El procedimiento para el proyecto real de Firebase y los detalles de configuración están en [`docs/development.md`](docs/development.md).

## Comandos frecuentes

| Comando                            | Descripción                                 |
| ---------------------------------- | ------------------------------------------- |
| `npm start`                        | Inicia el servidor de desarrollo Angular.   |
| `npm run build`                    | Compila la aplicación para producción.      |
| `npm test`                         | Ejecuta las pruebas unitarias.              |
| `npm run test:rules`               | Ejecuta las pruebas de reglas de Firestore. |
| `npm run lint`                     | Analiza el código con ESLint.               |
| `npm run emulators:start`          | Inicia los emuladores de Firebase.          |
| `npm run admin:bootstrap:emulator` | Designa al primer administrador en local.   |

Los comandos de despliegue y la lista completa están en [`docs/development.md`](docs/development.md).

## Documentación

| Documento                                                              | Contenido                                        |
| ---------------------------------------------------------------------- | ------------------------------------------------ |
| [`docs/architecture.md`](docs/architecture.md)                         | Capas, modelo de datos y decisiones técnicas.    |
| [`docs/development.md`](docs/development.md)                           | Entornos, emuladores, configuración y bootstrap. |
| [`docs/security-and-permissions.md`](docs/security-and-permissions.md) | Roles, reglas y matriz de permisos.              |
| [`docs/production-deployment.md`](docs/production-deployment.md)       | Compilación, Hosting y checklist de publicación. |

## Estado del proyecto

- La autenticación, el registro con aceptación legal, la aprobación de cuentas y el control de acceso por roles están implementados.
- Los módulos de gestión cuentan con interfaz; la persistencia de algunos flujos se completa por iteraciones.
- La base de auditoría y las reglas de seguridad de Firestore están implementadas.
- Cloud Storage, notificaciones externas y módulos contables están fuera del alcance de esta etapa.

## Créditos

Proyecto desarrollado para la **Fundación Regalando Sonrisas** (Quito, Ecuador).

Desarrollado por [@ChaeMendoza](https://github.com/ChaeMendoza).
