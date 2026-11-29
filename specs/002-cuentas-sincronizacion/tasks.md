---
description: "Lista de tareas para implementar Guantera v2 — Cuentas y datos en todos los dispositivos"
---

# Tasks: Guantera v2 — Cuentas y datos en todos los dispositivos

**Input**: documentos de diseño en `specs/002-cuentas-sincronizacion/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/api.md](./contracts/api.md), [contracts/ui.md](./contracts/ui.md), [contracts/operations.md](./contracts/operations.md), [quickstart.md](./quickstart.md). Base: [tasks.md de v1](../001-libreta-services/tasks.md).

**Tests**: se incluyen. El plan los exige: Jest en los dos paquetes, con PostgreSQL real en el server, pruebas de concurrencia, conteo de consultas por endpoint y una cobertura de 70 % o más (research R6 y R26). En cada historia, los tests van primero y tienen que fallar antes de implementar, salvo T131 (ver la tarea).

**Organización**: las tareas están agrupadas por user story, así cada historia se puede implementar y probar por separado.

## Formato: `[ID] [P?] [Story] Descripción`

- **[P]**: se puede hacer en paralelo, porque toca otros archivos y no depende de tareas sin terminar.
- **[Story]**: la user story de la tarea (US1 a US6, como en spec.md).
- Cada tarea dice la ruta exacta de sus archivos, desde la raíz del repo.

## Decisiones de esta lista

- **Orden de las fases**: por prioridad de spec.md. US1 y US2 (P1), después US3, US4 y US6 (P2), y por último US5 (P3). Las etiquetas USn son las de spec.md, por eso la Fase 7 es US6 y la Fase 8 es US5.
- **El inicio de sesión va en US1**: CA1 (la pantalla Iniciá sesión sin sesión) y el escenario 9 de US1 (iniciar sesión sin confirmar) lo necesitan, y todas las historias siguientes empiezan iniciando sesión. US2 suma lo que falta para ver los mismos datos en cualquier dispositivo.
- **La Fase 2 deja el client de v1 hablando con la API**: el Provider, los services de red y las pantallas P1–P4 pasan a la API en Foundational, con la API mockeada en los tests del client. El server arranca con `GET /api/me`. Así ninguna historia deja el client sin compilar.
- **Lo que no es de una sola historia** (limpieza periódica, copias de seguridad, prueba de carga y N+1) va en la Fase 9.
- **Ajustes de diseño encontrados al armar las tareas**: la devolución de la reserva de RN12 con su registro `email_failed` (T072), STARTTLS solo en producción (T071), `APP_URL` para probar desde el celular (T015, T160) y el usuario del contenedor `backup` (T155). Después de `/speckit-analyze` ya quedaron en data-model.md, contracts/api.md, contracts/operations.md y quickstart.md.

## Reglas que valen para todas las tareas

- **Paquetes**: cada comando `npm` se corre dentro de `client/` o de `server/`. Los compose, el CI y `.env.example` están en la raíz.
- **Sin comentarios** en ningún archivo de Guantera: ni `//`, ni `/* */`, ni JSDoc, ni `--` en SQL, ni líneas `#` en nginx, Dockerfiles, YAML, `.env.example` o scripts `.sh` (que se corren con `sh` y no llevan shebang), ni pragmas como `// eslint-disable` (principio 6, research R27).
- **Secretos**: nunca en el código. Los tests generan los suyos al arrancar (T027) y la base de tests usa `trust` sin contraseña (T010).
- **Textos**: en el client, todo lo que ve el dueño sale de `client/src/constants/texts.ts`. En el server, solo los emails tienen texto (`server/src/constants/emails.constant.ts`). La API devuelve códigos, nunca textos (contracts/api.md).
- **Client**: valen todas las reglas de v1 (alias `@/` y `@tests/`, `import type`, `interface`, tipo de retorno explícito, cada página y componente en su carpeta con `.tsx` y `.css`, services como objetos PascalCase exportados por defecto, `exactOptionalPropertyTypes`, `void navigate(...)`, handlers async como `onClick={() => { void handler(); }}`). Los helpers de una función exportan esa función; los de varias, un objeto con el nombre del archivo. `constants/` solo tiene datos.
- **Server**:
  - archivos en `snake_case` con sufijo (`password_reset.service.ts`, `email_send.dao.ts`, `email.helper.ts`);
  - services, DAOs y controllers son objetos PascalCase exportados por defecto (`AccountService`, `AccountDAO`, `AccountController`);
  - cada `x.helper.ts` exporta un solo objeto `xHelper` con sus funciones (`emailHelper.validateEmail`), y `x_y.helper.ts` exporta `xYHelper`;
  - las rutas exportan por defecto un plugin async de Fastify (`export default async function accountRoutes(app)`), que `buildApp` registra con `prefix: "/api"`;
  - alias `@/` (`server/src`) y `@tests/` (`server/__tests__`), `import type`, `interface` y tipo de retorno explícito;
  - `pg`, `nodemailer` y `@node-rs/argon2` se importan por defecto (`import pg from "pg"`), porque son CommonJS y el build es ESM;
  - no se usa `import.meta`: los tests compilan a CommonJS. Las rutas de archivos salen de `process.cwd()`, que es `server/` en desarrollo y en tests, y `/home/app` en la imagen;
  - ninguna función `*Sync` en `server/src` (research R20).
