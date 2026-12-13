---
description: "Lista de tareas para implementar Guantera v10 — Barra de acciones del vehículo"
---

# Tasks: Guantera v10 — Barra de acciones del vehículo

**Input**: documentos de diseño en `specs/010-acciones-vehiculo/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/ui.md](./contracts/ui.md) y [quickstart.md](./quickstart.md). Base: [tasks.md de v9](../009-kilometraje-actual/tasks.md).

**Tests**: se incluyen. El plan los pide (Technical Context y research R13). Son de Jest, Testing Library y jest-axe en el client, con `setMediaQuery` para los anchos y `renderAppStrict` para montar la app en una dirección:

- nuevos: `placeMenu`, `Menu`, `VehicleMenu` y `VehicleActions`;
- cambian: `MileageCard`, `Action`, `texts`, `VehiclePage`, `EditPlatePage`, `MyVehiclesPage` y `GuanteraRouter`;
- sin cambios, y tienen que seguir pasando: `AccountMenu.test.tsx`, `AppHeader.test.tsx` y `UpdateMileagePage.test.tsx`;
- una cobertura de 70 % o más.

El server no cambia: sus tests se corren al principio (T001) y al final (T034), sin tocarlos.

En cada fase, los tests van primero y tienen que fallar antes de implementar, salvo los de verificación que marca la sección siguiente. Cada bug que aparezca lleva su test, que falla antes de corregirlo (CLAUDE.md).

**Organización**: las tareas están agrupadas por user story, así cada historia se puede implementar y probar por separado.

## Formato: `[ID] [P?] [Story] Descripción`

- **[P]**: se puede hacer en paralelo, porque toca otros archivos y no depende de tareas sin terminar. Dentro de una fase, vale después de las tareas de las que depende (Dependencies & Execution Order).
- **[Story]**: la user story de la tarea (US1 a US4, como en spec.md).
- Cada tarea dice la ruta exacta de sus archivos, desde la raíz del repo.

## Decisiones de esta lista

- **Las fases son las del plan.**
  - La Fase 1 (Setup) comprueba el punto de partida y deja en los documentos lo que decidió esta lista. v10 no suma dependencias.
  - La fase 1 del plan (Base) es la Fase 2 (Foundational).
  - Después va una fase por historia, en el orden de prioridad de la spec: US1 y US2 (P1), US3 (P2) y US4 (P3).
  - La Fase 7 es el cierre (fase 6 del plan).
- **Qué se ve en el navegador al final de cada fase** (plan: la app se puede usar al final de cada una):
  - Fase 2: lo mismo que en v9. El menú de la cuenta ya usa el hook y el componente nuevos, sin cambios a la vista.
  - Fase 3 (US1): la barra con "Agregar service", "Actualizar kilometraje" y "Descargar libreta", y la tarjeta del kilometraje sin botón. "Corregir patente" y "Eliminar vehículo" siguen al final de la pantalla.
  - Fase 4 (US2): "Más acciones" y su menú. El final de la pantalla queda sin acciones.
  - Fases 5 y 6 (US3 y US4): nada nuevo a la vista. Son las pruebas del vehículo sin services, del teclado, de los dos menús y de dos dispositivos, y la medición en Chrome.
- **La barra sin services se arma en US1.** Desde que la tarjeta pierde su botón (T017), un vehículo sin services necesita "Actualizar kilometraje" en la barra; si no, no habría forma de cargarle el kilometraje. Por eso `VehicleActions` ya dibuja la fila sin services en US1, y "Más acciones" se le suma en US2. Los tests de US3 (T028 y T029) verifican lo que hacen US1 y US2 en ese caso.
- **Cambios en el diseño, al armar esta lista** (T002, ya hechos):
  - `placeMenu` recibe el rectángulo del menú medido en su lugar de abajo, en lugar de su tamaño, y de ahí saca los 4 px de distancia al botón. Así JS no repite `--menu-offset` (R3).
  - "Más acciones" va siempre en `.vehicle-actions__row`, también en la computadora, sin un contenedor `.vehicle-actions--wide`, porque React solo conserva un elemento que cambia de lugar dentro del mismo padre. Con un contenedor distinto por ancho, girar una tablet con el menú abierto lo habría creado otra vez: se cerraría con su paso todavía en el historial, y el próximo Atrás no haría nada (R6, R8).
  - `Menu` recibe `className`, y `AccountMenu` le pasa `account-menu__panel`, la clase con la que `AccountMenu.test.tsx` encuentra el panel (R4).
  - Después, al analizar (`/speckit-analyze`), con las opciones que eligió el dueño: los botones de la fila 2 quedan mitad y mitad o uno debajo del otro, nunca de anchos distintos (R8, RN2), y un menú que no entra de ningún lado se abre del lado con más lugar y se ve desplazando la pantalla (R3, CL14).
- **Elegir una opción con `chooseItem`.** `useMenuButton` devuelve `chooseItem(action)`, que hace lo de R2: pone el foco en el botón, cierra el menú, quita su paso del historial y después llama a `action`. "Mi perfil" y "Cerrar sesión" del menú de la cuenta pasan a usarlo y hacen lo mismo que hoy. Las dos opciones del vehículo también lo usan.
- **En los tests, todas las consultas valen `false`** ([007]). Sin `setMediaQuery`, la barra está en su forma de celular, con "Kilometraje" y "Libreta".
  - Los tests que miran el texto que se ve, como `toHaveTextContent(/^Descargar libreta$/)`, fijan `WIDE_SCREEN_QUERY` en `true`.
  - Los que buscan por nombre, como `getByRole("button", { name: "Descargar libreta" })`, funcionan en cualquier ancho, porque el nombre es siempre el completo.
- **El paso del menú y el de la confirmación.** Abrir "Más acciones" deja `{ confirm: true }` en el `state`, igual que la confirmación. Los helpers que abren "Eliminar vehículo" desde el menú esperan el `dialog`, no solo ese `state`: si no, siguen antes de que el menú quite su paso y la confirmación ponga el suyo.
- **Tests de verificación.** Algunos tests comprueban algo que ya es así o que no necesita código nuevo, y pueden pasar de entrada:
  - `AccountMenu.test.tsx`, `AppHeader.test.tsx` y el `describe("account menu")` de `GuanteraRouter.test.tsx`, que no cambian (T012, T013);
  - `UpdateMileagePage.test.tsx`, que no cambia: el foco vuelve a `update-mileage`, que ahora está en la barra;
  - los de US3 (T028, T029);
  - CL2, con el vehículo eliminado desde otro dispositivo (T031): la ventana y la confirmación son las de siempre;
  - CL4, los dos menús (T031): sale del toque afuera de `useMenuButton`.

  Si alguno falla, es un bug: se corrige con ese test, que falló antes (CLAUDE.md).
- **Lo que jsdom no dibuja** no tiene test de Jest: la disposición de la barra, los anchos, el lado del menú con medidas reales y que nada se desplace de costado. Se mide en Chrome con `<iframe>` del mismo origen (T032), como T040 de 009. En Jest sí se prueban la clase `menu--above` y el `translate`, con `getBoundingClientRect`, `clientWidth` y `clientHeight` simulados como en el `describe("position")` de `Tooltip.test.tsx`.
- **Comprobado al armar las tareas**, con el código de la rama:
  - `client/src/hooks/useAccountMenu.tsx` tiene toda la lógica que pasa a `useMenuButton`:
    - `useConfirmHistory(open, close)` y `closeAndRelease`;
    - el foco en el primer `[role="menuitem"]` al abrir;
    - el toque afuera, en la fase de captura, con `OUTSIDE_CONTROL`;
    - `toggle`, y las flechas con `STEPS`;
    - Escape, y Tab con `flushSync`.

    `handleProfileClick` y `handleLogoutClick` son del menú de la cuenta;
  - `client/src/components/AccountMenu/AccountMenu.css` tiene las reglas del panel y de las opciones, que pasan a `Menu.css`:
    - `.account-menu__panel`: `top: calc(100% + var(--account-menu-offset))`, `width: min(var(--account-menu-width), calc(100vw - 2 * var(--space-3)))`, la sombra y la transición con `@starting-style`;
    - `.account-menu__item`, con `:hover`, `:focus-visible` y `[tabindex="-1"]:focus-visible`.

    Las tres variables `--account-menu-*` solo están en `global.css` y en ese archivo. De los tests, solo `AccountMenu.test.tsx` usa clases del menú: busca `.account-menu__panel` y `account-menu__arrow`, que se queda;
  - `placeTooltip` recibe `anchor`, `size`, `viewport` y `margin`. `Tooltip` lee la letra de la raíz con `getComputedStyle(document.documentElement).fontSize`;
  - `Action` (`client/src/components/Action/Action.tsx`) pone `pendingLabel` dentro del botón y en un `<span className="visually-hidden" aria-live="polite">` hermano, fuera del botón. `ActionProps.pendingLabel` es `string`. Los tests de ts-jest compilan con tipos: un tipo que no coincide hace fallar el test;
  - `.action.icon-button` (`IconButton.css`) fija el ancho en `--control-height` y saca el relleno, y le gana a `--action-padding-inline` de la barra;
  - jsdom guarda y devuelve `style.translate`;
  - `client/src/pages/VehiclePage/VehiclePage.tsx`:
    - `MileageCard` recibe `onUpdate`;
    - `add-record` y `download-logbook` están en `.vehicle-page__actions`, solo con services;
    - `.vehicle-page__footer` tiene `edit-plate` y `delete-vehicle`. Este usa `openVehicleDialog(event)`, que guarda el botón en `openerRef`;
    - `focusOpenerAfterClose` usa `openerRef` si sigue en la página, o el `h1`;
  - `--footer-gap` lo usa también `ProfilePage.css`, así que se queda;
  - `EDIT_PLATE_OPENERS = ["edit-plate"]` en `client/src/pages/EditPlatePage/EditPlatePage.tsx`;
  - el server responde 204 también al eliminar un vehículo que ya no existe. Así, la confirmación de CL2 termina en "Mis vehículos" con "Vehículo eliminado.", sin "Este vehículo fue eliminado desde otro dispositivo.". En cambio, `serveVehicles` y `serveAccount` (`client/__tests__/__mocks__/vehicleServer.mock.ts`) responden 404 en ese caso, así que el test de CL2 fija `deleteVehicle` con `apiOk(null, 204)`;
  - usan "Corregir patente" o "Eliminar vehículo" como botones de la pantalla:
    - `VehiclePage.test.tsx`: el helper `openDeleteVehicle` y unos diez tests;
    - `GuanteraRouter.test.tsx`: nueve clics, más el `describe.each` "the window opened with %s", que hace clic por nombre;
    - `EditPlatePage.test.tsx`: el foco al cerrar con la X;
    - `MyVehiclesPage.test.tsx`: un test;
    - `MileageCard.test.tsx`: el botón.

    `Icon.test.tsx` y `ConfirmDialog.test.tsx` usan esos textos en su propio marcado y no cambian;
  - v9 cerró con el chunk inicial en 113,05 kB con gzip, el CSS en 5,77 kB, 1.986 tests en `client/` y 668 en `server/`.
- **Datos de prueba del agente**: los crea T032, la primera tarea en Chrome, y T037 usa los mismos y los elimina al terminar. Si T032 se hace en otra sesión, T037 los crea otra vez. Son una cuenta propia, `ana.v10@guantera.test`, creada por la API y confirmada con Mailpit, con una contraseña al azar que no se anota, y en ella:
  - AB 123 CD con 37 services de varios años y kilometraje;
  - A 123 BCD sin services.

  No se tocan las cuentas del dueño.
- **Quién hace cada tarea**:
  - el agente de `/speckit-implement` hace T001–T037 y T113;
  - T032 y T037 necesitan Chrome de escritorio con Claude in Chrome, y la imagen de producción (`prod.docker-compose.yml` con `-p guantera-prod-check`, el `.env` de desarrollo y Mailpit conectado a su red, como en 009). Si el agente no los tiene, quedan para otra sesión que sí los tenga;
  - T038–T112 las hace el dueño.

## Reglas que valen para todas las tareas

Siguen todas las [reglas de la lista de v9](../009-kilometraje-actual/tasks.md#reglas-que-valen-para-todas-las-tareas), que incluyen las de v8 a v4:

- Node 22 en `client/` y Node 24 en `server/`, con Docker corriendo para sus tests;
- fin de línea LF;
- sin comentarios y sin secretos;
- convenciones del client, y CSS con variables, medidas solo en `rem`;
- tests del client en inglés, con los servicios mockeados con `apiOk`, `apiHttpError`, `apiNetworkError` y `deferred()`;
- direcciones en inglés, sin `/` como destino;
- commits del dueño.

Lo que suma v10:

- **Textos**: solo los cinco de [contracts/ui.md](./contracts/ui.md#se-agregan), copiados tal cual. Ningún otro texto cambia.
- **Server**: no se toca. `git diff HEAD -- server` queda vacío.
- **Sistema visual**: ningún color ni medida nueva. Se usan las variables que ya existen (`--color-secondary-hover`, `--color-danger`, `--color-danger-strong`, `--color-line`, `--space-*`, `--control-height`, `--section-gap`), más las tres `--menu-*`, que solo cambian de nombre ([004], [008]).
- **Íconos**: con `Icon` y `lucide-react` ([007]): `Gauge` en "Actualizar kilometraje", `Ellipsis` en "Más acciones", y `Pencil` y `Trash2` en el menú.
- **Direcciones**: ninguna nueva. `GuanteraRouter.addresses.test.tsx` no cambia.
- **Formato**: antes de dar por terminada una tarea, `npm run lint` tiene que pasar en `client/`, y los `.css` cambiados, `npx prettier --check`.
- **Commits**: el dueño commitea a mano. Ninguna tarea commitea.

---

## Fase 1: Setup (infraestructura compartida)

**Propósito**: confirmar que la rama parte de un estado sano y dejar en los documentos de diseño lo que decidió esta lista. v10 no suma dependencias.

- [ ] T001 Comprobar el punto de partida en la rama `010-acciones-vehiculo`, antes de cambiar nada:
  - `npm run lint`, `npm run type-check` y `npm test` en `client/` (Node 22) y en `server/` (Node 24, con Docker corriendo);
  - `npm run build` en `client/`: anotar el peso con gzip del chunk inicial (`index-*.js`) y del CSS. Es la base para comparar en T033; v9 cerró con 113,05 kB y 5,77 kB;
  - `sh .husky/pre-commit` desde la raíz, sin nada en el área de preparación (`git diff --cached --quiet`): pasa.

  Si algo falla antes de empezar, se avisa al dueño y no se arregla dentro de esta lista sin que lo decida.
- [X] T002 [P] Pasar a los documentos de diseño lo que se comprobó y se decidió al armar esta lista (ver "Decisiones de esta lista"):
  - [research.md](./research.md):
    - R2: `chooseItem(action)`;
    - R3: `placeMenu` recibe el rectángulo del menú medido abajo, va `below` si los dos lados empatan, y si no se pueden cumplir los dos márgenes, gana el izquierdo;
    - R4: la `className` de `Menu`;
    - R6: "Más acciones" siempre en `.vehicle-actions__row`, y por qué;
    - R8: sin `.vehicle-actions--wide`; la fila pasa a flex desde 64 rem;
  - [contracts/ui.md](./contracts/ui.md): la tabla "Orden y disposición" y los estilos de la barra, `MenuProps.className`, la llamada a `placeMenu` y el panel de `AccountMenu`;
  - [plan.md](./plan.md), Scale/Scope: `MyVehiclesPage.test.tsx` entre los tests que cambian.

  Hecha el 2026-12-12, al armar esta lista.

---

## Fase 2: Foundational (requisitos que bloquean todo)

**Propósito**: la base (fase 1 del plan): los textos y las constantes, `pendingLabel` como nodo, `placeMenu`, el componente `Menu`, el hook `useMenuButton` y el menú de la cuenta sobre los dos, sin cambios a la vista.

**⚠️ CRITICAL**: ninguna historia puede empezar hasta terminar esta fase.

- [ ] T003 [P] Primero, en `client/__tests__/constants/texts.test.ts`, un `describe("v10 texts")` que falla porque los textos no existen ([contracts/ui.md](./contracts/ui.md#se-agregan)):
  - `moreActions` es "Más acciones", `updateMileageShort` "Kilometraje", `downloadLogbookShort` "Libreta" y `buildingShort` "Preparando…", con el carácter `…`, como `building`;
  - `moreActionsFor("AB 123 CD")` da "Más acciones para AB 123 CD".
- [ ] T004 Sumar a `client/src/constants/texts.ts` los cinco textos de la tabla de [contracts/ui.md](./contracts/ui.md#se-agregan): `moreActions`, `moreActionsFor(plate)`, `updateMileageShort`, `downloadLogbookShort` y `buildingShort`, junto a `addRecord`, `updateMileage`, `downloadLogbook` y `building`. Pasa T003, y el test de `texts` que busca caracteres usados como ícono sigue pasando.
- [ ] T005 [P] En `client/src/constants/vars.ts` ([contracts/ui.md](./contracts/ui.md#constantes-y-variables)):
  - `DESKTOP_QUERY = "(min-width: 64rem)"`, junto a `WIDE_SCREEN_QUERY`;
  - `MENU_VIEWPORT_MARGIN_REM = 1`, junto a `TOOLTIP_VIEWPORT_MARGIN_REM`.

  No llevan test propio: las usan T015 y T020.
- [ ] T006 [P] Primero, en `client/__tests__/components/Action.test.tsx`, dentro del `describe("pending")`, `pendingLabel` como nodo (R7). Falla al compilar, porque `pendingLabel` es `string`. Con `pendingLabel={<><span aria-hidden="true">Preparando…</span><span className="visually-hidden">Preparando libreta…</span></>}`:
  - el botón se llama "Preparando libreta…", tiene `aria-disabled="true"`, y su `span` con `aria-hidden` dice "Preparando…";
  - la región `aria-live="polite"`, fuera del botón, tiene los dos `span`;
  - jest-axe sin excepciones.
- [ ] T007 `client/src/types/props.ts`: `pendingLabel?: React.ReactNode` en `ActionProps`. `Action.tsx` no cambia. Pasa T006.
- [ ] T008 [P] Primero `client/__tests__/helpers/placeMenu.test.ts`, nuevo, armado como `placeTooltip.test.ts` (R3). Falla porque el helper no existe. Con una pantalla de 390 × 844 px y 16 px de margen, salvo que se diga otra cosa:
  - **abajo**: el botón `{ top: 300, right: 374, bottom: 348, left: 326 }` y el menú medido abajo `{ top: 352, right: 374, bottom: 460, left: 134 }` dan `{ side: "below", shift: 0 }`;
  - **arriba** (CL1): el botón de 760 a 808 y el menú medido abajo de 812 a 920 dan `above`, porque arriba entra (de 648 a 756);
  - **justo en el margen**: con el botón de 600 a 648, un menú de 176 px de alto (hasta 828, que es 844 − 16) va abajo, y uno de 177, arriba;
  - **no entra de ningún lado**, en una pantalla de 200 px de alto con un menú de 108: con el botón de 80 a 128 va `above` (80 px arriba contra 72 abajo), y de 76 a 124, `below`, porque empatan;
  - **corrimiento** (CA14): un menú abajo con `left: 4` da `shift: 12`; con `right: 380`, `shift: -6`; uno de 380 px de ancho, que no puede cumplir los dos márgenes, da `shift: 12`, porque gana el izquierdo;
  - **el margen en px**: con 32 (la letra de la raíz al 200 %), el botón de 600 a 648 y un menú hasta 820, que con 16 entra abajo, va arriba.
- [ ] T009 `client/src/helpers/placeMenu.ts` y `MenuPlacement { side: "below" | "above"; shift: number }` en `client/src/types/app.ts`, junto a `TooltipPlacement` ([data-model.md](./data-model.md#vehiclemenu-nuevo-r3)). La firma es `placeMenu(anchor, panel, viewport, margin): MenuPlacement`, con `anchor` y `panel` como `{ top, right, bottom, left }` (el panel, medido en su lugar de abajo) y `viewport` como `{ width, height }`. Sigue las reglas de R3: la distancia al botón es `panel.top - anchor.bottom`. Pasa T008.
- [ ] T010 [P] Primero `client/__tests__/components/Menu.test.tsx`, nuevo (R4, [contracts/ui.md](./contracts/ui.md#menu-nuevo)). Falla porque el componente no existe. Con un `header` de prueba, dos opciones `menuitem` y una línea:
  - **cerrado**: `div.menu` con `hidden` e `inert`;
  - **abierto**: sin `hidden` ni `inert`; la `ul` con el `id` de `listId`, `role="menu"` y el `aria-labelledby` de `labelledBy`; la línea con `role="separator"`;
  - **el resto del marcado**: el `header` va antes de la lista, y la `className` se suma a `menu`;
  - **lado y corrimiento**: con `side="above"`, la clase `menu--above`; sin `side` o con `"below"`, sin esa clase. Con `shift={12}`, `style.translate` es `12px`, y con `0`, vacío;
  - **teclado**: `onKeyDown` recibe las teclas de la lista;
  - jest-axe sin excepciones, abierto y cerrado.
- [ ] T011 El componente `Menu` ([contracts/ui.md](./contracts/ui.md#menu-nuevo)), hasta que pase T010:
  - `client/src/types/props.ts`: `MenuProps`, con los campos del contrato;
  - `client/src/components/Menu/Menu.tsx`: `<div ref={panelRef} className="menu …" hidden={!open} inert={!open} style={{ translate }}>`, con `header` y `<ul id={listId} role="menu" aria-labelledby={labelledBy} className="menu__list" onKeyDown={onKeyDown}>`;
  - `client/src/components/Menu/Menu.css`, con las reglas de `AccountMenu.css` y los nombres nuevos:
    - `.menu`: la regla de `.account-menu__panel`, con `top: calc(100% + var(--menu-offset))`, `width: min(var(--menu-width), calc(100vw - 2 * var(--space-3)))` y `box-shadow: var(--menu-shadow)`, más `.menu[hidden]` y `@starting-style`;
    - `.menu--above`: `top: auto` y `bottom: calc(100% + var(--menu-offset))`;
    - `.menu__item`: la regla de `.account-menu__item`, con `:hover`, `:focus-visible` y `[tabindex="-1"]:focus-visible`;
    - `.menu__item--danger`: `color: var(--color-danger)`, que pasa a `var(--color-danger-strong)` con `:hover` y `:focus-visible` (aclaración del 2026-12-12);
    - `.menu__separator`: `border-top: 0.0625rem solid var(--color-line)`;
  - `client/src/styles/global.css`: `--account-menu-width`, `--account-menu-offset` y `--account-menu-shadow` pasan a `--menu-width`, `--menu-offset` y `--menu-shadow`, con los mismos valores, y `client/src/components/AccountMenu/AccountMenu.css` usa los nombres nuevos hasta T013.
- [ ] T012 [P] `useMenuButton` (R1, [data-model.md](./data-model.md#usemenubutton-nuevo-r1)):
  - `client/src/types/hooks.ts`: `UseMenuButton { open; buttonRef; panelRef; toggle; handleKeyDown; chooseItem }`, con los tipos de `UseAccountMenu`, más `chooseItem: (action: () => void) => void`. `UseAccountMenu` no cambia;
  - `client/src/hooks/useMenuButton.tsx`: la lógica de `useAccountMenu` que no es del menú de la cuenta (ver "Decisiones de esta lista"). `closeAndRelease` queda adentro, y `chooseItem(action)` pone el foco en `buttonRef` y llama a `closeAndRelease().then(action)`;
  - `client/src/hooks/useAccountMenu.tsx`: usa `useMenuButton` y conserva su API:
    - `handleProfileClick`: en `PROFILE_PATH`, `preventDefault` y `chooseItem` sin acción;
    - `handleLogoutClick`: `chooseItem(onLogout)`.

  Pasan sin cambios `client/__tests__/components/AccountMenu.test.tsx`, `client/__tests__/components/AppHeader.test.tsx` y el `describe("account menu")` de `client/__tests__/router/GuanteraRouter.test.tsx`.
- [ ] T013 `AccountMenu` sobre `Menu`, después de T011 y T012 ([contracts/ui.md](./contracts/ui.md#accountmenu-cambia-sin-cambios-visibles)):
  - `client/src/components/AccountMenu/AccountMenu.tsx`: el panel pasa a `<Menu listId="account-menu-list" labelledBy="account-menu-email" className="account-menu__panel" header={<p id="account-menu-email" …>} …>`, y las dos opciones usan `menu__item` en lugar de `account-menu__item`;
  - `client/src/components/AccountMenu/AccountMenu.css`: se queda con `.account-menu`, el botón, el anillo de la foto, la flecha y `.account-menu__email`. La línea entre el email y la lista pasa de `border-top` de `.account-menu__list` a `border-bottom` de `.account-menu__email`: es la misma línea, en el mismo lugar, sin un selector que entre en `Menu`. Las reglas del panel y de las opciones se van, porque ya están en `Menu.css`.

  Pasan los mismos tests que en T012, sin cambios. Que el menú se vea igual que en v9 lo mide T032.

**Checkpoint**: `npm run lint`, `npm run type-check` y `npm test` en `client/` en verde. La app se ve y funciona como v9.

---

## Fase 3: User Story 1 — Las acciones de todos los días, a mano (Priority: P1) 🎯 MVP

**Goal**: en la pantalla de un vehículo, "Agregar service", "Actualizar kilometraje" y "Descargar libreta" juntos en una barra, entre la tarjeta del kilometraje y la búsqueda, con la disposición y los textos de cada ancho; la tarjeta, sin botón (fase 2 del plan; FR-001, FR-003, FR-005, FR-007, RN1, RN2, RN4; CA1, CA3–CA5, CA11, CL11, CL12).

**Independent Test**: abrir un vehículo con services en la computadora, una tablet y un celular de 390 y de 320 px, mirar la barra y usar cada uno de sus tres botones.

### Tests para User Story 1

- [ ] T014 [P] [US1] `client/__tests__/components/MileageCard.test.tsx` sin botón (R10, RN4, CA11). Falla hasta T017:
  - `renderCard(mileage)` deja de pasar `onUpdate`;
  - con kilometraje y sin él, la tarjeta no tiene ningún botón (`queryByRole("button")` es `null`), y el `<dl>` sigue con la etiqueta, el valor y la fecha, o "Sin cargar";
  - se van los tests del `describe("the button")` y "should keep the same button";
  - jest-axe sin excepciones, con y sin kilometraje.
- [ ] T015 [P] [US1] `client/__tests__/components/VehicleActions.test.tsx`, nuevo, con `setMediaQuery` (R6–R8, [contracts/ui.md](./contracts/ui.md#vehicleactions-nuevo)). Falla porque el componente no existe:
  - **celular** (todas las consultas en `false`), con services:
    - `.vehicle-actions__row` tiene `add-record`, y `.vehicle-actions__pair`, `update-mileage` y `download-logbook`, en ese orden;
    - los dos de la fila 2 muestran "Kilometraje" y "Libreta" en un `span` con `aria-hidden="true"` y se llaman "Actualizar kilometraje" y "Descargar libreta" (CA5, FR-007);
  - **tablet** (`WIDE_SCREEN_QUERY` en `true`): las mismas dos filas, con los textos "Actualizar kilometraje" y "Descargar libreta" y sin `span` con `aria-hidden`;
  - **computadora** (las dos en `true`): una sola `.vehicle-actions__row` con `add-record`, `update-mileage` y `download-logbook`, en ese orden, y sin `.vehicle-actions__pair` (CA3);
  - **al cruzar el corte**: con la barra ya dibujada, `setMediaQuery(DESKTOP_QUERY, true)` la pasa al orden de la computadora, y `false` la devuelve;
  - **tipos e íconos** (RN1): `add-record` con `action--primary` y `lucide-plus`; los otros dos con `action--secondary`, `lucide-gauge` y `lucide-file-down`; un solo `action--primary`. Cada ícono va antes del texto, con `aria-hidden`;
  - **mientras prepara la libreta** (`downloading`, CL12): en el celular, el botón se llama "Preparando libreta…", muestra "Preparando…" y tiene `aria-disabled="true"`, y la región `aria-live` anuncia "Preparando libreta…"; en la tablet, dice "Preparando libreta…";
  - **sin services** (`hasRecords` en `false`): solo `update-mileage`, en `.vehicle-actions__row`, que dice "Actualizar kilometraje" también en el celular (RN5);
  - **las acciones**: cada botón llama a su función (`onAddRecord`, `onUpdateMileage` y `onDownload`), y "Preparando…" no llama a `onDownload`;
  - **jest-axe** sin excepciones en los tres anchos, con y sin services, y mientras prepara la libreta.
- [ ] T016 [P] [US1] `client/__tests__/pages/VehiclePage.test.tsx`, la barra en la pantalla (R9, FR-001, FR-005). Falla hasta T019:
  - **orden** (CA1): el `describe("layout (FR-004)")` pasa a `"layout (FR-001 of v10)"`. Después del `h1`, la cantidad y el último service van "Kilometraje actual", "Agregar service", "Actualizar kilometraje", "Descargar libreta", la búsqueda y la lista. "Corregir patente" y "Eliminar vehículo" siguen después de la lista hasta US2;
  - **tipos e íconos**: el test de RN5 y el `it.each` de los íconos suman "Actualizar kilometraje" con `action--secondary` y `lucide-gauge`. Los que miran el texto exacto fijan `WIDE_SCREEN_QUERY` en `true`. El de FR-007 suma `update-mileage`, "Actualizar kilometraje";
  - **la tarjeta sin botón** (`describe("current mileage card (RN4 of v9)")`, CA11): la tarjeta no tiene botones. "Actualizar kilometraje" de la barra saca el aviso de la pantalla, navega a `/vehicles/42/mileage` conservando `?page=2&year=2024`, y al cerrar la ventana el foco vuelve a `update-mileage`;
  - **la libreta** (`describe("download")`): en el celular, mientras prepara, "Preparando…", con el nombre "Preparando libreta…". El mensaje de `downloadError` va justo después de la barra y antes de la búsqueda (RN1);
  - **jest-axe** de la pantalla con la barra en los tres anchos.

### Implementación de User Story 1

- [ ] T017 [P] [US1] `MileageCard` sin botón (R10): sin `onUpdate`, `Action` ni `Pencil` en `client/src/components/MileageCard/MileageCard.tsx`, y `MileageCardProps = { mileage: CurrentMileage | null }` en `client/src/types/props.ts`. `MileageCard.css` no cambia. Pasa T014.
- [ ] T018 [P] [US1] `VehicleActions`, todavía sin "Más acciones" (R6–R8, [contracts/ui.md](./contracts/ui.md#vehicleactions-nuevo)), hasta que pase T015:
  - `client/src/types/props.ts`: `VehicleActionsProps` con `hasRecords`, `downloading`, `onAddRecord`, `onUpdateMileage` y `onDownload`. `plate`, `onEditPlate` y `onDeleteVehicle` llegan con US2 (T026);
  - `client/src/components/VehicleActions/VehicleActions.tsx`:
    - lee `useMediaQuery(DESKTOP_QUERY)` y `useMediaQuery(WIDE_SCREEN_QUERY)`, y arma el DOM de la tabla "Orden y disposición" del contrato, con `key` en cada botón;
    - con services y sin `WIDE_SCREEN_QUERY`, los textos de la fila 2 y `pendingLabel` van como `<><span aria-hidden="true">{corto}</span><span className="visually-hidden">{completo}</span></>`, con `texts.updateMileageShort`, `texts.downloadLogbookShort` y `texts.buildingShort`;
    - `Action id="update-mileage" variant="secondary" icon={Gauge}` y `Action id="download-logbook" variant="secondary" icon={FileDown} pending={downloading}`;
  - `client/src/components/VehicleActions/VehicleActions.css`, con los estilos del contrato:
    - `.vehicle-actions`: `display: grid`, `gap: var(--space-2)` y `--action-padding-inline: var(--full-width-action-padding-inline)`;
    - `.vehicle-actions__row`: `display: grid`, `grid-template-columns: minmax(0, 1fr) auto` y `gap: var(--space-2)`;
    - `.vehicle-actions__pair`: `display: flex`, `flex-wrap: wrap` y `gap: var(--space-2)`, con sus hijos en `flex: 1 1 calc(50% - var(--space-2) / 2)` y `min-width: min(100%, max-content)`, así quedan mitad y mitad o uno debajo del otro, nunca de anchos distintos;
    - `@media (min-width: 64rem)`: `.vehicle-actions__row` pasa a `display: flex`, `flex-wrap: wrap` y `justify-content: flex-start`.
- [ ] T019 [US1] `client/src/pages/VehiclePage/VehiclePage.tsx`, después de T017 y T018:
  - `<MileageCard mileage={vehicle.currentMileage} />`;
  - justo después, `<VehicleActions … />`, también sin services, en lugar de `.vehicle-page__actions`, con:
    - `hasRecords`;
    - `downloading={status === "building"}`;
    - `onAddRecord={openAddRecord}`;
    - `onUpdateMileage`, que llama a `clearAlert()` y navega a `` `${vehiclePath}/mileage${search}` ``;
    - `onDownload`, con `void handleDownload()`;
  - sin `FileDown` en los imports. `Plus` se queda, por `empty-add-record`.

  En `client/src/pages/VehiclePage/VehiclePage.css` se van `.vehicle-page__actions` y su `@media (min-width: 40rem)`. El pie con "Corregir patente" y "Eliminar vehículo" se queda hasta T027. Pasa T016, y `client/__tests__/pages/UpdateMileagePage.test.tsx` sigue pasando sin cambios.

**Checkpoint**: lint, type-check y tests del client en verde. En el navegador, la barra con tres botones en cada ancho, y la ventana "Actualizar kilometraje" se abre desde ella (V1 y V2 de quickstart.md, sin "Más acciones").

---

## Fase 4: User Story 2 — Corregir la patente y eliminar el vehículo desde "Más acciones" (Priority: P1)

**Goal**: "Más acciones" al final de la barra abre el menú con "Corregir patente" y "Eliminar vehículo", que hacen lo mismo que en v9; el final de la pantalla queda sin acciones (fase 3 del plan; FR-002, FR-004–FR-006, RN1, RN3; CA2, CA6–CA9, CA13, CA14, CL1, CL5, CL6, CL8–CL10, SC-001, SC-002, SC-004).

**Independent Test**: en un vehículo con services, abrir "Más acciones" con el mouse, con el dedo y con el teclado; elegir cada opción y cerrar lo que se abrió de todas las formas posibles; abrir el menú cerca del borde de abajo y en un celular de 320 px.

### Tests para User Story 2

- [ ] T020 [P] [US2] `client/__tests__/components/VehicleMenu.test.tsx`, nuevo, armado como `AccountMenu.test.tsx`: `renderWithProvider` con `<VehicleMenu plate="AB 123 CD" … />` y un "Lugar vacío" al lado ([contracts/ui.md](./contracts/ui.md#vehiclemenu-nuevo), R1–R5). Falla porque el componente no existe:
  - **cerrado**:
    - un botón "Más acciones para AB 123 CD", con `id="vehicle-menu-button"`, `aria-haspopup="menu"`, `aria-expanded="false"`, `aria-controls="vehicle-menu-list"` y las clases `action`, `action--secondary` e `icon-button`;
    - el único contenido es `lucide-ellipsis` con `aria-hidden`, sin texto visible;
    - el menú, con `hidden` e `inert`;
  - **abierto con un clic** (CA6): `aria-expanded="true"`. La lista "Más acciones para AB 123 CD" (por `aria-labelledby`) tiene, en este orden:
    - "Corregir patente", con `lucide-pencil`;
    - la línea, con `role="separator"`, que no es una opción;
    - "Eliminar vehículo", con `lucide-trash-2` y `menu__item--danger`.

    Son exactamente dos `menuitem`, con `tabIndex={-1}`, y el foco queda en "Corregir patente";
  - **teclado** (RN3):
    - Enter y Espacio sobre el botón abren con el foco en "Corregir patente";
    - la flecha abajo pasa a "Eliminar vehículo" y vuelve a la primera, y la flecha arriba desde la primera va a la última;
    - Escape cierra y pone el foco en el botón;
    - Tab cierra y deja seguir el foco (CL7);
  - **mouse y toque**:
    - otro clic en el botón cierra (CL5);
    - pasar el mouse no lo abre;
    - un toque en "Lugar vacío" cierra sin hacer nada más (CA9);
    - con el menú cerrado, un toque afuera no se intercepta;
  - **historial** (CL6), con una sonda de `useLocation` como `probeState` de `VehiclePage.test.tsx`: abrir agrega un paso con `{ confirm: true }`. Atrás cierra el menú sin salir, y otro Atrás no lo vuelve a abrir;
  - **las opciones** (R2):
    - "Corregir patente" cierra el menú, deja el foco en el botón y llama a `onEditPlate` una vez, después de que se quitó el paso;
    - "Eliminar vehículo" hace lo mismo y llama a `onDeleteVehicle` con el botón;
  - **globo**, con `HOVER_QUERY` en `true` y relojes falsos (CA13):
    - "Más acciones" a los 500 ms con el mouse sobre el botón, y no antes;
    - nunca con el menú abierto (CL6 de v7), y nunca sin `any-hover`;
    - el nombre sigue siendo "Más acciones para AB 123 CD";
  - **lado** (CL1), con `getBoundingClientRect`, `clientWidth` y `clientHeight` simulados como en `Tooltip.test.tsx`:
    - con el botón cerca del borde de abajo, el menú abre con `menu--above`;
    - al cerrarlo y abrirlo lejos del borde, vuelve a abrir abajo;
    - un menú que se sale por la izquierda lleva `translate` en px;
  - **jest-axe** sin excepciones, cerrado, abierto y con el globo.
- [ ] T021 [P] [US2] `client/__tests__/components/VehicleActions.test.tsx`, "Más acciones" en la barra (R6). Falla hasta T026:
  - **celular y tablet**, con services: `vehicle-menu-button` va en `.vehicle-actions__row`, después de `add-record` (RN1, RN2);
  - **computadora**: va último en la fila, después de `download-logbook`;
  - **sin services**: en `.vehicle-actions__row`, después de `update-mileage`, en los tres anchos;
  - **se llama** "Más acciones para AB 123 CD", con la `plate` que recibe la barra;
  - **al cruzar el corte** con el menú abierto: `setMediaQuery(DESKTOP_QUERY, true)` y después `false` dejan el mismo elemento `#vehicle-menu-button`, comparado con `toBe`, con `aria-expanded="true"` y el menú a la vista (R6);
  - **mientras prepara la libreta**, "Más acciones" se puede abrir (CL12);
  - **jest-axe** con el menú abierto, en los tres anchos.
