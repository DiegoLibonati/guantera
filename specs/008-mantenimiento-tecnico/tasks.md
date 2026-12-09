---
description: "Lista de tareas para implementar Guantera v8 — Mantenimiento técnico, iteración 1"
---

# Tasks: Guantera v8 — Mantenimiento técnico (iteración 1)

**Input**: documentos de diseño en `specs/008-mantenimiento-tecnico/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/addresses.md](./contracts/addresses.md), [contracts/units.md](./contracts/units.md), [quickstart.md](./quickstart.md). Base: [tasks.md de v7](../007-iconos/tasks.md).

**Tests**: se incluyen. El plan los pide (Technical Context y research R14):

- client: Jest, Testing Library y jest-axe, con `renderAppStrict` para montar la app en una dirección:
  - `toCurrentAddress` como función pura;
  - `LegacyRoute` con un router de prueba;
  - cada dirección de RN3 y de RN4 montando la app, con y sin sesión;
  - la primera entrada de R9, que falla antes de la corrección;
  - el margen del globo con la letra de la raíz en 20 px;
  - el control de las rutas (`GuanteraRouter.addresses.test.tsx`);
- server: `mail.service.test.ts` con los tres enlaces nuevos;
- una cobertura de 70 % o más en los dos paquetes.

En cada fase, los tests van primero y tienen que fallar antes de implementar, salvo los de verificación que marca la sección siguiente. Cada bug que aparezca lleva su test, que falla antes de corregirlo (CLAUDE.md).

**Organización**: las tareas están agrupadas por user story, así cada historia se puede implementar y probar por separado.

## Formato: `[ID] [P?] [Story] Descripción`

- **[P]**: se puede hacer en paralelo, porque toca otros archivos y no depende de tareas sin terminar. Dentro de una fase, vale después de las tareas de las que depende (Dependencies & Execution Order): por ejemplo, T006 y T008 van juntas después de T004.
- **[Story]**: la user story de la tarea (US1 a US3, como en spec.md).
- Cada tarea dice la ruta exacta de sus archivos, desde la raíz del repo.

## Decisiones de esta lista

- **Las fases son las del plan.**
  - La fase 0 del plan es la Fase 1 (Setup) y la fase 1 del plan (Base) es la Fase 2 (Foundational).
  - Después va una fase por historia, en el orden de prioridad de la spec: US1, US2 y US3.
  - La fase 5 del plan (Convención, HU4) es la Fase 6. No lleva etiqueta de historia, porque cuida a US1, US2 y US3 a la vez.
  - La Fase 7 es el cierre (fase 6 del plan).
- **Qué se ve en el navegador al final de cada fase** (plan: la app se puede usar al final de cada una):
  - Fase 2: lo mismo que en v7. `LegacyRoute` existe, pero `GuanteraRouter` todavía no la usa.
  - Fase 3 (US1): las direcciones nuevas, con `?page` y `?year`. Las viejas ya llevan a las nuevas. Falta una cosa: una ventana abierta desde afuera con una dirección vieja, o con la barra al final, no se cierra con "Cancelar", la X ni Escape. Se corrige en la Fase 4 (R9).
  - Fase 4 (US2): esas ventanas se cierran, y los emails nuevos traen las direcciones nuevas.
  - Fase 5 (US3): todo se ve igual que antes. Solo cambia la distancia del globo al borde con otro tamaño de letra.
- **`?pagina` y `?anio` van con US1, no con la base.** `LEGACY_PARAMS` usa `PAGE_PARAM` y `YEAR_PARAM` (data-model.md), y esos valores cambian en US1, junto con las rutas (plan, fase 2). Si `toCurrentAddress` cambiara los parámetros en la Fase 2, `pagina` llevaría a `pagina` y sus tests fallarían hasta US1. Por eso:
  - la Fase 2 arma `LEGACY_ADDRESSES` y los pasos 1, 2 y 4 de `toCurrentAddress` ([contracts/addresses.md](./contracts/addresses.md#tocurrentaddress-y-legacyroute));
  - T016 suma `LEGACY_PARAMS` y el paso 3, junto con los valores nuevos de `PAGE_PARAM` y `YEAR_PARAM`;
  - T003 lo pasa al plan.
- **Dónde van los tests que montan la app**: en `client/__tests__/router/GuanteraRouter.test.tsx`, en dos `describe` nuevos:
  - "new addresses (RN3 of 008)" (T012);
  - "old addresses (RN4 of 008)" (T022–T024).

  Como comparten el archivo con la actualización de sus 154 renglones (T015), esas tareas van una después de la otra. Para volver atrás, usan el botón "volver" que el archivo ya tiene (`navigate(-1)`).
- **Los tests que cambian de dirección**: 30 archivos con 396 renglones con direcciones o parámetros viejos (plan, Scale/Scope). Se suman 6 archivos que solo usan `"/"`:
  - `client/__tests__/__mocks__/render.mock.tsx`;
  - `AppHeader.test.tsx`, `BackLink.test.tsx`, `StateCard.test.tsx` y `VehicleScreenSkeleton.test.tsx`, en `client/__tests__/components/`;
  - `client/__tests__/pages/NotFoundPage.test.tsx`.

  Las reglas de los 36:
  - cada dirección vieja pasa a la nueva de la [tabla de RN4](./contracts/addresses.md#direcciones-viejas-rn4), y `?pagina`/`?anio`, a `?page`/`?year`;
  - "Mis vehículos" (`"/"`) pasa a `"/vehicles"`, salvo en los tests que prueban que `/` lleva a `/vehicles`;
  - también cambian los `href` esperados y los nombres de los tests que nombran una dirección (los tests del client están en inglés).
- **Tests de verificación.** Algunos tests comprueban algo que ya es así y pueden pasar de entrada:
  - los de RN4 montando la app (T022) y los de los enlaces viejos de los emails (T023). `LegacyRoute` ya está en `GuanteraRouter` desde T016;
  - el margen de 8 px con la letra normal (T028).

  Si alguno falla, es un bug: se corrige con ese test, que falló antes (CLAUDE.md). Los tests de R9 (T024) sí tienen que fallar antes de T025.
- **Lo que jsdom no dibuja** no tiene test de Jest: la disposición, los cortes de pantalla y de contenedor y el tamaño de los elementos. Se mide en Chrome al píxel, como en T137 y T138 de 005 (R13, T037). La convención de unidades la cuida la búsqueda de T038.
- **Comprobado al armar las tareas**, con `react-router` 7.18.7 y jsdom 26.1.0 del repo:
  - `createRoutesFromChildren`, `matchPath` y `generatePath` están exportados;
  - `matchPath` acepta la barra al final (`/vehiculos/42/`) y no distingue mayúsculas;
  - `/vehiculos/nuevo` también coincide con `/vehiculos/:vehicleId` (`vehicleId: "nuevo"`), así que el orden de la tabla importa;
  - `/` no coincide con `/vehicles`, y `/vehiculos/:vehicleId` no coincide con `/vehiculos/42/cualquier-cosa`;
  - `generatePath` deja igual un código con `-` y `_` (`9MM9_hU-g1JC`);
  - en jsdom, `getComputedStyle(document.documentElement).fontSize` es `""` sin un estilo en la raíz y `"20px"` con `style.fontSize = "20px"`. Por eso `jest.setup.ts` fija los 16 px antes de cada test (T005): un test que la cambia no afecta a los demás;
  - sobre v7, la búsqueda de medidas encuentra los 36 renglones del inventario de R1 y la de direcciones viejas del client, 46 renglones. Las dos están en los contratos;
  - `goHome` de `useRouter` no se usa en `client/src`, solo en su test. Cambia a `/vehicles` como dice el plan, y no se borra: sacar código sin uso no es tema de esta iteración. La comparación de `isVehiclePath` del punto siguiente es otra cosa: se saca porque ya no puede darse;
  - `isVehiclePath` de `AccountRoute` compara también con `/vehiculos/nuevo/`. Desde T016, `LegacyRoute` saca la barra del final antes de dibujar `AccountRoute`, así que esa comparación ya no puede darse y T017 la saca (R8).
- **Datos de prueba del agente**: se crean una sola vez, en T002, y se eliminan al final de T045. T037 y T045 usan los mismos. Si una sesión no tiene las contraseñas, entra con "Recuperá tu contraseña" y Mailpit. Con Ana, eso anula el cambio de email de T002 ([006]), así que V3 usa el reemplazo de quickstart.md.
- **Quién hace cada tarea**:
  - el agente de `/speckit-implement` hace T001–T045 y T113;
  - T037 y T045 necesitan Chrome de escritorio con Claude in Chrome y `dev.docker-compose.yml`. Si el agente no los tiene, quedan para otra sesión que sí los tenga;
  - T046–T112 las hace el dueño.

## Reglas que valen para todas las tareas

Siguen todas las [reglas de la lista de v7](../007-iconos/tasks.md#reglas-que-valen-para-todas-las-tareas), que incluyen las de v6, v5 y v4:

- Node 22 en `client/` y Node 24 en `server/`, con Docker corriendo para sus tests;
- fin de línea LF;
- sin comentarios y sin secretos;
- convenciones del client y CSS con variables;
- tests del client en inglés, con los servicios mockeados con `apiOk`, `apiHttpError`, `apiNetworkError` y `deferred()`;
- commits del dueño.

Lo que suma v8:

- **Qué cambia**: el client y, del server, solo `server/src/constants/emails.constant.ts` y su test. La base, la API y sus direcciones (`/api/…`) no se tocan.
- **Textos**: ningún texto cambia. `client/src/constants/texts.ts` y los textos de los emails quedan iguales (FR-007, RN5).
- **Nombres**: no se renombran archivos, componentes ni variables. La única excepción es `TOOLTIP_VIEWPORT_MARGIN_PX`, que pasa a `TOOLTIP_VIEWPORT_MARGIN_REM` porque cambia de unidad (R4 y Fuera de alcance de la spec).
- **Direcciones**:
  - En `client/src`, las direcciones viejas y `pagina`/`anio` aparecen solo en `client/src/constants/legacyAddresses.ts`. Los tests sí las escriben, porque prueban RN4.
  - Ningún enlace, `navigate`, `goBack`, `goHome` ni aviso lleva a `/`: "Mis vehículos" es `/vehicles` (R7).
- **Medidas**: solo `rem` en los `.css`, sin valores sueltos nuevos ([004], [contracts/units.md](./contracts/units.md#la-regla)). Ningún número cambia: solo la unidad o la forma de escribir el mismo valor.
- **Formato**: antes de dar por terminada una tarea, `npm run lint` tiene que pasar en el paquete que tocó, y los `.css` cambiados, `npx prettier --check`.
- **Commits**: el dueño commitea a mano. Ninguna tarea commitea.

---

## Fase 1: Setup (infraestructura compartida)

**Propósito**: confirmar que la rama parte de un estado sano, dejar en Mailpit los emails "enviados antes" y pasar a los documentos de diseño lo que decidió esta lista (fase 0 del plan). v8 no suma dependencias.

- [X] T001 Comprobar el punto de partida en la rama `008-mantenimiento-tecnico`, antes de cambiar nada:
  - `npm run lint`, `npm run type-check` y `npm test` en `client/` (Node 22) y en `server/` (Node 24, con Docker corriendo);
  - `npm run build` en `client/`: anotar el peso con gzip del chunk inicial (`index-*.js`) y del CSS. Es la base para comparar en T041; v7 cerró con 111,73 kB y 5,6 kB;
  - `client/package-lock.json` fija `react-router` 7.18.7;
  - desde la raíz, las tres búsquedas de los contratos:
    - la de medidas de [contracts/units.md](./contracts/units.md#control-automático) encuentra 36 renglones;
    - la de direcciones viejas del client de [contracts/addresses.md](./contracts/addresses.md#controles-automáticos) encuentra 46;
    - la de enlaces del server encuentra los 3 de `server/src/constants/emails.constant.ts`.

    Así se sabe que las búsquedas funcionan antes de usarlas como control (Fase 6).

  Si algo falla antes de empezar, se avisa al dueño y no se arregla dentro de esta lista sin que lo decida.
- [X] T002 Emails "enviados antes" ([quickstart.md](./quickstart.md#datos-de-prueba), plan, fase 0), con v7 corriendo (`docker compose -f dev.docker-compose.yml up --build`) y antes de T027, que cambia los caminos del server:
  - crear `antes@mail.com` sin confirmarla;
  - pedir desde "Mi perfil" de Ana el cambio a `ana.antes@mail.com`.

  Los dos emails quedan en Mailpit (`http://localhost:8025`) con `#/confirmar-email/…` y `#/confirmar-nuevo-email/…`, y la base guarda sus códigos.
  - Si lo hace un agente, crea acá las cuentas de Ana y Beto de quickstart.md, por la API y confirmadas con Mailpit, con contraseñas al azar que no se anotan, y no toca las del dueño. Los vehículos y services se suman en T037, y las cuentas siguen hasta el final de T045 (ver "Datos de prueba del agente").
  - Los dos enlaces vencen a las 24 horas. Si V3 (T045 o T048) llega después, se usa lo de quickstart.md: se pide el email con v8 y en la barra del navegador se cambia la dirección nueva por la vieja, con el mismo código.
- [X] T003 [P] Pasar a los documentos de diseño lo que se comprobó y se decidió al armar esta lista (ver "Decisiones de esta lista"):
  - [plan.md](./plan.md):
    - "Fases de implementación": la fase 1 arma `LEGACY_ADDRESSES` y los pasos 1, 2 y 4 de `toCurrentAddress`. La fase 2 suma `LEGACY_PARAMS` y el paso 3, con `PAGE_PARAM` y `YEAR_PARAM`;
    - Scale/Scope, "Tests": los 30 archivos más los 6 que solo usan `"/"`;
  - [research.md](./research.md):
    - R4: `jest.setup.ts` fija la letra de la raíz antes de cada test;
    - R10: `isVehiclePath` deja de comparar con la barra al final, porque `LegacyRoute` ya la saca (R8);
    - R14: los tests que montan la app en cada dirección de RN3 y de RN4 van en `GuanteraRouter.test.tsx`, en dos `describe` nuevos, y suma los 6 archivos.

---

## Fase 2: Foundational (requisitos que bloquean todo)

**Propósito**: la base (fase 1 del plan): los tipos, la letra de la raíz en los tests, la tabla de direcciones viejas, `toCurrentAddress` y `LegacyRoute`, sin usarla todavía en `GuanteraRouter`.

**⚠️ CRITICAL**: ninguna historia puede empezar hasta terminar esta fase.

