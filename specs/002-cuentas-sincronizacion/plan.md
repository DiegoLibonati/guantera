# Implementation Plan: Guantera v2 — Cuentas y datos en todos los dispositivos

**Branch**: `002-cuentas-sincronizacion` | **Date**: 2026-11-28 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/002-cuentas-sincronizacion/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Con v2, el dueño crea una cuenta con email y contraseña, la confirma con un enlace y su vehículo y sus services quedan guardados en la cuenta. Así los ve desde cualquier dispositivo. Se suman la recuperación de la contraseña, el cierre de sesión, la eliminación de la cuenta y reglas claras para los cambios hechos desde dos dispositivos a la vez.

**Enfoque técnico**: el repo pasa a tener dos paquetes, `/client` y `/server`.

- **Client**: es el código de v1 movido a `/client`, con el mismo stack: React 19, Vite 7, React Router 7 y pdf-lib. Deja `localStorage` y habla con el server por un único `apiService` (mismo origen y cookie HttpOnly). Suma 8 pantallas y sigue armando la libreta en el dispositivo, con los datos que trae al tocar Descargar.
- **Server**: Fastify 5 sobre Node.js 24, en TypeScript. Usa PostgreSQL 18 con `pg` y SQL escrito a mano, sin ORM.
  - Cada endpoint hace una cantidad fija de consultas, sin ninguna dentro de un bucle. Se verifica con lint, con tests que cuentan las consultas y con `nplus1`.
  - Cada regla de concurrencia es una sola sentencia atómica: RN3, RN7, RN10 y RN12.
  - Los emails salen por SMTP genérico con nodemailer.
- **Rendimiento y concurrencia**: un solo proceso alcanza para la prueba de 1.000 dueños (unas 33 acciones por segundo). Para que un pico no rompa el server hay pool acotado, tiempos máximos, descarte de carga con `503` y apagado ordenado.
- **Publicación**: en los servidores del dueño, con Docker Compose: `db`, `server`, `client` (nginx, que además pasa `/api` al server) y `backup`. Las copias diarias se activan con `BACKUP_ENABLED`, y los tombstones evitan que una cuenta eliminada vuelva al restaurar.

**Cambio en la spec durante este plan**: el dueño decidió qué se muestra si Descargar libreta falla sin conexión. Se agregaron la aclaración, la frase en FR-018, CL33 y el texto en "Textos de la interfaz".

## Technical Context

**Language/Version**:

- Client: TypeScript 5.9 y React 19.3, con Node.js 22 LTS para el tooling, sin cambios sobre v1.
- Server: TypeScript 5.9 strict sobre Node.js 24 LTS, con módulos ES.

