---
description: "Lista de tareas para implementar Guantera v9 — Kilometraje actual"
---

# Tasks: Guantera v9 — Kilometraje actual

**Input**: documentos de diseño en `specs/009-kilometraje-actual/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/api.md](./contracts/api.md), [contracts/ui.md](./contracts/ui.md), [quickstart.md](./quickstart.md) y el [contrato de la libreta](../001-libreta-services/contracts/libreta-pdf.md), modificado por 009. Base: [tasks.md de v8](../008-mantenimiento-tecnico/tasks.md).

**Tests**: se incluyen. El plan los pide (Technical Context y research R15):

- server: Jest con `app.inject()` contra PostgreSQL real:
  - la migración sobre una base de v8;
  - `PUT .../mileage` con cada error;
  - la subida al agregar y al editar un service, el reintento que no vuelve a subir y eliminar, que no baja;
  - las carreras desde dos dispositivos;
  - `currentMileage` en las tres lecturas;
  - el conteo de sentencias;
- client: Jest, Testing Library y jest-axe, con `renderAppStrict` para montar la app en una dirección:
  - `MileageCard`, `UpdateMileagePage` y `VehicleCard`;
  - `VehiclePage`, el provider y `VehicleService`;
  - `buildLogbookContent` y la portada de `logbookPdfService`;
  - el control de las rutas (`GuanteraRouter.addresses.test.tsx`);
- una cobertura de 70 % o más en los dos paquetes.

En cada fase, los tests van primero y tienen que fallar antes de implementar, salvo los de verificación que marca la sección siguiente. Cada bug que aparezca lleva su test, que falla antes de corregirlo (CLAUDE.md).

**Organización**: las tareas están agrupadas por user story, así cada historia se puede implementar y probar por separado.

## Formato: `[ID] [P?] [Story] Descripción`

- **[P]**: se puede hacer en paralelo, porque toca otros archivos y no depende de tareas sin terminar. Dentro de una fase, vale después de las tareas de las que depende (Dependencies & Execution Order).
- **[Story]**: la user story de la tarea (US1 a US5, como en spec.md).
- Cada tarea dice la ruta exacta de sus archivos, desde la raíz del repo.

## Decisiones de esta lista

- **Las fases son las del plan.**
  - La fase 0 del plan es la Fase 1 (Setup) y la fase 1 del plan (Base) es la Fase 2 (Foundational).
  - Después va una fase por historia, en el orden de prioridad de la spec: US1 y US2 (P1), US3 y US4 (P2) y US5 (P3).
  - La Fase 8 es el cierre (fase 7 del plan).
- **Qué se ve en el navegador al final de cada fase** (plan: la app se puede usar al final de cada una):
  - Fase 2: lo mismo que en v8. La base ya tiene las columnas, y las lecturas traen `currentMileage`, pero el client todavía no lo muestra.
  - Fase 3 (US1): la tarjeta y la ventana "Actualizar kilometraje". Un service todavía no sube el kilometraje.
  - Fase 4 (US2): el alta y la edición de un service lo suben.
  - Fase 5 (US3): "Mis vehículos" lo muestra.
  - Fase 6 (US4): la portada de la libreta lo muestra.
  - Fase 7 (US5): nada nuevo a la vista: las carreras, la prueba de carga, el sembrado y la medición en Chrome.
- **La edición de un service bloquea primero el vehículo.** La sentencia de [data-model.md](./data-model.md#editar-un-service--servicerecorddaoupdate) bloquea el service (`old ... FOR UPDATE`) y después la fila del vehículo (`raised`). Eliminar el vehículo lo hace al revés: bloquea el vehículo y después, por la cascada, sus services. Si los dos van a la vez, cada uno espera al otro: PostgreSQL corta uno con `40P01` (deadlock) y ese pedido responde 500. Con el alta no pasa: no bloquea ningún service.
  - Por eso, en la edición, `v` bloquea el vehículo (`SELECT id FROM vehicles WHERE id = $1 AND account_id = $2 FOR NO KEY UPDATE`) antes de tocar el service. Así las dos sentencias toman los bloqueos en el mismo orden.
  - Sigue siendo una sola sentencia, y dos ediciones del mismo vehículo se ordenan por el vehículo, como ya pasa con la carga a mano.
  - T026 lo prueba antes de T029: falla hasta que `v` bloquea el vehículo.
  - Ya está en research R6 y R15, data-model.md, contracts/api.md y plan.md (2026-12-09, después de `/speckit-analyze`).
- **El sembrado solo toca las cuentas de la prueba.** El `UPDATE` de la migración no filtra por cuenta, y el sembrado se corre contra producción o un servidor igual (quickstart.md, V10): copiado tal cual, pisaría el kilometraje de todos los vehículos. T039 lo limita a los vehículos de las cuentas `carga-%@guantera.test`. Ya está en R14 y en data-model.md.
- **Fechas en los tests.**
  - Los tests del server usan fechas pasadas fijas, nunca posteriores a hoy, porque `dateHelper.isValidServiceDate` acepta hasta mañana en UTC. Por ejemplo, el CA8 va con `2026-11-20` en lugar del 10/12/2026 de la spec (Assumptions, "Fechas de los ejemplos").
  - Los del client calculan "hoy" con `getToday()` dentro del test, sin relojes falsos, como los demás tests de la ventana de un service.
- **Tests de verificación.** Algunos tests comprueban algo que ya es así o que no necesita código nuevo, y pueden pasar de entrada:
  - el kilometraje que se mantiene al corregir la patente (CL8, T006);
  - el valor nuevo en la pantalla del vehículo después de guardar un service (T027): el provider ya pide la vista otra vez ([005]);
  - "Mis vehículos" con el valor nuevo al volver (CA16, T031): `enterMyVehicles` ya pide la lista otra vez;
  - las carreras de T037.

  Si alguno falla, es un bug: se corrige con ese test, que falló antes (CLAUDE.md).
- **Lo que jsdom no dibuja** no tiene test de Jest: la disposición, los cortes de pantalla y de contenedor y el tamaño de los elementos. Se mide en Chrome con `<iframe>` del mismo origen, como en T137 y T138 de 005 (T040).
- **Comprobado al armar las tareas**, con el código de la rama:
  - `pg` devuelve las columnas `date` como texto `AAAA-MM-DD` (`server/src/configs/db.config.ts`), así que `RETURNING current_km_date AS date` ya sale con el formato de la API;
  - `seedServices` y `seedServicesInAccount` de `server/__tests__/__mocks__/session.mock.ts` insertan services con SQL y no suben el kilometraje (data-model.md, "Sembrados"). El test que lo necesita lo fija con `seedMileage` (T006);
  - `waitForLockWait` de `server/__tests__/routes/concurrency.route.test.ts` está adentro del `describe` de v6 y cuenta solo `wait_event = 'transactionid'`. Una segunda espera sobre la misma fila figura como `wait_event = 'tuple'`;
  - `send` de `server/__tests__/__mocks__/inject.mock.ts` no manda `Origin`. Los tests de 403 y 415 arman el pedido con `app.inject`, como los de `service_search.route.test.ts`;
  - `client/src/pages/EditPlatePage/EditPlatePage.css` está vacío: la ventana usa las clases de `Window`;
  - `.profile-page__card` (`client/src/pages/ProfilePage/ProfilePage.css`) tiene `display: grid`, `gap: var(--space-2)`, `padding: var(--space-3)` (`--space-4` desde 40 rem), `--color-surface`, el borde de `0.0625rem` con `--color-line` y `--radius-card`;
  - `.vehicle-page__footer > .action--text` le saca el subrayado a "Corregir patente". `MileageCard` no va en el pie, así que su botón queda subrayado (RN4);
  - `RN3_ADDRESSES` de `client/__tests__/router/GuanteraRouter.addresses.test.tsx` tiene 17 direcciones más `*`;
  - el test "should use the fonts and colors of RN16 on the cover" de `client/__tests__/services/logbookPdfService.test.ts` espera dos textos de 12 pt con `createMockVehicle()`. Con `currentMileage: null` siguen siendo dos;
  - v8 cerró con el chunk inicial en 112,49 kB con gzip, el CSS en 5,67 kB, 1.905 tests en `client/` y 598 en `server/`.
- **Datos de prueba del agente**: se crean una sola vez, en T002, con v8, y se eliminan al final de T045. T040 y T045 usan los mismos. No se tocan las cuentas del dueño.
- **Quién hace cada tarea**:
  - el agente de `/speckit-implement` hace T001–T045 y T117;
  - T040 y T045 necesitan Chrome de escritorio con Claude in Chrome y `dev.docker-compose.yml`. Si el agente no los tiene, quedan para otra sesión que sí los tenga;
  - T046–T116 las hace el dueño. V10 (T055) también la puede correr un agente en la computadora del dueño, si el dueño lo pide, como el 2026-12-08 en 008.

## Reglas que valen para todas las tareas

Siguen todas las [reglas de la lista de v8](../008-mantenimiento-tecnico/tasks.md#reglas-que-valen-para-todas-las-tareas), que incluyen las de v7, v6, v5 y v4:

- Node 22 en `client/` y Node 24 en `server/`, con Docker corriendo para sus tests;
- fin de línea LF;
- sin comentarios y sin secretos;
- convenciones del client y CSS con variables, medidas solo en `rem`;
- tests del client en inglés, con los servicios mockeados con `apiOk`, `apiHttpError`, `apiNetworkError` y `deferred()`; los del server, en español, como los que ya existen;
- direcciones en inglés, sin `/` como destino;
- commits del dueño.

Lo que suma v9:

- **Textos**: solo los ocho de [contracts/ui.md](./contracts/ui.md#se-agregan), copiados tal cual. Ningún otro texto cambia, tampoco los de los emails.
- **Códigos**: ninguno nuevo en `server/src/constants/codes.constant.ts` ni en `messages.constant.ts`. Se usan `invalidPayload` y `vehicleNotFound`.
- **`accounts.vehicle_count`**: nada inserta en `vehicles` sin subirlo, tampoco los tests nuevos ni el sembrado ([003]). La migración y el sembrado solo actualizan.
- **Sentencias**: cada endpoint mantiene su cantidad fija, sin consultas en un bucle ([contracts/api.md](./contracts/api.md#consultas-por-endpoint)). Las tres lecturas no suman consultas.
- **Formato**: antes de dar por terminada una tarea, `npm run lint` tiene que pasar en el paquete que tocó, y los `.css` cambiados, `npx prettier --check`.
- **Commits**: el dueño commitea a mano. Ninguna tarea commitea.

---

## Fase 1: Setup (infraestructura compartida)

**Propósito**: confirmar que la rama parte de un estado sano, dejar con v8 los datos de "Antes de publicar v9" y pasar a los documentos de diseño lo que decidió esta lista (fase 0 del plan). v9 no suma dependencias.

- [X] T001 Comprobar el punto de partida en la rama `009-kilometraje-actual`, antes de cambiar nada:
  - `npm run lint`, `npm run type-check` y `npm test` en `client/` (Node 22) y en `server/` (Node 24, con Docker corriendo);
  - `npm run build` en `client/`: anotar el peso con gzip del chunk inicial (`index-*.js`) y del CSS. Es la base para comparar en T041; v8 cerró con 112,49 kB y 5,67 kB;
  - `sh .husky/pre-commit` desde la raíz, sin nada en el área de preparación (`git diff --cached --quiet`): pasa;
  - `server/migrations/` tiene de `0001` a `0005`, y `schema_migrations` de la base de desarrollo, las mismas cinco.

  Si algo falla antes de empezar, se avisa al dueño y no se arregla dentro de esta lista sin que lo decida.
- [X] T002 Datos de "Antes de publicar v9" ([quickstart.md](./quickstart.md#datos-de-prueba), plan, fase 0), con v8 corriendo (`docker compose -f dev.docker-compose.yml up --build`) y **antes de T005**: desde que existe `0006_kilometraje_actual.sql`, el server de desarrollo la aplica la próxima vez que arranca.
  - Si lo hace un agente, crea por la API su propia cuenta de Ana, `ana.v9@guantera.test`, confirmada con Mailpit y con una contraseña al azar que no se anota. No toca las del dueño.
  - En la cuenta de Ana, con la app:
    - AD 789 GH con tres services: 30.000 km el 10/01/2026, 45.000 km el 15/03/2026 y 45.000 km el 20/04/2026;
    - A 123 BCD sin services;
    - AB 123 CD con 37 services y AC 456 EF con 3, de fechas y kilómetros distintos.
  - Con el SQL de "Mirar lo que se guarda" de quickstart.md, anotar el service de más kilómetros de AB 123 CD y AC 456 EF (con la fecha más reciente si empatan). Lo comprueba T045 (V3).
  - Descargar con v8 la libreta de AB 123 CD y guardarla: V5 la compara con la de v9 (T045, T050).
- [X] T003 [P] Pasar a los documentos de diseño lo que se comprobó y se decidió al armar esta lista (ver "Decisiones de esta lista"):
  - [research.md](./research.md):
    - R6: la edición bloquea primero el vehículo (`v ... FOR NO KEY UPDATE`), para tomar los bloqueos en el mismo orden que eliminar el vehículo y no trabarse con él. Suma a "Alternativas descartadas" la sentencia sin ese bloqueo;
    - R14: el `UPDATE` de `seed.ts` se limita a los vehículos de las cuentas `carga-%@guantera.test`;
    - R15: las carreras suman "editar un service que sube el kilometraje y eliminar el vehículo a la vez", y `waitForLockWait` pasa al nivel del archivo y cuenta esperas de bloqueo (`wait_event_type = 'Lock'`);
  - [data-model.md](./data-model.md):
    - "Editar un service": `v` con `FOR NO KEY UPDATE`;
    - "Sembrados": el filtro por las cuentas de la prueba;
  - [plan.md](./plan.md), Constraints: la edición bloquea el vehículo y después el service;
  - [contracts/api.md](./contracts/api.md), "Consultas por endpoint": la edición bloquea el vehículo y el service, en ese orden.

  Hecha el 2026-12-09, después de `/speckit-analyze`.

---

## Fase 2: Foundational (requisitos que bloquean todo)

**Propósito**: la base (fase 1 del plan): la migración `0006` con su test; en el server, los tipos, `CurrentMileageSchema` y `currentMileage` en las tres lecturas, con el mismo conteo de sentencias; en el client, los tipos, los mocks con `currentMileage`, los textos y `--font-size-mileage`.

**⚠️ CRITICAL**: ninguna historia puede empezar hasta terminar esta fase.

### Server

- [X] T004 [P] Primero los tests de la migración en `server/__tests__/migrations/migrate.test.ts`, que tienen que fallar porque `0006` no existe ([data-model.md](./data-model.md#migración-0006), R1, R2):
  - "registra las migraciones en schema_migrations" suma `0006_kilometraje_actual.sql`;
  - "registra 0006 una sola vez aunque el runner vuelva a correr";
  - **una base de v8 a 0006** (CA12, CL10, FR-008), como "pasa una base de v2 a 0003": dentro de `Db.transaction`, en un esquema `migracion_v8` con `SET LOCAL search_path`, aplica `0001` a `0005`, siembra con SQL y aplica `0006`:
    - una cuenta con tres vehículos, insertados subiendo `vehicle_count` en la misma sentencia, como `seedVehicle` ([003]);
    - AD 789 GH con services de 30.000 km (2026-01-10), 45.000 km (2026-03-15) y 45.000 km (2026-04-20): queda con `current_km = 45000` y `current_km_date = '2026-04-20'`, la fecha más reciente de los empatados;
    - AB 123 CD con un service de 60.000 km del 2025-05-01 y otro de 50.000 km del 2026-02-01: queda con 60.000 y `2025-05-01`, el de más kilómetros aunque no sea el último;
    - A 123 BCD sin services: queda con las dos columnas en `NULL`;
    - `vehicle_count`, los vehículos y los services no cambian;
    - los `CHECK` rechazan con `23514`: `current_km` sin fecha y la fecha sin kilómetros (`vehicles_current_km_pair_check`), `-1`, `2000001` y `1899-12-31`;
    - la transacción termina con `commit: false` y el esquema no queda.
- [X] T005 Implementar `server/migrations/0006_kilometraje_actual.sql` tal cual [data-model.md](./data-model.md#migración-0006): el `ALTER TABLE` con las dos columnas, sus `CHECK` y `vehicles_current_km_pair_check`, y el `UPDATE ... FROM (SELECT DISTINCT ON (vehicle_id) ... ORDER BY vehicle_id, km DESC, date DESC)`. Sin comentarios. Pasa T004.
- [X] T006 [P] Primero los tests de las tres lecturas, que tienen que fallar porque ninguna trae `currentMileage` (R8, [contracts/api.md](./contracts/api.md#objetos)):
  - `server/__tests__/__mocks__/session.mock.ts`: `seedMileage(vehicleId, km, date)`, con `UPDATE vehicles SET current_km = $2, current_km_date = $3 WHERE id = $1`;
  - `server/__tests__/routes/me.route.test.ts`:
    - un vehículo sin kilometraje trae `currentMileage: null`, y uno con `seedMileage(…, 52300, "2026-12-08")`, `{ km: 52300, date: "2026-12-08" }`;
    - `lastRecord` no depende de `currentMileage`: un vehículo con `seedMileage` de 40.000 y un service de 55.000 trae los dos como están;
    - "no trae services ni campos de más" y "la página 2 trae solo las claves de la cuenta y de cada vehículo" suman `currentMileage`;
    - "hace 2 sentencias con 20 vehículos de 100 services" sigue en 2, ahora con kilometraje en los 20 (CA18);
    - "cada cuenta ve solo su lista…" suma un kilometraje distinto por cuenta, y cada una ve el suyo;
  - `server/__tests__/routes/service_search.route.test.ts`:
    - `currentMileage` en `null` sin kilometraje y con el valor de `seedMileage`, igual en cualquier página, búsqueda o año;
    - "responde exactamente las claves de VehicleRecordsPage" lo suma;
    - el `describe` "sentencias (research R13)" sigue con la misma cantidad;
  - `server/__tests__/routes/vehicle.route.test.ts`:
    - `GET /api/vehicles/:vehicleId` trae `currentMileage` en `null` y con valor, y "sin campos de más" lo suma;
    - con el vehículo de otra cuenta sigue en 404, sin datos;
    - `PATCH` (corregir la patente) deja el kilometraje y su fecha como estaban (CL8). Es de verificación.
- [X] T007 Tipos, esquemas y lecturas del server, hasta que pase T006 (R8, [data-model.md](./data-model.md#lecturas-que-suman-currentmileage)):
  - `server/src/types/app.ts`: `CurrentMileage { km: number; date: string }`, y `currentMileage: CurrentMileage | null` en `Vehicle`, `VehicleSummary` y `VehicleRecordsPage`;
  - `server/src/schemas/me.schema.ts`: `CurrentMileageSchema = Type.Union([Type.Object({ km: Type.Integer(), date: Type.String() }), Type.Null()])`, junto a `LastRecordSchema`, y `currentMileage` en `VehicleSummarySchema`;
  - `server/src/schemas/service_record.schema.ts`: `currentMileage` en `VehicleRecordsPageSchema`;
  - `server/src/schemas/vehicle.schema.ts`: `currentMileage` en `VehicleSchema`;
  - `server/src/daos/vehicle.dao.ts`:
    - `findMe`: la subconsulta de la página suma `current_km, current_km_date`, y el `json_build_object` de cada vehículo, `'currentMileage', CASE WHEN v.current_km IS NULL THEN NULL ELSE json_build_object('km', v.current_km, 'date', v.current_km_date) END`;
    - `findById`: el mismo `CASE … END AS "currentMileage"`;
  - `server/src/daos/service_record.dao.ts`, `search`: `v` suma las dos columnas y el `SELECT` final, el mismo `CASE … END AS "currentMileage"`.

  Ninguna consulta nueva ni `JOIN`.

### Client

- [X] T008 [P] Primero, en `client/__tests__/constants/texts.test.ts`, un `describe("v9 texts")` que falla porque los textos no existen ([contracts/ui.md](./contracts/ui.md#se-agregan)):
  - los seis fijos, tal cual: "Kilometraje actual", "Sin cargar", "Actualizar kilometraje", "Lo que marca hoy el tablero.", "Kilometraje actualizado." y "Kilometraje actual:";
  - `mileageUpdatedOn("08/12/2026")` da "Actualizado el 08/12/2026";
  - `coverMileage("52.300 km", "08/12/2026")` da "Kilometraje actual: 52.300 km, al 08/12/2026".
- [X] T009 Sumar a `client/src/constants/texts.ts` los ocho textos de la tabla de [contracts/ui.md](./contracts/ui.md#se-agregan): `currentMileageLabel`, `mileageNotSet`, `updateMileage`, `mileageHint`, `mileageUpdated`, `mileageSpokenPrefix`, `mileageUpdatedOn(date)` y `coverMileage(km, date)`. Pasa T008.
- [X] T010 [P] Primero, en `client/__tests__/contexts/GuanteraProvider.test.tsx`, el kilometraje de `emptyRecordsPage` (R13). Falla hasta T011:
  - después de `addVehicle`, `vehicle.currentMileage` es `null`;
  - `fetchLatest` con una respuesta sin services y `currentMileage: { km: 52300, date: "2026-12-08" }` deja ese valor en `vehicle`.
- [X] T011 Tipos y mocks del client, hasta que pase T010 ([data-model.md](./data-model.md#constantes-y-tipos)):
  - `client/src/types/app.ts`: `CurrentMileage { km: number; date: string }`, `currentMileage: CurrentMileage | null` en `Vehicle`, `VehicleSummary` y `VehicleRecordsPage`, y `"mileageUpdated"` en `ToastKey`. `CoverPage.mileage` llega con US4 (T036), y `updateMileage` del contexto, con US1 (T022);
  - `client/src/contexts/GuanteraContext/GuanteraProvider.tsx`: `emptyRecordsPage(id, plate, currentMileage)`, con `null` en `addVehicle` y `latest.currentMileage` en `fetchLatest`;
  - `client/__tests__/__mocks__/vehicle.mock.ts`: `currentMileage: null` en `createMockVehicle`, `createMockEmptyVehicle`, `createMockVehicleSummary` y `createMockRecordsPage` (todos aceptan sobrescribirlo), y `pageFrom` devuelve `vehicle.currentMileage`;
  - `client/__tests__/__mocks__/vehicleServer.mock.ts`: `serveAccount` agrega los vehículos con `currentMileage: null`, en la lista y en el mapa;
  - los objetos literales de `Vehicle`, `VehicleSummary` y `VehicleRecordsPage` que señale `npm run type-check` en los tests (por ejemplo, en `VehicleCard.test.tsx`, `GuanteraProvider.test.tsx`, `buildLogbookContent.test.ts`, `EditPlatePage.test.tsx`, `MyVehiclesPage.test.tsx`, `VehiclePage.test.tsx` y `GuanteraRouter.test.tsx`) suman `currentMileage: null`.

  Ninguna pantalla cambia todavía.
- [X] T012 [P] `client/src/styles/global.css`: `--font-size-mileage: var(--font-size-lg);` en `:root`, junto a `--font-size-card-data`. No cambia en los cortes de 40 y 64 rem ([contracts/ui.md](./contracts/ui.md#sistema-visual)).

**Checkpoint**: `npm run lint`, `npm run type-check` y `npm test` en los dos paquetes en verde. La app se ve y funciona como v8.

---

## Fase 3: User Story 1 — Cargar el kilometraje a mano (Priority: P1) 🎯 MVP

**Goal**: desde la pantalla de un vehículo, el dueño toca "Actualizar kilometraje", escribe lo que marca el tablero y guarda; la tarjeta muestra el valor con la fecha de hoy (fase 2 del plan; FR-001–FR-003, FR-007, FR-009, RN1, RN2, RN4, RN7; CA1–CA7, CL1, CL5, CL7, CL14–CL16).

**Independent Test**: en un vehículo sin services, cargar un kilometraje, volver a abrir la ventana, cambiarlo por uno menor, guardar el mismo número otro día y probar los errores del campo, sin conexión y desde dos dispositivos.

### Tests para User Story 1

- [X] T013 [P] [US1] `server/__tests__/routes/mileage.route.test.ts`, nuevo, con `buildApp`, `resetDatabase`, `send` y `seedAccountWithSession` como `service_record.route.test.ts` ([contracts/api.md](./contracts/api.md#put-apivehiclesvehicleidmileage---actualizar-el-kilometraje-fr-007-rn2-rn7--nuevo), R3, R4). Falla con 404, porque la ruta no existe:
  - **Guarda**: `PUT /api/vehicles/:vehicleId/mileage` con `{ km: 52300, date: "2026-12-08" }` responde 200 con `{ km: 52300, date: "2026-12-08" }`, sin otras claves, y la fila queda con esos valores;
  - **pisa lo anterior**: con 52.300, guardar 40.000 deja 40.000 (CL1, CA5), y guardar 52.300 otra vez con `2026-12-09` deja la fecha nueva (CA6). Queda el último que se guardó (CL6);
  - **0 y 2.000.000** se aceptan; también una fecha anterior a la que tenía;
  - **400 `invalidPayload`**, sin cambiar la fila: `52300.5`, `-1`, `2000001`, `null`, `"52300"`, sin `km`, sin `date`, `"08/12/2026"`, `"2026-02-30"`, `"1899-12-31"`, pasado mañana en UTC, una propiedad de más y `vehicleId` `"abc"`;
  - **404 `vehicleNotFound`**: con el vehículo de otra cuenta, que no cambia, y con uno que no existe o se eliminó (RN7, CL14);
  - **401 `noSession`** sin cookie; **415** sin `Content-Type: application/json`; **403 `forbiddenOrigin`** desde otro origen;
  - **sentencias**: S + 1 con `countQueries` (2 en total), y solo S con el cuerpo inválido;
  - **sin registro de actividad**: `activity_log` no suma filas (Assumptions).
- [X] T014 [P] [US1] `client/__tests__/services/vehicleService.test.ts`: `updateMileage(42, 52300, "2026-12-08")` llama a `ApiService.request("PUT", "/vehicles/42/mileage", { km: 52300, date: "2026-12-08" })` y devuelve su resultado. Falla hasta T021.
- [X] T015 [P] [US1] `client/__tests__/contexts/GuanteraProvider.test.tsx`, `updateMileage` (R13, [data-model.md](./data-model.md#guanteraprovider)). Falla hasta T022:
  - con 200, cambia `vehicle.currentMileage` por la respuesta, devuelve `{ ok: true }` y no vuelve a pedir la vista ni la lista;
  - `vehicleNotFound`, `sessionClosed` y la falta de conexión pasan por `fail`, como en `updatePlate`: devuelven su `reason`, y `sessionClosed` cierra la sesión;
  - sin vehículo abierto, devuelve `vehicleNotFound` sin llamar al servicio.
- [X] T016 [P] [US1] `client/__tests__/components/MileageCard.test.tsx`, nuevo ([contracts/ui.md](./contracts/ui.md#mileagecard-nuevo), RN4, CA1). Falla porque el componente no existe:
  - **con kilometraje** (`{ km: 52300, date: "2026-12-08" }`): un `<dl>` con el `<dt>` "Kilometraje actual" y dos `<dd>`, "52.300 km" y "Actualizado el 08/12/2026", en ese orden, y después el botón;
  - **sin kilometraje**: un solo `<dd>`, "Sin cargar";
  - **el botón**: "Actualizar kilometraje", con `id="update-mileage"`, la clase `action--text` y el ícono `pencil`. Tocarlo llama a `onUpdate`;
  - **sin íconos** en la etiqueta, el valor, la fecha ni "Sin cargar" (`expectNoIcon`, RN2 de v7);
  - **las clases** `mileage-card__label`, `__value`, `__date` y `__empty`;
  - **jest-axe** sin excepciones, con y sin kilometraje.
- [X] T017 [P] [US1] `client/__tests__/pages/UpdateMileagePage.test.tsx`, nuevo, armado como `EditPlatePage.test.tsx`: `jest.mock("@/services/vehicleService")`, `serveVehicles` y `renderApp` con `["/vehicles/42", "/vehicles/42/mileage"]` ([contracts/ui.md](./contracts/ui.md#actualizar-kilometraje-updatemileagepage-fr-003-fr-007-rn2), R9). Falla hasta T021–T025:
  - **la ventana** (CA7, RN2): un `dialog` "Actualizar kilometraje" sobre la pantalla del vehículo, con el foco en el campo "Kilometraje actual", vacío sin kilometraje, con "km" adentro (`aria-hidden`) y la pista "Lo que marca hoy el tablero." en su `aria-describedby`. El campo tiene `inputMode="numeric"`. Sin íconos en el título, "Guardar" ni "Cancelar";
  - **completo** (CA3): con `{ km: 52300, … }`, el campo viene con "52.300";
  - **guardar** (CA2): escribir 52300 y tocar "Guardar" llama a `updateMileage(42, 52300, getToday())`, cierra la ventana, muestra "Kilometraje actualizado.", deja el foco en "Actualizar kilometraje" y la tarjeta muestra "52.300 km" y "Actualizado el" con `formatDate(getToday())`. "52.300", con el punto, también se guarda como 52300;
  - **menor** (CA5, CL1): con 52.300, guardar 40.000 se guarda, con el mismo aviso y ninguno más;
  - **igual** (CA6): con `{ km: 52300, date: "2026-12-08" }`, guardar 52.300 llama al servicio y la tarjeta pasa a la fecha de hoy;
  - **errores** (CA4, CL5): vacío, "52,5" y "2.000.001" muestran "Ingresá el kilometraje.", "El kilometraje tiene que ser un número entero, sin decimales." y "El kilometraje no puede superar los 2.000.000 km." en lugar de la pista, con el ícono de `FieldHint` y el foco en el campo, sin llamar al servicio;
  - **sin conexión** (CL7, FR-009): "No se pudo guardar. Revisá tu conexión e intentá de nuevo." al lado de los botones, la ventana abierta y el número escrito;
  - **vehículo eliminado** (RN7): "Mis vehículos" con "Este vehículo fue eliminado desde otro dispositivo.", con `replace`;
  - **sesión cerrada**: "Iniciá sesión" con "Tu sesión se cerró…", como en las demás ventanas;
  - **mientras guarda** (CL2 de v7), con `deferred()`: "Guardando…", y la X, "Cancelar" y Escape no la cierran. Al terminar, se cierra con el aviso;
  - **cerrar sin guardar** (CL16): con un número escrito, "Cancelar", la X, Escape y "volver" (Atrás) la cierran sin llamar al servicio ni pedir confirmación, y el foco vuelve a "Actualizar kilometraje";
  - **desde la dirección**, con `renderAppStrict`:
    - `/vehicles/999999/mileage` muestra "No encontramos lo que buscás." (CL14);
    - `/vehicles/42/mileage?page=2&year=2024`, con 37 services, abre la ventana sobre la página 2 de 2024 con el campo completo, y al cerrarla la dirección es `/vehicles/42?page=2&year=2024` (CL15, FR-003);
  - **el fondo**: un clic en el fondo no la cierra, como en `Window.test.tsx` (CL21 de v4);
  - **jest-axe** sin excepciones, con y sin error.
- [X] T018 [P] [US1] `client/__tests__/pages/VehiclePage.test.tsx`, la tarjeta en la pantalla (R10, RN4, FR-002). Falla hasta T025:
  - **con services**: la tarjeta va después de la patente, la cantidad y el último service, y antes de "Agregar service" y "Descargar libreta" (orden en el DOM);
  - **sin services**: va antes del estado "Sin services";
  - muestra el kilometraje de la vista (`currentMileage`), o "Sin cargar";
  - **"Actualizar kilometraje"** saca el aviso de la pantalla y navega a `/vehicles/42/mileage`, conservando `?page=2&year=2024`;
  - **jest-axe** de la pantalla con la tarjeta, sin excepciones.
- [X] T019 [P] [US1] La dirección nueva en los controles de las rutas (FR-003, [008]). Fallan hasta T024:
  - `client/__tests__/router/GuanteraRouter.addresses.test.tsx`: `"/vehicles/:vehicleId/mileage"` en `RN3_ADDRESSES`, y el test pasa a "should have exactly the 18 addresses of RN3 of 008 and 009 and *";
  - `client/__tests__/router/GuanteraRouter.test.tsx`: en el `describe` "new addresses (RN3 of 008)", `/vehicles/42/mileage` muestra la ventana "Actualizar kilometraje" con sesión, y la dirección no cambia.

### Implementación de User Story 1

- [X] T020 [P] [US1] El endpoint en el server, hasta que pase T013 ([contracts/api.md](./contracts/api.md#capas-del-server), R3, R4):
  - `server/src/schemas/service_record.schema.ts`: `export const KmInteger = Type.Integer({ minimum: 0, maximum: 2000000 })`, que pasa a usar `recordFields.km`;
  - `server/src/schemas/vehicle.schema.ts`: `MileageBody = Type.Object({ km: KmInteger, date: Type.String({ maxLength: 10 }) }, { additionalProperties: false })`;
  - `server/src/daos/vehicle.dao.ts`: `updateMileage(vehicleId, accountId, km, date, executor = Db): Promise<CurrentMileage | null>`, con la sentencia de [data-model.md](./data-model.md#actualizar-el-kilometraje--put-apivehiclesvehicleidmileage);
  - `server/src/services/vehicle.service.ts`: `updateMileage(account, vehicleId, { km, date }): Promise<Result<CurrentMileage>>`. Rechaza con `invalidPayload` la fecha que no pasa `dateHelper.isValidServiceDate`, antes del DAO, y traduce la fila vacía a `vehicleNotFound`;
  - `server/src/controllers/vehicle.controller.ts`: `updateMileage`, con `idHelper.parseId` y `replyHelper` como `updatePlate`, y 200 con lo guardado;
  - `server/src/routes/vehicle.route.ts`: `app.put` de `/vehicles/:vehicleId/mileage`, con `onRequest: [app.requireSession]`, `params: VehicleParams`, `body: MileageBody` y `response: { [SUCCESS_STATUS.ok]: CurrentMileageSchema }`.
- [X] T021 [P] [US1] `client/src/services/vehicleService.ts`: `updateMileage(vehicleId, km, date): Promise<ApiResult<CurrentMileage>>`, con `ApiService.request("PUT", \`/vehicles/${vehicleId}/mileage\`, { km, date })`. En `client/__tests__/__mocks__/vehicleServer.mock.ts`, `serveVehicles` suma `updateMileage`: con el vehículo, guarda `{ km, date }` en `currentMileage` y responde `apiOk` con eso; sin él, 404 `vehicleNotFound`. Pasa T014.
- [X] T022 [US1] `updateMileage(km, date): Promise<ActionResult>` en `client/src/types/contexts.ts` y en `client/src/contexts/GuanteraContext/GuanteraProvider.tsx`, como `updatePlate`: sin vehículo, `VEHICLE_NOT_FOUND`; con error, `fail(result)`; con 200, `update(changeVehicle(vehicle.id, (current) => ({ ...current, currentMileage: result.data })))`. Lo expone en el valor del contexto. Pasa T015.
- [X] T023 [P] [US1] `MileageCard` ([contracts/ui.md](./contracts/ui.md#mileagecard-nuevo), R10), hasta que pase T016:
  - `client/src/types/props.ts`: `MileageCardProps { mileage: CurrentMileage | null; onUpdate: () => void }`;
  - `client/src/components/MileageCard/MileageCard.tsx`: `<div className="mileage-card">` con el `<dl className="mileage-card__data">` del contrato (`formatKm`, `texts.mileageUpdatedOn(formatDate(date))` o `texts.mileageNotSet`) y `Action id="update-mileage" variant="text" icon={Pencil}` con `texts.updateMileage`;
  - `client/src/components/MileageCard/MileageCard.css`, con la tabla de estilos del contrato:
    - `.mileage-card`: `display: grid`, `justify-items: start`, `gap: var(--space-2)`, `padding: var(--space-3)`, `background-color: var(--color-surface)`, `border: 0.0625rem solid var(--color-line)` y `border-radius: var(--radius-card)`, sin sombra, y `padding: var(--space-4)` en `@media (min-width: 40rem)`;
    - `.mileage-card__data`: `display: grid`, `gap: var(--space-1)`;
    - `.mileage-card__label`, `__date` y `__empty`: `font-size: var(--font-size-sm)`, `color: var(--color-ink-muted)`;
    - `.mileage-card__value`: `font-size: var(--font-size-mileage)`, `font-weight: 600`, `color: var(--color-ink)`;
    - `.mileage-card__value` y `__date`: `font-variant-numeric: tabular-nums` y `overflow-wrap: normal` (CL11).

    Nada le saca el subrayado al botón.
- [X] T024 [US1] La ventana y su ruta, después de T022 (R9):
  - `client/src/pages/UpdateMileagePage/UpdateMileagePage.tsx`, armada como `EditPlatePage`:
    - `UPDATE_MILEAGE_OPENERS = ["update-mileage"] as const`, `vehiclePath`, el estado `km` (arranca con `groupThousands(vehicle.currentMileage.km)` o `""`), `error`, `saveError`, `pending` y `pendingRef`;
    - `Window` con `title={texts.updateMileage}`, `initialFocusRef`, `returnFocusIds`, `onClose` (no hace nada mientras guarda) y `pending`;
    - `TextField id="update-mileage-km"`, con `label={texts.currentMileageLabel}`, `hint={texts.mileageHint}`, `suffix={texts.kmSuffix}`, `inputMode="numeric"` y `autoComplete="off"`;
    - los botones `update-mileage-save` ("Guardar", `pendingLabel={texts.saving}`) y `update-mileage-cancel` ("Cancelar", `ariaDisabled={pending}`) en `window__actions`, y `AlertMessage` con `texts.saveError` en `window__alert`;
    - al guardar, `parseKm(km)` y `updateMileage(valor, getToday())`, con los resultados de la tabla de [contracts/ui.md](./contracts/ui.md#actualizar-kilometraje-updatemileagepage-fr-003-fr-007-rn2): `goBack(vehiclePath)` y `showToast("mileageUpdated")`; `showAlert("vehicleDeletedElsewhere", "/vehicles")` y `navigate("/vehicles", { replace: true })`; o `saveError`;
  - `client/src/pages/UpdateMileagePage/UpdateMileagePage.css`, vacío como `EditPlatePage.css`, importado igual;
  - `client/src/router/GuanteraRouter.tsx`: `<Route path="mileage" element={<UpdateMileagePage />} />`, hija de `/vehicles/:vehicleId`, junto a `edit`.

  Pasa T019.
- [X] T025 [US1] `client/src/pages/VehiclePage/VehiclePage.tsx`: `<MileageCard mileage={vehicle.currentMileage} onUpdate={…} />` justo después de `.vehicle-page__top`. `onUpdate` llama a `clearAlert()` y navega a `` `${vehiclePath}/mileage${search}` ``. Pasan T017 y T018.

**Checkpoint**: lint, type-check y tests de los dos paquetes en verde. En el navegador, la tarjeta y la ventana funcionan con un vehículo de cualquier cuenta (V1 de quickstart.md).

---

## Fase 4: User Story 2 — El kilometraje sube solo con un service (Priority: P1)

**Goal**: al agregar un service con más kilómetros que el actual, o al subirle los kilómetros a uno, el kilometraje actual pasa a ser el del service, con su fecha, en la misma sentencia; eliminar o bajar nunca lo baja (fase 3 del plan; FR-004, FR-008, RN3; CA8–CA12, CL2–CL4, CL9, CL12, CL17, SC-002).

**Independent Test**: en un vehículo con kilometraje cargado, agregar services con más y con menos kilómetros, editar sus kilómetros y otros datos, eliminarlos, y revisar un vehículo que ya tenía services antes de v9.

### Tests para User Story 2

- [X] T026 [P] [US2] `server/__tests__/routes/service_record.route.test.ts`, un `describe` nuevo, "kilometraje actual (RN3 de v9)", con `seedMileage` de T006 y un helper que lee `current_km` y `current_km_date` del vehículo ([data-model.md](./data-model.md#agregar-un-service--servicerecorddaocreate), R5–R7). Las fechas, pasadas (ver "Decisiones de esta lista"). Fallan hasta T028 y T029, salvo los que dicen "no cambia":
  - **al agregar**:
    - con 52.300 del 2026-12-01, un service de 55.000 del 2026-11-20 lo deja en 55.000 con `2026-11-20` (CA8, con la fecha del service aunque sea anterior: CL2);
    - con 52.300, uno de 45.000 no cambia nada, ni la fecha (CA9);
    - con 52.300, uno de 52.300 tampoco (CL12);
    - sin kilometraje, el primero, de 30.000 del 2026-11-05, lo deja en 30.000 con `2026-11-05` (CA11);
    - sin kilometraje, uno de 0 km lo deja en 0, con su fecha (CL17);
    - **el reintento**: un service de 55.000 lo sube; después `seedMileage` lo baja a 40.000; el mismo `requestId` otra vez responde 200 con el mismo id, y el kilometraje sigue en 40.000;
    - con el vehículo de otra cuenta, 404 `vehicleNotFound`, y el kilometraje de los dos vehículos no cambia;
  - **al editar** (escenario 5 de la US2, CL3, CL4, CL9):
    - con 40.000 a mano y un service de 55.000, cambiar solo "Qué se hizo", solo la fecha o solo el costo deja 40.000;
    - pasar sus kilómetros a 55.100 lo deja en 55.100, con la fecha que queda en el service;
    - con 55.000 del service que lo subió, cambiarle solo la fecha deja la fecha vieja (CL9), y bajarle los kilómetros a 50.000 no lo baja (CL4);
    - cambiar los kilómetros de un service a un valor igual o menor que el actual no cambia nada;
    - con un service de otro vehículo o que no existe, 404 `serviceNotFound`, y el kilometraje no cambia;
  - **al eliminar** (CA10): eliminar el service que lo subió lo deja como estaba, con su fecha;
  - **sentencias**: el alta y la edición siguen en 2 (S + 1), también cuando suben el kilometraje, con `countQueries`. El reintento, como en v3;
  - **editar y eliminar el vehículo a la vez** (ver "Decisiones de esta lista"), en un `describe` nuevo de `server/__tests__/routes/concurrency.route.test.ts`, "el kilometraje desde dos dispositivos (v9)", con `seedDevices`, `seedVehicle`, `seedServices` y `seedMileage`:
    - `waitForLockWait` pasa del `describe` de v6 al nivel del archivo, como `waitForLockWaits(count, tries = 100)`, que espera hasta que haya `count` pedidos con `wait_event_type = 'Lock'`. Los tests de v6 lo usan con `count = 1` y siguen pasando;
    - con 40.000 a mano y un service de 55.000, un `pg.Client` bloquea la fila del vehículo (`UPDATE vehicles SET plate = plate WHERE id = $1`, sin confirmar). Primero `DELETE /api/vehicles/:vehicleId` (`waitForLockWaits(1)`), después la edición del service a 60.000 (`waitForLockWaits(2)`), y se confirma. El vehículo se elimina con 204, la edición responde 404, ninguna responde 500, y no quedan el vehículo ni sus services;
    - falla antes de T029, porque la edición de v8 no espera al vehículo y responde 200, y con T029 sin el `FOR NO KEY UPDATE` de `v`, con un 500 por `40P01`. Pasa con T029 completa.
- [X] T027 [P] [US2] El valor nuevo en la pantalla después de guardar un service (escenario 1 de la US2, R5, R13). Es de verificación:
  - `client/__tests__/__mocks__/vehicleServer.mock.ts`: en `serveVehicles`, `addRecord` sube `currentMileage` a `{ km, date }` del service si no tiene o si el service tiene más kilómetros, y `updateRecord`, solo si cambian los kilómetros guardados y los nuevos superan al actual, como el server (RN3);
  - `client/__tests__/pages/VehiclePage.test.tsx`: con 52.300 del 2026-12-01, guardar desde "Agregar service" uno de 55.000 con una fecha pasada muestra "Service guardado." y la tarjeta con "55.000 km" y su fecha; con uno de 45.000, la tarjeta sigue igual. Editar los kilómetros de un service a más que el actual muestra "Service actualizado." y el valor nuevo. Ningún otro aviso.

### Implementación de User Story 2

- [X] T028 [US2] `ServiceRecordDAO.create` en `server/src/daos/service_record.dao.ts`: después de `ins`, el paso `raised` de [data-model.md](./data-model.md#agregar-un-service--servicerecorddaocreate) (`UPDATE vehicles SET current_km = ins.km, current_km_date = ins.date FROM ins WHERE vehicles.id = $1 AND (vehicles.current_km IS NULL OR vehicles.current_km < ins.km)`). El `SELECT` final y la respuesta no cambian. Pasan los casos de alta de T026.
- [X] T029 [US2] `ServiceRecordDAO.update` en `server/src/daos/service_record.dao.ts`, con la sentencia de [data-model.md](./data-model.md#editar-un-service--servicerecorddaoupdate):
  - `v` bloquea el vehículo: `SELECT id FROM vehicles WHERE id = $1 AND account_id = $2 FOR NO KEY UPDATE`;
  - `u` edita el service desde `(SELECT id, km FROM services WHERE id = $3 AND vehicle_id IN (SELECT id FROM v) FOR UPDATE) old` y devuelve `old.km AS previous_km`;
  - `raised` sube el vehículo solo con `u.km <> u.previous_km` y `(vehicles.current_km IS NULL OR vehicles.current_km < u.km)`;
  - el `SELECT` final y la respuesta no cambian.

  `ServiceRecordDAO.delete` no cambia (R7). Pasan los casos de edición de T026.

**Checkpoint**: tests de los dos paquetes en verde. En el navegador, V2 de quickstart.md.

---

## Fase 5: User Story 3 — Ver el kilometraje de cada vehículo en "Mis vehículos" (Priority: P2)

**Goal**: cada tarjeta de "Mis vehículos" muestra el kilometraje actual debajo de la chapa, sin la fecha, y el lector de pantalla lo anuncia con su nombre (fase 4 del plan; FR-005, RN5; CA13, CA16, CA18).

**Independent Test**: en una cuenta con vehículos con y sin kilometraje, mirar "Mis vehículos" en el celular y en la computadora, con el lector de pantalla y con la letra al 200 %. Actualizar el kilometraje en un dispositivo y mirarlo en otro.

### Tests para User Story 3

- [X] T030 [P] [US3] `client/__tests__/components/VehicleCard.test.tsx` ([contracts/ui.md](./contracts/ui.md#vehiclecard-cambia), R11). Falla hasta T032:
  - **con kilometraje**: `.vehicle-card__mileage` con "52.300 km", entre la chapa y la cantidad de services (orden en el DOM), con el texto oculto "Kilometraje actual:" en un `.visually-hidden`, y sin la fecha;
  - el nombre accesible del enlace es "AB 123 CD Kilometraje actual: 52.300 km 3 services Último: …" (escenario 3 de la US3);
  - **sin kilometraje**: no hay línea, y la cantidad va justo después de la chapa (CA13);
  - sin íconos en la línea, salvo la flecha de la tarjeta (RN2 de v7);
  - **jest-axe** sin excepciones, con y sin kilometraje.
- [X] T031 [P] [US3] `client/__tests__/pages/MyVehiclesPage.test.tsx`. Falla hasta T032, salvo CA16, que es de verificación:
  - cada tarjeta con `currentMileage` muestra su valor, y las demás no;
  - **CA16**: con `serveAccount`, cambiar el kilometraje de un vehículo en el servidor de prueba y volver a entrar a "Mis vehículos" muestra el valor nuevo, porque se pide otra vez la lista.

### Implementación de User Story 3

- [X] T032 [US3] `VehicleCard`, hasta que pasen T030 y T031:
  - `client/src/components/VehicleCard/VehicleCard.tsx`: entre `Plate` y `.vehicle-card__count`, si `vehicle.currentMileage` no es `null`, `<span className="vehicle-card__mileage"><span className="visually-hidden">{texts.mileageSpokenPrefix} </span>{formatKm(km)}</span>`;
  - `client/src/components/VehicleCard/VehicleCard.css`: `.vehicle-card__mileage` con `font-size: var(--font-size-card-data)`, `font-weight: 600`, `font-variant-numeric: tabular-nums`, `color: var(--color-ink)` y `overflow-wrap: normal`. Mide 16 px y 18 desde 64 rem, por la variable.

**Checkpoint**: tests del client en verde. En el navegador, V4 de quickstart.md.

---

## Fase 6: User Story 4 — El kilometraje en la libreta (Priority: P2)

**Goal**: la portada de la libreta dice "Kilometraje actual: 52.300 km, al 08/12/2026" debajo de la patente si el vehículo lo tiene, y fuera de esa línea es igual a la de v8 (fase 5 del plan; FR-006, RN6; CA14, CA15, SC-005).

**Independent Test**: descargar la libreta de dos vehículos con services, uno que ya los tenía antes de v9 y otro con el kilometraje cargado a mano, y comparar sus portadas con la de v8.

### Tests para User Story 4

- [X] T033 [P] [US4] `client/__tests__/helpers/buildLogbookContent.test.ts` (R12). Falla hasta T036:
  - con `currentMileage: { km: 52300, date: "2026-12-08" }`, `cover.mileage` es "Kilometraje actual: 52.300 km, al 08/12/2026";
  - con `null`, `cover.mileage` es `null` y el resto de la portada es el de v8 (RN6);
  - las hojas, el nombre del archivo y `totalPages` no cambian con el kilometraje.
- [X] T034 [P] [US4] `client/__tests__/services/logbookPdfService.test.ts` ([contrato de la libreta](../001-libreta-services/contracts/libreta-pdf.md), R12). Falla hasta T036:
  - **con kilometraje**: tres textos de Inter Regular 12 en tinta debajo de la chapa, centrados, con la línea base en y = 280, 260 y 240: el kilometraje, "Descargada el …" y la cantidad de services;
  - **sin kilometraje**: dos, en 280 y 260, como en v8 (RN6);
  - **el ancho**: "Kilometraje actual: 2.000.000 km, al 31/12/2026", con `widthOfTextAtSize` de Inter Regular 12, entra en `LOGBOOK_CONTENT_WIDTH` (339,53 pt), y todos sus caracteres son de WinAnsi;
  - la cantidad de hojas, el tamaño A5 y las demás posiciones de la portada no cambian;
  - **los metadatos**: con kilometraje, el PDF sigue sin metadatos, como en "should not have metadata".
- [X] T035 [P] [US4] `client/__tests__/pages/VehiclePage.test.tsx`, la libreta con lo guardado (escenario 3 de la US4, RN6): con la pantalla en "52.300 km" y el `GET` de `getVehicle` con `{ km: 55000, date: "2026-12-09" }` (cambiado en el servidor de prueba, como desde otro dispositivo), "Descargar libreta" le pasa a `renderLogbookPdf` un contenido con `cover.mileage` "Kilometraje actual: 55.000 km, al 09/12/2026". Falla hasta T036.

### Implementación de User Story 4

- [X] T036 [US4] La línea de la portada, hasta que pasen T033–T035:
  - `client/src/types/app.ts`: `CoverPage` suma `mileage: string | null`, y los literales de `CoverPage` que señale `npm run type-check` lo suman;
  - `client/src/helpers/buildLogbookContent.ts`: recibe `Pick<Vehicle, "plate" | "records" | "currentMileage">` y arma `mileage` con `texts.coverMileage(formatKm(km), formatDate(date))`, o `null`;
  - `client/src/constants/vars.ts`: `LOGBOOK_COVER_TEXT_Y = 280` y `LOGBOOK_COVER_LINE_GAP = 20`;
  - `client/src/services/logbookPdfService.ts`, `drawCover`: dibuja las líneas que haya, en orden (`mileage`, `downloadedOn`, `recordCount`), con `drawCentered` en Inter Regular `LOGBOOK_COVER_TEXT_SIZE`, desde `LOGBOOK_COVER_TEXT_Y` y bajando de a `LOGBOOK_COVER_LINE_GAP`, sin bucles con `await`. Reemplaza los `280` y `260` que hoy están escritos en la función.

**Checkpoint**: tests del client en verde. En el navegador, V5 de quickstart.md.

---

## Fase 7: User Story 5 — Con muchos dueños, dos dispositivos y la letra grande (Priority: P3)

**Goal**: las reglas de v2 a v8 valen para la acción nueva: las carreras desde dos dispositivos, la prueba de 1.000 dueños y la letra al 200 % en un celular de 320 px (fase 6 del plan; RN7, RN8, FR-010; CA17, CA18, CL6, CL11, CL13, SC-006, SC-007).

**Independent Test**: correr la prueba de 1.000 dueños con la acción nueva, actualizar desde dos dispositivos a la vez y recorrer la tarjeta y la ventana con la letra al 200 % en un celular de 320 px.

### Tests para User Story 5

- [X] T037 [US5] `server/__tests__/routes/concurrency.route.test.ts`, en el `describe` "el kilometraje desde dos dispositivos (v9)" que empezó T026, con `seedDevices`, `seedVehicle`, `seedServices` y `seedMileage` (R5, R6, R15):
  - **CL6**: dos `PUT .../mileage` a la vez desde el celular y la computadora (52.300 con una fecha y 52.400 con otra) dejan uno de los dos completo, sin mezclar el número de uno con la fecha del otro. El caso de uno después del otro lo prueba T013;
  - **CL13, la carga a mano primero**: un `pg.Client` aparte abre una transacción con `UPDATE vehicles SET current_km = 40000, current_km_date = '2026-12-01' WHERE id = $1` sin confirmar. El alta de un service de 55.000 espera (`waitForLockWaits(1)`), se confirma la transacción, y queda 55.000 con la fecha del service: el service se compara con lo guardado;
  - **CL13, el service primero**: con el service de 55.000 ya guardado, la carga a mano de 40.000 deja 40.000 con su fecha;
  - **la edición compara contra lo guardado** (R6): con 40.000 a mano y un service de 55.000, un `pg.Client` cambia los kilómetros del service a 56.000 sin confirmar. La edición desde la API a 56.000 espera, se confirma, y el kilometraje sigue en 40.000, porque para lo guardado la edición no cambió los kilómetros.

  Son de verificación.

### Implementación de User Story 5

- [X] T038 [P] [US5] La acción `mileage` en la prueba de 1.000 dueños ([contracts/api.md](./contracts/api.md#prueba-de-1000-dueños), R14):
  - `server/load/load-test.js`:
    - el umbral `"http_req_duration{action:mileage}": ["p(95)<1000"]`;
    - en cada vuelta, después de abrir el vehículo (`searchRecords(… "vehicle")`), un `PUT /api/vehicles/${vehicleId}/mileage` con `withJson("mileage")`, un `km` que cambia en cada vuelta y entre 0 y 2.000.000 (por ejemplo, `100000 + (__ITER % 1000) * 100`) y la fecha de hoy (`new Date().toISOString().slice(0, 10)`), seguido de la pausa de siempre;
    - el `check` "actualizar el kilometraje responde 200 con el número mandado";
  - `README.md`: la lista de umbrales de la prueba suma actualizar el kilometraje (`mileage`), con p95 menor a 1 segundo.
- [X] T039 [P] [US5] `server/load/seed.ts`: después de sembrar los services, dentro de la misma transacción, el `UPDATE` de la migración limitado a los vehículos de las cuentas de la prueba: `UPDATE vehicles v SET current_km = s.km, current_km_date = s.date FROM (SELECT DISTINCT ON (vehicle_id) vehicle_id, km, date FROM services WHERE vehicle_id IN (SELECT v2.id FROM vehicles v2 JOIN accounts a ON a.id = v2.account_id WHERE a.email LIKE 'carga-%@guantera.test') ORDER BY vehicle_id, km DESC, date DESC) s WHERE v.id = s.vehicle_id`. No inserta en `vehicles` ([003]). Se comprueba con `npm run load:seed` contra la base de desarrollo: las 1.000 cuentas quedan con kilometraje en todos sus vehículos, y los demás vehículos de la base no cambian.
- [X] T040 [US5] Medir la disposición en Chrome de escritorio con `<iframe>` del mismo origen, como T137 y T138 de 005 (CL11, FR-010, R15), con `dev.docker-compose.yml` y los datos de T002, después de T025 y T032:
  - **a 320 px con la letra al 200 %** (`font-size: 200%` en la raíz del marco): la tarjeta con "2.000.000 km" (con `PUT` por la API) y con "Sin cargar", la ventana con un error y "Mis vehículos". Nada se desplaza de costado (`scrollWidth` igual a `clientWidth`) ni se tapa, y "2.000.000 km" y "Actualizado el 08/12/2026" pasan de renglón solo entre palabras;
  - **con la letra normal**, a 320, 768 y 1.280 px:
    - la tarjeta ocupa el mismo ancho que las tarjetas de los services;
    - el valor mide 18 px en todos los anchos;
    - el de "Mis vehículos" mide 16 px a 1.023 px y 18 a 1.024, igual que la fecha de la tarjeta de service;
    - el relleno de la tarjeta pasa de 12 a 16 px desde 640 px;
    - el botón está subrayado solo debajo del texto;
  - **la ventana** (escenario 2 de la US1): a pantalla completa a 320 px y centrada a 768 y 1.280 px, como las demás ventanas.
  - **Resultados**: se anotan al final de esta lista. Lo que falle se corrige midiéndolo antes y después ([005]).

**Checkpoint**: tests de los dos paquetes en verde; `load-test.js` y `seed.ts` listos para V10.

---

## Fase 8: Polish y cierre

**Propósito** (fase 7 del plan):

- los controles de los dos paquetes y las búsquedas de quickstart.md;
- `nplus1`;
- el recorrido de un agente en Chrome;
- las verificaciones del dueño: V1–V10 y las que vienen de 008;
- el mantenimiento de CLAUDE.md y del mapa de specs.

### Controles automáticos y del agente

- [X] T041 [P] Controles del client ([quickstart.md](./quickstart.md#controles-automáticos)), en `client/`:
  - `npm run lint`, `npm run type-check`, `npm run test:coverage` (70 % o más) y `npm run build`;
  - anotar el peso con gzip del chunk inicial y del CSS, contra el de T001;
  - la libreta (`logbookPdfService-*.js`) sigue fuera del chunk inicial;
  - `npx jest __tests__/router/GuanteraRouter.addresses.test.tsx` pasa con las 18 direcciones más `*`.
- [X] T042 [P] Controles del server, en `server/`:
  - `npm run lint`, `npm run type-check`, `npm run test:coverage` (70 % o más) y `npm run build`;
  - con la base de desarrollo, `\d vehicles` en `psql` muestra `current_km`, `current_km_date` y `vehicles_current_km_pair_check`, y `schema_migrations` tiene `0006` una sola vez.
- [X] T043 [P] Búsquedas de [quickstart.md](./quickstart.md#controles-automáticos) y de esta lista, sin `node_modules`:
  - `sh .husky/pre-commit` desde la raíz, sin nada en el área de preparación: pasa (medidas, direcciones y el test de las rutas);
  - `git diff HEAD -- client/src/constants/texts.ts`: solo los ocho textos;
  - `git diff HEAD -- server/src/constants/codes.constant.ts server/src/constants/messages.constant.ts server/src/constants/emails.constant.ts client/src/constants/legacyAddresses.ts`: vacío;
  - `git diff --stat HEAD -- client/src server/src server/migrations server/load`: solo los archivos de Scale/Scope del plan, más `KmInteger` en `service_record.schema.ts`;
  - en `ServiceRecordDAO`, la sentencia de `delete` no cambió (R7);
  - ningún archivo nuevo o cambiado tiene comentarios, y el paso "Sin comentarios" de `.github/workflows/ci.yml`, corrido en local, pasa.
- [X] T044 `nplus1 scan` otra vez (T069 de 003; quickstart.md). Si sigue sin ver las rutas con `prefix: "/api"` o sin capturar las consultas de los tests, se anota como en T044 de 008. El N+1 lo siguen cuidando ESLint y los tests que cuentan sentencias (T006, T013, T026).
- [X] T045 Recorrido de un agente en Chrome de escritorio, con lo que se puede probar ahí (plan, 7.2), con `dev.docker-compose.yml` reconstruido con v9 y los datos de T002.
  - **V3** (CA12, CL10, SC-003): AD 789 GH con "45.000 km" y "Actualizado el 20/04/2026", A 123 BCD con "Sin cargar", y AB 123 CD y AC 456 EF con lo que anotó T002. El SQL de quickstart.md da lo mismo.
  - **V1**: los escenarios 1 a 10 de la US1 en A 123 BCD, con "Offline" para el 8 y "Slow 4G" para el 10. Para el 9, una segunda sesión de Ana, en una ventana privada, elimina el vehículo con la ventana abierta en la primera (después se vuelve a agregar A 123 BCD para lo que sigue). Además CL14, CL15 con `?page=2&year=2024` en AB 123 CD, y CL16 con "Cancelar", la X, Escape y Atrás.
  - **V2**: los escenarios 1 a 5 de la US2, CL2, CL4, CL12 y CL17, con fechas que no sean posteriores a hoy (Assumptions).
  - **V4**: "Mis vehículos" con y sin kilometraje, y el valor nuevo después de actualizarlo en la otra sesión.
  - **V5**: la libreta de A 123 BCD con kilometraje y la de AB 123 CD, que también lleva la línea (CA15), comparada con la que T002 descargó con v8, con su texto leído por `pdftotext` si está disponible, o con el visor de Chrome. Y la tercera, después de actualizar el kilometraje en la otra sesión sin actualizar la pantalla.
  - **V6**: las dos sesiones de Ana: 52.300 y 52.400 casi a la vez, y la carga a mano y el service de CL13 en los dos órdenes.
  - **V7**, la parte de teclado: llegar con Tab a "Actualizar kilometraje", abrir con Enter, guardar con Enter, y abrir y cerrar con Escape.
  - **V8**, en marcos: si T040 ya se hizo, solo lo que cambió después.
  - **Al terminar**: se elimina la cuenta de T002 por la API. No se tocan las del dueño.
  - **Resultados**: lo que se verificó se anota al final de esta lista. Lo que falle se corrige con un test que falle antes o, si es de disposición, midiéndolo en Chrome antes y después ([005]).

### Verificaciones manuales de V1–V10 (las hace el dueño)

Cada una con el "Cómo" y el "Resultado esperado" de su fila en [quickstart.md](./quickstart.md#escenarios-de-validación), con sus datos de prueba, en el celular y en la computadora salvo que la fila diga otra cosa. Lo que T045 ya probó en Chrome de escritorio no se repite ahí: falta el celular real, los lectores de pantalla y lo que dice cada una.

- [ ] T046 V1 (US1): cargar el kilometraje a mano, escenarios 1 a 10, CL14, CL15 y CL16, con el modo avión en el celular para el 8 y dos dispositivos reales para el 9 (CA1–CA7, CL1, CL5, CL7, RN7, FR-009).
- [ ] T047 V2 (US2): la subida con un service, escenarios 1 a 5, CL2, CL4, CL12 y CL17 (CA8–CA11, CL3, CL9, SC-002).
- [ ] T048 V3: el arranque desde v8 en producción, al publicar v9: el SQL de "Mirar lo que se guarda" de quickstart.md con v8, antes de publicar, y otra vez con v9. Cada vehículo con services muestra el service de más kilómetros, con la fecha más reciente si empatan, y los que no tienen services, "Sin cargar" (CA12, FR-008, CL10, SC-003).
- [ ] T049 V4 (US3): "Mis vehículos" en el celular, la tablet y la computadora, con TalkBack y VoiceOver, y con `carga-0001@guantera.test` para SC-004 (CA13, CA16, RN5).
- [ ] T050 V5 (US4): las libretas de A 123 BCD y AB 123 CD, las dos con la línea (la de AB 123 CD, comparada con la que se descargó con v8 antes de publicar), y la descargada sin actualizar la pantalla, en un celular (CA14, CA15, RN6, SC-005).
- [ ] T051 V6 (US5): dos dispositivos reales, CL6 y los dos órdenes de CL13 (RN7).
- [ ] T052 V7: solo con el teclado en la computadora, y solo con TalkBack y con VoiceOver en los celulares (FR-010, SC-007).
- [ ] T053 V8: el celular de 320 px con la letra al 200 %, el verificador de contraste y el modo de alto contraste de Windows (CL11, FR-010, SC-007).
- [ ] T054 V9: los tiempos en el celular de referencia con 4G: guardar el kilometraje y un service que lo sube, "Mis vehículos" con `carga-0001` y su libreta de 100 services (SC-001, SC-004, SC-005, RN8).
- [X] T055 V10: la prueba de 1.000 dueños con `seed.ts` y `load-test.js` de esta rama, contra producción o un servidor igual, como dice el README, también con `mileage` (CA17, SC-006). Si el dueño lo pide, la corre un agente en su computadora con la imagen de producción, como el 2026-12-08 en 008.

### Verificaciones que vienen de 008 (las hace el dueño)

Cada una según su fila en [tasks.md de 008](../008-mantenimiento-tecnico/tasks.md#verificaciones-manuales-de-v1v8-las-hace-el-dueño) y la [guía de 008](../008-mantenimiento-tecnico/quickstart.md), que incluye las de 007, 006, 005, 004, 003 y 002. Se leen en v9 con la tabla [Cómo leer los escenarios de v8 a v2 en v9](./quickstart.md#cómo-leer-los-escenarios-de-v8-a-v2-en-v9): la tarjeta del kilometraje en la pantalla del vehículo, su valor en "Mis vehículos", la línea de la portada, ocho ventanas y 18 direcciones. Las que repiten un V de arriba se pueden marcar juntas.

Lo que los recorridos de 008 ya probaron en Chrome de escritorio no se repite. Les falta lo de "Pasa a la próxima spec" de ese `tasks.md` (Assumptions de la spec):

- el celular real (Android e iPhone) y la tablet táctil, con Atrás de Android y el gesto de Atrás;
- abrir los enlaces de los emails en el celular;
- la letra "Grande" real de los navegadores, el zoom de 50 % a 200 % y el celular de 320 px con su letra al 200 %;
- el globo con la letra "Grande" real;
- el pre-commit, al hacer el primer commit;
- TalkBack y VoiceOver;
- el modo de alto contraste de Windows;
- el modo oscuro en el celular, también con el tema oscuro para sitios del navegador;
- la opción de reducir el movimiento del propio sistema;
- los tiempos en el celular de referencia;
- dos dispositivos reales;
- los 48 px con pantalla táctil y la letra grande del celular;
- Firefox, Safari y Edge, también los cortes en rem en Safari;
- los gestores de contraseñas y el teclado del celular;
- las libretas en otro celular;
- producción real: HTTPS, la cookie, el proxy, las copias, el monitoreo y el servicio de emails real en Gmail y en Outlook;
- la revisión de FR-011 de v2;
- T069 de 003: el resultado de `nplus1 scan` (T044);
- la flecha del filtro por año con la lista abierta (T116).

- [ ] T056 (T046 de 008) V1 de v8 (US1 de v8): las direcciones nuevas, con y sin sesión, actualizando cada pantalla y con Atrás y Adelante (CA6, CA12–CA16, SC-004 y SC-007 de v8). En v9, también `#/vehicles/{vehículo}/mileage`.
- [ ] T057 (T047 de 008) V2 de v8 (US2 de v8): las direcciones viejas en una pestaña nueva, con y sin sesión. En el celular, CL12 de v8 con el Atrás de Android y el gesto de Atrás del iPhone. Las ventanas abiertas desde afuera se cierran con "Cancelar", la X y Escape (R9 de v8).
- [ ] T058 (T048 de 008) V3 de v8: los enlaces de los emails, con los tres pedidos hechos con v9 y comparados en Mailpit con los de v7, más uno pedido con v7 y abierto con v9, según el reemplazo de [quickstart.md de 008](../008-mantenimiento-tecnico/quickstart.md#datos-de-prueba) (CA5, CA10, CA11, CL2, CL9, CL13 y SC-006 de v8).
- [ ] T059 (T049 de 008) V5 de v8: la letra "Grande" real de Chrome, con "Mis vehículos" de Beto entre 700 y 1.400 px: 2 columnas desde 800 y 3 desde 1.280 (SC-002 de v8). También:
  - la letra normal desde 500 px;
  - el celular de 320 px con la letra al 200 %;
  - "Muy pequeña";
  - el zoom de 50 % a 200 % (CA3, CA4, CL4, CL5 y SC-003 de v8).
- [X] T060 (T050 de 008) V6 de v8: el globo junto al borde con el mouse, a 8 px con la letra normal y a 10 px con "Grande" (FR-003 y RN6 de v8).
- [ ] T061 (T052 de 008) V8 de v8, al hacer el primer commit de la rama de v9: el hook corre las tres búsquedas y el test de las rutas, y pasa. Junto con T112.
- [ ] T062 (T053 de 008, T059 de 007) V1 de v7 (US1 de v7): la tarjeta de service en AB 123 CD y en AC 456 EF, en el celular y en la computadora; TalkBack y VoiceOver para el escenario 5; CL10 de v7 con el teclado y con el mouse.
- [ ] T063 (T054 de 008, T060 de 007) V2 de v7 (US2 de v7): cada ícono en su lugar, en todas las pantallas, con los estados de la guía de v7 provocados (CL9, CL14 y CL16 de v7).
- [ ] T064 (T055 de 008, T061 de 007) V3 de v7 (US3 de v7): el ojo, la X, el paginador y el botón de la cuenta, con "Slow 4G" para CL2, la tablet con mouse para CL3 y la letra al 200 % para CL11 de v7.
- [ ] T065 (T056 de 008, T062 de 007) V4 de v7: solo con el teclado en la computadora, y solo con TalkBack y con VoiceOver (FR-004, FR-007 y SC-002 de v7).
- [ ] T066 (T057 de 008, T063 de 007) V5 de v7: el modo de alto contraste real de Windows y el verificador de contraste (CA23, CL17 y SC-005 de v7).
- [ ] T067 (T058 de 008, T064 de 007) V6 de v7: la letra en "Grande" y al 200 % en el celular de 320 px, y Chrome de escritorio a 320, 375, 800 y 1.280 px (CA4, CL5, CL11, CL15 y SC-006 de v7), junto con T059.
- [ ] T068 (T059 de 008, T065 de 007) V7 de v7: "Slow 4G" real, la opción de reducir el movimiento del sistema y los tiempos de v2 a v6 en el celular de referencia (CA24, CL4 y SC-007 de v7).
- [ ] T069 (T060 de 008, T066 de 007) V8 de v7: la libreta de AB 123 CD, igual que en v6 (CA5, FR-006 y SC-009 de v7), salvo la línea del kilometraje en la portada, que suma v9 (V5).
- [ ] T070 (T061 de 008, T067 de 007, T069 de 006) V1 de v6 (US1): el menú en "Mis vehículos", en un vehículo y en "Mi perfil", en el celular y en la computadora, contando los Atrás, con "Offline" para CL27 y "reducir movimiento" para CL29 de v6.
- [ ] T071 (T062 de 008, T068 de 007, T070 de 006) V2 de v6 (US2): "Mi perfil" y "Eliminar cuenta", con "Slow 4G" para CA11, dos cuentas para CA13 y una ventana privada para CL26 de v6.
- [ ] T072 (T063 de 008, T069 de 007, T071 de 006) V3 de v6 (US3): cambiar la contraseña con Ana en dos dispositivos, con el bloqueo compartido, el enlace de recuperación y el cambio de email pedidos antes, y los dos "Guardar" casi a la vez (CL28 de v6).
- [ ] T073 (T064 de 008, T070 de 007, T072 de 006) V4 de v6 (US4): cambiar el email con Ana, mirando cada email en Mailpit, con Beto y Carla para CA19, `sinconfirmar@mail.com` para CL12 y la sesión de Beto para CL15 de v6.
- [ ] T074 (T066 de 008, T072 de 007, T074 de 006) V6 de v6: solo con el teclado en la computadora, y solo con TalkBack y con VoiceOver en los celulares (CA5, CA6 y SC-007 de v6), junto con T065.
- [ ] T075 (T067 de 008, T073 de 007, T075 de 006) V7 de v6: el celular de 320 px con la letra al 200 % y Chrome de escritorio a 320, 375, 800 y 1.280 px, con el verificador de contraste (CL9, CL21, CL22, SC-008 y SC-009 de v6), junto con T067.
- [ ] T076 (T068 de 008, T074 de 007, T076 de 006) V8 de v6: los tiempos en el celular de referencia con 4G (SC-001 y SC-003 de v6) y, en producción, el email en Gmail y en Outlook (SC-004 de v6), junto con T068.
- [ ] T077 (T070 de 008, T076 de 007, T079 de 006, T079 de 005) V1 de v5 (US1): en el celular de referencia y en la computadora, con "Slow 4G" para el escenario 5 y el PDF para el 12.
- [ ] T078 (T071 de 008, T077 de 007, T080 de 006, T080 de 005) V2 de v5 (US2): en el celular y en la computadora, mirando la pestaña Red de DevTools al escribir rápido.
- [ ] T079 (T072 de 008, T078 de 007, T081 de 006, T081 de 005) V3 de v5 (US3): con Beto (20 vehículos) y Carla (12).
- [ ] T080 (T073 de 008, T079 de 007, T082 de 006, T082 de 005) V4 de v5 (US4): con AB 123 CD, volviendo a dejar 37 services antes de cada escenario, y "Slow 4G" para el 9.
- [ ] T081 (T074 de 008, T080 de 007, T083 de 006, T083 de 005) V5 de v5 (US5): con dos dispositivos reales, "Offline" y "No throttling".
- [ ] T082 (T075 de 008, T081 de 007, T084 de 006, T084 de 005) V6 de v5: el paginador a 320, 375, 800 y 1.280 px y con la letra al 200 % en el celular, en una fila o con "Página X de Y" arriba de las flechas cuando no entra (F1 de v7), junto con T067; AF 999 AA y A 123 BCD (10.000 services) para CL11 de v5.
- [ ] T083 (T076 de 008, T082 de 007, T085 de 006, T085 de 005) V7 de v5: teclado, TalkBack y VoiceOver en las dos listas, con las flechas "Página anterior" y "Página siguiente" en el celular.
- [ ] T084 (T077 de 008, T083 de 007, T086 de 006, T086 de 005) V8 de v5: los tiempos en el celular de referencia (SC-001 y SC-004 de v5).
- [ ] T085 (T079 de 008, T085 de 007, T088 de 006, T088 de 005) V10 de v5: lo que se busca no queda en registros (Docker, `activity_log` y, en producción, el proxy del servidor).
- [ ] T086 (T080 de 008, T086 de 007, T089 de 006, T089 de 005) V11 de v5: actualizar con la ventana de editar abierta (CL13 de v5), también sin conexión y con el service eliminado desde la computadora.
- [ ] T087 (T081 de 008, T087 de 007, T090 de 006, T090 de 005) V12 de v5: el campo Email con los gestores de contraseñas de Chrome y Safari del iPhone, el teclado del celular, y axe DevTools y Lighthouse en las tres pantallas. También "Email nuevo" de "Cambiar email" (`autocomplete="email"`): el gestor no completa el email actual.
- [ ] T088 (T082 de 008, T088 de 007, T091 de 006, T091 de 005, T090 de 004) V1 de v4 en el celular de referencia y en el iPhone, con el teléfono en inglés (calendario, CL19, CL20 y "Slow 4G"). Desde v7, tocar el calendario del campo "Fecha" también abre el del dispositivo.
- [ ] T089 (T083 de 008, T089 de 007, T092 de 006, T092 de 005, T091 de 004) V2 de v4 en el celular y en la computadora: Atrás de Android, el gesto de Atrás del iPhone, la confirmación como tarjeta centrada y todas las formas de cerrarla, también la X de las ventanas.
- [ ] T090 (T084 de 008, T090 de 007, T093 de 006, T093 de 005, T092 de 004) V3 de v4 en el celular de referencia, con SC-001 de v4 en AD 100 AA.
- [ ] T091 (T085 de 008, T091 de 007, T094 de 006, T094 de 005, T093 de 004) V4 de v4, con el PDF para CA28 de v4.
- [ ] T092 (T086 de 008, T092 de 007, T095 de 006, T095 de 005, T094 de 004) V5 de v4.
- [ ] T093 (T087 de 008, T093 de 007, T096 de 006, T096 de 005, T095 de 004) V6 de v4 en Chrome, Firefox y Safari de Mac, con la opción "Grande" real del navegador (también CA4 de v7). Desde v8, también los cortes de V5 de v8 en Safari, por el error viejo con `rem` en las consultas de medios ([research R2 de 008](../008-mantenimiento-tecnico/research.md#r2-cortes-de-pantalla-y-de-contenedor-en-rem-fr-001-fr-002-rn1-rn2)).
- [ ] T094 (T088 de 008, T094 de 007, T097 de 006, T097 de 005, T096 de 004) V7 de v4 con el throttling real de DevTools ("Slow 4G" y "Offline"), "reducir el movimiento" del sistema y dos dispositivos reales.
- [ ] T095 (T089 de 008, T095 de 007, T098 de 006, T098 de 005, T097 de 004) V8 de v4: las libretas con Acrobat Reader o `pdffonts`, en un celular y en una computadora sin las tipografías, y el tiempo en el celular de referencia (SC-009 de v4, con el chunk de la libreta que anota T041).
- [ ] T096 (T090 de 008, T096 de 007, T099 de 006, T099 de 005, T098 de 004) V9 de v4 (a) con Lighthouse y (c) con el modo oscuro del dispositivo.
- [ ] T097 (T091 de 008, T097 de 007, T100 de 006, T100 de 005, T099 de 004) V10 de v4 (b) TalkBack y VoiceOver, (c) el tamaño de texto real de Android y (d) los gestores de contraseñas (junto con T087).
- [ ] T098 (T092 de 008, T098 de 007, T101 de 006, T101 de 005, T100 de 004) V11 de v4, el rendimiento en el celular de referencia (SC-002, SC-003, SC-008 y SC-010 de v4), junto con T084.
- [X] T099 (T094 de 008, T100 de 007, T103 de 006, T103 de 005, T102 de 004) V13 de v4, las tipografías sin terceros, en el entorno de producción completo. Desde v7, también que ningún ícono se pide a otro servicio (RN7 de v7).
- [ ] T100 (T095 de 008, T101 de 007, T104 de 006, T104 de 005, T103 de 004) V14 de v4, los criterios de v1–v3 que siguen vigentes, con las tablas de cambios de v4, v5, v6, v7, v8 y v9.
- [ ] T101 (T096 de 008, T102 de 007, T105 de 006, T105 de 005, T104 de 004, T077 de 003) V1–V8 de v3 y V1–V7 de v4, en el celular de referencia y en la computadora, con dos dispositivos reales y con "Slow 4G" y "Offline" reales.
- [ ] T102 (T097 de 008, T103 de 007, T106 de 006, T106 de 005, T105 de 004, T078 de 003) las libretas de 0, 1, 3 y 100 services (T167 de v2 y T096 de v1), más V8 de v4.
- [ ] T103 (T098 de 008, T104 de 007, T107 de 006, T107 de 005, T106 de 004, T079 de 003) V9 de v2 en producción (T168 de v2), con los encabezados de `/api/vehicles/<id>`, más V13 de v4. En v9, también los de `PUT /api/vehicles/<id>/mileage`.
- [ ] T104 (T099 de 008, T105 de 007, T108 de 006, T108 de 005, T107 de 004, T080 de 003) V10 de v2 con el SMTP real, en Gmail y en Outlook (T169 de v2). Un enlace usado muestra "Este enlace ya no sirve", con el eslabón cortado. Junto con SC-004 de v6 de T076. Desde v8, también un enlace enviado antes de publicar v8 y abierto después (RN5 de v8).
- [ ] T105 (T100 de 008, T106 de 007, T109 de 006, T109 de 005, T108 de 004, T081 de 003) V11 de v2 con la tabla de v3 (T170 de v2 y T098 de v1), más V11 de v4.
- [ ] T106 (T102 de 008, T108 de 007, T111 de 006, T111 de 005, T110 de 004, T083 de 003) V13 de v2 en producción con `BACKUP_ENABLED=true`, y V12 de v3 (T172 de v2). La copia incluye `email_changes` y, desde v9, el kilometraje de cada vehículo.
- [ ] T107 (T103 de 008, T109 de 007, T112 de 006, T112 de 005, T111 de 004, T084 de 003) V14 de v2 con Uptime Kuma (T173 de v2).
- [X] T108 (T104 de 008, T110 de 007, T113 de 006, T113 de 005, T112 de 004, T085 de 003) V15 de v2 después de V1–V5 (T174 de v2). El registro de actividad sigue sin patentes, services, búsquedas, contraseñas, enlaces ni kilometrajes, junto con T085.
- [ ] T109 (T105 de 008, T111 de 007, T114 de 006, T114 de 005, T113 de 004, T086 de 003) V16 de v2 sobre las pantallas de v9 (T175 de v2 y T099 de v1), más V9 y V10 de v4, con la comprobación de T178 de v2 en el celular, Safari y Firefox.
- [ ] T110 (T106 de 008, T112 de 007, T115 de 006, T115 de 005, T114 de 004, T087 de 003) V17 de v2, con una libreta de cada vehículo (T176 de v2 y T100 de v1), más V8 de v4.
- [ ] T111 (T107 de 008, T113 de 007, T116 de 006, T116 de 005, T115 de 004, T088 de 003) la revisión de la línea de FR-011 de v2 por alguien que sepa de la ley 25.326, antes de publicar (T177 de v2). Si cambia el texto, se cambia primero en la spec.
- [ ] T112 (T108 de 008, T114 de 007, T117 de 006, T117 de 005, T116 de 004, T089 de 003) la comprobación de T004 de v2 al commitear. Un archivo mal formateado en `client/` y otro en `server/` se corrigen en el pre-commit. Junto con T061.
- [ ] T113 (T109 de 008, T115 de 007, T118 de 006, T118 de 005) Los 48 px de alto con pantalla táctil en el celular real (Fase 17 de v4):
  - "Anterior" y "Siguiente" desde 640 px;
  - el botón de la cuenta y las opciones del menú, junto con los botones de v4 (CA18 de v4, RN2 y RN3 de v6);
  - los 48 × 48 px del lápiz, el tacho, el ojo, la X y las flechas del paginador (RN3 de v7);
  - desde v9, "Actualizar kilometraje" y los botones de su ventana.
- [ ] T114 (T110 de 008, T116 de 007, T119 de 006, T136 de 005) Escenarios 4 y 9 de V1 de v5 (con F5 y con la dirección copiada en otra pestaña, también con 2019 elegido y con "aceite" escrito), el 9 de V3 de v5 y V11 de v5, en el celular y en la computadora. Desde v8, la dirección copiada lleva `?page` y `?year`.
- [ ] T115 (T111 de 008, T117 de 007, T120 de 006) La letra grande en el celular real, Android y iPhone (recorrido de T077 de 005):
  - el encabezado con el botón de la cuenta en la segunda fila, el menú, "Mi perfil" y sus ventanas, y las tarjetas, los botones y los campos de T138 de 005;
  - que Safari parta con guion (`-webkit-hyphens`) aunque no tenga `hyphenate-limit-chars`;
  - desde v7, que los íconos crezcan con el texto y que el ojo pase debajo del campo angosto (CL5 y CL15 de v7). El paginador sigue en una fila, o con "Página X de Y" arriba al 200 % (F1 de v7);
  - desde v9, la tarjeta del kilometraje y su ventana (CL11).
- [ ] T116 (T112 de 008, T121 de 007) La flecha del filtro por año con la lista abierta ([research R20 de 007](../007-iconos/research.md)):
  - en Chrome y Edge, que reconocen `:open`, apunta hacia arriba;
  - en Firefox y Safari, sin `:open`, queda hacia abajo;
  - también en el celular real, Android y iPhone.

### Mantenimiento

- [X] T117 Actualizar CLAUDE.md con las decisiones de diseño y convenciones nuevas de esta feature, una línea por decisión, con referencia a la spec (p. ej. '[003] …'). No agregar entradas por agregar: solo información transversal y relevante para futuras features. Candidatas (del plan, con lo que decidió esta lista):
  - `[009]` Kilometraje actual en `vehicles.current_km` y `current_km_date` (las dos o ninguna, `CHECK`), sin historial. Se carga a mano con `PUT /api/vehicles/:vehicleId/mileage` (gana el último, la fecha la manda el dispositivo) y nunca vuelve a `NULL`.
  - `[009]` El alta y la edición de un service suben el kilometraje en su misma sentencia: el alta solo si el `INSERT` se hizo, y la edición solo si cambió los kilómetros guardados del service (`UPDATE ... FROM (SELECT ... FOR UPDATE)`), con el vehículo bloqueado primero, en el mismo orden que eliminarlo. Eliminar nunca lo baja. Un sembrado o un test que inserta services con SQL no lo sube.
  - `[009]` `currentMileage: { km, date } | null` en `GET /api/me`, la búsqueda de services y `GET /api/vehicles/:vehicleId`, de la fila del vehículo.
  - La línea `[001]` de la libreta suma que, desde [009], la portada lleva el kilometraje actual si lo hay.
  - La línea `[004]` de ventanas y la de `[008]` de direcciones, si nombran la cantidad de ventanas o de direcciones.
  - La línea `[002]` de N+1: el resultado de T044.

  En ese mismo paso, actualizar `specs/README.md`:
  - la fila de 009 (número, nombre, qué aporta, estado y rama), con lo que pasa a la próxima spec;
  - las filas de 001, 002, 003, 004, 007 y 008 si cambia su estado;
  - las notas `001 -> 009`, `002 -> 009`, `003 -> 009`, `004 -> 009`, `007 -> 009` y `008 -> 009`, con lo que haya cambiado al implementar (por ejemplo, el bloqueo del vehículo al editar un service);
  - el fuera de alcance acumulado.

---

## Dependencies & Execution Order

### Dependencias entre fases

- **Fase 1 (Setup)**:
  - T001 va primero. Si falla, se para y se avisa al dueño.
  - T002, con v8 corriendo y antes de T005.
  - T003, en paralelo con T001 y T002.
- **Fase 2 (Foundational)**: depende de la Fase 1 y bloquea todo lo demás.
  - Server: T004 y T006 no dependen de nada. T005 depende de T004 y de T002, y T007 de T005 y T006.
  - Client: T008, T010 y T012 no dependen de nada. T009 depende de T008, y T011 de T010.
  - El server y el client van en paralelo.
- **Fase 3 (US1)**: depende de la Fase 2.
  - Los tests T013–T019, en paralelo. T015 comparte archivo con T010, que ya está hecho.
  - Server: T020 después de T013.
  - Client: T021 después de T014; T022 después de T021 y T015; T023 después de T016; T024 después de T022 y T019; T025 después de T023 y T024, con T017 y T018.
- **Fase 4 (US2)**: depende de la Fase 2 y, en el client, de US1 (la tarjeta de T025).
  - T026 y T027, en paralelo.
  - T028 y T029 después de T026, una después de la otra, porque comparten `service_record.dao.ts`.
- **Fase 5 (US3)**: depende de la Fase 2, no de US1 ni de US2.
  - T030 y T031 en paralelo; T032 después de los dos.
- **Fase 6 (US4)**: depende de la Fase 2.
  - T033, T034 y T035 en paralelo; T036 después de los tres. T035 usa la tarjeta de US1 (T025) solo para la pantalla.
- **Fase 7 (US5)**:
  - T037 depende de T020 y T029;
  - T038 depende de T020, y T039, de T005;
  - T040 depende de T025 y T032.
- **Fase 8 (Polish y cierre)**: depende de todas. T045 va después de T040. T117 es la última tarea de la lista.

### Dependencias entre historias

- **US1 (P1)**: después de la Fase 2. No depende de otras historias.
- **US2 (P1)**: el server (T026, T028, T029) solo depende de la Fase 2. El test del client (T027) mira la tarjeta de US1.
- **US3 (P2)**: después de la Fase 2. No depende de US1 ni de US2.
- **US4 (P2)**: después de la Fase 2. Su test de la pantalla (T035) usa `VehiclePage`, que ya existe.
- **US5 (P3)**: las carreras dependen de US1 y US2 en el server, y la medición, de US1 y US3 en el client.

### Dentro de cada fase

- Los tests primero, y tienen que fallar antes de implementar, salvo los de verificación de "Decisiones de esta lista".
- Server: migración → tipos y esquemas → DAO → service → controller → ruta.
- Client: constantes y tipos → helpers → servicios → contexto → componentes → pantallas → router.
- Al final de cada fase: lint, type-check y tests del paquete que cambió, y la app se puede usar en el navegador.

### Parallel Opportunities

- Fase 1: T003 en paralelo con T001 y T002.
- Fase 2: T004, T006, T008, T010 y T012 a la vez; el server y el client en paralelo.
- Fase 3: los tests T013–T019; después, T020 (server) en paralelo con T021 y T023 (client).
- Fase 4: T026 y T027; el server en paralelo con US3 y US4 en el client, salvo T027 y T035, que editan el mismo `VehiclePage.test.tsx` (como T018): van una después de la otra.
- Fase 5 y Fase 6: en paralelo entre sí, si las hace otra persona.
- Fase 7: T038 y T039 en paralelo, y con T037.
- Fase 8: T041, T042 y T043; las verificaciones manuales, en el orden que le sirva al dueño.

---

## Parallel Example: Foundational

```bash
# Server y client a la vez:
Task: "T004 Tests de la migración en server/__tests__/migrations/migrate.test.ts"
Task: "T006 Tests de las lecturas en me.route, service_search.route y vehicle.route"
Task: "T008 Textos de v9 en client/__tests__/constants/texts.test.ts"
Task: "T010 emptyRecordsPage en client/__tests__/contexts/GuanteraProvider.test.tsx"
Task: "T012 --font-size-mileage en client/src/styles/global.css"
```

## Parallel Example: User Story 1

```bash
# Tests:
Task: "T013 server/__tests__/routes/mileage.route.test.ts"
Task: "T014 updateMileage en client/__tests__/services/vehicleService.test.ts"
Task: "T015 updateMileage en client/__tests__/contexts/GuanteraProvider.test.tsx"
Task: "T016 client/__tests__/components/MileageCard.test.tsx"
Task: "T017 client/__tests__/pages/UpdateMileagePage.test.tsx"
Task: "T018 La tarjeta en client/__tests__/pages/VehiclePage.test.tsx"
Task: "T019 La dirección en GuanteraRouter.addresses.test.tsx y GuanteraRouter.test.tsx"

# Implementación:
Task: "T020 PUT /api/vehicles/:vehicleId/mileage en el server"
Task: "T021 updateMileage en client/src/services/vehicleService.ts"
Task: "T023 client/src/components/MileageCard/"
```

## Parallel Example: User Story 2

```bash
Task: "T026 Kilometraje al agregar, editar y eliminar en server/__tests__/routes/service_record.route.test.ts, y la carrera con la eliminación del vehículo en concurrency.route.test.ts"
Task: "T027 El valor nuevo después de guardar un service en client/__tests__/pages/VehiclePage.test.tsx"
```

## Parallel Example: User Story 3 y User Story 4

```bash
Task: "T030 client/__tests__/components/VehicleCard.test.tsx"
Task: "T031 client/__tests__/pages/MyVehiclesPage.test.tsx"
Task: "T033 client/__tests__/helpers/buildLogbookContent.test.ts"
Task: "T034 client/__tests__/services/logbookPdfService.test.ts"
Task: "T035 La libreta con lo guardado en client/__tests__/pages/VehiclePage.test.tsx"
```

## Parallel Example: User Story 5

```bash
Task: "T037 Carreras en server/__tests__/routes/concurrency.route.test.ts"
Task: "T038 La acción mileage en server/load/load-test.js y README.md"
Task: "T039 El kilometraje de los vehículos sembrados en server/load/seed.ts"
```

---

## Implementation Strategy

### MVP primero (US1)

1. Fase 1: Setup, con los datos de T002 antes de la migración.
2. Fase 2: Foundational (la migración, las lecturas, los tipos y los textos, sin cambios visibles).
3. Fase 3: US1 (la tarjeta y la ventana).
4. **Parar y validar**: V1 de quickstart.md en el navegador.

No se publica sin US2: sin la subida, el kilometraje de un vehículo con services se queda en el de la migración aunque se carguen services con más kilómetros, y SC-002 no se cumple.

### Entrega incremental

1. Setup + Foundational → la base con el kilometraje y las lecturas.
2. US1 → cargarlo a mano (MVP).
3. US2 → la subida con un service.
4. US3 → "Mis vehículos".
5. US4 → la portada de la libreta.
6. US5 → carreras, prueba de carga, sembrado y medición en Chrome.
7. Polish y cierre → controles, recorrido del agente, verificaciones del dueño y mantenimiento.

### Con más de una persona

1. Juntas: Setup y Foundational.
2. Después:
   - una persona hace el server: T013 y T020 de US1, US2 (T026, T028 y T029) y las carreras de US5;
   - otra hace el client: US1, US3 y US4;
   - las dos se juntan en T027 (el client de US2) y en T040.
3. El cierre, al final.

---

## Notes

- [P] = otros archivos y sin dependencias pendientes.
- [Story] relaciona cada tarea con su user story de spec.md.
- Cada historia se puede completar y probar por separado.
- Los tests fallan antes de implementar, y cada bug lleva su test que falla antes de corregirlo.
- El dueño commitea a mano; ninguna tarea commitea.
- Parar en cualquier checkpoint para validar la historia por separado.

---

## Resultados de la implementación

Del 2026-12-09, con `/speckit-implement`. Un agente hizo T001–T045 y T117, sin commitear. Quedan para el dueño T046–T116.

### Desvíos de la lista

- **T026, el bloqueador de "editar y eliminar el vehículo a la vez"**: con `UPDATE vehicles SET plate = plate`, el test fallaba 1 de cada 3 veces (la edición respondía 200). Ese `UPDATE` deja otra versión de la fila y, al confirmar, los pedidos que esperaban la vuelven a leer y pueden seguir en otro orden. Se cambió por un bloqueo que no cambia la fila, `SELECT id FROM vehicles WHERE id = $1 FOR NO KEY UPDATE`, que respeta el orden de la cola: pasó 6 veces de 6, y sigue fallando con la edición de v8 (200) y sin el `FOR NO KEY UPDATE` de `v` (500).
- **`MileageCard.test.tsx`**: el test de que el botón es el último elemento de la tarjeta no valía, porque `Action` dibuja su región `aria-live` después del botón. Comprueba que el botón es hijo directo de la tarjeta y que hay uno solo.
- **`logbookPdfService.test.ts` (T034)**: el nombre de cada tipografía en el PDF lleva un número que cambia de un documento a otro (`Inter-Regular-12`). El test que compara la portada con y sin la línea lo saca antes de comparar.

### T002

- La cuenta `ana.v9@guantera.test` se creó por la API, confirmada con Mailpit y con una contraseña al azar que no se anotó, y se eliminó al final de T045.
- El service de más kilómetros, con SQL: AB 123 CD, 110.010 km el 10/04/2026; AC 456 EF, 88.500 km el 30/09/2025; AD 789 GH, 45.000 km el 20/04/2026 (empate de kilómetros, gana la fecha más reciente).
- La libreta de AB 123 CD con v8: 38 páginas, 86.690 bytes.

### T039

- `npm run load:seed` contra la base de desarrollo: los 10.500 vehículos de las 1.000 cuentas `carga-%@guantera.test` quedan con el kilometraje y la fecha de uno de sus services, y la suma de `vehicle_count` sigue en 10.500. Los 115 vehículos de las demás cuentas no cambiaron (el mismo md5 antes y después).
- El agente sembró con una `LOAD_PASSWORD` al azar que no se guardó. Antes de V10 (T055), correr `npm run load:seed` otra vez con la del dueño.

### T040

- **A 320 px con la letra al 200 %**: nada se desplaza de costado ni se tapa. "2.000.000 km" y "Actualizado el 08/12/2026" pasan de renglón solo entre palabras. La ventana, con un error, ocupa toda la pantalla y el foco queda en el campo. En "Mis vehículos", las tarjetas miden 241 px, sin desbordes. Una observación: el ancho mínimo de la tarjeta (250,38 px) ensancha la columna de 241 a 250 px, sin desplazamiento de costado; las tarjetas de service de v8 ya llegan a 258.
- **Con la letra normal**: la tarjeta mide lo mismo que la de service a 320, 639, 640, 768, 1.023, 1.024 y 1.280 px (273 px a 320, 592 a 639, 577 a 640, 705 a 768 y 960 de ahí en adelante). El valor mide 18 px en todos los anchos. En "Mis vehículos", 16 px a 1.023 y 18 a 1.024, igual que la fecha de la tarjeta de service. El relleno de la tarjeta es de 16 px a 639 y de 24 desde 640: la lista decía "de 12 a 16", pero el valor de la spec, el de las tarjetas de "Mi perfil" (`--space-3` y `--space-4`), es de 16 a 24. El botón está subrayado solo debajo del texto (captura ampliada).
- **La ventana**: ocupa toda la pantalla por debajo de 640 px, y desde 640 es un cuadro centrado de 480 px, como las demás.

### T041–T044

- **Client**: lint, type-check y build pasan. 102 suites con 1.986 tests (v8: 1.905), con 98,12 % de sentencias, 91,36 % de ramas, 99,39 % de funciones y 99,18 % de líneas. El chunk inicial pesa 113,05 kB con gzip (T001: 112,49, +0,56) y el CSS 5,77 kB (T001: 5,67, +0,10). La libreta sigue en su propio archivo, `logbookPdfService-*.js` (573,06 kB con gzip), cargado con `import()`. `GuanteraRouter.addresses.test.tsx` pasa con las 18 direcciones más `*`.
- **Server**: lint, type-check y build pasan. 42 suites con 668 tests (v8: 598), con 96,23 % de sentencias, 89,72 % de ramas, 97,02 % de funciones y 96,82 % de líneas. `\d vehicles` muestra `current_km`, `current_km_date` y `vehicles_current_km_pair_check`, y `schema_migrations` tiene `0006` una sola vez.
- **Búsquedas**: el pre-commit pasa sin nada preparado. `texts.ts` suma solo los ocho textos. Las constantes de códigos, mensajes, emails y direcciones viejas no cambian. Cambian los 25 archivos del plan, con `KmInteger` en `service_record.schema.ts`, y hay ocho nuevos: `MileageCard` y `UpdateMileagePage` con su CSS, la migración `0006` y tres archivos de tests. La sentencia de `delete` de `ServiceRecordDAO` no cambió. Ningún archivo tiene comentarios, y el paso "Sin comentarios" de CI pasa en local.
- **`nplus1 scan`** en modo `tests`: no capturó consultas, como en T044 de 008. `server/.nplus1/traces.jsonl` cambió solo la fecha de su manifiesto y queda modificado, como en 008. El N+1 lo siguen cuidando ESLint y los tests que cuentan sentencias.

### T045

En Chrome de escritorio, con `dev.docker-compose.yml` y v9. La segunda sesión de Ana (el "otro dispositivo") fue un cliente de la API con su propia cookie, en lugar de una ventana privada. Todo dio lo esperado, sin errores que corregir.

- **V3**: AD 789 GH con "45.000 km" y "Actualizado el 20/04/2026", A 123 BCD con "Sin cargar", AB 123 CD con 110.010 km del 10/04/2026 y AC 456 EF con 88.500 km del 30/09/2025: lo de T002 y lo del SQL.
- **V1**, en A 123 BCD, con clics y teclas reales:
  - la ventana se abre centrada en `#/vehicles/{vehículo}/mileage`, vacía y con el foco en el campo, con "km" y la pista;
  - 52.300 se guarda con Enter: aviso "Kilometraje actualizado.", "52.300 km", "Actualizado el 09/12/2026" y el foco de vuelta en el botón. El campo abre con "52.300";
  - "52,5", "2.000.001" y el campo vacío muestran su mensaje sin cerrar la ventana, con el foco en el campo;
  - 40.000 lo baja (CL1). Con 52.300 fechado el 08/12/2026, guardar el mismo número pasa la fecha a hoy;
  - sin conexión (un `fetch` que falla en la página, en lugar de "Offline" de DevTools): "No se pudo guardar. Revisá tu conexión e intentá de nuevo.", con la ventana abierta y el número escrito;
  - con la respuesta demorada 12 s (en lugar de "Slow 4G"): "Guardando…", y la X, "Cancelar" y Escape no hacen nada. Después cierra con el aviso;
  - con el vehículo eliminado desde la otra sesión y la ventana abierta, "Guardar" lleva a "Mis vehículos" con "Este vehículo fue eliminado desde otro dispositivo.". Después se volvió a agregar A 123 BCD;
  - CL14: `#/vehicles/999999/mileage` muestra "No encontramos lo que buscás.";
  - CL15: `#/vehicles/{AB 123 CD}/mileage?page=2&year=2024` abre la ventana con "110.010" sobre la página 2 de 2024;
  - CL16: "Cancelar", la X, Escape y Atrás cierran sin guardar, mantienen `?page=2&year=2024` y devuelven el foco al botón.
- **V2**, en A 123 BCD con 52.300:
  - un service de 55.000 del 05/12/2026 lo sube a 55.000 con esa fecha (CA8); uno de 45.000 no lo cambia (CA9); eliminar el de 55.000 no lo baja (CA10); otro de 55.000 no cambia el valor ni la fecha (CL12);
  - con 40.000 a mano, editar solo el texto, solo la fecha o solo el costo del service de 55.000 no lo toca; pasarlo a 55.100 lo sube a 55.100 con la fecha del service; bajarlo a 50.000 no lo baja (CL4);
  - un service del 10/01/2025 con 60.000 lo sube a 60.000 con esa fecha (CL2);
  - en vehículos sin kilometraje, el primer service lo carga: 30.000 km, y 0 km con su fecha (CL17).
- **V4**: en "Mis vehículos", "45.000 km" entre la chapa y la cantidad, sin fecha y con "Kilometraje actual:" para el lector; sin kilometraje, "Sin services" justo debajo de la chapa. Después de cargar 61.500 en la otra sesión, al volver a entrar se ve 61.500 en la pantalla del vehículo y en "Mis vehículos". Los 20 vehículos de `carga-0001` tienen kilometraje (por la API).
- **V5**:
  - A 123 BCD, con 52.300 del 08/12/2026: "Kilometraje actual: 52.300 km, al 08/12/2026" debajo de la patente, en Inter Regular 12 y centrada, como "Descargada el", que pasa a y = 260, y la cantidad a 240 (R12);
  - AB 123 CD: la línea con "110.010 km, al 10/04/2026". Fuera de esa línea es igual a la de v8: 38 páginas, las hojas 2–38 con el mismo texto, el mismo nombre (`guantera-AB123CD.pdf`) y las mismas propiedades (ninguna), con 86.773 bytes contra 86.690;
  - la tercera, con 115.000 cargado en la otra sesión y la pantalla todavía en 110.010: la portada dice "115.000 km, al 09/12/2026";
  - tiempo del clic al archivo: 363 y 471 ms. La libreta de 100 services de `carga-0001` tardó de 441 a 618 ms, y la de 1.000 services de 1,9 a 2,1 s. Para medirlo, el agente entró con `carga-0001` desde la misma pestaña y después volvió a la sesión de Ana.
- **V6**: 52.300 en Chrome y enseguida 52.400 en la otra sesión: queda 52.400 en las dos (CL6). CL13, con dos sesiones a la vez (una barrera, 10 vueltas por orden): con la carga a mano primero, siempre 55.000 con la fecha del service; con el service primero, siempre 40.000 con la fecha de hoy. Nunca otro valor, y todos los pedidos respondieron 200 o 201.
- **V7**, con el teclado: el orden de Tab es "Mis vehículos", "Actualizar kilometraje", "Agregar service" y "Descargar libreta". Enter abre con el foco en el campo, que tiene la etiqueta "Kilometraje actual", la pista como descripción y "km" con `aria-hidden`. Enter guarda y Escape cierra, y el foco vuelve al botón.
- **V8**: el CSS no cambió después de T040, así que valen sus medidas. Contraste: 6,05 a 1 la etiqueta y la fecha, 18,47 el valor y 10,45 el botón. El borde de la tarjeta es el de las tarjetas de service (1,22 a 1 contra el fondo de la página), y la tarjeta se distingue también por su fondo blanco. El alto contraste de Windows queda para T053.
- **Al terminar**: la cuenta de T002 se eliminó con `POST /api/me/deletion`. Las otras 1.017 cuentas, con sus vehículos y kilometrajes, quedaron iguales (el mismo md5 antes y después).

## Comprobaciones del agente con la imagen de producción y Chrome sin ventana (2026-12-12)

El dueño pidió: "Hacé todas las comprobaciones que puedas hacer vos de forma propia, con todos los recursos que tenés disponibles. En caso de que queden cosas que no puedas probar pasan a la próxima spec". Un agente hizo en la computadora del dueño lo de T046–T116 que no necesita un celular, un lector de pantalla, otro navegador que no sea de Chromium ni producción real.

- **Con qué**:
  - la imagen de producción (`prod.docker-compose.yml` con `-p guantera-prod-check`), con el `.env` de desarrollo y Mailpit conectado a su red;
  - Chrome 158 y Edge 158, casi siempre sin ventana, manejados con `puppeteer-core` 26.1;
  - Lighthouse 13.8 y k6 2.4.0, bajados a una carpeta temporal fuera del repositorio.

  No cambió nada del código ni de los tests.
- **La letra y el zoom**: son la configuración real de Chrome, escrita en el perfil antes de abrirlo. "Tamaño de fuente" es `webkit.webprefs.default_font_size` y el zoom de la página es `partition.default_zoom_level`. No es la raíz de un marco agrandada, como en 008: con zoom al 200 % la página mide 640 px con densidad 2, y con "Grande" la raíz mide 20 px.
- **Datos**:
  - las 1.000 cuentas de carga, sembradas primero con el `seed.ts` de v8 y después con el de v9, con una contraseña al azar que no se anota;
  - `v9c-ana@guantera.test`, con AB 123 CD (37 services), A 123 BCD (sin services) y AC 456 EF (3 services);
  - `v9c-beto@guantera.test`, con 20 vehículos, 17 de ellos con un service.

  Las dos cuentas del agente se crearon por la API y se confirmaron con Mailpit, con contraseñas al azar que no se anotan.

### El arranque desde v8, ensayado (T048)

- **Con v8**: la imagen de v8 se armó con el último commit (`git archive HEAD`) y se sembró la carga con el `seed.ts` de v8. Con SQL se sumaron casos borde:
  - 1.500 empates con fecha anterior;
  - 1.500 empates con fecha posterior;
  - 1.500 services con más kilómetros y fecha de 2017;
  - 500 vehículos sin services.

  Quedaron 11.000 vehículos y 1.455.000 services, y se anotó la huella (md5) del service de más kilómetros, con la fecha más reciente si empatan, de cada vehículo.
- **Con v9 sobre esa base**: la migración `0006` tardó 0,46 s, y el server quedó sano en 8 s.
  - `current_km` y `current_km_date` de los 11.000 vehículos dan la misma huella.
  - Los 500 sin services quedaron en `NULL`. En los empates ganó la fecha más reciente, y el service de más kilómetros ganó aunque fuera de 2017.
  - En pantalla: "Sin cargar" en el vehículo sin services; "5.000 km" con "Actualizado el 11/01/2018" en un empate; y "501.000 km" con "Actualizado el 01/06/2017".
- **Falta**: hacerlo en producción, al publicar v9.

### La prueba de 1.000 dueños (T055, V10)

- **Sembrado** con el `seed.ts` de v9: 57 s. Quedaron 10.500 vehículos, todos con kilometraje, la suma de `vehicle_count` en 10.500 y 1.450.500 services.
- **k6**, como dice el README, contra `http://localhost:3000`: terminó sin error y se cumplieron los 23 umbrales, también el de `mileage`.
  - 21.906 pedidos, ninguno fallido.
  - Los 27.394 chequeos dieron bien, también "actualizar el kilometraje responde 200 con el número mandado".
  - 835 vueltas completas y 913 cortadas al terminar los 10 minutos.
- **p95 de cada acción**:
  - el kilometraje: 5,08 ms;
  - iniciar sesión: 26,93 ms;
  - "Mis vehículos": 6,14 ms, y su página 2, 5,86 ms;
  - abrir un vehículo: 7,08 ms, su página, 7,34 ms, y la siguiente, 7,1 ms;
  - buscar: 10,64 ms, y filtrar por año, 7,39 ms;
  - cargar, editar y eliminar un service: 6,94, 6,64 y 5,43 ms, y con la página al día, 13,16, 12,61 y 11,61 ms;
  - agregar y eliminar un vehículo: 6,3 y 5,57 ms;
  - la libreta: 6,22 ms;
  - "Mi perfil": 4,72 ms;
  - pedir el cambio de email: 31,99 ms;
  - cambiar la contraseña: 49,36 ms.
- **Después**:
  - ninguna cuenta tiene un `vehicle_count` distinto de sus vehículos, y ningún vehículo tiene el kilometraje sin fecha o la fecha sin kilometraje;
  - quedaron 73 cambios de email pendientes, de las vueltas cortadas entre "pedir el cambio" y "cambiar la contraseña", que vencen a las 24 horas;
  - ni el server ni nginx registraron errores.
- **Dónde**: en la computadora del dueño, con k6 en la misma máquina que los contenedores, no en el servidor de producción. Si el dueño la quiere en el servidor, se desmarca, como en 008.

### V1 y los tiempos en un celular simulado (T046, T054, T113)

El celular simulado es Chrome con 390 px táctiles, densidad 3 y el agente de usuario de Android. "Offline", "Slow 4G" y "Fast 4G" son los perfiles de DevTools, con el mismo comando de Chrome.

- **V1, en A 123 BCD**:
  - la ventana ocupa toda la pantalla, con el foco en el campo vacío, `inputmode="numeric"`, y en `#/vehicles/{vehículo}/mileage`;
  - escenario 8, con "Offline": "No se pudo guardar. Revisá tu conexión e intentá de nuevo.", con la ventana abierta y el número escrito;
  - escenario 10, con "Slow 4G": "Guardando…", y la X, "Cancelar" y Escape no cierran la ventana. Después llegan el aviso y "52.300 km", con el foco en el botón, y la ventana vuelve a abrir con "52.300";
  - escenario 9, con la otra sesión: con el vehículo eliminado y la ventana abierta, "Guardar" lleva a "Mis vehículos" con "Este vehículo fue eliminado desde otro dispositivo.".
- **48 px con pantalla táctil (T113)**: "Actualizar kilometraje", "Guardar" y "Cancelar" miden 48 px de alto, y la X, 48 × 48.
- **CSP**: no hubo violaciones. La consola solo tiene el 401 de `GET /api/me` antes de iniciar sesión, el error de red de "Offline" y el 404 al guardar en el vehículo eliminado.
- **Tiempos (V9)**, con la CPU 4 veces más lenta:

  | Acción | "Fast 4G" | "Slow 4G" |
  | --- | --- | --- |
  | Guardar el kilometraje, hasta el aviso | 288 ms | 683 ms |
  | Un service que lo sube, hasta la tarjeta nueva | 475 ms | 1,28 s |
  | "Mis vehículos" de `carga-0001` | 257 ms | 653 ms |
  | Su libreta de 100 services | 1,27 s | 1,71 s |

  Con "Slow 4G", el service que sube el kilometraje pasa de 1 s porque son dos idas y vueltas, guardar y pedir la página, de 562,5 ms de latencia cada una. SC-001 pide 1 s en el celular de referencia con 4G real.
- **Falta**: el celular real con el modo avión, dos dispositivos reales, TalkBack y VoiceOver, y los tiempos en el celular de referencia.

### La letra "Grande", "Muy pequeña" y el zoom reales (T059, T060, T067, T082)

- **"Grande"**, en "Mis vehículos" de Beto, de 700 a 1.400 px de a 10: 1 columna hasta 790, 2 desde 800 y 3 desde 1.280 (SC-002 de v8). A 320, 375, 800 y 1.280 px, 1, 1, 2 y 3 columnas.
- **Letra normal**, de 500 a 1.400 px: 2 columnas desde 640 y 3 desde 1.030. El paso es de 10 px; el corte exacto, 1.024, ya se midió en 008.
- **"Muy pequeña"** (9 px), en "Mis vehículos" y AB 123 CD:
  - todo se achica en proporción (el kilometraje, de 18 a 10,125 px);
  - los bordes de la tarjeta y de los services quedan de 1 px.
- **Zoom** de 50, 67, 75, 80, 90, 110, 125, 150, 175 y 200 %, con la ventana de 1.280 px:
  - la página mide de 2.560 a 640 px: 3 columnas hasta 125 % y 2 desde 150 %;
  - la tarjeta del kilometraje pasa de 91 a 358 píxeles de pantalla de alto;
  - el borde nunca baja de un píxel de pantalla, y al 200 % tiene 2.
- **Ningún desplazamiento de costado**: en ninguna de esas medidas.
- **A 320 px, con "Grande" y con la letra al 200 % (32 px)**:
  - el paginador sigue en una fila con "Grande", y al 200 % "Página 1 de 4" pasa arriba de las flechas, en un renglón;
  - al 200 %, el ojo de "Iniciar sesión" pasa debajo del campo, a la derecha;
  - el lápiz y el tacho quedan centrados en sus botones;
  - "2.000.000" y "08/12/2026" no se parten, en la tarjeta ni en "Mis vehículos";
  - la ventana, con el error, ocupa toda la pantalla y el foco queda en el campo;
  - nada se desplaza de costado.
- **El globo (T060)**: con el mouse sobre el tacho del último service, a 390 px:
  - aparece después de la demora, debajo y entero;
  - queda a 8 px del borde derecho con la letra normal y a 10 px con "Grande".
- **Falta**:
  - de T059, el celular real de 320 px con la letra al 200 %;
  - de T067 y T082, el recorrido completo en el celular.

### La flecha del año con la lista abierta (T116)

- **Chrome 158**, con ventana y sin ventana, y **Edge 158**: un clic real de Puppeteer abre la lista nativa (la extensión no podía).
  - `:open` se cumple, y la flecha gira media vuelta (`matrix(-1, 0, 0, -1, …)`).
  - Escape la cierra, y la flecha vuelve.
- **Falta**: Firefox y Safari, y los celulares.

### Lighthouse, pedidos de red y encabezados (T087, T096, T099, T103)

- **Lighthouse 13.8**, con el celular que simula, en "Mis vehículos", AB 123 CD con kilometraje, A 123 BCD sin kilometraje y la ventana "Actualizar kilometraje":
  - accesibilidad 100 y buenas prácticas 100 en las cuatro, y rendimiento 98;
  - las únicas auditorías que no pasan son las de 008: la caché de Atrás y Adelante, por `no-store`, y los mapas de fuentes;
  - la pintura más grande (LCP) simulada da 2,3 s, contra 0,8 s en 008, pero la observada es de 0,1 s. La pantalla de inicio de sesión, que v9 no tocó, también pasó a 1,5 s simulados, así que viene de la herramienta y no de v9.
- **Pedidos de red (T099, V13 de v4)**: sin caché, recorriendo las pantallas y ventanas de v9 y "Mi perfil", y descargando una libreta:
  - todos los pedidos van a `localhost:3000`;
  - las tipografías salen de `/assets/…woff2`, y no se pide ninguna imagen ni SVG;
  - la libreta solo pide `GET /api/vehicles/{vehículo}`, porque el chunk ya estaba precargado;
  - la consola no tiene violaciones de la CSP.
- **Encabezados (T103)**:
  - `PUT /api/vehicles/{vehículo}/mileage` responde 200 con `Cache-Control: no-store`, la CSP, HSTS, `X-Frame-Options: DENY`, `nosniff` y `Referrer-Policy`;
  - con otro `Origin`, responde 403.

  Falta producción: HTTPS, el dominio y la redirección de `http://`.
- **Una observación para T087 y T097**: en "Cambiar contraseña", Chrome anota en la consola, como sugerencia y no como error, que los formularios con contraseña deberían tener un campo de usuario, aunque esté oculto, para los gestores de contraseñas. Viene de v6.

### Registros (T085, T108)

- **`activity_log`** (T108, V15 de v2), después de los recorridos de arriba y de la prueba de carga:
  - tiene `at`, `event`, `email`, `ip` y `new_email`;
  - las consultas de [operations.md de 002](../002-cuentas-sincronizacion/contracts/operations.md#registro-de-actividad) dan 1.814 inicios de sesión, 999 pedidos de cambio de email, 926 cambios de contraseña, 2 inicios fallidos, 2 cuentas creadas y 2 confirmadas, y ninguna fila de más de 30 días;
  - ninguna fila tiene patentes, kilometrajes, services ni búsquedas.
- **Los registros de nginx y del server** no tienen los kilometrajes cargados, las patentes ni "aceite", que k6 busca.
- **Hallazgo, de v3 y no de v9**: el registro de PostgreSQL guarda la patente cuando alguien agrega una que su cuenta ya tiene. Va en el detalle del error: `Key (account_id, plate)=(…, A 123 BCD) already exists.`. Pasa con la configuración por defecto (`log_error_verbosity = default`). Si el dueño quiere ese registro sin patentes, es una decisión para una spec próxima (por ejemplo, `log_error_verbosity = terse`).
- **Falta de T085**: el proxy del servidor en producción.

### Copia y restauración (T106)

- **Cómo**: con `BACKUP_ENABLED=true` en `server` y en `backup`, como en producción, que lo leen del mismo `.env`. El volumen de las copias quedó del usuario 1000, como pide el README para `BACKUP_HOST_DIR`.
  - La primera copia (47 MB) salió enseguida.
  - Con una cuenta B creada antes de la copia, se cargó un service en AC 456 EF de Ana y se eliminó B, que dejó su tombstone.
  - Después se restauró como dice [operations.md de 002](../002-cuentas-sincronizacion/contracts/operations.md#restaurar-una-copia), en 6,9 s.
- **Resultado**:
  - la huella de todos los vehículos, con su kilometraje y su fecha, es igual a la de antes de la copia;
  - el service de después de la copia no está, y AC 456 EF volvió a 95.000 km con 4 services;
  - B no volvió (`DELETE 1`);
  - ningún vehículo con services quedó sin kilometraje;
  - no hay archivos de más de 30 días.
- **Falta**: producción, con `BACKUP_HOST_DIR` en otro disco, y ver la limpieza de los 30 días con el tiempo.

### Lo que no sirvió

- **El alto contraste (T053, T066)**: la simulación de `forced-colors: active` de Chrome sin ventana cumple la consulta de medios, pero no pinta los colores forzados: la captura sale con los colores de siempre. No reemplaza el modo de alto contraste de Windows.

### Limpieza

- El entorno de la imagen de producción se bajó con `down -v`, con sus bases y copias, y se borraron sus dos imágenes y la de Alpine.
- Mailpit se detuvo, como estaba, y con eso se fueron sus emails de la prueba.
- Las herramientas, los perfiles de Chrome y las contraseñas se borraron de la carpeta temporal.
- El entorno de desarrollo quedó como estaba, detenido. Las cuentas de carga de desarrollo siguen con la contraseña al azar de T039: para entrar con `carga-0001` en desarrollo (V4 y V9), correr antes `npm run load:seed` con la contraseña del dueño.
- Docker Desktop estaba apagado. El agente lo prendió y lo dejó prendido.

## Cierre (2026-12-12)

El dueño pidió que lo que no se puede probar pase a la próxima spec, así que la spec queda cerrada. No hay commit todavía (lo hace el dueño).

- **Hechas**:
  - T001–T045 y T117, el 2026-12-09;
  - T055, T060, T099 y T108, el 2026-12-12, con la imagen de producción en la computadora del dueño y la configuración real de Chrome. Si el dueño las quiere en el servidor de producción, se desmarcan.
- **Pasan a la próxima spec, sin marcar**: el resto de T046–T116. Lo que ya se probó está en la sección de arriba, y a cada una le falta esto:
  - **T046–T054**:
    - el celular real (Android e iPhone), con el modo avión;
    - dos dispositivos reales;
    - TalkBack y VoiceOver;
    - el modo de alto contraste de Windows;
    - los tiempos en el celular de referencia;
  - **T048**: el arranque en producción, al publicar v9.
  - **De 008, como estaban**:
    - el celular real y la tablet táctil;
    - TalkBack y VoiceOver;
    - el alto contraste de Windows;
    - el modo oscuro en el celular;
    - la opción de reducir el movimiento del sistema;
    - los tiempos en el celular de referencia y dos dispositivos reales;
    - los 48 px y la letra grande en el celular real;
    - Firefox y Safari, también los cortes en rem en Safari;
    - los gestores de contraseñas y el teclado del celular;
    - las libretas en otro celular;
    - producción real: HTTPS, la cookie, el proxy, las copias en otro disco, Uptime Kuma y el SMTP real en Gmail y en Outlook;
    - la revisión de FR-011 de v2;
    - T069 de 003 (`nplus1`);
    - el pre-commit, cuando el dueño haga el primer commit de la rama (T061 y T112);
  - **Menos que en 008**:
    - de T059 solo falta el celular de 320 px con la letra al 200 %;
    - de T116, Firefox, Safari y los celulares.
- **Hallazgo para decidir**: la patente en el registro de PostgreSQL al repetir una patente (de v3; ver "Registros").
