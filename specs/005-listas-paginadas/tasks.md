---
description: "Lista de tareas para implementar Guantera v5 — Listas paginadas"
---

# Tasks: Guantera v5 — Listas paginadas

**Input**: documentos de diseño en `specs/005-listas-paginadas/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/api.md](./contracts/api.md), [contracts/ui.md](./contracts/ui.md), [quickstart.md](./quickstart.md). Base: [tasks.md de v4](../004-diseno-busqueda/tasks.md).

**Tests**: se incluyen. El plan los pide (Technical Context y research R15):

- server: Jest con `app.inject()` contra PostgreSQL real, con las páginas, RN6, el año sin services, la paridad de la normalización, el aislamiento, los errores, el registro sin el texto buscado y una sentencia por lectura;
- client: Jest, Testing Library y jest-axe, con temporizadores falsos para la pausa de la búsqueda y un `scrollIntoView` de prueba;
- k6 con el perfil nuevo, y una cobertura de 70 % o más en los dos paquetes.

En cada fase, los tests van primero y tienen que fallar antes de implementar, salvo los de verificación que marca la sección siguiente. Cada bug que aparezca lleva su test, que falla antes de corregirlo (CLAUDE.md).

**Organización**: las tareas están agrupadas por user story, así cada historia se puede implementar y probar por separado.

## Formato: `[ID] [P?] [Story] Descripción`

- **[P]**: se puede hacer en paralelo, porque toca otros archivos y no depende de tareas sin terminar.
- **[Story]**: la user story de la tarea (US1 a US5, como en spec.md).
- Cada tarea dice la ruta exacta de sus archivos, desde la raíz del repo.

## Decisiones de esta lista

- **Las fases son las del plan.** Tres decisiones de orden, ya pasadas al plan después de `/speckit-analyze`:
  - **`ServiceRecordFilters` va en la Fase 4 (US2) y `TextField` en la Fase 8, no en la de los componentes.** Cambiar sus tipos antes que sus usos (`VehiclePage` y las tres pantallas del Email) rompería `npm run type-check` al final de la Fase 3, y el plan pide los dos paquetes en verde al final de cada fase. La Fase 3 queda con `Paginator` y `PagedList`.
  - **La página al día después de guardar o eliminar (research R7) va en la Fase 4, no en la de US4.** Con `vehicle` como página, la lista ya no se puede corregir en el client (alternativa descartada de R7): dejar las escrituras de v4 hasta la Fase 6 mostraría páginas de 11 services y cantidades viejas, y la app tiene que poder usarse al final de cada fase. La Fase 6 (US4) prueba los escenarios de US4 y suma lo que es solo de esa historia: `serviceNotFound` con la página al día y el error sin conexión al pedir la página después del cambio.
  - **El campo Email es una fase propia sin etiqueta de historia** (Fase 8), porque no sale de ninguna user story sino de una decisión del dueño (Clarifications, research R14).
- **US1 y US2 van en la misma fase** (Fase 4), como en el plan. Comparten el provider, `VehicleRoute` y `VehiclePage`, y juntas son el producto mínimo de v5. Cada tarea conserva su etiqueta [US1] o [US2].
- **Entre la Fase 2 y la Fase 5**, `GET /api/me` ya trae solo la página 1: una cuenta con más de 12 vehículos ve los 12 primeros hasta que `MyVehiclesPage` dibuja el paginador. Con 20 vehículos, "Agregar vehículo" puede abrir la ventana, y el server la rechaza con `vehicleLimitReached`, como en v3.
- **Tests de verificación.** Algunos tests comprueban algo que ya hizo una fase anterior, y pueden pasar de entrada:
  - los de la ventana que espera la página (T057 y parte de T058), que ya hace T038;
  - los del server de T059 y T065, que ya cubren las páginas de T014;
  - el de US5 escenario 4 en T063, que ya resuelve el server con RN6 (T011).

  Si alguno falla, es un bug: se corrige con ese test, que falló antes (CLAUDE.md).
- **La app se puede usar en el navegador al final de cada fase** (plan). Entre la Fase 4 y la Fase 7, si una página no llega por falta de conexión, la lista queda sin contenido y el paginador vuelve a responder; "No se pudo cargar." con Reintentar dentro de la lista llega en la Fase 7 (US5).
- **Ajustes de diseño encontrados al armar las tareas** (no cambian la spec; pasados a plan.md, research.md, data-model.md y contracts/ui.md después de `/speckit-analyze`):
  - **`WORK_DONE_SEARCH_SQL`** en `server/src/constants/vars.constant.ts`: la expresión que normaliza "Qué se hizo" (`lower(regexp_replace(normalize(s.work_done, NFD), …) COLLATE "pg_c_utf8")`), escrita una sola vez sobre el alias `s`. La usan `ServiceRecordDAO.search` y el test de paridad, así los dos prueban la misma sentencia (research R3 y R15).
  - **`PagedList` suma la prop opcional `contentRef`**, para que Reintentar de la lista pase el foco a `paged-list__content` (contracts/ui.md, "Foco": el botón desaparece).
  - **`AddVehiclePage` también cambia**: hoy calcula el máximo con `vehicles.length >= MAX_VEHICLES`, y pasa a `vehicleList.vehicleCount` (Assumptions de la spec). El plan no la nombra entre las pantallas que cambian.
  - **`ListStatus`** (`"loading" | "ready" | "error"`) va en `client/src/types/states.ts` y reemplaza al tipo local de `MyVehiclesPage`; lo usa también `recordsStatus`.
  - **Reintentar de la ventana de editar** (sin conexión, research R11) queda con la ventana abierta y el botón en espera con "Cargando…" (`texts.loading`) hasta que llega el service. La tabla de contracts/ui.md no dice qué pasa mientras se reintenta.
  - **Los tests de `services/search`** van en un archivo propio, `server/__tests__/routes/service_search.route.test.ts`, como `concurrency.route.test.ts` y `devices.route.test.ts`.
  - **`showVehiclesPage` también descarta las respuestas viejas**, con su propio número de pedido: así una página que llega tarde, después de volver a entrar a "Mis vehículos", no reemplaza la página 1.

## Reglas que valen para todas las tareas

Siguen todas las [reglas de la lista de v4](../004-diseno-busqueda/tasks.md#reglas-que-valen-para-todas-las-tareas): paquetes, Node 22 en `client/` y 24 en `server/`, fin de línea LF, sin comentarios, sin secretos, textos de `texts.ts`, convenciones del client y del server, SQL con cantidad fija de sentencias, nunca insertar en `vehicles` sin subir `accounts.vehicle_count`, CSS con variables, íconos de `lucide-react`, `Action` con su `variant`, tests del client en inglés y del server en español, y commits del dueño. Lo que suma v5:

- **Listas paginadas**: toda lista paginada usa `PagedList` y `Paginator`. La página que se ve sale de la respuesta (`vehicle.page`, `vehicleList.page`); nunca va en la dirección ni en el historial, y cambiar de página nunca llama a `navigate` (RN4, CL8).
- **Server**:
  - los tamaños de página, `MAX_PAGE` y los límites de la búsqueda salen de `server/src/constants/vars.constant.ts` y viajan como parámetros de la sentencia, nunca escritos en el SQL;
  - cada lectura (`GET /api/me`, `services/search`, `services/:serviceId`) hace una sola sentencia además de la sesión, y los tests lo cuentan con `countQueries()`;
  - lo que el dueño escribe para buscar (`query`) viaja solo en el cuerpo del `POST` y en el parámetro `$5::text[]` de la sentencia: nunca en una dirección, en un mensaje de registro ni en `activity_log` (FR-015).
- **Números**: "Página X de Y" usa `groupThousands`, sin `Intl` (CL11).
- **CSS**: la distancia de la lista al paginador es `--paginator-gap` y la de las dos filas del celular, `--paginator-row-gap`. Ningún `.css` nuevo escribe un valor suelto.
- **Tests del client**:
  - la pausa de la búsqueda se prueba con `jest.useFakeTimers()` y `jest.advanceTimersByTime(SEARCH_DEBOUNCE_MS)` dentro de `act`;
  - las respuestas que todavía no llegaron se arman con `deferred()` de `client/__tests__/__mocks__/vehicle.mock.ts`;
  - el desplazamiento se comprueba con `jest.spyOn(Element.prototype, "scrollIntoView")` y un `getBoundingClientRect` fijado en cada test, porque jsdom no calcula posiciones (research R15).
- **Formato**: antes de dar por terminada una tarea, `npm run lint` tiene que pasar en el paquete que tocó.
- **Commits**: el dueño commitea a mano. Ninguna tarea commitea.

---

## Fase 1: Setup (infraestructura compartida)

**Propósito**: confirmar que la rama parte de un estado sano y que PostgreSQL tiene lo que usa la búsqueda. v5 no suma dependencias (plan, Technical Context).

- [X] T001 Comprobar el punto de partida en la rama `005-listas-paginadas`, antes de cambiar nada: `npm run lint`, `npm run type-check` y `npm test` en `client/` (Node 22) y en `server/` (Node 24, con Docker corriendo). Si algo falla antes de empezar, se avisa al dueño y no se arregla dentro de esta lista sin que lo decida.
- [X] T002 [P] Comprobar en la base de tests (`server/test.docker-compose.yml`, puerto 5433) y en la de desarrollo (`dev.docker-compose.yml`) que PostgreSQL 18 acepta lo que usa la búsqueda (research R3), con `psql`:
  - `SELECT normalize('Batería', NFD), lower('ÁÑ' COLLATE "pg_c_utf8"), strpos('cambio', 'bio');` responde sin error;
  - `SHOW server_encoding;` es `UTF8`.

  Si falta algo, se avisa al dueño antes de seguir: cambia la decisión de R3.

---

## Fase 2: Foundational (requisitos que bloquean todo)

**Propósito**: la base (fase 1 del plan: migración, constantes, tipos, textos, helpers de búsqueda, variables de CSS y el `scrollIntoView` de prueba) y la API con sus tests (fase 2 del plan: `GET /api/me?page`, `services/search`, `services/:serviceId` y la prueba de carga).

**⚠️ CRITICAL**: ninguna historia puede empezar hasta terminar esta fase.

### Server: base

- [X] T003 [P] Test de la migración en `server/__tests__/migrations/migrate.test.ts`, que tiene que fallar antes de T004:
  - después de migrar, `pg_indexes` tiene `services_vehicle_id_list_order_idx` sobre `services`, con la definición `(vehicle_id, date DESC, km DESC, id DESC)`;
  - la tabla de migraciones registra `0004_listas_paginadas.sql`, y volver a correr el runner no falla ni la aplica dos veces;
  - ninguna columna ni restricción de `services` cambia (`UNIQUE (vehicle_id, request_id)` sigue).
- [X] T004 Migración `server/migrations/0004_listas_paginadas.sql` con una sola sentencia, la de [data-model.md](./data-model.md#migración-0004): `CREATE INDEX services_vehicle_id_list_order_idx ON services (vehicle_id, date DESC, km DESC, id DESC);`. Sin comentarios y sin tocar `vehicles` (no mueve el contador).
- [X] T005 [P] Constantes en `server/src/constants/vars.constant.ts` (data-model.md, "Tamaños y reglas"):
  - `VEHICLES_PAGE_SIZE = 12`, `RECORDS_PAGE_SIZE = 10`, `MAX_PAGE = 999_999`, `SEARCH_QUERY_MAX_CHARS = 500`, `MIN_SEARCH_YEAR = 1900` y `MAX_SEARCH_YEAR = 9999`;
  - `WORK_DONE_SEARCH_SQL`: el texto `lower(regexp_replace(normalize(s.work_done, NFD), '[̀-ͯ]', '', 'g') COLLATE "pg_c_utf8")`, con `̀` y `ͯ` escritos para que los lea PostgreSQL y no JavaScript (con `String.raw` o la barra doble), nunca como caracteres combinantes en el fuente. Es un dato fijo que se interpola en el SQL, nunca un valor del dueño (ver "Decisiones de esta lista").
- [X] T006 [P] Tipos en `server/src/types/app.ts` (contracts/api.md, "Objetos"):
  - `Me` suma `vehicleCount: number`, `page: number` y `pageCount: number`;
  - `VehicleRecordsPage` con `id`, `plate`, `recordCount`, `lastRecord: LastRecord | null`, `years: number[]`, `year: number | null`, `matchCount`, `page`, `pageCount` y `records: ServiceRecord[]`;
  - `ServiceSearch` con `page: number`, `terms: string[]` y `year: number | null`, lo que recibe el DAO.
- [X] T007 [P] Tests de `searchHelper` en `server/__tests__/helpers/search.helper.test.ts`, que tienen que fallar antes de T008:
  - **`normalizeSearchText`**: "Cambio de Batería" → "cambio de bateria"; "ÑANDÚ" → "nandu"; "Caño" → "cano"; mayúsculas con tilde y diéresis; un texto sin nada que cambiar queda igual.
  - **`toSearchTerms`**: "  aceite   filtro " → `["aceite", "filtro"]`; tabulaciones y saltos de línea separan igual que el espacio; `""` y `"   "` → `[]`; cada palabra sale normalizada.
  - Los mismos casos que T021 escribe para el client (validación repetida, sin paquete compartido).
  - **Paridad con PostgreSQL** (research R3 y R15), en un `describe` aparte: una sola sentencia con `runSql` de `server/__tests__/__mocks__/db.mock.ts`, `SELECT ${WORK_DONE_SEARCH_SQL} AS normalized FROM unnest($1::text[]) WITH ORDINALITY AS s (work_done, n) ORDER BY n`, con cada punto de código de `SUPPORTED_CODE_POINT_RANGES` y `SUPPORTED_EXTRA_CODE_POINTS` (`server/src/constants/supported_characters.constant.ts`) como un texto propio, más textos de ejemplo ("Cambio de batería", "Caño de escape", "Revisión ÑANDÚ Œuvre Æ ß"). El test comprueba que son 219 caracteres y que cada `normalized` es igual a `searchHelper.normalizeSearchText` del mismo texto.
- [X] T008 `server/src/helpers/search.helper.ts`: `export const searchHelper = { normalizeSearchText, toSearchTerms }`, copia de `normalizeSearchText` y `toSearchTerms` de `client/src/helpers/filterServiceRecords.ts` (NFD, sin `\p{M}`, minúsculas y separado por `/\s+/` sin vacíos). Si la paridad de T007 falla por algún carácter, se corrige `WORK_DONE_SEARCH_SQL`, nunca el helper, porque lo que encuentra la búsqueda tiene que ser igual a v4.

### Server: `GET /api/me?page=N`

- [X] T009 Tests en `server/__tests__/routes/me.route.test.ts` (contracts/api.md, `GET /api/me`), que tienen que fallar antes de T011. Siguen pasando los de v4 (`lastRecord`, desempates, cookie):
  - sin `page`, con 20 vehículos (`seedVehicles`): los 12 primeros en el orden en que se agregaron, `vehicleCount` 20, `page` 1 y `pageCount` 2 (CA1);
  - `?page=2` con 20: los 8 restantes, `page` 2 (CA2);
  - con 12 vehículos, `pageCount` 1; con 13, `pageCount` 2 y la página 2 con 1 (CA3, RN2);
  - RN6: con 11 vehículos y `?page=2`, la página 1 con los 11 y `pageCount` 1; con 20 y `?page=999999`, la página 2;
  - sin vehículos: `vehicleCount` 0, `page` 1, `pageCount` 1 y `vehicles` `[]`;
  - `vehicleCount` es `accounts.vehicle_count`, también cuando la página no muestra todos;
  - la respuesta tiene exactamente las claves `email`, `vehicleCount`, `page`, `pageCount` y `vehicles`, y cada vehículo las de `VehicleSummary`;
  - `400 invalidPayload` con `?page=0`, `?page=-1`, `?page=abc`, `?page=1.5`, `?page=1234567`, `?page=`, `?page=1&page=2` y cualquier otro parámetro (`?pagina=1`, `?q=aceite`);
  - S + 1 sentencias (2) con 0, 12, 13 y 20 vehículos de 100 services (`seedServices`), con y sin `?page=2` (contracts/api.md, "Consultas por endpoint");
  - aislamiento: la página 2 de una cuenta nunca trae vehículos de otra, aunque tengan la misma patente.
- [X] T010 [P] Esquemas en `server/src/schemas/me.schema.ts`: `MeQuery = Type.Object({ page: Type.Optional(Type.String({ pattern: "^[1-9][0-9]{0,5}$" })) }, { additionalProperties: false })` (con `coerceTypes: false` de `server/src/app.ts`, la consulta llega como texto) y `MeSchema` suma `vehicleCount`, `page` y `pageCount` como `Type.Integer()`. La serialización usa el esquema, así que un campo que falte en él no sale.
- [X] T011 `GET /api/me?page=N` en las cuatro capas (contracts/api.md, "Capas del server"):
  - `server/src/routes/me.route.ts`: `app.get<{ Querystring: Static<typeof MeQuery> }>` con `schema.querystring: MeQuery`;
  - `server/src/controllers/me.controller.ts`: `page` es `idHelper.parseId(request.query.page)` o 1 si no vino; el resto como en v4 (renueva la cookie);
  - `server/src/services/vehicle.service.ts`: `getMe(account, page)`; sin filas → `sessionClosed`, como en v3;
  - `server/src/daos/vehicle.dao.ts`: `findMe(accountId, page, executor)` con el SQL de [data-model.md](./data-model.md#página-de-mis-vehículos--get-apimepagen) (`pageCount = máx(1, ⌈vehicle_count / 12⌉)`, `page = mín(pedida, pageCount)`, `LIMIT`/`OFFSET` sobre `vehicles` ordenados por `id`), con `VEHICLES_PAGE_SIZE` como parámetro. Si PostgreSQL no acepta la subconsulta dentro del `OFFSET`, la página se calcula con `row_number()` sobre los vehículos de la cuenta (20 como mucho), como dice data-model.md.

### Server: `POST /api/vehicles/:vehicleId/services/search`

- [X] T012 [P] Tests en `server/__tests__/routes/service_search.route.test.ts` (nuevo; contracts/api.md, `services/search`), con `beforeEach(resetDatabase)`, `seedAccountWithSession` y `send` de `server/__tests__/__mocks__/inject.mock.ts`, que tienen que fallar antes de T014. Los services con datos puntuales se cargan con `runSql`:
  - **Sin services**: `recordCount` 0, `lastRecord` `null`, `years` `[]`, `year` `null`, `matchCount` 0, `page` 1, `pageCount` 1 y `records` `[]`.
  - **Páginas y orden** (RN2, RN3): con 37 services, las páginas 1 a 4 traen 10, 10, 10 y 7, en orden `date DESC, km DESC, id DESC`; dos del mismo día van primero el de más km, y con el mismo día y los mismos km, el de mayor `id`. La página 1 son los 10 más recientes.
  - **FR-007**: `recordCount` 37, `lastRecord` con la fecha (`AAAA-MM-DD`) y los km del más reciente, y `years` de mayor a menor sin repetir. No cambian con la búsqueda, con el año ni con la página.
  - **Búsqueda** (RN13 de v4): con 15 de 37 que dicen "aceite", uno de ellos en la página 4, `{ page: 1, query: "Aceite", year: null }` da `matchCount` 15, `pageCount` 2 y ese service entre los resultados (CA7). "BATERIA" encuentra "Cambio de batería"; "cano" encuentra "Caño de escape"; "filtro aceite" encuentra "Cambio de aceite y filtro" (palabras en cualquier orden); "acei" encuentra partes de palabras; `"   "` es sin búsqueda (`matchCount` igual a `recordCount`); "50%" y "_" se buscan como texto, sin comodines (`strpos`).
  - **Año** (RN14 de v4, research R4): `year: 2019` trae solo los de 2019 y responde `year` 2019; con búsqueda y año juntos, los dos se aplican; un año sin services (2021) responde `year: null` y `page: 1`, y la búsqueda se sigue aplicando, también si se pidió la página 3 (CL10, CL16).
  - **RN6**: `page: 5` con 4 páginas responde la 4; `page: 999999`, la última; con "aceite" y `page: 3`, la 2.
  - **Aislamiento**: los services de otro vehículo de la misma cuenta nunca aparecen (cada "Qué se hizo" termina con la patente de su vehículo y el test lo comprueba); el vehículo de otra cuenta y uno que no existe responden `404 vehicleNotFound` (CL9).
  - **`400 invalidPayload`**: `page` `0`, `-1`, `1.5`, `"1"`, `1000000` y `null`; `query` de 501 caracteres o numérica; `year` `1899`, `10000`, `"2020"` y `2020.5`; falta cualquiera de los tres campos; un campo de más; `:vehicleId` `abc` o `0`. `415 unsupportedMediaType` con `text/plain`. `403 forbiddenOrigin` desde otro origen.
  - **Forma**: la respuesta tiene exactamente las claves de `VehicleRecordsPage` y cada service, las cinco de `ServiceRecord`.
  - **Sentencias** (research R13): S + 1 (2) con 0, 10, 11 y 1.000 services, sin búsqueda, con búsqueda y con año.
  - **FR-015** (research R12): con `jest.spyOn(ServiceRecordDAO, "search").mockRejectedValueOnce(new Error("boom"))` y `query: "zzprivado"`, la respuesta es `500 internal`; ningún argumento de lo que se registró con `request.log.error` contiene "zzprivado" (espiar el `error` del logger: sobre el prototipo de los loggers hijos de `app.log` o con un `onRequest` del test que espíe `request.log.error`, el que funcione con pino) y `activity_log` tiene solo la fila `error`, sin el texto. Una búsqueda que sale bien no escribe en `activity_log`.
- [X] T013 [P] Esquemas en `server/src/schemas/service_record.schema.ts`:
  - `ServiceSearchBody = Type.Object({ page: Type.Integer({ minimum: 1, maximum: MAX_PAGE }), query: Type.String({ maxLength: SEARCH_QUERY_MAX_CHARS }), year: Type.Union([Type.Integer({ minimum: MIN_SEARCH_YEAR, maximum: MAX_SEARCH_YEAR }), Type.Null()]) }, { additionalProperties: false })`;
  - `VehicleRecordsPageSchema` con las claves de `VehicleRecordsPage`, `records: Type.Array(ServiceRecordSchema)` y `lastRecord` como en `VehicleSummarySchema` de `me.schema.ts`.
- [X] T014 `POST /api/vehicles/:vehicleId/services/search` en las cuatro capas:
  - `server/src/routes/service_record.route.ts`: `app.post` con `onRequest: [app.requireSession]`, `params: VehicleParams`, `body: ServiceSearchBody` y `response: { [SUCCESS_STATUS.ok]: VehicleRecordsPageSchema }`;
  - `server/src/controllers/service_record.controller.ts`: `search`, que responde `200` con la página o la falla con `replyHelper.sendFailure`, como los demás;
  - `server/src/services/service_record.service.ts`: `search(account, vehicleId, { page, query, year })` convierte `query` en `terms` con `searchHelper.toSearchTerms` y llama al DAO; `null` → `vehicleNotFound`. `query` no se rechaza por no estar normalizada: no se guarda (data-model.md, "Validación de los pedidos");
  - `server/src/daos/service_record.dao.ts`: `search(vehicleId, accountId, search: ServiceSearch, executor)` con el SQL de [data-model.md](./data-model.md#página-de-services--post-apivehiclesvehicleidservicessearch): las palabras como `$5::text[]` (`'{}'` sin búsqueda), `WORK_DONE_SEARCH_SQL` en lugar de la expresión escrita a mano, `RECORDS_PAGE_SIZE` como parámetro, el año por rango de fechas con `make_date` y una sola sentencia. Sin filas → `null`.

### Server: `GET /api/vehicles/:vehicleId/services/:serviceId`

- [X] T015 [P] Tests en `server/__tests__/routes/service_record.route.test.ts`, en un `describe` nuevo, que tienen que fallar antes de T016 (contracts/api.md, `services/:serviceId`):
  - `200` con las cinco claves de `ServiceRecord` y los valores guardados;
  - `404 vehicleNotFound` con el vehículo de otra cuenta o que no existe;
  - `404 serviceNotFound` con un service de otro vehículo de la misma cuenta o que no existe;
  - `400 invalidPayload` con `:vehicleId` o `:serviceId` `abc`, `0` o mayor que 2^53 − 1;
  - S + 1 sentencias (2) con 100 services.
- [X] T016 `GET /api/vehicles/:vehicleId/services/:serviceId` en las cuatro capas:
  - `server/src/routes/service_record.route.ts`: `app.get` con `params: ServiceParams` y `response: { [SUCCESS_STATUS.ok]: ServiceRecordSchema }`;
  - `ServiceRecordController.get`, `ServiceRecordService.get(account, vehicleId, serviceId)` (`vehicleFound` falso → `vehicleNotFound`; service nulo → `serviceNotFound`);
  - `ServiceRecordDAO.findById(vehicleId, accountId, serviceId, executor)` con el SQL de [data-model.md](./data-model.md#un-service--get-apivehiclesvehicleidservicesserviceid), que distingue vehículo y service en una sentencia, con el patrón de `update`.

### Server: prueba de carga

- [X] T017 [P] `server/load/seed.ts` con el perfil de research R13 y Assumptions de la spec, en la misma transacción y con las mismas sentencias de hoy:
  - en las 500 cuentas de 20 vehículos, el último que se agregó (el de mayor `id` de la cuenta, con la patente que empieza con `TA`) tiene 1.000 services, y los otros 19, 100; las cuentas de 1 vehículo siguen con 1 service: 1.450.500 en total;
  - para los 1.000 services: fechas de a 3 días desde el 01/01/2018 y kilómetros de a 150 (sin fechas futuras y dentro del `CHECK` de 2.000.000 km); uno de cada cinco "Qué se hizo" empieza con "Cambio de aceite"; todos siguen terminando con la patente;
  - sigue sin insertar en `vehicles` sin subir `vehicle_count` en la misma sentencia.
- [X] T018 [P] `server/load/load-test.js` (contracts/api.md, "Prueba de 1.000 dueños"), con la misma forma de etiquetas, umbrales y chequeos que ya usa el script:
  - **acciones nuevas**, cada una con su umbral `p(95)<1000`: `listPage` (`GET /api/me?page=2`), `vehiclePage` (página 1 del vehículo de 1.000 services, el último de la página 2), `nextPage` (dos veces la página siguiente), `search` ("aceite") y `year` (un año con services); solo en las cuentas de 20 vehículos;
  - **cambia**: `vehicle` pasa a ser `POST …/services/search` con `{ page: 1, query: "", year: null }`, con `Origin` y `Content-Type: application/json`; `create`, `edit` y `delete` suman la página al día que pide el client después (RN5), medidos juntos en un `Trend` propio con el mismo umbral;
  - **chequeos**: lo de cada respuesta es del dueño; cada página trae como máximo 12 vehículos o 10 services, en el orden de RN3; cada service termina con la patente de su vehículo; el vehículo de 1.000 services responde `pageCount` 100;
  - la libreta se sigue pidiendo de un vehículo de 100 services con `GET /api/vehicles/:vehicleId`.

### Client: base

- [X] T019 [P] Textos y constantes (contracts/ui.md, "Textos"):
  1. Primero `client/__tests__/constants/texts.test.ts`, que tiene que fallar: `texts.previousPage` es "Anterior", `texts.nextPage` es "Siguiente" y `texts.pageStatus("1", "1.000")` es "Página 1 de 1.000".
  2. Después `client/src/constants/texts.ts` (`previousPage`, `nextPage` y `pageStatus: (page: string, pageCount: string) => \`Página ${page} de ${pageCount}\``, que recibe los números ya formateados con `groupThousands`) y `client/src/constants/vars.ts` (`SEARCH_DEBOUNCE_MS = 300` y `SEARCH_QUERY_MAX_CHARS = 500`).
