# Guía de desarrollo

Documentación técnica para instalar, ejecutar y configurar el proyecto en local.

## 1. Requisitos

| Herramienta            | Versión                                           | Uso                                             |
| ---------------------- | ------------------------------------------------- | ----------------------------------------------- |
| Node.js                | 22.22.3+ de la serie 22 o 24.15.0+ de la serie 24 | Frontend y Firebase CLI.                        |
| npm                    | 11.19.1                                           | Gestión de dependencias del proyecto principal. |
| Java                   | 21 o superior                                     | Emulador de Firestore y pruebas de reglas.      |
| Git                    | Cualquier versión reciente                        | Clonar el repositorio.                          |
| Node.js para Functions | 20                                                | Solo si trabajas dentro de `functions/`.        |

Angular 22 requiere las versiones de Node indicadas. La versión instalada de Firebase CLI incluye una dependencia que no declara soporte para Node 26.

Las pruebas de reglas (`npm run test:rules`) requieren Node.js 24.12+ y Java 21+.

## 2. Instalación

```bash
git clone https://github.com/ChaeMendoza/fundacion-regalando-sonrisas-project.git
cd fundacion-regalando-sonrisas-project
npm ci
```

Si vas a usar Cloud Functions o el bootstrap del primer administrador, instala también sus dependencias:

```bash
npm --prefix functions install
```

## 3. Entornos y configuración

La configuración de Firebase está centralizada en `src/environments/firebase-config.ts`. Contiene la configuración web pública del proyecto y no incluye credenciales administrativas. Las claves web no autorizan acceso por sí mismas; el acceso a los datos se controla con Firebase Security Rules.

| Archivo                                      | Uso                                         |
| -------------------------------------------- | ------------------------------------------- |
| `src/environments/environment.ts`            | Desarrollo. Usa los emuladores por defecto. |
| `src/environments/environment.production.ts` | Producción. Desactiva los emuladores.       |
| `src/environments/firebase-config.ts`        | Configuración web pública compartida.       |

Angular sustituye la configuración según el entorno durante la compilación. El frontend no requiere variables de entorno en tiempo de ejecución y no necesita cambios manuales de código para desplegar.

La sesión del navegador usa la persistencia local administrada por el SDK oficial de Firebase Authentication. La aplicación no guarda contraseñas ni tokens por su cuenta.

## 4. Emuladores

El entorno de desarrollo apunta a los emuladores locales para no modificar el proyecto real. Inícialos en una terminal:

```bash
npm run emulators:start
```

En otra terminal ejecuta la aplicación:

```bash
npm start
```

| Servicio           | Dirección               |
| ------------------ | ----------------------- |
| Aplicación Angular | `http://localhost:4200` |
| Authentication     | `localhost:9099`        |
| Firestore          | `localhost:8080`        |
| Storage            | `localhost:9199`        |
| Functions          | `localhost:5001`        |
| Hosting            | `localhost:5000`        |
| Emulator UI        | `http://localhost:4000` |

Las cuentas y datos creados en local existen únicamente en los emuladores. El emulador de Authentication muestra los enlaces de recuperación de contraseña para pruebas.

## 5. Primer administrador

Las cuentas registradas desde el frontend se crean con estado `pending` y rol `user`. Las reglas de Firestore impiden que un usuario modifique su propio rol o estado, por lo que el primer administrador debe designarse con Firebase Admin SDK mediante el script idempotente `functions/src/bootstrap-admin.ts`.

### 5.1. Entorno local

1. Inicia los emuladores con `npm run emulators:start`.
2. Regístrate en `http://localhost:4200/register`.
3. Ejecuta el bootstrap con el correo registrado:

   ```bash
   INITIAL_ADMIN_EMAIL="admin@fundacion.org" npm run admin:bootstrap:emulator
   ```

4. Vuelve a iniciar sesión. Desde `/admin` podrás aprobar las demás cuentas.

Si la cuenta aún no existe, el script puede crearla al definir `INITIAL_ADMIN_PASSWORD` (mínimo 6 caracteres). También acepta `INITIAL_ADMIN_NAME`.

### 5.2. Proyecto real de Firebase

Este procedimiento usa Firebase Authentication y Cloud Firestore. No modifica otros servicios.

1. Publica únicamente las reglas de Firestore:

   ```bash
   npx firebase use
   npm run deploy:firestore-rules
   ```

2. En **Firebase Console → Configuración del proyecto → Cuentas de servicio**, genera una clave privada JSON temporal y guárdala **fuera del repositorio**, por ejemplo en `~/credenciales/service-account.json`. Nunca la versiones ni la copies dentro del proyecto.

