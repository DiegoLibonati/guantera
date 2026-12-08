# Implementation Plan: Guantera v8 — Mantenimiento técnico (iteración 1)

**Branch**: `008-mantenimiento-tecnico` | **Date**: 2026-12-07 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/008-mantenimiento-tecnico/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

La iteración 1 unifica dos convenciones sin cambiar nada de lo que el dueño ve, salvo la dirección: todas las medidas de la interfaz pasan a `rem` y las direcciones de las pantallas, al inglés. Las direcciones viejas y los enlaces de los emails enviados antes siguen funcionando.

**Enfoque técnico**: cambia sobre todo el client. Del server cambian solo los tres caminos de los enlaces de los emails. No hay migración, endpoints ni datos nuevos ([data-model.md](./data-model.md)).

- **Medidas** (research R1–R5): el inventario tiene 36 medidas en `.css` y 2 en `vars.ts`. Los 22 cortes de pantalla y los 7 de contenedor pasan a `rem` con el mismo número, porque en esas consultas `em` y `rem` valen lo mismo. `1lh` pasa a `alto de renglón × tamaño de letra`, como ya hace `Window.css`. `.visually-hidden` pasa a `0.0625rem` y `--measure`, a `32rem`. El margen del globo pasa a `0.5rem` por la letra de la raíz, la única diferencia que permite la spec (FR-003).
- **Direcciones** (R6–R10): las rutas de `GuanteraRouter` pasan a las 17 de RN3, y `?pagina`/`?anio` a `?page`/`?year`. Las viejas las lleva a las nuevas `LegacyRoute`, una ruta sin dirección que envuelve a todas. Usa `toCurrentAddress`, una función pura con la tabla `LEGACY_ADDRESSES` y `matchPath`/`generatePath` de React Router. `LegacyRoute` también saca la barra del final y lleva `#/` a `#/vehicles`.
  - Al llevar a la nueva desde la primera entrada, marca el `state` con `entry`, así `goBack` sigue cerrando la ventana sin salir de Guantera (R9).
  - "Mis vehículos" pasa a ser `/vehicles` en toda la app, y ningún enlace lleva a `/` (R7).