- [X] T020 [P] Tipos y datos de prueba del client (data-model.md):
  - `client/src/types/app.ts`: `VehicleList` (`vehicleCount`, `page`, `pageCount`, `vehicles: VehicleSummary[]`), `Me extends VehicleList` con `email`, `RecordsView` (`page`, `query`, `year: number | null`) y `VehicleRecordsPage` (los campos de T006);
  - `client/src/types/states.ts`: `ListStatus = "loading" | "ready" | "error"`; `client/src/pages/MyVehiclesPage/MyVehiclesPage.tsx` importa este tipo en lugar del suyo;
  - `client/src/types/props.ts`: `PaginatorProps` (`page`, `pageCount`, `busy`, `onPrevious`, `onNext`) y `PagedListProps` (`page`, `pageCount`, `busy`, `onPageChange: (page: number) => void`, `contentRef?: React.RefObject<HTMLDivElement | null> | undefined` y `children`);
  - `client/__tests__/__mocks__/vehicle.mock.ts`: `createMockMe` suma `vehicleCount` (la cantidad de vehículos que recibe), `page` 1 y `pageCount` (`máx(1, ⌈cantidad / 12⌉)`); `createMockRecordsPage(records?, overrides?)` arma una `VehicleRecordsPage` coherente (por defecto con los services de `createMockVehicle()` en el orden de RN3, `recordCount`, `lastRecord`, `years`, `matchCount` y `pageCount` calculados, `page` 1 y `year` `null`).
- [X] T021 [P] Helper `searchTerms` (data-model.md, "Búsqueda: de lo escrito a las palabras"):
  1. Primero `client/__tests__/helpers/searchTerms.test.ts`, con los casos de `normalizeSearchText` y `toSearchTerms` de `client/__tests__/helpers/filterServiceRecords.test.ts` y los mismos de T007, que tiene que fallar.
  2. Después `client/src/helpers/searchTerms.ts`: `export const searchTerms = { normalizeSearchText, toSearchTerms }`, con el mismo código de `filterServiceRecords.ts`. `filterServiceRecords.ts` queda hasta que `VehiclePage` deja de usarlo (T044).
- [X] T022 [P] Variables nuevas en `client/src/styles/global.css` (contracts/ui.md, "Sistema visual"), junto a las demás distancias por uso y sin cambiar en los cortes: `--paginator-gap: var(--space-4)` (24 px, de la lista al paginador) y `--paginator-row-gap: var(--space-2)` (8 px, entre las dos filas del celular).
- [X] T023 [P] `scrollIntoView` de prueba en `client/__tests__/jest.setup.ts`, como los de `HTMLDialogElement`: `Element.prototype.scrollIntoView = function scrollIntoView(): void { return undefined; }`. No es un `jest.fn`, porque `resetMocks: true` de `client/jest.config.js` le borraría la implementación; los tests lo espían con `jest.spyOn`.