3. Registra primero la cuenta desde `/register` para que exista en Firebase Authentication y ejecuta:

   ```bash
   GOOGLE_APPLICATION_CREDENTIALS="/ruta/fuera/del/repo/service-account.json" \
   INITIAL_ADMIN_EMAIL="tu-correo@ejemplo.com" \
   npm run admin:bootstrap
   ```

4. El script valida que el usuario exista, asigna `status: 'approved'` y `role: 'admin'` en `users/{uid}`, sincroniza los Custom Claims, registra la operación en `audit_logs` y bloquea la creación accidental de múltiples administradores iniciales mediante `system_config/bootstrap`.

5. Revoca las credenciales temporales inmediatamente después:

   - Elimina el archivo JSON local:

     ```bash
     rm -f /ruta/fuera/del/repo/service-account.json
     ```

   - En **Google Cloud Console → IAM y administración → Cuentas de servicio**, selecciona la cuenta `firebase-adminsdk-...`, abre la pestaña **Claves** y elimina la clave generada para este proceso.

   - Si usaste Application Default Credentials, revócalas con:

     ```bash
     gcloud auth application-default revoke
     ```

## 6. Configuración de Firebase

Para validar localmente contra el proyecto real sin editar archivos:

```bash
npx ng serve --configuration=production
```

Esta opción usa los servicios reales. No la uses para crear cuentas de prueba ni modificar datos sin autorización.

En Firebase Console:

1. Habilita **Email/Password** en Authentication.
2. Habilita la protección contra enumeración de usuarios.
3. Añade `localhost` y los dominios de Hosting a los dominios autorizados.
4. Restringe la API key web por referenciadores HTTP en Google Cloud Console.

Un dominio personalizado debe añadirse también en Firebase Console. La guía completa de publicación está en [`production-deployment.md`](production-deployment.md).

El despliegue de Hosting usa la configuración SPA de `firebase.json`, cuyo `predeploy` ejecuta `npm run build:production`. El proyecto destino queda fijado en `.firebaserc`.

## 7. Comandos

| Comando                            | Descripción                                                                           |
| ---------------------------------- | ------------------------------------------------------------------------------------- |
| `npm start`                        | Inicia el servidor de desarrollo Angular.                                             |
| `npm run build`                    | Compila la aplicación con la configuración de producción.                             |
| `npm run build:production`         | Alias de compilación para producción.                                                 |
| `npm run watch`                    | Compila en modo desarrollo y observa cambios.                                         |
| `npm test`                         | Ejecuta las pruebas unitarias con Vitest.                                             |
| `npm run test:rules`               | Ejecuta las pruebas de reglas de Firestore contra los emuladores de Auth y Firestore. |
| `npm run lint`                     | Analiza el código Angular con ESLint.                                                 |
| `npm run emulators:start`          | Inicia los emuladores configurados en `firebase.json`.                                |
| `npm run deploy:hosting`           | Compila producción y despliega solo Hosting.                                          |
| `npm run deploy:firestore-rules`   | Publica exclusivamente `firestore.rules`.                                             |
| `npm run deploy:storage-rules`     | Publica `storage.rules` cuando Storage esté habilitado.                               |
| `npm run deploy:rules`             | Alias seguro que ejecuta `deploy:firestore-rules`.                                    |
| `npm run admin:bootstrap`          | Designa al primer administrador en el proyecto real.                                  |
| `npm run admin:bootstrap:emulator` | Designa al primer administrador en los emuladores locales.                            |
| `npm --prefix functions run build` | Compila el backend de Cloud Functions.                                                |

Para desplegar, usa comandos específicos en lugar de `npm run deploy`, que puede incluir otros recursos.

## 8. Pruebas y calidad

Antes de abrir un cambio, ejecuta:

```bash
npm run lint
npm test -- --watch=false
```

Las pruebas de reglas requieren Node.js 24.12+, Java 21+ y los emuladores:

```bash
npm run test:rules
```

## 9. Problemas comunes

| Problema                                           | Solución                                                                                    |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `npm ci` falla por la versión de Node              | Usa Node 22.22.3+ o 24.15.0+.                                                               |
| El emulador de Firestore no inicia                 | Verifica que Java 21+ esté instalado y disponible en el `PATH`.                             |
| El bootstrap falla por `tsc`                       | Ejecuta `npm --prefix functions install` y vuelve a intentarlo.                             |
| El bootstrap indica que el usuario no existe       | Regístralo primero en `/register` o define `INITIAL_ADMIN_PASSWORD`.                        |
| El bootstrap indica que ya existe un administrador | Inicia sesión con la cuenta administradora existente y gestiona los accesos desde `/admin`. |
| Un puerto de los emuladores está ocupado           | Detén el proceso que lo usa o revisa los puertos definidos en `firebase.json`.              |
