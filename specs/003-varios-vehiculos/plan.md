# Implementation Plan: Guantera v3 — Varios vehículos en la misma cuenta

**Branch**: `003-varios-vehiculos` | **Date**: 2026-11-29 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/003-varios-vehiculos/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Con v3, una cuenta tiene de 0 a 20 vehículos, cada uno con sus services y su libreta. Al entrar se ve "Mis vehículos", con la patente y la cantidad de services de cada uno. Desde ahí se agrega un vehículo o se abre uno, que tiene su propia dirección, y se vuelve a la lista con un toque. La patente no se repite dentro de la cuenta, y las altas y bajas desde dos dispositivos a la vez no dejan patentes repetidas ni más de 20 vehículos.

**Enfoque técnico**: el mismo stack de v2, sin dependencias nuevas.

- **Base**: la migración `0003` saca el "un vehículo por cuenta" de `vehicles` y agrega `UNIQUE (account_id, plate)` para RN2. El máximo de RN1 lo controla un contador, `accounts.vehicle_count`, con `CHECK` de 0 a 20. Agregar un vehículo sube el contador y lo inserta en **una** sentencia, y eliminarlo lo baja en otra. Así CL5 (dos altas con 19) da una sola, sin transacciones ni reintentos. El vehículo de cada cuenta de v2 conserva su `id` y queda primero (FR-011).
- **API**: `GET /api/me` pasa a traer la lista resumida (`id`, `plate`, `recordCount`), y cada vehículo con sus services se pide con el endpoint nuevo `GET /api/vehicles/:vehicleId`. `POST /api/vehicles` agrega en lugar de reemplazar, es idempotente con `requestId` como el alta de services y suma `409 plateTaken` y `409 vehicleLimitReached`. Cada endpoint sigue con una cantidad fija de sentencias.
- **Client**: `#/` pasa a ser "Mis vehículos" (`MyVehiclesPage`, nueva), `#/vehiculos/nuevo` es Agregar vehículo (`AddVehiclePage`, sale de `PlatePage`), y `#/vehiculos/:vehicleId` es la pantalla del vehículo (`VehiclePage`, la `HomePage` de v2), con sus pantallas hijas debajo. "Entraste como", Cerrar sesión y Eliminar cuenta quedan solo en "Mis vehículos". La lista se pide cada vez que se entra a "Mis vehículos", y el vehículo, cada vez que se entra a su dirección.
- **Prueba de 1.000 dueños**: el sembrado y el script de k6 pasan al perfil de la spec: la mitad de las cuentas con 1 vehículo, la otra mitad con 20 de 100 services, y chequeos de aislamiento por cuenta y por vehículo.
- **Verificaciones pendientes de 002**: T159, T167–T177 y las comprobaciones de T178 y T179 se hacen sobre v3, con la guía de [quickstart.md](./quickstart.md#verificaciones-que-vienen-de-002).

La spec no tenía nada sin aclarar: este plan no la cambia.

## Technical Context

**Language/Version**: sin cambios. Client: TypeScript 5.9 y React 19 sobre Node.js 22. Server: TypeScript 5.9 strict con ESM sobre Node.js 24.

**Primary Dependencies**: sin dependencias nuevas en ningún paquete. Client: `react`, `react-dom`, `react-router`, `pdf-lib`. Server: `fastify` 5, `@fastify/cookie`, `@fastify/under-pressure`, `@fastify/type-provider-typebox` + `typebox`, `pg` 8, `@node-rs/argon2` y `nodemailer`.

**Storage**: PostgreSQL 18. La migración `server/migrations/0003_varios_vehiculos.sql` suma `accounts.vehicle_count` y `vehicles.request_id`, y cambia `UNIQUE (account_id)` por `UNIQUE (account_id, plate)` y `UNIQUE (account_id, request_id)` ([data-model.md](./data-model.md#migración-0003)). Las demás tablas, las copias y los tombstones no cambian.

**Testing**:

- **Server**: Jest + ts-jest con `app.inject()` contra PostgreSQL real. Suma consultas por endpoint con 0, 1 y 20 vehículos de 100 services, concurrencia de RN5 con el invariante del contador, y la migración sobre datos de v2 ([research R15](./research.md#r15-pruebas)).
- **Client**: Jest + Testing Library + jest-axe, con los services de red mockeados.
- **Carga**: k6 con el perfil nuevo ([research R13](./research.md#r13-prueba-de-1000-dueños-con-el-perfil-nuevo-rn4-ca17-sc-004)).
- **N+1**: lint, tests que cuentan consultas y `nplus1 scan` (T159 de 002).
- **Cobertura**: 70 % o más en los dos paquetes.
- **Manual**: [quickstart.md](./quickstart.md), V1–V13 y las verificaciones que vienen de 002.

**Target Platform**: sin cambios. Los navegadores de v1, y Linux con Docker Compose en los servidores del dueño.

**Project Type**: aplicación web con una SPA (client) y una API REST JSON (server) en el mismo origen.

**Performance Goals** (RN4, SC-003, SC-004):

- "Mis vehículos" en menos de 1 s con 1 vehículo y con 20 de 100 services, desde el ícono, en el celular de referencia con 4G.
- La lista de services de un vehículo en menos de 1 s desde que se lo toca, también en una cuenta con 20 vehículos.
- Con 1.000 dueños a la vez, p95 < 1 s para iniciar sesión, "Mis vehículos", elegir un vehículo, cargar, editar y eliminar un service, y agregar y eliminar un vehículo; p95 < 3 s para la libreta de 100 services. Ningún error y ningún dato de otra cuenta o de otro vehículo.
- Cada endpoint hace 1 a 3 sentencias, sin importar cuántos vehículos o services haya ([contracts/api.md](./contracts/api.md#consultas-por-endpoint)).

**Constraints**:

- Sin N+1 y cada regla de concurrencia en una sola sentencia atómica (CLAUDE.md).
- Errores como `{ code }`: el texto lo elige el client. Solo `apiService.ts` usa `fetch`.
- Textos exactos de la spec, en español de Argentina con voseo (FR-017).
- WCAG 2.2 AA, controles de 2,75 rem o más, 320 px y letra al 200 % (FR-017, SC-009).
- Sin comentarios ni secretos en el código (CLAUDE.md).
- La libreta no cambia: [contracts/libreta-pdf.md de v1](../001-libreta-services/contracts/libreta-pdf.md).

**Scale/Scope**:

- Hasta 20 vehículos por cuenta. La prueba usa 1.000 cuentas y unos 1.000.500 services.
- Client: 2 pantallas nuevas (`MyVehiclesPage`, `AddVehiclePage`), 1 renombrada (`HomePage` → `VehiclePage`), 2 borradas (`PlatePage`, `RootRoute`), cambios en 4 pantallas, en `VehicleRoute`, en `AccountRoute`, en el Provider y en `useRouter`.
- Server: 1 endpoint nuevo, 4 que cambian (`GET /api/me`, y `POST`, `PATCH` y `DELETE` de `/api/vehicles`), 1 migración, 2 códigos de error y 1 helper.

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principio (constitución 2.0.0)           | Cómo lo cumple el plan                                                                                                                                                                                                                                                                                                                                                                                                                             | Antes de Phase 0       | Después de Phase 1     |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- | ---------------------- |
| **1. Lo más simple que cumpla la spec**  | Sin dependencias nuevas ni tablas nuevas: `vehicles` sirve con dos índices y una columna. El orden de RN3 es el `id` que ya existe. No hay caché, ni selector de vehículos, ni columna de posición, ni contador de services. Dos decisiones agregan algo, el contador de vehículos y el `requestId` al agregar, y están justificadas en Complexity Tracking. Se acepta un interbloqueo rarísimo que PostgreSQL resuelve solo (research R5)        | ✅ (con justificación) | ✅ (con justificación) |
| **2. Español de Argentina**              | Los textos nuevos y el que cambia están copiados de la spec en `client/src/constants/texts.ts` ([contracts/ui.md](./contracts/ui.md#textos)). La cantidad usa `groupThousands` (`1.000 services`, CL11), sin `Intl`. Las rutas nuevas van en español (`#/vehiculos/…`). La API sigue sin textos para el dueño: los dos códigos nuevos los traduce el client                                                                                      | ✅                     | ✅                     |
| **3. Cero alcance fantasma**             | Solo lo que pide la spec. Quedan afuera, como dice la spec, el selector de vehículos, los apodos, ordenar o buscar, recordar el último vehículo y mover services. Lo que la spec no dice explícitamente sale de requisitos que sí están y está documentado: el `requestId` al agregar (FR-015 + FR-018 y FR-025 de v2, research R4), entrar directo a `#/vehiculos/nuevo` con 20 (RN1, contracts/ui.md) y adónde vuelven Guardar y Cancelar después de actualizar la pantalla (FR-005, research R9) | ✅                     | ✅                     |
| **4. Verificable sin leer código**       | [quickstart.md](./quickstart.md) relaciona cada CA, CL, SC y RN con una comprobación en la app (V1–V13), en el panel Red, en el reporte de k6 o en una restauración de prueba. Las verificaciones pendientes de 002 tienen su forma de hacerse sobre v3. Los datos de prueba se cargan con SQL, pero lo que se comprueba se ve en la app                                                                                                           | ✅                     | ✅                     |
| **5. Respeto por los datos del usuario** | No se pide ningún dato nuevo: el vehículo sigue teniendo solo la patente. Cada consulta sigue filtrada por la cuenta de la sesión: la dirección de un vehículo de otra cuenta responde `404` sin decir si existe, y el client muestra "No encontramos lo que buscás." sin datos (CL8). La prueba de carga comprueba que nadie recibe datos de otra cuenta ni services de otro vehículo. El registro de actividad sigue sin patentes                 | ✅                     | ✅                     |

**Convenciones de CLAUDE.md**: se mantienen las capas (`routes/` → `controllers/` → `services/` → `daos/` y `pages/` / `components/` / `helpers/` / `services/` / `contexts/`), los nombres (snake_case con sufijo en el server, PascalCase por página en el client), los objetos exportados por defecto, los tipos solo en `src/types/`, los tests espejo en `__tests__/`, sin comentarios (también en `0003_varios_vehiculos.sql`) y sin secretos.

**Resultado**: pasa en los dos momentos. No hay violaciones sin justificar.

## Project Structure

### Documentation (this feature)

```text
specs/003-varios-vehiculos/
├── spec.md              # Spec (sin cambios en este plan)
├── plan.md              # Este archivo
├── research.md          # Phase 0: decisiones R1–R16
├── data-model.md        # Phase 1: cambios en accounts y vehicles, migración 0003, operaciones y estados
├── quickstart.md        # Phase 1: controles, escenarios V1–V13 y verificaciones que vienen de 002
├── contracts/
│   ├── api.md           # Cambios sobre la API de v2: GET /api/me, GET /api/vehicles/:id, alta, errores y consultas
│   └── ui.md            # Textos, rutas, estado, Mis vehículos, Agregar vehículo y cambios en las pantallas de v2
├── checklists/
│   └── requirements.md  # Checklist de la spec
└── tasks.md             # Phase 2 (/speckit-tasks; no lo crea /speckit-plan)
```

Siguen vigentes [contracts/operations.md de v2](../002-cuentas-sincronizacion/contracts/operations.md) (sin cambios) y [contracts/libreta-pdf.md de v1](../001-libreta-services/contracts/libreta-pdf.md).

### Source Code (repository root)

Solo lo que cambia. El resto queda como en el [plan de v2](../002-cuentas-sincronizacion/plan.md#source-code-repository-root).

```text
.
├── CLAUDE.md                                   # Paso de mantenimiento al final (ver Fases)
├── specs/README.md                             # Mapa de specs: fila de 003 y notas 001 -> 003 y 002 -> 003
├── client/src/
│   ├── router/
│   │   ├── GuanteraRouter.tsx                  # Rutas de contracts/ui.md
│   │   ├── VehicleRoute.tsx                    # Carga el vehículo de :vehicleId; Cargando…, loadError o L8
│   │   ├── AccountRoute.tsx                    # Descarta la lista del arranque fuera de #/
│   │   └── RootRoute.tsx                       # Se borra
│   ├── pages/
│   │   ├── MyVehiclesPage/                     # Nueva: "Mis vehículos"
│   │   ├── AddVehiclePage/                     # Nueva, sale de PlatePage/ (se borra PlatePage/)
│   │   ├── VehiclePage/                        # HomePage/ renombrada: sin SessionBar, con Volver a Mis vehículos
│   │   ├── EditPlatePage/  ServiceRecordFormPage/  # Vehículo abierto, plateTaken, vuelta a la pantalla del vehículo
│   │   ├── NotFoundPage/                       # Botón Volver a Mis vehículos
│   │   └── DeleteAccountPage/                  # Texto nuevo
│   ├── contexts/GuanteraContext/GuanteraProvider.tsx  # { status, email, vehicles, vehicle } y acciones nuevas
│   ├── hooks/useRouter.tsx                     # goBack con destino de respaldo
│   ├── helpers/formatVehicleItem.ts            # Nuevo: "AB 123 CD · 5 services"
│   ├── helpers/parseRouteId.ts                 # Nuevo: valida el :vehicleId de la dirección
│   ├── services/vehicleService.ts              # getMe, getVehicle, addVehicle (con requestId)
│   ├── constants/texts.ts  vars.ts             # Textos de la spec; MAX_VEHICLES
│   └── types/                                  # VehicleSummary, Me, ActionFailure, NoticeKey, ApiErrorCode, ListResult, OpenResult, AddVehicleResult
├── client/__tests__/                           # Espejo de lo de arriba
└── server/
    ├── migrations/0003_varios_vehiculos.sql    # Nueva
    ├── load/seed.ts  load-test.js              # Perfil de research R13
    ├── src/
    │   ├── routes/vehicle.route.ts             # + GET /vehicles/:vehicleId
    │   ├── controllers/vehicle.controller.ts   # getVehicle; add responde 201 o 200
    │   ├── services/vehicle.service.ts         # getMe, getVehicle, add, updatePlate, delete
    │   ├── services/service_record.service.ts  # Usa dbErrorHelper
    │   ├── daos/vehicle.dao.ts                 # SQL de data-model.md
    │   ├── schemas/me.schema.ts  vehicle.schema.ts
    │   ├── helpers/db_error.helper.ts          # Nuevo: isUniqueViolation, isForeignKeyViolation
    │   ├── constants/codes.constant.ts  vars.constant.ts  # plateTaken, vehicleLimitReached, MAX_VEHICLES
    │   └── types/app.ts                        # VehicleSummary, Me
    └── __tests__/                              # routes (me, vehicle, concurrency), migrations, helpers
```

**Structure Decision**: los dos paquetes de v2, `client/` y `server/`, con sus capas. v3 no agrega carpetas: agrega una migración, un helper, un endpoint y dos pantallas, y renombra una. Las páginas renombradas se mueven con `git mv` cuando el dueño commitea, para conservar su historia.

## Fases de implementación

El detalle va en `tasks.md` (`/speckit-tasks`). Cada fase termina con los tests de los dos paquetes en verde. La app se puede usar en el navegador desde el final de la fase 3: entre la fase 2 y ese punto, el client de v2 no entiende el `GET /api/me` nuevo.

1. **Base de datos y tipos**: `0003_varios_vehiculos.sql` con su test sobre datos de v2 (FR-011, SC-007); `MAX_VEHICLES`, los dos códigos y los tipos nuevos en los dos paquetes; `dbErrorHelper`; los textos de [contracts/ui.md](./contracts/ui.md#textos).
2. **API**: `GET /api/me` resumido, `GET /api/vehicles/:vehicleId`, el alta con contador y `requestId`, `plateTaken` al corregir y el contador al eliminar, con los tests de reglas y de consultas por endpoint.
3. **User Stories 1 y 2 (P1)**: Provider, `vehicleService`, rutas, `VehicleRoute`, `MyVehiclesPage`, `AddVehiclePage`, `VehiclePage` y `NotFoundPage`. Es el producto mínimo de v3.
4. **User Stories 3 y 4 (P2)**: Volver a Mis vehículos, `goBack` con respaldo, la vuelta de los formularios y la libreta con `GET /api/vehicles/:vehicleId`.
5. **User Story 6 (P2)**: tests de concurrencia de RN5 en el server y los casos de vehículo eliminado en el client (research R11).
6. **User Story 5 (P3)**: `plateTaken` en Corregir patente, eliminar el vehículo hacia "Mis vehículos" y el texto nuevo de Eliminar cuenta.
7. **Operación**: sembrado y k6 con el perfil nuevo, y `nplus1 scan` (T159 de 002).
8. **Polish y cierre**:
   1. Lint, type-check, cobertura de 70 % o más y build en los dos paquetes, y el compose de producción.
   2. Verificaciones manuales de [quickstart.md](./quickstart.md): V1–V13 y las que vienen de 002 (T167–T177, con las comprobaciones de T178 y T179). Las hace el dueño.
   3. **Mantenimiento**: Actualizar CLAUDE.md con las decisiones de diseño y convenciones nuevas de esta feature, una línea por decisión, con referencia a la spec (p. ej. '[003] …'). No agregar entradas por agregar: solo información transversal y relevante para futuras features. Candidatas:
      - `[003]` Una cuenta tiene de 0 a 20 vehículos. El máximo es `accounts.vehicle_count` con `CHECK`: agregar o eliminar un vehículo lo mueve en la misma sentencia, y nunca se inserta en `vehicles` sin subirlo.
      - `[003]` La patente no se repite en la cuenta (`UNIQUE (account_id, plate)`). Los errores de restricción de PostgreSQL se traducen a códigos con `dbErrorHelper`.
      - `[003]` Agregar un vehículo también es idempotente con `requestId` (completa la línea de [002] sobre el alta de services).
      - `[003]` `GET /api/me` trae la lista resumida; cada vehículo con sus services se pide con `GET /api/vehicles/:vehicleId`.
      - `[003]` Cada vehículo tiene su dirección `#/vehiculos/:vehicleId`, por `id` y no por patente. Después de entrar siempre se va a "Mis vehículos" (`#/`).
      - La descripción de la primera línea de CLAUDE.md pasa a decir "de uno o más vehículos".

      En ese mismo paso, actualizar `specs/README.md`: la fila de 003 (número, nombre, qué aporta, estado y rama), las filas de 001 y 002 si cambia su estado, las notas `001 -> 003` y `002 -> 003`, y el fuera de alcance acumulado.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

Siguen vigentes las justificaciones de v1 (React y el algoritmo propio de la libreta) y de v2 (`requestId` de los services, contenedor `backup` con tombstones, dos versiones de Node y validaciones repetidas en el client y en el server). Ver el [plan de v2](../002-cuentas-sincronizacion/plan.md#complexity-tracking).

| Violation                                                                             | Why Needed                                                                                                                                                                                                                                                                                            | Simpler Alternative Rejected Because                                                                                                                                                                                                                                                                                                               |
| ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Contador `accounts.vehicle_count`, un dato derivado (principio 1; research R2)        | CL5 pide que, con 19 vehículos y dos altas a la vez, se agregue una sola, y CLAUDE.md pide cada regla de concurrencia en una sola sentencia. Subir el contador con `WHERE vehicle_count < 20` bloquea la fila de la cuenta y hace que la segunda alta vea 20. El `CHECK` impide pasar de 20 aunque una sentencia estuviera mal | Contar con `SELECT count(*)` en la misma sentencia lee la foto del principio y deja pasar las dos altas, también con `FOR UPDATE` sobre la cuenta. Un lock por cuenta y después contar son dos sentencias y una transacción. `SERIALIZABLE` necesita reintentos. Un trigger esconde la regla en la base. El contador lo mueven solo dos sentencias, y los tests comprueban que coincide |
| `requestId` para que agregar un vehículo sea idempotente (principios 1 y 3; research R4) | En 4G, el alta puede llegar y perderse la respuesta. El dueño ve "No se pudo guardar…" (CL18), vuelve a tocar Guardar y, sin `requestId`, vería "Ya tenés un vehículo con esa patente." de un vehículo que le dijeron que no se guardó. Con el `requestId`, el segundo intento abre ese vehículo                         | Sin `requestId`, RN2 evita el vehículo repetido, pero el dueño recibe dos mensajes que se contradicen. Buscar la patente en el client después de `plateTaken` no distingue la repetición propia del alta desde otro dispositivo, que CA14 pide mostrar como repetida. Es la misma columna e índice que ya usan los services                         |