**Checkpoint**: la API nueva responde y está probada, los dos paquetes pasan lint, type-check y tests, y la app de v4 sigue funcionando en el navegador (con más de 12 vehículos se ven los 12 primeros).

---

## Fase 3: Componentes (también bloquea a las historias)

**Propósito**: `Paginator` y `PagedList`, comunes a las dos listas (fase 3 del plan; research R8 y R9; contracts/ui.md, "Componentes"). No llevan etiqueta de historia porque los usan US1, US2, US3 y US5.

- [X] T024 [P] Tests de `Paginator` en `client/__tests__/components/Paginator.test.tsx`, que tienen que fallar antes de T026:
  - con `pageCount` 1 no dibuja nada (FR-003, CL1–CL3);
  - en la página 1 de 4: "Página 1 de 4" y "Siguiente" (`id="paginator-next"`), sin "Anterior"; en la 4 de 4: "Anterior" (`id="paginator-previous"`), sin "Siguiente"; en la 2 de 4, los dos (RN1);
  - las tres celdas (`paginator__previous`, `paginator__status`, `paginator__next`) existen siempre que hay paginador, aunque un botón falte, así el otro no cambia de lado;
  - "Página 1 de 1.000" con punto de miles (CL11);
  - el texto va en un `<p class="paginator__status" aria-live="polite" aria-atomic="true">`;
  - tocar cada botón llama una vez a `onPrevious` u `onNext`;
  - con `busy`, los dos llevan `aria-disabled="true"`, mantienen su texto y tocarlos no llama a nada (RN7);
  - jest-axe en las páginas 1, del medio y última, y con `busy`.
- [X] T025 [P] Tests de `PagedList` en `client/__tests__/components/PagedList.test.tsx`, que tienen que fallar antes de T027:
  - dibuja `children` dentro de `<div class="paged-list__content" tabindex="-1">` y el `Paginator` debajo; con `pageCount` 1, solo el contenido;
  - `aria-busy="true"` mientras `busy`, y no mientras no;
  - el `div` del contenido es el mismo nodo cuando cambian los `children` (de la lista a las tarjetas grises y de vuelta), así el foco no se pierde;
  - al tocar "Siguiente", con el principio del contenido arriba de lo que se ve (`top` negativo en `getBoundingClientRect`), llama a `scrollIntoView({ block: "start" })` sin `behavior: "smooth"`; con el principio abajo de lo que se ve (`top` mayor que `window.innerHeight`), también; con el principio a la vista, no lo llama (RN7, CA15);
  - después pasa el foco al contenido con `focus({ preventScroll: true })` y llama a `onPageChange(page + 1)`; "Anterior" llama a `onPageChange(page - 1)` (CA19);
  - con `busy`, tocar los botones no desplaza, no mueve el foco ni llama a `onPageChange`;
  - `contentRef`, si llega, apunta al `div` del contenido;
  - jest-axe con cada cosa adentro: una lista, `SkeletonList`, `StateCard` de error y el estado vacío.
- [X] T026 `client/src/components/Paginator/Paginator.tsx` y `Paginator.css` (contracts/ui.md, "Paginator"):
  - "Anterior" y "Siguiente" son `Action variant="secondary"` sin ícono, con `ariaDisabled={busy}` (`Action` ya no responde al clic con `ariaDisabled`);
  - el texto es `texts.pageStatus(groupThousands(page), groupThousands(pageCount))`;
  - CSS: grilla con áreas; en el celular, `grid-template-areas: "status status" "previous next"` con `row-gap: var(--paginator-row-gap)`, el texto centrado, "Anterior" con `justify-self: start` y "Siguiente" con `justify-self: end`, cada uno con el ancho de su texto; desde `@media (min-width: 40em)`, `"previous status next"` con columnas `1fr auto 1fr`; el texto con `font-size: var(--font-size-sm)`, `color: var(--color-ink-muted)` y `font-variant-numeric: tabular-nums`; todas las celdas con `min-width: 0`, así con la letra al 200 % el texto de un botón pasa a dos renglones y nada se desplaza de costado (CL12). Sin valores sueltos.
- [X] T027 `client/src/components/PagedList/PagedList.tsx` y `PagedList.css` (contracts/ui.md, "PagedList"; depende de T026):
  - un `div.paged-list` con `display: grid` y `gap: var(--paginator-gap)`, el contenido y el `Paginator`;
  - usa `contentRef` si llega, o un ref propio;
  - al tocar un botón, si no está `busy`: (1) si `getBoundingClientRect().top` del contenido es negativo o mayor que `window.innerHeight`, `scrollIntoView({ block: "start" })`; (2) `focus({ preventScroll: true })`; (3) `onPageChange`;
  - el foco del contenido se ve como el del `<h1 tabIndex={-1}>` de las pantallas (regla `[tabindex="-1"]:focus` de `global.css`).

**Checkpoint**: los dos componentes pasan sus tests y jest-axe; ninguna pantalla los usa todavía.

---

## Fase 4: User Stories 1 y 2 — Ver los services de a páginas y buscar en todas (Priority: P1) 🎯 MVP

**Goal**: la pantalla de un vehículo muestra 10 services por página, con el paginador, los valores de FR-007 de todos los services y la búsqueda y el filtro buscando en el server (fase 4 del plan). Incluye la ventana de editar que pide su service (CL13) y la página al día después de guardar o eliminar (ver "Decisiones de esta lista").

**Independent Test**: US1 — en un vehículo con 37 services y en otro con 1.000, entrar a su pantalla y recorrer las páginas con "Siguiente" y "Anterior", con el mouse, solo con el teclado y con el lector de pantalla, en el celular y en la computadora. US2 — en esos vehículos, buscar palabras que aparezcan en la última página, elegir años que solo tengan services viejos, combinar los dos y recorrer las páginas de los resultados.

### Tests para User Stories 1 y 2

> Se escriben primero y tienen que fallar antes de implementar.

- [X] T028 [P] [US1] Tests en `client/__tests__/services/vehicleService.test.ts`: `searchRecords(42, { page: 2, query: "aceite", year: 2019 })` llama a `ApiService.request("POST", "/vehicles/42/services/search", { page: 2, query: "aceite", year: 2019 })`; `getRecord(42, 7)` llama a `ApiService.request("GET", "/vehicles/42/services/7")`. La búsqueda nunca va en la dirección (FR-015).
- [X] T029 [P] [US1] Tests de la lista de services en `client/__tests__/contexts/GuanteraProvider.test.tsx` (data-model.md, "GuanteraProvider" y "Lista de services: qué pasa con cada evento"):
  - `openVehicle(42)` pide `searchRecords(42, { page: 1, query: "", year: null })` y deja `vehicle` con la respuesta, `recordsQuery` `""` y `recordsStatus` `ready`; con `vehicle` ya en 42 (recién agregado), no pide nada;
  - `changeRecordsPage(2)` usa `recordsQuery` y `vehicle.year` de lo que se ve; mientras espera, `recordsStatus` es `loading` y `vehicle` no cambia; cuando llega, `ready` y la página nueva;
  - `searchRecords("aceite", 2019)` pide la página 1; `recordsQuery` pasa a "aceite" recién cuando llega la respuesta;
  - **respuestas viejas** (research R6): dos búsquedas seguidas en las que la primera llega después de la segunda: la primera se descarta, devuelve `{ ok: true }` y la pantalla queda con la segunda; después de `enterMyVehicles`, una respuesta que llega tarde no vuelve a llenar `vehicle`;
  - sin conexión: `recordsStatus` `error`, `vehicle` igual y `{ ok: false, reason: "network" }`; `vehicleNotFound`: `{ ok: false, reason: "vehicleNotFound" }` y `recordsStatus` vuelve a `ready`; `sessionClosed`: cierra la sesión, como v4;
  - `retryRecords()` repite la última vista pedida, también si falló;
  - `getRecord(7)` devuelve `{ ok: true, record }`, o la falla con `serviceNotFound`, `vehicleNotFound` o `network`;
  - `addRecord`, `updateRecord` y `deleteRecord` (research R7): después del cambio piden la vista que se ve (`vehicle.page`, `recordsQuery`, `vehicle.year`), no la última pedida, sin pasar `recordsStatus` a `loading`, y devuelven `{ ok: true }` recién cuando llega la página (con `deferred()`), con `vehicle` ya reemplazado; si el cambio falla, no piden la página:
    - con 31 services, en la página 4 se elimina el único service y llega la página 3; después se agrega uno y se pide la página 3, no la 4 (RN5, RN6);
    - con 2019 elegido, al eliminar su último service llega `year: null`; editar otro después pide `year: null`, no 2019 (CL10);
  - `addVehicle` deja `vehicle` como una página vacía (`recordCount` 0, `lastRecord` `null`, `years` `[]`, `year` `null`, `matchCount` 0, `page` 1, `pageCount` 1, `records` `[]`);
  - `updatePlate` cambia solo `vehicle.plate`;
  - `fetchLatest` sigue pidiendo `GET /vehicles/:vehicleId`; si llega sin services, `vehicle` pasa a la página vacía con ese id y esa patente (R13 de v4); si no, `vehicle` no cambia.
- [X] T030 [P] [US1] Tests en `client/__tests__/router/VehicleRoute.test.tsx`: al entrar a `#/vehiculos/42`, `openVehicle` pide la página 1 sin búsqueda ni año, y mientras espera se ve `VehicleScreenSkeleton`; los finales de v4 (no encontrado, sin conexión con Reintentar) siguen igual.
- [X] T031 [P] [US1] Tests de las páginas en `client/__tests__/pages/VehiclePage.test.tsx`, con `createMockRecordsPage`:
  - con 37 services, 10 tarjetas en el orden en que llegan, "Página 1 de 4" y "Siguiente", sin "Anterior" (CA5); en la última página, "Anterior" y no "Siguiente";
  - "Siguiente" pide la página 2 con la búsqueda y el año que se ven; mientras espera, la lista muestra `SkeletonList` con "Cargando…" y quedan como estaban la patente, "37 services", el "Último", los botones, la búsqueda, el filtro, el contador y "Página 1 de 4"; los dos botones con `aria-disabled`, y un segundo toque no pide otra página (CA16, CA17); cuando llega, la página 2 y "Página 2 de 4";
  - al tocar "Siguiente", el foco pasa a `paged-list__content` (CA19);
  - con 10 services no hay paginador; con 11, "Página 1 de 2" y la página 2 con 1 (CA6, CL1);
  - la cantidad, el "Último" y el texto de la confirmación para eliminar el vehículo salen de `recordCount` y `lastRecord`, no de los services de la página: en la página 4, con 7 services, se ve "37 services" y "También se borran sus 37 services. …" (CA12, FR-007);
  - "Descargar libreta" en la página 2 usa `fetchLatest`, arma la libreta con todos los services y la pantalla sigue en la página 2 sin pedir otra (CA13, FR-008, RN4);
  - jest-axe en las páginas 1, del medio y última, y mientras carga.
- [X] T032 [P] [US1] Tests en `client/__tests__/router/GuanteraRouter.test.tsx`, con `renderApp`:
  - en la página 3, abrir y cerrar "Corregir patente", y abrir la confirmación para eliminar un service y tocar "Cancelar", no piden otra página y siguen en la página 3 (escenario 8, RN4);
  - cambiar de página no cambia la dirección ni agrega entradas al historial (RN4, CL8);
  - en la página 3 a la que se llegó desde "Mis vehículos", Atrás muestra "Mis vehículos", y volver a entrar pide la página 1 (escenario 10);
  - volver a montar la app (actualizar) en la dirección del vehículo pide la página 1 (CA11);
  - actualizar con `#/vehiculos/42/services/7/editar` abierto, con el service 7 fuera de la página 1, abre la ventana con sus datos (pedidos con `getRecord`) y debajo se ve la página 1 (CL13).
- [X] T033 [P] [US1] Tests de CL13 en `client/__tests__/pages/ServiceRecordFormPage.test.tsx` (research R11; contracts/ui.md, "Ventanas"):
  - si el service está en `vehicle.records`, no pide nada y la ventana se abre con sus datos, como en v4;
  - si no está, pide `GET /vehicles/:vehicleId/services/:id`; mientras espera, no hay ventana; cuando llega, la ventana con Fecha, Kilometraje, Qué se hizo y Costo formateados y el foco en Fecha;
  - `serviceNotFound`: la ventana con "Página no encontrada" (v4);
  - `vehicleNotFound`: "Mis vehículos" con `vehicleDeletedElsewhere`;
  - sin conexión: la ventana con `StateCard` "No se pudo cargar.", "Revisá tu conexión." y Reintentar (`id="record-retry"`); Reintentar vuelve a pedir, con el botón en "Cargando…" y `aria-disabled` mientras espera, y si llega, la ventana con los datos;
  - jest-axe en los cinco estados.
- [X] T034 [P] [US2] Tests en `client/__tests__/components/ServiceRecordFilters.test.tsx` (contracts/ui.md, "Cambian"): `years` es `number[]` y cada opción tiene `value` `String(year)`; el contador recibe `shown` y `total` (lo que llega como `matchCount` y `recordCount`) y dice "Mostrando 15 de 37 services"; la búsqueda tiene `maxLength` 500. Lo demás, como en v4.
- [X] T035 [US2] Tests de la búsqueda en `client/__tests__/pages/VehiclePage.test.tsx` (después de T031, mismo archivo; research R10), con temporizadores falsos:
  - escribir "aceite" letra por letra no pide nada hasta 300 ms después de la última letra, y después pide una sola vez `{ page: 1, query: "aceite", year: null }`; el foco sigue en la búsqueda y `scrollIntoView` no se llama (CL15, RN7);
  - un espacio de más después no pide nada (mismas palabras); volver, dentro de la pausa, a las palabras de la última búsqueda pedida tampoco;
  - buscar "aceite", tocar "Limpiar filtros" y volver a escribir "aceite" pide otra vez `{ page: 1, query: "aceite", year: null }`; con "ace" escrito, elegir un año y después agregar un espacio no hace un segundo pedido;
  - borrar la búsqueda mientras todavía no llegó la de "ace" pide `""`, así la respuesta de "ace" se descarta;
  - elegir un año pide enseguida la página 1 con lo escrito y el año como número, y cancela la pausa pendiente (un solo pedido);
  - "Limpiar filtros" pide enseguida `{ page: 1, query: "", year: null }`, cancela la pausa y pasa el foco a la búsqueda;
  - desde la página 3, buscar pide la página 1 (CA8);
  - con la respuesta, "Mostrando 15 de 37 services" y "Página 1 de 2" (CA7); si los resultados entran en una página, no hay paginador (CL2);
  - las opciones del filtro son `vehicle.years`: 2019 está aunque sus services estén en la última página (escenario 4);
  - si se pidió 2019 y la respuesta trae `year: null`, el filtro muestra "Todos los años" (CL10, CL16);
  - `matchCount` 0 con búsqueda o año: "Sin resultados" con "Limpiar filtros";
  - mientras llegan los resultados, tarjetas grises en la lista y el filtro y el contador como estaban;
  - si la pantalla se desmonta con una pausa pendiente, no pide nada;
  - jest-axe con resultados.