- **SQL** (research R6):
  - siempre con parámetros `$1`, `$2`…; nunca se arma SQL con valores;
  - cada operación tiene la cantidad fija de sentencias de [contracts/api.md](./contracts/api.md#consultas-por-endpoint). Nunca se llama a un DAO ni a `Db` dentro de un bucle o de un `map`/`forEach`; para varias filas se usa `= ANY($1)` o `unnest`;
  - cada método de DAO recibe como último parámetro `executor: Queryable = Db`, y adentro llama a `executor.query(...)`. Así el espía de `Db.query` cuenta todas las sentencias, también las de una transacción;
  - las horas las pone PostgreSQL con `now()`;
  - el DAO pasa de `snake_case` a `camelCase` (`work_done` → `workDone`).
- **Resultados en el server**: los services devuelven `{ ok: true, value }` o `{ ok: false, code, fields?, email? }`, sin lanzar errores de dominio. Los controllers responden con `ERROR_STATUS[code]` a través de `replyHelper.sendFailure` (T033). Solo los errores inesperados se lanzan, y los atrapa el error handler (T031).
- **Tests del client**: como en v1, salvo `localStorage`. Los services de red se mockean con `jest.mock("@/services/vehicleService")` y `jest.mock("@/services/accountService")`, con las fábricas de `client/__tests__/__mocks__/vehicle.mock.ts` (T043). `resetMocks: true` sigue activo: las implementaciones se configuran en cada test o `beforeEach`. Para probar una espera, el mock devuelve una promesa que el test resuelve después.
- **Tests del server**:
  - van en `server/__tests__/<carpeta de src>/<archivo>.test.ts`;
  - corren contra PostgreSQL real (T010), de a uno (`maxWorkers: 1`), con `beforeEach(resetDatabase)` (T027);
  - las rutas se prueban con `app.inject()` sobre `buildApp()`, con `beforeAll` / `afterAll(() => app.close())`;
  - `MailService` se mockea con `jest.spyOn(MailService, "...").mockResolvedValue(undefined)`;
  - el tiempo se mueve en la base (`UPDATE … SET link_expires_at = now() - interval '1 minute'`), nunca con fake timers, porque `now()` es de PostgreSQL;
  - la cantidad de sentencias se cuenta con `countQueries()` (T027).
- **Formato**: antes de dar por terminada una tarea, `npm run lint` tiene que pasar en el paquete que tocó. `npm run lint:fix` corrige el formato.
- **Commits**: el dueño commitea a mano. Ninguna tarea commitea.

---

## Fase 1: Setup (infraestructura compartida)

**Propósito**: pasar v1 a `client/`, crear el paquete `server/` y dejar compose, nginx, lint y CI listos para los dos (research R1–R3, R18, R27).

- [x] T001 Mover el código de v1 a `client/` con `git mv`, para conservar el historial (research R1).
  - **Se mueven**: `.dockerignore`, `.npmrc`, `.nvmrc`, `.prettierignore`, `.prettierrc`, `Dockerfile.development`, `Dockerfile.production`, `eslint.config.js`, `index.html`, `jest.config.js`, `nginx.conf`, `package.json`, `package-lock.json`, `tsconfig.json`, `tsconfig.base.json`, `tsconfig.app.json`, `tsconfig.test.json`, `vite.config.ts`, `public/`, `src/` y `__tests__/`.
  - **Quedan en la raíz**: `.editorconfig`, `.github/`, `.gitignore`, `.husky/`, `.vscode/`, `LICENSE`, `README.md`, `dev.docker-compose.yml`, `prod.docker-compose.yml`, `specs/`, `.specify/` y `.claude/`.
  - Se borran de la raíz `node_modules/`, `dist/` y `coverage/`, que están ignorados por Git.
  - `client/.nvmrc` sigue en `22`.
- [x] T002 Editar `client/package.json`: `"name": "guantera-client"` y `"prepare": "cd .. && husky"`. Correr `npm install` en `client/` para regenerar `client/package-lock.json`. El resto no cambia.
- [x] T003 [P] Editar `.gitignore` de la raíz para que valga en las dos carpetas: `/node_modules` pasa a `node_modules`, `/build` a `build` y `/coverage` a `coverage` (se borra la línea `coverage` repetida). Se conservan `!.claude/`, `.claude/settings.local.json`, `dist`, `.env` y las variantes `.env.*.local`.
- [x] T004 [P] Reescribir `.husky/pre-commit` con dos líneas: `cd client && npx lint-staged` y `cd ../server && npx lint-staged`. Después de T005, comprobar que un archivo mal formateado en cada paquete se corrige al commitear con el ESLint de su propio paquete, y deshacer la prueba sin commitear.
- [x] T005 Crear `server/package.json` e instalar las dependencias (research R3).
  - **Campos**: `"name": "guantera-server"`, `"version": "2.0.0"`, `"type": "module"`, `"private": true` y `"engines": { "node": ">=24.0.0" }`. **No** lleva `prepare`: la imagen de producción instala sin dependencias de desarrollo y `husky` no estaría.
  - **Scripts**:
    - `"dev": "tsx watch --tsconfig tsconfig.app.json src/server.ts"`;
    - `"build": "tsc -p tsconfig.app.json --noEmit && esbuild src/server.ts --bundle --platform=node --target=node24 --format=esm --packages=external --tsconfig=tsconfig.app.json --outfile=dist/server.js"`;
    - `"start": "node dist/server.js"`;
    - `"type-check": "tsc -p tsconfig.app.json --noEmit && tsc -p tsconfig.test.json --noEmit"`;
    - `"lint": "eslint ."`, `"lint:fix": "eslint . --fix"`;
    - `"test": "jest --verbose"`, `"test:coverage": "jest --coverage"`;
    - `"load:seed": "tsx --tsconfig tsconfig.test.json load/seed.ts"`.
  - **lint-staged**: `"*.{js,ts}": ["eslint --fix", "prettier --write"]` y `"*.{json,md}": ["prettier --write"]`.
  - **Runtime**: `npm install fastify@^5.12 @fastify/cookie @fastify/under-pressure @fastify/type-provider-typebox@^6 typebox@^1 pg@^8.16 @node-rs/argon2@^2 nodemailer`. Para los dos plugins se usa la major compatible con Fastify 5, comprobada con `npm view <paquete> peerDependencies`.
  - **Desarrollo**: `npm install -D typescript@~5.9 tsx@^4 esbuild jest@^30 ts-jest@^29 @types/jest@^30 @types/node@^24 @types/pg @types/nodemailer eslint@^9 @eslint/js@^9 typescript-eslint@^8 globals eslint-plugin-prettier eslint-config-prettier prettier@^3 lint-staged@^15`.
- [x] T006 [P] Crear los archivos chicos de `server/`: `.nvmrc` con `24`, `.npmrc` con `engine-strict=true`, `.prettierrc` igual al de `client/`, `.prettierignore` con `dist`, `coverage` y `node_modules`, y `.dockerignore` con `node_modules`, `dist`, `coverage`, `__tests__`, `load`, `.env*` y `*.log`.
- [x] T007 [P] Crear los tsconfig de `server/`.
  - **`tsconfig.base.json`**: `target` y `lib` `ES2023` (incluye `Intl.Segmenter`), `module: "ESNext"`, `moduleResolution: "bundler"`, `resolveJsonModule`, `isolatedModules`, `esModuleInterop`, `skipLibCheck`, `noEmit`, y los mismos controles estrictos que `client/tsconfig.base.json` (`strict`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`, `noUncheckedIndexedAccess`, `noImplicitReturns`, `noImplicitOverride`, `forceConsistentCasingInFileNames`, `exactOptionalPropertyTypes`). `paths`: `@/*` → `./src/*` y `@tests/*` → `./__tests__/*`.
  - **`tsconfig.app.json`**: extiende la base, `types: ["node"]`, `include: ["src"]`.
  - **`tsconfig.test.json`**: extiende la base, `types: ["node", "jest"]`, `include: ["src", "__tests__", "load/seed.ts"]`.
  - **`tsconfig.json`**: solo `files: []` y las dos `references`, como en el client.
- [x] T008 [P] Crear `server/eslint.config.js` sin comentarios (research R6, R20, R27).
  - **Base**: la del client sin React: `js.configs.recommended`, `tseslint.configs.recommended`, `strictTypeChecked`, `stylisticTypeChecked`, `prettierConfig` y las mismas reglas de TS (`explicit-function-return-type`, `consistent-type-imports`, `consistent-type-definitions: interface`, `no-explicit-any`…), con `globals.node` y `parserOptions.project` con los dos tsconfig.
  - **Plugin local `guantera`** con dos reglas:
    - `no-comments`: la misma del client;
    - `no-dao-in-loop`: reporta cada `CallExpression` cuyo `callee` es un `MemberExpression` sobre un `Identifier` que termina en `DAO` o se llama `Db`, si alguno de sus ancestros (`context.sourceCode.getAncestors(node)`) es un `for`, `for…in`, `for…of`, `while` o `do…while`, o una función pasada a `map`, `flatMap`, `forEach`, `reduce`, `reduceRight`, `filter`, `some`, `every`, `find`, `findIndex`, `findLast` o `findLastIndex`. Mensaje: `"Ninguna consulta dentro de un bucle (research R6)."`.
  - **Bloques**:
    - `**/*.{js,ts}`: `guantera/no-comments` y `no-await-in-loop` como `error`;
    - `src/**/*.ts`: `guantera/no-dao-in-loop`, `no-console` y `no-restricted-syntax` con los selectores `CallExpression[callee.name=/Sync$/]` y `CallExpression[callee.property.name=/Sync$/]`, todos como `error`;
    - `*.config.js`: `tseslint.configs.disableTypeChecked` y `globals.node`;
    - `load/**/*.js`: `disableTypeChecked` y los globales de k6 `__ENV`, `__VU` y `__ITER` como `readonly`;
    - tests: las mismas relajaciones que en el client, con `globals.jest`.
  - **Ignorados**: `dist/**`, `node_modules/**` y `coverage/**`.
  - **Comprobación**: un archivo temporal en `server/src/` con `[1, 2].map(() => AccountDAO.x())` y otro con `readFileSync` dan error; después se borran.
- [x] T009 [P] Crear `server/jest.config.js`, sin comentarios y exportado por defecto como el del client.
  - `preset: "ts-jest"`, `testEnvironment: "node"`, `roots: ["<rootDir>/__tests__"]`, `testMatch: ["**/*.test.ts"]`.
  - `setupFiles: ["<rootDir>/__tests__/jest.setupEnv.ts"]`, `setupFilesAfterEnv: ["<rootDir>/__tests__/jest.setupDb.ts"]`, `globalSetup: "<rootDir>/__tests__/jest.globalSetup.ts"` y `globalTeardown: "<rootDir>/__tests__/jest.globalTeardown.ts"`.
  - `moduleNameMapper` con `@/` y `@tests/`, `transform` con ts-jest y `tsconfig.test.json`.
  - `maxWorkers: 1` (todos los tests comparten una base) y `testTimeout: 20000`.
  - `collectCoverageFrom: ["src/**/*.ts", "!src/server.ts", "!src/types/**"]`, `coverageThreshold` global de 70 en las cuatro métricas, y `clearMocks`, `restoreMocks` y `resetMocks` en `true`.
  - Si algún paquete de `node_modules` es solo ESM y Jest no lo puede cargar (por ejemplo `typebox`), se agrega como excepción en `transformIgnorePatterns`, con `allowJs: true` en `tsconfig.test.json`.
- [x] T010 [P] Crear `server/test.docker-compose.yml` (research R26): un servicio `db-test` con `postgres:18-alpine`, `POSTGRES_USER: guantera`, `POSTGRES_DB: guantera_test` y `POSTGRES_HOST_AUTH_METHOD: trust` (sin contraseña), el puerto `127.0.0.1:5433:5432`, `tmpfs` en `/var/lib/postgresql` y un healthcheck `pg_isready -U guantera -d guantera_test` cada 1 s con 30 reintentos.
- [x] T011 [P] Crear `server/Dockerfile.development` y `server/Dockerfile.production`, sin líneas `#` (contracts/operations.md).
  - **Desarrollo**: `FROM node:24-alpine`, `WORKDIR /home/app`, `COPY package*.json .npmrc ./`, `RUN npm ci`, `COPY . .`, `EXPOSE 4000`, `CMD ["npm", "run", "dev"]`.
  - **Producción**, en dos etapas:
    - `builder`: `node:24-alpine`, `npm ci`, `COPY . .` y `npm run build`;
    - `runner`: `node:24-alpine`, `ENV NODE_ENV=production`, `COPY package*.json .npmrc ./`, `RUN npm ci --omit=dev --ignore-scripts`, `COPY --from=builder /home/app/dist ./dist`, `COPY migrations ./migrations`, `USER node`, `EXPOSE 4000` y `CMD ["node", "dist/server.js"]`.
- [x] T012 [P] Editar `client/vite.config.ts`: agregar a `server` el `proxy` `{ "/api": { target: process.env.API_PROXY_TARGET ?? "http://localhost:4000", xfwd: true } }` (research R18). El resto no cambia.
- [x] T013 [P] Editar `client/nginx.conf` según [contracts/operations.md "nginx"](./contracts/operations.md#nginx), sin comentarios.
  - **Arriba del `server`**: `upstream guantera_server { server server:4000; keepalive 32; }` y `log_format guantera '$time_iso8601 "$request_method $uri" $status $body_bytes_sent $request_time';`.
  - **Log**: `access_log /dev/stdout guantera;`, sin IP ni parámetros.
  - **CSP**: `connect-src 'self'` en lugar de `'none'`, en todas las `location`.
  - **HSTS**: `add_header Strict-Transport-Security "max-age=31536000" always;` en todas las `location`.
  - **`location /api/`**: `proxy_pass http://guantera_server;`, `proxy_http_version 1.1;`, `proxy_set_header Connection "";`, `proxy_set_header Host $host;`, `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;`, `proxy_set_header X-Forwarded-Proto $http_x_forwarded_proto;`, `client_max_body_size 16k;`, `proxy_read_timeout 15s;`, `proxy_hide_header Cache-Control;`, y los mismos `add_header` de seguridad de las otras `location` más `Cache-Control "no-store"`, todos con `always`.
- [x] T014 [P] Editar `client/eslint.config.js`: agregar, después del bloque de `src/**/*.{ts,tsx}`, un bloque con `files: ["src/services/apiService.ts"]` y `"no-restricted-globals": ["error", "XMLHttpRequest", "WebSocket", "EventSource"]`. Así `fetch` se permite solo en ese archivo (research R18, FR-019).
- [x] T015 Reescribir `dev.docker-compose.yml` y `prod.docker-compose.yml`, y crear `.env.example`, todo en la raíz y sin comentarios (contracts/operations.md "Servicios").
  - **`.env.example`**: una línea `NOMBRE=` por cada variable de la tabla de contracts/operations.md, en ese orden y sin valores.
  - **Desarrollo**, en la red `guantera-net`:
    - `db`: `postgres:18-alpine`, `env_file: .env`, volumen `guantera-db-dev:/var/lib/postgresql`, puerto `5432:5432` y healthcheck `["CMD-SHELL", "pg_isready -U \"$$POSTGRES_USER\" -d \"$$POSTGRES_DB\""]`;
    - `mailpit`: `axllent/mailpit`, fijado en la última versión 1.x publicada, puertos `1025:1025` y `8025:8025`;
    - `server`: build `./server` con `Dockerfile.development`, `env_file: .env` y `environment` con `NODE_ENV: development`, `COOKIE_SECURE: "false"`, `APP_URL: ${APP_URL:-http://localhost:3000}`, `TRUST_PROXY_HOPS: "1"`, `SMTP_HOST: mailpit`, `SMTP_PORT: "1025"`, `SMTP_SECURE: "false"`, `BACKUP_ENABLED: "false"` y `CHOKIDAR_USEPOLLING: "true"`. Volúmenes `./server:/home/app` y `/home/app/node_modules`, puerto `4000:4000`, y `depends_on` con `db` sano y `mailpit` iniciado;
    - `client`: build `./client` con `Dockerfile.development`, `API_PROXY_TARGET: http://server:4000`, volúmenes `./client:/home/app` y `/home/app/node_modules`, puerto `3000:3000`, `depends_on: [server]`, `stdin_open` y `tty`.
  - **Producción**, en la red `guantera-net`, todos con `restart: always`:
    - `db`: `postgres:18-alpine`, `env_file: .env`, volumen `guantera-db:/var/lib/postgresql`, sin puertos y con el mismo healthcheck;
    - `server`: build `./server` con `Dockerfile.production`, `env_file: .env`, volumen `${BACKUP_HOST_DIR:-guantera-backups}:${BACKUP_DIR:-/backups}`, `depends_on` con `db` sano y healthcheck `["CMD", "wget", "-qO-", "http://127.0.0.1:4000/api/health"]`;
    - `client`: build `./client` con `Dockerfile.production`, puerto `3000:8080`, `depends_on` con `server` sano y el healthcheck de v1;
    - volúmenes con nombre `guantera-db` y `guantera-backups`. El servicio `backup` se agrega en T155, junto con su script.
- [x] T016 [P] Reescribir `.github/workflows/ci.yml` (research R27).
  - **Job `client`**: `defaults.run.working-directory: client`, `actions/setup-node@v4` con `node-version-file: client/.nvmrc`, `cache: npm` y `cache-dependency-path: client/package-lock.json`. Pasos: `npm ci`, `npm run lint`, `npm run type-check`, `npm run test:coverage` y `npm run build`.
  - **Job `server`**: lo mismo en `server/`, con `server/.nvmrc`. `test:coverage` levanta su propio PostgreSQL con Docker, que está en `ubuntu-latest`.
  - **Job `no-comments`**: desde la raíz, un paso `run: |` con:
    - `if grep -rn --include='*.css' '/\*' client/src; then exit 1; fi`
    - `if grep -n '<!--' client/index.html; then exit 1; fi`
    - `if grep -nE '^[[:space:]]*#' client/nginx.conf client/Dockerfile.development client/Dockerfile.production client/.dockerignore client/.npmrc server/Dockerfile.development server/Dockerfile.production server/.dockerignore server/.npmrc server/test.docker-compose.yml dev.docker-compose.yml prod.docker-compose.yml .github/workflows/ci.yml .gitignore .editorconfig .husky/pre-commit .env.example; then exit 1; fi`
    - `if grep -rnE -e '--' -e '/\*' server/migrations; then exit 1; fi`
  - **Job `build-docker`**, que necesita los otros tres: `docker build -f client/Dockerfile.development -t guantera-client:dev client`, lo mismo con `Dockerfile.production` (`guantera-client:prod`), y lo mismo para `server` (`guantera-server:dev` y `guantera-server:prod`).
- [x] T017 En `client/`, correr `npm ci`, `npm run lint`, `npm run type-check`, `npm test` y `npm run build`. Tienen que pasar igual que antes de mover v1. Si algo falla por una ruta, se corrige sin cambiar comportamiento.

**Checkpoint**: v1 anda desde `client/`, y `server/` tiene su tooling, aunque todavía no tiene código.

---

## Fase 2: Foundational (requisitos que bloquean todo)

**Propósito**: en el server, la base, la configuración, los plugins, `GET /api/me` y los tests contra PostgreSQL. En el client, la capa de red, el Provider nuevo y las pantallas de v1 hablando con la API.

**⚠️ CRÍTICO**: ninguna historia puede empezar hasta terminar esta fase.

### Server

- [x] T018 [P] Crear `server/migrations/0001_init.sql` con las tablas de [data-model.md](./data-model.md#entidades), sin comentarios. `schema_migrations` la crea el runner (T026).
  - **`accounts`**: `id uuid PRIMARY KEY DEFAULT uuidv7()`; `email text NOT NULL UNIQUE CHECK (char_length(email) <= 254)`; `password_hash text NOT NULL`; `created_at timestamptz NOT NULL DEFAULT now()`; `confirmed_at timestamptz`; `link_purpose text CHECK (link_purpose IN ('confirm', 'reset'))`; `link_token_hash bytea UNIQUE CHECK (octet_length(link_token_hash) = 32)`; `link_expires_at timestamptz`.
    - `CHECK` "las tres columnas `link_*` son todas `NULL` o ninguna lo es": `((link_purpose IS NULL) = (link_token_hash IS NULL) AND (link_token_hash IS NULL) = (link_expires_at IS NULL))`.
    - `CHECK` "`confirm` solo con `confirmed_at IS NULL`": `(link_purpose IS DISTINCT FROM 'confirm' OR confirmed_at IS NULL)`.
    - `CHECK` "`reset` solo con `confirmed_at IS NOT NULL`": `(link_purpose IS DISTINCT FROM 'reset' OR confirmed_at IS NOT NULL)`.
    - Índice parcial `(created_at) WHERE confirmed_at IS NULL`.
  - **`sessions`**: `token_hash bytea PRIMARY KEY CHECK (octet_length(token_hash) = 32)`; `account_id uuid NOT NULL REFERENCES accounts (id) ON DELETE CASCADE`; `created_at` y `last_seen_at`, los dos `timestamptz NOT NULL DEFAULT now()`. Índices `(account_id)` y `(last_seen_at)`.
  - **`vehicles`**: `id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY`; `account_id uuid NOT NULL UNIQUE REFERENCES accounts (id) ON DELETE CASCADE`; `plate text NOT NULL CHECK (char_length(plate) <= 9)`. `plate` no es única (RN6).
  - **`services`**: `id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY`; `vehicle_id bigint NOT NULL REFERENCES vehicles (id) ON DELETE CASCADE`; `request_id uuid NOT NULL`; `date date NOT NULL CHECK (date >= DATE '1900-01-01')`; `km integer NOT NULL CHECK (km BETWEEN 0 AND 2000000)`; `work_done text NOT NULL CHECK (char_length(work_done) BETWEEN 1 AND 500)`; `cost_cents bigint CHECK (cost_cents BETWEEN 0 AND 99999999999)`; `UNIQUE (vehicle_id, request_id)`, sin otro índice.
  - **`login_guards`**: `email_key bytea PRIMARY KEY CHECK (octet_length(email_key) = 32)`; `failed_count smallint NOT NULL CHECK (failed_count BETWEEN 1 AND 5)`; `locked_until timestamptz`. Índice parcial `(locked_until) WHERE locked_until IS NOT NULL`. Sin FK.
  - **`email_sends`**: `email_key bytea PRIMARY KEY CHECK (octet_length(email_key) = 32)`; `sent_at timestamptz[] NOT NULL CHECK (cardinality(sent_at) BETWEEN 1 AND 5)`.
  - **`activity_log`**: `id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY`; `at timestamptz NOT NULL DEFAULT now()`; `event text NOT NULL CHECK (event IN ('login_succeeded', 'login_failed', 'login_locked', 'confirmation_link_requested', 'reset_link_requested', 'account_created', 'account_confirmed', 'account_deleted', 'password_reset', 'email_failed', 'error'))`; `email text`; `ip inet`. Índice `USING brin (at)`. Sin FK y sin otras columnas (SC-011).
- [x] T019 [P] Crear las constantes del server, solo con datos.
  - **`server/src/constants/codes.constant.ts`**: `ERROR_STATUS` con cada código de [contracts/api.md "Errores"](./contracts/api.md#errores) y su HTTP (`invalidFields: 400`, `invalidPayload: 400`, `noSession: 401`, `sessionClosed: 401`, `invalidCredentials: 401`, `emailNotConfirmed: 403`, `wrongPassword: 403`, `forbiddenOrigin: 403`, `vehicleNotFound: 404`, `serviceNotFound: 404`, `notFound: 404`, `emailTaken: 409`, `linkExpired: 410`, `unsupportedMediaType: 415`, `tooManyAttempts: 429`, `emailRateLimited: 429`, `internal: 500`, `emailUnavailable: 503`, `unavailable: 503`), `as const`.
  - **`server/src/constants/vars.constant.ts`**: `COOKIE_NAME_SECURE = "__Host-guantera"`, `COOKIE_NAME_DEV = "guantera"`, `COOKIE_MAX_AGE_SECONDS = 34_560_000` (400 días), `TOKEN_BYTES = 32`, `MAX_FAILED_ATTEMPTS = 5`, `EMAIL_MAX_LENGTH = 254`, `PASSWORD_MIN_GRAPHEMES = 8`, `PASSWORD_MAX_GRAPHEMES = 64`, `KM_MAX = 2_000_000`, `COST_MAX_CENTS = 99_999_999_999`, `WORK_DONE_MAX_CHARS = 500`, `WORK_DONE_MAX_LINES = 20`, `MIN_DATE_ISO = "1900-01-01"`, `ARGON2_OPTIONS = { memoryCost: 19_456, timeCost: 2, parallelism: 1 }`, `BODY_LIMIT_BYTES = 16_384`, `REQUEST_TIMEOUT_MS = 15_000`, `KEEP_ALIVE_TIMEOUT_MS = 65_000`, `POOL_CONNECTION_TIMEOUT_MS = 3_000`, `STATEMENT_TIMEOUT_MS = 5_000`, `IDLE_IN_TRANSACTION_TIMEOUT_MS = 10_000`, `RETRY_AFTER_SECONDS = 10`, `MAX_EVENT_LOOP_DELAY_MS = 1_000`, `MAX_EVENT_LOOP_UTILIZATION = 0.98`, `CLEANUP_INTERVAL_MS = 600_000`, `MIGRATION_LOCK_KEY = 4_242_001` y `CLEANUP_LOCK_KEY = 4_242_002`. Los plazos de los enlaces, las sesiones, los bloqueos y los emails van como literales `interval` en el SQL de cada DAO.
  - **`server/src/constants/emails.constant.ts`**: `EMAIL_LINK_PLACEHOLDER = "[enlace]"`, `CONFIRM_LINK_PATH = "/#/confirmar-email/"`, `RESET_LINK_PATH = "/#/contrasena-nueva/"`, y `CONFIRMATION_EMAIL` y `PASSWORD_RESET_EMAIL` con `subject` y `text` copiados tal cual de "Textos de la interfaz" de la spec, con `[enlace]` donde va el enlace:
    - confirmación: asunto `Confirmá tu email de Guantera`, texto `Hola. Tocá este enlace para confirmar tu email y entrar a Guantera: [enlace]. El enlace sirve una sola vez y vence en 24 horas. Si no creaste una cuenta en Guantera, ignorá este email.`;
    - recuperación: asunto `Recuperá tu contraseña de Guantera`, texto `Hola. Tocá este enlace para crear una contraseña nueva: [enlace]. El enlace sirve una sola vez y vence en 1 hora. Si no pediste una contraseña nueva, ignorá este email: tu contraseña sigue igual.`.
- [x] T020 [P] Crear los tipos del server.
  - **`server/src/types/env.ts`**: `interface Env` con `NODE_ENV: "development" | "production" | "test"`, `PORT: number`, `DATABASE_URL: string`, `DB_POOL_MAX: number`, `APP_URL: string`, `COOKIE_SECURE: boolean`, `TRUST_PROXY_HOPS: number`, `EMAIL_KEY_SECRET: Buffer`, `SMTP_HOST: string`, `SMTP_PORT: number`, `SMTP_SECURE: boolean`, `SMTP_USER: string | null`, `SMTP_PASSWORD: string | null`, `MAIL_FROM: string`, `BACKUP_ENABLED: boolean` y `BACKUP_DIR: string`.
  - **`server/src/types/db.ts`**: `interface Queryable { query<R extends QueryResultRow>(text: string, values?: readonly unknown[]): Promise<QueryResult<R>> }` y `interface TxOutcome<T> { commit: boolean; value: T }`.
  - **`server/src/types/app.ts`**: `ServiceRecord` (`id`, `date`, `km`, `workDone`, `costCents: number | null`), `ServiceRecordData = Omit<ServiceRecord, "id">`, `Vehicle` (`id`, `plate`, `records`), `Me` (`email`, `vehicle: Vehicle | null`), `SessionAccount` (`id: string`, `email: string`), `ActivityEvent` (la unión de los 11 eventos de T018), `ErrorCode = keyof typeof ERROR_STATUS`, `FieldCode = "emailRequired" | "emailInvalid" | "passwordRequired" | "passwordTooShort" | "passwordTooLong"`, `FieldErrors = Partial<Record<"email" | "password", FieldCode>>`, `Failure = { ok: false; code: ErrorCode; fields?: FieldErrors | undefined; email?: string | undefined }` y `Result<T> = { ok: true; value: T } | Failure`.
  - **`server/src/types/fastify.d.ts`**: aumenta `FastifyRequest` con `account: SessionAccount | null` y `sessionToken: string | null`, `FastifyReply` con `setSessionCookie(token: string): void` y `clearSessionCookie(): void`, y `FastifyInstance` con `requireSession: onRequestAsyncHookHandler`.
- [x] T021 [P] Escribir `server/__tests__/configs/env.config.test.ts`, que prueba `loadEnv(source)` con objetos armados en el test (contracts/operations.md "Variables de entorno").
  - Con solo las obligatorias (`DATABASE_URL`, `APP_URL`, `EMAIL_KEY_SECRET`, `SMTP_HOST`, `MAIL_FROM`), los valores por defecto: `NODE_ENV` `production`, `PORT` 4000, `DB_POOL_MAX` 10, `COOKIE_SECURE` `true`, `TRUST_PROXY_HOPS` 2, `SMTP_PORT` 587, `SMTP_SECURE` `false`, `SMTP_USER` y `SMTP_PASSWORD` `null`, `BACKUP_ENABLED` `false`, `BACKUP_DIR` `/backups`.
  - Una variable vacía (`PORT=""`) cuenta como ausente, porque `.env.example` las trae vacías.
  - Si falta cada obligatoria, lanza un `Error` cuyo mensaje nombra esa variable.
  - Rechaza, nombrando la variable: `PORT` `"abc"`, `COOKIE_SECURE` `"si"` (solo `"true"` o `"false"`), `NODE_ENV` `"staging"`, `EMAIL_KEY_SECRET` que en base64 da 31 bytes, y `APP_URL` `"guantera.com"`, `"https://guantera.com/"` o `"https://guantera.com/app"`, porque tiene que ser igual a `new URL(valor).origin`.
  - `EMAIL_KEY_SECRET` se devuelve decodificado como `Buffer`.
- [x] T022 Implementar `server/src/configs/env.config.ts`: `export const loadEnv = (source: NodeJS.ProcessEnv): Env => …` con las reglas de T021, y `export const env: Env = loadEnv(process.env)`. Depende de T020 y T021.
- [x] T023 [P] Escribir `server/__tests__/helpers/token.helper.test.ts` y `server/__tests__/helpers/session_cookie.helper.test.ts` (research R9, R12).
  - **`tokenHelper.createToken()`**: devuelve `{ token, hash }`, con `token` que cumple `^[A-Za-z0-9_-]{43}$` y `hash` un `Buffer` de 32 bytes igual al SHA-256 del token. Dos llamadas dan tokens distintos.
  - **`tokenHelper.hashToken(token)`**: da siempre el mismo `Buffer` para el mismo token.
  - **`sessionCookieHelper.cookieName(secure)`**: `"__Host-guantera"` con `true` y `"guantera"` con `false`.
  - **`sessionCookieHelper.cookieOptions(secure)`**: `{ httpOnly: true, secure, sameSite: "lax", path: "/", maxAge: 34_560_000 }`.
- [x] T024 [P] Implementar `server/src/helpers/token.helper.ts` (`randomBytes(TOKEN_BYTES).toString("base64url")` y `createHash("sha256")`) y `server/src/helpers/session_cookie.helper.ts`. Depende de T019 y T023.
- [x] T025 Implementar `server/src/configs/db.config.ts`, que exporta por defecto `Db` y como nombre `DbUnavailableError` (research R4, R20).
  - `import pg from "pg"`. Parsers: `pg.types.setTypeParser(20, (value) => Number(value))` para `int8`, y `pg.types.setTypeParser(1082, (value) => value)` para que `date` vuelva como `AAAA-MM-DD`.
  - `export class DbUnavailableError extends Error`, con `name = "DbUnavailableError"`.
  - **Pool**: `new pg.Pool({ connectionString: env.DATABASE_URL, max: env.DB_POOL_MAX, connectionTimeoutMillis: POOL_CONNECTION_TIMEOUT_MS, statement_timeout: STATEMENT_TIMEOUT_MS, idle_in_transaction_session_timeout: IDLE_IN_TRANSACTION_TIMEOUT_MS, application_name: "guantera-server" })`, y `pool.on("error", () => undefined)`, así un cliente inactivo que se cae no tira el proceso.
  - **`Db.query(text, values?, client?)`**: usa `client ?? pool`. Si el error es de conexión o de sobrecarga (el mensaje `timeout exceeded when trying to connect`, los códigos `ECONNREFUSED` o `ENOTFOUND`, los de SQLSTATE `57P01`, `57P03`, `57014` y `53300`, o cualquiera que empiece con `08`), lanza `DbUnavailableError`. Si no, relanza el error.
  - **`Db.transaction(fn: (tx: Queryable) => Promise<TxOutcome<T>>): Promise<T>`**:
    1. `pool.connect()`, con los mismos errores convertidos a `DbUnavailableError`;
    2. `client.query("BEGIN")` directo, sin pasar por `Db.query`, para que no se cuente;
    3. `fn({ query: (text, values) => Db.query(text, values, client) })`;
    4. `COMMIT` si `commit` es `true` y `ROLLBACK` si es `false`, también directos;
    5. si `fn` lanza, `ROLLBACK` y relanza. Siempre `client.release()`.
  - **`Db.close()`**: `pool.end()`.
  - Depende de T020 y T022.
- [x] T026 Implementar `server/src/migrations/migrate.ts`, que exporta por defecto `Migrator` con `migrate(directory = path.resolve(process.cwd(), "migrations")): Promise<string[]>` (research R5).
  - Lee los nombres con `readdir` de `node:fs/promises`, se queda con los que cumplen `^[0-9]{4}_[a-z0-9_]+\.sql$` y los ordena.
  - En `Db.transaction`, en este orden:
    1. `SELECT pg_advisory_xact_lock($1)` con `MIGRATION_LOCK_KEY`;
    2. `CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())`;
    3. `SELECT name FROM schema_migrations`;
    4. si hay pendientes, lee todos los archivos con `Promise.all` y `readFile`, y ejecuta **un solo texto** con todos, unidos con `"\n"`;
    5. `INSERT INTO schema_migrations (name) SELECT unnest($1::text[])` con los nombres pendientes.
  - Devuelve los nombres aplicados. Si algo falla, la transacción se deshace y el error sube.
  - Depende de T025.
- [x] T027 Crear la infraestructura de tests del server (research R26).
  - **`server/__tests__/jest.globalSetup.ts`**: `execFileSync("docker", ["compose", "-p", "guantera-test", "-f", "test.docker-compose.yml", "up", "-d", "--wait"], { stdio: "inherit" })`.
  - **`server/__tests__/jest.globalTeardown.ts`**: lo mismo con `down -v`.
  - **`server/__tests__/jest.setupEnv.ts`**: completa `process.env` con `NODE_ENV=test`, `DATABASE_URL=postgres://guantera@127.0.0.1:5433/guantera_test`, `DB_POOL_MAX=5`, `APP_URL=http://localhost:3000`, `COOKIE_SECURE=false`, `TRUST_PROXY_HOPS=1`, `EMAIL_KEY_SECRET` con `randomBytes(32).toString("base64")`, `SMTP_HOST=127.0.0.1`, `SMTP_PORT=1025`, `MAIL_FROM=Guantera <no-responder@guantera.test>`, `BACKUP_ENABLED=false` y `BACKUP_DIR` con un directorio de `mkdtempSync(path.join(os.tmpdir(), "guantera-backups-"))`.
  - **`server/__tests__/jest.setupDb.ts`**: `beforeAll(() => Migrator.migrate())` y `afterAll(() => Db.close())`.
  - **`server/__tests__/__mocks__/db.mock.ts`**:
    - `resetDatabase()`: un solo `TRUNCATE accounts, sessions, vehicles, services, login_guards, email_sends, activity_log RESTART IDENTITY CASCADE`;
    - `countQueries()`: hace `jest.spyOn(Db, "query")` y devuelve `{ count: () => number }`, que cuenta las llamadas desde ese momento;
    - `runSql(text, values?)`: atajo de `Db.query` para preparar datos y mover el tiempo.
  - **`server/__tests__/__mocks__/session.mock.ts`**:
    - `seedAccount({ email, passwordHash = "unused", confirmed = true })` → id de la cuenta;
    - `seedSession(accountId)` → token, guardando `tokenHelper.hashToken(token)` en `sessions`;
    - `sessionCookie(token)` → `"guantera=" + token`;
    - `seedAccountWithSession(email)` → `{ accountId, token, cookie }`;
    - `seedVehicle(accountId, plate)` → id del vehículo;
    - `seedServices(vehicleId, count)`: un solo `INSERT … SELECT … FROM generate_series(1, $2)` con `gen_random_uuid()`.
  - Depende de T010, T024 y T026.
- [x] T028 [P] Escribir `server/__tests__/configs/db.config.test.ts` y `server/__tests__/migrations/migrate.test.ts`.
  - **Db**: `SELECT 9007199254740991::bigint AS n, DATE '2026-03-15' AS d` devuelve `n` como `number` y `d` como el texto `"2026-03-15"`. `transaction` con `commit: false` no deja la fila insertada, con `commit: true` sí, y si `fn` lanza no la deja y relanza el mismo error.
  - **Errores**: una sentencia con error de sintaxis lanza el error original, no `DbUnavailableError`. Un pool aparte apuntado a un puerto cerrado lanza `DbUnavailableError`.
  - **Migrator**: correrlo otra vez devuelve `[]`; `schema_migrations` tiene `0001_init.sql`; las 8 tablas existen en `information_schema.tables`. Con un directorio temporal con `0001_a.sql` válido y `0002_b.sql` inválido, lanza y no queda aplicada ninguna de las dos.
- [x] T029 [P] Escribir `server/__tests__/daos/activity_log.dao.test.ts` y `server/__tests__/daos/session.dao.test.ts`.
  - **`ActivityLogDAO.insert("login_failed", "ana@mail.com", "127.0.0.1")`** guarda una fila con ese evento, email e IP, y `at` cerca de `now()`. Con `email` e `ip` `null` también guarda.
  - **`SessionDAO.touch(tokenHash)`**: con una sesión vigente devuelve `{ accountId, email }` y deja `last_seen_at` en `now()`. Con `last_seen_at = now() - interval '29 days'` vale y se renueva. Con `now() - interval '30 days' - interval '1 minute'` devuelve `null` y no la toca (RN5). Con un hash desconocido, `null`.
- [x] T030 [P] Escribir los tests de los plugins, con `buildApp()` y rutas de prueba agregadas en cada test antes de `app.ready()`: `POST /api/test/echo` con cuerpo `Type.Object({ value: Type.Integer() }, { additionalProperties: false })`, `GET /api/test/me` con `onRequest: [app.requireSession]`, `GET /api/test/boom` que lanza `new Error("boom")`, `GET /api/test/db-down` que lanza `new DbUnavailableError("x")` y `POST /api/test/cookie` que llama a `reply.setSessionCookie("abc")`.
  - **`server/__tests__/plugins/error_handler.plugin.test.ts`**:
    - `Content-Type: text/plain` → `415 { code: "unsupportedMediaType" }`;
    - un campo de más, `value: "1"`, `value: 1.5`, un JSON mal formado, un cuerpo vacío con `application/json` y un cuerpo de 16.385 bytes → `400 { code: "invalidPayload" }`;
    - `GET /api/nada` → `404 { code: "notFound" }`;
    - `boom` → `500 { code: "internal" }` y una fila `error` en `activity_log`;
    - `db-down` → `503 { code: "unavailable" }` con `Retry-After: 10`;
    - las respuestas de 200, 400 y 404 llevan `Cache-Control: no-store`.
  - **`server/__tests__/plugins/origin.plugin.test.ts`**: `POST` con `Origin: http://otro.test` → `403 { code: "forbiddenOrigin" }`; con `Origin: http://localhost:3000` o sin `Origin`, pasa; un `GET` con `Origin` ajeno, pasa.
  - **`server/__tests__/plugins/session.plugin.test.ts`**:
    - sin cookie → `401 { code: "noSession" }`;
    - con un token desconocido o con una sesión de hace 30 días y 1 minuto → `401 { code: "sessionClosed" }`;
    - con una sesión vigente, `200` con el id de la cuenta;
    - sin cookie y con un cuerpo inválido, la respuesta es `401`: la sesión se revisa antes que el cuerpo;
    - `POST /api/test/cookie` responde `Set-Cookie: guantera=abc; Max-Age=34560000; Path=/; HttpOnly; SameSite=Lax`, sin `Secure`.
- [x] T031 Implementar `ActivityLogDAO`, `SessionDAO.touch`, los plugins y `buildApp` (research R2, R9, R15, R18, R20).
  - **`server/src/daos/activity_log.dao.ts`**: `insert(event, email, ip, executor = Db)` con `INSERT INTO activity_log (event, email, ip) VALUES ($1, $2, $3)`.
  - **`server/src/daos/session.dao.ts`**: `touch(tokenHash, executor = Db)` con la sentencia "S" de [data-model.md "Operaciones"](./data-model.md#operaciones), y devuelve `{ accountId, email } | null`.
  - **Los plugins** son funciones `(app) => void` que `buildApp` llama directo, sin `app.register`. Así sus hooks y decoradores valen para todas las rutas sin sumar `fastify-plugin`.
  - **`server/src/plugins/error_handler.plugin.ts`** (`registerErrorHandler`):
    - `app.removeContentTypeParser("text/plain")`, así solo queda JSON;
    - `setErrorHandler`: `error.validation`, o cualquier error con `statusCode` 400 o 413 → `400 invalidPayload`; `FST_ERR_CTP_INVALID_MEDIA_TYPE` → `415 unsupportedMediaType`; `DbUnavailableError` → `503 unavailable` con `Retry-After`; cualquier otro → `500 internal`, con `request.log.error({ err: error, reqId: request.id, method: request.method, route: request.routeOptions.url, statusCode: 500 })` y `ActivityLogDAO.insert("error", null, request.ip)` dentro de un `try` que ignora si la base no responde;
    - `setNotFoundHandler` → `404 { code: "notFound" }`.
  - **`server/src/plugins/origin.plugin.ts`** (`registerOriginCheck`): un hook `onRequest` que, en `POST`, `PUT`, `PATCH` y `DELETE`, responde `403 forbiddenOrigin` si llega `Origin` distinto de `env.APP_URL`.
  - **`server/src/plugins/session.plugin.ts`** (`registerSession`):
    - `decorateRequest("account", null)` y `decorateRequest("sessionToken", null)`;
    - `decorateReply` con `setSessionCookie(token)` y `clearSessionCookie()`, usando `sessionCookieHelper` y `env.COOKIE_SECURE`;
    - `decorate("requireSession", …)`, un hook `onRequest`: sin cookie → `401 noSession`; si `SessionDAO.touch(tokenHelper.hashToken(token))` da `null` → `401 sessionClosed`; si no, completa `request.account` y `request.sessionToken`.
  - **`server/src/app.ts`**: `buildApp()` devuelve, sin llamar a `ready`, `Fastify({ … }).withTypeProvider<TypeBoxTypeProvider>()` con:
    - `logger: { level: env.NODE_ENV === "test" ? "silent" : "warn", redact: ["req.headers.cookie", "res.headers['set-cookie']"] }` y `disableRequestLogging: true`;
    - `trustProxy: env.TRUST_PROXY_HOPS`, `bodyLimit`, `requestTimeout`, `keepAliveTimeout` y `return503OnClosing: true`;
    - `ajv: { customOptions: { removeAdditional: false, coerceTypes: false, useDefaults: false } }`: un campo de más da error en lugar de borrarse, y no se convierten tipos (contracts/api.md "Reglas generales").
    - Después: `app.register(cookie)`; `app.register(underPressure, { maxEventLoopDelay, maxEventLoopUtilization, retryAfter, pressureHandler })`, con un `pressureHandler` que responde `503 { code: "unavailable" }` y `Retry-After`; un hook `onSend` que pone `Cache-Control: no-store` en todo `/api/`; y `registerOriginCheck`, `registerSession` y `registerErrorHandler`.
  - Depende de T024, T025, T029 y T030.
- [x] T032 [P] Escribir `server/__tests__/routes/health.route.test.ts` y `server/__tests__/routes/me.route.test.ts` (contracts/api.md).
  - **Health**: `GET /api/health` → `200 { status: "ok" }` sin sesión y con 1 sentencia. Con `jest.spyOn(Db, "query").mockRejectedValueOnce(new DbUnavailableError("x"))` → `503 { code: "unavailable" }`.
  - **Me**:
    - sin cookie → `401 noSession`;
    - cuenta sin vehículo → `{ email: "ana@mail.com", vehicle: null }` (FR-015);
    - con vehículo y los 3 services del ejemplo de contracts/api.md, cargados en otro orden → `records` ordenado por `id`, con `date` como texto, `costCents: null` conservado y el `\n` de `workDone` intacto;
    - cada record tiene exactamente las claves `costCents`, `date`, `id`, `km` y `workDone`, y `vehicle` las claves `id`, `plate` y `records` (FR-016);
    - la respuesta trae `Set-Cookie` con la misma cookie y `Max-Age=34560000` (R9);
    - **2 sentencias** con 1 service y también con 100 (`seedServices`);
    - con dos cuentas, cada una ve solo lo suyo (CA6).
- [x] T033 Implementar la respuesta de errores, `GET /api/me` y `GET /api/health`, y registrarlas en `buildApp` (research R2, R6).
  - **`server/src/helpers/reply.helper.ts`**: `replyHelper.sendFailure(reply, failure)` responde `ERROR_STATUS[failure.code]` con `{ code, fields?, email? }`, solo con los campos presentes.
  - **`server/src/schemas/me.schema.ts`**: `ServiceRecordSchema`, `VehicleSchema` y `MeSchema` con TypeBox, iguales a los objetos de contracts/api.md. `vehicle` es `Type.Union([VehicleSchema, Type.Null()])`.
  - **`server/src/daos/vehicle.dao.ts`**: `findMe(accountId, executor = Db)` con la sentencia de `GET /api/me` de data-model.md (`LEFT JOIN vehicles` y `json_agg(json_build_object('id', s.id, 'date', s.date, 'km', s.km, 'workDone', s.work_done, 'costCents', s.cost_cents) ORDER BY s.id)`, con `COALESCE(…, '[]'::json)`), y devuelve `Me | null`.
  - **`server/src/services/vehicle.service.ts`**: `getMe(account)` → `{ ok: true, value: me }`, o `sessionClosed` si `findMe` da `null`, porque la cuenta se eliminó entre "S" y la lectura.
  - **`server/src/controllers/me.controller.ts`** (`MeController.getMe`): renueva la cookie con `reply.setSessionCookie(request.sessionToken)` y responde `200`.
  - **`server/src/routes/me.route.ts`**: `GET /me` con `onRequest: [app.requireSession]` y `response: { 200: MeSchema }`.
  - **`server/src/controllers/health.controller.ts`** y **`server/src/routes/health.route.ts`**: `GET /health` corre `Db.query("SELECT 1")` y responde `{ status: "ok" }` con su esquema.
  - **`buildApp`** registra `healthRoutes` y `meRoutes` con `prefix: "/api"`.
  - Depende de T031 y T032.
- [x] T034 Implementar `server/src/server.ts` (research R5, R20).
  - `const app = buildApp()`, `await Migrator.migrate()` y `await app.listen({ host: "0.0.0.0", port: env.PORT })`.
  - Si la migración o `listen` fallan, `app.log.error(error)` y `process.exit(1)`.
  - Con `SIGTERM` y `SIGINT`: `await app.close()`, que deja de aceptar pedidos y espera los que están en curso, y después `await Db.close()`.
  - Las historias suman acá `PasswordService.prepare()` (T070), `Mailer.close()` (T071) y la limpieza (T152).
  - Comprobación: `npm run build` genera `server/dist/server.js`, y ningún `import` de ese archivo empieza con `@/`.

### Client

- [x] T035 [P] Actualizar `client/__tests__/constants/texts.test.ts` con las tablas de [contracts/ui.md "Textos"](./contracts/ui.md#textos).
  - Cada clave nueva de "Mensajes", "Esperas" y "Títulos, campos, botones y enlaces" tiene el texto exacto.
  - `saving`, `signingIn`, `creatingAccount`, `sending`, `deleting` y `loading` terminan en "…" (U+2026).
  - Funciones: `confirmSent("ana@mail.com")`, `confirmPending("ana@mail.com")` y `confirmResent("ana@mail.com")` dan los textos de la tabla con ese email, y `signedInAs("ana@mail.com")` → `"Entraste como ana@mail.com"`.
  - `"storageNotice" in texts` y `"storageError" in texts` son `false`.
  - Los textos de v1 que siguen no cambian.
- [x] T036 Editar `client/src/constants/texts.ts`: agregar todas las claves de contracts/ui.md, con las funciones `confirmSent`, `confirmPending`, `confirmResent` y `signedInAs`, y sacar `storageNotice` y `storageError` (FR-022). Depende de T035.
- [x] T037 [P] Editar `client/src/constants/vars.ts`: sacar `STORAGE_KEY` (CL10) y agregar `API_BASE_PATH = "/api"`, `API_TIMEOUT_MS = 15_000`, `EMAIL_MAX_LENGTH = 254`, `PASSWORD_MIN_GRAPHEMES = 8`, `PASSWORD_MAX_GRAPHEMES = 64` y `PDF_PRELOAD_FALLBACK_MS = 1_000`.
- [x] T038 [P] Editar los tipos del client.
  - **`client/src/types/app.ts`**:
    - se saca `StoredData`;
    - `interface Vehicle { id: number; plate: string; records: ServiceRecord[] }` e `interface Me { email: string; vehicle: Vehicle | null }`;
    - `FieldErrorKey` suma `"emailRequired" | "emailInvalid" | "passwordRequired" | "passwordTooShort" | "passwordTooLong"`;
    - `type NoticeKey = "sessionClosed" | "passwordReset" | "accountDeleted" | "serviceDeletedElsewhere" | "vehicleDeletedElsewhere"`;
    - `interface RouteState { notice?: NoticeKey | undefined; email?: string | undefined; confirm?: "sent" | "pending" | undefined }`.
  - **`client/src/types/api.ts`** (nuevo):
    - `ApiErrorCode`, con los 19 códigos de contracts/api.md;
    - `interface ApiErrorBody { code: ApiErrorCode; fields?: Partial<Record<"email" | "password", FieldErrorKey>> | undefined; email?: string | undefined }`;
    - `type ApiResult<T> = { ok: true; status: number; data: T } | { ok: false; kind: "network" } | { ok: false; kind: "http"; status: number; body: ApiErrorBody }`;
    - `type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE"`.
  - **`client/src/types/states.ts`**: `DownloadStatus` suma `"error"`, y `type SessionStatus = "loading" | "loadError" | "signedOut" | "signedIn"`.
  - **`client/src/types/contexts.ts`**:
    - `type ActionFailure = "network" | "sessionClosed" | "vehicleNotFound" | "serviceNotFound"`;
    - `type ActionResult = { ok: true } | { ok: false; reason: ActionFailure }`;
    - `type LatestResult = { ok: true; vehicle: Vehicle } | { ok: false; reason: "network" | "sessionClosed" | "vehicleNotFound" }`;
    - `interface GuanteraContext` con `status: SessionStatus`, `email: string | null`, `vehicle: Vehicle | null`, `signOutNotice: NoticeKey | null`, `reload(): Promise<void>`, `endSession(notice: NoticeKey | null): void`, `registerPlate(plate)`, `updatePlate(plate)`, `deleteVehicle()`, `addRecord(requestId, record)`, `updateRecord(id, record)` y `deleteRecord(id)`, todas `Promise<ActionResult>`, y `fetchLatest(): Promise<LatestResult>`.
  - **`client/src/types/props.ts`**: `ActionProps` suma `pending?: boolean | undefined` y `pendingLabel?: string | undefined`; `ConfirmDialogProps` suma `pending?: boolean | undefined`; `TextFieldProps` suma `type?: "text" | "email" | undefined`.
- [x] T039 [P] Escribir `client/__tests__/services/apiService.test.ts`, con `fetch` reemplazado en `globalThis` por un `jest.fn()` en cada test, que devuelve objetos con `status`, `headers.get` y `json` (contracts/api.md, research R25).
  - `ApiService.request("GET", "/me")` llama a `fetch("/api/me", …)` con `method: "GET"`, `credentials: "same-origin"`, `cache: "no-store"`, sin `Content-Type`, sin `body` y con un `signal`. `AbortSignal.timeout` se llama con 15000 (espía).
  - Con cuerpo: `Content-Type: application/json` y `body` igual a `JSON.stringify(cuerpo)`.
  - `200` con JSON → `{ ok: true, status: 200, data }`. `204` y `202` sin JSON → `{ ok: true, status, data: null }`, sin llamar a `json`.
  - `401 { code: "sessionClosed" }` → `{ ok: false, kind: "http", status: 401, body: { code: "sessionClosed" } }`. Se conservan `fields` en `400 invalidFields` y `email` en `403 emailNotConfirmed`.
  - `500`, `503` (también `emailUnavailable`), un `fetch` que rechaza con `TypeError`, un `AbortError` o un `TimeoutError`, y un `4xx` sin JSON → `{ ok: false, kind: "network" }` (FR-018, FR-023).
  - Si jsdom no trae `AbortSignal.timeout`, se agrega en `client/__tests__/jest.polyfills.ts` con un `AbortController` y `setTimeout`.
- [x] T040 Implementar `client/src/services/apiService.ts`, que exporta por defecto `ApiService` con `request<T>(method, path, body?)` según T039. Es el único archivo del client que usa `fetch` (T014). Depende de T037, T038 y T039.
- [x] T041 [P] Escribir `client/__tests__/services/vehicleService.test.ts`, con `jest.mock("@/services/apiService")`. Cada método llama a `ApiService.request` así y devuelve su resultado sin cambios:
  - `getMe()` → `("GET", "/me")`;
  - `registerPlate("AB 123 CD")` → `("POST", "/vehicles", { plate: "AB 123 CD" })`;
  - `updatePlate(42, "AC 456 DE")` → `("PATCH", "/vehicles/42", { plate: "AC 456 DE" })`;
  - `deleteVehicle(42)` → `("DELETE", "/vehicles/42")`;
  - `addRecord(42, requestId, data)` → `("POST", "/vehicles/42/services", { requestId, ...data })`;
  - `updateRecord(42, 7, data)` → `("PUT", "/vehicles/42/services/7", data)`;
  - `deleteRecord(42, 7)` → `("DELETE", "/vehicles/42/services/7")`.
- [x] T042 Implementar `client/src/services/vehicleService.ts`, que exporta por defecto `VehicleService` según T041. Depende de T040 y T041.
- [x] T043 [P] Reemplazar los mocks de almacenamiento.
  - **Crear `client/__tests__/__mocks__/vehicle.mock.ts`**, con fábricas que devuelven un objeto nuevo en cada llamada:
    - `createMockVehicle()`: `{ id: 42, plate: "AB 123 CD", records }` con los tres records del mock de v1;
    - `createMockEmptyVehicle()`: `{ id: 42, plate: "AB 123 CD", records: [] }`;
    - `createMockMe(vehicle: Vehicle | null = createMockVehicle())`: `{ email: "ana@mail.com", vehicle }`;
    - `apiOk(data, status = 200)`, `apiHttpError(status, body)` y `apiNetworkError()`, que arman `ApiResult`;
    - `deferred<T>()`, que devuelve `{ promise, resolve }` para probar las esperas.
  - **Borrar** `client/__tests__/__mocks__/storedData.mock.ts`, `client/src/services/storageService.ts` y `client/__tests__/services/storageService.test.ts` (CL10, research R23).
- [x] T044 [P] Actualizar `client/__tests__/components/Action.test.tsx` (FR-025, contracts/ui.md "Botones con espera").
  - Con `pending` y `pendingLabel="Guardando…"`: el texto visible es "Guardando…", tiene `aria-disabled="true"` y un clic no llama a `onClick`.
  - Un `Action type="submit"` con `pending`, dentro de un `<form>` con `onSubmit` espiado: ni el clic ni Enter en un campo del formulario lo envían.
  - Hay una región `aria-live="polite"` desde el primer render: vacía sin `pending` y con `pendingLabel` con `pending`.
  - Sin `pending`, todo sigue como en v1. Pasa axe con y sin `pending`.
- [x] T045 Implementar `pending` y `pendingLabel` en `client/src/components/Action/Action.tsx`.
  - Devuelve un fragmento: el `<button>` y, al lado, `<span className="visually-hidden" aria-live="polite">{pending ? pendingLabel : ""}</span>`.
  - Con `pending`, el texto del botón es `pendingLabel` y lleva `aria-disabled="true"`. No se usa `disabled`, para no perder el foco (R14 de v1).
  - `handleClick` hace `event.preventDefault()` y no llama a `onClick` si `ariaDisabled` o `pending`. Así un submit con espera tampoco envía el formulario.
  - Depende de T038 y T044.
- [x] T046 [P] Actualizar `client/__tests__/components/ConfirmDialog.test.tsx`: con `pending`, el botón Eliminar dice "Eliminando…" y tiene `aria-disabled="true"`, y ni otro clic en Eliminar, ni Cancelar, ni el evento `cancel` (Esc) llaman a `onConfirm` u `onCancel`. Pasa axe.
- [x] T047 Implementar `pending` en `client/src/components/ConfirmDialog/ConfirmDialog.tsx`: el `Action` de confirmar recibe `pending` y `pendingLabel={texts.deleting}`, Cancelar recibe `ariaDisabled={pending}`, y `onCancel` del `<dialog>` hace `preventDefault()` y no llama a `onCancel` mientras `pending`. Depende de T036, T045 y T046.
- [x] T048 [P] Reescribir `client/__tests__/contexts/GuanteraProvider.test.tsx`, con `jest.mock("@/services/vehicleService")` y un componente de prueba que muestra el contexto (contracts/ui.md "Al abrir Guantera", research R23 y R25).
  - **Al montar**: `status` es `"loading"`, y llama a `getMe` una vez.
    - `200` → `"signedIn"`, con `email` y `vehicle`;
    - `401 noSession` → `"signedOut"` y `signOutNotice` `null`;
    - `401 sessionClosed` → `"signedOut"` y `signOutNotice` `"sessionClosed"` (CL8);
    - sin conexión → `"loadError"`, y `reload()` vuelve a `"loading"` y después a `"signedIn"` (CL27).
  - **Acciones**, cada una llamada con `vehicle.id`:
    - `registerPlate` → `{ ok: true }` y `vehicle` con `{ id, plate }` de la respuesta y `records: []`; si el `id` es el mismo que el actual, conserva los records;
    - `updatePlate` cambia solo `plate`; `deleteVehicle` deja `vehicle` en `null`;
    - `addRecord("req-1", data)` agrega el `ServiceRecord` devuelto; si el server devuelve un `id` que ya está (una repetición), no lo duplica;
    - `updateRecord` lo reemplaza por `id` y `deleteRecord` lo saca.
  - **Fallas**:
    - sin conexión, `5xx` u otro `4xx` (por ejemplo `invalidPayload`) → `{ ok: false, reason: "network" }` y el estado no cambia;
    - `401 sessionClosed` en cualquier acción → `reason: "sessionClosed"`, `status` `"signedOut"`, `signOutNotice` `"sessionClosed"`, y `email` y `vehicle` en `null`. Con `401 noSession`, lo mismo con `signOutNotice` `null`;
    - `404 vehicleNotFound` → `reason: "vehicleNotFound"` y `vehicle` en `null`;
    - `404 serviceNotFound` en `updateRecord` → `reason: "serviceNotFound"`, y el service sale del estado;
    - con `vehicle` en `null`, cualquier acción salvo `registerPlate` devuelve `vehicleNotFound` sin llamar a la API.
  - **`fetchLatest()`**: con el mismo vehículo, `{ ok: true, vehicle }` con los records nuevos, **sin cambiar** `vehicle` del estado (research R24). Con `vehicle: null` o con otro `id` → `reason: "vehicleNotFound"` y `vehicle` en `null`. `sessionClosed` cierra la sesión como las acciones.
  - **`endSession("accountDeleted")`** → `"signedOut"`, `signOutNotice` `"accountDeleted"`, y `email` y `vehicle` en `null`.
  - `useGuanteraContext` fuera del Provider lanza un error.
- [x] T049 Reescribir `client/src/contexts/GuanteraContext/GuanteraProvider.tsx` y adaptar `client/src/router/RootRoute.tsx` y `client/src/router/VehicleRoute.tsx`.
  - **Estado**: `status`, `email`, `vehicle` y `signOutNotice`. Un `useEffect` al montar llama a `reload()`.
  - **Resultados**: una función interna convierte cada `ApiResult` en `ActionResult` según T048, y los cambios usan la forma funcional de `setState`, así dos respuestas seguidas no se pisan.
  - Se sacan el evento `storage` y todo lo de `StorageService`.
  - **`RootRoute`**: `vehicle ? <HomePage /> : <PlatePage />`. **`VehicleRoute`**: `vehicle ? <Outlet /> : <Navigate to="/" replace />`.
  - Depende de T042, T043 y T048.
- [x] T050 [P] Cambiar el parámetro de `buildLogbookContent` en `client/src/helpers/buildLogbookContent.ts` de `StoredData` a `Pick<Vehicle, "plate" | "records">`, y en `client/__tests__/helpers/buildLogbookContent.test.ts` usar `createMockVehicle()`. El contenido de la libreta no cambia ([contracts/libreta-pdf.md de v1](../001-libreta-services/contracts/libreta-pdf.md)).
- [x] T051 [P] Escribir `client/__tests__/helpers/createRequestId.test.ts` (research R8).
  - Cumple `^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$`, y dos llamadas dan valores distintos.
  - Con `jest.spyOn(crypto, "getRandomValues")` que llena todo con `0x00` → `"00000000-0000-4000-8000-000000000000"`; con `0xff` → `"ffffffff-ffff-4fff-bfff-ffffffffffff"`.
  - No usa `crypto.randomUUID`, que no existe fuera de HTTPS. Si jsdom no trae `crypto.getRandomValues`, se agrega en `client/__tests__/jest.polyfills.ts` con `webcrypto` de `node:crypto`.
- [x] T052 [P] Implementar `client/src/helpers/createRequestId.ts`: `createRequestId(): string` con 16 bytes de `crypto.getRandomValues`, el byte 6 como `(b & 0x0f) | 0x40` y el byte 8 como `(b & 0x3f) | 0x80`, en hexadecimal en minúsculas con el formato 8-4-4-4-12. Depende de T051.
- [x] T053 [P] Actualizar `client/__tests__/pages/PlatePage.test.tsx` y `client/__tests__/pages/EditPlatePage.test.tsx`, con `GuanteraProvider` y `VehicleService` mockeado (contracts/ui.md "P3 Formulario de service y P4 Corregir patente").
  - **P1**: con `getMe` sin vehículo, una patente válida llama a `registerPlate("AB 123 CD")`. Mientras la respuesta no llega (`deferred`), Guardar dice "Guardando…" y tiene `aria-disabled`, y otro toque no la vuelve a llamar (FR-025). Sin conexión: `saveError` en `role="alert"` y la patente sigue escrita (FR-018). Las validaciones de v1 no cambian.
  - **P4**: `updatePlate` con el mismo comportamiento de espera; `ok` vuelve atrás; sin conexión, `saveError` y lo escrito queda; `vehicleNotFound` va a `/`.
  - Pasan axe, también con el botón en espera.
- [x] T054 [P] Actualizar `client/__tests__/pages/ServiceRecordFormPage.test.tsx`.
  - **Cargar**: guarda con `addRecord(requestId, data)`. Si el primer intento falla sin conexión y el segundo anda, los dos usan el **mismo** `requestId`; otro formulario nuevo usa otro (research R8). Con "Guardando…", dos toques seguidos llaman una sola vez (CL32).
  - **Sin conexión**: `saveError` en `role="alert"` y los cuatro campos conservan lo escrito (CA18, CL6).
  - **Editar**: usa `updateRecord(id, data)` con el service del estado. `vehicleNotFound` o `serviceNotFound` van a `/`; US6 suma sus mensajes (T136).
  - `sessionClosed` no muestra nada en la página: el Provider cierra la sesión.
  - Los tests de validación de v1 siguen. Pasa axe.
- [x] T055 [P] Actualizar `client/__tests__/pages/HomePage.test.tsx`, con `jest.mock("@/services/logbookPdfService")`, `jest.mock("@/services/downloadService")` y `VehicleService` mockeado.
  - **Sin aviso**: no aparece "Tus datos se guardan solo en este dispositivo…".
  - **Descargar**: llama a `getMe` otra vez (una al montar y otra al descargar) y arma la libreta con los records de **esa** respuesta, aunque traiga un service que la lista no tiene. La lista no cambia (RN7, research R24).
  - **Espera**: mientras `getMe` no responde, "Armando la libreta…" en el `role="status"` y el botón con `aria-disabled`.
  - **Sin conexión al descargar**: `downloadError` en la misma región `role="status"`, no se llama a `DownloadService.downloadFile`, y el botón queda sin `aria-disabled` (CL33). Lo mismo si `renderLogbookPdf` lanza.
  - **Sin services**: sigue mostrando `emptyList`, como en v1.
  - **Eliminar un service**: en la confirmación, el botón dice "Eliminando…" mientras espera. `ok` lo saca de la lista. Sin conexión, el diálogo se cierra y aparece `saveError` en el `role="alert"`.
  - **Eliminar el vehículo**: lo mismo, y con `ok` la cuenta queda sin vehículo.
  - Pasa axe.
- [x] T056 [P] Actualizar `client/__tests__/router/GuanteraRouter.test.tsx` y `client/__tests__/router/VehicleRoute.test.tsx` para el Provider nuevo, con `getMe` mockeado: sin vehículo, `/` muestra P1; con vehículo, P2; `/cualquier-cosa` va a `/`; y registrar la patente en P1 pasa a P2 en la misma ruta. `VehicleRoute` muestra la ruta protegida solo con vehículo.
- [x] T057 Adaptar `client/src/pages/PlatePage/PlatePage.tsx` y `client/src/pages/EditPlatePage/EditPlatePage.tsx` (FR-018, FR-025).
  - `handleSubmit` es `async` y el formulario usa `onSubmit={(event) => { void handleSubmit(event); }}`.
  - **Espera**: un `pendingRef` y un estado `pending`, los dos activados antes del primer `await`. Si `pendingRef.current` ya es `true`, no hace nada. Guardar recibe `pending` y `pendingLabel={texts.saving}`.
  - **Resultados**: `network` → `texts.saveError` en el `role="alert"`; en P4, `ok` → `goBack()` y `vehicleNotFound` → `goHome()`. `sessionClosed` no muestra nada.
  - Depende de T047, T049 y T053.
- [x] T058 Adaptar `client/src/pages/ServiceRecordFormPage/ServiceRecordFormPage.tsx`.
  - `const [requestId] = useState(() => createRequestId())`, que vale para todos los intentos de ese formulario.
  - El record a editar sale de `vehicle?.records`.
  - La espera, los resultados y `saveError` son como en T057. `vehicleNotFound` y `serviceNotFound` → `goHome()`.
  - Editar un `id` que no está sigue en `<Navigate to="/" replace />` hasta T110.
  - Depende de T052, T054 y T057.
- [x] T059 Adaptar `client/src/pages/HomePage/HomePage.tsx` (FR-018, research R24).
  - Usa `vehicle` del contexto, y se saca el `<p>` de `storageNotice`. Sacar el `import` estático de `LogbookPdfService`.
  - **Descargar**:
    1. con `buildingRef`, como en v1, y `flushSync` a `"building"`;
    2. `const latest = await fetchLatest()`. `network` → `"error"`; `sessionClosed` y `vehicleNotFound` → termina sin mensaje (US6 suma el de RN7 en T138);
    3. sin records → `"empty"`;
    4. la espera de un cuadro de v1, y `const { default: LogbookPdfService } = await import("@/services/logbookPdfService")`;
    5. arma y descarga con `latest.vehicle`. Si el `import` o el armado fallan → `"error"`. Al terminar, `"idle"` y `buildingRef` en `false`.
  - El `role="status"` muestra `building`, `emptyList` o `downloadError` según el estado.
  - **Precarga** (research R24): un `useEffect` que hace `void import("@/services/logbookPdfService").catch(() => undefined)` con `requestIdleCallback`, o con `setTimeout(…, PDF_PRELOAD_FALLBACK_MS)` si no existe, y lo cancela al desmontar.
  - **Eliminar**: un estado `deleting` que pasa a `ConfirmDialog` como `pending`. `network` cierra el diálogo y muestra `texts.saveError`.
  - Depende de T047, T049, T050 y T055.

**Checkpoint**: en `server/`, `npm run lint`, `npm run type-check` y `npm test` pasan, y `GET /api/me` responde. En `client/`, lo mismo, con la API mockeada. Las historias ya pueden empezar.

---

## Fase 3: User Story 1 - Crear una cuenta y confirmar el email (Priority: P1) 🎯 MVP

**Goal**: el dueño crea la cuenta, le llega el email de confirmación, toca el enlace, entra y Guantera le pide la patente con "Entraste como [email]". Sin sesión solo se ve Iniciá sesión, y ahí se puede entrar con RN3.

**Independent Test**: desde un navegador sin sesión, hacer los escenarios 1 a 14 de la User Story 1 con Mailpit, y además iniciar sesión con la cuenta ya confirmada. Es V1 en quickstart.md.

### Tests for User Story 1 ⚠️

> Escribirlos primero y comprobar que fallan.

- [x] T060 [P] [US1] Escribir `server/__tests__/helpers/email.helper.test.ts` con la tabla de `email` de [data-model.md "Validación en el server"](./data-model.md#validación-en-el-server) (RN1, CL1).
  - `emailHelper.validateEmail(raw)` → `{ ok: true, value }` o `{ ok: false, code }`.
  - `""` y `"   "` → `emailRequired`.
  - `"ana@mail"`, `"ana mail.com"`, `"ana@@mail.com"` y uno de 255 caracteres → `emailInvalid`.
  - `"ana@mail.com"`, `"Ana@Mail.com"` y `" ana@mail.com "` → `"ana@mail.com"`. Uno de 254 caracteres se acepta.
- [x] T061 [P] [US1] Escribir `server/__tests__/helpers/password.helper.test.ts` con la tabla de `password` de data-model.md (RN2, CL19, research R10).
  - `passwordHelper.validateNewPassword(raw)`: `""` → `passwordRequired`; `"auto123"` → `passwordTooShort`; 65 grafemas → `passwordTooLong`; se aceptan `"auto1234"`, `"Auto1234"`, `"ñandú123"`, 64 grafemas, `"  auto1234  "` (sin recortar) y `"€".repeat(8)`.
  - Los grafemas: `"👨‍👩‍👧".repeat(8)` son 8 y se acepta. `"ñandú123"` (en NFD) se acepta y vuelve en NFC, igual a `"ñandú123"`.
  - `passwordHelper.validateCurrentPassword(raw)`: solo `""` → `passwordRequired`; `"auto123"` se acepta.
- [x] T062 [P] [US1] Escribir `server/__tests__/helpers/email_key.helper.test.ts`: `emailKeyHelper.compute("ana@mail.com", secret)` da un `Buffer` de 32 bytes igual a `HMAC-SHA256(secret, "ana@mail.com")`; el mismo email da la misma clave; otro email u otro secreto dan otra (research R11).
- [x] T063 [P] [US1] Escribir `server/__tests__/services/password.service.test.ts` (research R10): `hash("auto1234")` empieza con `$argon2id$v=19$m=19456,t=2,p=1$`; `verify(hash, "auto1234")` es `true` y con `"Auto1234"` es `false`; `verifyAgainstDummy("auto1234")` es `false` después de `prepare()`.
- [x] T064 [P] [US1] Escribir `server/__tests__/services/mail.service.test.ts`, con `jest.spyOn(Mailer, "send").mockResolvedValue(undefined)` (research R14).
  - `MailService.sendConfirmationEmail("ana@mail.com", token)` llama a `Mailer.send` con exactamente `{ from: env.MAIL_FROM, to: "ana@mail.com", subject: "Confirmá tu email de Guantera", text }`, donde `text` es el texto de T019 con `http://localhost:3000/#/confirmar-email/<token>` en lugar de `[enlace]`. No hay `html`.
  - Si `Mailer.send` rechaza, el error sube.
- [x] T065 [P] [US1] Escribir `server/__tests__/routes/account.route.test.ts`, con `MailService.sendConfirmationEmail` mockeado (contracts/api.md "Cuenta", RN10, RN12).
  - **`POST /api/accounts`**:
    - `{ email: " Ana@Mail.com ", password: "auto1234" }` → `201 { email: "ana@mail.com" }`, sin `Set-Cookie`. La fila queda sin confirmar, con `link_purpose` `confirm`, `link_expires_at - created_at = interval '24 hours'` y un hash argon2id. El mail se mandó una vez a `ana@mail.com` con un token cuyo SHA-256 es `link_token_hash`. Hay una entrada `account_created` con email e IP (CA2).
    - `400 invalidFields` con `fields` `{ email: "emailRequired", password: "passwordRequired" }` con los dos vacíos, `{ email: "emailInvalid", password: "passwordTooShort" }` con `"ana@mail"` y `"auto123"`, y `{ password: "passwordTooLong" }` con 65 grafemas. Con 64, `201` (FR-001, RN2).
    - Con una cuenta confirmada `ana@mail.com`, crear con `"Ana@Mail.com"` → `409 emailTaken`, sin email y sin cambios en la fila (CA4).
    - **Reemplazo** (CL13): crear dos veces el mismo email sin confirmar, con otra contraseña. La fila es la misma, con otro hash, otro `link_token_hash` y `created_at` nuevo, y el token anterior ya no confirma (`410`).
    - **RN12**: con un envío de hace menos de un minuto en `email_sends` para ese email → `429 emailRateLimited`, sin email y sin fila en `accounts`. Con 5 envíos en los últimos 60 minutos (`UPDATE email_sends SET sent_at = …`) → `429`; con el más viejo a 61 minutos → `201`.
    - **SMTP caído**: si el mock rechaza → `503 emailUnavailable`. La reserva se devolvió (no hay fila en `email_sends`), hay una entrada `email_failed`, y crear de nuevo enseguida da `201`.
    - Un campo de más, o `email` que no es texto → `400 invalidPayload`.
    - **3 sentencias**, y 4 si falla el SMTP.
  - **`POST /api/accounts/confirmation-emails`**:
    - con una cuenta sin confirmar, después de mover su envío a hace 2 minutos → `202 { email }`, enlace nuevo, el token anterior da `410`, se manda el email y hay una entrada `confirmation_link_requested`;
    - sin cuenta, o con una cuenta confirmada → `202 { email }`, sin email y sin tocar `email_sends`;
    - enseguida después de crear la cuenta → `429 emailRateLimited`, y el enlace anterior sigue sirviendo (escenario 14);
    - **3 pedidos a la vez** con `Promise.all` → exactamente un `202`, dos `429` y un solo email (research R26);
    - SMTP caído → `503 emailUnavailable` y la reserva devuelta;
    - 3 sentencias (+1).
  - **`POST /api/accounts/confirmations`**:
    - token válido → `200 { email }` y `Set-Cookie`. La cuenta queda confirmada y sin enlace, hay una sesión nueva y una entrada `account_confirmed`. `GET /api/me` con esa cookie → `{ email: "ana@mail.com", vehicle: null }` (CA2);
    - el mismo token otra vez, uno vencido (`link_expires_at = now() - interval '1 minute'`, escenario 11), uno reemplazado o uno de una cuenta borrada → `410 linkExpired` (RN10, CL16, CL29);
    - con `link_expires_at = now() + interval '1 second'`, todavía `200`;
    - `{ token: "abc" }` → `400 invalidPayload`;
    - con la cookie de otra cuenta en el pedido, la respuesta pone la cookie nueva, que entra a la cuenta confirmada (CL15);
    - 1 sentencia.
- [x] T066 [P] [US1] Escribir `server/__tests__/routes/session.route.test.ts`, con una cuenta confirmada creada con `PasswordService.hash("auto1234")` (contracts/api.md "Sesión", RN3).
  - **Correcto**: `{ email: " Ana@Mail.com ", password: "auto1234" }` → `200 { email: "ana@mail.com" }` con `Set-Cookie` (`HttpOnly`, `SameSite=Lax`, `Path=/`, `Max-Age=34560000`), una sesión nueva, ninguna fila en `login_guards` y una entrada `login_succeeded` con IP.
  - **Incorrecto**: otra contraseña, o un email sin cuenta → `401 invalidCredentials`. Con el email sin cuenta, se llamó a `PasswordService.verifyAgainstDummy` (CA7, research R10).
  - **Sin confirmar**: con la contraseña correcta → `403 { code: "emailNotConfirmed", email: "ana@mail.com" }`, sin sesión y sin fila en `login_guards`. Con la incorrecta → `401` (RN10).
  - **Campos**: email vacío → `emailRequired`; `"ana@mail"` → `emailInvalid`; contraseña vacía → `passwordRequired`. `"auto123"` no da error de campo: da `401`.
  - **Bloqueo** (CA8):
    - 5 intentos fallidos dan `401`; los primeros cuatro registran `login_failed` y el quinto `login_locked`;
    - el sexto, con la contraseña correcta → `429 tooManyAttempts`, y `failed_count` y `locked_until` no cambian (no se alarga);
    - con `UPDATE login_guards SET locked_until = now() - interval '1 second'` (las 10:16), la contraseña correcta → `200` y la fila se borra.
  - 4 fallidos y uno correcto → `200`; después, otros 4 fallidos todavía dan `401`, porque el contador volvió a 0.
  - **CL18**: con un email sin cuenta, el sexto intento da `429`.
  - **Concurrencia**: 10 intentos fallidos a la vez → cinco `401` y cinco `429`, y `verify` más `verifyAgainstDummy` se llamaron 5 veces en total (research R11).
  - **Sesiones abiertas**: con la cuenta bloqueada, una cookie de antes sigue entrando a `GET /api/me`.
  - **2 sentencias** con éxito o con contraseña incorrecta, y 1 con la cuenta bloqueada.

### Implementation for User Story 1

- [x] T067 [P] [US1] Implementar `server/src/helpers/email.helper.ts`: `emailHelper.normalizeEmail(raw)` (`trim()` y `toLowerCase()`) y `emailHelper.validateEmail(raw)`, con la forma `^[^\s@]+@[^\s@]+\.[^\s@]+$` y hasta `EMAIL_MAX_LENGTH` caracteres sobre el email ya normalizado. Depende de T060.
- [x] T068 [P] [US1] Implementar `server/src/helpers/password.helper.ts`: `normalizePassword(raw)` (`normalize("NFC")`, sin recortar), `countGraphemes(value)` con un `Intl.Segmenter` de `granularity: "grapheme"` creado una vez en el archivo, `validateNewPassword(raw)` y `validateCurrentPassword(raw)`. Las dos validaciones devuelven la contraseña en NFC. Depende de T061.
- [x] T069 [P] [US1] Implementar `server/src/helpers/email_key.helper.ts`: `emailKeyHelper.compute(email, secret)` con `createHmac("sha256", secret).update(email).digest()`. Depende de T062.
- [x] T070 [US1] Implementar `server/src/services/password.service.ts` con `@node-rs/argon2` (argon2id es su algoritmo por defecto) y `ARGON2_OPTIONS`: `hash(password)`, `verify(hash, password)`, `prepare()`, que calcula una vez el hash falso de una contraseña aleatoria, y `verifyAgainstDummy(password)`, que verifica contra ese hash y devuelve `false`. Sumar `await PasswordService.prepare()` en `server/src/server.ts`, antes de `listen`. Depende de T063.
- [x] T071 [US1] Implementar `server/src/configs/mailer.config.ts` y `server/src/services/mail.service.ts` (research R14).
  - **`Mailer`** (export por defecto): `send(message)` crea el transporte la primera vez con `nodemailer.createTransport({ pool: true, maxConnections: 2, host: env.SMTP_HOST, port: env.SMTP_PORT, secure: env.SMTP_SECURE, requireTLS: !env.SMTP_SECURE && env.NODE_ENV === "production", auth, connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 20_000 })`, con `auth` solo si hay `SMTP_USER`. `close()` cierra el transporte si existe.
  - **`MailService.sendConfirmationEmail(to, token)`**: arma el enlace `env.APP_URL + CONFIRM_LINK_PATH + token`, reemplaza `EMAIL_LINK_PLACEHOLDER` en el texto de `CONFIRMATION_EMAIL` y llama a `Mailer.send` como en T064.
  - Sumar `await Mailer.close()` en `server/src/server.ts`, después de `app.close()`.
  - Depende de T019 y T064.
- [x] T072 [P] [US1] Implementar `server/src/daos/email_send.dao.ts` (RN12, research R13).
  - **`reserve(emailKey, executor = Db)`**: la "Reserva de RN12" de data-model.md, con `RETURNING now()::text AS reserved_at`. Devuelve el texto o `null`.
  - **`releaseAfterFailure(emailKey, reservedAt, email, ip, executor = Db)`**: **una** sentencia que devuelve la reserva y registra el fallo:

    ```sql
    WITH u AS (
      UPDATE email_sends SET sent_at = array_remove(sent_at, $2::timestamptz)
      WHERE email_key = $1 AND cardinality(sent_at) > 1
    ), d AS (
      DELETE FROM email_sends
      WHERE email_key = $1 AND cardinality(sent_at) = 1 AND sent_at[1] = $2::timestamptz
    )
    INSERT INTO activity_log (event, email, ip) VALUES ('email_failed', $3, $4)
    ```

    Si la reserva era la única, borra la fila en lugar de dejar un arreglo vacío, que el `CHECK` de T018 no permite.
- [x] T073 [P] [US1] Implementar `server/src/daos/login_guard.dao.ts` (RN3, research R11).
  - **`reserveForLogin(emailKey, email, executor = Db)`**: una sentencia con la "Reserva de RN3" de data-model.md como CTE `g`, y `SELECT g.failed_count, a.id, a.password_hash, a.confirmed_at IS NOT NULL AS confirmed FROM g LEFT JOIN accounts a ON a.email = $2`. Devuelve `{ attempt, accountId, passwordHash, confirmed }`, o `null` si no hubo fila porque la cuenta está bloqueada.
  - **`clear(emailKey, executor = Db)`**: `DELETE FROM login_guards WHERE email_key = $1`.
- [x] T074 [US1] Implementar `server/src/daos/account.dao.ts` y sumar `openAfterLogin` en `server/src/daos/session.dao.ts` (RN10, research R12).
  - **`AccountDAO.createOrReplaceUnconfirmed({ email, passwordHash, linkHash }, executor)`**: `INSERT INTO accounts (email, password_hash, link_purpose, link_token_hash, link_expires_at) VALUES ($1, $2, 'confirm', $3, now() + interval '24 hours') ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, created_at = now(), link_purpose = 'confirm', link_token_hash = EXCLUDED.link_token_hash, link_expires_at = EXCLUDED.link_expires_at WHERE accounts.confirmed_at IS NULL RETURNING id`. Devuelve el id o `null`.
  - **`AccountDAO.renewConfirmLink(email, linkHash, executor)`**: `UPDATE accounts SET link_purpose = 'confirm', link_token_hash = $2, link_expires_at = now() + interval '24 hours' WHERE email = $1 AND confirmed_at IS NULL RETURNING id`.
  - **`AccountDAO.confirm({ linkHash, sessionHash, ip }, executor)`**: una sentencia con CTEs: `a` (el `UPDATE … SET confirmed_at = now()` con los `link_*` en `NULL`, `WHERE link_token_hash = $1 AND link_purpose = 'confirm' AND link_expires_at >= now() RETURNING id, email`), `s` (`INSERT INTO sessions (token_hash, account_id) SELECT $2, id FROM a`) y `l` (`INSERT INTO activity_log (event, email, ip) SELECT 'account_confirmed', email, $3 FROM a`), y al final `SELECT email FROM a`. Devuelve el email o `null`.
  - **`SessionDAO.openAfterLogin({ emailKey, sessionHash, accountId, email, ip }, executor)`**: una sentencia con CTEs que borra la fila de `login_guards`, inserta la sesión e inserta `login_succeeded`.
- [x] T075 [P] [US1] Crear `server/src/schemas/account.schema.ts` y `server/src/schemas/session.schema.ts` con TypeBox, todos los objetos con `additionalProperties: false`.
  - `CredentialsBody`: `{ email: Type.String({ maxLength: 1024 }), password: Type.String({ maxLength: 1024 }) }`. El tope de 1.024 evita calcular el hash de textos gigantes (research R10); las reglas de RN1 y RN2 las aplican los helpers.
  - `EmailBody`: `{ email: Type.String({ maxLength: 1024 }) }`.
  - `TokenBody`: `{ token: Type.String({ pattern: "^[A-Za-z0-9_-]{43}$" }) }`.
  - `EmailResponse`: `{ email: Type.String() }`.
- [x] T076 [US1] Implementar `server/src/services/account.service.ts`, con los pasos de [data-model.md "Cuenta y sesión"](./data-model.md#cuenta-y-sesión) (RN10, RN12).
  - **`createAccount(rawEmail, rawPassword, ip)`**:
    1. valida los dos campos y junta los errores en `fields` → `invalidFields`;
    2. `PasswordService.hash`, `tokenHelper.createToken()` y `emailKeyHelper.compute(email, env.EMAIL_KEY_SECRET)`;
    3. `Db.transaction`: `createOrReplaceUnconfirmed`, y sin fila `commit: false` → `emailTaken`; `EmailSendDAO.reserve`, y sin fila `commit: false` → `emailRateLimited`; `ActivityLogDAO.insert("account_created", email, ip, tx)` y `commit: true`;
    4. después de la transacción, `MailService.sendConfirmationEmail`. Si falla, `EmailSendDAO.releaseAfterFailure` → `emailUnavailable`;
    5. `{ ok: true, value: { email } }`.
  - **`resendConfirmation(rawEmail, ip)`**: valida el email; `renewConfirmLink`, y sin fila → `commit: true` sin enviar y `{ ok: true }`; la reserva, y sin fila → `commit: false` y `emailRateLimited`; `confirmation_link_requested`; después, el envío, con el mismo manejo del fallo.
  - **`confirmEmail(token, ip)`**: `AccountDAO.confirm` con `tokenHelper.hashToken(token)` y el hash de una sesión nueva → `{ email, sessionToken }`, o `linkExpired`.
  - Depende de T067–T075.
- [x] T077 [US1] Implementar `server/src/services/session.service.ts` con `login(rawEmail, rawPassword, ip)` (RN3).
  1. Valida el email y la contraseña con `validateCurrentPassword` → `invalidFields`.
  2. `LoginGuardDAO.reserveForLogin`; `null` → `tooManyAttempts`.
  3. Con cuenta, `PasswordService.verify`; sin cuenta, `verifyAgainstDummy`.
  4. Correcta y confirmada → `SessionDAO.openAfterLogin` → `{ email, sessionToken }`.
  5. Correcta y sin confirmar → `LoginGuardDAO.clear` → `emailNotConfirmed` con `email`.
  6. Incorrecta → `ActivityLogDAO.insert(attempt === MAX_FAILED_ATTEMPTS ? "login_locked" : "login_failed", email, ip)` → `invalidCredentials`.
  - Depende de T068, T070, T073 y T074.
- [x] T078 [US1] Implementar los controllers y las rutas, y registrarlas en `server/src/app.ts`.
  - **`server/src/controllers/account.controller.ts`**: `createAccount` → `201 { email }`; `resendConfirmation` → `202 { email }`; `confirmEmail` → `reply.setSessionCookie(sessionToken)` y `200 { email }`. Las fallas van con `replyHelper.sendFailure`.
  - **`server/src/controllers/session.controller.ts`**: `login` → `setSessionCookie` y `200 { email }`.
  - **`server/src/routes/account.route.ts`**: `POST /accounts`, `POST /accounts/confirmation-emails` y `POST /accounts/confirmations`, con sus esquemas de T075 y `response` por código.
  - **`server/src/routes/session.route.ts`**: `POST /sessions`.
  - La IP es `request.ip`.
  - Depende de T076 y T077. T065 y T066 tienen que pasar.
- [x] T079 [P] [US1] Escribir `client/__tests__/helpers/validateEmail.test.ts` y `client/__tests__/helpers/validatePassword.test.ts` con **las mismas tablas** que T060 y T061 (research R19). `validatePassword(raw, "new")` aplica las tres reglas de RN2 y `validatePassword(raw, "current")` solo `passwordRequired`.
- [x] T080 [P] [US1] Escribir `client/__tests__/components/PasswordField.test.tsx` y sumar casos en `client/__tests__/components/TextField.test.tsx` (FR-009, contracts/ui.md "Campos de email y contraseña").
  - **TextField**: con `type="email"`, el input es `type="email"`; sin `type`, sigue siendo `text`.
  - **PasswordField**:
    - el `<label>` está asociado al input, que empieza con `type="password"`, `autocapitalize="none"`, `autocorrect="off"`, `spellcheck="false"` y el `autocomplete` que se le pasa;
    - el botón "Mostrar" tiene `aria-controls` igual al id del input y no tiene `aria-pressed`. Al tocarlo, el input pasa a `type="text"`, el botón dice "Ocultar", lo escrito sigue y el foco queda en el botón. Otro toque vuelve atrás;
    - pegar con `user.paste("auto 1234")` llama a `onChange` con ese texto, sin recortar (CL20);
    - con `hint` y con `error`, los dos ids están en `aria-describedby` y hay `aria-invalid="true"`;
    - pasa axe.
- [x] T081 [P] [US1] Escribir `client/__tests__/services/accountService.test.ts`, con `ApiService` mockeado: `createAccount(email, password)` → `("POST", "/accounts", { email, password })`; `resendConfirmation(email)` → `("POST", "/accounts/confirmation-emails", { email })`; `confirmEmail(token)` → `("POST", "/accounts/confirmations", { token })`; `login(email, password)` → `("POST", "/sessions", { email, password })`.
- [x] T082 [P] [US1] Escribir `client/__tests__/components/SessionBar.test.tsx`: dentro del Provider con `getMe` mockeado, muestra un `<p>` "Entraste como ana@mail.com" (FR-012). Pasa axe.
- [x] T083 [P] [US1] Escribir `client/__tests__/router/AccountRoute.test.tsx` y `client/__tests__/router/GuestRoute.test.tsx`, con `MemoryRouter`, el Provider y rutas de prueba que muestran "privada", "pública" y `useLocation().state` (contracts/ui.md "Rutas" y "Al abrir Guantera").
  - **AccountRoute**: mientras `getMe` no responde, "Cargando…" en `role="status"`; sin conexión, `loadError` en `role="alert"` y el botón "Reintentar", que vuelve a llamar a `getMe` y después muestra "privada" (CL27); `noSession` → `/iniciar-sesion` sin `state.notice`; `sessionClosed` → `/iniciar-sesion` con `state.notice` `"sessionClosed"` (CL8).
  - **GuestRoute**: con sesión → `/`; sin sesión o con `loadError` → "pública"; mientras carga → "Cargando…".
- [x] T084 [P] [US1] Escribir `client/__tests__/pages/LoginPage.test.tsx` (contracts/ui.md L1, CA1, CA7, CA8).
  - El `<h1>` "Iniciá sesión" tiene el foco. El email es `type="email"` con `autocomplete="username"`, `autocapitalize="none"`, `autocorrect="off"` y `spellcheck="false"`; la contraseña, `autocomplete="current-password"`.
  - Los enlaces "Crear una cuenta" y "Me olvidé la contraseña" son `<a>` hacia `/crear-cuenta` y `/recuperar-contrasena`.
  - **Mensaje de llegada**: `state.notice` `"sessionClosed"` en `role="alert"`; `"passwordReset"` y `"accountDeleted"` en `role="status"`.
  - Con los dos campos vacíos, "Ingresá tu email." e "Ingresá tu contraseña." a la vez, cada uno al lado de su campo, y el foco en el email. `"ana@mail"` → `emailInvalid`. `"auto123"` no se valida: llama a `login`.
  - `" Ana@Mail.com "` → `login("ana@mail.com", …)`.
  - **Resultados**:
    - `200` → `getMe` se llama otra vez y se ve `/`;
    - `invalidCredentials` y `tooManyAttempts` → su texto en `role="alert"`, y la contraseña sigue escrita;
    - `emailNotConfirmed` → `/confirma-tu-email` con `state` `{ email: "ana@mail.com", confirm: "pending" }`;
    - sin conexión → `saveError`.
  - "Entrando…" mientras espera, y dos toques llaman una vez. Pasa axe.
- [x] T085 [P] [US1] Escribir `client/__tests__/pages/SignupPage.test.tsx` (contracts/ui.md L2, CA2–CA4, FR-001, FR-011).
  - El `<h1>` "Creá tu cuenta" tiene el foco. La ayuda "Entre 8 y 64 caracteres." está en el `aria-describedby` de la contraseña, que tiene `autocomplete="new-password"`.
  - El texto de `privacyNotice` está después del botón Crear cuenta en el DOM (`compareDocumentPosition`). El enlace "Ya tengo cuenta" va a `/iniciar-sesion`.
  - **Validación**, antes de llamar a la API y con todos los errores a la vez: vacíos (escenario 6), `"ana@mail"` (escenario 5), `"auto123"` (CA3) y 65 caracteres (escenario 7), y el campo conserva los 65. Con 64, llama a `createAccount`. El foco va al primer campo con error.
  - **Resultados**:
    - `201` → `/confirma-tu-email` con `state` `{ email, confirm: "sent" }`;
    - `emailTaken` → al lado del email, con `aria-invalid` (CA4);
    - `emailRateLimited` → `role="alert"`;
    - `invalidFields` del server → cada error en su campo;
    - sin conexión → `saveError`.
  - "Creando la cuenta…" mientras espera, y un solo pedido. Pasa axe.
- [x] T086 [P] [US1] Escribir `client/__tests__/pages/ConfirmEmailPage.test.tsx` (contracts/ui.md L3, RN10).
  - Sin `state.email` → `/iniciar-sesion`.
  - El `<h1>` "Confirmá tu email", y el `<p>` con `confirmSent(email)` si `confirm` es `"sent"` o con `confirmPending(email)` si es `"pending"`.
  - Reenviar el enlace → `resendConfirmation(email)`: `202` → `confirmResent(email)` en `role="status"`; `emailRateLimited` → `role="alert"`; sin conexión → `saveError`. "Enviando…" mientras espera.
  - El enlace "Volver a iniciar sesión" va a `/iniciar-sesion`. Pasa axe.
- [x] T087 [P] [US1] Escribir `client/__tests__/pages/EmailConfirmationLinkPage.test.tsx`, en `/confirmar-email/:token` y dentro de `<StrictMode>` (contracts/ui.md L4).
  - Llama a `confirmEmail("tok")` **una sola vez**.
  - Mientras espera, el `<h1>` "Confirmá tu email" y "Cargando…" en `role="status"`.
  - `200` → `getMe` se llama y se ve `/` con `replace`.
  - `410 linkExpired`, o `400 invalidPayload` por un token mal armado → `linkExpired` y el botón "Iniciar sesión", que va a `/iniciar-sesion` (CL16, CL29).
  - Sin conexión → `loadError` y "Reintentar", que llama otra vez a `confirmEmail`.
  - Pasa axe.
- [x] T088 [P] [US1] Ampliar `client/__tests__/router/GuanteraRouter.test.tsx` con `VehicleService` y `AccountService` mockeados.
  - Sin sesión, `/` y `/services/nuevo` muestran Iniciá sesión con sus dos enlaces y ningún dato (CA1, FR-007).
  - Con sesión, `/iniciar-sesion` y `/crear-cuenta` van a `/`.
  - Crear la cuenta en L2 lleva a L3 con `confirmSent`.
  - `/confirmar-email/tok` termina en P1 con "Entraste como ana@mail.com" (CA2).
  - Iniciar sesión con una cuenta sin confirmar lleva a L3 con `confirmPending` (escenario 9).
  - Con `sessionClosed` al abrir, L1 muestra "Tu sesión se cerró. Iniciá sesión de nuevo.".
- [x] T089 [P] [US1] Implementar `client/src/helpers/validateEmail.ts` (`validateEmail(raw): ParseResult<string>`, con la misma forma y el mismo largo que T067) y `client/src/helpers/validatePassword.ts` (`validatePassword(raw, mode): ParseResult<string>`, con `Intl.Segmenter` sobre el texto en NFC). Depende de T079.
- [x] T090 [US1] Sumar `type` a `client/src/components/TextField/TextField.tsx`, y crear `client/src/components/PasswordField/PasswordField.tsx`, `PasswordField.css` y `PasswordFieldProps` en `client/src/types/props.ts`.
  - **Props**: `id`, `label`, `value`, `onChange`, `autoComplete: "current-password" | "new-password"`, y opcionales `hint`, `error` e `inputRef`.
  - **Render**: la misma estructura de `TextField`, con el input y el botón en una fila. El botón es un `<button type="button" className="action password-field__toggle">` con `aria-controls={id}` y el texto `texts.show` u `texts.hide`. No lleva `aria-pressed`, porque el nombre ya dice el estado (contracts/ui.md). No se usa `Action`, porque no tiene `aria-controls`. Cambia el `type` del input sin tocar el foco ni el valor.
  - **CSS**: el input con `flex: 1` y `min-width: 0`, así a 320 px el botón no se sale.
  - Depende de T080.
- [x] T091 [US1] Crear `client/src/services/accountService.ts`, que exporta por defecto `AccountService` con `createAccount`, `resendConfirmation`, `confirmEmail` y `login` según T081. Depende de T040 y T081.
- [x] T092 [US1] Crear `client/src/components/SessionBar/SessionBar.tsx` y `SessionBar.css`, y ponerla debajo del `<h1>` de `PlatePage` y de `HomePage`, en el lugar del DOM donde estaba `storageNotice` (FR-012, adapta CA19 de v1).
  - Por ahora muestra `<p>{texts.signedInAs(email)}</p>` con el email del contexto. US4 y US5 suman sus botones.
  - En `client/__tests__/pages/PlatePage.test.tsx` y `HomePage.test.tsx`, sumar que se ve "Entraste como ana@mail.com".
  - Depende de T082.
- [x] T093 [US1] Crear `client/src/router/AccountRoute.tsx` y `client/src/router/GuestRoute.tsx` según T083.
  - **AccountRoute**: `loading` → `<main><p role="status">{texts.loading}</p></main>`; `loadError` → `<main>` con `<p role="alert">{texts.loadError}</p>` y `Action` `texts.retry`, que llama a `reload()`; `signedOut` → `<Navigate to="/iniciar-sesion" replace state={signOutNotice ? { notice: signOutNotice } : null} />`; `signedIn` → `<Outlet />`.
  - **GuestRoute**: `loading` → lo mismo que arriba; `signedIn` → `<Navigate to="/" replace />`; si no, `<Outlet />`.
  - Depende de T049 y T083.
- [x] T094 [US1] Implementar `client/src/pages/LoginPage/LoginPage.tsx` y `LoginPage.css` según T084 y contracts/ui.md L1.
  - Lee `state` con `useLocation()`.
  - Usa `<form noValidate>`, un `TextField` de email (`type="email"`, `autoComplete="username"`, `autoCapitalize="none"`, `autoCorrect="off"`, `spellCheck={false}`), un `PasswordField` (`current-password`) y Entrar (`type="submit"`, `pendingLabel={texts.signingIn}`).
  - Los enlaces son `<Link>` de React Router.
  - La espera, como en T057. Con `200`, `await reload()` y `void navigate("/", { replace: true })`.
  - Depende de T089–T091 y T084.
- [x] T095 [US1] Implementar `client/src/pages/SignupPage/SignupPage.tsx` y `SignupPage.css` según T085 y contracts/ui.md L2, con `PasswordField` (`new-password`, `hint={texts.passwordHint}`), Crear cuenta (`pendingLabel={texts.creatingAccount}`) y, después del botón, `<p className="signup-page__privacy">{texts.privacyNotice}</p>`. Depende de T089–T091 y T085.
- [x] T096 [US1] Implementar `client/src/pages/ConfirmEmailPage/ConfirmEmailPage.tsx` y `ConfirmEmailPage.css` según T086 y contracts/ui.md L3. Sin `state.email`, devuelve `<Navigate to="/iniciar-sesion" replace />`. Reenviar usa `pendingLabel={texts.sending}`. Depende de T091 y T086.
- [x] T097 [US1] Implementar `client/src/pages/EmailConfirmationLinkPage/EmailConfirmationLinkPage.tsx` y `EmailConfirmationLinkPage.css` según T087 y contracts/ui.md L4.
  - Un `startedRef` evita el segundo pedido de `StrictMode`: el `useEffect` no hace nada si ya está en `true`.
  - Estados: `"pending"`, `"expired"` y `"network"`. Con `200`, `await reload()` y `void navigate("/", { replace: true })`.
  - Depende de T091 y T087.
- [x] T098 [US1] Reescribir `client/src/router/GuanteraRouter.tsx` con las rutas de [contracts/ui.md "Rutas"](./contracts/ui.md#rutas).
  - Un `<Route element={<GuestRoute />}>` con `/iniciar-sesion`, `/crear-cuenta` y `/confirma-tu-email`.
  - `/confirmar-email/:token`, sin guarda.
  - Un `<Route element={<AccountRoute />}>` con `/`, el `VehicleRoute` de v1 con sus tres rutas, y `*` → `<Navigate to="/" replace />`.
  - `client/src/App.tsx` no cambia.
  - Depende de T093–T097 y T088.

**Checkpoint**: con `docker compose -f dev.docker-compose.yml up`, se crea una cuenta, el email llega a Mailpit, el enlace entra y P1 muestra "Entraste como". Sin sesión solo se ve Iniciá sesión. La cuenta confirmada inicia sesión y RN3 bloquea.

---

## Fase 4: User Story 2 - Iniciar sesión y ver la misma libreta en cualquier dispositivo (Priority: P1) 🎯 MVP

**Goal**: el vehículo y los services quedan en la cuenta. Desde cualquier dispositivo con sesión se registran, cargan, editan, eliminan y descargan, y cada cuenta ve solo lo suyo. El inicio de sesión ya está desde US1, y el client de v1 ya habla con la API desde la Fase 2: esta historia suma los endpoints del server que lo hacen andar de punta a punta.

**Independent Test**: con una cuenta confirmada, hacer los escenarios 1 a 14 de la User Story 2 en el celular y en la computadora, y probar dos cuentas a la vez. Es V2 y V8 en quickstart.md.

### Tests for User Story 2 ⚠️

- [x] T099 [P] [US2] Escribir los tests de los helpers de datos del server, con las tablas de [data-model.md "Validación en el server"](./data-model.md#validación-en-el-server) (research R19).
  - **`server/__tests__/helpers/plate.helper.test.ts`**: `plateHelper.isNormalizedPlate` acepta `AB 123 CD`, `ABC 123`, `A 123 BCD` y `123 ABC`, y rechaza `ab 123 cd`, `AB123CD`, `AB-123-CD`, `AB 12 CD` y `""`.
  - **`server/__tests__/helpers/date.helper.test.ts`**: `dateHelper.isValidServiceDate(value, now)`, con `now = new Date("2026-11-28T12:00:00Z")`, acepta `2026-03-15`, `1900-01-01` y `2026-11-29` (hoy UTC más 1), y rechaza `2026-02-30`, `15/03/2026`, `1899-12-31`, `2026-11-30` (más 2) y `2026-3-15`.
  - **`server/__tests__/helpers/work_done.helper.test.ts`**: `workDoneHelper.isNormalizedWorkDone` acepta `Cambio de aceite`, 500 caracteres, 20 renglones y `Cambio\nde correa`, y rechaza `""`, `" Cambio"`, `"Cambio "`, 501 caracteres, 21 renglones, `Cambio 🚗`, texto en NFD (`e` + U+0301), `\t` y `\r`.
  - **`server/__tests__/helpers/id.helper.test.ts`**: `idHelper.parseId` da `1` con `"1"` y `9007199254740991` con ese texto, y `null` con `"9007199254740992"`, `"0"`, `"-1"`, `"abc"`, `"1.5"` y `"01"`.
  - **`server/__tests__/constants/supported_characters.constant.test.ts`**: con la **misma muestra** que `client/__tests__/helpers/isSupportedCodePoint.test.ts` (acepta `0x0a`, `0x20`, `0x7e`, `0xa0`, `0xf1`, `0xff`, `0x20ac`, `0x2014` y `0x0178`; rechaza `0x09`, `0x7f`, `0x80`, `0x9f`, `0x100`, `0x3a9`, `0x2192` y `0x1f697`), `workDoneHelper.isSupportedCodePoint` da lo mismo que en el client.
- [x] T100 [P] [US2] Escribir `server/__tests__/routes/vehicle.route.test.ts` (contracts/api.md "Datos").
  - **`POST /api/vehicles`**: `{ plate: "AB 123 CD" }` → `200 { id, plate }` y una fila. Si ya había un vehículo con services, queda la patente nueva, el mismo `id` y los services (CL22). `"ab 123 cd"` → `400 invalidPayload`.
  - **`PATCH /api/vehicles/:vehicleId`**: `200` con la patente nueva. Con el `id` del vehículo de otra cuenta, o uno que no existe → `404 vehicleNotFound`, y el de la otra cuenta no cambia.
  - **`DELETE /api/vehicles/:vehicleId`**: `204` y sus services se borran. Otra vez → `204` (CL23). Con el vehículo de otra cuenta → `204` y ese vehículo sigue.
  - **CA14 / RN6**: Ana y Juan registran `AB 123 CD`; Juan tiene `records: []` y Ana sigue con sus 5 services.
  - `vehicleId` `"abc"`, `"0"` o `"9007199254740992"` → `400 invalidPayload`. Sin cookie → `401 noSession`.
  - **2 sentencias** en cada endpoint.
- [x] T101 [P] [US2] Escribir `server/__tests__/routes/service_record.route.test.ts` (contracts/api.md, research R8).
  - **`POST /api/vehicles/:vehicleId/services`**:
    - un cuerpo válido → `201` con el `ServiceRecord`, con las cinco claves y nada más;
    - el mismo `requestId` otra vez → `200` con el mismo `id` y una sola fila (research R8);
    - dos pedidos con el mismo `requestId` a la vez → una sola fila, y los dos devuelven ese `id`;
    - el mismo cuerpo con otro `requestId` → otra fila (CL32);
    - cada valor rechazado de la tabla de data-model.md para `date`, `km`, `workDone`, `costCents` y `requestId`, y un campo de más → `400 invalidPayload`;
    - con el vehículo de otra cuenta → `404 vehicleNotFound` y no se guarda nada.
  - **`PUT /api/vehicles/:vehicleId/services/:serviceId`**: `200` con el record completo, y cambian los cuatro campos; `costCents: null` borra el costo. Un service de otro vehículo o que no existe → `404 serviceNotFound`. Con el vehículo de otra cuenta → `404 vehicleNotFound`.
  - **`DELETE …/services/:serviceId`**: `204`; otra vez, `204`; con el vehículo de otra cuenta → `404 vehicleNotFound`.
  - **2 sentencias** en cada uno, con 1 service y con 100 en el vehículo. El alta repetida puede hacer 3 solo en la carrera de research R8.
- [x] T102 [P] [US2] Escribir `server/__tests__/routes/devices.route.test.ts`, con dos sesiones de la misma cuenta, "celular" y "computadora" (RN5, FR-013, FR-014).
  - Un service cargado con el celular aparece en `GET /api/me` de la computadora (CA5).
  - Una sesión nueva, desde un "dispositivo que nunca se usó", ve la patente y los 3 services (escenario 1, SC-005).
  - Cerrar una sesión con `DELETE FROM sessions` no afecta a la otra.
  - Con `last_seen_at` de hace 29 días, `GET /api/me` responde y lo renueva. Con 30 días y 1 minuto → `401 sessionClosed`. Después de iniciar sesión otra vez, están todos los services (CL8).
- [x] T103 [P] [US2] Escribir `client/__tests__/pages/NotFoundPage.test.tsx` y ampliar `client/__tests__/pages/ServiceRecordFormPage.test.tsx` y `client/__tests__/router/GuanteraRouter.test.tsx` (FR-016, CL7).
  - **L8**: el `<h1>` "No encontramos lo que buscás." tiene el foco, y el botón "Ir al inicio" va a `/`. Pasa axe.
  - **P3**: `/services/999999/editar` muestra L8, sin ningún dato del vehículo ni de los services.
  - **Router**: lo mismo desde la ruta completa, con sesión y vehículo.

### Implementation for User Story 2

- [x] T104 [P] [US2] Crear `server/src/constants/supported_characters.constant.ts`, copiado de `client/src/constants/supportedCharacters.ts`, y los helpers `server/src/helpers/plate.helper.ts`, `date.helper.ts`, `work_done.helper.ts` (con `isSupportedCodePoint` e `isNormalizedWorkDone`) e `id.helper.ts`, según T099.
  - **Patente**: una de las cuatro formas `^[A-Z]{2} [0-9]{3} [A-Z]{2}$`, `^[A-Z]{3} [0-9]{3}$`, `^[A-Z] [0-9]{3} [A-Z]{3}$` o `^[0-9]{3} [A-Z]{3}$`.
  - **Fecha**: `^[0-9]{4}-[0-9]{2}-[0-9]{2}$`, que exista (al pasarla a `Date.UTC` y volver da el mismo texto), y entre `MIN_DATE_ISO` y el día UTC de `now` más 1.
  - **Qué se hizo**: igual a su `normalize("NFC")` y a su `trim()`, de 1 a `WORK_DONE_MAX_CHARS` caracteres, hasta `WORK_DONE_MAX_LINES` renglones (la cantidad de `\n` más 1), y todos los caracteres admitidos.
  - **Id**: `^[1-9][0-9]*$` y `Number.isSafeInteger`.
  - Depende de T099.
- [x] T105 [US2] Sumar a `server/src/daos/vehicle.dao.ts` y crear `server/src/daos/service_record.dao.ts`, con las sentencias de [data-model.md "Datos del vehículo"](./data-model.md#datos-del-vehículo) (research R7).
  - **`VehicleDAO.register(accountId, plate)`**: `INSERT INTO vehicles (account_id, plate) VALUES ($1, $2) ON CONFLICT (account_id) DO UPDATE SET plate = EXCLUDED.plate RETURNING id, plate`.
  - **`VehicleDAO.updatePlate(vehicleId, accountId, plate)`**: `UPDATE vehicles SET plate = $3 WHERE id = $1 AND account_id = $2 RETURNING id, plate` → `{ id, plate } | null`.
  - **`VehicleDAO.delete(vehicleId, accountId)`**: `DELETE FROM vehicles WHERE id = $1 AND account_id = $2`.
  - **`ServiceRecordDAO.create(vehicleId, accountId, requestId, data)`**: una sentencia con CTE `v` (`SELECT id FROM vehicles WHERE id = $1 AND account_id = $2`) y CTE `ins` (`INSERT INTO services … SELECT v.id, $3, … FROM v ON CONFLICT (vehicle_id, request_id) DO NOTHING RETURNING …`). El `SELECT` final devuelve en una fila `vehicle_found`, el service insertado si hubo, y si no, el que ya estaba con ese `requestId`. Resultado: `{ vehicleFound, record, created }`, con `record` `null` si no lo vio.
  - **`ServiceRecordDAO.findByRequestId(vehicleId, requestId)`**: la lectura de más de research R8, para cuando `create` encontró el vehículo pero no vio el service, porque otra transacción lo guardó al mismo tiempo.
  - **`ServiceRecordDAO.update(vehicleId, accountId, serviceId, data)`**: CTE `v` y `UPDATE services SET date = $4, km = $5, work_done = $6, cost_cents = $7 WHERE id = $3 AND vehicle_id IN (SELECT id FROM v) RETURNING …`, con `vehicle_found` → `{ vehicleFound, record }`.
  - **`ServiceRecordDAO.delete(vehicleId, accountId, serviceId)`**: CTE `v` y `DELETE … WHERE id = $3 AND vehicle_id IN (SELECT id FROM v)`, y devuelve `vehicleFound`.
- [x] T106 [P] [US2] Crear `server/src/schemas/vehicle.schema.ts` y `server/src/schemas/service_record.schema.ts` con TypeBox y `additionalProperties: false`.
  - `PlateBody`: `{ plate: Type.String({ maxLength: 9 }) }`.
  - `VehicleParams`: `{ vehicleId: Type.String({ maxLength: 16 }) }`, y `ServiceParams` suma `serviceId`.
  - `ServiceRecordBody`: `date: Type.String({ maxLength: 10 })`, `km: Type.Integer({ minimum: 0, maximum: 2000000 })`, `workDone: Type.String({ minLength: 1, maxLength: 500 })` y `costCents: Type.Union([Type.Integer({ minimum: 0, maximum: 99999999999 }), Type.Null()])`, todos obligatorios.
  - `NewServiceRecordBody`: lo mismo más `requestId: Type.String({ pattern: "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$" })`.
  - `VehicleResponse`: `{ id, plate }`. `ServiceRecordSchema` sale de `me.schema.ts`.
- [x] T107 [US2] Implementar en `server/src/services/vehicle.service.ts` `register`, `updatePlate` y `delete`, y crear `server/src/services/service_record.service.ts` con `create`, `update` y `delete`.
  - Cada uno recibe la cuenta y los ids ya convertidos con `idHelper.parseId`.
  - Valida con los helpers de T104 lo que el esquema no expresa: un valor no normalizado → `invalidPayload` (research R19).
  - Los resultados de los DAOs se convierten según data-model.md: sin vehículo → `vehicleNotFound`; sin service al editar → `serviceNotFound`; eliminar siempre `ok`.
  - `create` devuelve también `created`, para elegir entre `201` y `200`.
  - Depende de T104–T106.
- [x] T108 [US2] Crear `server/src/controllers/vehicle.controller.ts`, `server/src/controllers/service_record.controller.ts`, `server/src/routes/vehicle.route.ts` y `server/src/routes/service_record.route.ts`, todas con `onRequest: [app.requireSession]`, y registrarlas en `server/src/app.ts`.
  - Un id que `idHelper.parseId` no acepta → `400 invalidPayload`.
  - Respuestas: `POST /vehicles` → `200`; `PATCH` → `200`; `DELETE` → `204`; alta de un service → `201` o `200`; edición → `200`; eliminación → `204`. Cada una con su esquema de salida.
  - Depende de T107. T100–T102 tienen que pasar.
- [x] T109 [US2] Crear `client/src/pages/NotFoundPage/NotFoundPage.tsx` y `NotFoundPage.css`: `<main>`, `<h1 ref tabIndex={-1}>{texts.notFound}</h1>` con foco al montar, y `Action` `texts.goHome`, que hace `void navigate("/", { replace: true })`. Depende de T103.
- [x] T110 [US2] En `client/src/pages/ServiceRecordFormPage/ServiceRecordFormPage.tsx`, editar un `id` que no está en el estado pasa a devolver `<NotFoundPage />` en lugar de `<Navigate to="/" replace />` (FR-016, CL7). Depende de T109.

**Checkpoint**: US1 y US2 forman el producto mínimo. Con dos navegadores y la misma cuenta, lo cargado en uno se ve en el otro al recargar, y dos cuentas no ven nada de la otra. Se puede publicar.

---

## Fase 5: User Story 3 - Recuperar la contraseña (Priority: P2)

**Goal**: el dueño pide un enlace por email, crea una contraseña nueva, se cierran todas sus sesiones, se levanta el bloqueo de RN3 y no pierde nada.

**Independent Test**: con una cuenta confirmada, hacer los escenarios 1 a 9 de la User Story 3 con Mailpit. Es V3 en quickstart.md.

### Tests for User Story 3 ⚠️

- [x] T111 [P] [US3] Ampliar `server/__tests__/services/mail.service.test.ts`: `MailService.sendPasswordResetEmail("ana@mail.com", token)` llama a `Mailer.send` con el asunto `Recuperá tu contraseña de Guantera` y el texto de T019 con `http://localhost:3000/#/contrasena-nueva/<token>`.
- [x] T112 [P] [US3] Escribir `server/__tests__/routes/password_reset.route.test.ts`, con `MailService.sendPasswordResetEmail` mockeado. Para esperar el envío, que va después de responder, el test espía `PasswordResetService.deliver` y espera la promesa de `deliver.mock.results[0]?.value` (contracts/api.md "Recuperar la contraseña", RN4).
  - **`POST /api/password-resets/emails`**:
    - una cuenta confirmada → `202` sin cuerpo, `link_purpose` `reset`, `link_expires_at = now() + 1 hora`, una entrada `reset_link_requested` y el email enviado con el token del enlace (CA9);
    - un email sin cuenta o una cuenta sin confirmar → `202` igual, sin email (CL2, CL14);
    - pedirlo dos veces, con el envío anterior movido a hace 2 minutos → el primer token ya no vale y el segundo sí (CL3);
    - con un envío de hace menos de un minuto → `202`, sin email, y el enlace anterior sigue (RN12, CL31);
    - si el SMTP falla, la reserva se devuelve y hay una entrada `email_failed`;
    - `{ email: "" }` → `400 invalidFields`;
    - 3 sentencias antes de responder.
  - **`POST /api/password-resets/checks`**: con un token vigente → `204`, y no lo consume; usado, vencido (`link_expires_at = now() - interval '1 minute'`, las 11:01) o reemplazado → `410 linkExpired`. 1 sentencia.
  - **`POST /api/password-resets`**:
    - `{ token, password: "nueva1234" }` → `204` con `Set-Cookie` que borra la cookie, aunque llegue una de esta cuenta;
    - la cuenta entra con `"nueva1234"` y no con la anterior (`401`);
    - se borraron todas sus sesiones: una cookie anterior da `401 sessionClosed` (CA11, RN4);
    - el mismo token otra vez → `410` (CA10);
    - con la cuenta bloqueada por RN3, después de la contraseña nueva entra enseguida (escenario 8, CL17);
    - `"auto123"` → `400 invalidFields` con `passwordTooShort`, y el enlace sigue sirviendo (escenario 9);
    - la contraseña nueva puede ser igual a la anterior (RN2);
    - hay una entrada `password_reset`;
    - 2 sentencias, y 1 si el enlace ya no vale, sin calcular el hash.
- [x] T113 [P] [US3] Sumar a `client/__tests__/services/accountService.test.ts`: `requestPasswordReset(email)` → `("POST", "/password-resets/emails", { email })`; `checkPasswordReset(token)` → `("POST", "/password-resets/checks", { token })`; `resetPassword(token, password)` → `("POST", "/password-resets", { token, password })`.
- [x] T114 [P] [US3] Escribir `client/__tests__/pages/RecoverPasswordPage.test.tsx` (contracts/ui.md L5).
  - El `<h1>` "Recuperá tu contraseña" tiene el foco; el email con los atributos de L1; el enlace "Volver a iniciar sesión".
  - Vacío → `emailRequired`; `"ana@mail"` → `emailInvalid`.
  - `202` → `resetRequested` en `role="status"`, y el formulario sigue para pedir otro (CL3).
  - Sin conexión → `saveError`. "Enviando…" mientras espera.
  - Pasa axe.
- [x] T115 [P] [US3] Escribir `client/__tests__/pages/NewPasswordPage.test.tsx`, en `/contrasena-nueva/:token` y dentro de `<StrictMode>` (contracts/ui.md L6).
  - Llama a `checkPasswordReset("tok")` una sola vez, con "Cargando…" mientras espera.
  - `204` → el `<h1>` "Creá una contraseña nueva", el campo "Contraseña nueva" con la ayuda y `autocomplete="new-password"`, y Guardar.
  - `410` o `400` → `linkExpired` y el botón "Pedir otro enlace", que va a `/recuperar-contrasena`. No hay formulario (CA10).
  - Sin conexión al comprobar → `loadError` con Reintentar.
  - **Guardar**:
    - valida RN2 (`"auto123"` → `passwordTooShort`);
    - `204` → `endSession("passwordReset")` y `/iniciar-sesion` con `state.notice` `"passwordReset"` y `replace`;
    - `410` → el estado de enlace vencido;
    - sin conexión → `saveError` y lo escrito queda;
    - "Guardando…" mientras espera.
  - Funciona con y sin sesión. Pasa axe.
- [x] T116 [P] [US3] Ampliar `client/__tests__/router/GuanteraRouter.test.tsx`: sin sesión, "Me olvidé la contraseña" en L1 lleva a L5; con sesión, `/recuperar-contrasena` va a `/`; `/contrasena-nueva/tok` se abre con y sin sesión, y al guardar termina en L1 con "Listo. Ya podés entrar con tu contraseña nueva." en `role="status"`.

### Implementation for User Story 3

- [x] T117 [US3] Sumar `sendPasswordResetEmail(to, token)` a `server/src/services/mail.service.ts`, con `RESET_LINK_PATH` y `PASSWORD_RESET_EMAIL`. Depende de T111.
- [x] T118 [US3] Sumar a `server/src/daos/account.dao.ts` (data-model.md, research R12):
  - `setResetLink(email, linkHash, executor)`: `UPDATE accounts SET link_purpose = 'reset', link_token_hash = $2, link_expires_at = now() + interval '1 hour' WHERE email = $1 AND confirmed_at IS NOT NULL RETURNING id`;
  - `isResetLinkValid(linkHash)`: `SELECT 1 FROM accounts WHERE link_token_hash = $1 AND link_purpose = 'reset' AND link_expires_at >= now()`;
  - `findEmailByResetLink(linkHash)`: lo mismo con `SELECT email`;
  - `applyPasswordReset({ linkHash, passwordHash, emailKey, ip })`: una sentencia con CTEs: `a` (el `UPDATE … SET password_hash = $2` con los `link_*` en `NULL`, con el mismo `WHERE` de enlace vigente, `RETURNING id, email`), `s` (`DELETE FROM sessions WHERE account_id IN (SELECT id FROM a)`), `g` (`DELETE FROM login_guards WHERE email_key = $3 AND EXISTS (SELECT 1 FROM a)`) y `l` (`INSERT INTO activity_log … SELECT 'password_reset', email, $4 FROM a`), y al final `SELECT count(*) FROM a`. Devuelve `true` si cambió la contraseña.
- [x] T119 [P] [US3] Crear `server/src/schemas/password_reset.schema.ts`: `EmailBody` y `TokenBody` de T075, y `NewPasswordBody` con `token` (el mismo patrón) y `password: Type.String({ maxLength: 1024 })`.
- [x] T120 [US3] Implementar `server/src/services/password_reset.service.ts` (RN4, RN12).
  - **`requestLink(rawEmail, ip)`**:
    1. valida el email → `invalidFields`;
    2. en `Db.transaction`: `setResetLink`. Si hubo fila, `EmailSendDAO.reserve`, y sin reserva → `commit: false`, porque el enlace anterior tiene que seguir, y no se envía nada;
    3. `ActivityLogDAO.insert("reset_link_requested", email, ip, tx)` y `commit: true`;
    4. devuelve `{ ok: true, value: pending }`, con `pending` igual a `{ email, emailKey, token, reservedAt, ip }` si hay que enviar, o `null`.
  - **`deliver(pending)`**: si es `null` no hace nada. Si no, `MailService.sendPasswordResetEmail`. Si falla, `EmailSendDAO.releaseAfterFailure`. **Nunca lanza**: atrapa también un error de la base.
  - **`checkLink(token)`**: `isResetLinkValid` → `ok` o `linkExpired`.
  - **`resetPassword(token, rawPassword, ip)`**: valida con `validateNewPassword` → `invalidFields`; `findEmailByResetLink`, y sin fila → `linkExpired` sin calcular el hash; `PasswordService.hash` y `emailKeyHelper.compute`; `applyPasswordReset`, y `false` → `linkExpired`.
  - Depende de T117–T119.
- [x] T121 [US3] Crear `server/src/controllers/password_reset.controller.ts` y `server/src/routes/password_reset.route.ts`, y registrarlos en `server/src/app.ts`.
  - `POST /password-resets/emails` → `reply.code(202).send()`, después `void PasswordResetService.deliver(pending)` y `return reply`.
  - `POST /password-resets/checks` → `204`.
  - `POST /password-resets` → `reply.clearSessionCookie()` y `204`.
  - Depende de T120. T112 tiene que pasar.
- [x] T122 [US3] Sumar `requestPasswordReset`, `checkPasswordReset` y `resetPassword` a `client/src/services/accountService.ts` según T113.
- [x] T123 [US3] Implementar `client/src/pages/RecoverPasswordPage/RecoverPasswordPage.tsx` y `RecoverPasswordPage.css` según T114 y contracts/ui.md L5, con Enviar enlace (`pendingLabel={texts.sending}`). Depende de T122.
- [x] T124 [US3] Implementar `client/src/pages/NewPasswordPage/NewPasswordPage.tsx` y `NewPasswordPage.css` según T115 y contracts/ui.md L6.
  - Estados `"checking"`, `"form"`, `"expired"` y `"checkError"`, con un `startedRef` como en T097.
  - `PasswordField` con `id="new-password"`, `label={texts.newPasswordLabel}`, `autoComplete="new-password"` y `hint={texts.passwordHint}`.
  - Guardar con `pendingLabel={texts.saving}`.
  - Depende de T122.
- [x] T125 [US3] Sumar a `client/src/router/GuanteraRouter.tsx` `/recuperar-contrasena` dentro de `GuestRoute`, y `/contrasena-nueva/:token` sin guarda. Depende de T123, T124 y T116.

**Checkpoint**: la recuperación anda sola: el email llega a Mailpit, la contraseña nueva entra, la anterior no, y las sesiones abiertas se cierran.

---

## Fase 6: User Story 4 - Cerrar sesión (Priority: P2)

**Goal**: Cerrar sesión, en P1 y P2, cierra solo la sesión de ese dispositivo, sin pedir confirmación, y después ni Atrás muestra datos.

**Independent Test**: con la sesión abierta en dos navegadores, cerrarla en uno desde P1 y desde P2, tocar Atrás y recargar, y comprobar que el otro sigue. Es V4 en quickstart.md.

### Tests for User Story 4 ⚠️

- [x] T126 [P] [US4] Escribir `server/__tests__/routes/session_close.route.test.ts` (contracts/api.md, RN5): `DELETE /api/sessions/current` con la cookie del celular → `204` con `Set-Cookie` que la borra; esa cookie después da `401 sessionClosed` y la de la computadora sigue entrando (CA12). Sin cookie → `204` con 0 sentencias; con cookie, 1 sentencia.
- [x] T127 [P] [US4] Escribir los tests del client para cerrar sesión (FR-004, RF3, research R25).
  - **`client/__tests__/services/accountService.test.ts`**: `logout()` → `("DELETE", "/sessions/current")`.
  - **`client/__tests__/components/SessionBar.test.tsx`**: el botón "Cerrar sesión" no pide confirmación. Mientras espera tiene `aria-disabled="true"` sin cambiar su texto, y otro toque no llama otra vez. `204` → `endSession(null)`. Sin conexión → `saveError` en `role="alert"`, y la sesión sigue. Pasa axe.
  - **`client/__tests__/router/GuanteraRouter.test.tsx`**: desde P1 y desde P2, Cerrar sesión lleva a L1. Después, volver con el historial (con un componente de prueba que llama a `navigate(-1)`) a `/`, `/patente/corregir` o `/services/nuevo` muestra L1, sin la patente ni ningún service (escenario 2).

### Implementation for User Story 4

- [x] T128 [US4] Sumar `SessionDAO.close(tokenHash)` (`DELETE FROM sessions WHERE token_hash = $1`) en `server/src/daos/session.dao.ts`, `SessionService.logout(token | null)` en `server/src/services/session.service.ts` (sin token no hace nada), `SessionController.logout` en `server/src/controllers/session.controller.ts`, que lee la cookie, llama, hace `reply.clearSessionCookie()` y responde `204`, y la ruta `DELETE /sessions/current`, **sin** `requireSession`, en `server/src/routes/session.route.ts`. Depende de T126.
- [x] T129 [US4] Sumar `logout()` a `client/src/services/accountService.ts` según T127.
- [x] T130 [US4] Sumar el botón Cerrar sesión a `client/src/components/SessionBar/SessionBar.tsx`: `Action id="logout"` con `texts.logout` y `ariaDisabled={pending}`, un `pendingRef` como en T057, `endSession(null)` con `204` (`AccountRoute` lleva a L1 con `replace`), y un `<div role="alert">` con `texts.saveError` si no hubo conexión. Los botones van con `display: flex`, `flex-wrap: wrap` y `gap` en `rem`. Depende de T127 y T129.

**Checkpoint**: cerrar sesión anda solo, en los dos dispositivos.

---

## Fase 7: User Story 6 - Usar Guantera en dos dispositivos a la vez (Priority: P2)

**Goal**: con cambios desde dos dispositivos, ningún service se pierde sin aviso: se guardan las dos altas, queda la última edición completa, y los cambios sobre algo eliminado muestran el texto de RN7.

**Independent Test**: con la misma cuenta en dos navegadores, hacer los escenarios 1 a 6 de la User Story 6 y CL22–CL24. Es V6 en quickstart.md.

### Tests for User Story 6 ⚠️

- [x] T131 [P] [US6] Escribir `server/__tests__/routes/concurrency.route.test.ts`, con dos sesiones de la misma cuenta y pedidos en paralelo con `Promise.all` (RN7, research R7, R26). Los endpoints ya existen desde US2: si algún caso falla, se corrige la sentencia del DAO, sin sumar lecturas previas ni transacciones. Por eso estos tests no fallan antes de implementar: es la única excepción a esa regla.
  - **CA15**: dos altas a la vez con distinto `requestId` → las dos se guardan, con `id` distintos, y `GET /api/me` devuelve las dos en el orden de sus `id`.
  - **CL4**: el celular guarda 46.000 km y después la computadora 47.000 km con otro `workDone` → queda el service completo de la computadora, sin mezclar campos. Con las dos ediciones a la vez, el resultado es una de las dos completa.
  - **CL5**: eliminar desde el celular y después editar desde la computadora → `404 serviceNotFound`, y no reaparece.
  - **RN7, vehículo eliminado**: después de `DELETE /api/vehicles/:id` en el celular, la computadora recibe `404 vehicleNotFound` al cargar, editar o eliminar un service, y al corregir la patente.
  - **CL23**: eliminar dos veces el mismo service o el mismo vehículo → `204` las dos veces.
  - **CL22**: dos `POST /api/vehicles` a la vez en una cuenta sin vehículo → una sola fila en `vehicles` con una de las dos patentes, y las dos respuestas tienen el mismo `id`.
  - **Vehículo vuelto a registrar**: eliminar y registrar otra vez en el celular da otro `id`; la computadora, con el `id` viejo, recibe `404 vehicleNotFound` (research R7).
  - **Escenario 6**: un service cargado en el celular aparece en `GET /api/me` de la computadora sin ningún otro paso.
- [x] T132 [P] [US6] Ampliar `client/__tests__/pages/ServiceRecordFormPage.test.tsx` (CL5, RN7, contracts/ui.md "P3 Formulario de service y P4 Corregir patente"): al guardar, `serviceNotFound` lleva a `/` con `state.notice` `"serviceDeletedElsewhere"` y `replace`, y `vehicleNotFound` a `/` con `"vehicleDeletedElsewhere"`. En una ruta de prueba que muestra `useLocation().state`.
- [x] T133 [P] [US6] Ampliar `client/__tests__/pages/EditPlatePage.test.tsx`: `vehicleNotFound` lleva a `/` con `state.notice` `"vehicleDeletedElsewhere"` y `replace`.
- [x] T134 [P] [US6] Ampliar `client/__tests__/pages/HomePage.test.tsx` (RN7, research R24).
  - Al llegar con `state.notice` `"serviceDeletedElsewhere"`, el texto está en el `role="alert"`, y la lista ya no tiene ese service.
  - Eliminar un service con `vehicleNotFound` → `/` con `"vehicleDeletedElsewhere"`.
  - Descargar con `fetchLatest` que da `vehicleNotFound` (el vehículo ya no existe o tiene otro `id`) → `/` con `"vehicleDeletedElsewhere"`, y no se descarga nada.
  - Eliminar un service que el server ya no tiene (`204`) → desaparece sin ningún mensaje (escenario 5).
- [x] T135 [P] [US6] Ampliar `client/__tests__/pages/PlatePage.test.tsx`: al llegar con `state.notice` `"vehicleDeletedElsewhere"`, "Este vehículo fue eliminado desde otro dispositivo." está en un `role="alert"`, y Guardar sigue pidiendo la patente (escenario 4).

### Implementation for User Story 6

- [x] T136 [US6] En `client/src/pages/ServiceRecordFormPage/ServiceRecordFormPage.tsx`, con `serviceNotFound` → `void navigate("/", { replace: true, state: { notice: "serviceDeletedElsewhere" } })`, y con `vehicleNotFound` lo mismo con `"vehicleDeletedElsewhere"`. Reemplaza los `goHome()` de T058. Depende de T132.
- [x] T137 [US6] En `client/src/pages/EditPlatePage/EditPlatePage.tsx`, con `vehicleNotFound` → `/` con `"vehicleDeletedElsewhere"`, en lugar del `goHome()` de T057. Depende de T133.
- [x] T138 [US6] En `client/src/pages/HomePage/HomePage.tsx`:
  - lee `state.notice` con `useLocation()`. El `role="alert"` muestra `texts.saveError` si falló un guardado, y si no, `texts.serviceDeletedElsewhere` si se llegó con ese aviso;
  - `vehicleNotFound`, al eliminar un service o al descargar, navega a `/` con `"vehicleDeletedElsewhere"` y `replace`.
  - Depende de T134.
- [x] T139 [US6] En `client/src/pages/PlatePage/PlatePage.tsx`, leer `state.notice` y mostrar `texts.vehicleDeletedElsewhere` en un `role="alert"` debajo del `<h1>` cuando corresponde. Depende de T135.

**Checkpoint**: con dos navegadores, los escenarios de RN7 muestran sus textos, y nunca se pierde un service sin aviso.

---

## Fase 8: User Story 5 - Eliminar la cuenta (Priority: P3)

**Goal**: el dueño elimina la cuenta con su contraseña. Se borran el email, el vehículo, los services y todas las sesiones, y el email queda libre.

**Independent Test**: con una cuenta con vehículo y services, hacer los escenarios 1 a 6 de la User Story 5, CL29 y CL30. Es V5 en quickstart.md.

### Tests for User Story 5 ⚠️

- [x] T140 [P] [US5] Escribir `server/__tests__/services/tombstone.service.test.ts` (RN11, research R17).
  - Con `BACKUP_ENABLED` en `false`, `TombstoneService.write(accountId)` no crea nada.
  - Con `true` (con `jest.replaceProperty(env, "BACKUP_ENABLED", true)`), crea el archivo vacío `BACKUP_DIR/tombstones/<accountId>`, y también la carpeta si no estaba.
  - Si `BACKUP_DIR` no se puede escribir (por ejemplo, porque es un archivo), lanza.
- [x] T141 [P] [US5] Escribir `server/__tests__/routes/account_deletion.route.test.ts`, con una cuenta confirmada, con vehículo, 3 services y dos sesiones (contracts/api.md `POST /api/me/deletion`, RN9).
  - **Correcta** → `204` con `Set-Cookie` que borra la cookie. No quedan la cuenta, el vehículo, los services ni las sesiones; la otra sesión da `401 sessionClosed` (CL9); hay una entrada `account_deleted`.
  - Iniciar sesión después → `401 invalidCredentials`. Crear la cuenta otra vez con ese email → `201`, y después de confirmarla, `vehicle: null` (escenario 5).
  - Un enlace de recuperación pedido antes → `410 linkExpired` (CL29).
  - **Incorrecta** → `403 wrongPassword` y la cuenta sigue. Cuenta como intento de RN3: el quinto registra `login_locked` y todavía responde `wrongPassword`, y el sexto, aunque sea correcta, `429 tooManyAttempts` (CL30).
  - Con la cuenta bloqueada desde el inicio de sesión → `429`, y la cuenta sigue.
  - `{ password: "" }` → `400 invalidFields` con `passwordRequired`. Sin cookie → `401 noSession`.
  - **Con `BACKUP_ENABLED`**: el tombstone se escribe antes de borrar. Si `TombstoneService.write` rechaza → `503 unavailable` y no se borró nada.
  - **4 sentencias** ("S" + 2, con la reserva y la eliminación o el registro), sin contar el tombstone.
- [x] T142 [P] [US5] Ampliar `client/__tests__/services/accountService.test.ts`: `deleteAccount(password)` → `("POST", "/me/deletion", { password })`.
- [x] T143 [P] [US5] Escribir `client/__tests__/pages/DeleteAccountPage.test.tsx` (contracts/ui.md L7, RN9).
  - El `<h1>` "Eliminar cuenta" tiene el foco. Se ven el `<p>` de `deleteAccountQuestion`, el campo Contraseña con `autocomplete="current-password"` y los botones "Eliminar cuenta" y "Cancelar" (escenario 1).
  - Cancelar vuelve atrás sin llamar a la API (escenario 2).
  - Vacía → `passwordRequired`.
  - `204` → `endSession("accountDeleted")`, y desde la ruta completa se ve L1 con "Tu cuenta fue eliminada." en `role="status"` (escenario 4).
  - `wrongPassword` → al lado del campo (escenario 3); `tooManyAttempts` → `role="alert"` (CL30); sin conexión o `unavailable` → `saveError`.
  - "Eliminando…" mientras espera, y un solo pedido. Pasa axe.
- [x] T144 [P] [US5] Ampliar `client/__tests__/components/SessionBar.test.tsx` y `client/__tests__/router/GuanteraRouter.test.tsx`: el botón "Eliminar cuenta" de P1 y de P2 lleva a `/eliminar-cuenta`, que sin sesión va a L1.

### Implementation for User Story 5

- [x] T145 [US5] Implementar `server/src/services/tombstone.service.ts` (research R17): si `env.BACKUP_ENABLED`, `mkdir(path.join(env.BACKUP_DIR, "tombstones"), { recursive: true })`, abre `<accountId>` con `open(…, "w")`, hace `sync()` y `close()`, y después `sync()` de la carpeta, abierta con `open(carpeta, "r")`. Los errores suben. Depende de T140.
- [x] T146 [US5] Sumar las sentencias de la eliminación (data-model.md "Eliminar la cuenta").
  - **`LoginGuardDAO.reserveForDeletion(emailKey, accountId)`** en `server/src/daos/login_guard.dao.ts`: la reserva de RN3 como CTE `g` y `SELECT g.failed_count, a.password_hash FROM g LEFT JOIN accounts a ON a.id = $2`. Sin fila → `null` (bloqueada); con `password_hash` `null` → la cuenta ya no existe.
  - **`AccountDAO.deleteWithLog({ accountId, emailKey, ip })`** en `server/src/daos/account.dao.ts`: CTEs `a` (`DELETE FROM accounts WHERE id = $1 RETURNING email`, que borra en cascada las sesiones, el vehículo y los services) y `g` (`DELETE FROM login_guards WHERE email_key = $2`), y al final `INSERT INTO activity_log (event, email, ip) SELECT 'account_deleted', email, $3 FROM a`.
- [x] T147 [US5] Implementar la eliminación en el server.
  - **`AccountService.deleteAccount(account, rawPassword, ip)`** en `server/src/services/account.service.ts`:
    1. `validateCurrentPassword` → `invalidFields`;
    2. `emailKeyHelper.compute(account.email, …)`, y `reserveForDeletion`: `null` → `tooManyAttempts`; sin hash → `sessionClosed`;
    3. `PasswordService.verify`. Incorrecta → `ActivityLogDAO.insert(attempt === MAX_FAILED_ATTEMPTS ? "login_locked" : "login_failed", account.email, ip)` y `wrongPassword`;
    4. correcta → `TombstoneService.write(account.id)`. Si lanza → `unavailable`, sin borrar nada;
    5. `AccountDAO.deleteWithLog` y `ok`.
  - **`AccountController.deleteAccount`**: `reply.clearSessionCookie()` y `204`.
  - **Ruta** `POST /me/deletion` en `server/src/routes/account.route.ts`, con `onRequest: [app.requireSession]` y cuerpo `{ password: Type.String({ maxLength: 1024 }) }` con `additionalProperties: false`.
  - Depende de T145, T146 y T141.
- [x] T148 [US5] Sumar `deleteAccount(password)` a `client/src/services/accountService.ts` según T142.
- [x] T149 [US5] Implementar `client/src/pages/DeleteAccountPage/DeleteAccountPage.tsx` y `DeleteAccountPage.css` según T143 y contracts/ui.md L7.
  - Es una pantalla, no un diálogo.
  - `PasswordField` con `id="delete-account-password"` y `autoComplete="current-password"`.
  - Botones `Action id="delete-account-confirm"` con `texts.deleteAccount` y `pendingLabel={texts.deleting}`, y `Action id="delete-account-cancel"` con `texts.cancel` y `goBack()`.
  - `sessionClosed` → `endSession("sessionClosed")`.
  - Depende de T148.
- [x] T150 [US5] Sumar a `client/src/components/SessionBar/SessionBar.tsx` el botón `Action id="delete-account"` con `texts.deleteAccount`, que hace `void navigate("/eliminar-cuenta")`, después de Cerrar sesión. Sumar `/eliminar-cuenta` dentro de `AccountRoute` en `client/src/router/GuanteraRouter.tsx`, fuera de `VehicleRoute`, porque se puede eliminar la cuenta sin vehículo (FR-006). Depende de T144 y T149.

**Checkpoint**: las seis historias funcionan, cada una por su cuenta.

---

## Fase 9: Operación: limpieza, copias, carga y N+1

**Propósito**: lo que no es de una sola historia: la limpieza de RN5, RN10 y RN13, las copias de RN11, la prueba de RN8 y el control de N+1 (research R6, R16, R17, R21).

- [x] T151 [P] Escribir `server/__tests__/services/cleanup.service.test.ts` y `server/__tests__/jobs/cleanup.job.test.ts` (research R16).
  - **`CleanupService.run()`** borra:
    - una cuenta sin confirmar de hace 7 días y 1 minuto, y deja una de hace 6 días y una confirmada vieja (RN10, CL12);
    - una sesión de hace 30 días y 1 minuto, y deja una de hace 29 días (RN5);
    - una entrada del registro de hace 29 días, 23 horas y 51 minutos, y deja una de hace 29 días y 23 horas, porque el corte es `now() - interval '30 days' + interval '10 minutes'` (SC-011);
    - una fila de `login_guards` con `locked_until` vencido, y deja una bloqueada y una sin bloqueo con `failed_count` 3;
    - una fila de `email_sends` sin envíos en los últimos 60 minutos, y deja una con un envío reciente.
  - Devuelve `true`, con **2 sentencias**.
  - Si otra conexión tiene `pg_advisory_lock(CLEANUP_LOCK_KEY)`, devuelve `false` y no borra nada.
  - **`CleanupJob`**, con `jest.useFakeTimers()` y `CleanupService.run` espiado: `start(log)` no corre enseguida; a los 10 minutos corre una vez; `stop()` corta las siguientes. Si `run` rechaza, se llama a `log.warn` y el intervalo sigue.
- [x] T152 Implementar la limpieza.
  - **`server/src/daos/cleanup.dao.ts`**: `tryLock(tx)` (`SELECT pg_try_advisory_xact_lock($1) AS locked`) y `deleteExpired(tx)`, una sentencia con CTEs que borran lo de T151 en las cinco tablas.
  - **`server/src/services/cleanup.service.ts`**: `run()` con `Db.transaction`, que corre `tryLock` y, solo si lo consigue, `deleteExpired`.
  - **`server/src/jobs/cleanup.job.ts`**: `CleanupJob.start(log)` con `setInterval(…, CLEANUP_INTERVAL_MS).unref()`, que ignora un tick si el anterior todavía corre, y `CleanupJob.stop()`.
  - **`server/src/server.ts`**: `CleanupJob.start(app.log)` después de `listen`, y `CleanupJob.stop()` al apagar, antes de `app.close()`.
  - Depende de T151.
- [x] T153 [P] Crear `server/scripts/backup.sh`, sin shebang ni líneas `#`, que se corre con `sh` (research R17, contracts/operations.md "Copias de seguridad").
  - `set -eu`. Si `${BACKUP_ENABLED:-false}` no es `true`, `exit 0`.
  - `dir="${BACKUP_DIR:-/backups}"` y `mkdir -p "$dir/tombstones"`.
  - Un `while true`:
    1. `stamp=$(date -u +%Y%m%dT%H%M%SZ)`;
    2. `pg_dump --format=custom --dbname="$DATABASE_URL" --file="$dir/guantera-$stamp.dump.partial"` y `mv` a `.dump`;
    3. `find "$dir" -maxdepth 1 -name 'guantera-*.dump' -mmin +43190 -delete`, lo mismo con `guantera-*.dump.partial`, y `find "$dir/tombstones" -type f -mmin +43190 -delete` (30 días menos 10 minutos);
    4. `sleep 86400`.
  - La primera copia se hace al arrancar.
- [x] T154 [P] Crear `server/scripts/restore.sh`, con las mismas reglas que T153 (contracts/operations.md "Restaurar una copia").
  - `set -eu`. El primer argumento tiene que terminar en `.dump` y existir; si no, un mensaje a stderr y `exit 1`. Un `.partial` nunca se restaura.
  - `pg_restore --clean --if-exists --single-transaction --no-owner --dbname="$DATABASE_URL" "$1"`.
  - Arma `ids` con los nombres de `"$dir/tombstones"`, unidos con comas (vacío si la carpeta no existe), y corre **una** sentencia mandada por stdin, porque `psql -c` no reemplaza variables: `printf '%s\n' "DELETE FROM accounts WHERE id = ANY(:'ids'::uuid[]);" | psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -v ids="{$ids}"`.
  - La salida de `psql` (`DELETE n`) informa cuántas cuentas borró.
- [x] T155 Sumar el servicio `backup` a `prod.docker-compose.yml` y los scripts al paso de comentarios de `.github/workflows/ci.yml`.
  - **`backup`**: `image: postgres:18-alpine`, `restart: on-failure`, `user: "1000:1000"` (el mismo usuario `node` del server, así los dos pueden escribir los tombstones), `env_file: .env`, `command: ["sh", "/scripts/backup.sh"]`, volúmenes `./server/scripts:/scripts:ro` y `${BACKUP_HOST_DIR:-guantera-backups}:${BACKUP_DIR:-/backups}`, `depends_on` con `db` sano y la red `guantera-net`.
  - **CI**: `server/scripts/backup.sh` y `server/scripts/restore.sh` se suman a la lista del `grep` de líneas `#` de T016.
  - Depende de T153 y T154.
- [x] T156 Probar las copias en local, con `prod.docker-compose.yml`, `BACKUP_ENABLED=true` y `BACKUP_HOST_DIR` apuntando a una carpeta temporal que pueda escribir el usuario 1000. Es la parte de V13 que no necesita el entorno de producción.
  1. Crear las cuentas A y B con services, y reiniciar `backup`: aparece un `guantera-*.dump` y ningún `.partial`.
  2. Cargar un service en A y eliminar B: aparece `tombstones/<id de B>`.
  3. Restaurar según contracts/operations.md: A tiene lo de la hora de la copia, sin el service de (2); B no existe, y `psql` informa `DELETE 1`.
  4. Con `BACKUP_ENABLED=false`, `backup` termina con código 0 y no se reinicia.
  - Depende de T155 y de US5.
- [x] T157 [P] Crear `server/load/seed.ts` (research R21, CA17).
  - Lee la contraseña de las cuentas de prueba de `process.env.LOAD_PASSWORD`; si falta, termina con error. Nunca se escribe en el código (principio 6).
  - Calcula el hash una vez con `PasswordService.hash`.
  - Corre **tres** sentencias, sin bucles:
    1. 1.000 cuentas confirmadas `carga-0000@guantera.test` a `carga-0999@guantera.test` con `generate_series(0, 999)` y `ON CONFLICT (email) DO NOTHING`;
    2. un vehículo por cuenta, con la patente `'AA ' || lpad(i::text, 3, '0') || ' AA'`;
    3. 1 service para las cuentas pares y 100 para las impares, con `CROSS JOIN LATERAL generate_series(…)`, `gen_random_uuid()`, fechas desde `2018-01-01` cada 20 días y km desde 5.000 cada 5.000, solo para los vehículos que todavía no tienen services.
  - Al final, `Db.close()`.
- [x] T158 [P] Crear `server/load/load-test.js` para k6, sin comentarios (research R21, SC-004).
  - **`options`**: un escenario `constant-vus` con 1.000 VUs durante `10m`, y los umbrales `http_req_duration{action:login}`, `{action:list}`, `{action:create}`, `{action:edit}` y `{action:delete}` con `p(95)<1000`, `{action:logbook}` con `p(95)<3000`, `http_req_failed` con `rate==0` y `checks` con `rate==1`.
  - Cada VU usa la cuenta `carga-<__VU - 1 con 4 dígitos>@guantera.test`, la contraseña de `__ENV.LOAD_PASSWORD` y la URL de `__ENV.BASE_URL`.
  - En la primera iteración (`__ITER === 0`), espera `Math.random() * 180` segundos, así los inicios de sesión se reparten en el ciclo de 3 minutos (unos 5,6 por segundo, research R21).
  - **Cada iteración**, con `sleep(30)` entre acciones y la etiqueta `action` en cada pedido: `login` (`POST /api/sessions`), `list` (`GET /api/me`), `create` (`POST …/services` con un `requestId` de `crypto.randomUUID()`), `edit` (`PUT`), `delete` (`DELETE`) y `logbook` (`GET /api/me`).
  - **Checks**: el estado esperado de cada respuesta. En `list` y `logbook`, además, que `email` sea el de la VU, que `vehicle.plate` sea su patente y que `vehicle.id` sea el mismo en todas sus respuestas (SC-004, "ningún dueño recibió datos de otro").
- [ ] T159 Correr `nplus1 scan` sobre `server/` en modo `tests` y, con `dev.docker-compose.yml` levantado, en modo `exercise` contra la base de desarrollo. Los dos tienen que dar 0 hallazgos N+1 (research R6). Si aparece alguno, se corrige el DAO, se vuelve a escanear y se compara con `nplus1 compare`.

**Checkpoint**: la limpieza corre, las copias y la restauración funcionan en local, la prueba de carga está lista para el entorno de producción y no hay N+1.

---

## Fase 10: Polish y verificaciones

**Propósito**: revisiones que tocan varias historias, la documentación y la validación completa de quickstart.md, incluidas las tareas manuales que vienen de v1 (T096, T098, T099 y T100 de v1, y T097 reemplazada por V9).

- [x] T160 [P] Reescribir `README.md` en español, sin comentarios en los bloques de código.
  - Qué es Guantera y la estructura `client/` y `server/`.
  - **Desarrollo**: `cp .env.example .env`, los valores de desarrollo de contracts/operations.md, `docker compose -f dev.docker-compose.yml up --build`, Guantera en `http://localhost:3000` y los emails en Mailpit (`http://localhost:8025`). **Desde el celular**: `APP_URL=http://<IP-de-la-PC>:3000` en `.env`, y usar esa misma dirección también en la computadora, porque el server rechaza las escrituras con otro `Origin`.
  - **Tests**: `npm test` en cada carpeta, con Docker para el server.
  - **Producción**: los pasos de "Publicar una versión", `BACKUP_ENABLED=true`, `BACKUP_HOST_DIR` en otro disco u otro servidor y con permiso de escritura para el usuario 1000, la restauración, las consultas del registro de actividad, Uptime Kuma, y cómo correr la prueba de carga y después borrar sus cuentas con `DELETE FROM accounts WHERE email LIKE 'carga-%@guantera.test'`.
- [x] T161 [P] Revisar los `.css` nuevos de `client/src/pages/` y `client/src/components/` con las reglas de T091 de v1 (unidades en `rem`, controles de 2,75 rem o más, `overflow-wrap: anywhere`, foco visible) y probar en Chrome DevTools, modo dispositivo, a 320 px con el zoom al 200 %: L1–L8, la barra de sesión y P1–P4, sin scroll de costado ni nada cortado (FR-022, SC-009).
- [x] T162 [P] Buscar restos de v1 con `grep -rnE "storageService|StorageService|localStorage|STORAGE_KEY|storageNotice|storageError|StoredData|storedData" client/src client/__tests__`. No tiene que aparecer nada; si aparece, se saca.
- [x] T163 Correr los controles automáticos de quickstart.md en `client/` y en `server/`: `npm run lint`, `npm run type-check`, `npm run test:coverage` (70 % o más en las cuatro métricas) y `npm run build`. Anotar el peso con gzip del chunk inicial de `client/dist/assets/` y del chunk de pdf-lib, para comprobar que pdf-lib quedó afuera del inicial (research R24).
- [x] T164 Correr localmente los `grep` del job `no-comments` de `.github/workflows/ci.yml` (T016 y T155) y comprobar que no encuentran nada (principio 6).
- [x] T165 Validar la imagen de producción en local (la parte automatizable de V9).
  1. `docker compose -f prod.docker-compose.yml up --build -d`: `db`, `server` y `client` quedan `healthy`, y `backup` termina con código 0.
  2. `curl -sI http://localhost:3000/` muestra la CSP con `connect-src 'self'`, `Strict-Transport-Security: max-age=31536000` y `X-Content-Type-Options: nosniff`.
  3. `curl -s http://localhost:3000/api/health` → `{"status":"ok"}`, y `curl -sI http://localhost:3000/api/me` → `401`, con `Cache-Control: no-store` una sola vez y los headers de seguridad.
  4. Con una cuenta confirmada en Mailpit o creada a mano, `curl -si -X POST -H 'Content-Type: application/json' --data '{"email":"…","password":"…"}' http://localhost:3000/api/sessions` muestra `Set-Cookie: __Host-guantera=…; Max-Age=34560000; Path=/; HttpOnly; Secure; SameSite=Lax`.
  5. `docker compose -f prod.docker-compose.yml logs client server` no tiene IPs, emails, tokens ni contraseñas.
  6. `docker compose -f prod.docker-compose.yml down`.
- [x] T166 (Agente) Con `dev.docker-compose.yml` levantado, recorrer en Chrome de escritorio V1–V7 de quickstart.md, con Mailpit para los emails y dos perfiles de Chrome como "dos dispositivos". Anotar lo que se verificó y lo que queda para el dueño.
- [ ] T167 (Manual, lo hace el dueño) Hacer V1–V8 de quickstart.md en el celular de referencia y en la computadora (SC-008). Incluye T096 de v1.
- [ ] T168 (Manual, lo hace el dueño) Hacer V9 de quickstart.md en el entorno de producción: panel Red, headers, cookie, redirección a HTTPS y logs (FR-019). Reemplaza T097 de v1.
- [ ] T169 (Manual, lo hace el dueño) Hacer V10 de quickstart.md con el SMTP real y SPF, DKIM y DMARC en el dominio: los dos emails llegan en menos de 5 minutos a la bandeja de entrada de Gmail y de Outlook (SC-002).
- [ ] T170 (Manual, lo hace el dueño) Hacer V11 de quickstart.md en un Galaxy A14 o un Moto G23 con Chrome y 4G (SC-001, SC-003, SC-007). Incluye T098 de v1, con los 3 s de SC-003 en lugar de los 10 s.
- [ ] T171 (Manual, lo hace el dueño) Hacer V12 de quickstart.md: `LOAD_PASSWORD=… npm run load:seed` en `server/` contra la base del entorno de prueba, k6 con `BASE_URL` y `LOAD_PASSWORD`, guardar el resumen como evidencia de SC-004 y borrar las cuentas `carga-*`.
- [ ] T172 (Manual, lo hace el dueño) Hacer V13 de quickstart.md en el entorno de producción, con `BACKUP_ENABLED=true` (SC-006, CL28).
- [ ] T173 (Manual, lo hace el dueño) Configurar Uptime Kuma según V14 de quickstart.md, probar una caída de un minuto y revisar el porcentaje al cierre de cada mes (SC-010).
- [ ] T174 (Manual, lo hace el dueño) Hacer V15 de quickstart.md después de V1–V5: las consultas del registro de actividad (SC-011).
- [ ] T175 (Manual, lo hace el dueño) Hacer V16 de quickstart.md: teclado, TalkBack, VoiceOver, 320 px y zoom al 200 %, gestor de contraseñas de Chrome y de Safari, y Lighthouse (FR-022, SC-009). Incluye T099 de v1, con el diálogo de confirmación.
- [ ] T176 (Manual, lo hace el dueño) Hacer V17 de quickstart.md: abrir la libreta sin Guantera en otro celular y otra computadora, y repetir los escenarios indicados en Safari de iPhone y de Mac, Firefox y Edge. Incluye T100 de v1 y la ventana de incógnito (CL26).
- [ ] T177 (Manual, lo hace el dueño) Antes de publicar, hacer revisar la línea de FR-011 por alguien que sepa de la ley 25.326, como sugiere Assumptions en spec.md. Si cambia el texto, se cambia primero en la spec.

**Cierre (2026-11-29)**: el dueño dio por terminada esta spec. T159 y T167–T177 no se hicieron acá y pasan a la próxima spec, junto con lo que el agente no pudo probar en Chrome (lista de abajo).

- **Ya verificado por un agente en Chrome de escritorio**, con `dev.docker-compose.yml`, Mailpit y `curl` como segundo dispositivo (con su propia sesión):
  - **V1**: validaciones de L2 (vacíos, `ana@mail`, `ana mail.com`, `ana@@mail.com`, 255 caracteres, contraseñas de 7, 64 y 65 caracteres, con `ñ`), Mostrar / Ocultar, alta con `" Ana@Mail.com "`, email en Mailpit con asunto, remitente y texto exactos, reenvío antes del minuto, inicio de sesión sin confirmar (escenario 9), enlace que entra a P1 con "Entraste como" y segundo toque vencido.
  - **V2**: patente, alta, edición y eliminación de services, lista de 101 services en orden, la libreta de 101 services (102 hojas, leída con pdf-lib, sin guardar el archivo), CL7 con un id inexistente y con el service de otra cuenta, CA8 con la contraseña correcta antes y después del bloqueo, CL18, CL8 con la sesión envejecida, CA14 / RN6 con la misma patente en dos cuentas.
  - **V3**: el mismo mensaje con cuenta, sin cuenta y sin confirmar (solo llega el email a la confirmada), primer enlace reemplazado, contraseña nueva, sesión del otro dispositivo cerrada, contraseña anterior rechazada, enlace usado vencido y CL17.
  - **V4**: Cerrar sesión desde P2 sin confirmación, Atrás y recargar sin datos, y el otro dispositivo sigue con su sesión.
  - **V5**: escenarios 1 a 5, el otro dispositivo cerrado, enlace de recuperación anterior vencido, email libre con la cuenta nueva vacía y CL30 con la cuenta bloqueada desde otro "navegador".
  - **V6**: CL5, escenario 5, CL4, escenario 6, CL24 (con la misma sesión desde la misma pestaña) y RN7 con el vehículo eliminado al descargar.
  - **V7**, simulando la red lenta con `docker pause` del server y sin conexión con `docker stop`: "Guardando…" con `aria-disabled` y anuncio, un solo `POST` y una sola fila con tres toques, `saveError` con los cuatro campos intactos, `loadError` con Reintentar, `downloadError` con el botón otra vez disponible y Cerrar sesión sin conexión.
  - **V9, la parte de desarrollo**: los 233 pedidos van al origen de Guantera, pdf-lib se carga recién al descargar y la consola no muestra errores. Con la imagen de producción local (T165): CSP, HSTS, `Cache-Control: no-store`, la cookie `__Host-guantera` y los logs sin datos personales.
  - **V13 en local** (T156) y **V15 en desarrollo**.
  - **V16 (a) parcial**: iniciar y cerrar sesión, Mostrar con la barra espaciadora y la confirmación de P2 (Enter abre, Esc cierra y devuelve el foco), con el foco siempre visible. **V16 (c)**: L1–L8 y P1–P4 sin scroll de costado a 320 px y a 160 px (equivalente al zoom al 200 %), medido en un iframe.
- **Bugs encontrados en ese recorrido y corregidos, con tests**:
  - El aviso de RN7 en P1 y P2 quedaba en pantalla después de otra acción y volvía a aparecer al regresar de otra pantalla. Ahora lo maneja `useArrivalNotice`.
  - Con L4 o L6 abierta y otro enlace abierto en la misma pestaña, la página no comprobaba el token nuevo. Ahora comprueba cada token una vez.
  - El campo de contraseña desbordaba a 160 px.
- **Pasa a la próxima spec**:
  - T159: `nplus1 scan` en modo `tests` no captura las consultas que hace Jest, y en modo `exercise` no encuentra las rutas con el prefijo `/api`. Hay que correrlo con una sesión iniciada o con las rutas declaradas a mano;
  - V1–V8 en el celular de referencia y en la computadora, y los criterios de v1 de V8 con el contenido completo de las libretas de 0, 1, 3 y 100 services (T167);
  - V7 con el throttling real de DevTools ("Slow 4G" y "Offline"), que corta en el navegador y no en el server;
  - V9 en el entorno de producción, con HTTPS, la redirección de `http://` y la consola sin violaciones de CSP (T168);
  - V10 con el SMTP real en Gmail y Outlook (T169);
  - V11 en el celular de referencia con 4G (T170);
  - V12, la prueba de carga con k6 (T171);
  - V13 en el entorno de producción (T172);
  - V14 con Uptime Kuma (T173);
  - V15 con las IPs reales detrás del proxy inverso (T174);
  - V16 completo: el resto del recorrido con teclado (crear la cuenta, confirmar, recuperar la contraseña, eliminar la cuenta y V12 (a) de v1), TalkBack, VoiceOver, el modo dispositivo de DevTools a 320 px y al 200 %, los gestores de contraseñas de Chrome y Safari, y Lighthouse (T175);
  - V17: las libretas en otro dispositivo, Safari, Firefox y Edge, y la ventana de incógnito (T176);
  - T177, la revisión legal de FR-011;
  - la comprobación de T004 al commitear, y los casos de dos dispositivos reales con dos perfiles de Chrome (en este recorrido el segundo dispositivo fue `curl`).
- **Para mirar en la próxima spec**: las pantallas Cargando… y "No se pudo cargar…" de `AccountRoute` no tienen `<h1>`. La spec no lo pide, pero Lighthouse puede marcarlo.

**Reapertura (2026-11-29)**: después del merge a `main`, el dueño reabrió esta spec para corregir bugs que encontró, en la rama `002-cuentas-sincronizacion-bugfixes`. Lo que pasa a la próxima spec sigue igual.

---

## Fase 11: Corrección de bugs

**Propósito**: corregir los bugs que encontró el dueño después del cierre. Cada bug lleva su test, que falla antes de la corrección y pasa después. Si el bug es de CSS, que jsdom no calcula, se comprueba en Chrome con `getComputedStyle`.

- [x] T178 Sacar el recuadro de foco que aparecía sin tocar Tab, en `client/src/styles/global.css`.
  - **Bug**: al llegar a cada pantalla, el `<h1>` (en P2, la patente) mostraba el contorno azul de `:focus-visible`, porque recibe el foco por código (R18 de v1) y Chrome lo marca como foco visible si antes no hubo un clic. En los campos de texto aparecía un recuadro separado 2 px del borde apenas se los tocaba, porque los navegadores aplican `:focus-visible` a los campos de texto también con el mouse o el dedo.
  - **Corrección**: `[tabindex="-1"]:focus { outline: none; }`, porque el `<h1>` no es un control ni está en el orden del Tab (2.4.7 pide el foco visible en los controles). En `input` y `textarea`, el contorno de 3 px queda igual, pero con `outline-offset: -0.1875rem`, así se ve sobre el borde del campo y no como un recuadro aparte. Con el teclado, los botones y enlaces siguen mostrando el contorno de v1.
  - **Comprobación en Chrome**: después de `focus()`, el `<h1>` tiene `outline-style: none`. Un campo tocado tiene `outline-style: solid`, `outline-width: 3px` y `outline-offset: -3px`. Un botón alcanzado con Tab tiene `outline-offset: 2px`.
- [x] T179 Sacar el punto pegado al enlace de los dos emails, en `server/src/constants/emails.constant.ts`.
  - **Bug**: el texto decía `…entrar a Guantera: [enlace]. El enlace…`. Al tocar el enlace en el email, el punto quedaba como parte del token (`…ud0c.`), y L4 o L6 mostraban el enlace vencido. Sin el punto, el mismo enlace andaba.
  - **Corrección**: en el email de confirmación y en el de recuperación, el enlace va solo en su renglón, entre dos renglones vacíos (`:\n\n[enlace]\n\nEl enlace…`). Las palabras no cambian. Se actualizaron la tabla de textos de spec.md y la sección Emails de contracts/api.md.
  - **Tests**: `server/__tests__/services/mail.service.test.ts` compara el texto exacto de los dos emails y comprueba, con un token real de 43 caracteres, que el enlace llega entre dos `\n`. Los cuatro tests fallaban antes de la corrección.
- [x] T180 Dar a cada tipo de email su propio límite de RN12, para que la recuperación pedida justo después de confirmar la cuenta mande el email.
  - **Bug**: el dueño creó una cuenta, la confirmó y pidió la recuperación enseguida, y no llegó nada. RN12 sumaba los dos tipos, así que el email de confirmación de hacía menos de un minuto frenaba el de recuperación. Como en la recuperación el pedido se descarta sin avisar (CL31), no se veía ningún error. Se reprodujo con la API: pedida enseguida no llegaba y un minuto después, sí.
  - **Decisión del dueño**: cada tipo tiene su límite de 1 por minuto y 5 por hora. En el peor caso salen 10 emails por hora a un mismo email.
  - **Corrección**: `server/migrations/0002_email_sends_kind.sql` suma `kind` (`confirm` o `reset`) a `email_sends` y cambia la PK a `(email_key, kind)`. Las filas que ya había quedan como `confirm`. `EmailSendDAO.reserve` y `releaseAfterFailure` reciben el tipo: `AccountService` usa `confirm` y `PasswordResetService`, `reset`. Las cantidades de sentencias no cambian. Se actualizaron RN12 en spec.md, data-model.md y R13 de research.md.
  - **Tests**: en `password_reset.route.test.ts`, la recuperación con un email de confirmación de hace 10 segundos manda el email, y con 5 recuperaciones en la última hora no manda nada. En `account.route.test.ts`, crear la cuenta con un email de recuperación de hace 10 segundos da `201`. En `migrate.test.ts`, `0002_email_sends_kind.sql` queda registrada y la PK es `(email_key, kind)`. Fallaban antes de la corrección. La prueba con la API contra el entorno de desarrollo también pasa: crear, confirmar y pedir la recuperación en el mismo minuto manda los dos emails, y un segundo pedido de recuperación en ese minuto no manda nada.

**Cierre de la Fase 11 (2026-11-29)**: el dueño volvió a dar por terminada esta spec. T178–T180 quedaron hechas, con sus tests. Todo lo que es comprobación manual pasa a la próxima spec: T159 y T167–T177, con la lista de "Pasa a la próxima spec" de la Fase 10, más dos comprobaciones que suman estos bugs:

- en V10 (T169), tocar el enlace de los dos emails en Gmail y en Outlook y comprobar que abre L4 y L6 sin nada pegado al token (T179). En esta fase solo se probó en Mailpit;
- en V16 y V17 (T175 y T176), comprobar en el celular, en Safari y en Firefox que el `<h1>` no muestra el contorno al llegar a cada pantalla y que en los campos el contorno queda sobre el borde (T178). Cada navegador decide distinto cuándo aplica `:focus-visible`, y en esta fase solo se probó en Chrome de escritorio.

---

## Dependencies & Execution Order

### Dependencias entre fases

- **Setup (Fase 1)**: no depende de nada. T001 → T002 → T017. T003–T016 se pueden hacer en paralelo después de T001; T004 se comprueba después de T005.
- **Foundational (Fase 2)**: depende de Setup y **bloquea todas las historias**. En el server: T018–T021 y T023 en paralelo → T022 → T024 → T025 → T026 → T027 → tests T028–T030 → T031 → T032 → T033 → T034. En el client: T035–T039, T041, T043, T044, T046, T048, T050, T051 y T053–T056 se pueden escribir en paralelo; las implementaciones siguen sus "Depende de".
- **US1 (Fase 3)**: depende de Foundational. Es la puerta de entrada: todas las demás historias necesitan iniciar sesión.
- **US2 (Fase 4)**: depende de US1, porque sus pruebas de punta a punta inician sesión.
- **US3 (Fase 5)**: depende de US1 (`EmailSendDAO`, `LoginGuardDAO`, `MailService`, L1 y `PasswordField`).
- **US4 (Fase 6)**: depende de US1 (`SessionBar`).
- **US6 (Fase 7)**: depende de US2, porque prueba sus endpoints con dos dispositivos.
- **US5 (Fase 8)**: depende de US1 (`SessionBar`, `LoginGuardDAO`, `PasswordService`). Sus tests preparan el vehículo y los services con SQL, así que no necesita US2.
- **Operación (Fase 9)**: la limpieza y la carga dependen de Foundational y US1; las copias, de US5 por los tombstones; el escaneo de N+1, de todas las historias.
- **Polish (Fase 10)**: depende de todo lo anterior.

### Dependencias entre historias

```text
Setup → Foundational → US1 ─┬─► US2 ──► US6
                            ├─► US3
                            ├─► US4
                            └─► US5
                    (todas) ──► Operación ──► Polish
```

### Dentro de cada historia

- Los tests se escriben primero y tienen que fallar.
- En el server: helpers y constantes, después DAOs, después services, y por último controllers, rutas y su registro en `server/src/app.ts`.
- En el client: helpers y services, después componentes, después páginas y por último rutas.
- Estos archivos los editan varias tareas, que van en secuencia aunque toquen otros archivos además: `server/src/app.ts`, `server/src/server.ts`, `server/src/daos/account.dao.ts`, `server/src/daos/session.dao.ts`, `server/src/daos/login_guard.dao.ts`, `server/src/services/mail.service.ts`, `server/src/services/account.service.ts`, `client/src/services/accountService.ts`, `client/src/components/SessionBar/SessionBar.tsx`, `client/src/router/GuanteraRouter.tsx`, `client/src/types/props.ts` y los tests que amplían otras historias.

### Parallel Opportunities

- **Setup**: T003–T016.
- **Foundational**: las constantes, los tipos y la migración del server (T018–T020) junto con todo el client hasta sus implementaciones.
- **Cada historia**: todos los tests marcados [P] a la vez, y el server en paralelo con el client, porque el client prueba con la API mockeada.
- **Con US1 terminada**: US2, US3, US4 y US5 pueden avanzar en paralelo si hay más de una persona; US6 espera a US2.

---

## Parallel Example: User Story 1

```bash
Task: "T060 [US1] Tests de email en server/__tests__/helpers/email.helper.test.ts"
Task: "T061 [US1] Tests de contraseña en server/__tests__/helpers/password.helper.test.ts"
Task: "T065 [US1] Tests de cuentas en server/__tests__/routes/account.route.test.ts"
Task: "T066 [US1] Tests de inicio de sesión en server/__tests__/routes/session.route.test.ts"
Task: "T079 [US1] Tests de validación en client/__tests__/helpers/{validateEmail,validatePassword}.test.ts"
Task: "T084 [US1] Tests de L1 en client/__tests__/pages/LoginPage.test.tsx"
Task: "T085 [US1] Tests de L2 en client/__tests__/pages/SignupPage.test.tsx"

Task: "T067 [US1] server/src/helpers/email.helper.ts"
Task: "T068 [US1] server/src/helpers/password.helper.ts"
Task: "T069 [US1] server/src/helpers/email_key.helper.ts"
Task: "T089 [US1] client/src/helpers/{validateEmail,validatePassword}.ts"
```

## Parallel Example: User Story 2

```bash
Task: "T099 [US2] Tests de helpers en server/__tests__/helpers/{plate,date,work_done,id}.helper.test.ts"
Task: "T100 [US2] Tests en server/__tests__/routes/vehicle.route.test.ts"
Task: "T101 [US2] Tests en server/__tests__/routes/service_record.route.test.ts"
Task: "T102 [US2] Tests en server/__tests__/routes/devices.route.test.ts"
Task: "T103 [US2] Tests de L8 en client/__tests__/pages/NotFoundPage.test.tsx"
```

## Parallel Example: User Stories 3, 4 y 5

```bash
Task: "T112 [US3] Tests en server/__tests__/routes/password_reset.route.test.ts"
Task: "T126 [US4] Tests en server/__tests__/routes/session_close.route.test.ts"
Task: "T141 [US5] Tests en server/__tests__/routes/account_deletion.route.test.ts"
Task: "T115 [US3] Tests de L6 en client/__tests__/pages/NewPasswordPage.test.tsx"
Task: "T143 [US5] Tests de L7 en client/__tests__/pages/DeleteAccountPage.test.tsx"
```

---

## Implementation Strategy

### MVP primero (US1 + US2)

La spec dice que US1 y US2 juntas forman el producto mínimo.

1. Fase 1: Setup. **Parar y validar** T017: v1 sigue andando desde `client/`.
2. Fase 2: Foundational, que bloquea todo.
3. Fase 3: US1. **Parar y validar** V1.
4. Fase 4: US2. **Parar y validar** V2 y V8.
5. Si anda, se puede publicar con `prod.docker-compose.yml`: hay cuentas y los datos se ven en cualquier dispositivo.

### Entrega incremental

1. Setup + Foundational: la base está lista.
2. US1 + US2: se valida y se publica (MVP).
3. US3: recuperar la contraseña. Se valida V3.
4. US4: cerrar sesión. Se valida V4.
5. US6: dos dispositivos a la vez. Se valida V6.
6. US5: eliminar la cuenta. Se valida V5.
7. Operación: limpieza, copias, carga y N+1 (T151–T159).
8. Polish: T160–T166 automáticos y T167–T177 manuales.

### Con más de una persona

Con Foundational y US1 terminadas:

- A hace US2 → US6;
- B hace US3 y US4;
- C hace US5 y la Fase 9.

---

## Notes

- Las tareas marcadas [P] tocan archivos distintos y no dependen de tareas sin terminar.
- La etiqueta [USn] relaciona la tarea con su historia de spec.md.
- Cada historia se puede probar sola en su checkpoint.
- Hay que comprobar que los tests fallan antes de implementar, salvo T131, que verifica endpoints de US2.
- Las tareas T167–T177 no las puede hacer un agente: necesitan celulares reales, lectores de pantalla, Safari, un SMTP real, el entorno de producción y Uptime Kuma.
- El dueño commitea a mano después de revisar. Ninguna tarea commitea.
- **Cuándo parar y preguntar** (principio 3):
  - si un texto, una regla o un comportamiento no está en spec.md, data-model.md o contracts/;
  - si una sentencia no se puede escribir con la cantidad de consultas de contracts/api.md;
  - si la prueba de carga no cumple RN8 con un solo proceso: antes de sumar réplicas o caché hay que decidirlo en el plan (research R20).
