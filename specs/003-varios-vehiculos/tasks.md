---
description: "Lista de tareas para implementar Guantera v3 — Varios vehículos en la misma cuenta"
---

# Tasks: Guantera v3 — Varios vehículos en la misma cuenta

**Input**: documentos de diseño en `specs/003-varios-vehiculos/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/api.md](./contracts/api.md), [contracts/ui.md](./contracts/ui.md), [quickstart.md](./quickstart.md). Base: [tasks.md de v2](../002-cuentas-sincronizacion/tasks.md).

**Tests**: se incluyen. El plan los pide: Jest en los dos paquetes, con PostgreSQL real en el server, conteo de consultas con 0, 1 y 20 vehículos de 100 services, concurrencia de RN5, la migración sobre datos de v2, jest-axe en las pantallas nuevas y una cobertura de 70 % o más (research R15). En cada fase, los tests van primero y tienen que fallar antes de implementar, salvo los de verificación que marca la sección siguiente.

**Organización**: las tareas están agrupadas por user story, así cada historia se puede implementar y probar por separado.

## Formato: `[ID] [P?] [Story] Descripción`

- **[P]**: se puede hacer en paralelo, porque toca otros archivos y no depende de tareas sin terminar.
- **[Story]**: la user story de la tarea (US1 a US6, como en spec.md).
- Cada tarea dice la ruta exacta de sus archivos, desde la raíz del repo.

## Decisiones de esta lista

- **La Fase 2 tiene la base de datos y toda la API**, como las fases 1 y 2 del plan. La migración `0003` saca `UNIQUE (account_id)`, y el `POST /api/vehicles` de v2 usa `ON CONFLICT (account_id)`: sin esa restricción, falla. Por eso la migración, el contador y los cinco endpoints de vehículos van juntos, con sus tests de reglas y de consultas. Del client, la Fase 2 solo agrega tipos, constantes y textos que no cambian ninguna pantalla.
- **US1 y US2 van en la misma fase** (Fase 3), como la fase 3 del plan. Comparten "Mis vehículos", Agregar vehículo, la pantalla del vehículo, las rutas y el Provider, y el client no compila con solo una de las dos. La spec dice que juntas forman el producto mínimo. Cada tarea conserva su etiqueta [US1] o [US2].
- **Orden de las demás fases**: US3, US4 y US6 (P2), y por último US5 (P3), como el plan. Las etiquetas USn son las de spec.md, por eso la Fase 6 es US6 y la Fase 7 es US5.
- **Tests de verificación**: algunos tests de las fases 5 a 7 comprueban algo que ya hicieron las fases 2 o 3, porque sin eso el client no compilaba o el contador quedaba mal: T056 (libreta), T058 y T059 (dos dispositivos), T063 y T064 (eliminar). Como T131 de v2, pueden pasar de entrada. Si alguno falla, es un bug: se corrige con ese test, que falló antes (CLAUDE.md).
- **Entre la Fase 2 y el final de la Fase 3, la app no anda en el navegador**: el client de v2 espera `vehicle` en `GET /api/me`. Los tests de los dos paquetes pasan al final de cada fase. v3 se puede usar desde el checkpoint de la Fase 3.
- **Ajustes de diseño encontrados al armar las tareas** (no cambian la spec; después de `/speckit-analyze` ya están en contracts/ui.md, data-model.md y plan.md):
  - `client/src/helpers/parseRouteId.ts`: `VehicleRoute` tiene que reconocer un `:vehicleId` que no es un entero de 1 a 2^53 − 1 (contracts/ui.md), y esa regla pura va en `helpers/`.
  - `discardFreshList` en el Provider, que llama `AccountRoute` en cualquier pantalla con sesión que no sea `#/`. Es lo que cumple "Si es otra, se descarta" de contracts/ui.md: sin esto, abrir Guantera en Eliminar cuenta y tocar Cancelar mostraría la lista de cuando se resolvió la sesión.
  - `addVehicle` del Provider devuelve el `id` del vehículo, porque Agregar vehículo lo necesita para ir a `#/vehiculos/:id`.
  - `deleteVehicle`, como `vehicleNotFound` (research R10), no borra el vehículo abierto del estado: lo olvida "Mis vehículos" al entrar, así no se ve un "Cargando…" de paso.
  - En el server: los nombres de las dos restricciones como constantes, `RequestIdString` compartido entre los esquemas, y `ServiceRecordSchema` y `VehicleSchema` fuera de `me.schema.ts`.
  - El sembrado de la prueba de carga borra primero las cuentas `carga-*` de una corrida anterior, que con el perfil de v2 tienen un solo vehículo.

## Reglas que valen para todas las tareas