### Implementación de User Stories 1 y 2

- [X] T036 [US1] `client/src/services/vehicleService.ts`: `searchRecords(vehicleId, view: RecordsView): Promise<ApiResult<VehicleRecordsPage>>` con `POST /vehicles/:vehicleId/services/search` y `view` como cuerpo, y `getRecord(vehicleId, id): Promise<ApiResult<ServiceRecord>>` con `GET /vehicles/:vehicleId/services/:id`. `getVehicle` queda para la libreta.
- [X] T037 [US1] `client/src/types/contexts.ts`: `GuanteraContext.vehicle` pasa a `VehicleRecordsPage | null`; suma `recordsQuery: string`, `recordsStatus: ListStatus`, `changeRecordsPage(page: number): Promise<OpenResult>`, `searchRecords(query: string, year: number | null): Promise<OpenResult>`, `retryRecords(): Promise<OpenResult>` y `getRecord(id: number): Promise<RecordResult>`, con `RecordResult = { ok: true; record: ServiceRecord } | { ok: false; reason: "network" | "sessionClosed" | "vehicleNotFound" | "serviceNotFound" }`. `LatestResult` sigue con `Vehicle`.
- [X] T038 [US1] `client/src/contexts/GuanteraContext/GuanteraProvider.tsx` (research R6 y R7; data-model.md, "GuanteraProvider"):
  - estado: `vehicle` como `VehicleRecordsPage`, `recordsQuery` (`""`) y `recordsStatus` (`ready`); refs: la última vista pedida (`RecordsView`) y el número de pedido;
  - una función interna que pide una vista: sube el número, guarda la vista, pasa a `loading` solo si se le pide, y cuando llega la respuesta la descarta si el número ya no es el último (`{ ok: true }` sin cambiar nada); si sale bien, `vehicle`, `recordsQuery` y `ready`; sin conexión, `error` (solo si había pasado a `loading`); con otra falla, vuelve a `ready` y devuelve la razón (`toReadFailure` de `fail`);
  - `openVehicle` (página 1, sin `loading`, con `openingRef` como en v4), `changeRecordsPage`, `searchRecords` y `retryRecords` (con `loading`) y `getRecord`;
  - `addRecord`, `updateRecord` y `deleteRecord`: el cambio y, si sale bien, la vista que se ve (`{ page: vehicle.page, query: recordsQuery, year: vehicle.year }`) sin `loading`; la última vista pedida queda solo para `retryRecords`; devuelven `{ ok: true }` cuando llegó la página, o la razón si la página falla; se borran `updateVehicle` y `removeRecord`, que corregían la lista en el client;
  - `addVehicle` deja la página vacía y reinicia la vista y `recordsQuery`; `updatePlate` cambia solo `vehicle.plate`; `fetchLatest`, como dice T029;
  - `enterMyVehicles`, `endSession` y `reload` suben el número de pedido, así una respuesta que llega tarde se descarta.
- [X] T039 [US1] `client/src/router/VehicleRoute.tsx`: sigue llamando a `openVehicle(vehicleId)`, que ahora trae la página 1 (contracts/ui.md, "Rutas"); `VehiclePage` sigue con `key={vehicleId}`. La patente del esqueleto sigue saliendo de `vehicles` hasta la Fase 5.
- [X] T040 [US2] `client/src/components/ServiceRecordFilters/ServiceRecordFilters.tsx` y `client/src/types/props.ts` (`ServiceRecordFiltersProps.years: readonly number[]`): opciones con `value={String(year)}`, la búsqueda con `maxLength={SEARCH_QUERY_MAX_CHARS}`; `shown` y `total` sin cambiar de nombre. `VehiclePage` no compila hasta T041.
- [X] T041 [US1] `client/src/pages/VehiclePage/VehiclePage.tsx` y `VehiclePage.css`, la lista de a páginas (contracts/ui.md, "Pantalla del vehículo"):
  - lee `vehicle`, `recordsQuery`, `recordsStatus` y `changeRecordsPage` del contexto; se borran `sortedRecords`, `searchTexts` y el filtrado en el client;
  - la cantidad es `formatRecordCount(vehicle.recordCount)`, el "Último" es `formatLastRecord(vehicle.lastRecord)` si no es `null`, "Agregar service", "Descargar libreta" y los filtros aparecen si `recordCount` es mayor que 0, y la confirmación usa `formatDeleteVehicleText(vehicle.recordCount)` (FR-007);
  - `ServiceRecordFilters` recibe `years={vehicle.years}`, `shown={vehicle.matchCount}`, `total={vehicle.recordCount}` y `filtering` cuando `searchTerms.toSearchTerms(recordsQuery)` tiene palabras o `vehicle.year` no es `null`;
  - la zona de la lista va dentro de `PagedList` con `page={vehicle.page}`, `pageCount={vehicle.pageCount}`, `busy={recordsStatus === "loading"}` y `onPageChange` que llama a `changeRecordsPage`; adentro: `SkeletonList variant="service"` mientras `loading`; "Sin services" con "Agregar service" si `recordCount` es 0; "Sin resultados" con "Limpiar filtros" si hay búsqueda o año y `matchCount` es 0; si no, los `ServiceRecordItem` de `vehicle.records` en el orden en que llegan;
  - `ScreenAlert`, `saveError`, la libreta, las confirmaciones, el foco en el `<h1>` y `<Outlet key={pathname} />`, como en v4;
  - `client/src/helpers/sortServiceRecords.ts` pierde `sortServiceRecordsForList` (ordena el server), y `client/__tests__/helpers/sortServiceRecords.test.ts` sus tests; queda `sortServiceRecordsForLogbook`.
- [X] T042 [US2] `client/src/pages/VehiclePage/VehiclePage.tsx`, la búsqueda y el filtro en el server (research R10; contracts/ui.md, "Búsqueda y filtro"):
  - `query` y `year` (texto del `<select>`) siguen siendo estado de la pantalla;
  - escribir cambia `query` y reinicia una pausa de `SEARCH_DEBOUNCE_MS`; al terminar, si las palabras (`searchTerms.toSearchTerms(query).join(" ")`) son distintas de las de la última búsqueda que pidió la pantalla (un ref, que arranca en las de `recordsQuery`), llama a `searchRecords(query, año)` y actualiza el ref;
  - elegir un año cancela la pausa, llama enseguida y guarda en el ref las palabras de lo escrito; "Limpiar filtros" vacía los dos, cancela la pausa, llama enseguida con `""` y `null`, deja el ref vacío y pasa el foco a la búsqueda;
  - cuando llega una página nueva (otro objeto `vehicle`), el `<select>` toma `vehicle.year` (`""` si es `null`), con el patrón de ajustar el estado durante el render que ya usa v4, no con un efecto (CL10, CL16);
  - la pausa se cancela al desmontar.
- [X] T043 [US1] `client/src/pages/ServiceRecordFormPage/ServiceRecordFormPage.tsx` (research R11): en modo `edit`, si `vehicle.records` no tiene el service de `:id` (con `parseRouteId`; un id inválido va directo a "Página no encontrada"), lo pide con `getRecord`:
  - mientras espera, no dibuja nada;
  - si llega, la ventana con `toFormValues(record)` y el foco en Fecha;
  - `serviceNotFound`: la ventana con "Página no encontrada", como hoy;
  - `vehicleNotFound`: `showAlert("vehicleDeletedElsewhere", "/")` y `navigate("/", { replace: true })`;
  - sin conexión: la ventana con `StateCard` (`WifiOff`, `texts.loadErrorTitle`, `texts.loadErrorText`) y Reintentar (`id="record-retry"`, `pending` con `pendingLabel={texts.loading}` mientras vuelve a pedir).
- [X] T044 [US2] Borrar `client/src/helpers/filterServiceRecords.ts` y `client/__tests__/helpers/filterServiceRecords.test.ts`, que ya no usa nadie (contracts/ui.md, "Se borran"). `grep -rn "filterServiceRecords\|sortServiceRecordsForList" client/src client/__tests__` no encuentra nada.

**Checkpoint**: MVP de v5. La pantalla de un vehículo pagina de a 10, busca y filtra en el server con la pausa, y guarda, edita y elimina con la página al día. "Mis vehículos" sigue sin paginador.

---

## Fase 5: User Story 3 — Ver los vehículos de a páginas (Priority: P2)

**Goal**: "Mis vehículos" de a 12, con el mismo paginador, el botón que no se va al cambiar de página y el máximo de 20 con el total de la cuenta (fase 5 del plan).

**Independent Test**: con cuentas de 12, 13 y 20 vehículos, recorrer "Mis vehículos", entrar a un vehículo de la página 2 y volver, agregar el vehículo 13 y eliminar uno desde su pantalla.

### Tests para User Story 3

- [X] T045 [P] [US3] Tests en `client/__tests__/services/vehicleService.test.ts`: `getMe()` llama a `GET /me` y `getMe(2)` a `GET /me?page=2`.
- [X] T046 [P] [US3] Tests de la lista de vehículos en `client/__tests__/contexts/GuanteraProvider.test.tsx`:
  - `reload` y `enterMyVehicles` dejan `vehicleList` (`vehicleCount`, `page`, `pageCount`, `vehicles`) con la página 1; `enterMyVehicles` sigue usando la lista del arranque (`freshList`) sin pedir otra vez;
  - `showVehiclesPage(2)` pide `getMe(2)` y reemplaza `vehicleList`; sin conexión devuelve `{ ok: false, reason: "network" }` y `vehicleList` no cambia;
  - una respuesta de `showVehiclesPage` que llega después de otro pedido de la lista (otra página o `enterMyVehicles`) se descarta;
  - `endSession` deja `vehicleList` vacía.
- [X] T047 [P] [US3] Tests en `client/__tests__/pages/MyVehiclesPage.test.tsx` (contracts/ui.md, "Mis vehículos"):
  - con 20 vehículos, los 12 de la página 1 y "Página 1 de 2", con "Siguiente" y sin "Anterior" (CA1); "Siguiente" pide la página 2 y muestra los 8 con "Página 2 de 2" (CA2);
  - con 12 o menos, sin paginador (CA3);
  - la primera vez, mientras carga, tarjetas grises sin "Agregar vehículo" (v4); al cambiar de página, el título, "Agregar vehículo" y el paginador quedan como estaban, con tarjetas grises solo en la lista y los botones con `aria-disabled`;
  - el foco pasa a `paged-list__content` al tocar "Siguiente";
  - con `vehicleCount` 20, en la página 1 (que muestra 12), "Agregar vehículo" muestra "Llegaste al máximo de 20 vehículos." y no abre la ventana (escenario 8);
  - si la página 2 no llega, "No se pudo cargar." con Reintentar (`my-vehicles-retry`) en la lista, el paginador sigue en "Página 1 de 2" con los botones que vuelven a responder, y Reintentar pide otra vez la página 2 y pasa el foco a `paged-list__content` (RN7);
  - jest-axe en las páginas 1 y 2, mientras carga y con el error.
- [X] T048 [P] [US3] Test en `client/__tests__/pages/AddVehiclePage.test.tsx`: con `vehicleCount` 20 y solo 12 vehículos en `vehicleList.vehicles`, la ventana se trata como llena, igual que en v4 con 20 (Assumptions de la spec).
- [X] T049 [P] [US3] Test en `client/__tests__/router/VehicleRoute.test.tsx`: la patente del esqueleto sale de `vehicleList.vehicles`; si el vehículo no está en la página que se tiene (por ejemplo, es de la página 2 después de actualizar), el esqueleto va sin patente (CL23 de v4).
- [X] T050 [P] [US3] Tests en `client/__tests__/router/GuanteraRouter.test.tsx`:
  - con 12 vehículos, agregar el 13 abre su pantalla con "Vehículo agregado."; "← Mis vehículos" pide la página 1 y se ve "Página 1 de 2" (CA4, RN5);
  - en la página 2, entrar a un vehículo y volver con "← Mis vehículos" muestra la página 1 (escenario 6);
  - en la página 2, entrar a un vehículo y eliminarlo muestra la página 1 con "Vehículo eliminado." (escenario 7);
  - con 13 vehículos, en la página 2, abrir y cerrar "Agregar vehículo", y abrir "Eliminar tu cuenta" y cerrarla sin eliminar, no piden otra página y siguen en la página 2 (RN4);
  - el paginador de las dos pantallas tiene las mismas clases, ids y textos (CA14).

### Implementación de User Story 3

- [X] T051 [US3] `client/src/services/vehicleService.ts`: `getMe(page?: number)`, con `/me` sin `page` y `/me?page=N` con `page`.
- [X] T052 [US3] `client/src/types/contexts.ts` y `client/src/contexts/GuanteraContext/GuanteraProvider.tsx`: `vehicles` pasa a `vehicleList: VehicleList` (vacía: `vehicleCount` 0, `page` 1, `pageCount` 1, `vehicles` `[]`); `reload` y `enterMyVehicles` la llenan con la página 1; suma `showVehiclesPage(page: number): Promise<ListResult>` con su propio número de pedido, que también suben `enterMyVehicles` y `endSession`.
- [X] T053 [US3] `client/src/pages/MyVehiclesPage/MyVehiclesPage.tsx` y `MyVehiclesPage.css` (contracts/ui.md, "Mis vehículos"; data-model.md, "Mis vehículos"):
  - el estado `ListStatus`, un indicador de que la lista ya llegó una vez y un ref con la página pedida por última vez;
  - "Agregar vehículo" aparece si `vehicleList.vehicleCount` es mayor que 0 y la lista ya llegó una vez, y no se va al cambiar de página ni con el error de una página; `handleAdd` compara `vehicleCount` con `MAX_VEHICLES`;
  - la lista va dentro de `PagedList` con `vehicleList.page`, `vehicleList.pageCount`, `busy` mientras carga y un `contentRef`; adentro, las tarjetas grises, "No se pudo cargar." con Reintentar, "Sin vehículos" o los `VehicleCard`;
  - cambiar de página: `loading` y `showVehiclesPage(page)`; Reintentar pasa el foco al contenido y pide la página pedida por última vez (la primera vez, `enterMyVehicles`, como hoy);
  - los estilos de la lista de tarjetas siguen en la clase de la lista, dentro de `PagedList`. Sin valores sueltos.
- [X] T054 [P] [US3] `client/src/pages/AddVehiclePage/AddVehiclePage.tsx`: `full` sale de `vehicleList.vehicleCount >= MAX_VEHICLES` (ver "Decisiones de esta lista").
- [X] T055 [P] [US3] `client/src/router/VehicleRoute.tsx`: la patente conocida sale de `vehicleList.vehicles`.

**Checkpoint**: las dos listas paginan con el mismo paginador. US1, US2 y US3 se pueden probar por separado.

---

## Fase 6: User Story 4 — Agregar, editar y eliminar sin perder la página (Priority: P2)

**Goal**: después de cada cambio en un service se sigue en la misma página, con la lista al día y el aviso, y la ventana espera la página (fase 6 del plan). La base (la página al día en el provider) ya está desde T038.

