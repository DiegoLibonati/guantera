# Implementation Plan: Guantera v9 — Kilometraje actual

**Branch**: `009-kilometraje-actual` | **Date**: 2026-12-09 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/009-kilometraje-actual/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

v9 suma un dato a cada vehículo: el kilometraje actual, con la fecha en que se actualizó. El dueño lo actualiza a mano desde una tarjeta nueva de la pantalla del vehículo, en la ventana "Actualizar kilometraje" (`#/vehicles/{vehículo}/mileage`). También sube solo al agregar un service con más kilómetros, o al editar uno si la edición le sube los kilómetros por encima del actual. Se ve en esa tarjeta, en la tarjeta de "Mis vehículos" (sin la fecha) y en la portada de la libreta. Los vehículos de v8 con services arrancan con el del service de más kilómetros.

**Enfoque técnico**:

- **Datos**: dos columnas en `vehicles`, `current_km` y `current_km_date`, con un `CHECK` de "las dos o ninguna". La migración `0006` las llena con el service de más kilómetros y, si empatan, la fecha más reciente ([data-model.md](./data-model.md#migración-0006), research R1, R2).
- **API** ([contracts/api.md](./contracts/api.md)):
  - `PUT /api/vehicles/:vehicleId/mileage` con `{ km, date }`: un `UPDATE` que pisa el valor (gana el último). La fecha es la de hoy del dispositivo (R3, R4).
  - El alta de un service sube el kilometraje en su misma sentencia, solo si el `INSERT` se hizo: un reintento con el mismo `requestId` no vuelve a subir (R5).
  - La edición bloquea el service, lee los kilómetros guardados y sube el vehículo solo si la edición los cambió y supera al actual, en su misma sentencia (R6).
  - Eliminar no cambia (R7).
  - `GET /api/me`, la búsqueda de services y `GET /api/vehicles/:vehicleId` suman `currentMileage`, leído de la fila que ya leen (R8).
- **Client** ([contracts/ui.md](./contracts/ui.md)):
  - `MileageCard` en `VehiclePage`, debajo del encabezado, con un `<dl>` y el botón de texto con el lápiz (R10).
  - `UpdateMileagePage`, ventana hija de la pantalla, armada como "Corregir patente", con `parseKm` y `getToday()` (R9).
  - Una línea más en `VehicleCard`, con el nombre del dato para el lector de pantalla (R11).
  - `updateMileage` en `GuanteraProvider` (R13).
  - La portada de la libreta suma su línea, y su contrato, que vive en 001, ya está actualizado (R12).
- **Carga**: `load-test.js` suma la acción `mileage`, y `seed.ts` llena el kilometraje de los vehículos sembrados (R14).
- **Lo que viene de 008**: T046–T050 y T052–T112, salvo las hechas, se hacen sobre v9 ([quickstart.md](./quickstart.md#verificaciones-que-vienen-de-008), R16).

## Technical Context

**Language/Version**: sin cambios. Client: TypeScript 5.9 y React 19 sobre Node.js 22. Server: TypeScript 5.9 strict con ESM sobre Node.js 24.

**Primary Dependencies**: sin dependencias nuevas en ningún paquete. Client: `react`, `react-dom`, `react-router`, `pdf-lib`, `@pdf-lib/fontkit` y `lucide-react` (`Pencil`, que ya usa "Corregir patente"). Server: Fastify 5, TypeBox, `pg`, `@node-rs/argon2` y `nodemailer`.

**Storage**: PostgreSQL 18. La migración `0006_kilometraje_actual.sql` suma `vehicles.current_km` y `vehicles.current_km_date`, con sus `CHECK`, y las llena desde los services ([data-model.md](./data-model.md#migración-0006)). No toca `accounts`, `services` ni las demás tablas, y no inserta en `vehicles`.

**Testing**:

- **Server**: Jest con `app.inject()` contra PostgreSQL real. La migración sobre una base de v8, `PUT .../mileage` con cada error, la subida al agregar y al editar con cada caso de la spec, el reintento, eliminar, las dos carreras, las tres lecturas y el conteo de sentencias ([research R15](./research.md#r15-pruebas)).
- **Client**: Jest + Testing Library + jest-axe, con `renderAppStrict` para montar la app en una dirección: la tarjeta, la ventana, `VehicleCard`, `VehiclePage`, el provider, el service, la libreta y el control de las rutas.
- **Carga**: k6 con la acción `mileage` (R14).
- **Cobertura**: 70 % o más en los dos paquetes.
- **Disposición**: Chrome de escritorio con `<iframe>` del mismo origen, a 320 px con la letra al 200 % ([005]).
- **Manual**: [quickstart.md](./quickstart.md), V1–V10 y las verificaciones que vienen de 008.

**Target Platform**: sin cambios. Los navegadores de los últimos 2 años de v1, en celular y computadora, y Linux con Docker Compose en los servidores del dueño.

**Project Type**: aplicación web con una SPA (client) y una API REST JSON (server) en el mismo origen.

**Performance Goals** (RN8, SC-001, SC-004, SC-005):

- Guardar el kilometraje: menos de 1 s desde "Guardar" hasta el aviso, en el celular de referencia con 4G.
- Guardar, editar y eliminar un service siguen por debajo de 1 s, también cuando suben el kilometraje.
- "Mis vehículos" y la pantalla del vehículo no cambian sus tiempos: las lecturas no suman consultas. La libreta, menos de 3 s.
- Con 1.000 dueños, el 95 % de cada acción por debajo de su tiempo, también `mileage`, sin errores.

**Constraints**:

- Sin N+1 y una cantidad fija de sentencias por endpoint ([contracts/api.md](./contracts/api.md#consultas-por-endpoint)), ninguna en un bucle (CLAUDE.md).
- Cada regla de concurrencia, una sola sentencia atómica: la carga a mano (CL6), la subida al agregar (R5) y la subida al editar (R6), cada una aplicada sobre lo guardado en ese momento (CL13). La edición bloquea el vehículo antes que el service, en el mismo orden que eliminar el vehículo o la cuenta (R6).
- `accounts.vehicle_count` no cambia: nada inserta en `vehicles`, tampoco la migración ni el sembrado ([003]).
- Textos exactos de la spec, en español de Argentina, con `45.000 km` y `DD/MM/AAAA` de los helpers propios. La dirección nueva, en inglés.
- WCAG 2.2 AA, 320 px y letra al 200 % (FR-010).
- Solo colores de RN1 de v4 y medidas en `rem`, sin valores sueltos en los `.css`: la letra del valor es una variable por uso ([004], [008]).
- Sin comentarios ni secretos (CLAUDE.md).

**Scale/Scope**:

- **Client**:
  - **Nuevos**: `components/MileageCard/` y `pages/UpdateMileagePage/`, cada uno con `.tsx` y `.css`.
  - **Cambian**:
    - pantallas y componentes: `VehiclePage`, `VehicleCard` (`.tsx` y `.css`);
    - router: `GuanteraRouter` (la ruta `mileage`);
    - estado y E/S: `GuanteraProvider`, `vehicleService`;
    - libreta: `buildLogbookContent`, `logbookPdfService`;
    - además: `texts.ts`, `global.css` (`--font-size-mileage`), `vars.ts` (renglones de la portada) y `types/` (`app.ts`, `contexts.ts`, `props.ts`).
  - **Tests**: los nuevos de `MileageCard` y `UpdateMileagePage`, y los que cambian de `VehiclePage`, `VehicleCard`, `GuanteraProvider`, `vehicleService`, `buildLogbookContent`, `logbookPdfService` y `GuanteraRouter.addresses`. Los mocks de `Me`, `VehicleRecordsPage` y `Vehicle` suman `currentMileage`.
- **Server**:
  - 1 migración.
  - 1 endpoint nuevo en `vehicle.route.ts`, con su controlador, service, DAO y esquemas.
  - Cambian `ServiceRecordDAO` (`create`, `update`, `search`), `VehicleDAO` (`findMe`, `findById`), los esquemas `me`, `service_record` y `vehicle`, y `types/app.ts`.
  - `load-test.js`, `seed.ts` y el README.
  - **Tests**: `mileage.route.test.ts` (nuevo), y cambian `migrate`, `service_record.route`, `concurrency.route`, `me.route`, `service_search.route` y `vehicle.route`.

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principio (constitución 2.0.1) | Cómo lo cumple el plan | Antes de Phase 0 | Después de Phase 1 |
| --- | --- | --- | --- |
| **1. Lo más simple que cumpla la spec** | Sin dependencias nuevas. Dos columnas en la tabla que ya existe, en lugar de una tabla nueva o un trigger (R1). Un endpoint con una sentencia (R3). La subida va dentro de las sentencias que ya existen, sin sumar consultas (R5, R6). Las lecturas suman dos columnas de la fila que ya leen, con un solo formato del dato (R8). La ventana y la tarjeta reusan `EditPlatePage`, `TextField`, `parseKm`, `Action` y los estilos de las tarjetas de "Mi perfil" (R9, R10). Lo que no es lo más corto sale de la spec y está en research: el bloqueo del service al editar, para comparar contra lo guardado (R6, RN7 y la aclaración del 2026-12-08) | ✅ | ✅ |
| **2. Español de Argentina** | Los ocho textos nuevos copiados tal cual de la spec en `texts.ts` ([contracts/ui.md](./contracts/ui.md#textos)), con voseo. Los kilómetros con `formatKm` (`52.300 km`) y las fechas con `formatDate` (`08/12/2026`), sin `Intl`. La dirección nueva, `mileage`, en inglés, como pide el principio desde 2.0.1 | ✅ | ✅ |
| **3. Cero alcance fantasma** | Solo lo de la spec y sus aclaraciones. Lo que el plan decide por su cuenta es técnico y sale de requisitos que sí están: el endpoint (R3), la fecha que manda el dispositivo, por Assumptions (R4), que un reintento no vuelva a subir (R5) y el `<dl>` de la tarjeta, por el orden de lectura de RN4 (R10). No suma historial, avisos por bajar el número, el kilometraje al agregar un vehículo ni la fecha en "Mis vehículos" (Fuera de alcance). La libreta suma solo su línea | ✅ | ✅ |
| **4. Verificable sin leer código** | [quickstart.md](./quickstart.md) relaciona cada CA, CL y SC con una comprobación en la app (V1–V10): la tarjeta, la ventana, los services que lo suben, los datos de v8 preparados antes de publicar, DevTools para medir la letra, "Offline" y "Slow 4G", dos dispositivos, el lector de pantalla, el verificador de contraste, el cronómetro, la libreta y k6. CA15 se comprueba con la libreta de cualquier vehículo con services, que desde v9 siempre lleva la línea (R12). La portada sin kilometraje de RN6 no se da usando la app y no es un criterio de aceptación: la cuidan los tests de `buildLogbookContent` y de la portada | ✅ | ✅ |
| **5. Respeto por los datos del usuario** | El kilometraje es un dato del vehículo, no de la persona. Nada lo pide: agregar un vehículo no lo pide, y el dueño lo carga si quiere (Assumptions). Se guarda un solo valor, sin historial (RN1), se borra con el vehículo y con la cuenta, y va en las copias como el resto. Cada sentencia filtra por la cuenta de la sesión; la prueba de carga comprueba que nadie recibe datos de otra cuenta | ✅ | ✅ |

**Convenciones de CLAUDE.md**:

- Se mantienen las capas: `pages/` orquesta (`UpdateMileagePage`, `VehiclePage`), `components/` presenta (`MileageCard`, `VehicleCard`), `helpers/` reglas puras (`parseKm`, `formatKm`, `buildLogbookContent`), `services/` E/S y `contexts/` estado en el client; `routes/` → `controllers/` → `services/` → `daos/` en el server.
- Se mantienen también:
  - un `.tsx` + `.css` por componente o página en su carpeta PascalCase, y archivos en snake_case con sufijo en el server;
  - los objetos exportados por defecto y los tipos solo en `src/types/`;
  - los códigos en `codes.constant.ts` (ninguno nuevo) y ningún literal suelto en `src/`;
  - la validación repetida en client y server, sin paquete compartido;
  - las ventanas como rutas hijas dentro de `Window`, que se cierran con `goBack` y heredan el `search` de su pantalla ([004], [005]);
  - las variables por uso en `global.css` y las medidas en `rem` ([004], [008]);
  - los íconos con `Icon` y `lucide-react` ([007]);
  - la dirección nueva en la tabla de la spec y en `GuanteraRouter.addresses.test.tsx` ([008]);
  - los tests espejo en `__tests__/`, sin comentarios y sin secretos.
- "Cada bug lleva un test que falla antes de la corrección", como siempre.

**Resultado**: pasa en los dos momentos. No hay violaciones que justificar.

## Project Structure

### Documentation (this feature)

```text
specs/009-kilometraje-actual/
├── spec.md              # Spec (con las aclaraciones del 2026-12-08 y del 2026-12-09)
├── plan.md              # Este archivo
├── research.md          # Phase 0: decisiones R1–R16
├── data-model.md        # Phase 1: migración 0006, las sentencias que suben el kilometraje, lecturas y estado del client
├── quickstart.md        # Phase 1: controles, datos de prueba, escenarios V1–V10 y verificaciones que vienen de 008
├── contracts/
│   ├── api.md           # Cambios sobre la API de v8: currentMileage, PUT .../mileage y la subida por un service
│   └── ui.md            # MileageCard, VehicleCard, la ventana, la ruta, textos, foco y accesibilidad
├── checklists/
│   └── requirements.md  # Checklist de la spec
└── tasks.md             # Phase 2 (/speckit-tasks; no lo crea /speckit-plan)
```

Este plan también actualizó el [contrato de la libreta](../001-libreta-services/contracts/libreta-pdf.md), que sigue viviendo en 001, con la nota "Modificado por 009", la línea de la portada y sus renglones (research R12), y la fila de 009 de [specs/README.md](../README.md). Siguen vigentes [contracts/api.md de 006](../006-mi-perfil/contracts/api.md), [contracts/addresses.md de 008](../008-mantenimiento-tecnico/contracts/addresses.md) y [contracts/operations.md de v2](../002-cuentas-sincronizacion/contracts/operations.md).

### Source Code (repository root)

Solo lo que cambia. El resto queda como en el [plan de v8](../008-mantenimiento-tecnico/plan.md#source-code-repository-root).

```text
.
├── CLAUDE.md                                   # Paso de mantenimiento al final (ver Fases)
├── README.md                                   # La acción mileage de la prueba de carga
├── specs/README.md                             # Mapa de specs (al planificar y otra vez al cerrar)
├── specs/001-libreta-services/contracts/libreta-pdf.md   # La línea del kilometraje en la portada (ya actualizado)
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── MileageCard/                    # Nuevo: la tarjeta de la pantalla del vehículo
│   │   │   └── VehicleCard/                    # La línea del kilometraje
│   │   ├── pages/
│   │   │   ├── UpdateMileagePage/              # Nueva: la ventana "Actualizar kilometraje"
│   │   │   └── VehiclePage/                    # Dibuja MileageCard y abre la ventana
│   │   ├── router/GuanteraRouter.tsx           # La ruta hija mileage
│   │   ├── contexts/GuanteraContext/GuanteraProvider.tsx   # updateMileage; emptyRecordsPage con currentMileage
│   │   ├── services/vehicleService.ts          # updateMileage
│   │   ├── services/logbookPdfService.ts       # La línea de la portada
│   │   ├── helpers/buildLogbookContent.ts      # cover.mileage
│   │   ├── constants/texts.ts  vars.ts         # Los textos de contracts/ui.md; los renglones de la portada
│   │   ├── styles/global.css                   # --font-size-mileage
│   │   └── types/                              # CurrentMileage, currentMileage, CoverPage.mileage, ToastKey, contexto y props
│   └── __tests__/                              # Espejo de lo de arriba; GuanteraRouter.addresses.test.tsx con la dirección nueva
└── server/
    ├── migrations/0006_kilometraje_actual.sql  # Las dos columnas, sus CHECK y el arranque desde los services
    ├── src/routes/vehicle.route.ts             # PUT /vehicles/:vehicleId/mileage
    ├── src/controllers/vehicle.controller.ts   # updateMileage
    ├── src/services/vehicle.service.ts         # updateMileage
    ├── src/daos/vehicle.dao.ts                 # updateMileage; findMe y findById con currentMileage
    ├── src/daos/service_record.dao.ts          # create y update suben el kilometraje; search con currentMileage
    ├── src/schemas/me.schema.ts  service_record.schema.ts  vehicle.schema.ts   # CurrentMileageSchema, MileageBody
    ├── src/types/app.ts                        # CurrentMileage y currentMileage
    ├── __tests__/routes/                       # mileage (nuevo); service_record, concurrency, me, service_search y vehicle
    ├── __tests__/migrations/migrate.test.ts    # 0006 sobre una base de v8
    └── load/load-test.js  seed.ts              # La acción mileage; el kilometraje de los vehículos sembrados
```

**Structure Decision**: los dos paquetes de v8, `client/` y `server/`, con sus capas. v9 no agrega carpetas de primer nivel. El endpoint va en `vehicle.route.ts`, porque es un dato del vehículo, junto a "Corregir patente". La ventana es una página en `pages/`, hija de la pantalla del vehículo como las otras tres; la tarjeta es un componente de `components/`.

## Fases de implementación

El detalle va en `tasks.md` (`/speckit-tasks`). Cada fase termina con los tests de los dos paquetes en verde, y la app se puede usar en el navegador al final de cada una.

0. **Antes de tocar el código**: con v8 corriendo, prepará los datos de "Antes de publicar v9" de [quickstart.md](./quickstart.md#datos-de-prueba) (AD 789 GH con los tres services y A 123 BCD sin services), para V3.
1. **Base**:
   - la migración `0006` con su test sobre una base de v8 (CA12, CL10, los `CHECK`, una sola vez);
   - los tipos de los dos paquetes, `CurrentMileageSchema` y `currentMileage` en las tres lecturas (`findMe`, `search`, `findById`), con sus tests y el conteo de sentencias igual;
   - en el client, los tipos, los mocks con `currentMileage: null`, los textos de [contracts/ui.md](./contracts/ui.md#textos) y `--font-size-mileage`.
2. **User Story 1 (P1)**:
   - server: `PUT /api/vehicles/:vehicleId/mileage` (esquema, controlador, service, DAO) con `mileage.route.test.ts`;
   - client: `VehicleService.updateMileage`, `updateMileage` en el provider, `MileageCard` en `VehiclePage`, `UpdateMileagePage` con su ruta y `RN3_ADDRESSES`, y sus tests (CA1–CA7, CL1, CL5, CL7, CL14–CL16, RN7).
   Es el producto mínimo de v9: el kilometraje se carga a mano y se ve en la pantalla del vehículo.
3. **User Story 2 (P1)**:
   - `ServiceRecordDAO.create` con `raised` y sus tests (CA8, CA9, CA11, CL2, CL12, CL17 y el reintento);
   - `ServiceRecordDAO.update` con el bloqueo y `raised`, y sus tests (CL3, CL4, CL9, escenario 5);
   - CA10 al eliminar;
   - en el client, el test de `VehiclePage` con el valor nuevo después de guardar un service, y el aviso de siempre.
4. **User Story 3 (P2)**: la línea de `VehicleCard`, con el nombre para el lector de pantalla y jest-axe (CA13, RN5).
5. **User Story 4 (P2)**: `buildLogbookContent` con `cover.mileage`, la línea de `drawCover` con los renglones del contrato y el test del ancho (CA14, CA15, RN6).
6. **User Story 5 (P3)**:
   - las carreras de `concurrency.route.test.ts` (CL6, CL13 y la edición que compara contra lo guardado);
   - `load-test.js` con `mileage`, `seed.ts` con el kilometraje y el README;
   - la disposición a 320 px con la letra al 200 % en Chrome (CL11).
7. **Polish y cierre**:
   1. Lint, type-check, cobertura de 70 % o más y build en los dos paquetes, y la imagen de producción. Los controles de [quickstart.md](./quickstart.md#controles-automáticos), con `sh .husky/pre-commit`. `nplus1 scan` otra vez (T069 de 003).
   2. Un recorrido de un agente en Chrome de escritorio con lo que se pueda probar ahí: V1–V6 con dos sesiones, "Offline" y "Slow 4G", V8 en marcos de 320, 768 y 1.280 px con la letra normal y al 200 %, y la libreta de V5.
   3. Verificaciones manuales de [quickstart.md](./quickstart.md): V1–V10 en el celular y en la computadora, y las que vienen de 008 (T046–T050 y T052–T112, salvo las hechas). Las hace el dueño.
   4. **Mantenimiento**: Actualizar CLAUDE.md con las decisiones de diseño y convenciones nuevas de esta feature, una línea por decisión, con referencia a la spec (p. ej. '[003] …'). No agregar entradas por agregar: solo información transversal y relevante para futuras features. Candidatas:
      - `[009]` Kilometraje actual en `vehicles.current_km` y `current_km_date` (las dos o ninguna, `CHECK`), sin historial. Se carga a mano con `PUT /api/vehicles/:vehicleId/mileage` (gana el último, la fecha la manda el dispositivo) y nunca vuelve a `NULL`.
      - `[009]` El alta y la edición de un service suben el kilometraje en su misma sentencia: el alta solo si el `INSERT` se hizo, y la edición solo si cambió los kilómetros guardados del service (`UPDATE ... FROM (SELECT ... FOR UPDATE)`), con el vehículo bloqueado primero, en el mismo orden que eliminarlo. Eliminar nunca lo baja. Un sembrado o un test que inserta services con SQL no lo sube.
      - `[009]` `currentMileage: { km, date } | null` en `GET /api/me`, la búsqueda de services y `GET /api/vehicles/:vehicleId`, de la fila del vehículo.
      - La línea `[001]` de la libreta suma que, desde [009], la portada lleva el kilometraje actual si lo hay.
      - La línea `[004]` de ventanas y la de `[008]` de direcciones, si nombran la cantidad de ventanas o de direcciones.

      En ese mismo paso, actualizar `specs/README.md`:
      - la fila de 009 (número, nombre, qué aporta, estado y rama);
      - las filas de 001, 002, 003, 004, 007 y 008 si cambia su estado;
      - las notas `001 -> 009`, `002 -> 009`, `003 -> 009`, `004 -> 009`, `007 -> 009` y `008 -> 009`, con lo que haya cambiado al implementar;
      - el fuera de alcance acumulado.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

Siguen vigentes las justificaciones de v1 a v8 (ver el [plan de v4](../004-diseno-busqueda/plan.md#complexity-tracking)). v9 no agrega violaciones: no suma dependencias, capas ni paquetes. La única decisión que no es la más corta sale de la spec y está en research: bloquear el service al editarlo, para que la subida compare contra los kilómetros guardados en ese momento (R6, RN7 y la aclaración del 2026-12-08).