Siguen todas las [reglas de la lista de v2](../002-cuentas-sincronizacion/tasks.md#reglas-que-valen-para-todas-las-tareas). Las más usadas en esta feature, y lo que suma v3:

- **Paquetes**: cada comando `npm` se corre dentro de `client/` o de `server/`. `server/` exige Node 24 (`server/.nvmrc`, con `engine-strict`) y `client/`, Node 22. Los tests del server necesitan Docker corriendo (PostgreSQL en el puerto 5433).
- **Fin de línea**: si ESLint marca cientos de `Delete ␍`, es el CRLF del checkout. Se pasan los archivos a LF; no es un error del código.
- **Sin comentarios** en ningún archivo de Guantera: ni `//`, ni `/* */`, ni JSDoc, ni pragmas. En SQL, tampoco `--` en ningún lugar del archivo: el CI busca `--` y `/*` en `server/migrations`.
- **Secretos**: nunca en el código.
- **Textos**: todo lo que ve el dueño sale de `client/src/constants/texts.ts`, copiado tal cual de contracts/ui.md. La API devuelve códigos, nunca textos.
- **Client**: alias `@/` y `@tests/`, `import type`, `interface`, tipo de retorno explícito, cada página en su carpeta PascalCase con `.tsx` y `.css`, services como objetos PascalCase exportados por defecto, `void navigate(...)` y handlers async como `onClick={() => { void handler(); }}`. Los helpers de una función exportan esa función. `constants/` solo tiene datos. Los tipos exportados van en `client/src/types/`.
- **Server**: archivos en `snake_case` con sufijo; services, DAOs y controllers son objetos PascalCase exportados por defecto; `x.helper.ts` exporta un solo objeto `xHelper` y `x_y.helper.ts`, `xYHelper`; las rutas son plugins de Fastify registrados con `prefix: "/api"`; los tipos exportados van en `server/src/types/`.
- **SQL** (research R2–R7):
  - siempre con parámetros `$1`, `$2`…;
  - cada endpoint tiene la cantidad fija de sentencias de [contracts/api.md](./contracts/api.md#consultas-por-endpoint). Nunca se llama a un DAO ni a `Db` dentro de un bucle o de un `map`/`forEach`;
  - cada método de DAO recibe como último parámetro `executor: Queryable = Db`;
  - **nunca se inserta en `vehicles` sin subir `accounts.vehicle_count` en la misma sentencia, ni se borra sin bajarlo** (research R2). Vale también para los tests y el sembrado. La única excepción es T002, que prueba las restricciones de la migración dentro de una transacción que se deshace.
- **Resultados en el server**: los services devuelven `{ ok: true, value }` o `{ ok: false, code }`. Solo los errores inesperados se lanzan.
- **Tests del client**: como en v2. Los services de red se mockean con `jest.mock("@/services/vehicleService")` y las fábricas de `client/__tests__/__mocks__/vehicle.mock.ts`. `resetMocks: true` sigue activo. Los nombres de los tests siguen en inglés (`"should …"`), como los que ya están.
- **Tests del server**: como en v2, contra PostgreSQL real, con `beforeEach(resetDatabase)` y nombres en español. La cantidad de sentencias se cuenta con `countQueries()`. Después de cada cambio de vehículos se comprueba el invariante de data-model.md con `readVehicleCount()` (T008). Los pedidos "a la vez" se mandan con `Promise.all` de `send`.
- **Mover archivos**: las páginas y tests que se renombran se mueven sin Git. El dueño registra el cambio con `git mv` al commitear (research R12).
- **Formato**: antes de dar por terminada una tarea, `npm run lint` tiene que pasar en el paquete que tocó.
- **Commits**: el dueño commitea a mano. Ninguna tarea commitea.

---

## Fase 1: Setup (infraestructura compartida)

**Propósito**: confirmar que la rama parte de un estado sano. v3 no suma dependencias, carpetas ni configuración (plan, Technical Context).

- [X] T001 Comprobar el punto de partida en la rama `003-varios-vehiculos`, antes de cambiar nada: `npm run lint`, `npm run type-check` y `npm test` en `client/` (Node 22) y en `server/` (Node 24, con Docker corriendo). Si algo falla antes de empezar, se avisa al dueño y no se arregla dentro de esta lista sin que lo decida.

---

## Fase 2: Foundational (requisitos que bloquean todo)

**Propósito**: la migración `0003`, el contador de vehículos, los tipos, el helper de errores de PostgreSQL y la API completa de v3, con sus tests (fases 1 y 2 del plan). Del client, solo lo que no cambia ninguna pantalla.

**⚠️ CRITICAL**: ninguna historia puede empezar hasta terminar esta fase.

### Server: base de datos

- [X] T002 [P] Tests de la migración en `server/__tests__/migrations/migrate.test.ts` (FR-011, SC-007, research R8):
  - "registra las migraciones en schema_migrations" incluye también `0003_varios_vehiculos.sql`.
  - En la base de tests ya migrada: `vehicles` tiene las restricciones `vehicles_account_id_plate_key` y `vehicles_account_id_request_id_key` y ya no tiene `vehicles_account_id_key` (consulta a `pg_constraint` con `conrelid = 'vehicles'::regclass`); `vehicles.request_id` es `uuid` y `NOT NULL`; `accounts.vehicle_count` es `smallint`, `NOT NULL` y con default `0` (consulta a `information_schema.columns`).
  - **Datos de v2**: dentro de `Db.transaction(async (tx) => { …; return { commit: false, value: undefined }; })`, así no queda nada:
    1. `CREATE SCHEMA migracion_v2` y `SET LOCAL search_path TO migracion_v2`;
    2. correr el contenido de `0001_init.sql` y `0002_email_sends_kind.sql`, leídos con `readFile` de `path.resolve(process.cwd(), "migrations")`;
    3. insertar con SQL una cuenta con el vehículo `AB 123 CD` y 3 services, y otra cuenta sin vehículo (sin `request_id`, como en v2);
    4. correr el contenido de `0003_varios_vehiculos.sql`;
    5. comprobar: `vehicle_count` es 1 en la cuenta con vehículo y 0 en la otra; el vehículo conserva su `id` y su patente; los 3 services conservan sus `id` y su `vehicle_id`; el vehículo tiene `request_id`; se puede insertar otro vehículo `AC 456 DE` en la misma cuenta; insertar otra vez `AB 123 CD` en esa cuenta falla con código `23505`; y `UPDATE accounts SET vehicle_count = 21` falla con `23514`.
  - "crea las 8 tablas" no cambia. Los tests nuevos fallan antes de T003.
- [X] T003 Crear `server/migrations/0003_varios_vehiculos.sql` con las ocho sentencias de [data-model.md](./data-model.md#migración-0003), en ese orden y sin comentarios ni `--`:
  - `ALTER TABLE accounts ADD COLUMN vehicle_count smallint NOT NULL DEFAULT 0 CHECK (vehicle_count BETWEEN 0 AND 20);`
  - `UPDATE accounts SET vehicle_count = 1 WHERE id IN (SELECT account_id FROM vehicles);`
  - `ALTER TABLE vehicles DROP CONSTRAINT vehicles_account_id_key;`
  - `ALTER TABLE vehicles ADD COLUMN request_id uuid;`, `UPDATE vehicles SET request_id = gen_random_uuid();` y `ALTER TABLE vehicles ALTER COLUMN request_id SET NOT NULL;`
  - `ALTER TABLE vehicles ADD CONSTRAINT vehicles_account_id_plate_key UNIQUE (account_id, plate);` y `ALTER TABLE vehicles ADD CONSTRAINT vehicles_account_id_request_id_key UNIQUE (account_id, request_id);`

  No cambia ningún `id`, ningún service ni el `CHECK (char_length(plate) <= 9)` de la patente. Depende de T002.

### Server: constantes, tipos y helper

- [X] T004 [P] Constantes del server:
  - `server/src/constants/vars.constant.ts`: `MAX_VEHICLES = 20`, `VEHICLE_PLATE_KEY = "vehicles_account_id_plate_key"` y `VEHICLE_REQUEST_KEY = "vehicles_account_id_request_id_key"`.
  - `server/src/constants/codes.constant.ts`: `plateTaken: 409` y `vehicleLimitReached: 409` en `ERROR_STATUS`, junto a `emailTaken` ([contracts/api.md](./contracts/api.md#errores-nuevos)).
- [X] T005 [P] Tipos en `server/src/types/app.ts`: `VehicleSummary { id: number; plate: string; recordCount: number }` y `Me { email: string; vehicles: VehicleSummary[] }`, que reemplaza a `vehicle: Vehicle | null`. `Vehicle` y `ServiceRecord` no cambian. El type-check del server vuelve a pasar con T015.
- [X] T006 [P] Tests de `dbErrorHelper` en `server/__tests__/helpers/db_error.helper.test.ts` (research R3):
  - `isUniqueViolation(error, constraint)`: `true` con `{ code: "23505", constraint: "vehicles_account_id_plate_key" }` y ese nombre; `false` con otro nombre de restricción, con `code: "23503"`, con `null`, con un texto y con un `Error` sin `code`.
  - `isForeignKeyViolation(error)`: `true` con `{ code: "23503" }`; `false` con `"23505"`, `null`, un texto y un `Error` sin `code`.
  - Fallan antes de T007.
- [X] T007 Crear `server/src/helpers/db_error.helper.ts`, que exporta `dbErrorHelper = { isUniqueViolation, isForeignKeyViolation }`. Cambiar `server/src/services/service_record.service.ts` para que use `dbErrorHelper.isForeignKeyViolation` y borrar su función suelta `isForeignKeyViolation`. `server/__tests__/routes/service_record.route.test.ts` sigue pasando. Depende de T006.

### Server: datos de prueba

- [X] T008 Actualizar `server/__tests__/__mocks__/session.mock.ts` para el contador (research R2, quickstart "Datos de prueba"). Depende de T003.
  - `seedVehicle(accountId, plate)`: una sola sentencia que sube el contador y agrega el vehículo, `WITH a AS (UPDATE accounts SET vehicle_count = vehicle_count + 1 WHERE id = $1 RETURNING id) INSERT INTO vehicles (account_id, plate, request_id) SELECT id, $2, gen_random_uuid() FROM a RETURNING id`. Devuelve el `id`, como hasta ahora.
  - `seedVehicles(accountId, count)` (nuevo): agrega `count` vehículos (`chr(65 + i) || 'Z ' || lpad(i::text, 3, '0') || ' ZZ'`, de `AZ 000 ZZ` en adelante) con `generate_series(0, $2::int - 1)` y sube el contador en la misma sentencia. Devuelve los `id` en orden.
  - `seedServicesInAccount(accountId, count)` (nuevo): carga `count` services en cada vehículo de la cuenta con un solo `INSERT … SELECT` sobre `vehicles` y `generate_series`, como `seedServices`. Así los tests no hacen `await` en un bucle.
  - `readVehicleCount(accountId)` (nuevo): devuelve `{ counter, rows }`, con `accounts.vehicle_count` y la cantidad de filas de `vehicles` de la cuenta, para comprobar el invariante de [data-model.md](./data-model.md#accounts).

### Server: tests de la API

> Se escriben antes de T014–T018 y tienen que fallar. Dependen de T008.

- [X] T009 [P] Reescribir `server/__tests__/routes/me.route.test.ts` para la lista resumida (FR-001, FR-003, FR-014, RN3, research R6 y R7):
  - sin cookie → `401 noSession` (sigue);
  - cuenta sin vehículos → `{ email: "ana@mail.com", vehicles: [] }` (CL7);
  - con `AB 123 CD` (5 services), `A 123 BCD` (0) y `123 ABC` (1) → `vehicles` en el orden en que se agregaron, con `recordCount` 5, 0 y 1 (CA4); cada vehículo tiene exactamente las claves `id`, `plate` y `recordCount`, y la respuesta no trae services (FR-016 de v2);
  - después de corregir la patente del primero con `PATCH`, sigue primero con el mismo `id` (FR-007);
  - la misma cantidad de sentencias, 2 (S + 1), con 0 vehículos, con 1 y con 20 vehículos de 100 services (`seedVehicles` y `seedServicesInAccount`), y en este último caso cada `recordCount` es 100;
  - la cookie se renueva con el mismo token (sigue);
  - Ana y Juan con la misma patente: cada uno ve solo su lista y sus cantidades (RN6 de v2).
- [X] T010 [P] Agregar a `server/__tests__/routes/vehicle.route.test.ts` el `describe("GET /api/vehicles/:vehicleId")` (FR-004, FR-006, CL8, research R6):
  - `200` con `{ id, plate, records }`, los services ordenados por `id` y sin campos de más;
  - 2 sentencias con 1 y con 100 services;
  - en una cuenta con 20 vehículos, trae solo los services del vehículo pedido;
  - el vehículo de otra cuenta y uno que no existe → `404` con el cuerpo exacto `{ "code": "vehicleNotFound" }`, sin ningún dato;
  - `abc`, `0` y `9007199254740992` → `400 invalidPayload`; sin cookie → `401 noSession`;
  - la respuesta tiene `Cache-Control: no-store` una sola vez (comprobación de T168 de v2).
- [X] T011 Reescribir el `describe("POST /api/vehicles")` en `server/__tests__/routes/vehicle.route.test.ts` (mismo archivo que T010), con cuerpo `{ requestId, plate }` (FR-002, RN1, RN2, research R2–R4). Después de cada caso, `readVehicleCount` da `counter === rows`:
  - agrega `AB 123 CD` → `201` con `{ id, plate }`, en 2 sentencias, y la cuenta queda con `vehicle_count` 1;
  - un segundo vehículo → `201`, y queda segundo en `GET /api/me` con `recordCount` 0 (CA3);
  - el mismo `requestId` otra vez → `200` con el mismo `{ id, plate }`, en 3 sentencias, sin otro vehículo y con el contador igual;
  - otro `requestId` con una patente que ya está en la cuenta → `409 plateTaken`, en 3 sentencias, sin cambios (CA9, CL1);
  - con 19 vehículos (`seedVehicles`) → `201` y el contador en 20 (escenario 7 de US1);
  - con 20 → `409 vehicleLimitReached`, en 3 sentencias, sin fila nueva (CA11, CL3); con 20 y la patente repetida, también `vehicleLimitReached` (RN1);
  - con 20, repetir el `requestId` del vehículo número 20 → `200` con ese vehículo (research R4);
  - eliminar `AB 123 CD` y volver a agregarlo → `201` con otro `id`, sin services y último en la lista (CL12);
  - la misma patente en dos cuentas → `201` en las dos, y los 5 services de Ana siguen siendo solo de Ana (escenario 11 de US1, RN6 de v2);
  - `400 invalidPayload` con la patente sin normalizar (`"ab 123 cd"`), sin `requestId`, con un `requestId` en mayúsculas o que no es un UUID, y con campos de más; `401 noSession` sin cookie.

  Se borra el test "conserva el id y los services si ya había un vehículo (CL22)", que RN5 reemplaza.
- [X] T012 Ampliar en `server/__tests__/routes/vehicle.route.test.ts` (mismo archivo que T010) los `describe` de `PATCH` y `DELETE` (FR-007, FR-008, RN1, RN2, CL2, CL9, CL14):
  - **PATCH**: corrige en 2 sentencias (sigue); a la patente de otro vehículo de la cuenta → `409 plateTaken`, y queda la anterior (CA10, CL2); a la misma patente → `200` (CL9); corregir no cambia el `id` ni el orden en `GET /api/me`; `404 vehicleNotFound` con otra cuenta o un vehículo que no existe (siguen).
  - **DELETE**: `204` en 2 sentencias, y el contador baja en 1; otra vez → `204` y el contador no cambia (CL14); el vehículo de otra cuenta → `204`, y ese vehículo y su contador siguen; los demás vehículos de la cuenta conservan todos sus services (FR-008); con 20, eliminar uno deja 19 y después `POST` agrega otro (escenario 8 de US5); `400 invalidPayload` con un id inválido (sigue).
- [X] T013 [P] Pasar a la forma de v3 los demás tests del server que usan `GET /api/me` o `POST /api/vehicles`:
  - `server/__tests__/routes/account.route.test.ts` y `server/__tests__/routes/session.route.test.ts`: `{ email: "ana@mail.com", vehicles: [] }` en lugar de `vehicle: null`;
  - `server/__tests__/routes/account_deletion.route.test.ts`: lo mismo;
  - `server/__tests__/routes/devices.route.test.ts`: lo que leía de `me.vehicle` se lee con `GET /api/vehicles/:vehicleId`, y cada `POST /api/vehicles` lleva `requestId`;
  - `server/__tests__/routes/concurrency.route.test.ts`: los `.json().vehicle.records` pasan a `GET /api/vehicles/:vehicleId`; se borra "dos registros de patente a la vez dejan un solo vehículo con el mismo id (CL22)", que reemplaza T058; "un vehículo vuelto a registrar tiene otro id…" pasa a usar `POST` con `requestId`, `DELETE` y otro `POST`, y comprueba que el `id` viejo responde `404 vehicleNotFound` en `GET /api/vehicles/:id` y al cargar un service.

### Server: API

- [X] T014 Esquemas TypeBox (research R6, [contracts/api.md](./contracts/api.md#capas-del-server)):
  - `server/src/schemas/service_record.schema.ts`: define acá `ServiceRecordSchema` (sale de `me.schema.ts`, se borra el reexport) y exporta `RequestIdString`, el `Type.String` con el patrón `^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$` que ya usa `NewServiceRecordBody`.
  - `server/src/schemas/vehicle.schema.ts`: `AddVehicleBody = Type.Object({ requestId: RequestIdString, plate: Type.String({ maxLength: 9 }) }, { additionalProperties: false })` y `VehicleSchema` (sale de `me.schema.ts`: `id`, `plate` y `records: Type.Array(ServiceRecordSchema)`). `PlateBody`, `VehicleParams` y `VehicleResponse` no cambian.
  - `server/src/schemas/me.schema.ts`: `VehicleSummarySchema = Type.Object({ id: Type.Integer(), plate: Type.String(), recordCount: Type.Integer() })` y `MeSchema = Type.Object({ email: Type.String(), vehicles: Type.Array(VehicleSummarySchema) })`.
- [X] T015 Reescribir `VehicleDAO` en `server/src/daos/vehicle.dao.ts` con el SQL de [data-model.md](./data-model.md#operaciones), una sentencia por método. Depende de T003–T005.
  - `findMe(accountId)` → `Me | null`: `SELECT a.email, COALESCE((SELECT json_agg(json_build_object('id', v.id, 'plate', v.plate, 'recordCount', (SELECT count(*) FROM services s WHERE s.vehicle_id = v.id)) ORDER BY v.id) FROM vehicles v WHERE v.account_id = a.id), '[]'::json) AS vehicles FROM accounts a WHERE a.id = $1`. Sin fila → `null`.
  - `findById(vehicleId, accountId)` → `Vehicle | null`: `SELECT v.id, v.plate, COALESCE((SELECT json_agg(json_build_object('id', s.id, 'date', s.date, 'km', s.km, 'workDone', s.work_done, 'costCents', s.cost_cents) ORDER BY s.id) FROM services s WHERE s.vehicle_id = v.id), '[]'::json) AS records FROM vehicles v WHERE v.id = $1 AND v.account_id = $2`.
  - `add(accountId, plate, requestId, maxVehicles)` → `{ id, plate } | null`: `WITH a AS (UPDATE accounts SET vehicle_count = vehicle_count + 1 WHERE id = $1 AND vehicle_count < $4 RETURNING id) INSERT INTO vehicles (account_id, plate, request_id) SELECT id, $2, $3 FROM a RETURNING id, plate`. Sin fila → `null` (la cuenta ya tiene el máximo). El error `23505` no se atrapa acá.
  - `findByRequestId(accountId, requestId)` → `{ id, plate } | null`: `SELECT id, plate FROM vehicles WHERE account_id = $1 AND request_id = $2`.
  - `updatePlate` no cambia.
  - `delete(vehicleId, accountId)`: `WITH d AS (DELETE FROM vehicles WHERE id = $1 AND account_id = $2 RETURNING account_id) UPDATE accounts SET vehicle_count = vehicle_count - 1 WHERE id IN (SELECT account_id FROM d)`.
  - Se borran `register` y `MeRow`.
- [X] T016 Reescribir `VehicleService` en `server/src/services/vehicle.service.ts` (research R2–R5). Depende de T007 y T015.
  - `getMe(account)`: como en v2, con la forma nueva. Sin fila → `sessionClosed`.
  - `getVehicle(account, vehicleId)` → `Result<Vehicle>`: sin fila → `vehicleNotFound`.
  - `add(account, requestId, plate)` → `Result<{ vehicle: { id, plate }; created: boolean }>`:
    1. patente sin normalizar (`plateHelper.isNormalizedPlate`) → `invalidPayload`;
    2. `VehicleDAO.add(account.id, plate, requestId, MAX_VEHICLES)`. Con fila → `created: true`. Si lanza un error y `dbErrorHelper.isUniqueViolation` reconoce `VEHICLE_PLATE_KEY` o `VEHICLE_REQUEST_KEY`, se anota que hubo choque; cualquier otro error se vuelve a lanzar;
    3. sin fila o con choque, `VehicleDAO.findByRequestId(account.id, requestId)`. Con fila → `created: false` (repetición, `200`). Sin fila → `plateTaken` si hubo choque, `vehicleLimitReached` si no.
  - `updatePlate(account, vehicleId, plate)`: como en v2, y el `23505` de `VEHICLE_PLATE_KEY` → `plateTaken`.
  - `delete(account, vehicleId)`: no cambia.
  - Se borra `register`.
- [X] T017 Actualizar `VehicleController` en `server/src/controllers/vehicle.controller.ts`. Depende de T014 y T016.
  - `getVehicle`: `idHelper.parseId` del parámetro (`null` → `replyHelper.sendInvalidPayload`), `VehicleService.getVehicle` y `200` con el vehículo.
  - `add`: recibe `AddVehicleBody` y responde `201` si `created`, `200` si no, siempre con `{ id, plate }`.
  - `updatePlate` y `delete` no cambian. Se borra `register`. `MeController` no cambia.
- [X] T018 Rutas en `server/src/routes/vehicle.route.ts`. Depende de T017.
  - `GET /vehicles/:vehicleId` con `onRequest: [app.requireSession]`, `params: VehicleParams` y `response: { 200: VehicleSchema }` → `VehicleController.getVehicle`.
  - `POST /vehicles` con `body: AddVehicleBody` y `response: { 200: VehicleResponse, 201: VehicleResponse }` → `VehicleController.add`.
  - `server/src/routes/me.route.ts` no cambia: toma el `MeSchema` nuevo.
- [X] T019 Checkpoint del server: `npm run lint`, `npm run type-check` y `npm test` en `server/` pasan, con T002, T006 y T009–T013 en verde. `grep -rnE "VehicleService\.register|VehicleDAO\.register|VehicleController\.register|ON CONFLICT \(account_id\)" server/src server/__tests__` no encuentra nada.

### Client: lo que no cambia ninguna pantalla

- [X] T020 [P] Tipos y constantes del client que solo agregan:
  - `client/src/types/api.ts`: `ApiErrorCode` suma `"plateTaken"` y `"vehicleLimitReached"`;
  - `client/src/types/app.ts`: suma `VehicleSummary { id: number; plate: string; recordCount: number }` (`Me` cambia en T036);
  - `client/src/constants/vars.ts`: `MAX_VEHICLES = 20`.
- [X] T021 [P] Tests de textos en `client/__tests__/constants/texts.test.ts`: un bloque `describe("v3 messages")` con los textos exactos de [contracts/ui.md](./contracts/ui.md#se-agregan): `myVehiclesTitle` "Mis vehículos", `addVehicle` "Agregar vehículo", `noVehicles` "Todavía no agregaste ningún vehículo.", `vehicleLimitReached` "Llegaste al máximo de 20 vehículos.", `plateTaken` "Ya tenés un vehículo con esa patente.", `backToMyVehicles` "Volver a Mis vehículos", `vehicleOneRecord` "1 service", `vehicleNoRecords` "Sin services", `vehicleRecordCount("1.000")` → "1.000 services" y `vehicleItem("AB 123 CD", "5 services")` → "AB 123 CD · 5 services", con el punto medio U+00B7 entre dos espacios. Fallan antes de T022.
- [X] T022 Agregar esas claves a `client/src/constants/texts.ts`: los textos fijos junto a los de v2 y las funciones `vehicleItem(plate: string, count: string)` y `vehicleRecordCount(n: string)` al final, con las demás. `plateTitle`, `goHome` y `deleteAccountQuestion` todavía no cambian (T043, T045 y T066). Depende de T021.

**Checkpoint**: `npm run lint`, `npm run type-check` y `npm test` pasan en los dos paquetes. El server ya es v3; el client todavía muestra las pantallas de v2.

---

## Fase 3: User Stories 1 y 2 - Agregar vehículos y ver mis vehículos (Priority: P1) 🎯 MVP

**Goal**: al entrar se ve "Mis vehículos" con la patente y la cantidad de services de cada vehículo, en el orden en que se agregaron. Desde ahí se agrega un vehículo (hasta 20, sin patentes repetidas) o se abre uno, que tiene su propia dirección `#/vehiculos/:vehicleId`. "Entraste como", Cerrar sesión y Eliminar cuenta quedan solo en "Mis vehículos" (FR-001–FR-004, FR-006, FR-009, FR-011, FR-014, FR-015, RN1–RN3).

**Independent Test**:

- **US1**: con una cuenta nueva, agregar patentes válidas, inválidas, repetidas y hasta pasar el máximo, y revisar qué queda en "Mis vehículos" (V1 de quickstart.md).
- **US2**: con una cuenta con varios vehículos y distinta cantidad de services, iniciar sesión, revisar la lista, abrir cada vehículo, actualizar la pantalla y abrir direcciones de vehículos eliminados o de otra cuenta (V2 y V8 de quickstart.md).

### Tests for User Stories 1 y 2 ⚠️

> **NOTE: escribir estos tests primero y comprobar que fallan antes de implementar.** T023 va antes que los demás, porque todos usan sus fábricas.

- [X] T023 [US1] Actualizar las fábricas de `client/__tests__/__mocks__/vehicle.mock.ts`:
  - `createMockVehicleSummary(overrides?)` → por defecto `{ id: 42, plate: "AB 123 CD", recordCount: 3 }`, que coincide con `createMockVehicle()`;
  - `createMockVehicleSummaries()` → `AB 123 CD` (42, 3 services), `A 123 BCD` (57, 0) y `123 ABC` (61, 1), en ese orden;
  - `createMockFullVehicleList()` → 20 resúmenes, ids 1 a 20, patentes `AZ 000 ZZ`, `BZ 001 ZZ`…;
  - `createMockMe(vehicles = createMockVehicleSummaries())` → `{ email: "ana@mail.com", vehicles }`;
  - `createMockVehicle()` y `createMockEmptyVehicle()` siguen igual.
- [X] T024 [P] [US2] Tests de `formatVehicleItem` en `client/__tests__/helpers/formatVehicleItem.test.ts` ([contracts/ui.md](./contracts/ui.md#se-agregan), RN3, CL11): 0 → "123 ABC · Sin services", 1 → "A 123 BCD · 1 service", 2 → "· 2 services", 5 → "AB 123 CD · 5 services", 1000 → "AB 123 CD · 1.000 services" y 1234567 → "· 1.234.567 services".
- [X] T025 [P] [US2] Tests de `parseRouteId` en `client/__tests__/helpers/parseRouteId.test.ts`: `"1"` → 1, `"42"` → 42 y `"9007199254740991"` → ese número; `null` para `""`, `"0"`, `"01"`, `"-1"`, `"1.5"`, `"1e3"`, `" 1"`, `"abc"` y `"9007199254740992"`.
- [X] T026 [P] [US1] Reescribir `client/__tests__/services/vehicleService.test.ts`: `getMe()` hace `GET /me`; `getVehicle(42)` hace `GET /vehicles/42`; `addVehicle(requestId, "AB 123 CD")` hace `POST /vehicles` con `{ requestId, plate: "AB 123 CD" }`. Se borran los tests de `registerPlate`. Los de `updatePlate`, `deleteVehicle` y los services siguen.
- [X] T027 [P] [US1] Reescribir `client/__tests__/contexts/GuanteraProvider.test.tsx` para el estado de v3 ([contracts/ui.md](./contracts/ui.md#estado-y-pedidos), research R10):
  - **Al montarse**: un solo `getMe`; `signedIn` con `email` y `vehicles`, y `vehicle` en `null`; `noSession`, `sessionClosed` y `loadError` con Reintentar, como en v2.
  - **`enterMyVehicles`**: la primera llamada después de montarse devuelve `{ ok: true }` sin otro pedido (RN4); la segunda pide `getMe` y actualiza `vehicles` (FR-014); después de `discardFreshList()`, también pide; siempre deja `vehicle` en `null`; sin conexión → `{ ok: false, reason: "network" }`; `sessionClosed` → `signedOut` con el aviso.
  - **`openVehicle(id)`**: pide `getVehicle(id)` y deja ese vehículo en el estado; con ese mismo `id` ya abierto, no pide nada; `404` → `vehicleNotFound` sin cambiar el estado; sin conexión → `network`.
  - **`addVehicle(requestId, plate)`**: con `201` o `200` devuelve `{ ok: true, vehicleId }` y deja `{ id, plate, records: [] }` como vehículo abierto; `409 plateTaken` y `409 vehicleLimitReached` → esos motivos; sin conexión → `network`.
  - **`updatePlate`**: `409 plateTaken` → `plateTaken`, y la patente del estado no cambia.
  - **`vehicleNotFound` en cualquier acción**: devuelve el motivo y **no** toca el vehículo abierto (reemplaza "should leave the vehicle in null on 404 vehicleNotFound").
  - **`deleteVehicle`**: llama a `deleteVehicle(vehicle.id)` y devuelve `{ ok: true }`; el vehículo sigue en el estado hasta `enterMyVehicles`.
  - **`fetchLatest`**: pide `getVehicle(vehicle.id)`, nunca `getMe`, y devuelve el vehículo sin cambiar el estado; `404` → `vehicleNotFound`; sin conexión → `network`.
  - Se borran los tests de `registerPlate`. Los de `addRecord`, `updateRecord`, `deleteRecord` y `endSession` siguen.
- [X] T028 [P] [US2] Reescribir `client/__tests__/router/VehicleRoute.test.tsx` ([contracts/ui.md](./contracts/ui.md#rutas), research R11):
  - en `/vehiculos/42`, "Cargando…" en `role="status"` mientras `getVehicle` no responde, y después la pantalla hija;
  - `404` → "No encontramos lo que buscás." con Volver a Mis vehículos, sin la patente ni ningún otro dato (CL8, CL13);
  - `/vehiculos/abc` y `/vehiculos/0` → lo mismo, sin llamar a `getVehicle`;
  - sin conexión → `loadError` en `role="alert"` y Reintentar, que vuelve a pedir y muestra la pantalla;
  - con el vehículo ya abierto (después de `addVehicle`), no pide nada;
  - pasar a una ruta hija y volver no vuelve a pedir: `getVehicle` se llama una sola vez;
  - `sessionClosed` → Iniciá sesión con el aviso.
- [X] T029 [P] [US2] Tests de "Mis vehículos" en `client/__tests__/pages/MyVehiclesPage.test.tsx` (nuevo; [contracts/ui.md](./contracts/ui.md#mis-vehículos-myvehiclespage-), RN1, RN3, FR-009, FR-015):
  - el `<h1>` "Mis vehículos" recibe el foco; el orden en el DOM es el de RN3: título, "Entraste como ana@mail.com", Cerrar sesión, Eliminar cuenta, Agregar vehículo y la lista (FR-009, 2.4.3);
  - la lista es un `<ul>` con un enlace por vehículo, en el orden de la API: "AB 123 CD · 3 services" a `/vehiculos/42`, "A 123 BCD · Sin services" y "123 ABC · 1 service" (CA4); con 1.000 services, "· 1.000 services" (CL11); cada `<li>` tiene un solo control, el enlace (FR-003);
  - sin vehículos: "Todavía no agregaste ningún vehículo." y Agregar vehículo, sin `<ul>`, con "Entraste como" y los dos botones de la cuenta (CA2, CL7);
  - mientras se pide la lista: "Cargando…" en `role="status"`, con "Entraste como" visible y sin la lista anterior;
  - sin conexión: "No se pudo cargar…" en `role="alert"` con Reintentar, que vuelve a pedir (CL17, escenario 10 de US2);
  - con 20: Agregar vehículo muestra "Llegaste al máximo de 20 vehículos." en `role="alert"`, no navega, el foco queda en el botón y la lista sigue con 20 (CA11, CL3); con menos de 20, va a `/vehiculos/nuevo`;
  - al llegar con `{ notice: "vehicleDeletedElsewhere" }` o `{ notice: "vehicleLimitReached" }`, el texto aparece en el `role="alert"` y se va al tocar Agregar vehículo o Reintentar;
  - jest-axe sin violaciones: cargando, con error, sin vehículos y con 20.
- [X] T030 [P] [US1] Tests de Agregar vehículo en `client/__tests__/pages/AddVehiclePage.test.tsx`, que sale de `client/__tests__/pages/PlatePage.test.tsx` (se borra) ([contracts/ui.md](./contracts/ui.md#agregar-vehículo-addvehiclepage-vehiculosnuevo), FR-002, FR-015):
  - el `<h1>` "Agregar vehículo" recibe el foco; el campo Patente tiene `autocapitalize="characters"`, `autocorrect="off"`, `spellcheck="false"` y `autocomplete="off"`; no hay "Entraste como" ni Cerrar sesión;
  - vacía o "AB 12 CD" → `plateInvalid` al lado del campo, con `aria-invalid`, el foco en el campo y sin pedido (escenario 5 de US1);
  - "ab-123-cd" → `addVehicle(requestId, "AB 123 CD")` y va a `/vehiculos/<id>` con `replace` (escenario 3);
  - sin conexión → `saveError` en `role="alert"` y la patente escrita queda (CL18); el segundo intento usa el mismo `requestId` (research R4);
  - `plateTaken` → el texto al lado del campo, con `aria-invalid` y el foco en el campo (CA9, CL1);
  - `vehicleLimitReached` → el texto en el `role="alert"` del formulario (CL10);
  - dos toques seguidos en Guardar → un solo pedido y "Guardando…" (escenario 10, FR-025 de v2);
  - Cancelar → `/` sin pedido ni confirmación (escenario 9);
  - si la lista del estado ya tiene 20, va a `/` con `replace` y `{ notice: "vehicleLimitReached" }`, sin mostrar el formulario;
  - `sessionClosed` → Iniciá sesión con el aviso;
  - jest-axe sin violaciones con `plateInvalid` y con `plateTaken`.
- [X] T031 [P] [US2] Tests de la pantalla del vehículo en `client/__tests__/pages/VehiclePage.test.tsx`, que sale de `client/__tests__/pages/HomePage.test.tsx` (se borra) ([contracts/ui.md](./contracts/ui.md#pantalla-del-vehículo-vehiclepage-antes-homepage)):
  - no muestra "Entraste como", Cerrar sesión ni Eliminar cuenta (FR-009, escenario 8 de US2);
  - Cargar service → `/vehiculos/42/services/nuevo`; Editar de un service → `/vehiculos/42/services/1/editar`; Corregir patente → `/vehiculos/42/patente/corregir` (CA5);
  - Eliminar vehículo confirmado → `/` con `replace` y sin aviso (FR-008); sin conexión, el diálogo se cierra y aparece `saveError`, como en v2;
  - eliminar un service con `vehicleNotFound` → `/` con `{ notice: "vehicleDeletedElsewhere" }`;
  - el resto de los tests de v2 se mantienen: la patente en el `<h1>` con el foco, la lista en el orden de RN6 de v1, los diálogos, `serviceDeletedElsewhere` y la libreta (con `getVehicle` en lugar de `getMe`); jest-axe sin violaciones.
- [X] T032 [P] [US2] Actualizar `client/__tests__/pages/NotFoundPage.test.tsx`: el botón dice "Volver a Mis vehículos" y va a `/` con `replace`; no aparece "Ir al inicio" (CL8).
- [X] T033 [P] [US2] Pasar a las rutas nuevas `client/__tests__/pages/EditPlatePage.test.tsx` y `client/__tests__/pages/ServiceRecordFormPage.test.tsx`: se montan en `/vehiculos/42/patente/corregir`, `/vehiculos/42/services/nuevo` y `/vehiculos/42/services/1/editar`, con el vehículo que trae `getVehicle`; `vehicleNotFound` al guardar → `/` con `vehicleDeletedElsewhere`; `serviceNotFound` → `/vehiculos/42` con `{ notice: "serviceDeletedElsewhere" }`, ya no `/`; editar un service que no está en el vehículo → "No encontramos lo que buscás." (research R11).
- [X] T034 [P] [US2] Pasar a `createMockMe(vehicles)` los tests que usan la forma de v2 (`createMockMe(null)` → `createMockMe([])`, `createMockMe(vehicle)` → una lista de resúmenes): `client/__tests__/components/SessionBar.test.tsx`, `client/__tests__/pages/DeleteAccountPage.test.tsx`, `client/__tests__/pages/EmailConfirmationLinkPage.test.tsx`, `client/__tests__/pages/LoginPage.test.tsx`, `client/__tests__/pages/NewPasswordPage.test.tsx`, `client/__tests__/router/AccountRoute.test.tsx`, `client/__tests__/router/GuestRoute.test.tsx` y `client/__tests__/services/apiService.test.ts`. En `AccountRoute.test.tsx`, sumar: con sesión, en una ruta que no es `/`, llama a `discardFreshList`; en `/`, no.
- [X] T035 [P] [US2] Reescribir `client/__tests__/router/GuanteraRouter.test.tsx` con `renderApp` (FR-001, FR-006, CL20, research R9 y R10):
  - **con sesión**: `/` muestra "Mis vehículos" con un solo `getMe` (CA1, RN4); `/vehiculos/nuevo` muestra Agregar vehículo; `/vehiculos/42` muestra AB 123 CD con `getVehicle(42)`, y volver a montar la app en esa dirección lo sigue mostrando (CA8); `/services/nuevo`, `/patente/corregir` y una ruta desconocida van a `/`;
  - **agregar**: desde "Mis vehículos" sin vehículos, Agregar vehículo, "ab-123-cd" y Guardar → la pantalla de AB 123 CD con "Todavía no cargaste ningún service." y sin `getVehicle`; Atrás → "Mis vehículos", no el formulario, con un `getMe` nuevo (escenarios 3 y 4 de US1);
  - **abrir y volver**: tocar AB 123 CD → su pantalla con `getVehicle(42)`; Atrás → "Mis vehículos" con un `getMe` nuevo (FR-014); abrir Guantera directo en `/vehiculos/42` y después ir a `/` → dos `getMe` en total ([contracts/ui.md](./contracts/ui.md#estado-y-pedidos)); abrir en `/eliminar-cuenta` y tocar Cancelar → "Mis vehículos" con un `getMe` nuevo;
  - **no encontrado**: `/vehiculos/42/services/999/editar` → "No encontramos lo que buscás."; Volver a Mis vehículos → `/`;
  - **eliminar el vehículo**: desde su pantalla → "Mis vehículos", que vuelve a pedir la lista;
  - **sin sesión**: `/vehiculos/42` → Iniciá sesión; después de entrar, "Mis vehículos" y no AB 123 CD (CL20, escenario 6 de US2); el enlace de confirmación termina en "Mis vehículos" con "Todavía no agregaste ningún vehículo." y "Entraste como" (CA2); `/recuperar-contrasena` con sesión → `/`;
  - Cerrar sesión y Eliminar cuenta se tocan desde "Mis vehículos" (los `describe` de logout y delete account de v2 pasan a esa pantalla).

### Implementation for User Stories 1 y 2

- [X] T036 [US1] Tipos del client para v3. Depende de T020.
  - `client/src/types/app.ts`: `Me { email: string; vehicles: VehicleSummary[] }`; `NoticeKey` suma `"vehicleLimitReached"`.
  - `client/src/types/contexts.ts`: `ActionFailure` suma `"plateTaken"` y `"vehicleLimitReached"`; nuevos `ListResult = { ok: true } | { ok: false; reason: "network" | "sessionClosed" }`, `OpenResult = { ok: true } | { ok: false; reason: "network" | "sessionClosed" | "vehicleNotFound" }` y `AddVehicleResult = { ok: true; vehicleId: number } | { ok: false; reason: ActionFailure }`.
  - `GuanteraContext`: `status`, `email`, `vehicles: VehicleSummary[]`, `vehicle`, `signOutNotice`, `reload`, `endSession`, `enterMyVehicles: () => Promise<ListResult>`, `discardFreshList: () => void`, `openVehicle: (vehicleId: number) => Promise<OpenResult>`, `addVehicle: (requestId: string, plate: string) => Promise<AddVehicleResult>`, `updatePlate`, `deleteVehicle`, `addRecord`, `updateRecord`, `deleteRecord` y `fetchLatest`. Se borra `registerPlate`.
- [X] T037 [US1] `client/src/services/vehicleService.ts`: `getVehicle(vehicleId)` → `ApiResult<Vehicle>` con `GET /vehicles/${vehicleId}`, y `addVehicle(requestId, plate)` → `ApiResult<{ id, plate }>` con `POST /vehicles` y `{ requestId, plate }`. Se borra `registerPlate`. `getMe` devuelve el `Me` nuevo. Depende de T036.
- [X] T038 [US1] Reescribir `client/src/contexts/GuanteraContext/GuanteraProvider.tsx` ([contracts/ui.md](./contracts/ui.md#estado-y-pedidos), research R10). Depende de T037.
  - Estado `{ status, email, vehicles, vehicle, signOutNotice }` y un `freshListRef` que dice si la lista del arranque todavía no se usó.
  - `reload`: con `200`, `signedIn`, `vehicles` de la respuesta, `vehicle: null` y `freshListRef.current = true`. Lo demás, como en v2. `endSession` deja `vehicles: []` y `vehicle: null`.
  - `enterMyVehicles`: deja `vehicle` en `null`; si `freshListRef.current`, lo pasa a `false` y devuelve `{ ok: true }` sin pedido; si no, `getMe` y actualiza `email` y `vehicles`.
  - `discardFreshList`: `freshListRef.current = false`.
  - `openVehicle(id)`: si el vehículo abierto ya es ese `id`, `{ ok: true }` sin pedido; si no, `getVehicle(id)` y lo deja como vehículo abierto. `404` → `vehicleNotFound` sin tocar el estado.
  - `addVehicle`: `addVehicle` del service; con `201` o `200`, `vehicle: { id, plate, records: [] }` y `{ ok: true, vehicleId: id }`.
  - `fail()`: `plateTaken` y `vehicleLimitReached` pasan a esos motivos; `vehicleNotFound` ya **no** borra el vehículo abierto; `noSession` y `sessionClosed`, como en v2.
  - `deleteVehicle`: con `204`, `{ ok: true }` sin tocar el vehículo abierto.
  - `fetchLatest`: `getVehicle(vehicle.id)`; devuelve el vehículo sin cambiar el estado.
  - `updatePlate`, `addRecord`, `updateRecord` y `deleteRecord` siguen actuando sobre el vehículo abierto, como en v2.
  - `enterMyVehicles`, `discardFreshList` y `openVehicle` son estables (`useCallback`, con refs para leer el estado actual), así los efectos que los usan dependen solo de su `vehicleId` o de montarse y pasan `react-hooks/exhaustive-deps`.
- [X] T039 [P] [US2] Helpers puros: `client/src/helpers/formatVehicleItem.ts` (`formatVehicleItem(vehicle: VehicleSummary): string`, que elige `vehicleNoRecords`, `vehicleOneRecord` o `vehicleRecordCount(groupThousands(n))` y lo pasa a `vehicleItem`) y `client/src/helpers/parseRouteId.ts` (`parseRouteId(value: string | undefined): number | null`, con `/^[1-9][0-9]*$/` y `Number.isSafeInteger`). Depende de T022, T024 y T025.
- [X] T040 [US2] Reescribir `client/src/router/VehicleRoute.tsx` ([contracts/ui.md](./contracts/ui.md#rutas)). Depende de T038 y T039.
  - Lee `:vehicleId` con `useParams` y lo valida con `parseRouteId`. Inválido → `<NotFoundPage />` sin pedir nada.
  - Estado local `"loading" | "loadError" | "notFound" | "ready"`. Un efecto que depende solo de `vehicleId` llama a `openVehicle(id)`: `ok` → `ready`; `vehicleNotFound` → `notFound`; `network` → `loadError`; `sessionClosed` → nada, porque `AccountRoute` ya lleva a Iniciá sesión.
  - Muestra `<main><p role="status">{texts.loading}</p></main>`; `<main>` con `<p role="alert">{texts.loadError}</p>` y `Action` `retry`, que vuelve a llamar a `openVehicle`; `<NotFoundPage />`; o `<Outlet />` cuando el vehículo abierto es el de la dirección.
  - Ya no redirige a `/` cuando el vehículo desaparece del estado (se borra `hadVehicleRef`).
- [X] T041 [US2] `client/src/router/AccountRoute.tsx`: con `status === "signedIn"`, un efecto sobre `location.pathname` llama a `discardFreshList()` cuando la ruta no es `/`. Lo demás no cambia. Depende de T038.
- [X] T042 [US2] Crear `client/src/pages/MyVehiclesPage/MyVehiclesPage.tsx` y `MyVehiclesPage.css` ([contracts/ui.md](./contracts/ui.md#mis-vehículos-myvehiclespage-)). Depende de T038 y T039.
  - De arriba abajo: `<h1 tabIndex={-1}>` `myVehiclesTitle`, que recibe el foco al montarse; `<SessionBar />`; `<div role="alert">` con `vehicleLimitReached` (al tocar Agregar vehículo con 20 o al llegar con ese aviso) o `vehicleDeletedElsewhere` (al llegar con ese aviso, con `useArrivalNotice`); y la lista.
  - Estado local `"loading" | "error" | "ready"`. Al montarse llama a `enterMyVehicles()`: `ok` → `ready`; `network` → `error`. Reintentar vuelve a llamar.
  - `loading` → `<p role="status">{texts.loading}</p>`. `error` → `<p role="alert">{texts.loadError}</p>` y `Action` `retry`. `ready` → `Action` `addVehicle` (`id="add-vehicle"`) y un `<ul>` con un `<li>` por vehículo de `vehicles`, cada uno con `` <Link to={`/vehiculos/${id}`}>{formatVehicleItem(vehicle)}</Link> ``; sin vehículos, `<p>{texts.noVehicles}</p>` en lugar del `<ul>`.
  - Agregar vehículo: con `vehicles.length >= MAX_VEHICLES`, muestra el aviso y no navega; si no, `navigate("/vehiculos/nuevo")`. Agregar vehículo y Reintentar borran el aviso (`clearNotice`).
  - CSS en `rem`: los enlaces son bloques de todo el ancho, de 2,75 rem o más de alto, con `overflow-wrap: anywhere` y el foco visible de los botones (1.4.10, 2.5.8).
- [X] T043 [US1] Crear `client/src/pages/AddVehiclePage/` moviendo `client/src/pages/PlatePage/PlatePage.tsx` y `PlatePage.css` a `AddVehiclePage.tsx` y `AddVehiclePage.css` (se borra `PlatePage/`), con las clases `add-vehicle-page…` ([contracts/ui.md](./contracts/ui.md#agregar-vehículo-addvehiclepage-vehiculosnuevo)). Depende de T038.
  - `<h1>` `addVehicle`, sin `SessionBar` ni aviso de llegada. `TextField` `id="add-vehicle-plate"` con los atributos de v2, `Action` `id="add-vehicle-save"` (submit, `pending`, `saving`) y `Action` `id="add-vehicle-cancel"` → `navigate("/")`. Debajo, `<div role="alert">`.
  - Al montarse: `requestId` con `useState(() => createRequestId())`. Si `vehicles.length >= MAX_VEHICLES`, `navigate("/", { replace: true, state: { notice: "vehicleLimitReached" } })` y no muestra el formulario.
  - Guardar: `parsePlate`; `pending` antes del primer `await`; `addVehicle(requestId, value)`. `ok` → `` navigate(`/vehiculos/${vehicleId}`, { replace: true }) ``; `plateTaken` → `texts.plateTaken` como error del campo y el foco en el campo; `vehicleLimitReached` → el texto en el `role="alert"`; `network` → `saveError` sin borrar lo escrito.
  - Sacar `plateTitle` de `client/src/constants/texts.ts` y de `client/__tests__/constants/texts.test.ts`.
- [X] T044 [US2] Crear `client/src/pages/VehiclePage/` moviendo `client/src/pages/HomePage/HomePage.tsx` y `HomePage.css` a `VehiclePage.tsx` y `VehiclePage.css` (se borra `HomePage/`), con las clases `vehicle-page…` y el componente `VehiclePage` ([contracts/ui.md](./contracts/ui.md#pantalla-del-vehículo-vehiclepage-antes-homepage)). Depende de T038.
  - Sin `SessionBar`.
  - Cargar service → `/vehiculos/${vehicle.id}/services/nuevo`; Editar → `/vehiculos/${vehicle.id}/services/${record.id}/editar`; Corregir patente → `/vehiculos/${vehicle.id}/patente/corregir`.
  - `goToPlateWithNotice` pasa a `goToMyVehiclesWithNotice`: `/` con `replace` y `vehicleDeletedElsewhere`, para la libreta y para eliminar un service.
  - Eliminar vehículo: con `ok`, `navigate("/", { replace: true })` sin aviso; con `network`, como en v2.
  - La precarga de pdf-lib, los diálogos y la región de la libreta no cambian.
- [X] T045 [P] [US2] `client/src/pages/NotFoundPage/NotFoundPage.tsx`: el botón pasa a `id="not-found-back"` con `texts.backToMyVehicles`, y sigue yendo a `/` con `replace`. Sacar `goHome` de `client/src/constants/texts.ts` y de `client/__tests__/constants/texts.test.ts` (`useRouter().goHome` no cambia). Depende de T022.
- [X] T046 [US2] Pantallas hijas del vehículo, en `client/src/pages/ServiceRecordFormPage/ServiceRecordFormPage.tsx` y `client/src/pages/EditPlatePage/EditPlatePage.tsx`: `serviceNotFound` → `` navigate(`/vehiculos/${vehicleId}`, { replace: true, state: { notice: "serviceDeletedElsewhere" } }) ``, con el `vehicleId` de `useParams`, como T055; `vehicleNotFound` sigue yendo a `/` con `vehicleDeletedElsewhere`. Toman el vehículo abierto, que `VehicleRoute` garantiza. Guardar y Cancelar siguen con `goBack()` hasta T055. Depende de T038.
- [X] T047 [US2] Rutas en `client/src/router/GuanteraRouter.tsx` ([contracts/ui.md](./contracts/ui.md#rutas)) y borrar `client/src/router/RootRoute.tsx`. Depende de T040–T046.
  - Dentro de `AccountRoute`: `/` → `MyVehiclesPage`; `/vehiculos/nuevo` → `AddVehiclePage`; `/eliminar-cuenta` → `DeleteAccountPage`; `/vehiculos/:vehicleId` → `VehicleRoute`, con las hijas `index` → `VehiclePage`, `services/nuevo` → `ServiceRecordFormPage mode="new"`, `services/:id/editar` → `ServiceRecordFormPage mode="edit"` y `patente/corregir` → `EditPlatePage`; `*` → `<Navigate to="/" replace />`.
  - Las rutas de `GuestRoute` y de los enlaces no cambian.
- [X] T048 [US2] Checkpoint del client: `npm run lint`, `npm run type-check` y `npm test` pasan en `client/`, con T023–T035 en verde. `grep -rnE "registerPlate|RootRoute|PlatePage|HomePage|plateTitle|texts\.goHome|home-page|plate-page" client/src client/__tests__` no encuentra nada.

  **Nota**: tal como está escrito, el `grep` nunca da vacío, porque `PlatePage` encuentra `EditPlatePage` y `plate-page` encuentra `edit-plate-page`, que siguen en v3. Se corrió con límites de palabra, `grep -rnE "registerPlate|RootRoute|\bPlatePage\b|HomePage|plateTitle|texts\.goHome|home-page|(^|[^-])plate-page" client/src client/__tests__`, y no encuentra nada. Lo mismo vale para T072.

**Checkpoint**: v3 anda de punta a punta. Con `dev.docker-compose.yml`, **parar y validar** V1, V2 y V8 de quickstart.md: es el producto mínimo. Todavía no se publica: la pantalla del vehículo recién tiene Volver a Mis vehículos en la Fase 4 (FR-005), y sin el Atrás del navegador no se puede salir de ella.

---

## Fase 4: User Story 3 - Pasar de un vehículo a otro (Priority: P2)

**Goal**: desde la pantalla de un vehículo se vuelve a "Mis vehículos" con un toque, y se llega a otro con dos. Los formularios vuelven a la pantalla del vehículo, también después de actualizar (FR-005, FR-014, SC-002, research R9).

**Independent Test**: con dos vehículos, cargar services en uno, volver, cargar en el otro y revisar las dos listas y las cantidades de "Mis vehículos" (V3 de quickstart.md).

### Tests for User Story 3 ⚠️

- [X] T049 [P] [US3] Tests de `useRouter` en `client/__tests__/hooks/useRouter.test.tsx` (nuevo), con `renderHook` dentro de un `MemoryRouter`: con historia, `goBack()` vuelve a la entrada anterior; con una sola entrada (`location.key === "default"`), `goBack()` va a `/` con `replace`, y `goBack("/vehiculos/42")` va a `/vehiculos/42` con `replace`, sin sumar una entrada.
- [X] T050 [P] [US3] Ampliar `client/__tests__/pages/VehiclePage.test.tsx`: Volver a Mis vehículos es el primer control después del `<h1>`, antes de Cargar service (2.4.3); con historia desde `/`, vuelve a `/`; entrando directo a `/vehiculos/42`, va a `/` con `replace` (CA7, research R9); jest-axe sin violaciones.
- [X] T051 [P] [US3] Ampliar `client/__tests__/pages/ServiceRecordFormPage.test.tsx` y `client/__tests__/pages/EditPlatePage.test.tsx`: entrando directo a `/vehiculos/42/services/nuevo` o `/vehiculos/42/patente/corregir` (una sola entrada), Cancelar y Guardar van a `/vehiculos/42` con `replace`, no a `/`; con historia desde `/vehiculos/42`, vuelven atrás; ninguno de los dos formularios tiene Volver a Mis vehículos (FR-005, escenario 5 de US3).
- [X] T052 [US3] Ampliar `client/__tests__/router/GuanteraRouter.test.tsx` (mismo archivo que T035):
  - en AB 123 CD, Volver a Mis vehículos y después A 123 BCD → la pantalla de A 123 BCD: dos toques (SC-002, escenarios 1 y 2);
  - cargar un service en A 123 BCD llama a `addRecord(57, …)` y, al volver a AB 123 CD, `getVehicle(42)` trae sus mismos services (CA6);
  - cargar un service en AB 123 CD y volver → `getMe` nuevo y "AB 123 CD · 4 services" (FR-014, escenario 4);
  - "Mis vehículos" no vuelve a pedir la lista sola: `getMe` se llama una vez por entrada (CL21).

### Implementation for User Story 3

- [X] T053 [US3] `client/src/hooks/useRouter.tsx`: `goBack(fallback = "/")`, que navega a `fallback` con `replace` si `location.key === "default"` y si no hace `navigate(-1)`. En `client/src/types/hooks.ts`, `goBack: (fallback?: string) => void`. Cambiar todos los `onClick={goBack}` por `onClick={() => { goBack(); }}` (también en `client/src/pages/DeleteAccountPage/DeleteAccountPage.tsx`), porque `onClick` le pasaría el evento como respaldo. `goHome` no cambia. Depende de T049.
- [X] T054 [US3] `client/src/pages/VehiclePage/VehiclePage.tsx` y `VehiclePage.css`: `Action` `id="back-to-my-vehicles"` con `texts.backToMyVehicles`, primero de `vehicle-page__actions`, con `onClick={() => { goBack(); }}` (FR-005, CA7). Depende de T053.
- [X] T055 [US3] `client/src/pages/ServiceRecordFormPage/ServiceRecordFormPage.tsx` y `client/src/pages/EditPlatePage/EditPlatePage.tsx`: Guardar (con `ok`) y Cancelar llaman a `` goBack(`/vehiculos/${vehicleId}`) ``, con el `vehicleId` de `useParams` (research R9). Depende de T053.

**Checkpoint**: `npm test` pasa en `client/`. **Parar y validar** V3 de quickstart.md.

---

## Fase 5: User Story 4 - Descargar la libreta de un vehículo (Priority: P2)

**Goal**: la libreta de cada vehículo tiene solo sus services, con su patente en la portada y en el nombre del archivo (FR-012, RF7).

**Independent Test**: con dos vehículos con services distintos, descargar la libreta desde cada uno y revisar el nombre del archivo, la portada y las hojas (V4 de quickstart.md).

### Tests for User Story 4 ⚠️

- [X] T056 [US4] Ampliar `client/__tests__/pages/VehiclePage.test.tsx` (verificación de T038 y T044), con `logbookPdfService` y `downloadService` mockeados como en v2 (CA12, FR-012, research R10):
  - en `/vehiculos/42`, con `getVehicle(42)` que trae AB 123 CD con 3 services: Descargar libreta llama a `getVehicle(42)` y nunca a `getMe`; `renderLogbookPdf` recibe la portada con "AB 123 CD" y "3 services registrados" y `totalPages` 4; `downloadFile` recibe `guantera-AB123CD.pdf` (escenario 1 de US4);
  - en `/vehiculos/57`, con A 123 BCD y 2 services: `guantera-A123BCD.pdf`, "2 services registrados" y 3 hojas (escenario 2);
  - un vehículo sin services → "Todavía no cargaste ningún service." y no descarga, aunque otros vehículos de la cuenta tengan (escenario 3);
  - la libreta usa la respuesta de `getVehicle`, no el estado: un service cargado desde otro dispositivo aparece en ella;
  - `vehicleNotFound` → `/` con `{ notice: "vehicleDeletedElsewhere" }` y no descarga (CA15).

### Implementation for User Story 4

- [X] T057 [US4] Revisar que `handleDownload` de `client/src/pages/VehiclePage/VehiclePage.tsx` arme la libreta con `buildLogbookContent(latest.vehicle, getToday())` sobre la respuesta de `fetchLatest`, y que `fetchLatest` de `client/src/contexts/GuanteraContext/GuanteraProvider.tsx` pida `getVehicle(vehicle.id)`. Corregir lo que haga fallar T056, o anotar «sin cambios» debajo de esta tarea. `buildLogbookContent`, `getLogbookFileName` y `LogbookPdfService` no cambian (research R14).

  «sin cambios»: T056 pasó de entrada.

**Checkpoint**: **parar y validar** V4 de quickstart.md.

---

## Fase 6: User Story 6 - Usar varios vehículos desde dos dispositivos a la vez (Priority: P2)

**Goal**: con dos dispositivos a la vez, ninguna patente queda repetida, ninguna cuenta pasa de 20 vehículos, ningún service termina en otro vehículo y el vehículo eliminado en un dispositivo se resuelve bien en el otro (RN5, FR-013, SC-006).

**Independent Test**: con la misma cuenta en dos dispositivos, agregar la misma patente, agregar con 19 vehículos, cargar en vehículos distintos y eliminar un vehículo abierto en el otro, y revisar qué queda después de actualizar la pantalla (V6 de quickstart.md).

### Tests for User Story 6 ⚠️

- [X] T058 [P] [US6] Tests de concurrencia en `server/__tests__/routes/concurrency.route.test.ts` (verificación de la Fase 2), en un `describe("varios vehículos desde dos dispositivos (RN5)")` con `seedDevices` y pedidos con `Promise.all` ([data-model.md](./data-model.md#cambios-desde-dos-dispositivos-rn5), research R15). Al final de cada caso, `readVehicleCount` da `counter === rows` y `SELECT plate FROM vehicles WHERE account_id = $1 GROUP BY plate HAVING count(*) > 1` no devuelve filas (SC-006):
  - la misma patente desde los dos, con `requestId` distintos → un `201` y un `409 plateTaken`, y una sola fila (CA14, CL4);
  - con 19 vehículos, una patente distinta desde cada uno → un `201` y un `409 vehicleLimitReached`, y 20 filas (CL5);
  - con 5 vehículos, dos patentes distintas → dos `201`, y en `GET /api/me` las dos quedan al final, en el orden de sus `id` (CL15);
  - el mismo `requestId` desde los dos → un `201` y un `200` con el mismo `id`, y una sola fila (research R4);
  - dos `PATCH` del mismo vehículo → queda una de las dos patentes, completa; un `PATCH` a AB 123 CD y un `POST` de AB 123 CD → uno solo lo consigue y el otro recibe `409 plateTaken` (CL16);
  - dos `DELETE` del mismo vehículo → los dos `204`, y el contador baja en 1 (CL14);
  - un `POST` y un `DELETE` de otro vehículo a la vez → el contador coincide;
  - un service en AB 123 CD desde uno y otro en A 123 BCD desde el otro → cada uno queda en su vehículo (escenario 4 de US6);
  - con A 123 BCD eliminado desde el celular, la computadora recibe `404 vehicleNotFound` al cargar, editar y eliminar un service, al corregir la patente y en `GET /api/vehicles/:id` (CA15, CL6), y `204` al eliminarlo otra vez (CL14);
  - eliminar la cuenta (`POST /api/me/deletion` con la contraseña correcta, sembrada como en `account_deletion.route.test.ts`) y uno de sus vehículos a la vez: no se exige cuál gana. Por el interbloqueo que acepta research R5, cada pedido puede dar su respuesta de siempre o `500 internal`. El test solo comprueba el estado final: la cuenta no existe, o existe con `counter === rows`.
- [X] T059 [P] [US6] Ampliar `client/__tests__/router/GuanteraRouter.test.tsx` con la tabla de [research R11](./research.md#r11-client-vehículo-eliminado-o-que-no-existe-rn5-cl6-cl8-cl13-cl14) (verificación de la Fase 3): en `/vehiculos/57`, con `404 vehicleNotFound` al guardar un service, al corregir la patente, al descargar la libreta y al eliminar un service → "Mis vehículos" con "Este vehículo fue eliminado desde otro dispositivo." en `role="alert"` y la lista que trae `getMe`, ya sin A 123 BCD (CA15, CL6, escenario 5 de US6); eliminar el vehículo ya eliminado (`204`) → "Mis vehículos" sin aviso (CL14, escenario 6); volver a montar la app en `/vehiculos/57` con `getVehicle` en `404` → "No encontramos lo que buscás." (CL13, escenario 7); Volver a Mis vehículos → la lista sin ese vehículo y sin aviso (RN5).

### Implementation for User Story 6

- [X] T060 [US6] Si algún caso de T058 o T059 falla, corregirlo en la capa que corresponda (`VehicleDAO` o `VehicleService` en el server; el Provider o la página en el client) sin cambiar la cantidad de sentencias de [contracts/api.md](./contracts/api.md#consultas-por-endpoint), y anotar debajo de esta tarea qué se corrigió, o «sin cambios». Si un caso de concurrencia no se puede resolver con una sola sentencia, parar y preguntar (CLAUDE.md).

  «sin cambios»: T058 y T059 pasaron de entrada, en el server y en el client. Los 11 casos de T058 se corrieron cuatro veces seguidas, sin fallas.

**Checkpoint**: `npm test` pasa en los dos paquetes. **Parar y validar** V6 de quickstart.md con dos navegadores.

---

## Fase 7: User Story 5 - Corregir la patente, eliminar un vehículo o la cuenta (Priority: P3)

**Goal**: corregir la patente respeta RN2, eliminar un vehículo no toca los otros y eliminar la cuenta borra todos sus vehículos, con el texto nuevo (FR-007, FR-008, FR-010).

**Independent Test**: con dos o más vehículos con services, corregir patentes a valores repetidos y válidos, eliminar un vehículo y revisar los otros, y eliminar la cuenta (V5 de quickstart.md).

### Tests for User Story 5 ⚠️

- [X] T061 [P] [US5] Ampliar `client/__tests__/pages/EditPlatePage.test.tsx`: `updatePlate` con `plateTaken` → "Ya tenés un vehículo con esa patente." al lado del campo, con `aria-invalid` y `aria-describedby`, el foco en el campo y sin salir de la pantalla (CA10, CL2); "a-123-bcd" para A 123 BCD → se guarda y vuelve sin mensaje (CL9); jest-axe sin violaciones con `plateTaken`.
- [X] T062 [P] [US5] Ampliar `client/__tests__/pages/DeleteAccountPage.test.tsx` y `client/__tests__/constants/texts.test.ts`: la pantalla muestra "¿Eliminar tu cuenta? Se borran tu email, tus vehículos y todos sus services. No se puede deshacer. Si querés una copia, descargá la libreta de cada vehículo antes." (FR-010, escenario 9); Cancelar vuelve a `/`.
- [X] T063 [P] [US5] Ampliar `server/__tests__/routes/account_deletion.route.test.ts` (verificación): una cuenta con 3 vehículos con services se elimina con la contraseña correcta → no queda ninguna fila de `vehicles` ni de `services` de esa cuenta, y la cuenta de Juan sigue igual; una cuenta nueva con el mismo email, confirmada, ve `vehicles: []` en `GET /api/me` (FR-010, escenario 10).
- [X] T064 [US5] Ampliar `client/__tests__/router/GuanteraRouter.test.tsx` (verificación): eliminar A 123 BCD → "Mis vehículos" sin A 123 BCD y con AB 123 CD y sus 3 services (CA13, escenario 5); eliminar el único vehículo → "Todavía no agregaste ningún vehículo." y Agregar vehículo (CL7, escenario 6); volver a agregar A 123 BCD → queda último como "A 123 BCD · Sin services", en otra dirección (CL12, escenario 7); con 20, eliminar uno y tocar Agregar vehículo → abre la pantalla (escenario 8); corregir el primero a "AC 456 DE" → sigue primero en "Mis vehículos" y en la misma dirección (escenario 3).

### Implementation for User Story 5

- [X] T065 [US5] `client/src/pages/EditPlatePage/EditPlatePage.tsx`: con `outcome.reason === "plateTaken"`, `setError(texts.plateTaken)` y el foco en el campo, como `plateInvalid` (CA10, CL2). Depende de T061.
- [X] T066 [US5] `client/src/constants/texts.ts`: `deleteAccountQuestion` con el texto nuevo de [contracts/ui.md](./contracts/ui.md#cambian). Depende de T062.

**Checkpoint**: `npm test` pasa en los dos paquetes. **Parar y validar** V5 de quickstart.md.

---

## Fase 8: Operación: prueba de carga y N+1

**Propósito**: la prueba de 1.000 dueños con el perfil de v3 y el escaneo de N+1 que quedó pendiente de 002 (research R13 y R16).

- [X] T067 [P] Reescribir `server/load/seed.ts` con el perfil de [research R13](./research.md#r13-prueba-de-1000-dueños-con-el-perfil-nuevo-rn4-ca17-sc-004), en una cantidad fija de sentencias y sin bucles:
  1. `DELETE FROM accounts WHERE email LIKE 'carga-%@guantera.test'`, así se puede volver a correr y no quedan cuentas con el perfil de v2;
  2. las 1.000 cuentas `carga-0000…0999@guantera.test`, confirmadas, con `vehicle_count` en 0;
  3. los vehículos y el contador en una sola sentencia: `WITH v AS (INSERT INTO vehicles (account_id, plate, request_id) SELECT … FROM accounts a CROSS JOIN LATERAL generate_series(0, CASE … THEN 0 ELSE 19 END) AS j WHERE a.email LIKE 'carga-%@guantera.test' RETURNING account_id) UPDATE accounts a SET vehicle_count = c.n FROM (SELECT account_id, count(*) AS n FROM v GROUP BY account_id) AS c WHERE a.id = c.account_id`. La patente del vehículo `j` de la cuenta `i` es `chr(65 + j) || 'A ' || lpad(i::text, 3, '0') || ' AA'` y el `request_id`, `gen_random_uuid()`;
  4. los services: 1 por vehículo en las pares y 100 en las impares (unos 1.000.500), con un texto que termina con la patente de su vehículo (`'Service de la prueba de carga ' || k || ' ' || v.plate`).

  `LOAD_PASSWORD` sigue siendo obligatoria.
- [X] T068 [P] Reescribir `server/load/load-test.js` con el escenario de research R13:
  - 1.000 usuarios virtuales durante 10 minutos, 30 s entre acciones; el dueño `__VU - 1` usa su cuenta.
  - **Cuentas pares** (1 vehículo): `login`; `list` (`GET /api/me`); `addVehicle` (`POST /api/vehicles` con `crypto.randomUUID()` y `ZZ nnn ZZ`, `201`); `vehicle` (`GET /api/vehicles/:id` de su vehículo original); `create`, `edit` y `delete` de un service en ese vehículo; `logbook` (`GET /api/vehicles/:id`); `deleteVehicle` (`DELETE` del vehículo agregado, `204`). Terminan la vuelta como la empezaron.
  - **Cuentas impares** (20 vehículos): lo mismo sin `addVehicle` ni `deleteVehicle`, con el vehículo `vehicles[__ITER % 20]` de la lista.
  - **Umbrales**: `p(95)<1000` para `login`, `list`, `vehicle`, `create`, `edit`, `delete`, `addVehicle` y `deleteVehicle`; `p(95)<3000` para `logbook`; `http_req_failed` `rate==0` y `checks` `rate==1`.
  - **Aislamiento** (SC-004): cada `GET /api/me` tiene el email del dueño, 1 o 20 vehículos (sin contar el agregado) y solo patentes cuyo `plate.slice(3, 6)` es su número con tres cifras (`AA 007 AA` y `ZZ 007 ZZ` para el dueño 7); cada `GET /api/vehicles/:id` tiene el `id` pedido, una patente de esa lista, y todos sus services terminan con esa patente. Los services que carga y edita la prueba también terminan con la patente.
- [X] T069 Hacer T159 de 002 ([research R16](./research.md#r16-verificaciones-pendientes-de-002)): con `dev.docker-compose.yml` levantado, correr `nplus1 scan` en modo `exercise` con `base_url` en el server de desarrollo (`http://localhost:3000`, que hace proxy de `/api`, o el puerto del server si el compose lo publica). Resultado esperado: 0 hallazgos N+1, también en `GET /api/vehicles/:vehicleId`. Si la herramienta sigue sin encontrar las rutas de `/api`, anotar debajo de esta tarea la limitación y qué se probó; el N+1 lo siguen controlando el lint y los tests que cuentan consultas (T009–T012).

  **Resultado (2026-11-29)**: la herramienta sigue sin ver las rutas de `/api`. Se probó `scan` en modo `exercise` con `path` en `server/`, `base_url` `http://127.0.0.1:4002` y un `command` que levanta el server de v3 en el host (Node 24, contra la base de `dev.docker-compose.yml`, que ya tenía la migración `0003`). El server arrancó, pero el manifest dice `framework: null` (no reconoce Fastify ni las rutas registradas con `prefix: "/api"`): hizo un solo pedido, `GET /` (`404`), y la probe `sql` (adapter `pg`) quedó activa con 0 operaciones. Reporte: 0 hallazgos sobre 1 endpoint, que no prueba nada. Con `base_url` en el server del compose (`:4000`) no sirve, porque la herramienta tiene que levantar la app para meter el collector. El N+1 sigue controlado por `guantera/no-dao-in-loop` y `no-await-in-loop` del lint y por los tests que cuentan sentencias: `GET /api/me` (2 con 0, 1 y 20 vehículos de 100 services), `GET /api/vehicles/:vehicleId` (2 con 1 y 100 services), `POST /api/vehicles` (2 al agregar, 3 si no agrega), `PATCH` y `DELETE` (2).

---

## Fase 9: Polish y verificaciones

**Propósito**: documentación, controles automáticos, la imagen de producción y las verificaciones manuales de v3 y las que vienen de 002 ([quickstart.md](./quickstart.md#verificaciones-que-vienen-de-002)). Al final, el mantenimiento de CLAUDE.md y del mapa de specs.

- [X] T070 [P] Actualizar `README.md`, sin comentarios en los bloques de código: la primera línea dice que desde v3 una cuenta tiene hasta 20 vehículos, cada uno con sus services y su libreta; "Prueba de carga" describe el perfil de v3 (la mitad de las cuentas con 1 vehículo de 1 service, la otra mitad con 20 de 100, unos 1.000.500 services), que `npm run load:seed` borra antes las cuentas `carga-*` y los umbrales de T068.
- [X] T071 [P] (Agente) Revisar `MyVehiclesPage.css`, `AddVehiclePage.css` y `VehiclePage.css` con las reglas de v1 y v2 (`rem`, controles y enlaces de 2,75 rem o más, `overflow-wrap: anywhere`, foco visible) y probar en Chrome DevTools, modo dispositivo a 320 px con el zoom al 200 %: "Mis vehículos" con 20 vehículos, Agregar vehículo con un error y la pantalla del vehículo, sin scroll de costado ni nada cortado (FR-017, SC-009).

  **Resultado (2026-11-29)**: los tres CSS usan solo `rem`; los enlaces de la lista miden 2,75 rem o más, ocupan todo el ancho y tienen `overflow-wrap: anywhere`; el foco visible sale del `:focus-visible` de `global.css`, que también vale para los enlaces. En Chrome se midieron "Mis vehículos" con 19 vehículos, Agregar vehículo con `plateInvalid` y la pantalla de AB 123 CD dentro de un iframe de 320 px y de 160 px (el equivalente a la letra al 200 % a 320 px, como en v2): sin scroll de costado, ningún elemento pasa del borde y ningún control mide menos de 44 px. La prueba a mano con el zoom del navegador queda en V11 (c) (T086).
- [X] T072 [P] Buscar restos de v2 con `grep -rnE "registerPlate|RootRoute|PlatePage|HomePage|plateTitle|texts\.goHome|home-page|plate-page|vehicle: null|\.vehicle\.records|ON CONFLICT \(account_id\)" client/src client/__tests__ server/src server/__tests__ server/load`. No tiene que aparecer nada.

  **Resultado**: con los límites de palabra de la nota de T048, solo quedan cinco coincidencias, todas de v3: `vehicle: null` en `GuanteraProvider.tsx` (el estado sin vehículo abierto, líneas 41, 71, 87 y 130) y `latest.vehicle.records` en `VehiclePage.tsx` (el resultado de `fetchLatest`). Ninguna es la forma de v2 de `GET /api/me` ni `ON CONFLICT (account_id)`.
- [X] T073 Correr los controles automáticos de quickstart.md en `client/` y en `server/`: `npm run lint`, `npm run type-check`, `npm run test:coverage` (70 % o más en las cuatro métricas) y `npm run build`. Anotar el peso con gzip del chunk inicial de `client/dist/assets/` y del chunk de pdf-lib, que tiene que seguir afuera del inicial (research R7).

  **Resultado (2026-11-29)**: lint, type-check y build pasan en los dos paquetes. Cobertura (sentencias / ramas / funciones / líneas): `server/` 95,88 / 88,64 / 96,47 / 96,74 % con 369 tests; `client/` 97,29 / 88,47 / 98,88 / 98,42 % con 767 tests. Chunk inicial `index-*.js`: 97,07 kB con gzip. pdf-lib sigue afuera, en `logbookPdfService-*.js` (178,47 kB con gzip), y `index.html` solo carga el inicial.
- [X] T074 Correr localmente los `grep` del job `no-comments` de `.github/workflows/ci.yml` y comprobar que no encuentran nada, incluido `server/migrations/0003_varios_vehiculos.sql`.
- [X] T075 Validar la imagen de producción en local, como T165 de v2:
  1. `docker compose -f prod.docker-compose.yml up --build -d`: `db`, `server` y `client` quedan `healthy`, y `backup` termina con código 0;
  2. `SELECT name FROM schema_migrations` en `db` incluye `0003_varios_vehiculos.sql`;
  3. con una cuenta confirmada y su cookie, `GET /api/me` trae `vehicles`, y `GET /api/vehicles/<id>` responde con `Cache-Control: no-store` una sola vez y los headers de seguridad;
  4. `docker compose -f prod.docker-compose.yml logs client server` no tiene patentes, emails, tokens ni contraseñas;
  5. `docker compose -f prod.docker-compose.yml down`.

  **Resultado (2026-11-29)**: corrido con `-p guantera-prodcheck`, para no pisar los contenedores de `dev.docker-compose.yml`, y con el `.env` de desarrollo. `db`, `server` y `client` quedaron `healthy` y `backup` terminó con código 0. `schema_migrations` tiene `0003_varios_vehiculos.sql`. Con una cuenta confirmada creada a mano: `POST /api/vehicles` → `201`, `GET /api/me` trae `vehicles` y `GET /api/vehicles/1` responde con `Cache-Control: no-store` una sola vez, la CSP con `connect-src 'self'`, HSTS, `X-Frame-Options`, `X-Content-Type-Options` y `Referrer-Policy`. Los logs de `client` y `server` no tienen patentes, emails, tokens ni contraseñas. La cookie sale como `guantera`, sin `Secure`, porque ese `.env` tiene `COOKIE_SECURE=false`: `__Host-guantera` se comprueba en producción (T079). Al final, `down -v --rmi local`.
- [X] T076 (Agente) Con `dev.docker-compose.yml` levantado, recorrer en Chrome de escritorio V1–V8 de quickstart.md, con Mailpit para los emails, los datos de prueba de quickstart.md (19 vehículos, 100 y 1.000 services) y dos perfiles de Chrome como "dos dispositivos". V8 necesita la cuenta de v2 creada desde `main` antes de pasar a esta rama. Anotar debajo de esta tarea lo que se verificó, los bugs (cada uno con su test, que falla antes de corregirlo) y lo que queda para el dueño.

  **Resultado (2026-11-29)**, con `dev.docker-compose.yml` (db, mailpit, server y client) y una sola pestaña de Chrome. El "otro dispositivo" fue una segunda sesión de la misma cuenta por la API (`curl`).
  - **Antes de migrar**: copia de la base de desarrollo con `pg_dump -Fc` (en el scratchpad de la sesión del agente). La cuenta de v2 `v2-migracion@guantera.test` se creó con el server de `main` (exportado con `git archive`, en el puerto 4001) contra esa base: confirmó el email por Mailpit, registró `AB 123 CD` (id 3) y cargó 3 services (36, 37 y 38).
  - **V8**: al levantar el server de v3 se aplicó `0003`. Vehículos y services iguales a la foto de v2, fila por fila; `vehicle_count` en 1 para las dos cuentas con vehículo y en 0 para las demás. En Chrome, "Mis vehículos" muestra `AB 123 CD · 3 services`; el vehículo agregado después queda segundo.
  - **V1**: "AB 12 CD" → `plateInvalid` con `aria-invalid` y el foco en el campo; "ab-123-cd" → `plateTaken`; "a-123-bcd" → abre A 123 BCD con "Todavía no cargaste ningún service.", y Atrás lleva a "Mis vehículos", no al formulario. CL10: con 19 en pantalla, el otro dispositivo agrega el vigésimo y Guardar con una patente repetida da "Llegaste al máximo de 20 vehículos." sin borrar lo escrito. CA11 y CL3: con 20, Agregar vehículo muestra el aviso, no navega y el foco queda en el botón. Abrir `#/vehiculos/nuevo` con 20 vuelve a `#/` con el aviso.
  - **V2**: orden y textos de RN3 (`· 3 services`, `· 1 service`, `· Sin services`); CA8 (actualizar `#/vehiculos/3` la sigue mostrando); CL8 con `#/vehiculos/999999`, `#/vehiculos/abc` y el vehículo de otra cuenta (`#/vehiculos/2`): "No encontramos lo que buscás." con Volver a Mis vehículos y sin datos; "Entraste como" solo en "Mis vehículos" (FR-009).
  - **V3**: dos toques entre vehículos (SC-002); un service cargado en A 123 BCD y, al volver, `A 123 BCD · 1 service` con un `GET /api/me` nuevo (FR-014); después de actualizar el formulario de un service, Cancelar vuelve a la pantalla de ese vehículo (R9).
  - **V5**: Corregir patente a la de otro vehículo → `plateTaken` al lado del campo, con `aria-invalid`, `aria-describedby` y el foco en el campo (CA10); "a-123-bcd" para A 123 BCD se guarda sin mensaje (CL9); eliminar un vehículo vuelve a "Mis vehículos" sin él y sin mensaje; con 20, eliminar uno y tocar Agregar vehículo abre la pantalla (escenario 8).
  - **V6**: con A 123 BCD abierto, el otro dispositivo lo elimina; Guardar un service lleva a "Mis vehículos" con "Este vehículo fue eliminado desde otro dispositivo." y la lista ya sin él (CA15). Los toques simultáneos quedan cubiertos por T058.
  - La consola no muestra errores. En desarrollo, React StrictMode hace cada `GET` dos veces al entrar a una pantalla; los tests (sin StrictMode) comprueban un pedido por entrada, como pide RN4.
  - **Bug encontrado, sin corregir (lo decide el dueño)**: después de `serviceNotFound` al guardar un service ("Este service fue eliminado desde otro dispositivo."), el formulario reemplaza su entrada del historial por la pantalla del vehículo, así que queda dos veces seguidas en el historial. El primer toque en Volver a Mis vehículos (`goBack()` → `navigate(-1)`) deja en la misma pantalla y hace falta un segundo toque, contra el "un toque" de FR-005. Pasos: "Mis vehículos" → AB 123 CD → Editar un service → eliminarlo desde otro dispositivo → Guardar → Volver a Mis vehículos. Corregirlo cambia lo que dicen contracts/ui.md y research R9 (cómo vuelve el formulario con el aviso, o cómo vuelve Volver a Mis vehículos), así que no se inventó una solución.
  - **Queda para el dueño**: V4 (descargar las libretas, que guarda archivos en la computadora), V7 ("Slow 4G" y "Offline" de DevTools), V6 con dos dispositivos reales y toques a la vez, y V1–V8 en el celular (T077). La base de desarrollo quedó migrada a `0003`, con la cuenta `v2-migracion@guantera.test` (contraseña `auto1234`) y 19 vehículos de prueba; para repetir V8 hay que restaurar la copia o crear otra cuenta de v2 desde `main` en una base sin `0003`.
- [ ] T077 (Manual, lo hace el dueño) Hacer V1–V8 de quickstart.md en el celular de referencia y en la computadora, con dos dispositivos reales (SC-005, SC-006, SC-008). En V7, con el throttling real de DevTools ("Slow 4G" y "Offline"), que quedó pendiente de 002.
- [ ] T078 (Manual, lo hace el dueño) T167 de 002: V13 de quickstart.md (V1–V8 de v2 leídos con la tabla "Cómo leer los escenarios de v2 en v3"), en el celular de referencia y en la computadora, con las libretas de 0, 1, 3 y 100 services. Incluye T096 de v1.
- [ ] T079 (Manual, lo hace el dueño) T168 de 002: V9 de v2 en el entorno de producción (panel Red, headers, cookie, redirección a HTTPS, consola sin violaciones de CSP y logs). Además de `/api/me`, revisar los headers de `/api/vehicles/<id>`.
- [ ] T080 (Manual, lo hace el dueño) T169 de 002: V10 de v2 con el SMTP real y SPF, DKIM y DMARC en el dominio, en Gmail y en Outlook. Tocar el enlace de los dos emails y comprobar que abre L4 y L6 sin nada pegado al token (comprobación de T179 de v2).
- [ ] T081 (Manual, lo hace el dueño) T170 de 002: V11 de v2 con los cambios de la tabla de quickstart.md, más V9 de quickstart.md en el Galaxy A14 o el Moto G23 con Chrome y 4G: "Mis vehículos" en menos de 1 s con 1 y con 20 vehículos de 100 services, la lista de un vehículo en menos de 1 s y un service cargado en el último vehículo en menos de 1 minuto (SC-001, SC-003, CA16). Incluye T098 de v1.
- [ ] T082 (Manual, lo hace el dueño) T171 de 002: V10 de quickstart.md, la prueba de 1.000 dueños con T067 y T068 en el entorno armado como producción. Guardar el resumen de k6 como evidencia de SC-004 y borrar las cuentas `carga-*`.
- [ ] T083 (Manual, lo hace el dueño) T172 de 002: V13 de v2 en el entorno de producción con `BACKUP_ENABLED=true`, más V12 de quickstart.md: un vehículo eliminado después de la copia vuelve con sus services y la cuenta puede agregar y eliminar sin pasar de 20; la cuenta eliminada no vuelve (CL19).
- [ ] T084 (Manual, lo hace el dueño) T173 de 002: configurar Uptime Kuma según V14 de v2, probar una caída de un minuto y revisar el porcentaje al cierre de cada mes.
- [ ] T085 (Manual, lo hace el dueño) T174 de 002: V15 de v2 después de V1–V5 de quickstart.md, con las IPs reales detrás del proxy inverso: el registro de actividad sigue sin patentes ni services, y no tiene eventos de vehículos.
- [ ] T086 (Manual, lo hace el dueño) T175 de 002: V16 de v2 sobre las pantallas de v3, más V11 de quickstart.md (teclado, TalkBack, VoiceOver, 320 px y letra al 200 %, gestores de contraseñas de Chrome y de Safari, y Lighthouse). En el celular, Safari y Firefox, el `<h1>` no muestra el contorno al llegar a cada pantalla y en los campos el contorno queda sobre el borde (comprobación de T178 de v2). Incluye T099 de v1. Si Lighthouse marca que "Cargando…" y "No se pudo cargar…" no tienen `<h1>` (nota del cierre de 002), se le pregunta al dueño: la spec no lo pide.
- [ ] T087 (Manual, lo hace el dueño) T176 de 002: V17 de v2 con una libreta de cada vehículo, abierta sin Guantera en otro celular y otra computadora, en Safari de iPhone y de Mac, Firefox, Edge y una ventana de incógnito, con la misma comprobación de T178 en Safari y Firefox. Incluye T100 de v1.
- [ ] T088 (Manual, lo hace el dueño) T177 de 002: antes de publicar, hacer revisar la línea de FR-011 de v2 por alguien que sepa de la ley 25.326. Si cambia el texto, se cambia primero en la spec.
- [ ] T089 (Manual, lo hace el dueño) Comprobación de T004 de v2 al commitear: un archivo mal formateado en `client/` y otro en `server/` se corrigen con el ESLint de su propio paquete en el pre-commit.
- [X] T090 Mantenimiento: Actualizar CLAUDE.md con las decisiones de diseño y convenciones nuevas de esta feature, una línea por decisión, con referencia a la spec (p. ej. '[003] …'). No agregar entradas por agregar: solo información transversal y relevante para futuras features. Candidatas, del plan:
  - `[003]` Una cuenta tiene de 0 a 20 vehículos. El máximo es `accounts.vehicle_count` con `CHECK`: agregar o eliminar un vehículo lo mueve en la misma sentencia, y nunca se inserta en `vehicles` sin subirlo.
  - `[003]` La patente no se repite en la cuenta (`UNIQUE (account_id, plate)`). Los errores de restricción de PostgreSQL se traducen a códigos con `dbErrorHelper`.
  - `[003]` Agregar un vehículo también es idempotente con `requestId` (completa la línea de [002] sobre el alta de services).
  - `[003]` `GET /api/me` trae la lista resumida; cada vehículo con sus services se pide con `GET /api/vehicles/:vehicleId`.
  - `[003]` Cada vehículo tiene su dirección `#/vehiculos/:vehicleId`, por `id` y no por patente. Después de entrar siempre se va a "Mis vehículos" (`#/`).
  - La descripción de la primera línea de CLAUDE.md pasa a decir "de uno o más vehículos".

  En ese mismo paso, actualizar `specs/README.md`: la fila de 003 (número, nombre, qué aporta, estado y rama), las filas de 001 y 002 si cambia su estado, las notas `001 -> 003` y `002 -> 003`, y el fuera de alcance acumulado.

**Cierre (2026-11-29)**: el dueño dio por terminada esta spec, después del merge a `main` (PR #6), en la rama `003-varios-vehiculos-cierre`. Antes, un agente probó en Chrome de escritorio todo lo que se puede probar ahí. T077–T089 quedan sin marcar: lo que necesita al dueño, dispositivos reales o producción pasa a la próxima spec (lista de abajo), junto con el bug que anota T076.

- **Ya verificado por un agente en Chrome de escritorio**, además de T071, T075 y T076. Se usó `dev.docker-compose.yml`, Mailpit, dos cuentas de prueba nuevas y, como "otro dispositivo", una segunda pestaña con la misma sesión o `curl` con su propia sesión:
  - **V2**:
    - CL11: "AD 789 EF · 1.000 services", y la lista abre con los 1.000 en orden;
    - CL20: con la sesión de hace 31 días y un vehículo abierto, Guardar un service lleva a Iniciá sesión con "Tu sesión se cerró. Iniciá sesión de nuevo.", el service no se guarda y después de entrar se ve "Mis vehículos";
    - CL17: sin conexión al entrar a "Mis vehículos" (ver V7).
  - **V4**, escenarios 1 a 3, con las libretas leídas con pdf-lib sin guardar el archivo:
    - `guantera-AB123CD.pdf`: 4 hojas A5;
    - `guantera-A123BCD.pdf`: 3 hojas;
    - cada una con su patente, "3 services registrados" o "2 services registrados" y solo sus services, y "—" donde no hay costo;
    - sin services, "Todavía no cargaste ningún service." y no se descarga nada.
  - **V5**:
    - escenario 3: corregido el primero, sigue primero, y al actualizar su pantalla sigue en la misma dirección con sus services;
    - escenario 4: el texto exacto de la confirmación, con el foco en Cancelar; Cancelar no cambia nada y devuelve el foco al botón;
    - escenarios 5 y 6 (CL7);
    - escenario 7: la dirección del vehículo eliminado da "No encontramos lo que buscás."; agregado otra vez, queda al final con otra dirección, y Atrás desde él vuelve a la lista;
    - escenario 9: el texto de Eliminar cuenta; con la contraseña incorrecta, "La contraseña es incorrecta." con `aria-invalid` y el foco en el campo; con la correcta, "Tu cuenta fue eliminada.";
    - escenario 10: la cuenta creada y confirmada otra vez con el mismo email empieza sin vehículos.
  - **V6**:
    - escenario 5 con Corregir patente y con Descargar libreta: "Este vehículo fue eliminado desde otro dispositivo.", nada guardado ni descargado, y la lista ya sin el vehículo;
    - escenarios 6, 7 y 8 (CL21), CL16 (la patente que agregó la otra pestaña da "Ya tenés un vehículo con esa patente." al corregir) y CL22;
    - escenarios 1 y 3, con dos pedidos a la vez desde el navegador: la misma patente da `201` y `409 plateTaken`, y dos patentes distintas dan `201` las dos. El 2 y el 4 los cubre T058.
  - **V7**, con la red lenta simulada con `docker pause` del server y sin conexión con `docker stop`, como en 002:
    - "Cargando…" en "Mis vehículos";
    - "Guardando…" con `aria-disabled`: tres toques agregan un solo vehículo;
    - "No se pudo guardar…" con la patente escrita;
    - "No se pudo cargar…" con Reintentar en "Mis vehículos" y en la pantalla del vehículo, y Reintentar anda cuando vuelve el server.
  - **V9, la parte de desarrollo**:
    - los 117 pedidos van al origen de Guantera;
    - pdf-lib queda en su chunk, que la pantalla del vehículo precarga cuando el navegador está libre (como decidió 002);
    - la consola no tiene errores.
  - **V11 (a) parcial**, solo con el teclado: Agregar vehículo, la patente con Enter, Volver a Mis vehículos, abrir el vehículo y Eliminar vehículo. Enter abre la confirmación, Esc la cierra y devuelve el foco, y Shift+Tab y Enter eliminan. Cada control alcanzado con Tab muestra el contorno de 3 px.
  - **V13 en desarrollo**, con los cambios de la tabla de quickstart.md:
    - crear la cuenta con `" V3-Cierre-A@guantera.test "`, confirmarla por Mailpit (asunto, remitente y texto) y llegar a "Mis vehículos";
    - cargar un service desde la pantalla, editarlo y eliminarlo;
    - CL7 con `#/vehiculos/<id>/services/999999/editar`, con el service de otra cuenta y con el vehículo de otra cuenta. Una ruta desconocida debajo de un vehículo lleva a `#/`, como dice contracts/ui.md;
    - recuperar la contraseña: el mensaje de RN4, el email, la contraseña nueva y la sesión del otro dispositivo cerrada (`sessionClosed`); la contraseña anterior se rechaza;
    - Cerrar sesión desde "Mis vehículos" sin confirmación, y Atrás no muestra datos;
    - el bloqueo al sexto intento con un email sin cuenta.
- **Bug sin corregir, pasa a la próxima spec**: el de T076, que se volvió a reproducir en este recorrido. Después de "Este service fue eliminado desde otro dispositivo.", Volver a Mis vehículos necesita dos toques (FR-005 pide uno). Corregirlo cambia contracts/ui.md y R9 de research.md, así que lo decide el dueño.
- **Pasa a la próxima spec**:
  - T069: `nplus1 scan` no ve las rutas con `prefix: "/api"`;
  - V1–V8 en el celular de referencia y en la computadora, con dos dispositivos reales y toques a la vez, y V7 con el throttling real de DevTools ("Slow 4G" y "Offline"), que corta en el navegador y no en el server (T077);
  - V13 en el celular y en la computadora, con el contenido completo de las libretas de 0, 1, 3 y 100 services (T078, incluye T096 de v1);
  - las verificaciones en el entorno de producción: V9 de v2 (T079), V10 de v2 con el SMTP real en Gmail y Outlook (T080), V9 en el celular de referencia con 4G (T081), la prueba de carga (T082), la restauración de copias con V12 (T083), Uptime Kuma (T084) y el registro de actividad con las IPs reales (T085);
  - el resto de V11: el teclado con el máximo de 20 y la patente repetida, TalkBack, VoiceOver, el zoom del navegador al 200 %, los gestores de contraseñas, Lighthouse y la comprobación de T178 de v2 en el celular, Safari y Firefox (T086);
  - las libretas en otros dispositivos y navegadores (T087);
  - la revisión legal de FR-011 de v2 (T088);
  - la comprobación de T004 de v2 al commitear (T089).
- **Para mirar en la próxima spec** (sigue de 002): las pantallas Cargando… y "No se pudo cargar…" de `AccountRoute` y `VehicleRoute` no tienen `<h1>`. La spec no lo pide, pero Lighthouse puede marcarlo.

---

## Dependencies & Execution Order

### Dependencias entre fases

- **Setup (Fase 1)**: no depende de nada.
- **Foundational (Fase 2)**: depende de Setup y **bloquea todas las historias**.
  - **Server**: T002 → T003 → T008. T004–T006 en paralelo con T002; T007 depende de T004 y T006. Los tests T009–T013 dependen de T008 (T011 y T012 van después de T010, porque son el mismo archivo). Después, T014 → T015 → T016 → T017 → T018 → T019.
  - **Client**: T020 y T021 en paralelo, T022 después de T021. No depende del server.
- **US1 + US2 (Fase 3)**: depende de Foundational. T023 primero; T024–T035 en paralelo; después T036 → T037 → T038, y T039 en paralelo con ellas; T040–T046 dependen de T038 (T045 solo de T022); T047 depende de T040–T046; T048 cierra la fase.
- **US3 (Fase 4)**: depende de la Fase 3 (`VehiclePage`, las rutas hijas y los formularios).
- **US4 (Fase 5)**: depende de la Fase 3. Es independiente de US3.
- **US6 (Fase 6)**: el server depende de la Fase 2 y el client, de la Fase 3. T059 usa Volver a Mis vehículos, así que va después de la Fase 4.
- **US5 (Fase 7)**: depende de la Fase 3. T062 y T066 tocan `texts.ts` y `texts.test.ts`, después de T043 y T045.
- **Operación (Fase 8)**: T067 y T068 dependen de la Fase 2; T069, de todas las historias.
- **Polish (Fase 9)**: depende de todo lo anterior. T077–T089 las hace el dueño y T090 va al final.

### Dependencias entre historias

```text
Setup → Foundational ─► US1 + US2 (MVP) ─┬─► US3 ──► US6 (client)
           │                             ├─► US4
           │                             └─► US5
           └─► US6 (server, T058)
                              (todas) ──► Operación ──► Polish
```

### Dentro de cada fase

- Los tests se escriben primero y tienen que fallar, salvo los de verificación (T056, T058, T059, T063, T064).
- En el server: migración, constantes, tipos y helpers; después el DAO, el service, el controller y la ruta.
- En el client: tipos y services; después el Provider y los helpers; después rutas y páginas; por último `GuanteraRouter`.
- Estos archivos los editan varias tareas, que van en secuencia aunque estén en fases distintas: `server/__tests__/routes/vehicle.route.test.ts` (T010–T012), `server/__tests__/routes/concurrency.route.test.ts` (T013, T058), `client/__tests__/router/GuanteraRouter.test.tsx` (T035, T052, T059, T064), `client/__tests__/pages/VehiclePage.test.tsx` (T031, T050, T056), `client/__tests__/pages/EditPlatePage.test.tsx` (T033, T051, T061), `client/src/constants/texts.ts` y su test (T021, T022, T043, T045, T062, T066), `client/src/pages/VehiclePage/VehiclePage.tsx` (T044, T054, T057) y `client/src/pages/EditPlatePage/EditPlatePage.tsx` (T046, T055, T065).

### Parallel Opportunities

- **Foundational**: el server (T002–T019) y el client (T020–T022) son independientes. En el server, T002, T004, T005 y T006 a la vez, y después los tests T009, T010 y T013.
- **Fase 3**: los tests T024–T035, cada uno en su archivo; T039 junto con T036–T038; T045 en cualquier momento después de T022.
- **Con la Fase 3 terminada**: US3, US4 y US5 pueden avanzar en paralelo si hay más de una persona; T058 (server) puede escribirse desde que termina la Fase 2.
- **Operación**: T067 y T068 a la vez.

---

## Parallel Example: Foundational (server)

```bash
Task: "T002 Tests de la migración en server/__tests__/migrations/migrate.test.ts"
Task: "T004 Constantes en server/src/constants/vars.constant.ts y codes.constant.ts"
Task: "T005 Tipos en server/src/types/app.ts"
Task: "T006 Tests de dbErrorHelper en server/__tests__/helpers/db_error.helper.test.ts"

Task: "T009 Tests en server/__tests__/routes/me.route.test.ts"
Task: "T010 Tests de GET /api/vehicles/:vehicleId en server/__tests__/routes/vehicle.route.test.ts"
Task: "T013 Adaptar account, session, account_deletion, devices y concurrency en server/__tests__/routes/"
```

## Parallel Example: User Stories 1 y 2

```bash
Task: "T024 [US2] Tests en client/__tests__/helpers/formatVehicleItem.test.ts"
Task: "T025 [US2] Tests en client/__tests__/helpers/parseRouteId.test.ts"
Task: "T026 [US1] Tests en client/__tests__/services/vehicleService.test.ts"
Task: "T027 [US1] Tests en client/__tests__/contexts/GuanteraProvider.test.tsx"
Task: "T028 [US2] Tests en client/__tests__/router/VehicleRoute.test.tsx"
Task: "T029 [US2] Tests en client/__tests__/pages/MyVehiclesPage.test.tsx"
Task: "T030 [US1] Tests en client/__tests__/pages/AddVehiclePage.test.tsx"
Task: "T031 [US2] Tests en client/__tests__/pages/VehiclePage.test.tsx"

Task: "T039 [US2] client/src/helpers/formatVehicleItem.ts y parseRouteId.ts"
Task: "T045 [US2] client/src/pages/NotFoundPage/NotFoundPage.tsx"
```

## Parallel Example: User Stories 3, 4 y 5

```bash
Task: "T049 [US3] Tests en client/__tests__/hooks/useRouter.test.tsx"
Task: "T056 [US4] Tests de la libreta en client/__tests__/pages/VehiclePage.test.tsx"
Task: "T062 [US5] Tests en client/__tests__/pages/DeleteAccountPage.test.tsx"
Task: "T063 [US5] Tests en server/__tests__/routes/account_deletion.route.test.ts"
```

---

## Implementation Strategy

### MVP primero (US1 + US2)

La spec dice que US1 y US2 juntas forman el producto mínimo.

1. Fase 1: Setup.
2. Fase 2: Foundational, que bloquea todo. Al terminar, el server ya es v3.
3. Fase 3: US1 + US2. **Parar y validar** V1, V2 y V8.
4. Fase 4: US3. **Parar y validar** V3. Recién ahí se puede publicar con `prod.docker-compose.yml`: hay varios vehículos por cuenta, las cuentas de v2 conservan el suyo primero y desde cada vehículo se vuelve a "Mis vehículos" con un toque (FR-005).

### Entrega incremental

1. Setup + Foundational: la base y la API están listas.
2. US1 + US2: se valida (MVP).
3. US3: Volver a Mis vehículos y la vuelta de los formularios. Se valida V3 y se publica.
4. US4: la libreta de cada vehículo. Se valida V4.
5. US6: dos dispositivos a la vez. Se valida V6.
6. US5: corregir, eliminar el vehículo y eliminar la cuenta. Se valida V5.
7. Operación: sembrado, k6 y N+1 (T067–T069).
8. Polish: T070–T076 automáticos y del agente, T077–T089 manuales y T090 de mantenimiento.

### Con más de una persona

Con Foundational terminada:

- A hace el client de la Fase 3, que es el camino más largo;
- B hace T058 (concurrencia del server) y la Fase 8 (T067 y T068).

Con la Fase 3 terminada, A sigue con US3 y US6 (client), y B con US4 y US5.

---

## Notes

- Las tareas marcadas [P] tocan archivos distintos y no dependen de tareas sin terminar.
- La etiqueta [USn] relaciona la tarea con su historia de spec.md.
- Cada historia se puede probar sola en su checkpoint, a partir del MVP.
- Hay que comprobar que los tests fallan antes de implementar, salvo los de verificación (T056, T058, T059, T063 y T064).
- Las tareas T077–T089 no las puede hacer un agente: necesitan celulares reales, lectores de pantalla, Safari, un SMTP real, el entorno de producción y Uptime Kuma.
- El dueño commitea a mano después de revisar. Ninguna tarea commitea.
- **Cuándo parar y preguntar** (principio 3 de la constitución):
  - si un texto, una regla o un comportamiento no está en spec.md, data-model.md o contracts/;
  - si una sentencia no se puede escribir con la cantidad de consultas de contracts/api.md, o una regla de concurrencia no entra en una sola sentencia;
  - si la prueba de carga no cumple RN4 con un solo proceso: antes de sumar réplicas o caché hay que decidirlo en el plan (research R7).