**Independent Test**: en un vehículo con 37 services, agregar, editar y eliminar services desde las páginas 1, 3 y 4, con fechas que los dejen en la misma página o los lleven a otra, con y sin búsqueda.

### Tests para User Story 4

- [X] T056 [P] [US4] Tests en `client/__tests__/contexts/GuanteraProvider.test.tsx` (research R7):
  - `updateRecord` con `serviceNotFound` pide la vista que se ve antes de devolver `{ ok: false, reason: "serviceNotFound" }`, así la lista ya no lo muestra;
  - si el cambio sale bien pero la página no llega por falta de conexión, devuelve `{ ok: false, reason: "network" }` y la pantalla queda como estaba; con `vehicleNotFound` en la página, `{ ok: false, reason: "vehicleNotFound" }`;
  - un guardado mientras llega una búsqueda: solo la respuesta más nueva cambia la pantalla.
- [X] T057 [P] [US4] Tests en `client/__tests__/pages/ServiceRecordFormPage.test.tsx` (verificación de T038):
  - con la página al día todavía sin llegar (`deferred()` de `searchRecords`), el botón sigue en "Guardando…", la ventana abierta y sin aviso; cuando llega, la ventana se cierra y aparece "Service guardado." o "Service actualizado." (escenario 9, CL17);
  - si la página no llega, "No se pudo guardar. Revisá tu conexión e intentá de nuevo." con lo escrito y sin aviso;
  - con `serviceNotFound`, "Este service fue eliminado desde otro dispositivo." y la lista ya sin ese service.
- [X] T058 [P] [US4] Tests en `client/__tests__/pages/VehiclePage.test.tsx`, con respuestas armadas como las devolvería el server:
  - en la página 1, agregar un service con la fecha de hoy muestra "Service guardado." y el service arriba de todo (escenario 1); en la página 3, editar un service sin cambiar la fecha deja la página 3 con el service cambiado en su lugar y "Service actualizado." (escenario 3, CA9);
  - eliminar un service: "Eliminando…" hasta que llega la página, sin tarjetas grises en la lista, y después "Service eliminado." con la página nueva (escenarios 5 y 9);
  - en la última página con un solo service, eliminarlo muestra la página anterior, que trae la respuesta (escenario 6, RN6);
  - con 11 services, eliminar uno quita el paginador (escenario 7, CL3);
  - editar un service que se va de la página: deja de verse y aparece "Service actualizado." (escenario 4, CL7); con "aceite" en la página 2 de 2 y un solo service que deja de decir "aceite", se ve la página 1 de los resultados (escenario 8);
  - al cerrarse la ventana o la confirmación, el foco va al botón que la abrió o, si ya no está en la página, al `<h1>` (v4).
- [X] T059 [P] [US4] Tests en `server/__tests__/routes/service_search.route.test.ts` (verificación de T014): con 37 services, después de agregar uno con la fecha de hoy, la página 3 empieza con el que era el último de la página 2 (escenario 2); después de eliminar uno de la página 2, el último de la página 2 es el que era el primero de la página 3 (escenario 5); con 31 services, eliminar el único de la página 4 y pedir la página 4 responde la 3 (escenario 6).

### Implementación de User Story 4

- [X] T060 [US4] `client/src/contexts/GuanteraContext/GuanteraProvider.tsx`: `updateRecord` con `serviceNotFound` pide la vista que se ve (sin `loading`) antes de devolver la falla; en las tres escrituras, la falla de la página después del cambio devuelve `network`, `vehicleNotFound` o `sessionClosed` sin cambiar la pantalla. Quedó hecho junto con T038 (Fase 4), para no perder el comportamiento de v4 con `serviceNotFound`; los tests de T056 lo verifican.
- [X] T061 [US4] Correr T057 y T058. Si alguno falla, es un bug de `client/src/pages/ServiceRecordFormPage/ServiceRecordFormPage.tsx` o de `client/src/pages/VehiclePage/VehiclePage.tsx`: se corrige con ese test, que falló antes, y se anota en esta tarea qué se cambió. Resultado: T057 y T058 pasaron de entrada, sin cambios en las pantallas.

**Checkpoint**: US4 completa; las escrituras dejan la página al día, también con `serviceNotFound` y sin conexión.

---

## Fase 7: User Story 5 — Con mala conexión y desde dos dispositivos (Priority: P3)

**Goal**: "No se pudo cargar." dentro de la lista con Reintentar de la misma página, el vehículo eliminado desde otro dispositivo (CL9), los mensajes fijos que se van al cambiar de página (CL14) y todo lo que depende de la lista al día con cada página (CL16) (fase 7 del plan).

**Independent Test**: cambiar de página con "Slow 4G" y sin conexión, y cambiar de página en el celular después de agregar o eliminar services y vehículos desde la computadora.

### Tests para User Story 5

- [X] T062 [P] [US5] Tests en `client/__tests__/pages/VehiclePage.test.tsx`:
  - si "Siguiente" falla sin conexión, en la lista se ve `StateCard` con "No se pudo cargar.", "Revisá tu conexión." y Reintentar (`id="records-retry"`); el paginador sigue en la página que se veía y sus botones responden; Reintentar llama a `retryRecords`, pasa el foco a `paged-list__content` y, si llega, muestra la página pedida (escenario 2, CL6);
  - `vehicleNotFound` al cambiar de página, al buscar, al elegir un año o al reintentar: "Mis vehículos" con "Este vehículo fue eliminado desde otro dispositivo." y la dirección reemplazada (escenario 6, CL9);
  - con un mensaje fijo a la vista, "Siguiente" llama a `clearAlert` (CL14);
  - una página que llega con `recordCount` 27, `pageCount` 3 y otros `years` actualiza juntos "27 services", el "Último", las opciones del filtro, el contador y "Página 3 de 3" (escenario 3, CL16);
  - jest-axe con el error en la lista.
- [X] T063 [P] [US5] Tests en `client/__tests__/pages/MyVehiclesPage.test.tsx`: con un mensaje fijo a la vista, "Siguiente" llama a `clearAlert` (CL14); si la página 2 pedida llega como la página 1 con 11 vehículos y `pageCount` 1, se ven los 11 sin paginador (escenario 4, RN6).
- [X] T064 [P] [US5] Tests en `client/__tests__/contexts/GuanteraProvider.test.tsx`: `retryRecords` después de una búsqueda que falló repite esa búsqueda con su página y su año; si responde `vehicleNotFound`, devuelve esa razón.
- [X] T065 [P] [US5] Tests en `server/__tests__/routes/service_search.route.test.ts` (verificación de T014): con 37 services, pedir la página 1, agregar uno con la fecha de hoy y pedir la página 2: la página 2 empieza con el que era el último de la página 1 (escenario 5, CL5); con 37, eliminar 10 y pedir la página 4 responde la 3, con `recordCount` 27 y `pageCount` 3 (escenario 3, CL4).

### Implementación de User Story 5

- [X] T066 [US5] `client/src/pages/VehiclePage/VehiclePage.tsx`:
  - dentro de `PagedList`, con `recordsStatus` `error`, `StateCard` (`WifiOff`, `texts.loadErrorTitle`, `texts.loadErrorText`) con Reintentar (`id="records-retry"`, variante `secondary`), que llama a `clearAlert`, pasa el foco al contenido (`contentRef`) y llama a `retryRecords`;
  - `changeRecordsPage`, `searchRecords` y `retryRecords` con `vehicleNotFound` llaman a `goToMyVehiclesDeletedElsewhere` (CL9);
  - cambiar de página llama a `clearAlert` antes de `changeRecordsPage` (CL14).
- [X] T067 [US5] `client/src/pages/MyVehiclesPage/MyVehiclesPage.tsx`: cambiar de página llama a `clearAlert` antes de `showVehiclesPage` (CL14).

**Checkpoint**: las cinco historias funcionan; los estados de espera y de error quedan dentro de la lista.

---

## Fase 8: Campo Email (decisión del dueño del 2026-12-01)

**Propósito**: el Email de iniciar sesión, crear cuenta y recuperar la contraseña pasa a ser un campo de texto con el teclado de email, marcado como nombre de usuario (fase 8 del plan; research R14; contracts/ui.md, "Campo Email"). Lo que se acepta y los mensajes no cambian.

- [X] T068 [P] Test en `client/__tests__/components/TextField.test.tsx`: con `inputMode="email"`, el `<input>` lleva `inputmode="email"` y `type="text"`. Tiene que fallar antes de T070 (hoy `inputMode` admite solo `numeric` y `decimal`).
- [X] T069 [P] Tests en `client/__tests__/pages/LoginPage.test.tsx`, `client/__tests__/pages/SignupPage.test.tsx` y `client/__tests__/pages/RecoverPasswordPage.test.tsx`: el Email tiene `type="text"`, `inputmode="email"`, `autocomplete="username"`, `autocapitalize="none"`, `autocorrect="off"` y `spellcheck="false"`; la validación y los mensajes siguen iguales; jest-axe sin excepciones en las tres. Tienen que fallar antes de T071.
- [X] T070 `client/src/types/props.ts` y `client/src/components/TextField/TextField.tsx`: `TextFieldProps.inputMode` suma `"email"` y `type` queda solo en `"text"`, porque ningún campo usa ya `"email"` (contracts/ui.md, "Cambian").
- [X] T071 `client/src/pages/LoginPage/LoginPage.tsx`, `client/src/pages/SignupPage/SignupPage.tsx` y `client/src/pages/RecoverPasswordPage/RecoverPasswordPage.tsx`: el `TextField` del Email pasa de `type="email"` a `type="text" inputMode="email" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false}`.

**Checkpoint**: las tres pantallas sin sesión pasan jest-axe sin excepciones, con el mismo comportamiento.

---

## Fase 9: Polish y cierre

**Propósito**: los controles de los dos paquetes, la imagen de producción, `nplus1`, el recorrido de un agente, el README, las verificaciones manuales del dueño (V1–V12 y las que vienen de 004) y el mantenimiento de CLAUDE.md y del mapa de specs (fase 9 del plan).

### Controles automáticos y del agente

- [X] T072 [P] Controles del client (quickstart.md, "Controles automáticos"), en `client/`: `npm run lint`, `npm run type-check`, `npm run test:coverage` (70 % o más) y `npm run build`. Anotar el peso con gzip del chunk inicial y del de la libreta, que tiene que seguir fuera del inicial.
- [X] T073 [P] Controles del server, en `server/`: `npm run lint`, `npm run type-check`, `npm run test:coverage` (70 % o más) y `npm run build`.
- [X] T074 [P] Ningún valor suelto en los estilos (CLAUDE.md, [004]): `grep -rnE "#[0-9a-fA-F]{3,8}\b|rgb\(" client/src --include=*.css` solo encuentra `client/src/styles/global.css`; `Paginator.css`, `PagedList.css` y los `.css` que cambiaron usan solo variables; ningún `.css` tiene comentarios.
- [X] T075 Imagen de producción, con un nombre de proyecto aparte para no tocar la de desarrollo: levantar `prod.docker-compose.yml` con `--build` y el `.env` de desarrollo; un `POST /api/vehicles/<id>/services/search` a través del nginx del client responde la página; el registro de nginx muestra la ruta sin el cuerpo ni el texto buscado (FR-015); la CSP y los encabezados siguen como en v4.
- [X] T076 `nplus1 scan` otra vez (T069 de 003; research R16). Si sigue sin ver las rutas con `prefix: "/api"`, se anota como en v3 y v4, y el N+1 lo siguen controlando ESLint y los tests que cuentan sentencias (las de T009, T012 y T015).
- [X] T077 Recorrido de un agente en Chrome de escritorio con lo que se puede probar ahí (fase 9.1 del plan):
  - con `dev.docker-compose.yml`, Mailpit y la cuenta `v4-agente@guantera.test` con AF 999 AA (1.000 services); se suman en la base de desarrollo, con las sentencias de quickstart.md ("Datos de prueba"), los 37 services de AB 123 CD y una cuenta de 20 vehículos (subiendo `vehicle_count` en la misma sentencia);
  - las dos listas a 320, 800 y 1.280 px (con `<iframe>` del mismo origen si la ventana está maximizada, como en 004) y a 320 px con la letra al 200 %;
  - "Slow 4G" y "Offline" de DevTools si el agente puede usarlos; si no, `docker pause` y `docker stop` del server, como en 004;
  - se recorren V1–V7, V10 y V11 de quickstart.md en la computadora y a 320 px, y axe-core en las dos pantallas en las páginas 1, del medio y última;
  - lo que se verificó se anota al final de esta lista, como en el cierre de 004; lo que falle se corrige con un test que falle antes.
  - _Recorrido hecho el 2026-12-02 (sección "Recorrido en Chrome de escritorio (T077)", al final de esta lista). F1 se corrigió en T137, y F2, F3 y los campos en T138._
- [X] T078 [P] `README.md`:
  - en el despliegue: el proxy inverso del servidor no tiene que anotar los cuerpos de los pedidos, porque `POST /api/vehicles/:vehicleId/services/search` lleva lo que el dueño escribe para buscar (FR-015, research R12);
  - en "Prueba de carga": el perfil nuevo (en las cuentas de 20 vehículos, uno de 1.000 services; 1.450.500 services en total), las acciones nuevas (`listPage`, `vehiclePage`, `nextPage`, `search`, `year`) con su umbral de 1 s, guardar, editar y eliminar con la página al día, y el chequeo de que ninguna página trae services de otro vehículo.

### Verificaciones manuales de V1–V12 (las hace el dueño)