Motivos en [research R2](./research.md#r2-stack-del-server-nodejs-24--fastify-5--typescript).

**Primary Dependencies**:

- Client: los mismos de v1 (`react`, `react-dom`, `react-router`, `pdf-lib`), sin dependencias nuevas.
- Server, en runtime: `fastify` 5, `@fastify/cookie`, `@fastify/under-pressure`, `@fastify/type-provider-typebox` + `typebox`, `pg` 8, `@node-rs/argon2` 2 y `nodemailer`.
- Server, en desarrollo: `tsx`, `esbuild`, Jest 30 + ts-jest 29, ESLint 9 + typescript-eslint 8, Prettier 3, lint-staged 15.

Versiones en [research R3](./research.md#r3-versiones).

**Storage**: PostgreSQL 18 con las tablas `accounts`, `sessions`, `vehicles`, `services`, `login_guards`, `email_sends`, `activity_log` y `schema_migrations` ([data-model.md](./data-model.md)). Las copias y los tombstones son archivos en `BACKUP_DIR`. El navegador solo guarda la cookie de sesión.

**Testing**:

- **Client**: Jest + Testing Library + jest-axe, como en v1, con los services de red mockeados.
- **Server**: Jest + ts-jest, con `app.inject()` contra PostgreSQL real (`server/test.docker-compose.yml`). Incluye tests de concurrencia y que cuentan las consultas por endpoint.
- **Carga**: k6 para la prueba de 1.000 dueños.
- **N+1**: `nplus1 scan`.
- **Cobertura**: 70 % o más en los dos paquetes.
- **Manual**: [quickstart.md](./quickstart.md), V1–V17.

**Target Platform**:

- Client: los navegadores de v1.
- Server: Linux con Docker en los servidores del dueño, detrás de su proxy inverso con HTTPS. La imagen es `node:24-alpine` y la base `postgres:18-alpine`.

**Project Type**: aplicación web con una SPA (client) y una API REST JSON (server) en el mismo origen.

**Performance Goals**:

- **RN8 / SC-004**: con 1.000 dueños a la vez (unas 33 acciones por segundo), el p95 de iniciar sesión, ver la lista, cargar, editar y eliminar tiene que ser menor a 1 s, y el de la libreta de 100 services menor a 3 s, sin ningún error.
- **SC-003**: en el celular de referencia con 4G, la lista en menos de 1 s y la libreta en menos de 3 s.
- **Consultas**: cada endpoint hace 1 a 3 sentencias SQL, sin importar cuántos services haya ([contracts/api.md](./contracts/api.md#consultas-por-endpoint)).

**Constraints**:

- Sin N+1: ninguna consulta dentro de un bucle (pedido del dueño).
- FR-019: mismo origen, CSP `connect-src 'self'`, HTTPS y HSTS. Solo el email y el enlace llegan al proveedor SMTP.
- Disponibilidad de 99,5 % por mes (FR-023).
- Copias diarias guardadas 30 días, y ninguna cuenta eliminada vuelve (RN11).
- Registro de actividad de 30 días, sin contraseñas, enlaces ni datos del vehículo (RN13).
- Como máximo 1 email por minuto y 5 por hora por dirección (RN12).
- WCAG 2.2 AA y los textos exactos de la spec (FR-022).
- Sin comentarios ni secretos en el código (principio 6).
- El client mantiene el stack de v1 y la libreta se sigue armando en el dispositivo.

**Scale/Scope**:

- 1.000 cuentas activas en la prueba. Un vehículo por cuenta, con cientos de services: 100 ocupan unos 25 KB de JSON, unos 5 KB con gzip.
- Client: 8 pantallas nuevas (L1–L8) y cambios en las 4 de v1.
- Server: 17 endpoints, 8 tablas, un job de limpieza y los scripts de copia y restauración.

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principio (constitución 1.1.0)            | Cómo lo cumple el plan                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Antes de Phase 0       | Después de Phase 1     |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- | ---------------------- |
| **1. Lo más simple que cumpla la spec**   | El server y la base son necesarios: sin ellos no hay cuentas ni datos entre dispositivos (FR-013). Lo demás es lo mínimo: un proceso, SQL a mano sin ORM, migraciones `.sql` con un runner de pocas líneas, un enlace por cuenta en la misma fila, sesiones en la base sin Redis, limpieza dentro del server sin cron, SMTP sin SDK, nada de caché ni réplicas, emails de texto plano y sin versión en la API. El client no suma dependencias. Cuatro decisiones agregan algo y están justificadas en Complexity Tracking                                              | ✅ (con justificación) | ✅ (con justificación) |
| **2. Español de Argentina**               | Todos los textos nuevos, incluidos los dos emails, están copiados de la spec en `client/src/constants/texts.ts` y `server/src/constants/emails.constant.ts` ([contracts/ui.md](./contracts/ui.md#textos)). La API no tiene textos para el dueño: devuelve códigos, y el client elige el texto. Las rutas nuevas van en español. Los formatos de v1 no cambian                                                                                                                                                                                                          | ✅                     | ✅                     |
| **3. Cero alcance fantasma**              | Solo se construye lo que pide la spec. El hueco de la descarga sin conexión se le preguntó al dueño y quedó en la spec (CL33) antes de diseñar. `BACKUP_ENABLED` lo pidió el dueño. Lo que la spec no dice explícitamente sale de requisitos que sí existen, y está documentado: el `requestId` (FR-018 + FR-025, research R8), la descarga con el vehículo eliminado (RN7, research R24) y cerrar sesión sin conexión (FR-023, research R25). Quedan afuera a propósito: límite por IP, pantalla de administración, sincronización en vivo y emails en HTML           | ✅                     | ✅                     |
| **4. Verificable sin leer código**        | [quickstart.md](./quickstart.md) relaciona cada SC, CA, CL y RN con una comprobación (V1–V17): en la app, en Mailpit, en el panel Red de DevTools, en el reporte de k6, en una restauración de prueba, en Uptime Kuma y con una consulta al registro de actividad. Ninguna requiere leer código                                                                                                                                                                                                                                                                        | ✅                     | ✅                     |
| **5. Respeto por los datos del usuario**  | Solo se piden email y contraseña. Cada consulta está filtrada por la cuenta de la sesión, y los esquemas de respuesta no dejan pasar campos de más (FR-016). Los bloqueos y los límites guardan un HMAC del email, no el email. El registro de actividad es el único lugar con email e IP, y dura 30 días. Las copias quedan en servidores del dueño. Al proveedor SMTP solo le llegan el email y el enlace. No hay pagos. Desde v2, "usuario" es la cuenta, como dice el propio principio 5 ("mientras Guantera no tenga cuentas…"), así que no hace falta enmendarlo | ✅                     | ✅                     |
| **6. Código sin comentarios ni secretos** | La regla `no-comments` de ESLint se aplica también en `server/`. El paso de grep de CI suma SQL, scripts `.sh` (se corren con `sh`, sin shebang), los compose y `.env.example` ([research R27](./research.md#r27-principio-6-en-el-server-sin-comentarios-ni-secretos)). Las migraciones son `.sql` propias, sin los comentarios que generan las herramientas. Los secretos se leen de variables de entorno, el `.env` no se versiona y el server no arranca si falta alguna                                                                                           | ✅                     | ✅                     |

**Resultado**: pasa en los dos momentos. No hay violaciones sin justificar.

## Project Structure

### Documentation (this feature)

```text
specs/002-cuentas-sincronizacion/
├── spec.md              # Spec (actualizada en este plan: FR-018, CL33, texto de descarga)
├── plan.md              # Este archivo
├── research.md          # Phase 0: decisiones R1–R28
├── data-model.md        # Phase 1: tablas, validación en el server, operaciones atómicas y estados
├── quickstart.md        # Phase 1: controles automáticos y escenarios V1–V17
├── contracts/
│   ├── api.md           # Endpoints, errores, objetos, consultas por endpoint y emails
│   ├── ui.md            # Textos, rutas y pantallas nuevas o cambiadas sobre v1
│   └── operations.md    # Variables de entorno, servicios, nginx, copias, restauración, registro y disponibilidad
├── checklists/
│   └── requirements.md  # Checklist de la spec
└── tasks.md             # Phase 2 (/speckit-tasks; no lo crea /speckit-plan)
```

La libreta PDF no cambia: sigue valiendo [contracts/libreta-pdf.md de v1](../001-libreta-services/contracts/libreta-pdf.md).

### Source Code (repository root)

```text
.
├── .github/workflows/ci.yml          # Jobs de client y de server (working-directory), grep de comentarios ampliado, build de las imágenes
├── .husky/pre-commit                 # lint-staged en client/ y en server/
├── .editorconfig  .gitignore  LICENSE  README.md  .env.example
├── dev.docker-compose.yml            # db + mailpit + server (tsx watch) + client (Vite)
├── prod.docker-compose.yml           # db + server + client (nginx con proxy de /api) + backup
├── client/                           # Todo v1, movido con git mv
│   ├── package.json                  # prepare: "cd .. && husky"
│   ├── .nvmrc (22)  .npmrc  .prettierrc  .prettierignore  .dockerignore
│   ├── eslint.config.js              # fetch permitido solo en src/services/apiService.ts
│   ├── jest.config.js  tsconfig*.json  index.html  public/
│   ├── vite.config.ts                # + server.proxy /api → API_PROXY_TARGET
│   ├── nginx.conf                    # + upstream y location /api/, CSP connect-src 'self', HSTS, log sin IP
│   ├── Dockerfile.development  Dockerfile.production
│   ├── src/
│   │   ├── App.tsx                   # HashRouter + GuanteraProvider + GuanteraRouter
│   │   ├── router/
│   │   │   ├── GuanteraRouter.tsx    # Rutas de contracts/ui.md
│   │   │   ├── AccountRoute.tsx      # Nuevo: exige sesión; mientras tanto, "Cargando…" o loadError
│   │   │   ├── GuestRoute.tsx        # Nuevo: con sesión, va a "#/"
│   │   │   ├── RootRoute.tsx  VehicleRoute.tsx
│   │   ├── pages/
│   │   │   ├── PlatePage/  HomePage/  ServiceRecordFormPage/  EditPlatePage/   # v1, con SessionBar y estados de red
│   │   │   ├── LoginPage/            # L1
│   │   │   ├── SignupPage/           # L2
│   │   │   ├── ConfirmEmailPage/     # L3
│   │   │   ├── EmailConfirmationLinkPage/  # L4
│   │   │   ├── RecoverPasswordPage/  # L5
│   │   │   ├── NewPasswordPage/      # L6
│   │   │   ├── DeleteAccountPage/    # L7
│   │   │   └── NotFoundPage/         # L8
│   │   ├── components/
│   │   │   ├── Action/               # + pending / pendingLabel
│   │   │   ├── PasswordField/        # Nuevo: Mostrar / Ocultar
│   │   │   ├── SessionBar/           # Nuevo: "Entraste como", Cerrar sesión, Eliminar cuenta
│   │   │   └── TextField/  WorkDoneField/  ServiceRecordItem/  ConfirmDialog/
│   │   ├── contexts/GuanteraContext/ # { status, email, vehicle } + acciones async contra la API
│   │   ├── hooks/                    # useGuanteraContext, useRouter (v1)
│   │   ├── helpers/                  # v1 + validateEmail, validatePassword, createRequestId
│   │   ├── services/
│   │   │   ├── apiService.ts         # Nuevo: el único fetch; errores tipados y 15 s de tiempo máximo
│   │   │   ├── accountService.ts     # Nuevo: cuenta, sesión y recuperación
│   │   │   ├── vehicleService.ts     # Nuevo: me, vehículo y services
│   │   │   ├── logbookPdfService.ts  # v1, cargado con import() y precargado (research R24)
│   │   │   └── downloadService.ts    # v1 (se borra storageService.ts)
│   │   ├── constants/texts.ts  vars.ts  supportedCharacters.ts
│   │   └── types/
│   └── __tests__/                    # Espejo de src/
└── server/
    ├── package.json  package-lock.json  .nvmrc (24)  .npmrc  .prettierrc  .dockerignore
    ├── eslint.config.js              # no-comments + no-await-in-loop + regla local de DAOs en bucles
    ├── jest.config.js                # testEnvironment node, globalSetup y globalTeardown con Docker
    ├── tsconfig.json  tsconfig.base.json  tsconfig.app.json  tsconfig.test.json
    ├── Dockerfile.development  Dockerfile.production
    ├── test.docker-compose.yml       # PostgreSQL 18 en el puerto 5433 con tmpfs
    ├── migrations/
    │   └── 0001_init.sql             # 7 tablas de data-model.md; schema_migrations la crea el runner
    ├── scripts/
    │   ├── backup.sh                 # Lo corre sh; termina enseguida si BACKUP_ENABLED no es true
    │   └── restore.sh                # pg_restore + un solo DELETE con los tombstones
    ├── load/
    │   ├── seed.ts                   # 1.000 cuentas con 3 INSERT … SELECT generate_series
    │   └── load-test.js              # k6: escenario, etiquetas, checks de aislamiento y umbrales
    ├── src/
    │   ├── server.ts                 # Configuración, migraciones, listen y SIGTERM
    │   ├── app.ts                    # buildApp(): Fastify, plugins y rutas (lo usan los tests)
    │   ├── configs/
    │   │   ├── env.config.ts         # Valida process.env al arrancar
    │   │   ├── db.config.ts          # Db: Pool de pg, parsers de tipos y query/transaction
    │   │   └── mailer.config.ts      # Transporte SMTP de nodemailer con pool
    │   ├── constants/
    │   │   ├── codes.constant.ts     # Códigos de error de contracts/api.md
    │   │   ├── emails.constant.ts    # Asuntos y textos de los emails
    │   │   ├── vars.constant.ts      # Plazos y límites (24 h, 1 h, 30 días, 15 min, 5 intentos, 5 emails…)
    │   │   └── supported_characters.constant.ts
    │   ├── plugins/
    │   │   ├── session.plugin.ts     # Cookie → request.account (sentencia S), 401 noSession o sessionClosed
    │   │   ├── origin.plugin.ts      # Chequeo de Origin en escrituras
    │   │   └── error_handler.plugin.ts  # Errores de dominio → { code }; registro de errores
    │   ├── schemas/                  # TypeBox: account, session, password_reset, me, vehicle, service_record
    │   ├── routes/                   # account, session, password_reset, me, vehicle, service_record, health
    │   ├── controllers/              # Uno por route
    │   ├── services/                 # Account, Session, PasswordReset, Vehicle, ServiceRecord, Password (argon2), Mail, Tombstone, Cleanup
    │   ├── daos/                     # Account, Session, LoginGuard, EmailSend, Vehicle, ServiceRecord, ActivityLog, Cleanup
    │   ├── helpers/                  # email, password, plate, date, work_done, token, email_key, id, session_cookie, reply
    │   ├── jobs/cleanup.job.ts       # Cada 10 minutos, con lock (research R16)
    │   ├── migrations/migrate.ts     # Runner de research R5
    │   └── types/
    └── __tests__/                    # Espejo de src/ + jest.globalSetup.ts / jest.globalTeardown.ts
```

**Structure Decision**: dos paquetes independientes, `client/` y `server/`, como pidió el dueño (research R1). En la raíz quedan los archivos del repo y los dos compose que levantan todo el sistema.

- **Client**: conserva las capas de v1. `pages/` orquesta, `components/` presenta, `helpers/` tiene las reglas puras, `services/` hace la E/S (ahora la red) y `contexts/` guarda el estado.
- **Server**: sigue las capas del dueño. `routes/` declara los esquemas y registra; `controllers/` pasa del request a la respuesta; `services/` tiene las reglas de negocio y las transacciones; `daos/` tiene el SQL, siempre con una cantidad fija de sentencias; `helpers/` tiene funciones puras; `configs/` crea los clientes; `plugins/` tiene los hooks de Fastify.
- **Convenciones del dueño**: services y DAOs como objetos PascalCase exportados por defecto; un objeto por archivo de helpers con varias funciones; `constants/` solo con datos.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

Siguen vigentes las dos justificaciones de v1: React como framework de UI y el algoritmo propio para que el texto entre en cada hoja de la libreta ([plan de v1](../001-libreta-services/plan.md#complexity-tracking)).

| Violation                                                                              | Why Needed                                                                                                                                                                                                                            | Simpler Alternative Rejected Because                                                                                                                                                                                                     |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `requestId` para que cargar un service sea idempotente (principios 1 y 3; research R8) | En 4G, el pedido puede llegar al server y perderse la respuesta. El dueño ve "No se pudo guardar…" (FR-018), vuelve a tocar Guardar y se guardarían dos services, aunque FR-025 pide "una sola acción"                                | Solo el botón deshabilitado cubre el doble toque, pero no el reintento después de una respuesta perdida. Una tabla de claves de idempotencia para todos los endpoints sobra: editar, eliminar y registrar la patente ya son idempotentes |
| Contenedor `backup` con tombstones en archivos (principio 1; research R17)             | RN11 pide copias diarias guardadas 30 días y que una cuenta eliminada **nunca** vuelva al restaurar. La copia de anoche tiene las cuentas eliminadas hoy, y ese dato tiene que estar fuera de la base que se restaura                 | Solo `pg_dump` deja volver las cuentas eliminadas después de la última copia. Archivar el WAL es más configuración y no evita el problema. Una tabla de tombstones en la misma base se pierde junto con ella                             |
| Dos versiones de Node: 22 en el client y 24 en el server (principio 1; research R2)    | El dueño pidió mantener el stack del client. Node 22 termina en abril de 2027, cinco meses después de publicar v2, y un server expuesto a internet necesita parches de seguridad                                                      | Node 22 en el server deja sin parches al proceso más expuesto. Pasar el client a 24 cambia el stack que el dueño pidió mantener. Se puede hacer en otra spec                                                                             |
| Validaciones repetidas en el client y en el server (principio 1; research R19)         | El server es la fuente de verdad y tiene que rechazar lo que no esté normalizado: un pedido armado a mano podría guardar un emoji y romper la libreta de esa cuenta (RN7 de v1). El dueño pidió solo dos carpetas, sin una compartida | Importar los helpers de `../client` desde el server acopla los paquetes y su build. Confiar en el client deja la base sin garantías. El riesgo de que se desfasen se cubre con las mismas tablas de ejemplos en los tests de los dos     |