- [ ] T022 [P] [US2] `client/__tests__/pages/VehiclePage.test.tsx`, el menú en la pantalla (R2, R9, R11). Falla hasta T027:
  - **helpers**: `openVehicleMenu()` (clic en "Más acciones para AB 123 CD" y espera el foco en "Corregir patente") y `chooseVehicleAction(name)`. `openDeleteVehicle` pasa a usarlos y espera el `dialog` (ver "Decisiones de esta lista");
  - **orden** (CA1, CA2, FR-001, FR-002): en el celular, "Más acciones" va después de "Agregar service", y en la computadora, después de "Descargar libreta". Después de la lista no hay ningún control (`a`, `button`, `input` ni `select`) ni `.vehicle-page__footer`, y no hay botones "Corregir patente" ni "Eliminar vehículo" fuera del menú;
  - **tipos e íconos**: el test de RN5 y el `it.each` de los íconos dejan "Corregir patente" y "Eliminar vehículo"; en su lugar, las opciones del menú con `lucide-pencil` y `lucide-trash-2`;
  - **la ventana "Corregir patente"** (`describe("windows (CA5)")`, CA7, CL9):
    - abre en `/vehicles/42/edit`, también con `?page=2&year=2024` (como el test de la dirección de la página, que pasa a abrirla desde el menú);
    - al cerrarla con "Cancelar", la X, Escape y Atrás, y al guardar con "Patente corregida.", el foco va a "Más acciones para AB 123 CD";
  - **la confirmación** (`describe("delete vehicle (RN8, CL18)")`, CA8):
    - abre desde el menú, con el título y el texto de siempre;
    - "Cancelar" no elimina nada y deja el foco en "Más acciones";
    - al confirmar, "Mis vehículos" con "Vehículo eliminado.";
    - sin conexión, `saveError` y el foco en "Más acciones" (CL8);
    - con `apiOk(null, 204)`, que es lo que responde el server para un vehículo ya eliminado (CL2), "Mis vehículos" sin el mensaje de "eliminado desde otro dispositivo";
  - **historial** (`describe("history of the confirmations (CL28)")`): con la confirmación abierta desde el menú, un Atrás la cierra y sigue en `/vehicles/42`, y otro va a `/vehicles`;
  - **un toque en otro botón con el menú abierto** (escenario 5 de la User Story 2, CL7 de v6): un clic en "Agregar service" cierra el menú y abre la ventana "Agregar service" con ese mismo clic. Un Atrás vuelve a `/vehicles/42` con el menú cerrado, y otro va a `/vehicles`, sin pasos muertos;
  - **la barra en todos los estados de la lista** (RN1): los cuatro botones están mientras la lista carga, sin conexión y cuando nada coincide con la búsqueda. Suman "Actualizar kilometraje" y "Más acciones para AB 123 CD" los tests "should keep everything but the list while the page arrives, and ignore a second tap (CA16, CA17, RN7)" (`describe("pages of services (US1)")`), "should show No se pudo cargar. in the list when Siguiente fails, and Reintentar asks again for that page (escenario 2, CL6)" (`describe("bad connection and another device (US5)")`) y "should show Sin resultados with Limpiar filtros when nothing matches";
  - **las búsquedas y la lista** (US3 de v4 y RN4): los tests que abren "Corregir patente" pasan a hacerlo desde el menú;
  - **jest-axe** de la pantalla con el menú abierto.
