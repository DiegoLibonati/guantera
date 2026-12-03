# Implementation Plan: Guantera v5 — Listas paginadas

**Branch**: `005-listas-paginadas` | **Date**: 2026-12-01 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/005-listas-paginadas/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

v5 muestra "Mis vehículos" de a 12 y los services de cada vehículo de a 10, con un mismo paginador ("Anterior", "Página X de Y", "Siguiente"). La búsqueda y el filtro por año siguen buscando en todos los services del vehículo. Cada página se pide al mostrarla. Después de guardar o eliminar un service, la ventana espera la página al día. La libreta no cambia.

**Enfoque técnico**: la búsqueda y el orden pasan del client al server.

- **Páginas en el server**: `LIMIT`/`OFFSET` con los totales, la página corregida (RN6) y el año aplicado en la misma sentencia. Cada lectura sigue haciendo una sola sentencia además de la sesión ([research R1, R4](./research.md)).
- **API** ([contracts/api.md](./contracts/api.md)):
  - `GET /api/me?page=N` trae la cuenta y una página de vehículos con `vehicleCount`, `page` y `pageCount`.
  - `POST /api/vehicles/:vehicleId/services/search` (nuevo) trae la cabecera del vehículo y una página de services, con o sin búsqueda y año. Es `POST` porque lo que se escribe no puede quedar en ningún registro, tampoco en el del proxy del servidor (FR-015, R2, R12).
  - `GET /api/vehicles/:vehicleId/services/:serviceId` (nuevo) trae un service para la ventana de editar cuando no está en la página (CL13, R11).
  - `GET /api/vehicles/:vehicleId` queda solo para la libreta.
- **Búsqueda igual a v4**: las palabras se arman en el server con una copia del helper del client. "Qué se hizo" se normaliza en SQL con `normalize(…, NFD)` y la colación `pg_c_utf8`. Un test de paridad recorre los 219 caracteres admitidos (R3).
- **Orden e índice**: el server ordena como RN6 de v1, con un índice nuevo en ese orden. Es la única migración, y no agrega datos (R5).
- **Client**:
  - `GuanteraProvider` guarda la página que se ve y la última vista pedida, y descarta las respuestas viejas (R6).
  - Guardar y eliminar vuelven a pedir la vista que se ve antes de cerrar la ventana (R7).
  - `Paginator` y `PagedList` son comunes a las dos listas: disposición, foco, desplazamiento y anuncios (R8, R9).
  - La búsqueda espera 300 ms sin escribir (R10).