Cada una con el "Cómo" y el "Resultado esperado" de su fila en [quickstart.md](./quickstart.md#escenarios-de-validación), con los datos de prueba de quickstart.md.

- [ ] T079 V1 (US1): en el celular de referencia y en la computadora, con "Slow 4G" para el escenario 5 y el PDF para el 12.
- [ ] T080 V2 (US2): en el celular y en la computadora, mirando la pestaña Red de DevTools al escribir rápido.
- [ ] T081 V3 (US3): con Beto (20 vehículos) y Carla (12).
- [ ] T082 V4 (US4): con AB 123 CD, volviendo a dejar 37 services antes de cada escenario, y "Slow 4G" para el 9.
- [ ] T083 V5 (US5): con dos dispositivos reales, "Offline" y "No throttling".
- [ ] T084 V6, el paginador a 320, 375, 800 y 1.280 px y con la letra al 200 % en el celular; AF 999 AA y A 123 BCD (10.000 services) para CL11.
- [ ] T085 V7, teclado, TalkBack y VoiceOver en las dos listas.
- [ ] T086 V8, los tiempos en el celular de referencia (SC-001, SC-004).
- [ ] T087 V9, la prueba de 1.000 dueños con `seed.ts` y `load-test.js` de esta rama (T017, T018), contra producción o un servidor igual.
- [ ] T088 V10, lo que se busca no queda en registros: los de Docker, `activity_log` y, en producción, el del proxy del servidor.
- [ ] T089 V11, actualizar con la ventana de editar abierta (CL13), también sin conexión y con el service eliminado desde la computadora.
- [ ] T090 V12, el campo Email con los gestores de contraseñas de Chrome y Safari del iPhone, el teclado del celular y axe DevTools y Lighthouse en las tres pantallas.

### Verificaciones que vienen de 004 (las hace el dueño)

Cada una según su fila en [tasks.md de v4](../004-diseno-busqueda/tasks.md#verificaciones-manuales-de-v1v14-las-hace-el-dueño) y la [guía de v4](../004-diseno-busqueda/quickstart.md), leída en v5 con la tabla "Cómo leer los escenarios de v4 en v5" de [quickstart.md](./quickstart.md#cómo-leer-los-escenarios-de-v4-en-v5). Las que repiten un V de arriba se pueden marcar juntas.

- [ ] T091 T090 de 004: V1 de v4 en el celular de referencia y en el iPhone, con el teléfono en inglés (calendario, CL19, CL20 y "Slow 4G").
- [ ] T092 T091 de 004: V2 de v4 en el celular y en la computadora: Atrás de Android, el gesto de Atrás del iPhone, la confirmación como tarjeta centrada y todas las formas de cerrarla.
- [ ] T093 T092 de 004: V3 de v4 en el celular de referencia, con SC-001 en AD 100 AA.
- [ ] T094 T093 de 004: V4 de v4, con el PDF para CA28.
- [ ] T095 T094 de 004: V5 de v4.
- [ ] T096 T095 de 004: V6 de v4 en Chrome, Firefox y Safari de Mac, con la opción "Grande" real del navegador.
- [ ] T097 T096 de 004: V7 de v4 con el throttling real de DevTools ("Slow 4G" y "Offline"), "reducir el movimiento" del sistema y dos dispositivos reales.
- [ ] T098 T097 de 004: V8 de v4: las libretas con Acrobat Reader o `pdffonts`, en un celular y en una computadora sin las tipografías, y el tiempo en el celular de referencia (SC-009 de v4, con el chunk de la libreta que anota T072).
- [ ] T099 T098 de 004: V9 de v4 (a) con Lighthouse y (c) con el modo oscuro del dispositivo.
- [ ] T100 T099 de 004: V10 de v4 (b) TalkBack y VoiceOver, (c) el tamaño de texto real de Android y (d) los gestores de contraseñas (junto con T090).
- [ ] T101 T100 de 004: V11 de v4, el rendimiento en el celular de referencia (SC-002, SC-003, SC-008 y SC-010 de v4), junto con T086.
- [ ] T102 T101 de 004: V12 de v4, la prueba de 1.000 dueños, junto con T087.
- [ ] T103 T102 de 004: V13 de v4, las tipografías sin terceros, en el entorno de producción completo.
- [ ] T104 T103 de 004: V14 de v4, los criterios de v1–v3 que siguen vigentes, con la tabla de v4 y la de v5.
- [ ] T105 T104 de 004 (T077 de 003): V1–V8 de v3 y V1–V7 de v4, en el celular de referencia y en la computadora, con dos dispositivos reales y con "Slow 4G" y "Offline" reales.
- [ ] T106 T105 de 004 (T078 de 003): las libretas de 0, 1, 3 y 100 services (T167 de v2 y T096 de v1), más V8 de v4.
- [ ] T107 T106 de 004 (T079 de 003): V9 de v2 en producción (T168 de v2), con los encabezados de `/api/vehicles/<id>`, más V13 de v4.
- [ ] T108 T107 de 004 (T080 de 003): V10 de v2 con el SMTP real, en Gmail y en Outlook (T169 de v2). Un enlace usado muestra "Este enlace ya no sirve".
- [ ] T109 T108 de 004 (T081 de 003): V11 de v2 con la tabla de v3 (T170 de v2 y T098 de v1), más V11 de v4.
- [ ] T110 T109 de 004 (T082 de 003): la prueba de 1.000 dueños mide "Mis vehículos" con el último service, junto con T087.
- [ ] T111 T110 de 004 (T083 de 003): V13 de v2 en producción con `BACKUP_ENABLED=true`, y V12 de v3 (T172 de v2).
- [ ] T112 T111 de 004 (T084 de 003): V14 de v2 con Uptime Kuma (T173 de v2).
- [ ] T113 T112 de 004 (T085 de 003): V15 de v2 después de V1–V5 (T174 de v2). El registro de actividad sigue sin patentes, services ni búsquedas, junto con T088.
- [ ] T114 T113 de 004 (T086 de 003): V16 de v2 sobre las pantallas de v5 (T175 de v2 y T099 de v1), más V9 y V10 de v4, con la comprobación de T178 de v2 en el celular, Safari y Firefox.
- [ ] T115 T114 de 004 (T087 de 003): V17 de v2, con una libreta de cada vehículo (T176 de v2 y T100 de v1), más V8 de v4.
- [ ] T116 T115 de 004 (T088 de 003): la revisión de la línea de FR-011 de v2 por alguien que sepa de la ley 25.326, antes de publicar (T177 de v2). Si cambia el texto, se cambia primero en la spec.
- [ ] T117 T116 de 004 (T089 de 003): la comprobación de T004 de v2 al commitear. Un archivo mal formateado en `client/` y otro en `server/` se corrigen en el pre-commit.
- [ ] T118 Los 48 px de alto con pantalla táctil en el celular real (Fase 17 de v4): medir "Anterior" y "Siguiente" junto con los botones de v4 (CA18).

### Mantenimiento

- [X] T119 Actualizar CLAUDE.md con las decisiones de diseño y convenciones nuevas de esta feature, una línea por decisión, con referencia a la spec (p. ej. '[003] …'). No agregar entradas por agregar: solo información transversal y relevante para futuras features. Candidatas (del plan):
  - `[005]` Listas paginadas en el server: `GET /api/me?page=N` (12 vehículos) y `POST /api/vehicles/:vehicleId/services/search` (10 services, con búsqueda y año) traen la página, los totales, `page` y `pageCount` en una sentencia. El server corrige la página que ya no existe y el año sin services, y el client no conoce los tamaños.
  - `[005]` Lo que el dueño escribe para buscar va en el cuerpo de un `POST`, nunca en la dirección ni en un registro. La normalización de "Qué se hizo" en SQL (`WORK_DONE_SEARCH_SQL`: `normalize` NFD, sin U+0300–U+036F, `lower` con `pg_c_utf8`) es igual a `searchHelper` y `searchTerms`, y la cuida un test de paridad.
  - `[005]` Toda lista paginada usa `PagedList` y `Paginator`. La página sale de la respuesta: no va en la dirección ni en el historial.
  - `[005]` En `GuanteraProvider`, solo la respuesta más nueva de cada lista cambia la pantalla. Después de guardar o eliminar un service, la ventana espera la vista que se ve, pedida otra vez.
  - `[005]` Los campos de email son `type="text"` con `inputMode="email"` y `autoComplete="username"`.
  - La línea `[003]` de `GET /api/me` pasa a decir que trae una página, y que `GET /api/vehicles/:vehicleId`, con todos los services, queda para la libreta.
  - La línea `[004]` de `lastRecord` pasa a decir que la búsqueda y el filtro corren en el server desde `[005]`.
  - La línea `[002]` de N+1 dice el resultado de T076 (si `nplus1 scan` sigue sin ver las rutas de `/api`).

  En ese mismo paso, actualizar `specs/README.md`:
  - la fila de 005 (número, nombre, qué aporta, estado y rama);
  - las filas de 002, 003 y 004 si cambia su estado;
  - las notas `002 -> 005`, `003 -> 005` y `004 -> 005`, con lo que haya cambiado al implementar;
  - el fuera de alcance acumulado.

**Implementación (2026-12-02)**: T001–T075, T078 y T119 hechas por un agente en la rama `005-listas-paginadas`, sin commitear. T076 y T077 quedan sin hacer (abajo). T079–T118 quedan para el dueño.

- **Controles (T072–T075)**:
  - `client/`: lint, type-check (también el de los tests) y build pasan; 1.305 tests; cobertura (sentencias / ramas / funciones / líneas) 97,79 / 90,20 / 99,45 / 98,89 %.
  - Peso con gzip: chunk inicial `index-*.js` 104,75 kB (103,20 kB en v4) y CSS 4,32 kB (3,72 kB en v4). El de la libreta, `logbookPdfService-*.js`, sigue afuera del inicial: 573,01 kB.
  - `server/`: lint, type-check, build y 496 tests pasan; cobertura 96,34 / 89,04 / 96,64 / 96,98 %.
  - T074: ningún color fuera de `global.css` y ningún comentario en los `.css`; `Paginator.css` y `PagedList.css` usan solo variables. El paso "Sin comentarios" de `.github/workflows/ci.yml`, corrido en local, pasa.
  - T075: la imagen de producción, con el proyecto `guantera-v5-check` y un `.env` de desarrollo temporal (borrados al terminar, con sus volúmenes e imágenes). Con una cuenta sembrada por SQL (25 services), `POST /api/vehicles/1/services/search` a través del nginx del client responde la página (con "zanahoria": 8 de 25; la página 9 responde la 3 de 3) y `GET /api/me` trae `vehicleCount`, `page` y `pageCount`. El registro de nginx muestra solo `"POST /api/vehicles/1/services/search"`, y "zanahoria" no aparece en ningún registro de Docker ni en `activity_log`. La CSP y los encabezados, iguales que en v4 (`client/nginx.conf` no cambió).
  - Un test de `DeleteAccountPage` falló una vez por tiempo en una corrida completa del client con la máquina cargada, y pasó en las corridas siguientes y solo.
- **T076**: no se pudo correr: `nplus1` no estuvo disponible en la sesión del agente. Como en v3 y v4, el N+1 lo controlan ESLint (`no-await-in-loop` y la regla de DAOs) y los tests que cuentan sentencias (T009, T012 y T015). Queda para el dueño.
- **T077**: no se hizo: el agente no tenía navegador en esta sesión. Lo que se puede probar sin navegador quedó cubierto con los tests de las fases 4 a 8 (con jest-axe en las páginas 1, del medio y última de las dos listas, mientras carga y con el error) y con T075. Queda para el dueño, junto con V1–V12.
- **Cambios de orden respecto de la lista**: el pedido de la vista que se ve después de `serviceNotFound` (T060) se hizo en la Fase 4, junto con T038, para no perder el comportamiento de v4; T056 lo verifica. La ventana de editar suma la prop `buttonRef` en `Action`, para que Reintentar reciba el foco al abrirse (T043).

---

## Phase 10: Pedidos del dueño en la prueba (2026-12-02)

**Propósito**: al probar la implementación, el dueño pidió dos cambios (aclaraciones del 2026-12-02 en spec.md): al cambiar de página, la pantalla vuelve arriba de todo, y al actualizar o al abrir un enlace copiado se sigue en la misma página. Cambian RN4, RN7, CL8, CL13, los escenarios 4 y 9 de la User Story 1 y el 9 de la User Story 3.

El primer intento para actualizar (T122 a T125: la pestaña recordaba la página en `sessionStorage`) no funcionó en el navegador, porque el segundo efecto de `StrictMode` borraba la vista antes de usarla, y no servía para un enlace. T129 a T135 lo reemplazan con la página en la dirección.

- [X] T120 [P] Tests de `PagedList` en `client/__tests__/components/PagedList.test.tsx`: al tocar "Anterior" o "Siguiente" llama a `window.scrollTo({ top: 0, left: 0, behavior: "instant" })`, también con el principio de la lista a la vista, y ya no a `scrollIntoView`; el orden sigue siendo desplazar, foco y `onPageChange`, y nada mientras `busy`. `window.scrollTo` de prueba en `client/__tests__/jest.setup.ts`, porque jsdom no lo implementa.
- [X] T121 `client/src/components/PagedList/PagedList.tsx`: `window.scrollTo` en lugar del `scrollIntoView` condicional (RN7).
- [X] T122 _(Reemplazada por T129 a T135: se borró.)_ [P] Tests de `client/__tests__/services/viewMemoryService.test.ts`: guarda y lee la vista de "Mis vehículos" y la del vehículo, guarda solo la última, `null` la borra, ignora lo que no tiene la forma esperada y no falla si el navegador no deja leer o escribir. `jest.setup.ts` limpia `sessionStorage` antes de cada test.
- [X] T123 _(Reemplazada por T129 a T135: se borró.)_ `client/src/services/viewMemoryService.ts` (`recall` y `save`), el tipo `RememberedView` en `client/src/types/app.ts` y `VIEW_MEMORY_KEY` en `client/src/constants/vars.ts`.
- [X] T124 _(Reemplazada por T129 a T135: se borró.)_ Tests del provider (describe "remembering the view for a refresh" en `client/__tests__/contexts/GuanteraProvider.test.tsx`, con `ViewMemoryService` mockeado) y del router (`client/__tests__/router/GuanteraRouter.test.tsx`, con el `sessionStorage` de jsdom): actualizar en la página 3 sigue en la 3 con un solo pedido; el año elegido se mantiene; con "aceite" escrito se ve la página 1 sin filtros y el texto no queda en `sessionStorage`; con "Editar service" abierto, la ventana se abre sobre la página 3 sin `getRecord`; en la página 2 de "Mis vehículos" sigue en la 2 con `getMe(2)`; después de entrar a un vehículo, "Mis vehículos" vuelve a la 1. El test de CA11 que esperaba la página 1 pasa a esperar la 3, y el de CL13 queda para una pestaña que no recuerda nada.
- [X] T125 _(Reemplazada por T129 a T135: se borró.)_ `client/src/contexts/GuanteraContext/GuanteraProvider.tsx`: lee la vista una vez al montarse; `reload` pide la página recordada de "Mis vehículos"; `openVehicle` abre la página y el año recordados del mismo vehículo; `enterMyVehicles` y abrir otro vehículo la descartan; cada página que se muestra se guarda (nada en la página 1 sin año ni con algo escrito en la búsqueda), y agregar un vehículo y terminar la sesión la borran.
- [X] T126 Controles del client: lint, type-check (también el de los tests), tests con cobertura y build.
  - Resultado: 1.349 tests; cobertura (sentencias / ramas / funciones / líneas) 97,85 / 90,72 / 99,46 / 98,92 %; chunk inicial `index-*.js` 105,13 kB con gzip (104,75 kB antes del cambio) y la libreta igual, 573,01 kB.
  - En la primera corrida completa, con la máquina cargada, un test de `VehiclePage` (escenario 2 de la User Story 5, CL6) pasó el límite de 5 s. Solo tarda 0,7 s, y el archivo solo y la corrida completa siguiente pasaron enteros.
- [X] T127 _(Reemplazada por T136.)_ Verificación del dueño del primer intento: al actualizar seguía en la página 1, y pidió la página en la dirección.
- [X] T128 Mantenimiento del primer intento: spec.md (aclaraciones del 2026-12-02, RN4, RN7, CL13, escenarios 4 y 9 de la User Story 1 y fuera de alcance), research.md (R6 y R9), contracts/ui.md, quickstart.md (V1 y V11), CLAUDE.md y `specs/README.md`. T135 lo reescribe.
- [X] T129 Borrar `client/src/services/viewMemoryService.ts`, su test, `RememberedView`, `VIEW_MEMORY_KEY`, el código del provider que lo usaba y la limpieza de `sessionStorage` de `jest.setup.ts`.
- [X] T130 [P] Tests de `listAddress` en `client/__tests__/helpers/listAddress.test.ts` (leer `?pagina=N&anio=AAAA` en cualquier orden; la página 1 o sin año fuera de los límites del server o con otro formato; escribir `""`, `?pagina=2`, `?anio=2019` y `?pagina=3&anio=2019`), de `goBack` con el `search` en `client/__tests__/hooks/useRouter.test.tsx` y de `useListAddress` en `client/__tests__/hooks/useListAddress.test.tsx` (`ask` con `replace` y el `state`; corrige con la vista que se ve sin agregar pasos; espera a que se cierren la ventana y la confirmación; avisa solo los cambios que vienen de afuera, no al montarse).
- [X] T131 Tests del provider (describe "views from the address": `openVehicle` con página y año, `enterMyVehicles(2)` pide la 2 y la 1 usa la primera lista, `showRecords`, `retryRecords` después de `showRecords`), de `client/__tests__/pages/VehiclePage.test.tsx` (describe "page and year in the address": abrir `?pagina=3` y `?anio=2019` con un solo pedido, corregir `?pagina=9` a `?pagina=4`, limpiar `?pagina=abc&anio=hoy`, el año y "Limpiar filtros", la búsqueda que nunca va, las ventanas con la página, la dirección que cambia desde afuera y eliminar el único service de la última página; el test de CL8 pasa a esperar `?pagina=2`) y del router (`renderAppStrict`, con `StrictMode` como `src/index.tsx`: montar en `/vehiculos/42?pagina=3` y `/?pagina=2`, la dirección copiada, la búsqueda que no queda en la dirección, corregir `/?pagina=5`, Atrás a la página 2 de "Mis vehículos", "Agregar vehículo" y "Eliminar tu cuenta" con la página, y la dirección de "Mis vehículos" que cambia desde afuera). Fallaron 26 antes de implementar.
- [X] T132 `client/src/helpers/listAddress.ts`, `client/src/hooks/useListAddress.tsx`, `ListView` en `client/src/types/app.ts`, `UseListAddress` y `UseListAddressOptions` en `client/src/types/hooks.ts`, y `PAGE_PARAM`, `YEAR_PARAM`, `MAX_PAGE`, `MIN_SEARCH_YEAR` y `MAX_SEARCH_YEAR` en `client/src/constants/vars.ts`. `goBack(fallback)` en `client/src/hooks/useRouter.tsx` va al `fallback` con el `search` de la ventana.
- [X] T133 `GuanteraProvider`: `enterMyVehicles(page = 1)`, `openVehicle(vehicleId, view?)` y `showRecords(view)`. `VehicleRoute` abre la página y el año de la dirección. `VehiclePage` y `MyVehiclesPage` usan `useListAddress` y suman su `search` a las direcciones de sus ventanas.
- [X] T134 Controles del client: lint, type-check (también el de los tests), tests con cobertura y build.
  - Resultado: 1.365 tests; cobertura (sentencias / ramas / funciones / líneas) 97,98 / 90,87 / 99,47 / 98,94 %; chunk inicial `index-*.js` 105,60 kB con gzip y la libreta igual, 573,01 kB. El server no cambia.
- [X] T135 Mantenimiento: spec.md (aclaración del 2026-12-02, RN4, CL8, CL13, escenario 9 de las User Stories 1 y 3, Key Entities y fuera de alcance), research.md (R6 y los tests), data-model.md, contracts/ui.md, quickstart.md (V1, V3 y V11), CLAUDE.md y `specs/README.md`.
- [ ] T136 Verificación del dueño: escenarios 4 y 9 de V1 (con F5 y con la dirección copiada en otra pestaña, también con 2019 elegido y con "aceite" escrito), el 9 de V3 y V11 de quickstart.md, en el celular y en la computadora.

## Fase 11: La letra al 200 % en el celular (fallas del recorrido de T077)

- [X] T137 A 320 px con la letra al 200 %, "Anterior" y "Siguiente" se partían letra por letra en 7 a 9 renglones (F1). En el celular el paginador era una grilla de dos columnas iguales, y cada botón, con su relleno, quedaba con unos 27 px para el texto.
  - Primero la spec (aclaración del 2026-12-02, RN1 y CL12), research R8, contracts/ui.md (`Paginator` y la lista de pruebas) y V6 de quickstart.md.
  - Después `Paginator.css`: en el celular, `display: flex` con `flex-wrap: wrap`, el texto primero (`order: -1`, `flex-basis: 100%`) y "Siguiente" a la derecha con `margin-inline-start: auto`; la celda del botón que no está, con `:empty`, no ocupa lugar. Desde 40em sigue la grilla de una fila.
  - Es un bug de disposición, que jsdom no calcula, así que no tiene un test de Jest: se midió en Chrome de escritorio antes (en T077) y después, en marcos del mismo origen, en la pantalla del vehículo (páginas 1, 2 y 4) y en "Mis vehículos" (páginas 1 y 2):
    - a 320 px con la letra al 200 %: "Anterior" (210 px) y "Siguiente" (230 px) en un renglón cada uno, "Siguiente" en una fila más a la derecha, 16 px entre filas (8 px a esa letra), y sin desplazamiento de costado;
    - a 320, 375, 800 y 1.280 px con la letra normal, igual que antes: dos filas en el celular, a 8 px, con los dos botones en la misma fila, y una sola fila desde 800 px.
  - Tests de `Paginator` y `PagedList` sin cambios y en verde.
- [X] T138 F2, F3 y lo que se encontró al corregirlas, a pedido del dueño ("arreglá todo así no queda nada roto para la próxima"). Todo a 320 px con la letra al 200 %; con la letra normal no cambia nada.
  - Lo que estaba mal:
    - F2: "Guantera" y "Cerrar sesión" se tapaban en el encabezado;
    - F3: palabras y fechas partidas en cualquier letra ("vehículo/s", "Agrega/r", "Desca/rgar", "23/08/202/5"), en los títulos, los botones de todo el ancho, las confirmaciones, las tarjetas de los vehículos y de los services, y "Reintentar" y "Agregar service" de las tarjetas de estado;
    - los campos: sin el foco, la fecha se leía "23/08/202" y el kilometraje "370.0"; la contraseña dejaba 43 px al lado de "Mostrar"; "Qué se hizo" partía "neumático/s"; el texto de ejemplo de la búsqueda y "Todos los años" se cortaban sin aviso.
  - Primero la spec (aclaración del 2026-12-02, Assumptions y "Cambios sobre v1, v2, v3 y v4"), research R17 y contracts/ui.md ("Letra al 200 % en un celular de 320 px").
  - Después solo CSS, sin tocar componentes:
    - `global.css`: `--full-width-action-padding-inline` (8 px en el celular; desde 40em, 24 px) y `h1` con `hyphens: auto` y `hyphenate-limit-chars: 8 3 3`;
    - `Action.css`: lo mismo en `.action`, y el relleno izquierdo con ícono con `min(var(--space-3), calc(var(--action-padding-inline) - var(--space-1)))`;
    - `AppHeader.css`: la barra del celular pasa de renglón, con la sesión a la derecha;
    - `MyVehiclesPage.css`, `VehiclePage.css`, `Window.css`, `ConfirmDialog.css` y `AuthCard.css`: sus botones de todo el ancho usan `--full-width-action-padding-inline`;
    - `VehicleCard.css` y `ServiceRecordItem.css`: las filas pasan de renglón y las fechas no se parten;
    - `TextField.css`, `PasswordField.css`, `WorkDoneField.css`, `ServiceRecordFilters.css` y `StateCard.css`: contenedores con `@container (max-width: 10em)` (menos relleno, "Mostrar" debajo del campo, el ícono del botón de la tarjeta en su propio renglón) y `text-overflow: ellipsis`.
  - Es disposición, que jsdom no calcula, así que no tiene un test de Jest. Se midió en Chrome de escritorio, en marcos del mismo origen, con Ana (los 37 services, AC 456 EF y una ventana de cada tipo), Beto (20 vehículos, "Llegaste al máximo" y un vehículo sin services) y las pantallas sin sesión:
    - a 320 px con la letra al 200 %, antes y después: ninguna palabra partida fuera de las de 8 letras o más, que se parten por sílaba con guion ("vehícu-los", "Recu-perá", "contra-seña", "Reinten-tar"); "Este enlace ya no sirve" sin guion; el encabezado en dos filas sin taparse; la fecha (205 px libres para 181) y el kilometraje (157 para 126) enteros en sus campos; "Mostrar" debajo del campo, a la derecha; "Buscar …" y "Todos lo…" con "…"; sin desplazamiento de costado; axe sin fallas;
    - con la letra normal, comparando en el mismo marco la posición de cada renglón de texto y de cada borde, fondo, ícono y campo con el CSS del último commit y con el nuevo: cero diferencias en 88 combinaciones de pantalla y ancho (320, 375, 800 y 1.280 px), entre ellas las ventanas, las confirmaciones, "No se pudo cargar.", sin resultados, el paginador y las pantallas sin sesión.
  - La fecha de un service mide 190 px a 200 % y la tarjeta deja 188: sobresale 2 px sobre el relleno, sin taparse (research R17).
  - Controles del client: type-check, los 1.365 tests y el build; Prettier en cada `.css` cambiado, ningún color suelto ni comentario.

## Fase 12: El subrayado de "Editar" y "Corregir patente" (pedido del dueño, 2026-12-02)

- [X] T139 "Editar" de cada service y "Corregir patente" iban siempre subrayados, y en la misma pantalla "Guantera", "Cerrar sesión" y "← Mis vehículos" se subrayan solo al pasar el mouse (RN1 de v4). El dueño pidió que se comporten igual.
  - Primero la spec (aclaración del 2026-12-02 y "Cambios sobre v1, v2, v3 y v4") y contracts/ui.md ("Sistema visual"); en specs/README.md, la nota 004 -> 005.
  - Después `ServiceRecordItem.css` (`.service-record-item__actions > .action--text`) y `VehiclePage.css` (`.vehicle-page__footer > .action--text`): `text-decoration: none`, y `underline` con `:hover`, como `AppHeader.css` y `BackLink.css`.
  - Es estilo, que jsdom no calcula, así que no tiene un test de Jest. Se midió en Chrome de escritorio, en la pantalla de AB 123 CD:
    - antes, los dos con `text-decoration-line: underline` sin el mouse encima;
    - después, `none` sin el mouse; con el mouse encima, `underline` y #082C6E; con Tab, el anillo de foco de 2 px, sin subrayado. "Eliminar", "Eliminar vehículo" y "← Mis vehículos" no cambian.
  - Prettier en los dos `.css`.
  - Después el dueño pidió un estándar para todos los botones de texto (aclaración del 2026-12-02): queda como criterio en la spec, contracts/ui.md, specs/README.md y CLAUDE.md. El código no cambia, porque los demás ya lo cumplen.

---

## Recorrido en Chrome de escritorio (T077, 2026-12-02)

A pedido del dueño, un agente probó en Chrome de escritorio todo lo que se puede probar ahí, con `dev.docker-compose.yml` en `localhost` y los datos de quickstart.md. Lo manual (celular, iPhone, TalkBack y VoiceOver, throttling real, producción, SMTP real, k6, Lighthouse) pasa a la próxima spec. No se cambió código.

- **Datos de prueba**, en la base de desarrollo:
  - `ana@mail.com`, `beto@mail.com` y `carla@mail.com`, creadas por la API y confirmadas con Mailpit; la contraseña no se anota: se cambia con "Me olvidé la contraseña" y el enlace de Mailpit.
  - Con las sentencias de quickstart.md, subiendo `vehicle_count` en la misma sentencia: Beto con 20 vehículos, Carla con 12 y Ana con AB 123 CD (37 services), AC 456 EF (10) y A 123 BCD (10.000).
  - Además, AF 999 AA con 1.000 services en la cuenta de Ana, para medir los tiempos sin la contraseña de `v4-agente@guantera.test`.
  - Al terminar se dejaron como dice quickstart.md (37, 10, 20 y 12), con la sesión cerrada en este Chrome.
- **Cómo se probó**:
  - otro dispositivo: cambios directos en la base;
  - red lenta: `docker pause` del server;
  - sin conexión: `fetch` rechazado en la página, como "Offline" de DevTools;
  - anchos: `<iframe>` del mismo origen de 320, 375, 800 y 1.280 px, porque la ventana está maximizada;
  - letra al 200 %: `font-size: 200%` en la raíz del marco, como la letra de 32 px del navegador (a 320 px los cortes en `em` no cambian);
  - axe-core: el de `node_modules` del proyecto.
- **Ya verificado**:
  - **V1** (escenarios 1–5 y 8–13):
    - 10 services por página, "Página 1 de 4" sin "Anterior" y "Página 4 de 4" con los 7 de 2019 sin "Siguiente".
    - AC 456 EF con 10 no tiene paginador; con el 11, "Página 1 de 2" y la página 2 con 1 service.
    - "Siguiente" abajo de todo deja la pantalla arriba de todo y el foco al principio de la lista.
    - Con el server pausado, varios toques avanzan una sola página.
    - Corregir patente y la confirmación cancelada siguen en la página 3; Atrás sale a "Mis vehículos" y al volver se ve la página 1.
    - La tarjeta y la pantalla siguen con "37 services" y el último service.
    - La libreta tomada desde la página 2, sin guardar el archivo: portada + 37 hojas A5.
    - Escenario 9: `?pagina=3` sigue al actualizar y con la dirección copiada en otra pestaña; `?anio=2019` también; con "aceite" escrito la dirección lleva solo el año, y al actualizar se ve la página 1 con 2019 y sin búsqueda.
    - Cambiar de página no suma pasos al historial (CL8).
  - **V2**:
    - "aceite", "ACEITE" y "aceite   filtro": "Mostrando 15 de 37 services" y "Página 1 de 2", con el de 2019 en la página 2. "bateria" encuentra la batería; solo espacios muestra todo sin contador.
    - "correa" escrito rápido hace un solo pedido y trae el más antiguo en la página 1, con el foco en la búsqueda y la pantalla quieta.
    - El texto va solo en el cuerpo del `POST`, nunca en la dirección. Buscar, elegir un año y "Limpiar filtros" vuelven a la página 1.
  - **V3**:
    - Beto: "Página 1 de 2" con los 12 primeros y "Página 2 de 2" con 8. Con 20, "Llegaste al máximo de 20 vehículos." sin abrir la ventana.
    - `#/?pagina=2` sigue al actualizar y con Atrás desde un vehículo. "← Mis vehículos" y "Guantera" llevan a la página 1. Eliminar un vehículo desde la página 2 lleva a la página 1 con "Vehículo eliminado.".
    - Carla con 12 no tiene paginador; al agregar el 13 se abre su pantalla con "Vehículo agregado." y al volver, "Página 1 de 2", con el nuevo en la página 2.
    - Agregar vehículo y Eliminar tu cuenta llevan `?pagina=2` y vuelven a ella. `#/?pagina=5` se corrige a `?pagina=2`.
    - El paginador de las dos listas tiene los mismos estilos calculados (CA14).
  - **V4** (escenarios 1–9, con 37 services antes de cada uno):
    - se sigue en la página de cada escenario con su aviso;
    - editar cambiando la fecha lo saca de la página 1 y sube el primero de la 2;
    - eliminar el único de la última página va a la anterior y la dirección se corrige;
    - con 11, eliminar uno quita el paginador;
    - con "aceite" en la página 2 de 2, editar el único que quedaba vuelve a la página 1 de los resultados;
    - con el server pausado, "Guardando…" y "Eliminando…" con `aria-disabled` hasta tener la página al día, sin tarjetas grises en ningún momento;
    - "Patente corregida." sigue en la página 3.
  - **V5**:
    - en la espera, tarjetas grises solo en la lista, con "Cargando…", y el resto en su lugar;
    - sin conexión, "No se pudo cargar.", "Revisá tu conexión." y Reintentar, que trae la página pedida con el foco en la lista;
    - 10 services eliminados desde otro dispositivo: "Página 3 de 3" junto con "27 services";
    - Beto con 11 vehículos: la página 1 sin paginador;
    - un service de hoy agregado desde otro dispositivo pasa al principio de la página 2, y llegan al día la cantidad, el último y los años;
    - un vehículo eliminado desde otro dispositivo vuelve a "Mis vehículos" con su mensaje al tocar "Siguiente";
    - "Este service fue eliminado desde otro dispositivo." desaparece al cambiar de página (CL14);
    - los services de 2019 eliminados con 2019 elegido: el filtro vuelve a "Todos los años" en la página 1 (CL16), y lo mismo al eliminar el único service del año (CL10).
  - **V6**:
    - Las dos listas a 320, 375, 800 y 1.280 px: sin desplazamiento de costado; en el celular, el texto centrado arriba y los botones 8 px debajo, en los bordes de la columna; desde 800 px, una fila.
    - Siempre a 24 px de la lista; "Siguiente" sola sigue a la derecha y "Anterior" sola a la izquierda; botones de 44 px con mouse; "Página X de Y" de 14 px con dígitos de ancho fijo.
    - A 123 BCD: "Página 1 de 1.000" y "Página 1.000 de 1.000" (CL11).
    - A 320 px con la letra al 200 %: ver F1 y F2.
  - **V7, solo con el teclado**:
    - Tab llega a "Siguiente" y Enter pasa de página con el foco al principio de la lista.
    - "Página 2 de 4" está en una región `aria-live`, y el siguiente Tab va a "Editar" de la primera tarjeta, con el anillo de foco.
    - Las tarjetas grises anuncian "Cargando…".
  - **V8 en esta computadora**, con AF 999 AA:
    - abrir, pasar de página, buscar "aceite" (desde el cambio) y elegir 2020 tardan unos 450 ms cada uno en desarrollo;
    - el server solo responde en 8–23 ms con 1.000 services y 11–37 ms con 10.000; el resto lo agrega el proxy de Vite en Docker.
  - **V10**: después de buscar "zzprivado", no aparece en los registros de `client`, `server`, `db` y `mailpit` ni en `activity_log`.
  - **V11**:
    - actualizar con "Editar service" abierto en `…/editar?pagina=3` vuelve a abrir la ventana con los datos de ese service y la página 3 debajo;
    - `?pagina=99` se corrige a la última; `?pagina=abc&anio=hoy` y un año sin services se sacan de la dirección;
    - sin conexión, la ventana muestra "No se pudo cargar." con Reintentar enfocado, que trae los datos;
    - con el service eliminado, "No encontramos lo que buscás.".
  - **V12, lo de la computadora**: en iniciar sesión, crear cuenta y recuperar la contraseña, el Email es `type="text"`, `inputmode="email"`, `autocomplete="username"`, `autocapitalize="none"`, `autocorrect="off"` y `spellcheck="false"`, y axe ya no marca `autocomplete-valid`.
  - **axe-core** (WCAG 2.0, 2.1 y 2.2 A y AA y buenas prácticas), sin fallas:
    - en la pantalla del vehículo: páginas 1, 3 y 4, cargando, sin conexión, sin resultados y con resultados;
    - en "Mis vehículos": páginas 1 y 2, cargando y sin conexión;
    - en las tres pantallas del Email.
    - La única marca "incompleta" es el "—" del costo, que no tiene texto.
  - Ningún error en la consola en todo el recorrido.
- **Fallas encontradas** (son de disposición, que jsdom no calcula, así que no tienen un test de Jest que falle; el dueño pidió corregirlas todas):
  - **F1 (v5, RN1 y CL12), corregida en T137**: a 320 px con la letra al 200 %, "Anterior" y "Siguiente" se parten letra por letra en 7 a 9 renglones, en las dos listas, también cuando queda uno solo. En el celular cada botón ocupa la mitad de la columna (dos columnas iguales de la grilla), y con 40 px de relleno de cada lado le quedan unos 27 px para el texto. RN1 dice que el texto puede pasar a dos renglones y que el paginador puede ocupar más renglones.
  - **F2 (v4, CL25 de v4 y CL12), corregida en T138**: a 320 px con la letra al 200 %, "Guantera" y "Cerrar sesión" se tapan en el encabezado (de 32 a 164 px y de 73 a 286 px, en la misma línea), porque los dos tienen `flex: none` y no pasan de renglón.
  - **F3 (v4, observación), corregida en T138, junto con los campos cortados que se encontraron al corregirla**: a 320 px con la letra al 200 %, los títulos y botones se parten a mitad de palabra ("vehículo/s", "Agrega/r vehícul/o", "Agreg/ar servic/e") por `overflow-wrap: anywhere`. No se corta ni se tapa nada, pero se lee peor.
- **Observaciones** (no contradicen la spec):
  - Sin conexión, al tocar "Siguiente" la dirección ya dice la página pedida (`?pagina=4`) mientras el paginador sigue en "Página 3 de 4". Reintentar y actualizar abren la 4, como dice contracts/ui.md: la dirección se escribe al pedir.
  - En desarrollo, al cargar la app se ven dos `GET /api/me` y dos `services/search` en la pestaña Red: es el `StrictMode` de React, que en desarrollo monta dos veces y descarta la respuesta vieja. En producción hay uno. Al escribir en la búsqueda hay un solo pedido.
- **Pasa a la próxima spec**:
  - T069 de 003: que `nplus1` vea las rutas de `/api` y capture las consultas de los tests (T076 se corrió en el cierre, abajo).
  - T079–T118: V1–V12 en el celular de referencia y en el iPhone, con "Slow 4G" y "Offline" reales, dos dispositivos reales, TalkBack y VoiceOver, el tamaño de texto real de Android, los gestores de contraseñas y el teclado del celular, Lighthouse, la prueba de 1.000 dueños con k6, los registros de producción y las que vienen de 004, 003 y 002.
  - Los 48 px con pantalla táctil.
  - La parte del celular de T136.
  - Con la letra grande en el celular real (Android y iPhone): el encabezado, las tarjetas, los botones y los campos de T138, y que Safari parta con guion (`-webkit-hyphens`) aunque no tenga `hyphenate-limit-chars`.
  - En el celular real, que "Editar" no quede subrayado al cerrar su ventana (T139): el navegador del celular puede dejar puesto el estado de mouse encima en lo último que se tocó, como ya pasa con el color desde v4.

## Cierre (2026-12-02)

**Cierre**: el dueño dio por terminada esta spec, sin commitear todavía (el commit lo hace el dueño). T001–T078, T119–T135 y T137–T139 están hechas; T079–T118 y T136 quedan sin marcar porque pasan a la próxima spec, con lo demás de "Pasa a la próxima spec" del recorrido de T077.

- **T076, en el cierre**: `nplus1 scan` en modo `tests` (el que usa la base de los tests) no capturó tráfico, como en v2. Para capturarlo pide agregar a mano un hook con comentarios al arranque del server, que las convenciones no permiten. El modo `exercise` no se corrió: escribe en la base a la que apunta la app, y en v2 no encontró las rutas con `/api`. Como en v3 y v4, el N+1 lo controlan ESLint (`no-await-in-loop` y la regla de DAOs) y los tests que cuentan sentencias (T009, T012 y T015).
- **Controles al cerrar**: en `client/`, type-check, los 1.365 tests y el build (después de T138); Prettier en los `.css` de T137–T139, ningún color suelto ni comentario. T139 solo agrega reglas de `text-decoration`.

---

## Dependencies & Execution Order

### Dependencias entre fases

- **Fase 1 (Setup)**: sin dependencias. Si T002 falla, se para y se avisa al dueño.
- **Fase 2 (Foundational)**: depende de la Fase 1. Bloquea todo lo demás.
  - Server: T004 depende de T003; T008 de T005 y T007; T011 de T005, T006, T009 y T010; T014 de T005, T006, T008, T012 y T013; T016 de T013 y T015; T018 de T014 y T016.
  - Client: T019 a T023 no dependen entre sí ni del server.
- **Fase 3 (Componentes)**: depende de T019, T020, T022 y T023. T026 depende de T024; T027 de T025 y T026.
- **Fase 4 (US1 + US2, MVP)**: depende de las fases 2 y 3.
- **Fase 5 (US3)**: depende de la Fase 4, porque toca los mismos archivos (`GuanteraProvider.tsx`, `contexts.ts`, `VehicleRoute.tsx`, `vehicleService.ts`).
- **Fase 6 (US4)**: depende de la Fase 4 (T038). Puede ir en paralelo con la Fase 5 si cada uno toca solo sus archivos, pero las dos tocan `GuanteraProvider.tsx` y sus tests: conviene en orden.
- **Fase 7 (US5)**: depende de las fases 4 y 5 (`VehiclePage` y `MyVehiclesPage`).
- **Fase 8 (Campo Email)**: depende solo de la Fase 1. No comparte archivos con las demás, así que puede hacerse en cualquier momento antes de la Fase 9.
- **Fase 9 (Polish y cierre)**: depende de todas. T119 es la última tarea de la lista.

### Dependencias entre historias

- **US1 (P1)**: después de las fases 2 y 3. No depende de otras historias.
- **US2 (P1)**: comparte `VehiclePage` y el provider con US1; T042 va después de T041.
- **US3 (P2)**: no depende de US1 ni US2 en comportamiento, pero sí en archivos (provider, `VehicleRoute`).
- **US4 (P2)**: usa la página al día que deja T038 (US1).
- **US5 (P3)**: usa las pantallas de US1, US2 y US3.

### Dentro de cada fase

- Los tests primero, y tienen que fallar antes de implementar (salvo los de verificación de "Decisiones de esta lista").
- Server: esquema → ruta → controlador → service → DAO, en la misma tarea de cada endpoint.
- Client: servicio → tipos del contexto → provider → ruta → componentes → pantallas.
- En la Fase 4, T040 deja `VehiclePage` sin compilar hasta T041; la fase termina en verde.
- Al final de cada fase: lint, type-check y tests de los dos paquetes, y la app se puede usar en el navegador.

### Parallel Opportunities

- Fase 1: T002 en paralelo con T001.
- Fase 2: T003, T005, T006, T007, T010, T012, T013, T015, T017 y T018 marcan [P] (T018 espera a T014 y T016 para probarse); en el client, T019 a T023 en paralelo entre sí y con todo el server.
- Fase 3: T024 y T025 en paralelo.
- Fase 4: los tests T028 a T034 en paralelo (T035 va después de T031, en el mismo archivo).
- Fase 5: los tests T045 a T050 en paralelo; T054 y T055 en paralelo después de T052.
- Fase 6 y Fase 7: todos los tests en paralelo dentro de cada fase.
- Fase 8: T068 y T069 en paralelo; la fase entera, en paralelo con las fases 3 a 7.
- Fase 9: T072, T073, T074 y T078 en paralelo; las verificaciones manuales, en el orden que le sirva al dueño.

---

## Parallel Example: Foundational

```bash
# Server y client a la vez:
Task: "T003 Test de la migración en server/__tests__/migrations/migrate.test.ts"
Task: "T007 Tests de searchHelper y paridad en server/__tests__/helpers/search.helper.test.ts"
Task: "T012 Tests de services/search en server/__tests__/routes/service_search.route.test.ts"
Task: "T015 Tests de services/:serviceId en server/__tests__/routes/service_record.route.test.ts"
Task: "T019 Textos y constantes en client/src/constants/texts.ts y vars.ts"
Task: "T021 Helper searchTerms en client/src/helpers/searchTerms.ts"
Task: "T022 Variables --paginator-gap y --paginator-row-gap en client/src/styles/global.css"
```

## Parallel Example: Componentes

```bash
Task: "T024 Tests de Paginator en client/__tests__/components/Paginator.test.tsx"
Task: "T025 Tests de PagedList en client/__tests__/components/PagedList.test.tsx"
```

## Parallel Example: User Stories 1 y 2

```bash
# Tests, todos a la vez:
Task: "T028 Tests de vehicleService (searchRecords, getRecord)"
Task: "T029 Tests de GuanteraProvider (lista de services)"
Task: "T030 Tests de VehicleRoute"
Task: "T031 Tests de las páginas en VehiclePage.test.tsx"
Task: "T032 Tests del router (Atrás, actualizar, ventanas, CL13)"
Task: "T033 Tests de CL13 en ServiceRecordFormPage.test.tsx"
Task: "T034 Tests de ServiceRecordFilters"
```

## Parallel Example: User Story 3

```bash
Task: "T047 Tests de MyVehiclesPage"
Task: "T048 Test de AddVehiclePage"
Task: "T049 Test de VehicleRoute (patente del esqueleto)"
Task: "T050 Tests del router (agregar el 13, volver, eliminar desde la página 2)"
```

## Parallel Example: User Stories 4 y 5

```bash
# Dentro de cada fase, los tests a la vez:
Task: "T056 Tests del provider (serviceNotFound, página que no llega)"
Task: "T057 Tests de ServiceRecordFormPage (la ventana espera la página)"
Task: "T058 Tests de VehiclePage (escenarios de US4)"
Task: "T059 Tests del server (escenarios 2, 5 y 6 de US4)"
```

---

## Implementation Strategy

### MVP primero (US1 + US2)

1. Fase 1: Setup.
2. Fase 2: Foundational (la API y la base del client).
3. Fase 3: Componentes.
4. Fase 4: US1 y US2.
5. **Parar y validar**: V1 y V2 de quickstart.md en el navegador, con AB 123 CD y AF 999 AA.

### Entrega incremental

1. Setup + Foundational + Componentes → la API nueva y los componentes, sin cambios visibles.
2. US1 + US2 → la pantalla del vehículo paginada y con búsqueda en el server (MVP).
3. US3 → "Mis vehículos" paginada.
4. US4 → los cambios en services con la página al día, probados en todos sus casos.
5. US5 → los estados de espera y error dentro de la lista y los casos de dos dispositivos.
6. Campo Email → en cualquier momento antes del cierre.
7. Polish y cierre → controles, recorrido del agente, README, verificaciones del dueño y mantenimiento.

### Con más de una persona

1. Juntas: Setup y Foundational (una en el server, otra en el client).
2. Después: una con los componentes y la Fase 4; otra con la Fase 8 (Campo Email), que no comparte archivos.
3. Las fases 5, 6 y 7, en orden, porque comparten el provider y las pantallas.

---

## Notes

- [P] = otros archivos y sin dependencias pendientes.
- [Story] relaciona cada tarea con su user story de spec.md.
- Cada historia se puede completar y probar por separado.
- Los tests fallan antes de implementar; cada bug lleva su test que falla antes de corregirlo.
- El dueño commitea a mano; ninguna tarea commitea.
- Parar en cualquier checkpoint para validar la historia por separado.