- [ ] T023 [P] [US2] `client/__tests__/pages/EditPlatePage.test.tsx`, el foco (R11, CA7, CL9). Falla hasta T027:
  - "should close with the X like Cancelar and give the focus back to Corregir patente" pasa a "…to Más acciones", con `#vehicle-menu-button`, "Más acciones para AB 123 CD";
  - el foco también va ahí al guardar;
  - con la ventana abierta desde su dirección, `renderApp(["/vehicles/42/edit"])`, también va ahí al cerrarla.
- [ ] T024 [P] [US2] Los tests de la app que tocaban los botones de abajo (R2). Fallan hasta T027:
  - `client/__tests__/router/GuanteraRouter.test.tsx`:
    - un helper `chooseVehicleAction(user, name)` que abre "Más acciones" y elige la opción, en lugar de los nueve clics en "Corregir patente" y "Eliminar vehículo". Espera el `dialog` como el de T022;
    - en el `describe.each` "the window opened with %s", la fila de "Corregir patente" abre con el helper, y el foco al cerrar va a "Más acciones para AB 123 CD";
    - las pruebas de historial y de dirección no cambian lo que esperan: por ejemplo, "should stay on page 3 without asking again after Corregir patente and a cancelled delete" sigue en la página 3, sin pedir otra vez la lista;
  - `client/__tests__/pages/MyVehiclesPage.test.tsx`: el test "should show vehicleDeletedElsewhere above the list after leaving the vehicle" elimina desde el menú.