- **Campo Email**: pasa a ser de texto con el teclado de email, por decisión del dueño al planificar (R14).
- **Lo que viene de v4**: T090–T116, los 48 px en el celular real y T069 se hacen sobre v5 ([quickstart.md](./quickstart.md#verificaciones-que-vienen-de-004)).

## Technical Context

**Language/Version**: sin cambios. Client: TypeScript 5.9 y React 19 sobre Node.js 22. Server: TypeScript 5.9 strict con ESM sobre Node.js 24.

**Primary Dependencies**: sin dependencias nuevas en ningún paquete. Client: `react`, `react-dom`, `react-router`, `pdf-lib`, `@pdf-lib/fontkit` y `lucide-react`. Server: Fastify 5, TypeBox y `pg`.

**Storage**: PostgreSQL 18, sin tablas ni columnas nuevas. La migración `0004_listas_paginadas.sql` agrega el índice `services (vehicle_id, date DESC, km DESC, id DESC)` ([data-model.md](./data-model.md#migración-0004)). La búsqueda usa `normalize()` y la colación `pg_c_utf8` del proveedor `builtin`, que vienen con PostgreSQL 17 y 18, sin extensiones.

**Testing**:

- **Server**: Jest con `app.inject()` contra PostgreSQL real. Prueba las páginas, RN6, el año sin services, la paridad de la normalización, el aislamiento entre cuentas y vehículos, los errores, el registro sin el texto buscado y una sentencia por lectura ([research R15](./research.md#r15-pruebas)).
- **Client**: Jest + Testing Library + jest-axe, con temporizadores falsos para la pausa de la búsqueda y un `scrollIntoView` de prueba.
- **Carga**: k6 con el perfil nuevo (R13).
- **Cobertura**: 70 % o más en los dos paquetes.
- **Manual**: [quickstart.md](./quickstart.md), V1–V12 y las verificaciones que vienen de 004.

**Target Platform**: sin cambios. Los navegadores de v1, en celular y computadora, y Linux con Docker Compose en los servidores del dueño.

**Project Type**: aplicación web con una SPA (client) y una API REST JSON (server) en el mismo origen.

**Performance Goals** (RN8, SC-001, SC-002):

- Con 1.000 services en un vehículo, la primera página, cada cambio de página, cada búsqueda y cada filtro tardan menos de 1 s en el celular de referencia con 4G.
- En la prueba de 1.000 dueños, el 95 % de cada acción tarda menos de su tiempo, sin errores.
- Guardar, editar y eliminar, con la página al día incluida, tardan menos de 1 s.
- "Mis vehículos" y la libreta mantienen sus tiempos.

**Constraints**:

- Sin N+1 y una cantidad fija de sentencias por endpoint: una por lectura (CLAUDE.md).
- Cada página se pide al mostrarla y trae solo esa página (FR-005).
- Lo que se escribe en la búsqueda no queda en ningún registro (FR-015).
- La búsqueda encuentra exactamente lo mismo que en v4 (RN13–RN15 de v4).
- La página no va en la dirección ni en el historial (RN4).
- Textos exactos de la spec, en español de Argentina; números con `groupThousands`, sin `Intl`.
- WCAG 2.2 AA, 320 px y letra al 200 % (FR-013).
- Ningún valor suelto en los `.css`: las distancias nuevas son variables por uso.
- Sin comentarios ni secretos (CLAUDE.md).

**Scale/Scope**:

- **Client**:
  - Componentes: 2 nuevos (`Paginator`, `PagedList`) y 2 que cambian (`ServiceRecordFilters`, `TextField`).
  - Helpers: 1 nuevo (`searchTerms`) que reemplaza a `filterServiceRecords`, y una función que se borra (`sortServiceRecordsForList`).
  - Pantallas que cambian: 7 (`MyVehiclesPage`, `AddVehiclePage`, `VehiclePage`, `ServiceRecordFormPage` y las tres del Email).
  - Además: `GuanteraProvider`, `VehicleRoute`, `vehicleService`, tipos, textos, constantes y `global.css`.
- **Server**:
  - 1 migración.
  - 2 endpoints nuevos y 1 que cambia, con su ruta, controlador, service, DAO y esquemas.
  - 1 helper nuevo (`search.helper.ts`), constantes y tipos.
  - `seed.ts`, `load-test.js` y el README.

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principio (constitución 2.0.0)           | Cómo lo cumple el plan | Antes de Phase 0 | Después de Phase 1 |
| ---------------------------------------- | ---------------------- | ---------------- | ------------------ |
| **1. Lo más simple que cumpla la spec**  | Sin dependencias nuevas. Paginación con `OFFSET` y los totales en la misma sentencia, sin cursores ni cachés. La libreta sigue con el endpoint que ya tiene. El estado sigue en el `GuanteraProvider` de siempre, sin biblioteca de datos. Un solo componente para las dos listas. Lo que no es lo más corto se explica por la spec: el `POST` para buscar, por FR-015 (R2); el índice, por RN8 con 1.000 services (R5); la búsqueda en SQL en lugar de traer todo, por FR-005 y RN8 (R3) | ✅ | ✅ |
| **2. Español de Argentina**              | "Anterior", "Siguiente" y "Página X de Y" copiados de la spec en `texts.ts` ([contracts/ui.md](./contracts/ui.md#textos)). Los números del paginador usan `groupThousands` ("Página 1 de 1.000"). La normalización usa `String.prototype.normalize` y `normalize()` de SQL, no `Intl` | ✅ | ✅ |
| **3. Cero alcance fantasma**             | Solo lo de la spec. La decisión que la spec le pasaba a v5, el campo Email, la tomó el dueño (Clarifications). Lo que el plan decide por su cuenta sale de requisitos que sí están: el `POST` (FR-015), la ventana que pide su service (CL13), la corrección de página y año en el server (RN4, RN6), el error cuando falla la página después de guardar (RN5), el límite de 500 caracteres de la búsqueda, que no cambia lo que encuentra (R3), y el paginador sin nombre propio para el lector de pantalla, porque la spec no da ese texto (R8) | ✅ | ✅ |
| **4. Verificable sin leer código**       | [quickstart.md](./quickstart.md) relaciona cada CA, CL y SC con una comprobación en la app (V1–V12): "Slow 4G" y "Offline" de DevTools, el lector de pantalla, el cronómetro en el celular de referencia, k6 y los registros de Docker para FR-015 (V10). Las verificaciones de v4 dicen cómo leerse sobre v5 | ✅ | ✅ |
| **5. Respeto por los datos del usuario** | No se pide ni se guarda ningún dato nuevo, y la página no se guarda en ningún lado. Lo que se escribe para buscar viaja solo en el cuerpo, no se guarda y no queda en registros (FR-015, R12). Cada sentencia filtra por la cuenta de la sesión y por el vehículo; los tests y la prueba de carga comprueban que ninguna página trae datos de otra cuenta ni services de otro vehículo | ✅ | ✅ |

**Convenciones de CLAUDE.md**:

- Se mantienen las capas: `pages/` orquesta, `components/` presenta, `helpers/` reglas puras, `services/` E/S y `contexts/` estado en el client; `routes/` → `controllers/` → `services/` → `daos/` en el server.
- Se mantienen también:
  - un `.tsx` + `.css` por componente en su carpeta PascalCase;
  - los objetos exportados por defecto y los helpers con varias funciones como un solo objeto (`searchTerms`, `searchHelper`);
  - los tipos solo en `src/types/` y los códigos en `codes.constant.ts`;
  - la validación repetida en client y server, sin paquete compartido;
  - los tests espejo en `__tests__/`, sin comentarios y sin secretos.
- La migración nueva no inserta en `vehicles`, así que no toca el contador.

**Resultado**: pasa en los dos momentos. No hay violaciones que justificar.

## Project Structure

### Documentation (this feature)

```text
specs/005-listas-paginadas/
├── spec.md              # Spec (este plan sumó la decisión del dueño sobre el campo Email)
├── plan.md              # Este archivo
├── research.md          # Phase 0: decisiones R1–R16
├── data-model.md        # Phase 1: tamaños y reglas, migración 0004, SQL de las páginas, búsqueda, validación y estado del client
├── quickstart.md        # Phase 1: controles, datos de prueba, escenarios V1–V12 y verificaciones que vienen de 004
├── contracts/
│   ├── api.md           # Cambios sobre la API de v4: GET /api/me?page, services/search, services/:serviceId
│   └── ui.md            # Paginator, PagedList, pantallas, ventanas, textos, campo Email, foco y accesibilidad
├── checklists/
│   └── requirements.md  # Checklist de la spec
└── tasks.md             # Phase 2 (/speckit-tasks; no lo crea /speckit-plan)
```

Este plan también actualizó [specs/README.md](../README.md): la fila de 005, la de 002 y la nota `002 -> 005`. Siguen vigentes [contracts/libreta-pdf.md de v1](../001-libreta-services/contracts/libreta-pdf.md) y [contracts/operations.md de v2](../002-cuentas-sincronizacion/contracts/operations.md).

### Source Code (repository root)

Solo lo que cambia. El resto queda como en el [plan de v4](../004-diseno-busqueda/plan.md#source-code-repository-root).

```text
.
├── CLAUDE.md                                   # Paso de mantenimiento al final (ver Fases)
├── README.md                                   # FR-015 y el proxy del servidor; perfil nuevo de la prueba de carga
├── specs/README.md                             # Mapa de specs (actualizado al planificar y otra vez al cerrar)
├── client/
│   ├── src/
│   │   ├── styles/global.css                   # --paginator-gap y --paginator-row-gap
│   │   ├── components/
│   │   │   ├── Paginator/  PagedList/          # Nuevos
│   │   │   ├── ServiceRecordFilters/           # years numéricos, matchCount/recordCount, maxLength
│   │   │   └── TextField/                      # inputMode "email"
│   │   ├── pages/
│   │   │   ├── MyVehiclesPage/                 # PagedList, vehicleList, máximo con vehicleCount
│   │   │   ├── AddVehiclePage/                 # Máximo de 20 con vehicleCount
│   │   │   ├── VehiclePage/                    # PagedList, búsqueda con pausa, año aplicado, datos de la respuesta
│   │   │   ├── ServiceRecordFormPage/          # Pide el service si no está en la página (CL13)
│   │   │   └── LoginPage/  SignupPage/  RecoverPasswordPage/   # Campo Email (R14)
│   │   ├── router/VehicleRoute.tsx             # openVehicle con la página 1; patente de vehicleList
│   │   ├── contexts/GuanteraContext/GuanteraProvider.tsx  # vehicleList, VehicleRecordsPage, vistas, número de pedido
│   │   ├── services/vehicleService.ts          # getMe(page), searchRecords, getRecord
│   │   ├── helpers/searchTerms.ts              # Nuevo (reemplaza filterServiceRecords.ts)
│   │   ├── helpers/sortServiceRecords.ts       # Sin sortServiceRecordsForList
│   │   ├── constants/texts.ts  vars.ts         # previousPage, nextPage, pageStatus; SEARCH_DEBOUNCE_MS, SEARCH_QUERY_MAX_CHARS
│   │   └── types/                              # Me, VehicleList, VehicleRecordsPage, RecordsView, ListStatus, props y contexto
│   └── __tests__/                              # Espejo de lo de arriba; scrollIntoView en jest.setup.ts
└── server/
    ├── migrations/0004_listas_paginadas.sql    # Índice en el orden de RN3
    ├── src/routes/me.route.ts  service_record.route.ts
    ├── src/controllers/me.controller.ts  service_record.controller.ts
    ├── src/services/vehicle.service.ts  service_record.service.ts
    ├── src/daos/vehicle.dao.ts  service_record.dao.ts   # findMe(page), search, findById
    ├── src/schemas/me.schema.ts  service_record.schema.ts
    ├── src/helpers/search.helper.ts            # Nuevo (copia de searchTerms del client)
    ├── src/constants/vars.constant.ts          # Tamaños de página, límites de la búsqueda y WORK_DONE_SEARCH_SQL
    ├── src/types/app.ts                        # Me, VehicleRecordsPage, ServiceSearch
    ├── __tests__/routes/  helpers/             # me, service_search (nuevo), service_record (get), search.helper con la paridad
    └── load/seed.ts  load-test.js              # Perfil de research R13
```

**Structure Decision**: los dos paquetes de v4, `client/` y `server/`, con sus capas. v5 no agrega carpetas de primer nivel. Los endpoints nuevos van en las rutas de services, porque su dirección es `/vehicles/:vehicleId/services/…`. Las dos listas comparten `PagedList` y `Paginator`, en `components/`.

## Fases de implementación

El detalle va en `tasks.md` (`/speckit-tasks`). Cada fase termina con los tests de los dos paquetes en verde, y la app se puede usar en el navegador al final de cada una.

1. **Base**:
   - la migración `0004`;
   - las constantes, los tipos y los textos de [contracts/ui.md](./contracts/ui.md#textos);
   - `searchHelper` en el server y `searchTerms` en el client, con los mismos casos de prueba;
   - las variables `--paginator-gap` y `--paginator-row-gap`;
   - el `scrollIntoView` de prueba en `jest.setup.ts`.
2. **API**, con sus tests y el conteo de sentencias ([contracts/api.md](./contracts/api.md)):
   - `GET /api/me?page=N`;
   - `POST /api/vehicles/:vehicleId/services/search`, con el test de paridad de la normalización y el del registro sin el texto buscado;
   - `GET /api/vehicles/:vehicleId/services/:serviceId`;
   - `seed.ts` y `load-test.js` con el perfil de R13.
3. **Componentes**: `Paginator` y `PagedList`, con jest-axe. `ServiceRecordFilters` cambia en la fase 4 y `TextField` en la 8, junto con las pantallas que los usan, así el type-check pasa al final de cada fase.
4. **User Stories 1 y 2 (P1)**:
   - `vehicleService` y `GuanteraProvider` con `VehicleRecordsPage`, `changeRecordsPage`, `searchRecords`, `retryRecords` y el número de pedido;
   - `addRecord`, `updateRecord` y `deleteRecord` vuelven a pedir la vista que se ve antes de devolver (research R7), porque con la lista de a páginas ya no se puede corregir la lista en el client como en v4;
   - `VehicleRoute` con la página 1;
   - `ServiceRecordFilters` con años numéricos y `maxLength`; `VehiclePage` con `PagedList`, los valores de FR-007 tomados de la respuesta, la pausa de 300 ms, el año aplicado y la libreta sin cambios;
   - la ventana de editar que pide su service (CL13).
   
   Es el producto mínimo de v5.
5. **User Story 3 (P2)**: `vehicleList` y `showVehiclesPage` (con su propio número de pedido) en el provider; `MyVehiclesPage` con `PagedList` y el botón que no se va al cambiar de página; el máximo de 20 con `vehicleCount` en `MyVehiclesPage` y en `AddVehiclePage`.
6. **User Story 4 (P2)**: los escenarios de US4 sobre la página al día que deja la fase 4; `serviceNotFound` también vuelve a pedir la vista que se ve, y se suma el error sin conexión al pedir la página después del cambio (research R7).
7. **User Story 5 (P3)**: "No se pudo cargar." dentro de la lista con Reintentar de la misma página, CL9, CL14 y CL16, y los casos de dos dispositivos con los tests del provider.
8. **Campo Email** (research R14): `TextField` con `inputMode="email"` y las tres pantallas sin sesión, con jest-axe sin excepciones.
9. **Polish y cierre**:
   1. Lint, type-check, cobertura de 70 % o más y build en los dos paquetes, y la imagen de producción. `nplus1 scan` otra vez (T069). Un recorrido de un agente en Chrome de escritorio con lo que se pueda probar ahí: las dos listas a 320, 800 y 1280 px, "Slow 4G" y "Offline", y la cuenta `v4-agente@guantera.test` con AF 999 AA.
   2. README: el proxy del servidor no tiene que anotar cuerpos (FR-015), y el perfil nuevo de la prueba de carga.
   3. Verificaciones manuales de [quickstart.md](./quickstart.md): V1–V12, las de 004 (T090–T116, con las de 003 y 002) y los 48 px en el celular real. Las hace el dueño.
   4. **Mantenimiento**: Actualizar CLAUDE.md con las decisiones de diseño y convenciones nuevas de esta feature, una línea por decisión, con referencia a la spec (p. ej. '[003] …'). No agregar entradas por agregar: solo información transversal y relevante para futuras features. Candidatas:
      - `[005]` Listas paginadas en el server: `GET /api/me?page=N` (12 vehículos) y `POST /api/vehicles/:vehicleId/services/search` (10 services, con búsqueda y año) traen la página, los totales, `page` y `pageCount` en una sentencia. El server corrige la página que ya no existe y el año sin services, y el client no conoce los tamaños.
      - `[005]` Lo que el dueño escribe para buscar va en el cuerpo de un `POST`, nunca en la dirección ni en un registro. La normalización de "Qué se hizo" en SQL (`normalize` NFD, sin U+0300–U+036F, `lower` con `pg_c_utf8`) es igual a `searchHelper` y `searchTerms`, y la cuida un test de paridad.
      - `[005]` Toda lista paginada usa `PagedList` y `Paginator`. La página sale de la respuesta: no va en la dirección ni en el historial.
      - `[005]` En `GuanteraProvider`, solo la respuesta más nueva de services cambia la pantalla. Después de guardar o eliminar un service, la ventana espera la vista que se ve, pedida otra vez.
      - `[005]` Los campos de email son `type="text"` con `inputMode="email"` y `autoComplete="username"`.
      - La línea `[003]` de `GET /api/me` pasa a decir que trae una página, y que `GET /api/vehicles/:vehicleId`, con todos los services, queda para la libreta.
      - La línea `[004]` de `lastRecord` pasa a decir que la búsqueda y el filtro corren en el server desde `[005]`.

      En ese mismo paso, actualizar `specs/README.md`:
      - la fila de 005 (número, nombre, qué aporta, estado y rama);
      - las filas de 002, 003 y 004 si cambia su estado;
      - las notas `002 -> 005`, `003 -> 005` y `004 -> 005`, con lo que haya cambiado al implementar;
      - el fuera de alcance acumulado.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

Siguen vigentes las justificaciones de v1 a v4 (ver el [plan de v4](../004-diseno-busqueda/plan.md#complexity-tracking)). v5 no agrega violaciones: no suma dependencias, capas ni paquetes. Las dos decisiones que no son las más cortas, el `POST` para buscar y el índice, salen de requisitos de la spec (FR-015 y RN8) y están en research R2 y R5.