- [X] T004 [P] Tipos en `client/src/types/app.ts` ([data-model.md](./data-model.md#tipos)):
  - `LegacyAddress`: `{ from: string; to: string }`;
  - `Address`: `{ pathname: string; search: string }`;
  - `RouteState` suma `entry?: true | undefined`, junto a `notice`, `email` y `confirm`.

  `npm run type-check` en `client/`.
- [X] T005 [P] La letra de la raíz en los tests (R4): en `client/__tests__/jest.setup.ts`, dentro del `beforeEach` que ya llama a `resetMediaQueries()`, `document.documentElement.style.fontSize = "16px"`. Los tests del client siguen pasando, porque todavía nada la lee.
- [X] T006 [P] Primero `client/__tests__/helpers/toCurrentAddress.test.ts`, que tiene que fallar porque la función no existe ([contracts/addresses.md](./contracts/addresses.md#tocurrentaddress-y-legacyroute), R6, R8). Usa `42` como vehículo, `7` como service y `9MM9_hU-g1JC` como código:
  - **Las 17 filas**: cada fila de la tabla de RN4 devuelve `{ pathname: <nueva>, search: "" }`. Por ejemplo, `/vehiculos/42/services/7/editar` da `/vehicles/42/services/7/edit` y `/contrasena-nueva/9MM9_hU-g1JC` da `/reset-password/9MM9_hU-g1JC`.
  - **El orden**: `/vehiculos/nuevo` da `/vehicles/new`, no `/vehicles/nuevo`.
  - **La barra al final**:
    - `/iniciar-sesion/` da `/login`;
    - con una dirección nueva, `/login/` da `/login`, `/vehicles/new/` da `/vehicles/new` y `/vehicles/42/` da `/vehicles/42`.
  - **Mayúsculas**: `/Perfil` da `/profile`, como las rutas.
  - **Los parámetros quedan como vienen** cuando cambia la dirección: `/perfil?x=1` da `/profile?x=1`. Los de la página y el año llegan en T010.
  - **Devuelve `null`**:
    - con las direcciones nuevas: `/vehicles`, `/vehicles/42`, `/vehicles/42/services/7/edit`, `/profile/password`, `/login` y `/reset-password/9MM9_hU-g1JC`;
    - con `/eliminar-cuenta` de v4, que no está en la tabla (CL7);
    - con `/vehiculos/42/cualquier-cosa`.
  - **Es idempotente**: con lo que devuelve cada fila, devuelve `null`.
- [X] T007 Implementar `client/src/constants/legacyAddresses.ts` y `client/src/helpers/toCurrentAddress.ts`, hasta que pase T006:
  - `LEGACY_ADDRESSES`: las 17 filas `{ from, to }` de la [tabla de RN4](./contracts/addresses.md#direcciones-viejas-rn4), en ese orden, como `LegacyAddress[]`. `/` es la primera y `/vehiculos/nuevo` va antes que `/vehiculos/:vehicleId`. El archivo es solo datos;
  - `export const toCurrentAddress = ({ pathname, search }: Address): Address | null`:
    1. busca la primera fila que coincide con `matchPath` y arma la nueva con `generatePath`, con las mismas partes variables;
    2. saca la barra del final de cualquier dirección que no sea `/`;
    3. si nada cambió, devuelve `null`.
- [X] T008 [P] Primero `client/__tests__/router/LegacyRoute.test.tsx`, que tiene que fallar. Usa un router de prueba: `MemoryRouter` con `<Route element={<LegacyRoute />}>`, que envuelve rutas simples de `/login`, `/vehicles`, `/profile` y `*`, más `AddressProbe`.
  - Con una dirección nueva (`/login`), dibuja la ruta hija y la dirección no cambia.
  - Con `/iniciar-sesion`, dibuja la de `/login`, y `AddressProbe` muestra `/login`.
  - **`replace`**: con `["/vehicles", "/perfil"]`, termina en `/profile`, y al volver atrás muestra `/vehicles`, nunca `/perfil` (CL12).
  - **Mismo `state`**: `/perfil` con `{ notice: "sessionClosed" }` llega a `/profile` con ese `state`.
  - `/login/` termina en `/login` y `/` en `/vehicles`.
  - `/eliminar-cuenta` dibuja la ruta `*` sin cambiar la dirección.

  La marca `entry` se prueba en T024.
- [X] T009 Implementar `client/src/router/LegacyRoute.tsx` (`export const LegacyRoute`), hasta que pase T008:
  - lee `useLocation()` y llama a `toCurrentAddress({ pathname, search })`;
  - con `null`, dibuja `<Outlet />`;
  - con una dirección, dibuja `<Navigate to={dirección} replace state={location.state} />`.

  No se agrega a `GuanteraRouter` todavía: con las rutas de v7, llevaría `/` a `/vehicles`, que todavía no existe, y `*` lo devolvería a `/` (plan, fase 1).

**Checkpoint**: `npm run lint`, `npm run type-check` y `npm test` en `client/` en verde. La app se ve y funciona como v7.

---

## Fase 3: User Story 1 — Cada pantalla con su dirección en inglés (Priority: P1) 🎯 MVP

**Goal**: cada pantalla y cada ventana tiene la dirección de RN3, con `?page` y `?year`. `#/` y las direcciones desconocidas llevan a `#/vehicles` o a `#/login`, y las viejas llevan a las nuevas porque `GuanteraRouter` ya usa `LegacyRoute` (fase 2 del plan; R6, R7, R10; CA6, CA12–CA16, FR-004, FR-008, FR-009, SC-004, SC-007).

**Independent Test**: recorrer todas las pantallas y ventanas de RN3, con y sin sesión, mirando la barra del navegador. En cada una, actualizar y usar Atrás y Adelante, y comparar los textos con los de v7.

### Tests para User Story 1

- [X] T010 [P] [US1] Los parámetros en `client/__tests__/helpers/toCurrentAddress.test.ts` (contracts/addresses.md, paso 3). Fallan hasta T016:
  - `/vehiculos/42?pagina=3&anio=2019` da `/vehicles/42?page=3&year=2019`;
  - `/vehicles?pagina=2` da `/vehicles?page=2` (CL8), y `/?pagina=2`, `/vehicles?page=2`;
  - mismo orden: `/vehicles/42?anio=2019&pagina=3` da `?year=2019&page=3`;
  - el nombre nuevo gana: `/vehicles?page=2&pagina=5` da `/vehicles?page=2`;
  - los demás parámetros quedan: `/vehicles?x=1&pagina=2` da `/vehicles?x=1&page=2`;
  - `/vehicles/42?page=2&year=2024` devuelve `null`, y la idempotencia sigue valiendo con los parámetros.
- [X] T011 [P] [US1] El control de las rutas (R12, FR-011), en `client/__tests__/router/GuanteraRouter.addresses.test.tsx`. Falla con las rutas de v7.
  - Llama a `GuanteraRouter()` y pasa los hijos de su `<Routes>` por `createRoutesFromChildren`, sin dibujar nada.
  - Junta la dirección de cada ruta con la de sus padres: las rutas sin `path` no suman nada, y las hijas relativas se unen con `/`.
  - Compara la lista ordenada con las 17 direcciones de la [tabla de RN3](./contracts/addresses.md#direcciones-nuevas-rn3) más `*`, escritas en el test. Ejemplos: `/vehicles/:vehicleId/services/:id/edit`, `/profile/delete-account`, `/verify-email/confirm/:token`.
  - Si sobra o falta una, el mensaje de `toEqual` la muestra.
- [X] T012 [US1] Las direcciones de RN3 montando la app, en un `describe` nuevo, "new addresses (RN3 of 008)", de `client/__tests__/router/GuanteraRouter.test.tsx`. Usa `renderAppStrict`, `AddressProbe` y los mocks del archivo. Fallan hasta T016–T020.
  - **Con sesión**: cada una de las 10 direcciones de las pantallas con sesión muestra su pantalla o su ventana (su título de `texts.ts`), y la dirección no cambia (CA6, CA12, SC-004). Son `/vehicles`, `/vehicles/new`, `/vehicles/42`, `/vehicles/42/edit`, `/vehicles/42/services/new`, `/vehicles/42/services/7/edit`, `/profile`, `/profile/email`, `/profile/password` y `/profile/delete-account`.
  - **Sin sesión**:
    - `/login`, `/signup` y `/forgot-password` muestran su pantalla;
    - `/verify-email` también, con el `state` que deja "Iniciá sesión" (`email` y `confirm`);
    - las pantallas de los tres enlaces, con sus mocks de `AccountService`: `/verify-email/confirm/tok`, `/reset-password/tok` y `/verify-email-change/tok`.
  - **Página y año**: `/vehicles/42?page=2&year=2024` muestra la página 2 con 2024 elegido, y `/vehicles?page=2`, la página 2 de "Mis vehículos". Las dos direcciones quedan iguales (escenario 3 de la US1).
  - **`/`**: lleva a `/vehicles` con sesión y a `/login` sin sesión. Con "volver", no pasa por `/` (CA14, FR-008).
  - **Desconocidas**: `/cualquier-cosa` lleva a `/vehicles` con sesión y a `/login` sin sesión (CA15, FR-009).
  - **No encontrado**: `/vehicles/999999`, con `getVehicle` en 404, y `/vehicles/new/edit` muestran "No encontramos lo que buscás." (escenario 8 de la US1, contracts/addresses.md).
- [X] T013 [P] [US1] Pasar a las direcciones nuevas, con las reglas de "Decisiones de esta lista", los tests de las piezas del router, los hooks, los helpers, los contextos y los componentes. Fallan hasta T016–T018.
  - `client/__tests__/__mocks__/render.mock.tsx`: la entrada por defecto de `renderWithProvider` y `renderApp` pasa a `["/vehicles"]`.
  - `client/__tests__/router/`:
    - `AccountRoute.test.tsx`: los esqueletos en `/vehicles`, `/vehicles/new` y `/vehicles/42`, y `/login` sin sesión;
    - `GuestRoute.test.tsx`;
    - `VehicleRoute.test.tsx`.
  - `client/__tests__/hooks/`:
    - `useRouter.test.tsx`: `goBack` sin `fallback` y `goHome` van a `/vehicles`;
    - `useListAddress.test.tsx`;
    - `useConfirmHistory.test.tsx`.
  - `client/__tests__/helpers/listAddress.test.ts`: `?page` y `?year`.
  - `client/__tests__/contexts/NoticeProvider.test.tsx`.
  - `client/__tests__/components/`:
    - `AccountMenu.test.tsx`: "Mi perfil" con `href` `/profile`;
    - `AppHeader.test.tsx` y `BackLink.test.tsx`: `/vehicles`;
    - `VehicleCard.test.tsx`: `/vehicles/80`;
    - `ScreenAlert.test.tsx`, `ConfirmDialog.test.tsx`, `StateCard.test.tsx`, `VehicleScreenSkeleton.test.tsx` y `AuthCard.test.tsx`.
- [X] T014 [P] [US1] Pasar a las direcciones nuevas, con las mismas reglas, los 17 tests de `client/__tests__/pages/`. Fallan hasta T016–T020.
  - `AddVehiclePage.test.tsx`, `ChangeEmailPage.test.tsx`, `ChangePasswordPage.test.tsx`, `DeleteAccountPage.test.tsx`, `EditPlatePage.test.tsx`, `EmailChangeLinkPage.test.tsx`, `EmailConfirmationLinkPage.test.tsx` y `RecoverPasswordPage.test.tsx`.
  - `ConfirmEmailPage.test.tsx`: `/login`.
  - `LoginPage.test.tsx`: `/vehicles` al entrar, `/verify-email`, `/signup` y `/forgot-password`.
  - `MyVehiclesPage.test.tsx`: `?page` y `/vehicles/new`.
  - `NewPasswordPage.test.tsx`: `/login` y `/forgot-password`.
  - `NotFoundPage.test.tsx`: `/vehicles`.
  - `ProfilePage.test.tsx`: `/profile/email`, `/profile/password` y `/profile/delete-account`.
  - `ServiceRecordFormPage.test.tsx`: `/vehicles/42` y `/vehicles`.
  - `SignupPage.test.tsx`: `/verify-email` y `/login`.
  - `VehiclePage.test.tsx`: `?page`, `?year`, `services/new`, `services/{id}/edit` y `edit`.
- [X] T015 [US1] Pasar a las direcciones nuevas los demás tests de `client/__tests__/router/GuanteraRouter.test.tsx` (154 renglones), con las mismas reglas, después de T012. Los que prueban algo de v7 en `/` pasan a `/vehicles`. El botón "ir a la raíz" del archivo sigue yendo a `/`, salvo que el test quiera "Mis vehículos": entonces va a `/vehicles`.

### Implementación de User Story 1

- [X] T016 [US1] Las rutas y los parámetros, todo junto (R6, R7, R10; data-model.md):
  - `client/src/constants/vars.ts`: `PROFILE_PATH = "/profile"`, `PAGE_PARAM = "page"` y `YEAR_PARAM = "year"`;
  - `client/src/constants/legacyAddresses.ts`: `LEGACY_PARAMS`, `[{ from: "pagina", to: PAGE_PARAM }, { from: "anio", to: YEAR_PARAM }]`;
  - `client/src/helpers/toCurrentAddress.ts`, el paso 3: `pagina` pasa a `page` y `anio` a `year`, con el mismo valor y en el mismo orden. Si ya está el nombre nuevo, gana y el viejo se descarta;
  - `client/src/router/GuanteraRouter.tsx`: todas las rutas dentro de `<Route element={<LegacyRoute />}>`, con la [tabla de RN3](./contracts/addresses.md#direcciones-nuevas-rn3):
    - en `GuestRoute`: `/login`, `/signup`, `/verify-email` y `/forgot-password`;
    - sin guardia: `/verify-email/confirm/:token`, `/verify-email-change/:token` y `/reset-password/:token`;
    - en `AccountRoute`:
      - `/vehicles` (`MyVehiclesPage`), con la hija `new`;
      - `/profile`, con `email`, `password` y `delete-account`;
      - `/vehicles/:vehicleId` (`VehicleRoute`), con `services/new`, `services/:id/edit` y `edit`;
      - `*` con `<Navigate to="/vehicles" replace />`.

  Después pasan T010 y T011.
- [X] T017 [US1] Las guardias y `useRouter` (R7, R8, R10):
  - `client/src/router/AccountRoute.tsx`:
    - `ADD_VEHICLE_PATH = "/vehicles/new"`;
    - `isVehiclePath` pasa a `startsWith("/vehicles/")`, distinto de `ADD_VEHICLE_PATH`, y deja de comparar con la barra al final;
    - sin sesión, `<Navigate to="/login" … />` con el mismo `state` de `notice`;
  - `client/src/router/GuestRoute.tsx`: con sesión, `<Navigate to="/vehicles" replace />`;
  - `client/src/hooks/useRouter.tsx`: `goHome` va a `/vehicles`, y el `fallback` de `goBack`, sin argumento, es `/vehicles`.
- [X] T018 [P] [US1] Los enlaces de los componentes:
  - `client/src/components/AccountMenu/AccountMenu.tsx`: "Mi perfil" a `/profile`;
  - `client/src/components/AppHeader/AppHeader.tsx`: "Guantera" a `/vehicles`;
  - `client/src/components/BackLink/BackLink.tsx`: a `/vehicles`;
  - `client/src/components/VehicleCard/VehicleCard.tsx`: a `` `/vehicles/${vehicle.id}` ``.
- [X] T019 [P] [US1] Las pantallas sin sesión y las de los enlaces, en `client/src/pages/`:
  - `ConfirmEmailPage/ConfirmEmailPage.tsx`: `<Navigate>` y el enlace a `/login`;
  - `EmailConfirmationLinkPage/EmailConfirmationLinkPage.tsx`: `navigate("/vehicles", …)` y el enlace a `/login`;
  - `LoginPage/LoginPage.tsx`:
    - al entrar, `navigate("/vehicles", …)`;
    - sin confirmar, `navigate("/verify-email", …)`;
    - los enlaces a `/signup` y `/forgot-password`;
  - `NewPasswordPage/NewPasswordPage.tsx`: `navigate("/login", …)` y el enlace a `/forgot-password`;
  - `RecoverPasswordPage/RecoverPasswordPage.tsx`: el enlace a `/login`;
  - `SignupPage/SignupPage.tsx`: `navigate("/verify-email", …)` y el enlace a `/login`.

  `EmailChangeLinkPage` usa `PROFILE_PATH`, que ya cambió en T016.
- [X] T020 [P] [US1] Las pantallas con sesión, en `client/src/pages/`. "Mis vehículos" es siempre `/vehicles`, también en los avisos de `showAlert` (R7):
  - `AddVehiclePage/AddVehiclePage.tsx`:
    - `goBack("/vehicles")`;
    - `showAlert("vehicleLimitReached", "/vehicles")`;
    - `` navigate(`/vehicles/${outcome.vehicleId}`, …) ``;
  - `EditPlatePage/EditPlatePage.tsx`:
    - `` vehiclePath = `/vehicles/${…}` ``;
    - `showAlert("vehicleDeletedElsewhere", "/vehicles")` y `navigate("/vehicles", …)`;
  - `MyVehiclesPage/MyVehiclesPage.tsx`:
    - `showAlert("vehicleLimitReached", "/vehicles")`;
    - `` navigate(`/vehicles/new${search}`) ``;
    - `path: "/vehicles"` en `useListAddress`;
  - `NotFoundPage/NotFoundPage.tsx`: el enlace a `/vehicles`;
  - `ProfilePage/ProfilePage.tsx`: los enlaces a `/profile/email`, `/profile/password` y `/profile/delete-account`;
  - `ServiceRecordFormPage/ServiceRecordFormPage.tsx`:
    - `` vehiclePath = `/vehicles/${…}` ``;
    - los dos `showAlert("vehicleDeletedElsewhere", "/vehicles")` con su `navigate("/vehicles", …)`;
    - el enlace de "No encontramos lo que buscás." a `/vehicles`;
  - `VehiclePage/VehiclePage.tsx`:
    - `` path: `/vehicles/${…}` `` en `useListAddress` y `` vehiclePath = `/vehicles/${vehicle.id}` ``;
    - `` `${vehiclePath}/services/new${search}` ``, `` `${vehiclePath}/services/${record.id}/edit${search}` `` y `` `${vehiclePath}/edit${search}` ``;
    - los `showAlert` y `navigate` a `/vehicles`.

  `ChangeEmailPage`, `ChangePasswordPage` y `DeleteAccountPage` usan `PROFILE_PATH`, que ya cambió en T016.
- [X] T021 [US1] Cierre de la fase:
  - la búsqueda de direcciones viejas del client de [contracts/addresses.md](./contracts/addresses.md#controles-automáticos) no encuentra nada;
  - `grep -rn '"/"' client/src` encuentra solo `client/src/constants/legacyAddresses.ts` y `client/src/helpers/toCurrentAddress.ts` (R7);
  - `npm run lint`, `npm run type-check` y `npm test` en `client/`: pasan T010–T015 y todos los demás.

**Checkpoint**: las direcciones nuevas funcionan en el navegador con `dev.docker-compose.yml`. `#/` lleva a `#/vehicles`, y un favorito viejo como `#/vehiculos/{AB}` lleva a `#/vehicles/{AB}`. Las ventanas abiertas desde afuera con una dirección vieja todavía no se cierran (Fase 4).

---

## Fase 4: User Story 2 — Los favoritos y los enlaces de antes siguen funcionando (Priority: P1)

**Goal**: cada dirección vieja de RN4, de un favorito o de un email enviado antes, lleva a su dirección nueva y muestra lo mismo que antes. Las ventanas abiertas así se cierran sin salir de Guantera, y los emails nuevos traen las direcciones nuevas (fase 3 del plan; R6, R9, R11; CA5, CA7–CA11, CL1–CL3, CL6–CL13, FR-005, FR-006, SC-005, SC-006).

**Independent Test**: abrir cada dirección vieja de la tabla de RN4, con y sin sesión, y mirar la pantalla, la dirección y qué hace Atrás. Pedir un enlace de recuperación antes del cambio y usarlo después.

### Tests para User Story 2

- [X] T022 [US2] Las direcciones de RN4 montando la app, en un `describe` nuevo, "old addresses (RN4 of 008)", de `client/__tests__/router/GuanteraRouter.test.tsx`. Usa `renderAppStrict` y `AddressProbe`. Son tests de verificación (ver "Decisiones de esta lista").
  - **Con sesión, las filas 1 a 10 de la tabla**: cada una muestra la pantalla o la ventana de su dirección nueva, con la dirección nueva (CA7–CA9, SC-005). Son `/`, `/vehiculos/nuevo`, `/vehiculos/42`, `/vehiculos/42/patente/corregir`, `/vehiculos/42/services/nuevo`, `/vehiculos/42/services/7/editar`, `/perfil`, `/perfil/email`, `/perfil/contrasena` y `/perfil/eliminar-cuenta`.
  - **Sin sesión, las filas 11 a 14**: `/iniciar-sesion`, `/crear-cuenta` y `/recuperar-contrasena` muestran su pantalla en la dirección nueva. `/confirma-tu-email`, sin un email recién cargado, termina en `/login` (CL9).
  - **CL12**: con `["/vehicles", "/perfil"]`, termina en `/profile`, y con "volver" se ve "Mis vehículos" en `/vehicles`, nunca `/perfil`.
  - **CL6**: sin sesión, `/vehiculos/42` y `/perfil/contrasena` terminan en `/login`. Al entrar, se ve "Mis vehículos" en `/vehicles`.
  - **CL11**: con sesión, `/crear-cuenta` termina en `/vehicles`.
  - **Página y año**: `/vehiculos/42?pagina=3&anio=2019` muestra la página 3 con 2019 elegido, en `/vehicles/42?page=3&year=2019` (escenario 4 de la US2).
  - **CL8**:
    - `/vehicles?pagina=2` termina en `/vehicles?page=2`;
    - `/vehicles?pagina=99` termina en la última página que existe, como en v5;
    - `/?pagina=2` termina en `/vehicles?page=2`.
  - **CL10**:
    - `/iniciar-sesion/` y `/login/` terminan en `/login`;
    - `/vehicles/new/` muestra "Agregar vehículo" en `/vehicles/new`;
    - `/vehicles/`, mientras `getMe` no responde, muestra el esqueleto de "Mis vehículos" y no el de un vehículo, en `/vehicles` (R8).
  - **CL7**: `/eliminar-cuenta` termina en `/vehicles` con sesión y en `/login` sin sesión.
  - **CL3**:
    - `/vehiculos/{otro}`, con `getVehicle` en 404, muestra "No encontramos lo que buscás." en `/vehicles/{otro}`;
    - `/vehiculos/42/services/999/editar` lo muestra dentro de la ventana, en `/vehicles/42/services/999/edit`.
- [X] T023 [US2] Los enlaces viejos de los emails con `StrictMode` (RN5, CL2, CL13), en el mismo `describe`, después de T022. Son tests de verificación.
  - `/confirmar-email/tok` termina en `/verify-email/confirm/tok`, y `AccountService.confirmEmail` se llama una vez, con `tok`.
  - `/contrasena-nueva/9MM9_hU-g1JC` termina en `/reset-password/9MM9_hU-g1JC`:
    - `AccountService.checkPasswordReset` se llama una vez;
    - la contraseña nueva se guarda con `AccountService.resetPassword` (escenario 5 de la US2).
  - `/confirmar-nuevo-email/tok` termina en `/verify-email-change/tok`, y `AccountService.confirmEmailChange` se llama una vez.
  - **CL2**: un enlace viejo usado o vencido, con la respuesta de sus tests de siempre, muestra "Este enlace ya no sirve" en la dirección nueva.
  - **CL13**: `/confirmar-email/tok` con la sesión de otra cuenta hace lo mismo que el test que ya existe del enlace nuevo con sesión.
- [X] T024 [US2] Primero los tests de la primera entrada (R9, CA9, CA13), que tienen que fallar:
  - **En `client/__tests__/router/GuanteraRouter.test.tsx`**, cada dirección como única entrada. Hoy "Cancelar" hace `navigate(-1)` en la primera entrada de `MemoryRouter`, que no hace nada, y la ventana sigue abierta:
    - `/vehiculos/42/services/nuevo`: "Cancelar" cierra la ventana y deja la pantalla del vehículo en `/vehicles/42`. Lo mismo con la X, con Escape y con "Guardar";
    - `/perfil/contrasena`: "Cancelar" deja "Mi perfil" en `/profile`;
    - `/vehicles/new/`: "Cancelar" deja "Mis vehículos" en `/vehicles`;
    - `/vehicles/42/services/new?pagina=2`: "Cancelar" deja `/vehicles/42?page=2`.
  - **En `client/__tests__/router/LegacyRoute.test.tsx`**:
    - con la dirección vieja como única entrada (`key === "default"`), la nueva lleva `entry: true` y el resto del `state` que traía;
    - con historia antes (`["/vehicles", "/perfil"]`), no lleva `entry`.
  - **En `client/__tests__/hooks/useRouter.test.tsx`**: `goBack` en una entrada que no es la primera pero tiene `{ entry: true }` en el `state` va al `fallback` con `replace` y conserva el `search`.
- [X] T025 [US2] Implementar la marca de la primera entrada (R9), hasta que pase T024:
  - `client/src/router/LegacyRoute.tsx`: si `location.key === "default"`, el `state` del `<Navigate>` es el que traía con `entry: true` agregado;
  - `client/src/hooks/useRouter.tsx`: `goBack` trata como primera entrada la que tiene `key === "default"` o `entry: true` en el `state`. En las dos, va al `fallback` con `replace` y conserva el `search`.
- [X] T026 [P] [US2] Primero los enlaces nuevos en `server/__tests__/services/mail.service.test.ts`, que tienen que fallar (R11, RN5):
  - los textos completos y los `stringContaining` pasan a `http://localhost:3000/#/verify-email/confirm/…`, `http://localhost:3000/#/reset-password/…` y `http://localhost:3000/#/verify-email-change/…`;
  - el asunto, el resto del texto y los renglones quedan iguales.
- [X] T027 [US2] En `server/src/constants/emails.constant.ts` ([R11](./research.md#r11-enlaces-de-los-emails-fr-006-rn5)):
  - `CONFIRM_LINK_PATH = "/#/verify-email/confirm/"`;
  - `RESET_LINK_PATH = "/#/reset-password/"`;
  - `EMAIL_CHANGE_LINK_PATH = "/#/verify-email-change/"`.

  Después, en `server/`, `npm run lint`, `npm run type-check` y `npm test`, con Docker corriendo: pasa T026. Va después de T002.

**Checkpoint**: US1 y US2 funcionan juntas. T022–T026 en verde, en `client/` y en `server/`. En el navegador, `#/vehiculos/{AB}/services/nuevo`, abierto en una pestaña nueva, se cierra con "Cancelar" y deja la pantalla del vehículo. Un email pedido ahora trae `#/reset-password/…`.

---

## Fase 5: User Story 3 — Guantera se ve igual con cualquier tamaño de letra (Priority: P2)

**Goal**: todas las medidas de los estilos en `rem`, sin `px` ni `em`, sin que cambie nada a la vista con ningún tamaño de letra. La excepción es la distancia del globo al borde, que crece con la letra (fase 4 del plan; R1–R5, R13; CA1–CA4, CL4, CL5, FR-001–FR-003, SC-001–SC-003).

**Independent Test**: en Chrome, medir la posición y el tamaño de cada elemento de cada pantalla y ventana, antes y después del cambio, a 390, 768 y 1.440 px de ancho, con la letra normal y en "Grande", y compararlos al píxel. Repetir con la letra al 200 % en un celular de 320 px.

### Tests para User Story 3

- [X] T028 [P] [US3] Primero el margen del globo en `client/__tests__/components/Tooltip.test.tsx`, dentro de `describe("position")`, con los mocks de medidas que ese `describe` ya usa (R4):
  - con el botón pegado al borde derecho de la ventana, el globo queda a 8 px del borde con la letra de la raíz en 16 px (la de `jest.setup.ts`);
  - con `document.documentElement.style.fontSize = "20px"`, queda a 10 px.

  El de 20 px tiene que fallar. El de 16 px es de verificación.

### Implementación de User Story 3

- [X] T029 [US3] El margen del globo y la consulta del paginador (R2, R4):
  - `client/src/constants/vars.ts`:
    - `TOOLTIP_VIEWPORT_MARGIN_PX = 8` pasa a `TOOLTIP_VIEWPORT_MARGIN_REM = 0.5`;
    - `WIDE_SCREEN_QUERY` pasa a `"(min-width: 40rem)"`;
  - `client/src/components/Tooltip/Tooltip.tsx`: dentro de `place()`, el margen es `TOOLTIP_VIEWPORT_MARGIN_REM * parseFloat(getComputedStyle(document.documentElement).fontSize)`. `placeTooltip` lo sigue recibiendo en px, sin cambios.

  Pasa T028, y los tests de `Paginator` y de `useMediaQuery` siguen pasando, porque usan la constante. Comparte `vars.ts` con T016.
- [X] T030 [P] [US3] `client/src/styles/global.css` ([contracts/units.md](./contracts/units.md#qué-cambia)):
  - los cuatro `@media`, a `(min-width: 40rem)` y `(min-width: 64rem)`;
  - `--measure: 32rem`;
  - en `.visually-hidden`, `width` y `height` de `0.0625rem` y `margin: -0.0625rem`.
- [X] T031 [P] [US3] `@container (max-width: 10rem)` en los cuatro campos:
  - `client/src/components/TextField/TextField.css`;
  - `client/src/components/PasswordField/PasswordField.css`;
  - `client/src/components/WorkDoneField/WorkDoneField.css`;
  - `client/src/components/DateField/DateField.css`.
- [X] T032 [P] [US3] El filtro, los estados y el paginador:
  - `client/src/components/ServiceRecordFilters/ServiceRecordFilters.css` y `client/src/components/StateCard/StateCard.css`: `@media (min-width: 40rem)` y `@container (max-width: 10rem)`;
  - `client/src/components/Paginator/Paginator.css`: `@media (min-width: 40rem)` y `@container (max-width: 12.75rem)`.
- [X] T033 [P] [US3] El ícono centrado con el primer renglón (R3), y los cortes del aviso:
  - `client/src/components/AlertMessage/AlertMessage.css`: `margin-block: calc((1.5 * var(--font-size-sm) - var(--icon-size-control)) / 2)`;
  - `client/src/components/FieldHint/FieldHint.css`: `margin-block: calc((1.25rem - var(--icon-size-error)) / 2)`;
  - `client/src/components/Toast/Toast.css`:
    - `margin-block: calc((1.5 * var(--font-size-md) - var(--icon-size-control)) / 2)`;
    - sus dos `@media`, a `40rem` y `64rem`.
- [X] T034 [P] [US3] Los cortes de pantalla de los demás componentes, a `40rem` y `64rem`:
  - `client/src/components/AppHeader/AppHeader.css` (dos);
  - `client/src/components/AuthCard/AuthCard.css`;
  - `client/src/components/ConfirmDialog/ConfirmDialog.css`;
  - `client/src/components/ProfileSkeleton/ProfileSkeleton.css`;
  - `client/src/components/ServiceRecordItem/ServiceRecordItem.css`;
  - `client/src/components/VehicleCard/VehicleCard.css`;
  - `client/src/components/Window/Window.css`.
- [X] T035 [P] [US3] Los cortes de pantalla de las pantallas, a `40rem` y `64rem`:
  - `client/src/pages/MyVehiclesPage/MyVehiclesPage.css` (dos);
  - `client/src/pages/ProfilePage/ProfilePage.css`;
  - `client/src/pages/ServiceRecordFormPage/ServiceRecordFormPage.css`;
  - `client/src/pages/VehiclePage/VehiclePage.css`.
- [X] T036 [US3] Cierre de los cambios:
  - la búsqueda de medidas de [contracts/units.md](./contracts/units.md#control-automático) no encuentra nada;
  - `grep -rnE "TOOLTIP_VIEWPORT_MARGIN_PX|40em|64em" client/src client/__tests__` no encuentra nada;
  - `npx prettier --check` en los 22 `.css` cambiados;
  - `npm run lint`, `npm run type-check` y `npm test` en `client/`.
- [X] T037 [US3] Medir al píxel en Chrome de escritorio (V4 de [quickstart.md](./quickstart.md#escenarios-de-validación), [R13](./research.md#r13-se-ve-igual-al-píxel-fr-003-sc-001-sc-002-sc-003-cl4-cl5), SC-001):
  - **Datos**: los de [quickstart.md](./quickstart.md#datos-de-prueba), con `dev.docker-compose.yml`:
    - una cuenta como Ana: AB 123 CD con 37 services de 2019 y de 2024, AC 456 EF y A 123 BCD;
    - una como Beto, con 20 vehículos;
    - las dos son las cuentas de T002, que siguen hasta el final de T045. Si esta sesión no tiene sus contraseñas, ver "Datos de prueba del agente". Las cuentas del dueño no se tocan.
  - **Cómo se mide**:
    - con un `<iframe>` del mismo origen por cada ancho: 390, 768 y 1.440 px;
    - con el CSS nuevo, se mide la caja (`getBoundingClientRect`) de cada elemento que se pinta y de cada renglón de texto (`Range.getClientRects`);
    - después, el contenido de cada `<style>` de Vite pasa a ser el del `.css` del último commit (`git show HEAD:client/src/…`, o `main:` si el dueño ya commiteó los `.css` de esta fase), y se mide otra vez con el mismo JS.
  - **Qué se mide**:
    - todas las pantallas, ventanas y confirmaciones;
    - los estados: "No se pudo cargar.", sin resultados, sin services y "No encontramos lo que buscás.";
    - las pantallas sin sesión.
  - **Con qué letra**: la normal y la "Grande". Para la "Grande" se usa la configuración de Chrome o, si no se puede cambiar, `html { font-size: 125% }` en el marco. Con el marco, los cortes de pantalla no cambian, y SC-002 queda para V5 (T049). Además, a 768 px se mide el armado de tablet, que con la "Grande" real no aparece (el corte pasa a 800 px). Si se usa el marco, se anota al final de esta lista, y esa combinación queda para T049.
  - **Qué queda afuera**: los elementos que no se pintan (`.visually-hidden`) y la posición del globo con otro tamaño de letra (FR-003).
  - **Resultado esperado**: cero diferencias. Se anota al final de esta lista cuántas combinaciones de pantalla, ancho y letra se midieron. Si aparece una diferencia, es un error de la conversión: se corrige y se mide otra vez.

**Checkpoint**: las tres historias funcionan. T028 en verde. La búsqueda de medidas no encuentra nada, y T037 da cero diferencias al píxel.

---

## Fase 6: Convención (HU4, FR-011)

**Propósito**: que la convención se mantenga. Dos controles automáticos corren antes de cada commit y en el control de cada cambio: las tres búsquedas y el test de las rutas (fase 5 del plan; [R12](./research.md#r12-controles-automáticos-fr-011)).

- [X] T038 `.husky/pre-commit`, en este orden:
  1. desde la raíz, las tres búsquedas, cada una con `if …; then exit 1; fi`, como las de "Sin comentarios" de CI:
     - la de medidas de [contracts/units.md](./contracts/units.md#control-automático);
     - la de direcciones viejas del client de [contracts/addresses.md](./contracts/addresses.md#controles-automáticos);
     - la de enlaces del server: `grep -rn '#/' server/src | grep -vE …`;
  2. en `client/`, `npx jest __tests__/router/GuanteraRouter.addresses.test.tsx`;
  3. `npx lint-staged` en `client/` y en `server/`, como hoy.

  Sin comentarios: CI rechaza los renglones de este archivo que empiezan con `#`.
- [X] T039 [P] `.github/workflows/ci.yml`:
  - un trabajo nuevo, `conventions` ("Convenciones"), con `actions/checkout@v4.2.2` y las mismas tres búsquedas de T038, escritas igual;
  - `build-docker` pasa a necesitarlo: `needs: [client, server, no-comments, conventions]`;
  - "Sin comentarios" no se renombra. El test de las rutas ya corre en "Client", con `npm run test:coverage`.
- [X] T040 V8 de [quickstart.md](./quickstart.md#escenarios-de-validación): cada control falla cuando debe (FR-011). Sin commitear y sin nada en el área de preparación (`git diff --cached --quiet`), se prueba cada caso por separado, se corre `sh .husky/pre-commit` desde la raíz y se deshace el cambio:
  - `margin: 1px;` en un `.css`;
  - `2em` en un `@container`;
  - `<Link to="/vehiculos/1">` en una pantalla;
  - `"/#/contrasena-nueva/"` en `server/src`;
  - `<Route path="/garage">` en `GuanteraRouter`.

  Con cada uno, el hook falla y muestra el archivo y el renglón. Para la ruta, muestra el test con la dirección de más. Las búsquedas de `ci.yml`, corridas en local, fallan igual. Sin los cambios, el hook pasa, y `git status` queda como estaba.

**Checkpoint**: el hook y el trabajo "Convenciones" pasan sobre el código de v8 y fallan con cada caso de V8.

---

## Fase 7: Polish y cierre

**Propósito** (fase 6 del plan):

- los controles de los dos paquetes y las búsquedas de quickstart.md;
- `nplus1`;
- el recorrido de un agente en Chrome;
- las verificaciones del dueño: V1–V8 y las que vienen de 007;
- el mantenimiento de CLAUDE.md y del mapa de specs.

### Controles automáticos y del agente

- [X] T041 [P] Controles del client ([quickstart.md](./quickstart.md#controles-automáticos)), en `client/`:
  - `npm run lint`, `npm run type-check`, `npm run test:coverage` (70 % o más) y `npm run build`;
  - anotar el peso con gzip del chunk inicial y del CSS, contra el de T001 y el de v7 (111,73 kB y 5,6 kB);
  - la libreta (`logbookPdfService-*.js`) sigue fuera del chunk inicial.
- [X] T042 [P] Controles del server, en `server/`:
  - `npm run lint`, `npm run type-check`, `npm run test:coverage` (70 % o más) y `npm run build`;
  - `git diff --stat main -- server/` muestra solo `server/src/constants/emails.constant.ts` y `server/__tests__/services/mail.service.test.ts`.
- [X] T043 [P] Búsquedas de [quickstart.md](./quickstart.md#controles-automáticos) y de esta lista, sin `node_modules`:
  - la de medidas y las dos de direcciones: nada;
  - `git diff main -- client/src/constants/texts.ts`: nada (SC-008);
  - `git diff main -- server/src/constants/emails.constant.ts`: solo los tres caminos (RN5);
  - `grep -rn '"/"' client/src`: solo `legacyAddresses.ts` y `toCurrentAddress.ts` (R7);
  - `git diff main -- client/src/helpers/buildLogbookContent.ts client/src/services/logbookPdfService.ts`: vacío (la libreta no cambia);
  - `git diff --stat main -- client/src`: solo los archivos de Scale/Scope del plan;
  - ningún `.tsx`, `.ts` ni `.css` nuevo tiene comentarios, y el paso "Sin comentarios" de `.github/workflows/ci.yml`, corrido en local, pasa.
- [X] T044 `nplus1 scan` otra vez (T069 de 003; quickstart.md). La iteración no toca la API. Si sigue sin ver las rutas con `prefix: "/api"` o sin capturar las consultas de los tests, se anota como en T057 de 007.
- [X] T045 Recorrido de un agente en Chrome de escritorio, con lo que se puede probar ahí (plan, 6.2).
  - **Datos**: los de T037, más los emails de T002. Al terminar se eliminan las cuentas de prueba, también `antes@mail.com`, que V3 deja confirmada. No se tocan las del dueño.
  - **V1**: cada dirección de la [tabla de RN3](./contracts/addresses.md#direcciones-nuevas-rn3), con y sin sesión, en la barra del navegador:
    - al actualizar, la misma pantalla, ventana, página y año;
    - con "Editar service" abierta, Atrás la cierra y Adelante la vuelve a abrir;
    - `#/` con y sin sesión, `#/cualquier-cosa` y `#/vehicles/{Beto}`.
  - **V2**: cada dirección de la [tabla de RN4](./contracts/addresses.md#direcciones-viejas-rn4) en una pestaña nueva, con y sin sesión, más los casos de V2:
    - con Guantera abierta en `#/vehicles`, escribir `#/perfil` en la barra y tocar Atrás (CL12);
    - abrir `#/vehiculos/{AB}/services/nuevo` y `#/perfil/contrasena` en una pestaña nueva y cerrar con "Cancelar", con la X y con Escape (R9).
  - **V3, con Mailpit**:
    - los enlaces de T002;
    - una confirmación, una recuperación y un cambio de email pedidos con v8, comparando cada texto con el de v7;
    - los enlaces ya usados (CL2);
    - el enlace viejo de confirmación con la sesión de otra cuenta (CL13);
    - `#/confirma-tu-email` y `#/verify-email` sin email (CL9).
  - **V5, en marcos**:
    - 320 px con la letra al 200 % (`font-size: 200%` en la raíz del marco): nada se desplaza de costado, el paginador está como en v7 y el ojo queda debajo del campo angosto;
    - la letra "Muy pequeña" (`font-size: 56.25%`, 9 px) en "Mis vehículos" y en AB 123 CD;
    - con la letra normal, "Mis vehículos" de Beto a 639, 640, 1.023 y 1.024 px.

    Si el agente puede cambiar el tamaño de letra de Chrome a "Grande", también SC-002 (800 y 1.280 px). Si no, queda para T049.
  - **V6**: el globo del tacho pegado al borde derecho, a 8 px con la letra normal y a 10 px con la raíz del marco al 125 %.
  - **V7**: los textos de las pantallas recorridas, iguales a los de `git show main:client/src/constants/texts.ts`.
  - **V4**: solo si algún `.css` cambió después de T037.
  - **Resultados**: lo que se verificó se anota al final de esta lista. Lo que falle se corrige con un test que falle antes o, si es de disposición, midiéndolo en Chrome antes y después ([005]).

### Verificaciones manuales de V1–V8 (las hace el dueño)

Cada una con el "Cómo" y el "Resultado esperado" de su fila en [quickstart.md](./quickstart.md#escenarios-de-validación), con sus datos de prueba, en el celular y en la computadora salvo que la fila diga otra cosa. V4 la hace un agente en T037. La parte de V8 que se puede hacer sin commitear, en T040.

- [ ] T046 V1 (US1): las direcciones nuevas, con y sin sesión, actualizando cada pantalla y con Atrás y Adelante (CA6, CA12–CA16, SC-004, SC-007).
- [ ] T047 V2 (US2): las direcciones viejas en una pestaña nueva, con y sin sesión. En el celular, CL12 con el Atrás de Android y el gesto de Atrás del iPhone. Las ventanas abiertas desde afuera se cierran con "Cancelar", la X y Escape (R9).
- [ ] T048 V3: los emails de T002 (o el reemplazo de quickstart.md si vencieron) y los tres pedidos con v8, comparados en Mailpit con los de v7 (CA5, CA10, CA11, CL2, CL9, CL13, SC-006).
- [ ] T049 V5: la letra "Grande" real de Chrome, con "Mis vehículos" de Beto entre 700 y 1.400 px: 2 columnas desde 800 y 3 desde 1.280 (SC-002). También:
  - la letra normal desde 500 px;
  - el celular de 320 px con la letra al 200 %;
  - "Muy pequeña";
  - el zoom de 50 % a 200 % (CA3, CA4, CL4, CL5, SC-003).
- [ ] T050 V6: el globo junto al borde con el mouse, a 8 px con la letra normal y a 10 px con "Grande" (FR-003, RN6).
- [X] T051 V7: ningún texto nuevo, cambiado ni en inglés, salvo la dirección (CA16, FR-007, SC-008).
- [ ] T052 V8, al hacer el primer commit de esta rama: el hook corre las tres búsquedas y el test de las rutas, y pasa. Junto con T108.

### Verificaciones que vienen de 007 (las hace el dueño)

Cada una según su fila en [tasks.md de 007](../007-iconos/tasks.md#verificaciones-que-vienen-de-006-las-hace-el-dueño) y la [guía de 007](../007-iconos/quickstart.md), que incluye las de 006, 005, 004, 003 y 002. Se leen en v8 con la tabla [Cómo leer los escenarios de v7 a v2 en v8](./quickstart.md#cómo-leer-los-escenarios-de-v7-a-v2-en-v8). Las que repiten un V de arriba se pueden marcar juntas.

Lo que el recorrido de cierre de 007 ya probó en Chrome de escritorio no se repite. Lo que les falta, según "Pasa a la próxima spec" de [007](../007-iconos/tasks.md#recorrido-de-cierre-en-chrome-de-escritorio-2026-12-07) y Assumptions de la spec:

- el celular real (Android e iPhone) y la tablet táctil, con Atrás de Android y el gesto de Atrás;
- TalkBack y VoiceOver;
- el modo de alto contraste de Windows y el modo oscuro;
- el throttling real de DevTools ("Slow 4G" y "Offline") y la opción de reducir el movimiento del sistema;
- los tiempos en el celular de referencia;
- dos dispositivos reales;
- los 48 px con pantalla táctil y la letra grande del celular;
- Firefox, Safari y Edge, y la opción "Grande" real de los navegadores;
- Lighthouse;
- los gestores de contraseñas y el teclado del celular;
- las libretas en Acrobat Reader o con `pdffonts`, en otro celular y en otra computadora sin las tipografías;
- producción real:
  - HTTPS y la redirección de `http://`;
  - la cookie `__Host-` con `Secure`;
  - el proxy;
  - las copias con `BACKUP_ENABLED=true`;
  - Uptime Kuma;
  - el SMTP real en Gmail y en Outlook;
- la prueba de 1.000 dueños con k6;
- la revisión de FR-011 de v2;
- el pre-commit, al commitear;
- T069 de 003 (`nplus1`, T044);
- la flecha del filtro por año con la lista abierta (T112).

- [ ] T053 (T059 de 007) V1 de v7 (US1 de v7): la tarjeta de service en AB 123 CD y en AC 456 EF, en el celular y en la computadora; TalkBack y VoiceOver para el escenario 5; CL10 de v7 con el teclado y con el mouse.
- [ ] T054 (T060 de 007) V2 de v7 (US2 de v7): cada ícono en su lugar, en todas las pantallas, con los estados de la guía de v7 provocados (CL9, CL14 y CL16 de v7).
- [ ] T055 (T061 de 007) V3 de v7 (US3 de v7): el ojo, la X, el paginador y el botón de la cuenta, con "Slow 4G" para CL2, la tablet con mouse para CL3 y la letra al 200 % para CL11 de v7.
- [ ] T056 (T062 de 007) V4 de v7: solo con el teclado en la computadora, y solo con TalkBack y con VoiceOver (FR-004, FR-007 y SC-002 de v7).
- [ ] T057 (T063 de 007) V5 de v7: el modo de alto contraste real de Windows y el verificador de contraste (CA23, CL17 y SC-005 de v7).
- [ ] T058 (T064 de 007) V6 de v7: la letra en "Grande" y al 200 % en el celular de 320 px, y Chrome de escritorio a 320, 375, 800 y 1.280 px (CA4, CL5, CL11, CL15 y SC-006 de v7), junto con T049.
- [ ] T059 (T065 de 007) V7 de v7: "Slow 4G" real, la opción de reducir el movimiento del sistema y los tiempos de v2 a v6 en el celular de referencia (CA24, CL4 y SC-007 de v7).
- [ ] T060 (T066 de 007) V8 de v7: la libreta de AB 123 CD, igual que en v6 (CA5, FR-006 y SC-009 de v7). v8 tampoco cambia la libreta.
- [ ] T061 (T067 de 007, T069 de 006) V1 de v6 (US1): el menú en "Mis vehículos", en un vehículo y en "Mi perfil", en el celular y en la computadora, contando los Atrás, con "Offline" para CL27 y "reducir movimiento" para CL29 de v6.
- [ ] T062 (T068 de 007, T070 de 006) V2 de v6 (US2): "Mi perfil" y "Eliminar cuenta", con "Slow 4G" para CA11, dos cuentas para CA13 y una ventana privada para CL26 de v6.
- [ ] T063 (T069 de 007, T071 de 006) V3 de v6 (US3): cambiar la contraseña con Ana en dos dispositivos, con el bloqueo compartido, el enlace de recuperación y el cambio de email pedidos antes, y los dos "Guardar" casi a la vez (CL28 de v6).
- [ ] T064 (T070 de 007, T072 de 006) V4 de v6 (US4): cambiar el email con Ana, mirando cada email en Mailpit, con Beto y Carla para CA19, `sinconfirmar@mail.com` para CL12 y la sesión de Beto para CL15 de v6.
- [X] T065 (T071 de 007, T073 de 006) V5 de v6 (US5): dos dispositivos, "Offline", "Slow 4G" y el SMTP caído (CL8, CL20 y CL30 de v6).
- [ ] T066 (T072 de 007, T074 de 006) V6 de v6: solo con el teclado en la computadora, y solo con TalkBack y con VoiceOver en los celulares (CA5, CA6 y SC-007 de v6), junto con T056.
- [ ] T067 (T073 de 007, T075 de 006) V7 de v6: el celular de 320 px con la letra al 200 % y Chrome de escritorio a 320, 375, 800 y 1.280 px, con el verificador de contraste (CL9, CL21, CL22, SC-008 y SC-009 de v6), junto con T058.
- [ ] T068 (T074 de 007, T076 de 006) V8 de v6: los tiempos en el celular de referencia con 4G (SC-001 y SC-003 de v6) y, en producción, el email en Gmail y en Outlook (SC-004 de v6), junto con T059.
- [X] T069 (T075 de 007, T077 de 006) V9 de v6: la prueba de 1.000 dueños con `seed.ts` y `load-test.js` de esta rama, contra producción o un servidor igual, con el SMTP apuntando a un correo de prueba (CA27 y SC-002 de v6).
- [ ] T070 (T076 de 007, T079 de 006, T079 de 005) V1 de v5 (US1): en el celular de referencia y en la computadora, con "Slow 4G" para el escenario 5 y el PDF para el 12.
- [ ] T071 (T077 de 007, T080 de 006, T080 de 005) V2 de v5 (US2): en el celular y en la computadora, mirando la pestaña Red de DevTools al escribir rápido.
- [ ] T072 (T078 de 007, T081 de 006, T081 de 005) V3 de v5 (US3): con Beto (20 vehículos) y Carla (12).
- [ ] T073 (T079 de 007, T082 de 006, T082 de 005) V4 de v5 (US4): con AB 123 CD, volviendo a dejar 37 services antes de cada escenario, y "Slow 4G" para el 9.
- [ ] T074 (T080 de 007, T083 de 006, T083 de 005) V5 de v5 (US5): con dos dispositivos reales, "Offline" y "No throttling".
- [ ] T075 (T081 de 007, T084 de 006, T084 de 005) V6 de v5: el paginador a 320, 375, 800 y 1.280 px y con la letra al 200 % en el celular, en una fila o con "Página X de Y" arriba de las flechas cuando no entra (F1 de v7), junto con T058; AF 999 AA y A 123 BCD (10.000 services) para CL11 de v5.
- [ ] T076 (T082 de 007, T085 de 006, T085 de 005) V7 de v5: teclado, TalkBack y VoiceOver en las dos listas, con las flechas "Página anterior" y "Página siguiente" en el celular.
- [ ] T077 (T083 de 007, T086 de 006, T086 de 005) V8 de v5: los tiempos en el celular de referencia (SC-001 y SC-004 de v5).
- [X] T078 (T084 de 007, T087 de 006, T087 de 005) V9 de v5: la prueba de 1.000 dueños, junto con T069.
- [ ] T079 (T085 de 007, T088 de 006, T088 de 005) V10 de v5: lo que se busca no queda en registros (Docker, `activity_log` y, en producción, el proxy del servidor).
- [ ] T080 (T086 de 007, T089 de 006, T089 de 005) V11 de v5: actualizar con la ventana de editar abierta (CL13 de v5), también sin conexión y con el service eliminado desde la computadora.
- [ ] T081 (T087 de 007, T090 de 006, T090 de 005) V12 de v5: el campo Email con los gestores de contraseñas de Chrome y Safari del iPhone, el teclado del celular, y axe DevTools y Lighthouse en las tres pantallas. También "Email nuevo" de "Cambiar email" (`autocomplete="email"`): el gestor no completa el email actual.
- [ ] T082 (T088 de 007, T091 de 006, T091 de 005, T090 de 004) V1 de v4 en el celular de referencia y en el iPhone, con el teléfono en inglés (calendario, CL19, CL20 y "Slow 4G"). Desde v7, tocar el calendario del campo "Fecha" también abre el del dispositivo.
- [ ] T083 (T089 de 007, T092 de 006, T092 de 005, T091 de 004) V2 de v4 en el celular y en la computadora: Atrás de Android, el gesto de Atrás del iPhone, la confirmación como tarjeta centrada y todas las formas de cerrarla, también la X de las ventanas.
- [ ] T084 (T090 de 007, T093 de 006, T093 de 005, T092 de 004) V3 de v4 en el celular de referencia, con SC-001 de v4 en AD 100 AA.
- [ ] T085 (T091 de 007, T094 de 006, T094 de 005, T093 de 004) V4 de v4, con el PDF para CA28 de v4.
- [ ] T086 (T092 de 007, T095 de 006, T095 de 005, T094 de 004) V5 de v4.
- [ ] T087 (T093 de 007, T096 de 006, T096 de 005, T095 de 004) V6 de v4 en Chrome, Firefox y Safari de Mac, con la opción "Grande" real del navegador (también CA4 de v7). En v8, también los cortes de V5 en Safari, por el error viejo con `rem` en las consultas de medios ([research R2](./research.md#r2-cortes-de-pantalla-y-de-contenedor-en-rem-fr-001-fr-002-rn1-rn2)).
- [ ] T088 (T094 de 007, T097 de 006, T097 de 005, T096 de 004) V7 de v4 con el throttling real de DevTools ("Slow 4G" y "Offline"), "reducir el movimiento" del sistema y dos dispositivos reales.
- [ ] T089 (T095 de 007, T098 de 006, T098 de 005, T097 de 004) V8 de v4: las libretas con Acrobat Reader o `pdffonts`, en un celular y en una computadora sin las tipografías, y el tiempo en el celular de referencia (SC-009 de v4, con el chunk de la libreta que anota T041).
- [ ] T090 (T096 de 007, T099 de 006, T099 de 005, T098 de 004) V9 de v4 (a) con Lighthouse y (c) con el modo oscuro del dispositivo.
- [ ] T091 (T097 de 007, T100 de 006, T100 de 005, T099 de 004) V10 de v4 (b) TalkBack y VoiceOver, (c) el tamaño de texto real de Android y (d) los gestores de contraseñas (junto con T081).
- [ ] T092 (T098 de 007, T101 de 006, T101 de 005, T100 de 004) V11 de v4, el rendimiento en el celular de referencia (SC-002, SC-003, SC-008 y SC-010 de v4), junto con T077.
- [X] T093 (T099 de 007, T102 de 006, T102 de 005, T101 de 004) V12 de v4, la prueba de 1.000 dueños, junto con T069.
- [ ] T094 (T100 de 007, T103 de 006, T103 de 005, T102 de 004) V13 de v4, las tipografías sin terceros, en el entorno de producción completo. Desde v7, también que ningún ícono se pide a otro servicio (RN7 de v7).
- [ ] T095 (T101 de 007, T104 de 006, T104 de 005, T103 de 004) V14 de v4, los criterios de v1–v3 que siguen vigentes, con las tablas de cambios de v4, v5, v6, v7 y v8.
- [ ] T096 (T102 de 007, T105 de 006, T105 de 005, T104 de 004, T077 de 003) V1–V8 de v3 y V1–V7 de v4, en el celular de referencia y en la computadora, con dos dispositivos reales y con "Slow 4G" y "Offline" reales.
- [ ] T097 (T103 de 007, T106 de 006, T106 de 005, T105 de 004, T078 de 003) las libretas de 0, 1, 3 y 100 services (T167 de v2 y T096 de v1), más V8 de v4.
- [ ] T098 (T104 de 007, T107 de 006, T107 de 005, T106 de 004, T079 de 003) V9 de v2 en producción (T168 de v2), con los encabezados de `/api/vehicles/<id>`, más V13 de v4.
- [ ] T099 (T105 de 007, T108 de 006, T108 de 005, T107 de 004, T080 de 003) V10 de v2 con el SMTP real, en Gmail y en Outlook (T169 de v2). Un enlace usado muestra "Este enlace ya no sirve", con el eslabón cortado. Junto con SC-004 de v6 de T068. En v8, también un enlace enviado antes de publicar v8 y abierto después (RN5).
- [ ] T100 (T106 de 007, T109 de 006, T109 de 005, T108 de 004, T081 de 003) V11 de v2 con la tabla de v3 (T170 de v2 y T098 de v1), más V11 de v4.
- [X] T101 (T107 de 007, T110 de 006, T110 de 005, T109 de 004, T082 de 003) la prueba de 1.000 dueños mide "Mis vehículos" con el último service, junto con T069.
- [ ] T102 (T108 de 007, T111 de 006, T111 de 005, T110 de 004, T083 de 003) V13 de v2 en producción con `BACKUP_ENABLED=true`, y V12 de v3 (T172 de v2). La copia incluye `email_changes`.
- [ ] T103 (T109 de 007, T112 de 006, T112 de 005, T111 de 004, T084 de 003) V14 de v2 con Uptime Kuma (T173 de v2).
- [ ] T104 (T110 de 007, T113 de 006, T113 de 005, T112 de 004, T085 de 003) V15 de v2 después de V1–V5 (T174 de v2). El registro de actividad sigue sin patentes, services, búsquedas, contraseñas ni enlaces, junto con T079.
- [ ] T105 (T111 de 007, T114 de 006, T114 de 005, T113 de 004, T086 de 003) V16 de v2 sobre las pantallas de v8 (T175 de v2 y T099 de v1), más V9 y V10 de v4, con la comprobación de T178 de v2 en el celular, Safari y Firefox.
- [ ] T106 (T112 de 007, T115 de 006, T115 de 005, T114 de 004, T087 de 003) V17 de v2, con una libreta de cada vehículo (T176 de v2 y T100 de v1), más V8 de v4.
- [ ] T107 (T113 de 007, T116 de 006, T116 de 005, T115 de 004, T088 de 003) la revisión de la línea de FR-011 de v2 por alguien que sepa de la ley 25.326, antes de publicar (T177 de v2). Si cambia el texto, se cambia primero en la spec.
- [ ] T108 (T114 de 007, T117 de 006, T117 de 005, T116 de 004, T089 de 003) la comprobación de T004 de v2 al commitear. Un archivo mal formateado en `client/` y otro en `server/` se corrigen en el pre-commit. Junto con T052.
- [ ] T109 (T115 de 007, T118 de 006, T118 de 005) Los 48 px de alto con pantalla táctil en el celular real (Fase 17 de v4):
  - "Anterior" y "Siguiente" desde 640 px;
  - el botón de la cuenta y las opciones del menú, junto con los botones de v4 (CA18 de v4, RN2 y RN3 de v6);
  - los 48 × 48 px del lápiz, el tacho, el ojo, la X y las flechas del paginador (RN3 de v7).
- [ ] T110 (T116 de 007, T119 de 006, T136 de 005) Escenarios 4 y 9 de V1 de v5 (con F5 y con la dirección copiada en otra pestaña, también con 2019 elegido y con "aceite" escrito), el 9 de V3 de v5 y V11 de v5, en el celular y en la computadora. En v8, la dirección copiada lleva `?page` y `?year`.
- [ ] T111 (T117 de 007, T120 de 006) La letra grande en el celular real, Android y iPhone (recorrido de T077 de 005):
  - el encabezado con el botón de la cuenta en la segunda fila, el menú, "Mi perfil" y sus ventanas, y las tarjetas, los botones y los campos de T138 de 005;
  - que Safari parta con guion (`-webkit-hyphens`) aunque no tenga `hyphenate-limit-chars`;
  - desde v7, que los íconos crezcan con el texto y que el ojo pase debajo del campo angosto (CL5 y CL15 de v7). El paginador sigue en una fila, o con "Página X de Y" arriba al 200 % (F1 de v7).
- [ ] T112 (T121 de 007) La flecha del filtro por año con la lista abierta ([research R20 de 007](../007-iconos/research.md)):
  - en Chrome y Edge, que reconocen `:open`, apunta hacia arriba;
  - en Firefox y Safari, sin `:open`, queda hacia abajo;
  - también en el celular real, Android y iPhone.

### Mantenimiento

- [X] T113 Actualizar CLAUDE.md con las decisiones de diseño y convenciones nuevas de esta feature, una línea por decisión, con referencia a la spec (p. ej. '[003] …'). No agregar entradas por agregar: solo información transversal y relevante para futuras features. Candidatas (del plan):
  - **Las líneas que nombran direcciones o `em`**:
    - `[003]`: `#/vehiculos/:vehicleId` pasa a `#/vehicles/:vehicleId`, y "Mis vehículos" (`#/`), a `#/vehicles`;
    - `[004]`: los cortes `40em` y `64em` pasan a `40rem` y `64rem`;
    - `[005]`: `?pagina=N&anio=AAAA` pasa a `?page=N&year=AAAA`, y `@container (max-width: 10em)`, a `10rem`;
    - `[006]`:
      - `#/perfil` pasa a `#/profile`, con sus ventanas `email`, `password` y `delete-account`;
      - `#/confirmar-nuevo-email/:token` pasa a `#/verify-email-change/:token`;
    - `[007]`: `12.75em` pasa a `12.75rem`;
    - "Medidas solo en `rem`": sale "(los `em` que quedan se pasan en su iteración 1)", y suma que lo controla un `grep` antes de cada commit y en CI.
  - **`[008]` Direcciones**:
    - las pantallas tienen direcciones en inglés (RN3 de 008), con `?page` y `?year`;
    - "Mis vehículos" es `/vehicles`, y ningún enlace lleva a `/`;
    - las direcciones viejas en español están solo en `constants/legacyAddresses.ts`;
    - `LegacyRoute`, con `toCurrentAddress`, las lleva a las nuevas con `replace` y saca la barra del final;
    - la primera entrada redirigida lleva `entry` en el `state`, y `goBack` la trata como `key === "default"`.
  - **`[008]` FR-011**:
    - un `grep` de unidades en los `.css`, dos de direcciones y `GuanteraRouter.addresses.test.tsx`, en `.husky/pre-commit` y en el trabajo "Convenciones" de CI;
    - una pantalla nueva suma su dirección a la tabla de su spec y a ese test.
  - **`[008]` Tests**: `jest.setup.ts` fija la letra de la raíz en 16 px antes de cada test, porque jsdom no la calcula.
  - **La línea `[002]` de N+1**: el resultado de T044.

  En ese mismo paso, actualizar `specs/README.md`:
  - la fila de 008 (número, nombre, qué aporta, estado y rama), con la iteración 1 implementada y lo que pasa a la próxima spec o iteración;
  - las filas de 002 a 007 si cambia su estado;
  - las notas `002 -> 008` a `006 -> 008`, con lo que haya cambiado al implementar (por ejemplo, que la barra del final se saca de la dirección);
  - el fuera de alcance acumulado.

## Fase 8: El tema oscuro para sitios (hallazgo del 2026-12-08)

- [X] T114 Con el tema oscuro para sitios de Chrome activado (`WebContentsForceDark`), Chrome oscurecía Guantera, con la chapa negra y las letras blancas, y no cumplía CL26 de v4. Lo encontró la prueba con Chrome sin ventana (sección de "Slow 4G", "Offline", modo oscuro y reducir el movimiento). El dueño pidió corregirlo.
  - Primero la spec: la aclaración del 2026-12-08.
  - `client/src/styles/global.css`: el `:root` pasa de `color-scheme: light` a `color-scheme: only light`.
  - `client/index.html`: el `<meta name="color-scheme">` pasa de `light` a `only light`, para que diga lo mismo que el CSS.
  - Cambiar solo el `<meta>` no alcanza: Chrome lo sigue oscureciendo.
  - El test nuevo `__tests__/styles/global.test.ts` lee los dos archivos. Sus dos pruebas fallaron antes del cambio y pasan después.
  - En Chrome 158 sin ventana, con el servidor de desarrollo, "Iniciar sesión" a 390 px se ve idéntica al píxel con la opción activada y sin ella. `color-scheme` vale `light only` en los dos casos, y `prefers-color-scheme: dark` se sigue cumpliendo con la opción.
  - Antes, con la imagen de producción, se había probado lo mismo en cinco pantallas, con la regla cambiada en el navegador.
  - Sin el tema oscuro para sitios, nada cambia. El sistema en oscuro (CL26) y el alto contraste de Windows (`forced-colors`) siguen como antes.
  - Si un día Guantera tiene modo oscuro, los dos pasan a `light dark` (aclaración del 2026-12-08).
  - Controles del client:
    - lint, type-check y los 1.905 tests, con 98,13 % de las sentencias;
    - el build, con `color-scheme:only light` en el CSS y el `<meta>` de `dist/`;
    - `.husky/pre-commit` sin nada preparado.

### Mantenimiento de la Fase 8

- [X] T115 Actualizar CLAUDE.md con las decisiones de diseño y convenciones nuevas de esta fase, una línea por decisión, con referencia a la spec, y la fila de 008 en `specs/README.md`.

---

## Dependencies & Execution Order

### Dependencias entre fases

- **Fase 1 (Setup)**:
  - T001 va primero. Si falla, se para y se avisa al dueño.
  - T002, con v7 corriendo y antes de T027.
  - T003, en paralelo con T001.
- **Fase 2 (Foundational)**: depende de la Fase 1 y bloquea todo lo demás.
  - T004 y T005 no dependen de nada.
  - T006 y T008 dependen de T004.
  - T007 depende de T006, y T009 de T007 y T008.
- **Fase 3 (US1)**: depende de la Fase 2.
  - Los tests T010–T014, en paralelo. T015 va después de T012, porque comparten `GuanteraRouter.test.tsx`.
  - T016 va después de los tests.
  - T017–T020, después de T016: T018, T019 y T020 en paralelo, y T017 cuando quiera, porque toca otros archivos.
  - T021 va al final.
- **Fase 4 (US2)**: depende de US1, porque `LegacyRoute` y las rutas nuevas tienen que estar en `GuanteraRouter` (T016).
  - En el client, en orden: T022, T023, T024 y T025, porque T022–T024 comparten `GuanteraRouter.test.tsx`.
  - El server no depende del client: T026 en paralelo con todo, y T027 después de T026 y de T002.
- **Fase 5 (US3)**: depende de la Fase 2 (la letra de la raíz de T005), no de US1 ni de US2.
  - T029 comparte `client/src/constants/vars.ts` con T016.
  - T030–T035, en paralelo entre sí y con T028.
  - T036 va después de T029–T035, y T037 después de T036.
- **Fase 6 (Convención)**:
  - depende de T011 (el test de las rutas);
  - depende de T021 y T036 (las búsquedas del client no encuentran nada) y de T027 (la del server);
  - T040 va después de T038 y T039.
- **Fase 7 (Polish y cierre)**: depende de todas. T113 es la última tarea de la lista.

### Dependencias entre historias

- **US1 (P1)**: después de la Fase 2. No depende de otras historias.
- **US2 (P1)**: su parte del client depende de US1 (T016). Su parte del server (T026 y T027) no depende de nada.
- **US3 (P2)**: después de la Fase 2. No depende de US1 ni de US2, salvo `vars.ts`, que comparte con T016.

### Dentro de cada fase

- Los tests primero, y tienen que fallar antes de implementar, salvo los de verificación de "Decisiones de esta lista".
- Client: constantes y tipos → helpers → router y hooks → componentes → pantallas.
- Al final de cada fase: lint, type-check y tests del paquete que cambió, y la app se puede usar en el navegador.

### Parallel Opportunities

- Fase 1: T003 en paralelo con T001.
- Fase 2: T004 y T005 a la vez; después, T006 y T008.
- Fase 3: los tests T010–T014; después de T016, T018, T019 y T020.
- Fase 4: T026 y T027 (server) en paralelo con T022–T025 (client).
- Fase 5: T028 y T030–T035, en paralelo, también con US1 y US2 si las hace otra persona.
- Fase 6: T039 en paralelo con T038.
- Fase 7: T041, T042 y T043; las verificaciones manuales, en el orden que le sirva al dueño.

---

## Parallel Example: Foundational

```bash
# Primero:
Task: "T004 Tipos en client/src/types/app.ts"
Task: "T005 La letra de la raíz en client/__tests__/jest.setup.ts"

# Después de T004:
Task: "T006 Tests de toCurrentAddress en client/__tests__/helpers/toCurrentAddress.test.ts"
Task: "T008 Tests de LegacyRoute en client/__tests__/router/LegacyRoute.test.tsx"
```

## Parallel Example: User Story 1

```bash
# Tests:
Task: "T010 Parámetros en client/__tests__/helpers/toCurrentAddress.test.ts"
Task: "T011 Control de las rutas en client/__tests__/router/GuanteraRouter.addresses.test.tsx"
Task: "T012 Direcciones de RN3 en client/__tests__/router/GuanteraRouter.test.tsx"
Task: "T013 Tests del router, hooks, helpers, contextos y componentes"
Task: "T014 Tests de las 17 pantallas en client/__tests__/pages/"

# Implementación, después de T016:
Task: "T018 Enlaces de AccountMenu, AppHeader, BackLink y VehicleCard"
Task: "T019 Pantallas sin sesión y de los enlaces en client/src/pages/"
Task: "T020 Pantallas con sesión en client/src/pages/"
```

## Parallel Example: User Story 2

```bash
# Client (en orden, comparten GuanteraRouter.test.tsx):
Task: "T022 Direcciones de RN4 montando la app"
Task: "T023 Enlaces viejos de los emails con StrictMode"
Task: "T024 Tests de la primera entrada (R9)"

# Server, en paralelo con el client:
Task: "T026 Enlaces nuevos en server/__tests__/services/mail.service.test.ts"
```

## Parallel Example: User Story 3

```bash
Task: "T028 Margen del globo en client/__tests__/components/Tooltip.test.tsx"
Task: "T030 client/src/styles/global.css"
Task: "T031 @container de TextField, PasswordField, WorkDoneField y DateField"
Task: "T032 ServiceRecordFilters, StateCard y Paginator"
Task: "T033 AlertMessage, FieldHint y Toast"
Task: "T034 Cortes de AppHeader, AuthCard, ConfirmDialog, ProfileSkeleton, ServiceRecordItem, VehicleCard y Window"
Task: "T035 Cortes de MyVehiclesPage, ProfilePage, ServiceRecordFormPage y VehiclePage"
```

---

## Implementation Strategy

### MVP primero (US1)

1. Fase 1: Setup, con los emails de T002 antes de tocar el código.
2. Fase 2: Foundational (`toCurrentAddress` y `LegacyRoute`, sin cambios visibles).
3. Fase 3: US1 (las direcciones nuevas, y las viejas llevando a ellas).
4. **Parar y validar**: V1 de quickstart.md en el navegador.

No se publica sin US2: sin T025, una ventana abierta desde una dirección vieja no se cierra (R9), y los emails siguen trayendo las direcciones viejas.

### Entrega incremental

1. Setup + Foundational → `toCurrentAddress` y `LegacyRoute` listas.
2. US1 → las direcciones de RN3, con `?page` y `?year` (MVP).
3. US2 → los favoritos y los enlaces de antes, completos, y los emails con las direcciones nuevas.
4. US3 → todo en `rem`, medido al píxel.
5. Convención → los controles en el hook y en CI.
6. Polish y cierre → controles, recorrido del agente, verificaciones del dueño y mantenimiento.

### Con más de una persona

1. Juntas: Setup y Foundational.
2. Después:
   - una persona hace US1 y después la parte del client de US2;
   - otra hace US3 y la parte del server de US2 (T026 y T027);
   - las dos acuerdan `vars.ts` (T016 y T029).
3. La Convención y el cierre, al final.

---

## Notes

- [P] = otros archivos y sin dependencias pendientes.
- [Story] relaciona cada tarea con su user story de spec.md.
- Cada historia se puede completar y probar por separado. US2 necesita las rutas de US1 en el client.
- Los tests fallan antes de implementar, y cada bug lleva su test que falla antes de corregirlo.
- El dueño commitea a mano; ninguna tarea commitea.
- Parar en cualquier checkpoint para validar la historia por separado.

## Implementación (2026-12-07)

T001–T045 y T113 hechas por un agente en la rama `008-mantenimiento-tecnico`, sin commitear (el commit lo hace el dueño). T046–T112 quedan para el dueño.

- **T001**: el punto de partida estaba sano. En `client/`, 1.760 tests; en `server/`, 598. El chunk inicial pesaba 111,73 kB con gzip y el CSS, 5,66 kB. Las búsquedas encontraron 36, 46 y 3 renglones, como dicen los contratos.
- **Fin de línea**: con `core.autocrlf=true`, 143 archivos del árbol de trabajo estaban en CRLF y hacían fallar prettier. Se pasaron a LF; `git diff` no cambia.
- **T002**: las cuentas del agente fueron `ana.v8@guantera.test` y `beto.v8@guantera.test`, más `antes@mail.com` sin confirmar y el cambio de Ana a `ana.antes@mail.com`.
- **Tests que fallaron antes de implementar**:
  - T024: dos en `LegacyRoute` y `useRouter`, y siete montando la app. Pasaron con T025.
  - T028: el de 20 px. Pasó con T029.
  - T022 y T023 (38 tests) pasaron de entrada, porque `LegacyRoute` ya estaba desde T016. Prueban la tabla de RN4 montando la app.
- **`GuanteraRouter.test.tsx`**: `notFoundTitle`, `signedInWith37`, `signedOut` y `recordsByYear` pasaron al nivel del módulo. Los usan los `describe` de RN3, de RN4 y de la primera entrada. `notFoundTitle` no se llama `notFound` porque ya hay una constante con ese nombre dentro de otro `describe`.
- **Un test que dependía del tiempo**: "should go to ?page=2 with a touch on Siguiente, without extra steps".
  - Después de T025 falló dos de tres veces solo; sobre HEAD, en un worktree aparte, pasó cuatro de cuatro.
  - La dirección se escribe con `replace` después de la respuesta de la lista, y con `LegacyRoute` alrededor de todas las rutas hay un render más. El test la leía apenas aparecía "Página 2 de 2".
  - Ahora espera la dirección con `waitFor`. Pasó cinco de cinco veces, y la suite completa también.
  - Lo que comprueba no cambia: Atrás vuelve al vehículo sin pasos de más.
- **El margen del globo**: `Tooltip` multiplica `TOOLTIP_VIEWPORT_MARGIN_REM` por la letra de la raíz, que lee de `getComputedStyle(document.documentElement).fontSize`.
- **Los tres `1lh`**, con la letra y el renglón que heredan (R3):
  - `AlertMessage`: `1.5 * var(--font-size-sm)`;
  - `FieldHint`: `1.25rem`, su `line-height`;
  - `Toast`: `1.5 * var(--font-size-md)`.

  Ningún contenedor de esos mensajes cambia el renglón.
- **T040 (V8)**: los cinco casos hicieron fallar `sh .husky/pre-commit` y mostraron el archivo y el renglón. La ruta `/garage` mostró el test con `"/garage"` de más. Sin los casos, el hook pasó con nada preparado, y `git status` quedó igual. Las búsquedas de `ci.yml` son las mismas tres líneas que las del hook (se comparó el YAML con el hook).
- **T041**: en `client/` pasan lint, type-check, los 1.903 tests con cobertura (sentencias, ramas, funciones y líneas: 98,13, 91,4, 99,37 y 99,16 %) y el build.
  - El chunk inicial pesa 112,49 kB con gzip: +0,76 kB contra T001, por `LegacyRoute`, `toCurrentAddress` y la tabla.
  - El CSS pesa 5,67 kB (+0,01 kB).
  - La libreta, `logbookPdfService-*.js`, sigue afuera con 573,01 kB.
- **T042**: en `server/` pasan lint, type-check, los 598 tests con cobertura (96,16, 89,49, 96,98 y 96,75 %) y el build. `git diff --stat main -- server/` muestra solo `emails.constant.ts` y `mail.service.test.ts`.
- **T043**: dan lo esperado:
  - las tres búsquedas no encuentran nada;
  - `texts.ts`, `buildLogbookContent.ts` y `logbookPdfService.ts` no cambian;
  - `emails.constant.ts` cambia solo los tres caminos;
  - `"/"` aparece solo en `legacyAddresses.ts` y `toCurrentAddress.ts`;
  - `client/src` cambia los 46 archivos de Scale/Scope y suma los 3 nuevos;
  - "Sin comentarios" de CI pasa en local.
- **T044**: `nplus1 scan` en modo `tests` no capturó tráfico, como en T057 de 007. El modo `exercise` no se corrió porque escribe en la base de desarrollo.

## Medición al píxel en Chrome (T037, 2026-12-07)

- **Datos**:
  - Las cuentas de T002. Esta sesión no tenía sus contraseñas, así que se pusieron nuevas con "Recuperá tu contraseña" y Mailpit: al azar, generadas en el navegador, guardadas solo en el `sessionStorage` de la pestaña y borradas al final. Nunca se anotaron.
  - Ana: AB 123 CD (vehículo 230) con 37 services (22 de 2019 y 15 de 2024), AC 456 EF (231) y A 123 BCD (232) sin services.
  - Beto: 20 vehículos (210–229), tres con un service.
  - Antes de poner la contraseña de Ana se abrió el enlace viejo de su cambio de email, porque la recuperación lo anula (V3, abajo).
- **Cómo**:
  - Un `<iframe>` del mismo origen por pantalla y ancho: 390 × 844, 768 × 1.024 y 1.440 × 900.
  - Se midió la caja de cada elemento y de cada renglón de texto (`Range.getClientRects`), sin `.visually-hidden`.
  - Se midió tres veces: con el CSS de v8, con el del último commit y otra vez con el de v8, como control.
  - El CSS del último commit se armó aplicando, al texto de cada `<style>` de Vite, la inversa de los 36 cambios. Esa inversa convierte los 48 `.css` de v8 en los de `git show HEAD:` byte a byte (comprobado en Python). En Chrome, el SHA-256 de cada `<style>` es el del `.css` de v8, y el de su inversa, el de HEAD; `global.css` va dentro de `index.css`.
- **Pantallas y estados** (51):
  - **Con la sesión de Ana** (35):
    - "Mis vehículos", también vacía, y el menú de la cuenta abierto;
    - "Agregar vehículo", con los mensajes de los campos y con "No se pudo guardar";
    - AB 123 CD en las páginas 1 y 4, en la 2 con 2024 y en la 3 con 2019, y sin resultados;
    - las confirmaciones de eliminar un service y el vehículo;
    - "Agregar service", con los mensajes, y "Editar service";
    - "Corregir patente", con su mensaje y con el aviso "Patente corregida.";
    - sin services;
    - "No encontramos lo que buscás." en la pantalla y en la ventana;
    - "Mi perfil" y sus tres ventanas, cada una con sus mensajes;
    - "No se pudo cargar." en el vehículo, en la lista y en el perfil, y los tres esqueletos.
  - **Con la de Beto** (3): sus dos páginas y un vehículo.
  - **Sin sesión** (13):
    - "Iniciá sesión", con los mensajes y con "Email o contraseña incorrectos.";
    - "Creá tu cuenta" y "Recuperá tu contraseña", con sus mensajes;
    - "Confirmá tu email";
    - los tres enlaces ya usados;
    - "Creá una contraseña nueva", con su mensaje.
- **Cómo se llegó a los estados**: con el `fetch` del marco fallando ("No se pudo cargar." y "No se pudo guardar"), sin responder (los esqueletos) o con una respuesta armada. Así se vieron el aviso, "Mis vehículos" vacía, las credenciales incorrectas y el formulario de la contraseña nueva, sin guardar nada.
- **Resultado**:
  - 306 combinaciones (51 pantallas × 3 anchos × 2 letras), con 44.179 cajas medidas con el CSS de v8;
  - cero diferencias, y cero en el control.
- **Control positivo**: un `<style>` de prueba que la inversa cambia de valor (`h1 { line-height: 3 !important; margin-top: calc((1.25rem - var(--icon-size-error)) / 2) !important; }`) da 32 o 33 cajas distintas por ancho, de hasta 16,25 px. El método encuentra las diferencias. Sin `!important` daba cero, porque ganaban las reglas de la app.
- **Letra "Grande"**: con el marco (`html { font-size: 125% }`), sin cambiar la configuración de Chrome. A 768 px se midió el armado de tablet con la letra grande, que con la "Grande" real no aparece (el corte pasa a 800 px). La "Grande" real y SC-002 quedan para T049.

## Recorrido en Chrome de escritorio (T045, 2026-12-07)

Con `dev.docker-compose.yml` y Mailpit, con los datos de T037. Este Chrome no tenía una sesión de desarrollo del dueño. Las pestañas nuevas se simularon con una carga nueva de la página, pasando por Mailpit (`localhost:8025`), porque la extensión no abre `about:blank`. Atrás y Adelante se hicieron con `history.back()` y `history.forward()`.

- **V1**:
  - Las diez pantallas y ventanas de RN3 con sesión y las siete sin sesión quedan iguales al actualizar.
  - AB 123 CD con 2024 y la página 2 queda en `#/vehicles/230?page=2&year=2024` también al actualizar. "Mis vehículos" de Beto, página 2, queda en `#/vehicles?page=2`, con 8 vehículos.
  - Con "Editar service" abierta desde el lápiz, Atrás la cierra y Adelante la vuelve a abrir.
  - `#/` lleva a `#/vehicles` con sesión y a `#/login` sin sesión, y Atrás no vuelve a `#/`. `#/cualquier-cosa` hace lo mismo.
  - `#/vehicles/210` (de Beto) con la sesión de Ana muestra "No encontramos lo que buscás.".
- **V2**:
  - Las filas 1–10 de RN4 con sesión llevan a su pantalla o ventana nueva. Las 11–14 llevan a "Mis vehículos" con sesión (CL11) y a su pantalla sin sesión.
  - `#/confirma-tu-email` sin sesión lleva a `#/login` (CL9).
  - `#/vehiculos/230?pagina=3&anio=2019` queda en `?page=3&year=2019`, con "Página 3 de 3" y 2019 elegido.
  - `#/vehicles?pagina=2` y `#/?pagina=2` llevan a `#/vehicles?page=2` (CL8).
  - `#/iniciar-sesion/` y `#/login/` llevan a `#/login`, o a "Mis vehículos" con sesión (CL10).
  - `#/eliminar-cuenta` lleva a `#/vehicles` o a `#/login` (CL7).
  - `#/vehiculos/210` muestra "No encontramos lo que buscás." en `#/vehicles/210`, y `#/vehiculos/230/services/999999/editar` lo muestra en la ventana (CL3).
  - `#/vehiculos/230` y `#/perfil/contrasena` sin sesión llevan a `#/login`, y al entrar, a "Mis vehículos" en `#/vehicles` (CL6).
  - Con Guantera en `#/vehicles`, `#/perfil` en la barra y Atrás vuelven a "Mis vehículos" (CL12).
  - Desde una carga nueva, `#/vehiculos/230/services/nuevo` y `#/perfil/contrasena` se cierran con "Cancelar", con la X y con Escape (tecla real), y quedan en AB 123 CD y en "Mi perfil", sin volver a Mailpit (R9).
- **V3**:
  - El enlace viejo del cambio de email de T002 (`#/confirmar-nuevo-email/…`) llevó a `#/verify-email-change/…` y mostró "Email actualizado": se abrió antes de que la recuperación lo anulara. El enlace viejo de recuperación (`#/contrasena-nueva/…`, pedido con v8 como dice quickstart.md) llevó a `#/reset-password/…` y guardó la contraseña.
  - Con la sesión de Beto, el enlace viejo de confirmación de `antes@mail.com` la confirmó y dejó su sesión en "Mis vehículos", como el nuevo (CL13).
  - Una confirmación (cuenta nueva), una recuperación y un cambio de email pedidos con v8 traen `#/verify-email/confirm/`, `#/reset-password/` y `#/verify-email-change/`, y funcionan. Su asunto y su texto son iguales a los de v7: la confirmación y el cambio, contra los emails de v7 de Mailpit; la recuperación, contra `git show HEAD:server/src/constants/emails.constant.ts`. Solo cambia el camino del enlace.
  - Los enlaces ya usados, viejos y nuevos, muestran "Este enlace ya no sirve" en la dirección nueva (CL2).
- **V5, en marcos**:
  - A 320 px con la raíz al 200 %, en diez pantallas con sesión y cuatro sin sesión, nada se desplaza de costado, "Página X de Y" queda arriba de las flechas y el ojo, debajo del campo.
  - Con la letra normal, "Mis vehículos" de Beto tiene 1, 2, 2 y 3 columnas a 639, 640, 1.023 y 1.024 px.
  - Con "Muy pequeña" (56,25 %), en "Mis vehículos", AB 123 CD y un vehículo de Beto, la letra pasa a 0,5625 y ningún borde desaparece: los de 2 px quedan en 1 px.
  - SC-002 con la "Grande" real queda para T049.
- **V6**: con el globo del tacho pegado al borde derecho, a 480 px, queda a 8 px del borde con la letra normal y a 10 px con la raíz al 125 %.
  - Si el globo no entra con el margen a los dos lados, queda el de la izquierda. Pasa a 420 px con el 125 %: el globo mide 388 px en 405, y queda a 10 px de la izquierda y a 6,9 px de la derecha. Esa regla es de v7 y la iteración no la cambia.
- **V7**: `texts.ts` no cambia contra `main` (T043), y los textos de las pantallas recorridas son los de siempre.
- **V4**: ningún `.css` cambió después de T037.
- **Al terminar**:
  - Se eliminaron con `POST /api/me/deletion` las cuatro cuentas de prueba: Ana (de vuelta en `ana.v8@guantera.test`), Beto, `antes@mail.com` y `nueva.v8@guantera.test`. La base ya no las tiene, ni a sus vehículos.
  - Mailpit conserva los emails de prueba.

## Recorrido de cierre en Chrome de escritorio (2026-12-07)

A pedido del dueño ("Hacé todas las pruebas que puedas hacer con Claude Chrome; las pruebas manuales que no puedas comprobar por tu cuenta pasan a la próxima spec"), un agente probó en Chrome de escritorio, a 2.560 px, lo de T046–T112 que se puede probar ahí y que T037 y T045 no habían cubierto. Usó `dev.docker-compose.yml` y, para la CSP, la imagen de producción con `-p guantera-prod-check`.

- **Datos de prueba**: cuentas nuevas, creadas por la API y confirmadas con Mailpit, con contraseñas al azar que no se anotan.
  - `v8c-ana@guantera.test`, con:
    - AB 123 CD: los 37 services de la guía de v5;
    - AC 456 EF: 3 services, dos del 15/03/2026, a 45.000 y 46.200 km;
    - A 123 BCD: 10.000 services;
    - AD 200 BB, sin services;
    - AE 001 AA: 1 service.
  - `v8c-beto@guantera.test`, con 20 vehículos.

  Los services y los 20 vehículos se cargaron con el SQL de la guía de v5. Al terminar se eliminaron las dos cuentas por la API, y la base ya no tiene ni a ellas ni a sus vehículos. Las cuentas del dueño y `prueba@guantera.test` no se tocaron.
- **Cómo se probó**:
  - con el mouse y el teclado reales de la extensión (clics, Tab, Shift+Tab, Enter, Escape y las flechas), en la página y en pestañas nuevas reales;
  - los anchos y los tamaños de letra, en `<iframe>` del mismo origen, porque la ventana de Chrome está maximizada y no cambia de tamaño;
  - la libreta, tomada en la página antes de descargarse (sin guardar archivos);
  - axe-core 3.5.6, el del `node_modules` del client.
- **Se ve igual con otras letras (T049, SC-003)**: el procedimiento de T037, con la raíz del marco al 56,25 % ("Muy pequeña"), 75 %, 150 % y 200 %, a 320, 390, 768 y 1.440 px.
  - **Pantallas y estados** (21):
    - "Mis vehículos", también con el menú abierto;
    - "Agregar vehículo", también con los mensajes;
    - AB 123 CD en las páginas 1 y 4 y con 2019;
    - AC 456 EF;
    - A 123 BCD ("Página 1 de 1.000");
    - AD 200 BB, sin services;
    - las dos confirmaciones;
    - "Agregar service", también con los mensajes;
    - "Editar service" y "Corregir patente";
    - "Mi perfil" y sus tres ventanas;
    - "No encontramos lo que buscás.".
  - **Resultado**: 336 combinaciones y 83.602 cajas, con cero diferencias contra el CSS del último commit y cero en el control.
- **Cortes con la letra normal (T049)**: "Mis vehículos" de Beto y uno de sus vehículos, de 500 a 1.400 px, de a 10 px.
  - Nada se desplaza de costado en ningún ancho.
  - "Mis vehículos" tiene 1 columna hasta 630 px, 2 entre 640 y 1.020, y 3 desde 1.030. 1.023 y 1.024 se midieron en T045.
- **El globo con el mouse real (T050)**:
  - Con el puntero sobre el tacho del primer service de AB 123 CD, en un marco de 390 px, el globo aparece a los 500 ms, debajo, y queda a 8 px del borde derecho.
  - Con la raíz al 125 %, en un marco de 480 px, queda a 10 px.
  - Con Tab desde el lápiz, el tacho tiene `:focus-visible` y el anillo de 2 px, y el globo aparece enseguida.
- **V2 en pestañas nuevas reales (T047)**: cada ventana, abierta con su dirección vieja, se cerró con una forma distinta.
  - `#/vehiculos/233/services/nuevo` abre "Agregar service" con el foco en "Fecha", y Escape la cierra.
  - `#/perfil/contrasena` abre "Cambiar contraseña" en `#/profile/password`, y un clic en la X la cierra.
  - `#/vehiculos/233/patente/corregir` abre "Corregir patente", y "Cancelar" la cierra con el foco en "Corregir patente".

  Las tres quedan en su pantalla con la dirección nueva, sin volver a la pestaña vacía. La pestaña tiene dos entradas: la pestaña nueva y Guantera.
- **La dirección de las listas (T072, T073 y T110, en la computadora)**:
  - Con "aceite" escrito y 2019 elegido con las flechas del teclado en el `<select>` cerrado, la dirección lleva `?year=2019` y nunca "aceite". Después de F5 sigue 2019, con la búsqueda vacía y los 7 services.
  - `#/vehicles/235?page=2&year=2001`, abierta en una pestaña nueva, muestra "Página 2 de 73" con 2001 elegido.
  - `?page=99` pasa a `?page=4`.
  - `?page=2&year=2020` pasa a `?year=2020`, porque 2020 tiene 5 services.
  - `?year=2010`, un año sin services, pasa a `#/vehicles/233` con "Página 1 de 4".
  - En "Mis vehículos" de Beto, con el menú abierto, un clic en "Siguiente":
    - pasa a `?page=2`, con 8 tarjetas;
    - cierra el menú y no deja pasos de más;
    - pone el foco en la lista.
- **Ventanas (T080 y T083, en la computadora)**:
  - Con "Editar service" abierta con un clic en el lápiz, en `?page=3`, F5 la vuelve a abrir con sus datos y con la página 3 debajo.
  - Con ese service eliminado desde otra pestaña, F5 muestra "No encontramos lo que buscás." dentro de la ventana, con la X y `FileQuestionMark`.
  - Eliminar un service en la página 4, con clics reales en el tacho y en "Eliminar", deja la página 4, con "Service eliminado." y `CircleCheck`. La confirmación mide 480 px, está centrada y no tiene X.
- **Solo con el teclado (T056, en la computadora)**:
  - En AC 456 EF, cada parada de Tab de Guantera tiene `:focus-visible` y el anillo de 2 px a 2 px. La única parada sin anillo es un `<div>` que agrega la extensión, fuera de `#root`.
  - Enter sobre "Agregar service" abre la ventana con el foco en "Fecha". Shift+Tab llega a la X, con su globo "Cerrar". Enter la cierra con el foco en "Agregar service".
- **El menú de la cuenta (T061, en la computadora)**:
  - Un clic lo abre: agrega un paso, muestra la flecha hacia arriba y el email. Escape lo cierra con el foco en el botón.
  - "Mi perfil" lleva a `#/profile` en lugar del paso del menú, y Atrás vuelve a AC 456 EF.
  - Con el menú abierto, un clic en "Corregir patente" abre la ventana sin pasos de más, y Atrás vuelve.
- **Las libretas (T060, T097 y T106, en la computadora)**:
  - Hojas: AB 123 CD tiene 36 (la portada y 35 services), AC 456 EF tiene 4 y AE 001 AA tiene 2. Cada una se arma en unos 300 ms.
  - Todas llevan como subconjuntos (`/FontFile2`) Inter Regular, SemiBold y Bold y Barlow Semi Condensed Bold, y ninguna tiene imágenes.
  - AD 200 BB, sin services, no muestra "Descargar libreta".
- **Los textos (T051)**: en 20 pantallas y estados con sesión y en 8 sin sesión se juntaron los textos visibles, los `aria-label`, los `placeholder` y el título de la página. Son 1.143, y cada uno es de `texts.ts` de `main` o es un dato (patentes, fechas, kilómetros, emails y los trabajos sembrados). Ninguno es nuevo, cambió ni está en inglés. Junto con T043 (`texts.ts` sin cambios) y V3 de T045 (los emails iguales a los de v7), completa V7.
- **axe-core** (WCAG 2.0, 2.1 y 2.2, A y AA, y buenas prácticas): cero violaciones en 19 de esas pantallas con sesión y en las 8 sin sesión.
  - Las 8 sin sesión incluyen "Email o contraseña incorrectos." y los tres enlaces ya usados.
  - Con el menú abierto, `color-contrast` queda como incompleto, porque axe no resuelve el fondo detrás del menú.
- **Los registros (T079 y T104, en desarrollo)**:
  - Se buscó "zzprivado8" y "aceite". Ninguno de los dos aparece en los registros de `client`, `server`, `db` y `mailpit` ni en `activity_log`.
  - `activity_log` no tiene patentes, búsquedas, contraseñas ni enlaces. Las únicas coincidencias fueron los nombres de evento `password_changed` y `password_reset`.
  - Los eventos de las cuentas de prueba llevan IP.
- **La imagen de producción**, con `-p guantera-prod-check`, el `.env` de desarrollo y Mailpit conectado a su red. `nginx.conf`, los Dockerfile y los compose no cambian contra `main`.
  - **Encabezados**: `index.html` lleva la CSP de `nginx.conf`, `Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff` y `no-store`. `/api/vehicles/<id>` lleva `Cache-Control: no-store`.
  - **Direcciones**:
    - El email de confirmación trae `#/verify-email/confirm/…`. Abierto como `#/confirmar-email/…`, lleva a la dirección nueva, confirma la cuenta y deja "Mis vehículos" en `#/vehicles`.
    - `#/vehiculos/1?pagina=2` pasa a `#/vehicles/1?page=2`.
    - `#/perfil/contrasena`, al actualizar, abre "Cambiar contraseña" en `#/profile/password`.
  - **CSP**: no hubo violaciones, ni `securitypolicyviolation` ni mensajes en la consola, en ninguno de estos casos:
    - el globo, que se ubica con `style.top` y `style.left`;
    - la confirmación y el menú;
    - "Agregar service" escrito con el teclado: primero con el mensaje de fecha inválida, porque el campo ya traía la fecha de hoy, y después con "Service guardado.";
    - la libreta.
  - **Pedidos**: todos van a `localhost:3000` y ninguno es un `.svg`. Son el chunk inicial, el CSS, las tres `.woff2` y, al descargar, el chunk de la libreta.
  - **Libreta**: la de 14 services tiene 15 hojas, con las cuatro tipografías.
  - **Registros**: nginx guarda la fecha, el método, la dirección sin la consulta, el estado, el tamaño y el tiempo. Ni nginx ni el server ni la base tienen la búsqueda, emails, enlaces ni IP.
  - **Limpieza**: se borró con `down -v`, con sus volúmenes de base y de copias, que se habían creado en este recorrido, y también sus dos imágenes. El client de desarrollo, detenido para liberar el puerto 3000, volvió a arrancar.
- **No se pudo probar con la extensión**:
  - **La flecha del año con la lista abierta (T112)**: el clic real, Alt+↓ y `showPicker()` enfocan el `<select>`, pero la lista nativa no se abre, así que `:open` no se cumple. Chrome 158 reconoce `:open`, y el CSS servido tiene la regla que gira la flecha media vuelta. Falta verla con la lista abierta.
  - **La letra "Grande" real y el zoom**: la extensión no cambia la configuración de Chrome ni acepta Ctrl + y Ctrl −, y la ventana maximizada no cambia de tamaño.
- **Pasa a la próxima spec** (sin marcar en esta lista):
  - **T046 y T047**: el celular real, Android e iPhone, con el Atrás de Android y el gesto de Atrás del iPhone (CL12).
  - **T048**: abrir los enlaces de los emails en el celular.
  - **T049**:
    - la letra "Grande" real de Chrome (SC-002: 2 columnas desde 800 px y 3 desde 1.280);
    - el zoom de 50 % a 200 %;
    - el celular de 320 px con su letra al 200 %.
  - **T050**: el globo con la "Grande" real.
  - **T052 y T108**: el pre-commit, al hacer el primer commit (lo hace el dueño).
  - **T053–T111**, salvo T069, T078, T093 y T101 (k6) y T065 (dos sesiones), hechas el 2026-12-08, con lo que les falta:
    - el celular real (Android e iPhone) y la tablet táctil;
    - TalkBack y VoiceOver;
    - el modo de alto contraste de Windows;
    - el modo oscuro en el celular, también con el tema oscuro para sitios del navegador (en Chrome de escritorio ya no oscurece Guantera desde T114);
    - la opción de reducir el movimiento del propio sistema ("Slow 4G", "Offline" y la opción simulada en Chrome ya pasaron el 2026-12-08);
    - los tiempos en el celular de referencia;
    - dos dispositivos reales donde la tarea lo pide (con dos sesiones de Chrome ya pasaron el 2026-12-08);
    - los 48 px con pantalla táctil y la letra grande del celular;
    - Firefox, Safari y Edge, y la opción "Grande" real de los navegadores, también los cortes en rem en Safari (T087);
    - los gestores de contraseñas y el teclado del celular (Lighthouse ya corrió el 2026-12-08);
    - las libretas en otro celular (`pdffonts` y una computadora sin las tipografías ya se hicieron el 2026-12-08);
    - producción real: HTTPS y la redirección de `http://`, la cookie `__Host-` con `Secure`, el proxy, las copias con `BACKUP_ENABLED=true`, Uptime Kuma y el SMTP real en Gmail y en Outlook, con un enlace enviado antes de publicar v8 (T099);
    - la revisión de FR-011 de v2;
    - T069 de 003 (`nplus1`, T044).
  - **T112**: la flecha del filtro por año con la lista abierta, en Chrome y Edge, en Firefox y Safari, y en el celular real.

## Lighthouse, `pdffonts` y k6 con la imagen de producción (2026-12-08)

A pedido del dueño, un agente corrió lo que no es de Chrome con la extensión pero se puede hacer en su computadora: Lighthouse, `pdffonts` y la prueba de 1.000 dueños. Todo corrió contra la imagen de producción (`prod.docker-compose.yml` con `-p guantera-prod-check`), con una base nueva, el `.env` de desarrollo y Mailpit conectado a esa red. Las herramientas se bajaron a una carpeta temporal, fuera del repositorio.

- **Datos de prueba**: dos cuentas del agente, creadas por la API y confirmadas con Mailpit, con contraseñas al azar que no se anotan.
  - `lighthouse-008@guantera.test`, con:
    - AB 000 CD, sin services;
    - AB 001 CD, con 1;
    - AB 003 CD, con 3;
    - AB 100 CD, con 100, de 2018 a 2026;
    - AB 500 CD, con un service de 500 caracteres en 20 renglones.
  - `lighthouse-empty-008@guantera.test`, sin vehículos.
- **Lighthouse 13.7.0 (T081 y T090)**: en Chrome 158 sin ventana, con el celular que simula Lighthouse (412 px), en 24 pantallas, ventanas y estados.
  - **Las pantallas**:
    - con sesión: "Mis vehículos" con vehículos y vacía, "Agregar vehículo", AB 100 CD en la página 1 y en `?page=2&year=2020`, AB 000 CD, AB 500 CD, "Corregir patente", "Agregar service", "Editar service", un vehículo que no existe, "Mi perfil" con sus tres ventanas y una dirección desconocida;
    - sin sesión: "Iniciar sesión", "Crear cuenta", "Confirmá tu email", "Recuperar contraseña", los tres enlaces vencidos y una dirección desconocida.
  - **Accesibilidad**: 100 en las 24.
    - Sin fallas de contraste, de nombres, de `label` ni de tamaño de los controles (`target-size`).
    - Sin `autocomplete-valid` en las tres pantallas de V12 de v5: "Iniciar sesión", "Crear cuenta" y "Recuperar contraseña".
  - **Buenas prácticas**: 100 con sesión. Dan 96 las pantallas sin sesión, los tres enlaces vencidos y el vehículo que no existe, por `errors-in-console`: Chrome anota en la consola el 401 de `GET /api/me` sin sesión, el 410 de los enlaces y el 404 del vehículo. Son las respuestas previstas desde v2, así que no se cambian.
  - **Rendimiento**, con el celular y la 4G lenta que simula Lighthouse, que no son el celular de referencia:
    - "Iniciar sesión": 100;
    - "Mis vehículos": 100;
    - AB 100 CD: 97, con 190 ms de bloqueo.

    En las tres, la primera pintura y la más grande llegan a los 0,8 s.
  - **Avisos que no bajan el puntaje**, a propósito: producción no publica mapas de fuentes, y `Cache-Control: no-store` deja afuera la caché de Atrás y Adelante.
  - **Falta**: de T081, los gestores de contraseñas y el teclado del celular; de T090, el modo oscuro del dispositivo.
- **Libretas con `pdffonts` (T089 y T097)**: otro Chrome sin ventana, con `puppeteer-core` y la sesión de la cuenta, tocó "Descargar libreta" en cada vehículo y guardó los archivos en esa carpeta temporal. Se revisaron con Poppler 25.12 (`pdffonts`, `pdfinfo`, `pdftotext`, `pdfimages` y `pdftoppm`), en un contenedor Alpine sin ninguna tipografía instalada (`fc-list` vacío).
  - **El botón**: AB 000 CD no tiene "Descargar libreta". Mientras arma, el botón dice "Preparando libreta…" con `aria-disabled="true"`.
  - **Hojas**: con 1, 3 y 100 services, 2, 4 y 101 hojas, y la del texto largo, 2. Todas en A5 (419,53 × 595,28 pt). En la computadora tardaron 233, 118, 240 y 120 ms.
  - **Tipografías**: las cuatro libretas tienen Inter Regular, SemiBold y Bold y Barlow Semi Condensed Bold, incrustadas (`emb yes`) y con su tabla Unicode (`uni yes`), y ninguna imagen.
  - **Texto**:
    - la portada: "Guantera", "Libreta de services", la patente, "Descargada el 08/12/2026", "100 services registrados" y "Página 1 de 101";
    - cada hoja: la fecha en DD/MM/AAAA, el kilometraje ("45.200 km"), qué se hizo y el costo ("$ 98.765,43");
    - el texto de 500 caracteres entra completo en su hoja, con los 20 renglones.
  - **Dibujadas con `pdftoppm`** en ese contenedor sin tipografías: "Guantera" y la chapa en Barlow Semi Condensed, la chapa con su franja azul, los títulos en azul y las hojas blancas.
  - **Falta**: abrirlas en un celular y el tiempo en el celular de referencia.
- **Prueba de 1.000 dueños con k6 (T069, T078, T093 y T101)**: con `seed.ts` y `load-test.js` de esta rama, como dice el README, con k6 2.4.0 para Windows y una contraseña al azar que no se anota. El SMTP era Mailpit, y los emails iban a `cambio-NNNN@guantera.test`.
  - **Dónde**: en la computadora del dueño, con k6 en la misma máquina que los contenedores (12 núcleos y 16 GB para Docker), no en el servidor de producción. El `.env` de desarrollo solo cambia `requireTLS` del SMTP, y deja `DB_POOL_MAX=10`.
  - **Sembrado**: 55 s. Dejó 1.000 cuentas, 10.500 vehículos y 1.450.500 services.
  - **Resultado**: k6 terminó sin error y se cumplieron todos los umbrales.
    - 22.428 pedidos, ninguno fallido;
    - los 28.518 chequeos bien, también que nadie reciba datos de otra cuenta, que cada vehículo traiga `lastRecord` y que "Mi perfil" traiga el email del dueño;
    - 929 vueltas completas y 909 cortadas al terminar los 10 minutos, como avisa el README.
  - **p95 de cada acción**:
    - iniciar sesión: 24 ms;
    - "Mis vehículos": 5,83 ms, y su página 2, 5,75 ms;
    - abrir un vehículo: 6,89 ms;
    - el de 1.000 services: la página 1, 7,19 ms, y la siguiente, 7,16 ms;
    - buscar: 9,11 ms, y filtrar por año, 6,95 ms;
    - cargar, editar y eliminar un service: 6,73, 5,98 y 5,71 ms, y con la página al día, 13,27, 12,4 y 12,11 ms;
    - agregar y eliminar un vehículo: 6,24 y 5,25 ms;
    - la libreta: 5,1 ms;
    - "Mi perfil": 4,55 ms;
    - pedir el cambio de email: 30,9 ms;
    - cambiar la contraseña: 43,03 ms.
  - **Después**:
    - ninguna cuenta tiene un `vehicle_count` distinto de sus vehículos;
    - quedó un cambio de email pendiente, el de la vuelta cortada entre "pedir el cambio" y "cambiar la contraseña";
    - ni el server ni nginx registraron errores.
- **Limpieza**:
  - se borraron de Mailpit los emails de la prueba;
  - el entorno se bajó con `down -v`, con su base de 1.000 cuentas, las dos cuentas del agente y las copias;
  - se borraron las dos imágenes construidas y la de Alpine, y se volvió a levantar el entorno de desarrollo;
  - k6 y Lighthouse se borraron de la carpeta temporal.

## "Slow 4G", "Offline", modo oscuro y reducir el movimiento con Chrome sin ventana (2026-12-08)

A pedido del dueño, un agente probó los escenarios de las guías de v4 a v7 que piden "Slow 4G", "Offline", el modo oscuro o reducir el movimiento. Usó Chrome 158 sin ventana con `puppeteer-core`, contra la imagen de producción (`-p guantera-prod-check`) con Mailpit.

- **Cómo se simuló cada cosa**:
  - "Slow 4G" y "Offline": los mismos valores de DevTools (562,5 ms de latencia, 180 kB/s de bajada y 84 kB/s de subida), por el mismo comando de Chrome (`Network.emulateNetworkConditions`);
  - el modo oscuro: Chrome abierto con `--force-dark-mode`, como si el sistema estuviera en oscuro;
  - reducir el movimiento: Chrome abierto con `--force-prefers-reduced-motion`;
  - las dos sesiones de los escenarios con "dos dispositivos": dos contextos de Chrome separados, como una ventana normal y una privada;
  - la pantalla: 390 px táctil, o 1.280 px con mouse donde hace falta.
- **Datos**: cuentas nuevas por escenario, con contraseñas al azar que no se anotan, y AB 123 CD con 37 services como en la guía de v5. Los 37 tienen 12 de 2019, así el año da dos páginas. Beto tiene 20 vehículos.
- **v4, V7**:
  - **Escenario 3 con "Slow 4G"**: de "Mis vehículos" a AB 123 CD se ven el encabezado, "Mis vehículos", la patente, "Cargando…" y 3 tarjetas grises, nunca la pantalla en blanco.
  - **CL23**: entrando directo a la dirección de otro vehículo, la patente también es gris hasta que carga.
  - **Escenario 7 con "Offline"**: el vehículo y "Mis vehículos" muestran "No se pudo cargar.", "Revisá tu conexión." y "Reintentar". Con la conexión de vuelta, "Reintentar" carga la pantalla.
  - **Escenario 13 y CL24, con dos sesiones**: "Este service fue eliminado desde otro dispositivo.", y "Mis vehículos" llega con un toque.
  - **Escenario 10**: está más abajo, en "Reducir el movimiento".
- **v4, V1, escenario 8 con "Slow 4G"**: dos toques en "Guardar" muestran "Guardando…" y guardan un solo service (de 37 a 38).
- **v5, V1, escenario 5 y SC-007**: con "Slow 4G", dos toques en "Página siguiente" llevan a la página 2 (`?page=2`) y no a la 3. Mientras carga, el botón tiene `aria-disabled`, las tarjetas grises están solo en la lista, y la patente, la búsqueda y el paginador siguen en su lugar.
- **v5, V4, escenario 9 con "Slow 4G"**: en la página 3, agregar, editar y eliminar un service muestran "Guardando…" o "Eliminando…" hasta que la ventana o la confirmación se cierra.
  - Al cerrarse ya está la página 3 al día y aparece el aviso.
  - No hay ninguna tarjeta gris.
  - La cantidad pasa a "38 services" y vuelve a "37 services".
- **v5, V5**:
  - **Escenario 2 con "Offline"**: "Página siguiente" muestra "No se pudo cargar." en la lista, con la patente y "Página 1 de 4" en su lugar, y "Reintentar" trae la página 2.
  - **Escenarios 3 a 6, con la otra sesión**:
    - con 10 services eliminados, "Página 3 de 3" y "27 services";
    - con 9 vehículos eliminados, 11 tarjetas sin paginador;
    - con un service nuevo de hoy, la página 2 empieza con el que era el último de la 1;
    - con el vehículo eliminado, "Mis vehículos" con "Este vehículo fue eliminado desde otro dispositivo.".
  - **CL14**: el mensaje fijo se va al cambiar de página.
  - **CL16**: con 2019 elegido y sus 12 services eliminados desde la otra sesión, "Página siguiente" vuelve a "Todos los años", con "Página 1 de 3" y "25 services".
- **v5, V11**:
  - **Pasa**: con Guantera abierta y sin conexión, la dirección de "Editar service" abre la ventana con "No se pudo cargar." y "Reintentar". Con la conexión de vuelta, "Reintentar" trae el service, y debajo sigue "Página 3 de 4".
  - **No se puede hacer como dice la guía**: "Offline" y después actualizar no muestran la ventana. Chrome no puede bajar `index.html` y muestra su propia página sin conexión (`ERR_INTERNET_DISCONNECTED`). Guantera no guarda nada para usar sin conexión, porque "Usar Guantera sin conexión a internet" está fuera del alcance ([001, 002] en `specs/README.md`), así que pasa en cualquier navegador. Es un error de la guía de v5, no de Guantera.
- **v6**:
  - **CL27**: sin conexión, "Cerrar sesión" cierra el menú, muestra "No se pudo guardar. Revisá tu conexión e intentá de nuevo." y la sesión sigue.
  - **V2**:
    - escenario 3 (CA11) con "Slow 4G": al actualizar "Mi perfil" se ven el encabezado, "Mis vehículos", "Mi perfil" y los bloques grises;
    - escenario 10: sin conexión, "Mi perfil" del menú muestra "No se pudo cargar." con "Reintentar", que después la carga.
- **v6, V5**, con dos sesiones de la misma cuenta:
  - **Escenarios 1 y CL20**: después de cambiar la contraseña en una sesión, lo próximo que hace la otra la lleva a "Iniciá sesión" con "Tu sesión se cerró. Iniciá sesión de nuevo.". Pasa también con "Mi perfil" abierto y "Enviar enlace".
  - **Escenario 2**: el cambio de email se confirmó con el enlace de Mailpit en la otra sesión, y el celular sigue con la sesión abierta y ve el email nuevo al actualizar.
  - **Escenario 3 (CL8) y escenario 8 de V2 de v7, con "Offline"**: en "Cambiar email" y en "Cambiar contraseña" aparece "No se pudo guardar…" con su ícono, y lo escrito queda.
  - **Escenario 4 con "Slow 4G"**: dos toques en "Enviar enlace" muestran "Enviando…", y llega un solo email.
  - **Escenario 5 (CL28)**: las dos sesiones guardaron la contraseña a la vez. Una ve "Contraseña actualizada.", la otra va a "Iniciá sesión" con "Tu sesión se cerró…", y entra la contraseña de la primera.
  - **Escenario 7 (CL30)**, con Mailpit detenido:
    - "No se pudo guardar…" y lo escrito queda;
    - "Mi perfil" no muestra ningún cambio pendiente;
    - con Mailpit de vuelta, el pedido funciona enseguida y llega un email.
- **v7**:
  - **V3, escenario 3 y CL2 con "Slow 4G"**, en las siete ventanas: después de tocar el botón, Escape, la X y "Cancelar" no cierran la ventana, y "Cancelar" tiene `aria-disabled="true"`.
    - Los botones muestran "Guardando…", "Enviando…" o "Eliminando…".
    - Al terminar llegan el aviso o el cambio.
    - "Eliminar cuenta" termina en "Iniciá sesión".
  - **V7, escenario 6 (CA24) con "Slow 4G"**: se abrieron sin caché "Iniciar sesión", "Mis vehículos", un vehículo, "Agregar service" y "Mi perfil".
    - Cada ícono aparece junto con su texto, y no hay ningún ícono vacío.
    - No se pide nada a otro sitio ni ninguna imagen.
    - El único `data:` es el ícono del calendario que dibuja Chrome en el campo de fecha.
    - La página está en blanco 1,4 s, hasta que llegan el CSS y el JS. `index.html` solo tiene la raíz.
    - En el vehículo, la libreta se baja después, cuando la pantalla ya cargó (la precarga de `PDF_PRELOAD_FALLBACK_MS`).
- **Reducir el movimiento** (v4 escenario 10, v6 CL29 y v7 CL4): con la opción, `--duration` vale 0 ms, y quedan sin transición:
  - las ventanas;
  - la confirmación;
  - los botones;
  - el menú de la cuenta;
  - el globo, que sigue apareciendo con el mouse;
  - el aviso.

  Sin la opción, todo dura 0,15 s.
- **Modo oscuro (V9 c de v4, CL26)**:
  - **Pasa con el sistema en oscuro**: "Iniciar sesión", "Mis vehículos", el vehículo, "Agregar service" y "Cambiar contraseña" se ven idénticos al píxel, con los controles en claro.
  - **Falla con el tema oscuro para sitios de Chrome**: con esa opción activada (`WebContentsForceDark`), Chrome oscurece Guantera, y la chapa queda negra con letras blancas.
  - **La corrección probada**: con `color-scheme: only light` en el `:root` de `global.css`, en vez de `light`, Chrome no lo oscurece, y con la opción apagada se ve igual al píxel. Cambiar solo el `<meta name="color-scheme">` no alcanza.
  - **Corregido en T114**, a pedido del dueño.
- **Tareas**: T065 queda hecha, con todos sus escenarios y las dos sesiones que permite la guía de v6. No se marcan, aunque sus escenarios de red pasaron:
  - T055, T059, T061, T062, T070, T073 y T088: les falta lo del celular, la tablet, los tiempos o el sistema real;
  - T074: pide dos dispositivos reales;
  - T080: el paso de "Offline" y actualizar no se puede hacer como está escrito;
  - T090: le falta el modo oscuro del celular real. El tema oscuro para sitios de Chrome se corrigió en T114.
- **Limpieza**:
  - se borraron de Mailpit los emails de la prueba;
  - el entorno se bajó con `down -v` y se borraron sus imágenes;
  - se volvió a levantar el client de desarrollo;
  - `puppeteer-core` se borró de la carpeta temporal.

## Cierre (2026-12-07)

**Cierre**: el dueño pidió que lo que no se puede probar en Chrome pase a la próxima spec, así que la iteración 1 queda cerrada, y con ella la spec. No hay commit todavía (lo hace el dueño).

- **Hechas el 2026-12-07**: T001–T045, T051 y T113.
- **Hechas el 2026-12-08**:
  - T069, T078, T093 y T101, con la prueba de 1.000 dueños sobre la imagen de producción en la computadora del dueño. Si el dueño la quiere en el servidor de producción, se desmarcan;
  - T065, con dos sesiones de Chrome, "Offline", "Slow 4G" y el SMTP caído;
  - T114 y T115: el tema oscuro para sitios, que oscurecía Guantera, se corrigió con `color-scheme: only light`.
- **Sin marcar**: el resto de T046–T050 y T052–T112, porque pasa a la próxima spec. Lo que le falta a cada una está en "Pasa a la próxima spec" del recorrido de cierre y en las secciones del 2026-12-08.

- **El código**: el recorrido de cierre no cambió nada del código ni de los tests. Lo único que cambió después es la corrección de T114.
- **El entorno de desarrollo**:
  - Las cuentas de los recorridos se eliminaron por la API: `ana.v8@guantera.test`, `beto.v8@guantera.test`, `antes@mail.com`, `nueva.v8@guantera.test`, `v8c-ana@guantera.test` y `v8c-beto@guantera.test`.
  - La de la imagen de producción, `v8p-ana@guantera.test`, se fue con `down -v`.
  - Las cuentas del dueño y `prueba@guantera.test` no se tocaron.
  - En Chrome no queda ninguna sesión de prueba, y Mailpit conserva los emails de prueba.