- **Emails** (R11): `CONFIRM_LINK_PATH`, `RESET_LINK_PATH` y `EMAIL_CHANGE_LINK_PATH` pasan a las direcciones nuevas. Los enlaces de antes llegan a la misma pantalla por `LegacyRoute`, sin llamar a la API al redirigir.
- **Controles** (R12, FR-011): un `grep` de unidades en los `.css`, un test de Jest que compara las rutas con RN3 y dos `grep` de direcciones. Corren antes de cada commit (`.husky/pre-commit`) y en un trabajo nuevo de CI, "Convenciones".
- **"Se ve igual"** (R13): se mide en Chrome al píxel, contra el CSS del último commit, a 390, 768 y 1.440 px, con la letra normal y con "Grande", como en T137 y T138 de 005.
- **Lo que viene de 007** (R15): T059–T117, la flecha del filtro con la lista abierta y T069 de 003 se hacen sobre v8 ([quickstart.md](./quickstart.md#verificaciones-que-vienen-de-007)).

## Technical Context

**Language/Version**: sin cambios. Client: TypeScript 5.9 y React 19 sobre Node.js 22. Server: TypeScript 5.9 strict con ESM sobre Node.js 24.

**Primary Dependencies**: sin dependencias nuevas. Del client se usan además `matchPath`, `generatePath` y `createRoutesFromChildren` de `react-router` 7.18.7, que ya está instalado. Plataforma web: `rem` en `@media` y `@container`, y `getComputedStyle` para la letra de la raíz.

**Storage**: sin cambios. PostgreSQL 18 sigue como en v7, sin migración. Los códigos de los enlaces y su vencimiento no cambian.

**Testing**:

- **Client**: Jest + Testing Library + jest-axe, con `renderAppStrict` para montar la app en una dirección. `toCurrentAddress` como función pura, con cada fila de RN4. Cada dirección de RN3 y de RN4, montando la app con y sin sesión. El test de la primera entrada (R9), que falla antes de la corrección. El margen del globo con la letra de la raíz en 20 px. El control de las rutas ([research R14](./research.md#r14-pruebas-sc-001sc-009)). `jest.setup.ts` fija la letra de la raíz en 16 px, porque jsdom no la calcula.
- **Server**: `mail.service.test.ts` con los tres enlaces nuevos.
- **Cobertura**: 70 % o más en los dos paquetes.
- **Disposición**: Chrome de escritorio con `<iframe>` del mismo origen, el CSS nuevo contra el del último commit, al píxel ([005], R13).
- **Manual**: [quickstart.md](./quickstart.md), V1–V8 y las verificaciones que vienen de 007.

**Target Platform**: sin cambios. Los navegadores de los últimos 2 años de v1, en celular y computadora, y Linux con Docker Compose en los servidores del dueño.

**Project Type**: aplicación web con una SPA (client) y una API REST JSON (server) en el mismo origen.

**Performance Goals**:

- Los tiempos de v2 a v7 no cambian.
- Llevar una dirección vieja a la nueva es un render más, sin pedidos al server.
- Se anota el peso con gzip del chunk inicial y del CSS contra los de v7 (111,73 kB y 5,6 kB).
- El commit suma un test de Jest de unos segundos y tres `grep`.

**Constraints**:

- Nada cambia a la vista, con ningún tamaño de letra, salvo la dirección y el margen del globo (FR-003, RN6).
- Ningún texto cambia (FR-007). Las direcciones no son textos de la interfaz: van en inglés (constitución 2.0.1, principio 2).
- No se renombran archivos, componentes ni variables (Fuera de alcance). La única excepción, que la spec suma en Fuera de alcance, es `TOOLTIP_VIEWPORT_MARGIN_PX`, que lleva la unidad en el nombre (R4).
- La API, el `#` de las direcciones y la CSP no cambian.
- Solo `rem` en los estilos, y ningún valor suelto nuevo en los `.css` ([004]).
- WCAG 2.2 AA, 320 px y letra al 200 % (FR-012).
- Sin comentarios ni secretos (CLAUDE.md).

**Scale/Scope**:

- **Client**:
  - **Nuevos**: `router/LegacyRoute.tsx`, `helpers/toCurrentAddress.ts` y `constants/legacyAddresses.ts`.
  - **Router y hooks**: `GuanteraRouter`, `AccountRoute`, `GuestRoute` y `useRouter`.
  - **Pantallas** (13, las direcciones de sus enlaces y `navigate`): `AddVehiclePage`, `ConfirmEmailPage`, `EditPlatePage`, `EmailConfirmationLinkPage`, `LoginPage`, `MyVehiclesPage`, `NewPasswordPage`, `NotFoundPage`, `ProfilePage`, `RecoverPasswordPage`, `ServiceRecordFormPage`, `SignupPage` y `VehiclePage`.
  - **Componentes** (5): `AccountMenu`, `AppHeader`, `BackLink` y `VehicleCard` (direcciones), y `Tooltip` (margen).
  - **Estilos** (22 `.css`): `global.css` y los de `AlertMessage`, `AppHeader`, `AuthCard`, `ConfirmDialog`, `DateField`, `FieldHint`, `Paginator`, `PasswordField`, `ProfileSkeleton`, `ServiceRecordFilters`, `ServiceRecordItem`, `StateCard`, `TextField`, `Toast`, `VehicleCard`, `Window`, `WorkDoneField`, `MyVehiclesPage`, `ProfilePage`, `ServiceRecordFormPage` y `VehiclePage`.
  - **Además**: `vars.ts`, `types/app.ts` y `jest.setup.ts`.
  - **Tests**: 36 archivos con direcciones (los 30 que hoy usan direcciones viejas, con 396 renglones, y 6 que solo usan `"/"`), y los nuevos de `toCurrentAddress`, `LegacyRoute` y el control de las rutas.
- **Server**: `constants/emails.constant.ts` y `__tests__/services/mail.service.test.ts`.
- **Raíz**: `.husky/pre-commit` y `.github/workflows/ci.yml`.

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principio (constitución 2.0.1) | Cómo lo cumple el plan | Antes de Phase 0 | Después de Phase 1 |
| --- | --- | --- | --- |
| **1. Lo más simple que cumpla la spec** | Sin dependencias nuevas: React Router ya trae `matchPath` y `generatePath`, y los controles son `grep` y un test de Jest, como el control de comentarios de hoy (R12). Las direcciones se cambian donde están, sin una tabla nueva de constantes (R10). Una sola pieza lleva las viejas a las nuevas, `LegacyRoute`, en lugar de una ruta por cada una (R6). Las medidas conservan su número (R2, R3). Lo que no es lo más corto sale de la spec o de un bug que trae el cambio, y está en research: sacar la barra del final, porque "Mis vehículos" pasa a ser el comienzo de las direcciones de los vehículos (R8, CL10); la marca `entry`, porque sin ella una ventana abierta desde una dirección vieja no se cierra (R9) | ✅ | ✅ |
| **2. Español de Argentina** | Ningún texto cambia: `texts.ts` y los textos de los emails quedan iguales, y lo comprueba `git diff` (SC-008). Las direcciones van en inglés, como aclara la enmienda 2.0.1 del principio 2 (RN6) | ✅ | ✅ |
| **3. Cero alcance fantasma** | Solo lo de la iteración 1 y sus aclaraciones. Lo que el plan decide por su cuenta es técnico y sale de requisitos que sí están: la barra del final (RN3 "sin barra al final" y CL10, R8), la marca de la primera entrada (CA9 y CA13, R9) y el trabajo nuevo de CI (FR-011, R12). No agrega funciones, no cambia textos ni la API, y deja las direcciones viejas funcionando | ✅ | ✅ |
| **4. Verificable sin leer código** | [quickstart.md](./quickstart.md) relaciona cada escenario, CA, CL y SC con una comprobación en la app (V1–V8): la barra del navegador, Atrás y Adelante, los favoritos y los emails de antes, la medición al píxel en Chrome, la letra "Grande", "Muy pequeña" y al 200 %, el zoom y el globo junto al borde. FR-011 se comprueba haciendo fallar el commit (V8) | ✅ | ✅ |
| **5. Respeto por los datos del usuario** | No se pide ni se guarda ningún dato nuevo: ni en la base, ni en el navegador. La dirección no suma datos: la página y el año ya estaban, y lo que se busca sigue fuera de la dirección ([005]). La marca `entry` vive en el historial de la pestaña y no tiene datos del dueño | ✅ | ✅ |

**Convenciones de CLAUDE.md**:

- Se mantienen las capas del client: `router/` decide qué se dibuja según la dirección (`LegacyRoute`, como `GuestRoute` y `AccountRoute`), `helpers/` tiene la regla pura (`toCurrentAddress`) y `constants/` solo datos (`legacyAddresses.ts`).
- Se mantienen también:
  - los tipos exportados solo en `src/types/` (`LegacyAddress`, `Address` y `RouteState.entry`);
  - un helper con una sola función, con el nombre del archivo;
  - las ventanas como rutas hijas de su pantalla, que se cierran con `goBack` ([004]);
  - la página y el año en la dirección con `listAddress` y `useListAddress`, y nada de lo que se busca ([005]);
  - los tests espejo en `__tests__/`, sin comentarios y sin secretos;
  - el server con sus códigos y textos en `constants/`.
- "Medidas solo en `rem`" pasa a cumplirse sin excepciones, y lo cuida el control de R12.
- "Cada bug lleva un test que falla antes de la corrección": la primera entrada de R9.

**Resultado**: pasa en los dos momentos. No hay violaciones que justificar.

## Project Structure

### Documentation (this feature)

```text
specs/008-mantenimiento-tecnico/
├── spec.md              # Spec (iteración 1, con las aclaraciones del 2026-12-07)
├── plan.md              # Este archivo
├── research.md          # Phase 0: decisiones R1–R15
├── data-model.md        # Phase 1: sin datos nuevos; glosario, direcciones, state, constantes y tipos
├── quickstart.md        # Phase 1: controles, datos de prueba, escenarios V1–V8 y verificaciones que vienen de 007
├── contracts/
│   ├── addresses.md     # RN3 y RN4 con sus rutas, toCurrentAddress, historial, enlaces de los emails y controles
│   └── units.md         # La regla de rem, el inventario de cambios, lo que sigue en px y el control
├── checklists/
│   └── requirements.md  # Checklist de la spec
└── tasks.md             # Phase 2 (/speckit-tasks; no lo crea /speckit-plan)
```

La iteración 1 no tiene `contracts/api.md`: la API no cambia. Siguen vigentes [contracts/api.md de 006](../006-mi-perfil/contracts/api.md), [contracts/libreta-pdf.md de v1](../001-libreta-services/contracts/libreta-pdf.md) y [contracts/operations.md de v2](../002-cuentas-sincronizacion/contracts/operations.md).

[specs/README.md](../README.md) ya tiene la fila de 008 y las notas `002 -> 008` a `006 -> 008` desde la spec; este plan no cambia el estado de ninguna spec.

### Source Code (repository root)

Solo lo que cambia. El resto queda como en el [plan de v7](../007-iconos/plan.md#source-code-repository-root).

```text
.
├── CLAUDE.md                                   # Paso de mantenimiento al final (ver Fases)
├── specs/README.md                             # Mapa de specs (al cerrar la iteración)
├── .husky/pre-commit                           # Los tres grep y el test de las rutas antes de lint-staged
├── .github/workflows/ci.yml                    # Trabajo nuevo "Convenciones"; build-docker lo necesita
├── client/
│   ├── src/
│   │   ├── router/
│   │   │   ├── LegacyRoute.tsx                 # Nuevo: lleva las direcciones viejas a las nuevas
│   │   │   ├── GuanteraRouter.tsx              # Las rutas de RN3 dentro de LegacyRoute; * → /vehicles
│   │   │   └── AccountRoute.tsx  GuestRoute.tsx    # /login, /vehicles, ADD_VEHICLE_PATH
│   │   ├── helpers/toCurrentAddress.ts         # Nuevo: función pura con matchPath y generatePath
│   │   ├── constants/
│   │   │   ├── legacyAddresses.ts              # Nuevo: LEGACY_ADDRESSES y LEGACY_PARAMS (único lugar con las viejas)
│   │   │   └── vars.ts                         # PROFILE_PATH, PAGE_PARAM, YEAR_PARAM, WIDE_SCREEN_QUERY, TOOLTIP_VIEWPORT_MARGIN_REM
│   │   ├── hooks/useRouter.tsx                 # goBack con la marca entry; "/" → "/vehicles"
│   │   ├── types/app.ts                        # LegacyAddress, Address y RouteState.entry
│   │   ├── components/                         # AccountMenu, AppHeader, BackLink, VehicleCard, Tooltip y 17 .css
│   │   ├── pages/                              # Las 13 pantallas de Scale/Scope y 4 .css
│   │   └── styles/global.css                   # Cortes, --measure y .visually-hidden en rem
│   └── __tests__/                              # Espejo de lo de arriba; GuanteraRouter.addresses.test.tsx; jest.setup.ts
└── server/
    ├── src/constants/emails.constant.ts        # Los tres caminos de los enlaces
    └── __tests__/services/mail.service.test.ts # Los enlaces nuevos
```

**Structure Decision**: los dos paquetes de v7, `client/` y `server/`, con sus capas. La iteración no agrega carpetas de primer nivel. Lo nuevo va donde ya van sus pares: la ruta en `router/`, la regla pura en `helpers/` y la tabla en `constants/`. Los controles de FR-011 van donde ya está el de comentarios: el hook de Husky y CI en la raíz.

## Fases de implementación

El detalle va en `tasks.md` (`/speckit-tasks`). Cada fase termina con los tests en verde, y la app se puede usar en el navegador al final de cada una.

0. **Antes de tocar el código**: con v7 corriendo, pedí la confirmación de una cuenta nueva y un cambio de email de Ana, que quedan en Mailpit como "emails enviados antes" ([quickstart.md](./quickstart.md#datos-de-prueba)). Anotá el peso del chunk inicial y del CSS del build de v7.
1. **Base**:
   - los tipos (`LegacyAddress`, `Address`, `RouteState.entry`);
   - `legacyAddresses.ts` con `LEGACY_ADDRESSES`, y los pasos 1, 2 y 4 de `toCurrentAddress`, con sus tests (cada fila de RN4, el orden, la barra al final y los códigos con `-` y `_`). Los parámetros van en la fase 2, porque `LEGACY_PARAMS` usa `PAGE_PARAM` y `YEAR_PARAM`, que recién ahí cambian de valor;
   - `LegacyRoute` y su test con un router de prueba, sin ponerlo todavía en `GuanteraRouter`: con las rutas de v7, llevaría `/` a `/vehicles`, que todavía no existe, y `*` lo devolvería a `/`;
   - la letra de la raíz en `jest.setup.ts`.
2. **User Story 1 (P1)**:
   - las rutas de RN3 dentro de `LegacyRoute` en `GuanteraRouter`, `*` → `/vehicles`, los valores de `PROFILE_PATH`, `PAGE_PARAM` y `YEAR_PARAM`, y `LEGACY_PARAMS` con el paso 3 de `toCurrentAddress` (`?pagina` y `?anio`), todo junto;
   - "Mis vehículos" como `/vehicles` en todos los enlaces, `navigate`, `goBack`, `goHome` y avisos;
   - `AccountRoute` (`ADD_VEHICLE_PATH`, `isVehiclePath`, `/login`) y `GuestRoute`;
   - los 36 archivos de tests con las direcciones nuevas;
   - los tests de cada dirección de RN3 y `GuanteraRouter.addresses.test.tsx`.
   Junto con la fase 1, es el producto mínimo: las direcciones nuevas y las viejas llevando a ellas.
3. **User Story 2 (P1)**:
   - los tests de cada dirección de RN4 montando la app, con y sin sesión, con página y año y con la barra al final (CL6–CL12);
   - el test de la primera entrada, que falla, y después la marca `entry` en `LegacyRoute` y en `goBack` (R9);
   - en el server, los tres caminos y `mail.service.test.ts`;
   - los tres enlaces viejos con `StrictMode`: la API se llama una vez (CL2, CL13).
4. **User Story 3 (P2)**:
   - los 22 `@media`, los 7 `@container`, `--measure`, los tres `1lh` y `.visually-hidden` en rem;
   - `WIDE_SCREEN_QUERY`, y `TOOLTIP_VIEWPORT_MARGIN_REM` con el test de 20 px;
   - la medición al píxel en Chrome de R13 (V4), con la letra normal y "Grande".
5. **Convención (HU4, FR-011)**:
   - los tres `grep` y el test de las rutas en `.husky/pre-commit`;
   - el trabajo "Convenciones" en `ci.yml`, y `build-docker` necesitándolo;
   - V8: cada control falla con su caso y pasa sin él.
6. **Polish y cierre**:
   1. Lint, type-check, cobertura de 70 % o más y build en `client/` y en `server/`, con el peso del chunk inicial y del CSS. Las búsquedas y `git diff` de [quickstart.md](./quickstart.md#controles-automáticos). `nplus1 scan` otra vez (T069 de 003).
   2. Un recorrido de un agente en Chrome de escritorio con lo que se pueda probar ahí:
      - V1 y V2: las direcciones nuevas y viejas, Atrás y Adelante, con y sin sesión;
      - V3 con Mailpit;
      - V4 y V5 en marcos: 320, 390, 768 y 1.440 px, la letra normal, "Grande" y al 200 %;
      - V6, el globo junto al borde.
   3. Verificaciones manuales de [quickstart.md](./quickstart.md): V1–V8 en el celular y la computadora, y las que vienen de 007 (T059–T117, con las de 006 a 002, la flecha del filtro y T069). Las hace el dueño.
   4. **Mantenimiento**: Actualizar CLAUDE.md con las decisiones de diseño y convenciones nuevas de esta feature, una línea por decisión, con referencia a la spec (p. ej. '[003] …'). No agregar entradas por agregar: solo información transversal y relevante para futuras features. Candidatas:
      - las líneas que nombran direcciones o `em`:
        - `[003]`: `#/vehiculos/:vehicleId` → `#/vehicles/:vehicleId`, y "Mis vehículos" (`#/`) → (`#/vehicles`);
        - `[004]`: los cortes `40em` y `64em` → `40rem` y `64rem`;
        - `[005]`: `?pagina=N&anio=AAAA` → `?page=N&year=AAAA`, y `@container (max-width: 10em)` → `10rem`;
        - `[006]`: `#/perfil` → `#/profile`, sus ventanas `email`, `password` y `delete-account`, y `#/confirmar-nuevo-email/:token` → `#/verify-email-change/:token`;
        - `[007]`: `12.75em` → `12.75rem`;
        - "Medidas solo en `rem`": sale "(los `em` que quedan se pasan en su iteración 1)" y suma que lo controla un `grep` antes de cada commit y en CI.
      - `[008]` Direcciones de las pantallas en inglés (RN3 de 008), con `?page` y `?year`. "Mis vehículos" es `/vehicles` y ningún enlace lleva a `/`. Las direcciones viejas en español están solo en `constants/legacyAddresses.ts`. `LegacyRoute`, con `toCurrentAddress`, las lleva a las nuevas con `replace` y saca la barra del final. La primera entrada redirigida lleva `entry` en el `state`, y `goBack` la trata como `key === "default"`.
      - `[008]` FR-011: un `grep` de unidades en los `.css`, dos de direcciones y `GuanteraRouter.addresses.test.tsx`, en `.husky/pre-commit` y en el trabajo "Convenciones" de CI. Una pantalla nueva suma su dirección a la tabla de su spec y a ese test.

      En ese mismo paso, actualizar `specs/README.md`:
      - la fila de 008 (número, nombre, qué aporta, estado y rama);
      - las filas de 002 a 006 si cambia su estado;
      - las notas `002 -> 008` a `006 -> 008`, con lo que haya cambiado al implementar (por ejemplo, que la barra del final se saca de la dirección);
      - el fuera de alcance acumulado.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

Siguen vigentes las justificaciones de v1 a v7 (ver el [plan de v4](../004-diseno-busqueda/plan.md#complexity-tracking)). La iteración 1 no agrega violaciones: no suma dependencias, capas ni paquetes. Las dos decisiones que no son las más cortas salen de la spec y están en research: sacar la barra del final (R8, CL10) y la marca de la primera entrada (R9, CA9 y CA13).