### Implementación de User Story 2

- [ ] T025 [US2] `VehicleMenu` ([contracts/ui.md](./contracts/ui.md#vehiclemenu-nuevo), R1–R5), después de T009, T011 y T012, hasta que pase T020:
  - `client/src/types/props.ts`: `VehicleMenuProps { plate: string; onEditPlate: () => void; onDeleteVehicle: (opener: HTMLButtonElement) => void }`;
  - `client/src/components/VehicleMenu/VehicleMenu.tsx`:
    - el marcado del contrato, con `useMenuButton`, `Icon` (`Ellipsis`, `Pencil` y `Trash2`), `Tooltip` con `texts.moreActions` y `disabled={open}`, y el `aria-label` `texts.moreActionsFor(plate)`;
    - las dos opciones llaman a `chooseItem`: `chooseItem(onEditPlate)` y `chooseItem(() => { onDeleteVehicle(button) })`;
    - en un `useLayoutEffect` sobre `open`, con el menú a la vista en su lugar de abajo, sin `menu--above` ni `translate`, mide el botón y el menú y guarda `placeMenu(…, MENU_VIEWPORT_MARGIN_REM × letra de la raíz)`. La letra se lee como en `Tooltip`. Se mide de nuevo cada vez que se abre;
    - pasa a `Menu` el `side` y el `shift` guardados;
  - `client/src/components/VehicleMenu/VehicleMenu.css`:
    - `.vehicle-menu`: `position: relative` y `flex: none`;
    - `.vehicle-menu__button[aria-expanded="true"]`: `background-color: var(--color-secondary-hover)`.
- [ ] T026 [US2] `client/src/components/VehicleActions/VehicleActions.tsx`, después de T025: `<VehicleMenu key="menu" … />` en `.vehicle-actions__row`, en el lugar de la tabla del contrato, con o sin services y en todos los anchos. `VehicleActionsProps` suma `plate`, `onEditPlate` y `onDeleteVehicle`. Pasa T021.
- [ ] T027 [US2] La pantalla sin el pie, después de T026:
  - `client/src/pages/VehiclePage/VehiclePage.tsx`:
    - `VehicleActions` recibe `plate={vehicle.plate}`;
    - `onEditPlate` llama a `clearAlert()` y navega a `` `${vehiclePath}/edit${search}` ``;
    - `onDeleteVehicle={(opener) => { openerRef.current = opener; setVehicleDialogOpen(true); }}`;
    - se van `.vehicle-page__footer`, `openVehicleDialog`, y `Pencil` y `Trash2` de los imports;
  - `client/src/pages/VehiclePage/VehiclePage.css`: se van `.vehicle-page__footer` y sus dos reglas de `.action--text`;
  - `client/src/pages/EditPlatePage/EditPlatePage.tsx`: `EDIT_PLATE_OPENERS = ["vehicle-menu-button"] as const`.

  Pasan T022, T023 y T024.

**Checkpoint**: lint, type-check y tests del client en verde. En el navegador, el menú abre, cierra y elige como el de la cuenta, y no queda nada debajo de la lista (V1, V3 y V4 de quickstart.md).

---

## Fase 5: User Story 3 — Vehículo sin services (Priority: P2)

**Goal**: en un vehículo sin services, la barra muestra solo "Actualizar kilometraje" y "Más acciones", en una fila, y el estado "Sin services" sigue con su "Agregar service"; con el primer service, la barra pasa a los cuatro botones (fase 4 del plan; RN5; CA12, CL13).

**Independent Test**: agregar un vehículo, mirar su pantalla en el celular, la tablet y la computadora, usar la barra y cargar el primer service.

### Tests para User Story 3

Son de verificación (ver "Decisiones de esta lista"): la barra sin services la arman T018 y T026.

- [ ] T028 [P] [US3] `client/__tests__/pages/VehiclePage.test.tsx`, el `describe("without services (RN9, CL2)")`:
  - **la barra** (CA12, RN5): en los tres anchos, con `createMockEmptyVehicle()`, la barra tiene solo "Actualizar kilometraje", con ese texto también en el celular, y "Más acciones", en ese orden. Después va "Sin services", con `empty-add-record`, el único `action--primary` de la pantalla. No hay `add-record` ni `download-logbook`;
  - **el menú**: tiene las dos opciones, y "Eliminar vehículo" abre la confirmación con "No se puede deshacer.";
  - **el primer service**: cargado desde "Sin services" con `serveVehicles`, la barra pasa a tener "Agregar service", "Actualizar kilometraje", "Descargar libreta" y "Más acciones";
  - **jest-axe** de la pantalla sin services, con el menú cerrado y abierto.
- [ ] T029 [P] [US3] `client/__tests__/router/GuanteraRouter.test.tsx`, el `describe("an empty vehicle")`: después de agregar un vehículo desde "Mis vehículos", su pantalla tiene la barra con "Actualizar kilometraje" y "Más acciones", y "Actualizar kilometraje" abre `/vehicles/{id}/mileage` (RN5, FR-005).

**Checkpoint**: tests del client en verde. En el navegador, V5 de quickstart.md.

---

## Fase 6: User Story 4 — Con teclado, lector de pantalla, letra grande y dos dispositivos (Priority: P3)

**Goal**: el orden del foco y del lector es el que se ve en cada ancho, el menú se anuncia como tal, los dos menús nunca están abiertos a la vez, el vehículo eliminado desde otro dispositivo sigue las reglas de v3, y con la letra al 200 % nada se corta ni se desplaza de costado (fase 5 del plan; RN2, RN3, FR-006–FR-008; CA10, CA14, CL2–CL4, CL7, CL11, CL13, SC-003, SC-005).

**Independent Test**: recorrer la barra y el menú solo con el teclado y con TalkBack o VoiceOver, mirar la barra con la letra al 200 % en un celular de 320 px, abrir los dos menús uno después del otro y eliminar el vehículo desde otro dispositivo con la pantalla abierta.

### Tests para User Story 4

- [ ] T030 [P] [US4] `client/__tests__/pages/VehiclePage.test.tsx`, un `describe("keyboard and screen readers (US4 of v10)")` (CA10, CL7, RN2, RN3, aclaración del 2026-12-12). Es de verificación, salvo lo que falle:
  - **Tab** desde "Mis vehículos", el primer control de la pantalla, con `user.tab()`, después de la tarjeta del kilometraje, que no tiene controles:
    - en el celular, "Agregar service", "Más acciones", "Actualizar kilometraje" y "Descargar libreta", y después la búsqueda;
    - en la tablet, lo mismo;
    - en la computadora, "Agregar service", "Actualizar kilometraje", "Descargar libreta", "Más acciones" y la búsqueda;
    - sin services, "Actualizar kilometraje", "Más acciones" y `empty-add-record`;
  - **el menú con el teclado**: Enter sobre "Más acciones" lo abre con el foco en "Corregir patente", y la flecha abajo pasa a "Eliminar vehículo";
  - **Tab con el menú abierto** (CL7): lo cierra y el foco sigue con lo que va después de "Más acciones" en cada ancho: "Actualizar kilometraje" en el celular, la búsqueda en la computadora y `empty-add-record` sin services;
  - **lo que anuncia el lector**: "Más acciones para AB 123 CD", con `aria-haspopup="menu"` y `aria-expanded`; la lista se llama igual; la línea no es un `menuitem`. En el celular, los nombres completos de "Kilometraje" y "Libreta";
  - **ningún `tabindex` positivo** en la pantalla.
- [ ] T031 [P] [US4] `client/__tests__/router/GuanteraRouter.test.tsx`, dos menús y dos dispositivos. Son de verificación:
  - **CL4**, en el `describe("account menu")`, con `renderMenuApp(["/vehicles/42"])`:
    - con el menú de la cuenta abierto, un clic en "Más acciones" lo cierra y abre el del vehículo con ese mismo clic;
    - al revés pasa lo mismo;
    - nunca hay dos `menu` a la vista;
    - después, un Atrás cierra el menú abierto y otro sale de la pantalla, sin pasos muertos;
  - **CL2**, en el `describe("a vehicle deleted from another device (US6, R11)")`, con los tests que pasaron a usar `chooseVehicleAction` en T024: "Corregir patente" abre la ventana de siempre, y "Guardar" lleva a "Mis vehículos" con "Este vehículo fue eliminado desde otro dispositivo.". La confirmación con `apiOk(null, 204)` la prueba T022.

### Implementación de User Story 4

- [ ] T032 [US4] Medir la disposición en Chrome de escritorio con `<iframe>` del mismo origen, como T137 y T138 de 005 y T040 de 009 (R13, FR-008), con la imagen de producción y los datos de prueba del agente (ver "Decisiones de esta lista"), después de T027:
  - **con la letra normal**, a 320, 390, 768, 1.024 y 1.280 px, en un vehículo con services y en uno sin services:
    - las filas de RN2 y RN5;
    - 8 px entre botones y entre filas;
    - "Kilometraje" y "Libreta" de igual ancho;
    - "Más acciones" de 44 × 44 px;
    - cada texto en un renglón;
    - 24 px de la barra a la tarjeta y a la búsqueda, y 32 desde 1.024 px;
    - el mensaje de la libreta justo debajo de la barra (con "Offline");
  - **a 320 px con la letra al 200 %** (`font-size: 200%` en la raíz del marco; CL3, CL13, SC-003): "Kilometraje" y "Libreta" uno debajo del otro, a todo el ancho; "Actualizar kilometraje" sin services en dos renglones si no entra, sin cortarse; el menú completo. Nada se desplaza de costado (`scrollWidth` igual a `clientWidth`);
  - **a 320 px con la letra al 110 %, 115 % y 120 %**, también con "Preparando…": "Kilometraje" y "Libreta" quedan del mismo ancho o uno debajo del otro, nunca de anchos distintos (RN2). Con la letra normal, a 320, 390 y 768 px, siguen uno al lado del otro;
  - **a 1.024 px con la letra al 150 % y al 200 %** (CL11): los botones que no entran pasan a la fila siguiente, en el mismo orden;
  - **el menú**:
    - debajo de "Más acciones", a 4 px y alineado a su borde derecho, de 240 px, a 16 px o más de los bordes también a 320 px (CA14);
    - arriba, completo, con el botón cerca del borde de abajo (CL1);
    - al desplazar con el menú abierto, se mueve con su botón (CL10);
    - "Eliminar vehículo" en #B3261E, y en #8C1D18 sobre #EDEEF1 con el mouse;
    - el botón con #EDEEF1 mientras está abierto;
    - aparece y desaparece en 150 ms (`--duration`, 200 o menos; SC-006), y sin transición con `prefers-reduced-motion: reduce` emulado;
    - en un marco de 320 × 360 px con la letra al 200 %, el menú abre del lado con más lugar, y desplazando se ve completo (CL14);
  - **el menú de la cuenta igual que en v9**: con `getComputedStyle`, el panel, el email y las opciones, comparados con los de la rama antes de T011 ([005]);
  - **resultados**: se anotan al final de esta lista. Lo que falle se corrige midiéndolo antes y después ([005]).

**Checkpoint**: tests del client en verde y la medición anotada.

---

## Fase 7: Polish y cierre

**Propósito** (fase 6 del plan):

- los controles del client, el server sin cambios y las búsquedas de quickstart.md;
- `nplus1`;
- el recorrido de un agente en Chrome;
- las verificaciones del dueño: V1–V8 y las que vienen de 009;
- el mantenimiento de CLAUDE.md y del mapa de specs.

### Controles automáticos y del agente

- [ ] T033 [P] Controles del client ([quickstart.md](./quickstart.md#controles-automáticos)), en `client/`:
  - `npm run lint`, `npm run type-check`, `npm run test:coverage` (70 % o más) y `npm run build`;
  - anotar el peso con gzip del chunk inicial y del CSS, contra el de T001;
  - la libreta (`logbookPdfService-*.js`) sigue fuera del chunk inicial;
  - `npx jest __tests__/router/GuanteraRouter.addresses.test.tsx` pasa sin cambios, con las 18 direcciones más `*`.
- [ ] T034 [P] El server sin cambios: `npm run lint`, `npm run type-check` y `npm test` en `server/` (Node 24, con Docker) pasan, y `git diff HEAD -- server` está vacío.
- [ ] T035 [P] Búsquedas de [quickstart.md](./quickstart.md#controles-automáticos) y de esta lista, sin `node_modules`:
  - `sh .husky/pre-commit` desde la raíz, sin nada en el área de preparación: pasa (medidas, direcciones y el test de las rutas);
  - `git diff HEAD -- client/src/constants/texts.ts`: solo los cinco textos;
  - `grep -rn "account-menu-width\|account-menu-offset\|account-menu-shadow" client/src`: nada;
  - `git diff --stat HEAD -- client/src`: solo los archivos de Scale/Scope del plan;
  - `git diff HEAD -- client/src/constants/legacyAddresses.ts client/src/router client/src/components/IconButton client/src/components/Tooltip client/src/helpers/placeTooltip.ts`: vacío;
  - ningún archivo nuevo o cambiado tiene comentarios, y el paso "Sin comentarios" de `.github/workflows/ci.yml`, corrido en local, pasa.
- [ ] T036 `nplus1 scan` otra vez (T069 de 003; quickstart.md). Si sigue sin ver las rutas con `prefix: "/api"` o sin capturar las consultas de los tests, se anota como en T044 de 009. v10 no toca el server.
- [ ] T037 Recorrido de un agente en Chrome de escritorio, con lo que se puede probar ahí (plan, 6.1 y 6.2), con la imagen de producción reconstruida con v10. En la consola, ningún error de CSP al abrir el menú, que se corre con `translate`:
  - **Datos**: los de T032 (ver "Decisiones de esta lista"), más una segunda sesión de la misma cuenta en una ventana privada.
  - **V1** (CA1–CA3, CA11, CA13, FR-001, FR-002, SC-002): a 1.280 px.
  - **V2** (CA4, CA5, CL12, SC-003): en marcos de 390 y 768 px, con "Slow 4G" para "Preparando…".
  - **V3** (CA6–CA9, CL5, CL6, CL9, SC-001, SC-004): todo el recorrido, en `?page=3`.
  - **V4**, la parte de teclado (CA10, CL7).
  - **V5** (CA12, CL13), y el primer service de A 123 BCD.
  - **V6** (CL1, CL3, CL10, CL11, CL14, CA14): si T032 ya se hizo, solo lo que cambió después.
  - **V7** (CL2, CL4, CL8): con las dos sesiones y "Offline".
  - **V8**, el contraste, con el verificador de las DevTools.
  - **Al terminar**: se elimina la cuenta por la API, y el entorno de la imagen de producción se baja con `down -v` y se borran sus imágenes, como en 009. No se tocan las cuentas del dueño.
  - **Resultados**: lo que se verificó se anota al final de esta lista. Lo que falle se corrige con un test que falle antes o, si es de disposición, midiéndolo en Chrome antes y después ([005]).

### Verificaciones manuales de V1–V8 (las hace el dueño)

Cada una con el "Cómo" y el "Resultado esperado" de su fila en [quickstart.md](./quickstart.md#escenarios-de-validación), con sus datos de prueba, en el celular y en la computadora salvo que la fila diga otra cosa. Lo que T037 ya probó en Chrome de escritorio no se repite ahí: falta el celular real, los lectores de pantalla y lo que dice cada una.

- [ ] T038 V1 (US1): la pantalla del vehículo en la computadora, la barra en una fila, el globo y las tres acciones (CA1–CA3, CA11, CA13, FR-001, FR-002, SC-002).
- [ ] T039 V2 (US1): la barra en el celular de referencia y en una tablet, "Preparando…" con "Slow 4G", y TalkBack o VoiceOver en la fila 2 (CA4, CA5, CL12, SC-003).
- [ ] T040 V3 (US2): el menú con el dedo y con el mouse, cada opción, cada forma de cerrar lo que abre y el foco al volver, en la página 3 (CA6–CA9, CL5, CL6, CL9, SC-001, SC-004).
- [ ] T041 V4 (US4): solo con el teclado, a 1.280 y a 390 px, y con TalkBack y VoiceOver en los celulares (CA10, CL7, RN3, SC-005).
- [ ] T042 V5 (US3): un vehículo sin services en los tres anchos, y su primer service (CA12, CL13, RN5).
- [ ] T043 V6: el menú cerca del borde de abajo, en una pantalla muy baja y al desplazar, el celular de 320 px con la letra al 200 % y la letra "Grande" real a 1.024 px (CL1, CL3, CL10, CL11, CL14, CA14).
- [ ] T044 V7: los dos menús, dos dispositivos reales con el vehículo eliminado desde el otro, y "Eliminar vehículo" con el modo avión (CL2, CL4, CL8).
- [ ] T045 V8: el verificador de contraste, el modo de alto contraste de Windows y los tiempos en el celular de referencia (FR-008, SC-006).

### Verificaciones que vienen de 009 (las hace el dueño)

Cada una según su fila en [tasks.md de 009](../009-kilometraje-actual/tasks.md#verificaciones-manuales-de-v1v10-las-hace-el-dueño) y la [guía de 009](../009-kilometraje-actual/quickstart.md), que incluye las de 008 a 002. Se leen en v10 con la tabla [Cómo leer los escenarios de v9 a v2 en v10](./quickstart.md#cómo-leer-los-escenarios-de-v9-a-v2-en-v10): "Corregir patente" y "Eliminar vehículo" están en "Más acciones", "Actualizar kilometraje" en la barra, y hay siete botones con solo un ícono. Las que repiten un V de arriba se pueden marcar juntas.

Lo que los recorridos de 009 ya probaron (la sección "Comprobaciones del agente con la imagen de producción y Chrome sin ventana" de ese `tasks.md`) no se repite. A cada una le falta lo de su "Cierre (2026-12-12)" (Assumptions de la spec):

- T046–T054 (de 009): el celular real (Android e iPhone), con el modo avión; dos dispositivos reales; TalkBack y VoiceOver; el modo de alto contraste de Windows; y los tiempos en el celular de referencia. T048, además, el arranque de v9 en producción;
- las que vienen de 008, como estaban:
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
  - T069 de 003 (`nplus1`, T036);
  - el pre-commit, cuando el dueño haga el primer commit de la rama (T059 y T108);
- de T059 de 009 (T058 de esta lista), solo el celular de 320 px con la letra al 200 %;
- de T116 de 009 (T112 de esta lista), Firefox, Safari y los celulares.

El hallazgo de v9 para decidir, la patente en el registro de PostgreSQL al repetir una patente (de v3), queda para que lo decida el dueño, fuera de esta lista.

- [ ] T046 (T046 de 009) V1 de v9 (US1 de v9): cargar el kilometraje a mano, escenarios 1 a 10, CL14, CL15 y CL16, con el modo avión en el celular para el 8 y dos dispositivos reales para el 9 (CA1–CA7, CL1, CL5, CL7, RN7 y FR-009 de v9). En v10, "Actualizar kilometraje" está en la barra ("Kilometraje" en el celular).
- [ ] T047 (T047 de 009) V2 de v9 (US2 de v9): la subida con un service, escenarios 1 a 5, CL2, CL4, CL12 y CL17 (CA8–CA11, CL3, CL9 y SC-002 de v9).
- [ ] T048 (T048 de 009) V3 de v9: el arranque desde v8 en producción, al publicar v9: el SQL de "Mirar lo que se guarda" de la [guía de 009](../009-kilometraje-actual/quickstart.md#datos-de-prueba) con v8, antes de publicar, y otra vez con v9. Cada vehículo con services muestra el service de más kilómetros, con la fecha más reciente si empatan, y los que no tienen services, "Sin cargar" (CA12, FR-008, CL10 y SC-003 de v9).
- [ ] T049 (T049 de 009) V4 de v9 (US3 de v9): "Mis vehículos" en el celular, la tablet y la computadora, con TalkBack y VoiceOver, y con `carga-0001@guantera.test` para SC-004 (CA13, CA16 y RN5 de v9).
- [ ] T050 (T050 de 009) V5 de v9 (US4 de v9): las libretas de A 123 BCD y AB 123 CD, las dos con la línea (la de AB 123 CD, comparada con la que se descargó con v8 antes de publicar), y la descargada sin actualizar la pantalla, en un celular (CA14, CA15, RN6 y SC-005 de v9).
- [ ] T051 (T051 de 009) V6 de v9 (US5 de v9): dos dispositivos reales, CL6 y los dos órdenes de CL13 (RN7 de v9).
- [ ] T052 (T052 de 009) V7 de v9: solo con el teclado en la computadora, y solo con TalkBack y con VoiceOver en los celulares (FR-010 y SC-007 de v9). Junto con T041.
- [ ] T053 (T053 de 009) V8 de v9: el celular de 320 px con la letra al 200 %, el verificador de contraste y el modo de alto contraste de Windows (CL11, FR-010 y SC-007 de v9). Junto con T043 y T045.
- [ ] T054 (T054 de 009) V9 de v9: los tiempos en el celular de referencia con 4G: guardar el kilometraje y un service que lo sube, "Mis vehículos" con `carga-0001` y su libreta de 100 services (SC-001, SC-004, SC-005 y RN8 de v9). Junto con T045.
- [ ] T055 (T056 de 009, T046 de 008) V1 de v8 (US1 de v8): las direcciones nuevas, con y sin sesión, actualizando cada pantalla y con Atrás y Adelante (CA6, CA12–CA16, SC-004 y SC-007 de v8). En v9, también `#/vehicles/{vehículo}/mileage`.
- [ ] T056 (T057 de 009, T047 de 008) V2 de v8 (US2 de v8): las direcciones viejas en una pestaña nueva, con y sin sesión. En el celular, CL12 de v8 con el Atrás de Android y el gesto de Atrás del iPhone. Las ventanas abiertas desde afuera se cierran con "Cancelar", la X y Escape (R9 de v8).
- [ ] T057 (T058 de 009, T048 de 008) V3 de v8: los enlaces de los emails, con los tres pedidos hechos con v10 y comparados en Mailpit con los de v7, más uno pedido con v7 y abierto con v10, según el reemplazo de [quickstart.md de 008](../008-mantenimiento-tecnico/quickstart.md#datos-de-prueba) (CA5, CA10, CA11, CL2, CL9, CL13 y SC-006 de v8).
- [ ] T058 (T059 de 009, T049 de 008) V5 de v8: la letra "Grande" real de Chrome, con "Mis vehículos" de Beto entre 700 y 1.400 px: 2 columnas desde 800 y 3 desde 1.280 (SC-002 de v8). También:
  - la letra normal desde 500 px;
  - el celular de 320 px con la letra al 200 %;
  - "Muy pequeña";
  - el zoom de 50 % a 200 % (CA3, CA4, CL4, CL5 y SC-003 de v8).
- [ ] T059 (T061 de 009, T052 de 008) V8 de v8, al hacer el primer commit de la rama de v10: el hook corre las tres búsquedas y el test de las rutas, y pasa. Junto con T108.
- [ ] T060 (T062 de 009, T053 de 008, T059 de 007) V1 de v7 (US1 de v7): la tarjeta de service en AB 123 CD y en AC 456 EF, en el celular y en la computadora; TalkBack y VoiceOver para el escenario 5; CL10 de v7 con el teclado y con el mouse.
- [ ] T061 (T063 de 009, T054 de 008, T060 de 007) V2 de v7 (US2 de v7): cada ícono en su lugar, en todas las pantallas, con los estados de la guía de v7 provocados (CL9, CL14 y CL16 de v7).
- [ ] T062 (T064 de 009, T055 de 008, T061 de 007) V3 de v7 (US3 de v7): el ojo, la X, el paginador y el botón de la cuenta, con "Slow 4G" para CL2, la tablet con mouse para CL3 y la letra al 200 % para CL11 de v7.
- [ ] T063 (T065 de 009, T056 de 008, T062 de 007) V4 de v7: solo con el teclado en la computadora, y solo con TalkBack y con VoiceOver (FR-004, FR-007 y SC-002 de v7).
- [ ] T064 (T066 de 009, T057 de 008, T063 de 007) V5 de v7: el modo de alto contraste real de Windows y el verificador de contraste (CA23, CL17 y SC-005 de v7).
- [ ] T065 (T067 de 009, T058 de 008, T064 de 007) V6 de v7: la letra en "Grande" y al 200 % en el celular de 320 px, y Chrome de escritorio a 320, 375, 800 y 1.280 px (CA4, CL5, CL11, CL15 y SC-006 de v7), junto con T058.
- [ ] T066 (T068 de 009, T059 de 008, T065 de 007) V7 de v7: "Slow 4G" real, la opción de reducir el movimiento del sistema y los tiempos de v2 a v6 en el celular de referencia (CA24, CL4 y SC-007 de v7).
- [ ] T067 (T069 de 009, T060 de 008, T066 de 007) V8 de v7: la libreta de AB 123 CD, igual que en v6 (CA5, FR-006 y SC-009 de v7), salvo la línea del kilometraje en la portada, que suma v9 (V5).
- [ ] T068 (T070 de 009, T061 de 008, T067 de 007, T069 de 006) V1 de v6 (US1): el menú en "Mis vehículos", en un vehículo y en "Mi perfil", en el celular y en la computadora, contando los Atrás, con "Offline" para CL27 y "reducir movimiento" para CL29 de v6.
- [ ] T069 (T071 de 009, T062 de 008, T068 de 007, T070 de 006) V2 de v6 (US2): "Mi perfil" y "Eliminar cuenta", con "Slow 4G" para CA11, dos cuentas para CA13 y una ventana privada para CL26 de v6.
- [ ] T070 (T072 de 009, T063 de 008, T069 de 007, T071 de 006) V3 de v6 (US3): cambiar la contraseña con Ana en dos dispositivos, con el bloqueo compartido, el enlace de recuperación y el cambio de email pedidos antes, y los dos "Guardar" casi a la vez (CL28 de v6).
- [ ] T071 (T073 de 009, T064 de 008, T070 de 007, T072 de 006) V4 de v6 (US4): cambiar el email con Ana, mirando cada email en Mailpit, con Beto y Carla para CA19, `sinconfirmar@mail.com` para CL12 y la sesión de Beto para CL15 de v6.
- [ ] T072 (T074 de 009, T066 de 008, T072 de 007, T074 de 006) V6 de v6: solo con el teclado en la computadora, y solo con TalkBack y con VoiceOver en los celulares (CA5, CA6 y SC-007 de v6), junto con T063.
- [ ] T073 (T075 de 009, T067 de 008, T073 de 007, T075 de 006) V7 de v6: el celular de 320 px con la letra al 200 % y Chrome de escritorio a 320, 375, 800 y 1.280 px, con el verificador de contraste (CL9, CL21, CL22, SC-008 y SC-009 de v6), junto con T065.
- [ ] T074 (T076 de 009, T068 de 008, T074 de 007, T076 de 006) V8 de v6: los tiempos en el celular de referencia con 4G (SC-001 y SC-003 de v6) y, en producción, el email en Gmail y en Outlook (SC-004 de v6), junto con T066.
- [ ] T075 (T077 de 009, T070 de 008, T076 de 007, T079 de 006, T079 de 005) V1 de v5 (US1): en el celular de referencia y en la computadora, con "Slow 4G" para el escenario 5 y el PDF para el 12.
- [ ] T076 (T078 de 009, T071 de 008, T077 de 007, T080 de 006, T080 de 005) V2 de v5 (US2): en el celular y en la computadora, mirando la pestaña Red de DevTools al escribir rápido.
- [ ] T077 (T079 de 009, T072 de 008, T078 de 007, T081 de 006, T081 de 005) V3 de v5 (US3): con Beto (20 vehículos) y Carla (12).
- [ ] T078 (T080 de 009, T073 de 008, T079 de 007, T082 de 006, T082 de 005) V4 de v5 (US4): con AB 123 CD, volviendo a dejar 37 services antes de cada escenario, y "Slow 4G" para el 9.
- [ ] T079 (T081 de 009, T074 de 008, T080 de 007, T083 de 006, T083 de 005) V5 de v5 (US5): con dos dispositivos reales, "Offline" y "No throttling".
- [ ] T080 (T082 de 009, T075 de 008, T081 de 007, T084 de 006, T084 de 005) V6 de v5: el paginador a 320, 375, 800 y 1.280 px y con la letra al 200 % en el celular, en una fila o con "Página X de Y" arriba de las flechas cuando no entra (F1 de v7), junto con T065; AF 999 AA y A 123 BCD (10.000 services) para CL11 de v5.
- [ ] T081 (T083 de 009, T076 de 008, T082 de 007, T085 de 006, T085 de 005) V7 de v5: teclado, TalkBack y VoiceOver en las dos listas, con las flechas "Página anterior" y "Página siguiente" en el celular.
- [ ] T082 (T084 de 009, T077 de 008, T083 de 007, T086 de 006, T086 de 005) V8 de v5: los tiempos en el celular de referencia (SC-001 y SC-004 de v5).
- [ ] T083 (T085 de 009, T079 de 008, T085 de 007, T088 de 006, T088 de 005) V10 de v5: lo que se busca no queda en registros (Docker, `activity_log` y, en producción, el proxy del servidor).
- [ ] T084 (T086 de 009, T080 de 008, T086 de 007, T089 de 006, T089 de 005) V11 de v5: actualizar con la ventana de editar abierta (CL13 de v5), también sin conexión y con el service eliminado desde la computadora.
- [ ] T085 (T087 de 009, T081 de 008, T087 de 007, T090 de 006, T090 de 005) V12 de v5: el campo Email con los gestores de contraseñas de Chrome y Safari del iPhone, el teclado del celular, y axe DevTools y Lighthouse en las tres pantallas. También "Email nuevo" de "Cambiar email" (`autocomplete="email"`): el gestor no completa el email actual.
- [ ] T086 (T088 de 009, T082 de 008, T088 de 007, T091 de 006, T091 de 005, T090 de 004) V1 de v4 en el celular de referencia y en el iPhone, con el teléfono en inglés (calendario, CL19, CL20 y "Slow 4G"). Desde v7, tocar el calendario del campo "Fecha" también abre el del dispositivo.
- [ ] T087 (T089 de 009, T083 de 008, T089 de 007, T092 de 006, T092 de 005, T091 de 004) V2 de v4 en el celular y en la computadora: Atrás de Android, el gesto de Atrás del iPhone, la confirmación como tarjeta centrada y todas las formas de cerrarla, también la X de las ventanas.
- [ ] T088 (T090 de 009, T084 de 008, T090 de 007, T093 de 006, T093 de 005, T092 de 004) V3 de v4 en el celular de referencia, con SC-001 de v4 en AD 100 AA.
- [ ] T089 (T091 de 009, T085 de 008, T091 de 007, T094 de 006, T094 de 005, T093 de 004) V4 de v4, con el PDF para CA28 de v4.
- [ ] T090 (T092 de 009, T086 de 008, T092 de 007, T095 de 006, T095 de 005, T094 de 004) V5 de v4.
- [ ] T091 (T093 de 009, T087 de 008, T093 de 007, T096 de 006, T096 de 005, T095 de 004) V6 de v4 en Chrome, Firefox y Safari de Mac, con la opción "Grande" real del navegador (también CA4 de v7). Desde v8, también los cortes de V5 de v8 en Safari, por el error viejo con `rem` en las consultas de medios ([research R2 de 008](../008-mantenimiento-tecnico/research.md#r2-cortes-de-pantalla-y-de-contenedor-en-rem-fr-001-fr-002-rn1-rn2)).
- [ ] T092 (T094 de 009, T088 de 008, T094 de 007, T097 de 006, T097 de 005, T096 de 004) V7 de v4 con el throttling real de DevTools ("Slow 4G" y "Offline"), "reducir el movimiento" del sistema y dos dispositivos reales.
- [ ] T093 (T095 de 009, T089 de 008, T095 de 007, T098 de 006, T098 de 005, T097 de 004) V8 de v4: las libretas con Acrobat Reader o `pdffonts`, en un celular y en una computadora sin las tipografías, y el tiempo en el celular de referencia (SC-009 de v4, con el chunk de la libreta que anota T033).
- [ ] T094 (T096 de 009, T090 de 008, T096 de 007, T099 de 006, T099 de 005, T098 de 004) V9 de v4 (a) con Lighthouse y (c) con el modo oscuro del dispositivo.
- [ ] T095 (T097 de 009, T091 de 008, T097 de 007, T100 de 006, T100 de 005, T099 de 004) V10 de v4 (b) TalkBack y VoiceOver, (c) el tamaño de texto real de Android y (d) los gestores de contraseñas (junto con T085).
- [ ] T096 (T098 de 009, T092 de 008, T098 de 007, T101 de 006, T101 de 005, T100 de 004) V11 de v4, el rendimiento en el celular de referencia (SC-002, SC-003, SC-008 y SC-010 de v4), junto con T082.
- [ ] T097 (T100 de 009, T095 de 008, T101 de 007, T104 de 006, T104 de 005, T103 de 004) V14 de v4, los criterios de v1–v3 que siguen vigentes, con las tablas de cambios de v4, v5, v6, v7, v8, v9 y v10.
- [ ] T098 (T101 de 009, T096 de 008, T102 de 007, T105 de 006, T105 de 005, T104 de 004, T077 de 003) V1–V8 de v3 y V1–V7 de v4, en el celular de referencia y en la computadora, con dos dispositivos reales y con "Slow 4G" y "Offline" reales.
- [ ] T099 (T102 de 009, T097 de 008, T103 de 007, T106 de 006, T106 de 005, T105 de 004, T078 de 003) las libretas de 0, 1, 3 y 100 services (T167 de v2 y T096 de v1), más V8 de v4.
- [ ] T100 (T103 de 009, T098 de 008, T104 de 007, T107 de 006, T107 de 005, T106 de 004, T079 de 003) V9 de v2 en producción (T168 de v2), con los encabezados de `/api/vehicles/<id>`, más V13 de v4. En v9, también los de `PUT /api/vehicles/<id>/mileage`.
- [ ] T101 (T104 de 009, T099 de 008, T105 de 007, T108 de 006, T108 de 005, T107 de 004, T080 de 003) V10 de v2 con el SMTP real, en Gmail y en Outlook (T169 de v2). Un enlace usado muestra "Este enlace ya no sirve", con el eslabón cortado. Junto con SC-004 de v6 de T074. Desde v8, también un enlace enviado antes de publicar v8 y abierto después (RN5 de v8).
- [ ] T102 (T105 de 009, T100 de 008, T106 de 007, T109 de 006, T109 de 005, T108 de 004, T081 de 003) V11 de v2 con la tabla de v3 (T170 de v2 y T098 de v1), más V11 de v4.
- [ ] T103 (T106 de 009, T102 de 008, T108 de 007, T111 de 006, T111 de 005, T110 de 004, T083 de 003) V13 de v2 en producción con `BACKUP_ENABLED=true`, y V12 de v3 (T172 de v2). La copia incluye `email_changes` y, desde v9, el kilometraje de cada vehículo.
- [ ] T104 (T107 de 009, T103 de 008, T109 de 007, T112 de 006, T112 de 005, T111 de 004, T084 de 003) V14 de v2 con Uptime Kuma (T173 de v2).
- [ ] T105 (T109 de 009, T105 de 008, T111 de 007, T114 de 006, T114 de 005, T113 de 004, T086 de 003) V16 de v2 sobre las pantallas de v10 (T175 de v2 y T099 de v1), más V9 y V10 de v4, con la comprobación de T178 de v2 en el celular, Safari y Firefox.
- [ ] T106 (T110 de 009, T106 de 008, T112 de 007, T115 de 006, T115 de 005, T114 de 004, T087 de 003) V17 de v2, con una libreta de cada vehículo (T176 de v2 y T100 de v1), más V8 de v4.
- [ ] T107 (T111 de 009, T107 de 008, T113 de 007, T116 de 006, T116 de 005, T115 de 004, T088 de 003) la revisión de la línea de FR-011 de v2 por alguien que sepa de la ley 25.326, antes de publicar (T177 de v2). Si cambia el texto, se cambia primero en la spec.
- [ ] T108 (T112 de 009, T108 de 008, T114 de 007, T117 de 006, T117 de 005, T116 de 004, T089 de 003) la comprobación de T004 de v2 al commitear. Un archivo mal formateado en `client/` y otro en `server/` se corrigen en el pre-commit. Junto con T059.
- [ ] T109 (T113 de 009, T109 de 008, T115 de 007, T118 de 006, T118 de 005) Los 48 px de alto con pantalla táctil en el celular real (Fase 17 de v4):
  - "Anterior" y "Siguiente" desde 640 px;
  - el botón de la cuenta y las opciones del menú, junto con los botones de v4 (CA18 de v4, RN2 y RN3 de v6);
  - los 48 × 48 px del lápiz, el tacho, el ojo, la X y las flechas del paginador (RN3 de v7);
  - desde v9, "Actualizar kilometraje" y los botones de su ventana;
  - desde v10, "Más acciones" y las dos opciones de su menú (RN1 y RN3 de v10).
- [ ] T110 (T114 de 009, T110 de 008, T116 de 007, T119 de 006, T136 de 005) Escenarios 4 y 9 de V1 de v5 (con F5 y con la dirección copiada en otra pestaña, también con 2019 elegido y con "aceite" escrito), el 9 de V3 de v5 y V11 de v5, en el celular y en la computadora. Desde v8, la dirección copiada lleva `?page` y `?year`.
- [ ] T111 (T115 de 009, T111 de 008, T117 de 007, T120 de 006) La letra grande en el celular real, Android y iPhone (recorrido de T077 de 005):
  - el encabezado con el botón de la cuenta en la segunda fila, el menú, "Mi perfil" y sus ventanas, y las tarjetas, los botones y los campos de T138 de 005;
  - que Safari parta con guion (`-webkit-hyphens`) aunque no tenga `hyphenate-limit-chars`;
  - desde v7, que los íconos crezcan con el texto y que el ojo pase debajo del campo angosto (CL5 y CL15 de v7). El paginador sigue en una fila, o con "Página X de Y" arriba al 200 % (F1 de v7);
  - desde v9, la tarjeta del kilometraje y su ventana (CL11);
  - desde v10, la barra y el menú "Más acciones" (CL3 y CL13 de v10).
- [ ] T112 (T116 de 009, T112 de 008, T121 de 007) La flecha del filtro por año con la lista abierta ([research R20 de 007](../007-iconos/research.md)):
  - en Chrome y Edge, que reconocen `:open`, apunta hacia arriba;
  - en Firefox y Safari, sin `:open`, queda hacia abajo;
  - también en el celular real, Android y iPhone.

### Mantenimiento

- [ ] T113 Actualizar CLAUDE.md con las decisiones de diseño y convenciones nuevas de esta feature, una línea por decisión, con referencia a la spec (p. ej. '[003] …'). No agregar entradas por agregar: solo información transversal y relevante para futuras features. Candidatas (del plan, con lo que decidió esta lista):
  - `[010]` Los menús (`AccountMenu` y `VehicleMenu`) comparten la lógica de `useMenuButton` (historial, toque afuera, teclado y foco) y el aspecto de `Menu` (`--menu-*`). Una opción se elige con `chooseItem`: foco en el botón, `closeAndRelease()` y después la acción. `placeMenu` abre el menú arriba si no entra debajo.
  - `[010]` Una barra cuyo orden cambia con el ancho arma el DOM en el orden en que se ve (`useMediaQuery` con `DESKTOP_QUERY`), sin `order` de CSS ni `tabindex`. Lo que tiene estado, como un menú, queda en el mismo padre con la misma `key` en todos los anchos, así React no lo crea otra vez. Un texto corto del celular va en un `span` con `aria-hidden` y el completo en `visually-hidden`, también en `pendingLabel`.
  - La línea `[006]` del menú de la cuenta pasa a nombrar `useMenuButton`, y la `[007]` de los botones con solo un ícono pasa a siete, con "Más acciones", cuyo globo dice menos que su nombre.
  - La línea `[007]` de `useMediaQuery`, si conviene sumar `DESKTOP_QUERY`.
  - La línea `[002]` de N+1: el resultado de T036.

  En ese mismo paso, actualizar `specs/README.md`:
  - la fila de 010 (número, nombre, qué aporta, estado y rama), con lo que pase a la próxima spec;
  - las filas de 004, 006, 007 y 009 si cambia su estado;
  - las notas `004 -> 010`, `006 -> 010`, `007 -> 010` y `009 -> 010`, con lo que haya cambiado al implementar (por ejemplo, `chooseItem` y "Más acciones" siempre en la primera fila);
  - el fuera de alcance acumulado.

---

## Dependencies & Execution Order

### Dependencias entre fases

- **Fase 1 (Setup)**: T001 va primero. Si falla, se para y se avisa al dueño. T002 ya está hecha.
- **Fase 2 (Foundational)**: depende de la Fase 1 y bloquea todo lo demás.
  - T003, T005, T006, T008 y T010 no dependen de nada.
  - T004 depende de T003; T007, de T006; T009, de T008; y T011, de T010.
  - T012 no depende de las otras. T013 depende de T011 y T012.
- **Fase 3 (US1)**: depende de la Fase 2.
  - Los tests T014, T015 y T016, en paralelo.
  - T017 después de T014, y T018 después de T015; los dos en paralelo.
  - T019 después de T017, T018 y T016.
- **Fase 4 (US2)**: depende de la Fase 2 y de US1 (la barra de T018 y la pantalla de T019).
  - Los tests T020–T024, en paralelo. T021 comparte archivo con T015, y T022 con T016, que ya están hechos.
  - T025 después de T020; T026 después de T025 y T021; T027 después de T026, con T022, T023 y T024.
- **Fase 5 (US3)**: depende de US2 (T027). T028 y T029, en paralelo.
- **Fase 6 (US4)**: depende de US2. T030 y T031 en paralelo; T032 después de T027.
- **Fase 7 (Polish y cierre)**: depende de todas. T037 va después de T032. T113 es la última tarea de la lista.

### Dependencias entre historias

- **US1 (P1)**: después de la Fase 2. No depende de otras historias.
- **US2 (P1)**: suma "Más acciones" a la barra de US1 y saca el pie de la pantalla.
- **US3 (P2)**: verifica la barra sin services de US1 con el menú de US2.
- **US4 (P3)**: verifica el orden del foco con la barra completa (US1 y US2), y la medición necesita las dos.

### Dentro de cada fase

- Los tests primero, y tienen que fallar antes de implementar, salvo los de verificación de "Decisiones de esta lista".
- Client: constantes y tipos → helpers → hooks → componentes → pantallas.
- Al final de cada fase: lint, type-check y tests del client, y la app se puede usar en el navegador.

### Parallel Opportunities

- Fase 2: T003, T005, T006, T008, T010 y T012 a la vez.
- Fase 3: los tests T014–T016; después, T017 y T018.
- Fase 4: los tests T020–T024, que tocan archivos distintos.
- Fases 5 y 6: T028, T029, T030 y T031 tocan tres archivos. T028 y T030 comparten `VehiclePage.test.tsx`, y T029 y T031 comparten `GuanteraRouter.test.tsx`: cada par va uno después del otro.
- Fase 7: T033, T034 y T035; las verificaciones manuales, en el orden que le sirva al dueño.

---

## Parallel Example: Foundational

```bash
Task: "T003 Textos de v10 en client/__tests__/constants/texts.test.ts"
Task: "T005 DESKTOP_QUERY y MENU_VIEWPORT_MARGIN_REM en client/src/constants/vars.ts"
Task: "T006 pendingLabel como nodo en client/__tests__/components/Action.test.tsx"
Task: "T008 client/__tests__/helpers/placeMenu.test.ts"
Task: "T010 client/__tests__/components/Menu.test.tsx"
Task: "T012 useMenuButton en client/src/hooks/useMenuButton.tsx y useAccountMenu sobre él"
```

## Parallel Example: User Story 1

```bash
# Tests:
Task: "T014 client/__tests__/components/MileageCard.test.tsx sin botón"
Task: "T015 client/__tests__/components/VehicleActions.test.tsx"
Task: "T016 La barra en client/__tests__/pages/VehiclePage.test.tsx"

# Implementación:
Task: "T017 MileageCard sin botón"
Task: "T018 client/src/components/VehicleActions/"
```

## Parallel Example: User Story 2

```bash
Task: "T020 client/__tests__/components/VehicleMenu.test.tsx"
Task: "T021 Más acciones en client/__tests__/components/VehicleActions.test.tsx"
Task: "T022 El menú en client/__tests__/pages/VehiclePage.test.tsx"
Task: "T023 El foco en client/__tests__/pages/EditPlatePage.test.tsx"
Task: "T024 chooseVehicleAction en GuanteraRouter.test.tsx y MyVehiclesPage.test.tsx"
```

## Parallel Example: User Story 3 y User Story 4

```bash
Task: "T028 Sin services en client/__tests__/pages/VehiclePage.test.tsx"
Task: "T029 Un vehículo vacío en client/__tests__/router/GuanteraRouter.test.tsx"
# Después de esas dos, en los mismos archivos:
Task: "T030 Teclado y lector en client/__tests__/pages/VehiclePage.test.tsx"
Task: "T031 Dos menús y dos dispositivos en client/__tests__/router/GuanteraRouter.test.tsx"
```

---

## Implementation Strategy

### MVP primero (US1)

1. Fase 1: Setup.
2. Fase 2: Foundational (los textos, `placeMenu`, `Menu`, `useMenuButton` y el menú de la cuenta sobre ellos, sin cambios visibles).
3. Fase 3: US1 (la barra con tres botones y la tarjeta sin botón).
4. **Parar y validar**: V1 y V2 de quickstart.md en el navegador, sin "Más acciones".

No se publica sin US2: el objetivo de v10 es que no quede ninguna acción al final de la pantalla (FR-002, SC-002), y sin el menú "Corregir patente" y "Eliminar vehículo" seguirían ahí.

### Entrega incremental

1. Setup + Foundational → la base, con el menú de la cuenta sobre `useMenuButton` y `Menu`.
2. US1 → la barra con tres botones (MVP).
3. US2 → "Más acciones" y el final de la pantalla sin acciones.
4. US3 → el vehículo sin services, verificado.
5. US4 → teclado, lector, dos menús, dos dispositivos y la medición en Chrome.
6. Polish y cierre → controles, recorrido del agente, verificaciones del dueño y mantenimiento.

### Con más de una persona

1. Juntas: Setup y Foundational. Una persona puede hacer `placeMenu` y `Menu` mientras otra hace `useMenuButton`.
2. Después:
   - una persona hace US1 (la barra y la pantalla);
   - otra hace `VehicleMenu` y sus tests (T020, T025), que solo dependen de la Fase 2.
3. Se juntan en T026 y T027, y siguen con US3 y US4.
4. El cierre, al final.

---

## Notes

- [P] = otros archivos y sin dependencias pendientes.
- [Story] relaciona cada tarea con su user story de spec.md.
- Cada historia se puede completar y probar por separado.
- Los tests fallan antes de implementar, y cada bug lleva su test que falla antes de corregirlo.
- El dueño commitea a mano; ninguna tarea commitea.
- Parar en cualquier checkpoint para validar la historia por separado.
