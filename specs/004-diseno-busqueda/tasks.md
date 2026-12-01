---
description: "Lista de tareas para implementar Guantera v4 — Diseño, búsqueda y último service"
---

# Tasks: Guantera v4 — Diseño, búsqueda y último service

**Input**: documentos de diseño en `specs/004-diseno-busqueda/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/api.md](./contracts/api.md), [contracts/ui.md](./contracts/ui.md), [quickstart.md](./quickstart.md). Contrato de la libreta: [libreta-pdf.md de v1](../001-libreta-services/contracts/libreta-pdf.md), que el plan ya actualizó. Base: [tasks.md de v3](../003-varios-vehiculos/tasks.md).

**Tests**: se incluyen. El plan los pide (research R20):

- client: Jest, Testing Library y jest-axe, con un `matchMedia` de prueba y la libreta con las tipografías reales;
- server: Jest contra PostgreSQL real, con `lastRecord`, sus desempates y la misma cantidad de consultas;
- el chequeo nuevo de k6 y una cobertura de 70 % o más en los dos paquetes.

En cada fase, los tests van primero y tienen que fallar antes de implementar, salvo los de verificación que marca la sección siguiente. El bug de T076 de v3 lleva su test, que falla antes de corregirlo (CLAUDE.md).

**Organización**: las tareas están agrupadas por user story, así cada historia se puede implementar y probar por separado.

## Formato: `[ID] [P?] [Story] Descripción`

- **[P]**: se puede hacer en paralelo, porque toca otros archivos y no depende de tareas sin terminar.
- **[Story]**: la user story de la tarea (US1 a US8, como en spec.md).
- Cada tarea dice la ruta exacta de sus archivos, desde la raíz del repo.

## Decisiones de esta lista

- **Las fases siguen las del plan.**
  - La Fase 2 tiene la base visual y la API (fases 1 y 2 del plan).
  - La Fase 3 tiene los componentes (fase 3 del plan). También bloquea a las historias, así que no lleva etiqueta de historia.
  - Las fases 4 a 10 son las historias, en el orden del plan: US1 + US2, US3, US4, US5, US6, US7 y US8. El plan junta US4 y US5 en una fase; acá van en dos, porque no comparten nada.
- **US1 y US2 van en la misma fase** (Fase 4), como en el plan. Comparten el marco con sesión, las ventanas, las rutas y las dos pantallas, y juntas son el producto mínimo de v4. Cada tarea conserva su etiqueta [US1] o [US2].
- **Primero el celular.** Las fases 3 a 7 dibujan la disposición de celular (menos de 40em). La Fase 8 (US6) suma los cortes de 40em y 64em en cada `.css`. Lo que no depende del ancho (colores, tipografías, foco y alturas de 2,75 rem) está desde las fases 2 y 3.
- **Avisos y mensajes fijos.** `NoticeContext` está desde la Fase 2.
  - En la Fase 4, cada ventana y cada confirmación ya llama a `showToast` o a `showAlert`. Cerrar las ventanas con `goBack` (research R9) obliga a sacar los mensajes del estado de la dirección, y US1 (escenario 8) y US2 piden los avisos de sus acciones.
  - La Fase 9 (US7) suma el resto: el mensaje fijo que se borra con la próxima acción, las tarjetas grises, los estados de error y no encontrado, FR-007 y el reemplazo de un aviso por otro entre pantallas (CL10).
- **Textos.** La Fase 2 agrega todas las claves de "Se agregan" de contracts/ui.md y cambia las de "Cambian". Cada clave de "Se sacan" se borra en la fase en que desaparece su último uso. Entre la Fase 2 y la Fase 4, el botón Volver dice "Mis vehículos", todavía sin la flecha.
- **Tests de verificación.** Algunos tests comprueban algo que ya hizo una fase anterior, y pueden pasar de entrada:
  - los textos de las confirmaciones de T043, que ya pone T033;
  - las partes de "Mis vehículos" y del Provider de T065, que ya hacen T015 y T037;
  - T068, que ya cubre T026;
  - el reemplazo de avisos de T074, que ya hace la Fase 4.

  Si alguno falla, es un bug: se corrige con ese test, que falló antes (CLAUDE.md).

- **La app se puede usar en el navegador al final de cada fase** (plan). `lastRecord` llega desde la Fase 2, y el client lo ignora hasta que lo usa `VehicleCard` en la Fase 3.
- **Ajustes de diseño encontrados al armar las tareas** (no cambian la spec; después de `/speckit-analyze` ya están en plan.md, research.md, data-model.md y contracts/ui.md):
  - `client/src/hooks/useNoticeContext.tsx`, como `useGuanteraContext`, con sus tipos `NoticeContext`, `UseNoticeContext` y `NoticeProviderProps`. Con este, los hooks nuevos son tres.
  - El Provider de avisos borra el mensaje fijo cuando la dirección cambia a una distinta de `alert.path` (data-model.md, research R10). Así un mensaje que se deja para la pantalla de abajo sobrevive al cierre de la ventana.
  - `useConfirmHistory` devuelve `release()`, que `ConfirmDialog` pasa a `onConfirm`: la pantalla lo espera antes de seguir (research R8).
  - Desde 40em, "Agregar service" y "Descargar libreta" van con el ancho de su texto, uno al lado del otro y alineados a la izquierda. La spec no lo fijaba; lo decidió el dueño y está en "Lo que la spec no fija" de contracts/ui.md.
  - `client/src/helpers/toIsoDate.ts` pasa DD/MM/AAAA a `AAAA-MM-DD` para el valor del `<input type="date">` de `DateField`. No valida: eso lo sigue haciendo `validateServiceRecordForm`.
  - Clase `.screen` en `client/src/styles/global.css` para el contenido de las pantallas con sesión (márgenes, ancho máximo y 32 px desde el encabezado), porque `router/` no tiene `.css`.
  - `client/src/components/VehicleScreenSkeleton/`: el esqueleto de la pantalla del vehículo ("← Mis vehículos", la patente o un bloque gris, y las tarjetas grises), que dibujan `AccountRoute` y `VehicleRoute`.
  - `client/tsconfig.test.json` suma `vite/client` a `types`, así ts-jest conoce `*?inline`. Además, `client/jest.config.js` lleva un `moduleNameMapper` y un `transform` para las `.ttf?inline`.
  - El `matchMedia` de prueba no es un `jest.fn`, porque `resetMocks: true` le borraría la implementación antes de cada test.
  - `useArrivalNotice` queda sin uso después de la Fase 4: "Mis vehículos" y la pantalla del vehículo eran sus únicos usos, y las pantallas sin sesión leen `location.state` directo desde v2. Se borra.
  - Los colores y las medidas de la chapa de la libreta van como datos en `client/src/constants/vars.ts`.

## Reglas que valen para todas las tareas

Siguen todas las [reglas de la lista de v3](../003-varios-vehiculos/tasks.md#reglas-que-valen-para-todas-las-tareas): paquetes, Node 22 en `client/` y 24 en `server/`, fin de línea LF, sin comentarios, sin secretos, textos de `texts.ts`, convenciones del client y del server, SQL con cantidad fija de sentencias, nunca insertar en `vehicles` sin subir `accounts.vehicle_count`, archivos movidos sin Git y commits del dueño. Lo que suma v4:

- **CSS**:
  - los colores de RN1, las distancias de RN4 y la duración de RN11 se escriben siempre con las variables de `client/src/styles/global.css`, nunca sueltos;
  - todo va en `rem`; los cortes de RN3 son `@media (min-width: 40em)` y `@media (min-width: 64em)`, escritos literales porque `@media` no acepta variables;
  - toda `transition` y toda `animation` duran `var(--duration)`;
  - entre un campo y el siguiente van `--space-3` (RN4), con `display: grid` y `gap` en el `<form>`;
  - los números de los services, del contador y de las tarjetas usan `font-variant-numeric: tabular-nums`;
  - sin comentarios, también en `fonts.css`.
- **Íconos**: solo de `lucide-react`, importados por nombre, con `aria-hidden` y `strokeWidth={1.75}`. El tamaño va por CSS: 1,25 rem en botones, campos y tarjetas, y 2 rem en los estados (RN9). Solo en los lugares de RN5.
- **Botones y enlaces**:
  - cada `Action` lleva su `variant` según la tabla de RN5;
  - lo que navega a otra pantalla es un `<Link>` de React Router con las clases de `Action` (`action action--text`, `action action--primary`);
  - como máximo hay un botón principal por pantalla o ventana;
  - nunca hay un botón que sea solo un ícono.
- **Ids de los botones que abren ventanas** (research R7, para devolver el foco):
  - `add-vehicle` y `empty-add-vehicle` ("Agregar vehículo" de arriba y del estado sin vehículos);
  - `delete-account`;
  - `add-record` y `empty-add-record`;
  - `edit-plate`;
  - `service-record-<id>-edit`.
- **Tests del client**:
  - jest-axe en cada componente nuevo o que cambia, y en cada pantalla, ventana, confirmación y estado;
  - la forma de `DateField` se elige con `setCoarsePointer` de `client/__tests__/__mocks__/matchMedia.mock.ts`;
  - las ventanas se prueban también abriendo su dirección con `renderApp`;
  - los avisos, con timers falsos;
  - los nombres de los tests siguen en inglés (`"should …"`).
- **Tests del server**: como en v3, contra PostgreSQL real, con `beforeEach(resetDatabase)` y nombres en español. Las consultas se cuentan con `countQueries()`.
- **Formato**: antes de dar por terminada una tarea, `npm run lint` tiene que pasar en el paquete que tocó.
- **Commits**: el dueño commitea a mano. Ninguna tarea commitea.

---

## Fase 1: Setup (infraestructura compartida)

**Propósito**: confirmar que la rama parte de un estado sano, y sumar las dos dependencias y las tipografías recortadas (plan, Technical Context).

- [x] T001 Comprobar el punto de partida en la rama `004-diseno-busqueda`, antes de cambiar nada: `npm run lint`, `npm run type-check` y `npm test` en `client/` (Node 22) y en `server/` (Node 24, con Docker corriendo). Si algo falla antes de empezar, se avisa al dueño y no se arregla dentro de esta lista sin que lo decida.
- [x] T002 Sumar las dependencias del client (research R3 y R4), dentro de `client/`: `npm install @pdf-lib/fontkit@1.1.1 lucide-react`.
  - Quedan en `dependencies` de `client/package.json`: `@pdf-lib/fontkit` con la versión exacta, como `pdf-lib`, y `lucide-react` con la última versión.
  - `npm test` sigue en verde.
  - Si Jest no puede importar alguna de las dos, se resuelve en `client/jest.config.js`, no con un mock.
- [x] T003 [P] Tipografías recortadas en `client/src/assets/fonts/` (research R2 y R3, data-model.md "Archivos de tipografías"):
  1. Bajar los originales en una carpeta temporal fuera del repo, con `fonttools` y `brotli` instalados ahí. Los originales no entran al repo.
     - Inter 4 estática, de rsms/inter: Regular, SemiBold y Bold.
     - Newsreader, de Production Type en Google Fonts: SemiBold y Bold, de las instancias estáticas del tamaño óptico de texto.
  2. Recortar cada corte con el comando `pyftsubset` de research R2, con los mismos `--unicodes`, `--layout-features="kern,tnum"`, `--no-hinting` y `--name-IDs="*"`:
     - con `--flavor=woff2`: `inter-400.woff2`, `inter-600.woff2`, `inter-700.woff2`, `newsreader-600.woff2` y `newsreader-700.woff2`;
     - sin `--flavor`: `inter-400.ttf`, `inter-700.ttf`, `newsreader-600.ttf` y `newsreader-700.ttf`.
  3. Copiar sin cambios la licencia SIL OFL 1.1 de cada familia, como `OFL-Inter.txt` y `OFL-Newsreader.txt`.
  4. Comprobar con fontTools (`TTFont(…).getBestCmap()`) que los nueve archivos tienen "←" (U+2190), "€" (U+20AC) y "ñ" (U+00F1). Anotar el peso de cada archivo, que se usa en T084.

---

## Fase 2: Foundational (requisitos que bloquean todo)

**Propósito**: la base visual de RN1–RN4 y RN11, las tipografías en la web, la CSP, los tipos, los textos, `NoticeContext` y los huecos de jsdom (fase 1 del plan), y `lastRecord` en `GET /api/me` (fase 2 del plan).

**⚠️ CRITICAL**: ninguna historia puede empezar hasta terminar esta fase.

### Client: base visual

- [x] T004 Reescribir `client/src/styles/global.css` con la base de research R1 (RN1–RN4, RN11, CL26).
  - **Variables en `:root`**:
    - color: `--color-paper` #FAF7F2, `--color-surface` #FFFFFF, `--color-ink` #1C1B19, `--color-ink-muted` #6B655C, `--color-accent` #1F4D3A, `--color-accent-strong` #163828, `--color-danger` #B3261E, `--color-danger-strong` #8C1D18, `--color-line` #E4DED3, `--color-line-strong` #8A8276, `--color-secondary-hover` #F2EEE6, `--color-skeleton` #ECE7DD y `--color-backdrop` `rgb(28 27 25 / 40%)`;
    - espacio: `--space-1` a `--space-6`, de 0.25, 0.5, 1, 1.5, 2 y 3 rem;
    - tipografía: `--font-sans: "Inter", system-ui, sans-serif`, `--font-serif: "Newsreader", Georgia, serif`, y los tamaños de RN2: `--font-size-sm` 0.875rem, `--font-size-md` 1rem, `--font-size-lg` 1.125rem y `--font-size-xl` 1.5rem;
    - forma: `--radius-control` 0.5rem, `--radius-card` 0.75rem y `--control-height` 2.75rem;
    - movimiento: `--duration: 150ms`.
  - **Modo claro y movimiento**: `color-scheme: light` en `:root`, y `@media (prefers-reduced-motion: reduce) { :root { --duration: 0ms; } }` (R16, CA8).
  - **Raíz y texto**: `html { font-size: 100% }` (RN2, aclaración del dueño). `body` con `--font-sans`, `--font-size-md` y `--color-ink` sobre `--color-paper`. `h1` y `h2` con `--font-serif` y `font-weight: 600`; `h1` en `--font-size-xl` y `h2` en `--font-size-lg` (RN2: títulos de pantalla de 24 px y de ventana, confirmación y estado de 18 px, en Semibold).
  - **Foco**: `:focus-visible { outline: 0.125rem solid var(--color-accent); outline-offset: 0.125rem }` para todo, también los campos: se saca el `outline-offset` negativo de v3. Sigue `[tabindex="-1"]:focus { outline: none }`.
  - **Enlaces**: en `--color-accent` y subrayados (RN1).
  - **Ventanas**: `body:has(dialog[open]) { overflow: hidden }` (R7).
  - **Lo que sigue de v3**: el reset (`*, *::before, *::after` sin margen ni relleno y con `box-sizing: border-box`); `body` con `min-height: 100vh` y `line-height: 1.5`; `img`, `picture`, `video`, `canvas` y `svg` como bloque con `max-width: 100%`; `font: inherit` en `input`, `button`, `textarea` y `select`; las listas sin viñetas; `overflow-wrap: anywhere` en `h1`, `p`, `dd` y `label`; y los enlaces con `display: inline-flex`, `align-items: center` y `min-height: 2.75rem` (los 44 px de RN5 y SC-006).
  - **Clases**: `.visually-hidden` como en v3, y `.screen` para el contenido de las pantallas con sesión. En el celular, `.screen` tiene márgenes de `--space-3` a los costados y `--space-5` arriba, desde el encabezado.
  - La regla de `main` de v3 queda hasta T075, para las pantallas que todavía la usan.
- [x] T005 Pasar los `.css` de `client/src/components/` y `client/src/pages/` a las variables nuevas, sin cambiar todavía su disposición. Depende de T004.
  - **Colores**: `--color-background` → `--color-surface`, `--color-text` → `--color-ink`, `--color-text-muted` → `--color-ink-muted`, `--color-primary` → `--color-accent`, `--color-on-primary` → `--color-surface`, `--color-border` → `--color-line-strong`, `--color-error` → `--color-danger` y `--color-focus` → `--color-accent`.
  - **Tipografía y espacio**: `--font-family-primary` → `--font-sans`, y `--spacing-xs`, `-sm`, `-md`, `-lg` y `-xl` → `--space-1` a `--space-5`. `--font-size-sm`, `-lg` y `-xl` conservan el nombre, con los tamaños de RN2.
  - **Comprobación**: al terminar, `grep -rnE "var\(--(color-(background|text|primary|on-primary|border|error|focus)|spacing-|font-family)" client/src` no encuentra nada.
- [x] T006 [P] Tipografías en la web (research R2, FR-021). Depende de T003.
  - Crear `client/src/styles/fonts.css` con cinco `@font-face`: `"Inter"` en 400, 600 y 700, y `"Newsreader"` en 600 y 700.
  - Cada uno con `font-style: normal`, `font-display: swap` y `src: url("../assets/fonts/<archivo>.woff2") format("woff2")`. Sin precarga.
  - Importarlo en `client/src/index.css`, antes de `global.css`.
- [x] T007 [P] Modo claro y CSP:
  - `client/index.html`: `<meta name="color-scheme" content="light" />` (CL26);
  - `client/nginx.conf`: `font-src 'none'` pasa a `font-src 'self'` en los tres `Content-Security-Policy`. El resto de la política no cambia (FR-021, R2).

### Client: pruebas, tipos y textos

- [x] T008 [P] Huecos de jsdom para v4 (research R20). Depende de T003.
  - **`matchMedia`**: crear `client/__tests__/__mocks__/matchMedia.mock.ts`.
    - Exporta `setCoarsePointer(coarse: boolean)`.
    - Instala `window.matchMedia` como una función común, no un `jest.fn` (ver Decisiones). Con `(pointer: coarse)` devuelve el valor elegido; con cualquier otra consulta, `false`. Guarda los `addEventListener("change", …)` y les avisa cuando cambia el valor.
    - `client/__tests__/jest.setup.ts` lo instala y vuelve a "mouse" (`setCoarsePointer(false)`) antes de cada test.
  - **Las `.ttf?inline`**:
    - en `client/jest.config.js`, un `moduleNameMapper` de `^@/assets/fonts/(.+\.ttf)\?inline$` a `<rootDir>/src/assets/fonts/$1`;
    - un `transform` para `\.ttf$` con `client/__tests__/__mocks__/fontTransform.js`, que devuelve `module.exports = "data:font/ttf;base64,…"` con el contenido del archivo, como lo da Vite;
    - `client/tsconfig.test.json` suma `"vite/client"` a `types`.
  - **Test**: crear `client/__tests__/assets/fonts.test.ts` con un test que importa `@/assets/fonts/inter-400.ttf?inline` y espera un texto que empieza con `data:font/ttf;base64,`. T080 lo completa.
- [x] T009 [P] Tipos del client (data-model.md, contracts/ui.md "Estado"):
  - `client/src/types/app.ts`:
    - `LastRecord { date: string; km: number }`;
    - `VehicleSummary` suma `lastRecord: LastRecord | null`;
    - `ToastKey`: `"vehicleAdded" | "plateUpdated" | "vehicleDeleted" | "recordSaved" | "recordUpdated" | "recordDeleted"`;
    - `AlertKey`: `"vehicleDeletedElsewhere" | "vehicleLimitReached" | "serviceDeletedElsewhere"`;
    - `NoticeKey` no cambia todavía: se reduce en T054.
  - `client/src/types/contexts.ts`: la interfaz `NoticeContext`, con `toast: { key: ToastKey; id: number } | null`, `showToast: (key: ToastKey) => void`, `alert: { key: AlertKey; path: string } | null`, `showAlert: (key: AlertKey, path: string) => void` y `clearAlert: () => void`.
  - `client/src/types/hooks.ts`: `UseNoticeContext = NoticeContext`.
  - `client/src/types/props.ts`: `NoticeProviderProps { children: React.ReactNode }`.
  - `client/__tests__/__mocks__/vehicle.mock.ts`: `createMockVehicleSummary` y las listas suman `lastRecord`. Es `null` sin services y, con services, `{ date: "2026-03-15", km: 45000 }` o el que se le pase como parámetro opcional. Cualquier test que arme un `VehicleSummary` a mano también lo suma.
- [x] T010 [P] Tests de los textos en `client/__tests__/constants/texts.test.ts` (contracts/ui.md "Textos", R17). Fallan antes de T011.
  - Cada clave de la tabla "Se agregan", con su texto exacto. Las funciones, con estos ejemplos:
    - `filterCount("2", "12")` → "Mostrando 2 de 12 services";
    - `lastRecord("15/03/2026", "45.000 km")` → "Último: 15/03/2026 · 45.000 km";
    - `deleteRecordText("15/03/2026", "45.000 km")` → "15/03/2026 · 45.000 km. No se puede deshacer.";
    - `deleteVehicleTitle("AB 123 CD")` → "¿Eliminar AB 123 CD?";
    - `deleteVehicleRecords("1.000")` → "También se borran sus 1.000 services. No se puede deshacer. Si querés una copia, descargá la libreta antes.".
  - Los valores nuevos de la tabla "Cambian".
- [x] T011 Actualizar `client/src/constants/texts.ts`. Depende de T010.
  - Agregar tal cual las claves de "Se agregan" de contracts/ui.md. Las funciones reciben `string`, como `vehicleRecordCount`.
  - Cambiar `building`, `creatingAccount`, `addRecord`, `formTitleNew`, `backToMyVehicles` ("Mis vehículos") y `deleteAccountTitle`.
  - Las claves de "Se sacan" quedan hasta que se borra su último uso (T033, T049, T053 y T076).
  - Los tests de pantallas que escriben literales "Cargar service", "Armando la libreta…" o "Creando la cuenta…" pasan a los textos nuevos.

### Client: avisos y mensajes fijos

- [x] T012 [P] Tests del contexto de avisos (research R10, data-model.md "Avisos y mensajes fijos", RN10, CL10), con timers falsos y un `MemoryRouter`. Fallan antes de T013.
  - **Avisos**, en `client/__tests__/contexts/NoticeProvider.test.tsx`:
    - `showToast("recordSaved")` deja `toast` con esa clave;
    - otro `showToast` lo reemplaza y cambia el `id` (CL10), también con la misma clave;
    - el aviso se borra solo a los 3.000 ms del último `showToast`: si llega uno nuevo a los 2.000 ms, se ve hasta los 5.000.
  - **Mensajes fijos**, en el mismo archivo:
    - `showAlert("serviceDeletedElsewhere", "/vehiculos/1")` deja `alert`, y `clearAlert()` lo borra;
    - si se llama desde otra dirección, el mensaje se mantiene hasta que la dirección cambia: si pasa a `/vehiculos/1`, queda, y si pasa a cualquier otra, se borra.
  - **Hook**, en `client/__tests__/hooks/useNoticeContext.test.tsx`: `useNoticeContext` fuera del Provider lanza un error, como `useGuanteraContext`.
- [x] T013 Crear el contexto de avisos. Depende de T009 y T012.
  - `client/src/contexts/NoticeContext/NoticeContext.tsx`, con el `createContext`.
  - `client/src/contexts/NoticeContext/NoticeProvider.tsx`, con el estado y el temporizador de T012.
  - `client/src/hooks/useNoticeContext.tsx`.
  - `TOAST_DURATION_MS = 3_000` en `client/src/constants/vars.ts`.
  - `<NoticeProvider>` envuelve a `<GuanteraRouter />`, dentro de `GuanteraProvider`, en `client/src/App.tsx`, y también en `renderWithProvider` y `renderApp` de `client/__tests__/__mocks__/render.mock.tsx`.

### Server: último service en `GET /api/me`

- [x] T014 [P] Tests en `server/__tests__/routes/me.route.test.ts` (contracts/api.md, research R15, CA21, CL7). Fallan antes de T015.
  - Un vehículo sin services trae `"lastRecord": null` y `recordCount` 0.
  - Con un service del `2026-03-15` a 45.000 km, `lastRecord` es `{ date: "2026-03-15", km: 45000 }`, con la fecha en `AAAA-MM-DD`.
  - Desempates:
    - con dos services del mismo día, a 45.000 y a 45.200 km, gana el de 45.200 (CL7);
    - con el mismo día y los mismos km, gana el de mayor `id`;
    - una fecha más reciente gana aunque tenga menos km.
  - "no trae services ni campos de más" pasa a esperar exactamente `id`, `plate`, `recordCount` y `lastRecord` en cada vehículo, y `date` y `km` en `lastRecord`.
  - "hace 2 sentencias con 20 vehículos de 100 services" no cambia, y se suma el mismo conteo con 0 y con 1 vehículo.
  - Los services con fecha y km elegidos se insertan en una sola sentencia, con `runSql` de `server/__tests__/__mocks__/db.mock.ts`.
  - Los tests de `server/__tests__/routes/vehicle.route.test.ts` y `devices.route.test.ts` que comparan la respuesta completa de `GET /api/me` suman `lastRecord`.
- [x] T015 Implementar `lastRecord` en el server. Depende de T014.
  - `server/src/types/app.ts`: `LastRecord` y `lastRecord: LastRecord | null` en `VehicleSummary`.
  - `server/src/schemas/me.schema.ts`: `lastRecord: Type.Union([Type.Object({ date: Type.String(), km: Type.Integer() }), Type.Null()])` en `VehicleSummarySchema`.
  - `server/src/daos/vehicle.dao.ts`: la sentencia de `VehicleDAO.findMe` pasa a ser la de data-model.md "Último service", con la subconsulta `ORDER BY s.date DESC, s.km DESC, s.id DESC LIMIT 1`. Sigue siendo una sola sentencia, sin índice ni migración nuevos.
- [x] T016 [P] Chequeo de `lastRecord` en `server/load/load-test.js` (contracts/api.md "Prueba de 1.000 dueños"). Para correrlo hace falta T015.
  - Suma un `check` sobre la respuesta de `GET /api/me`, `"cada vehículo trae lastRecord"`. Pasa si cada vehículo tiene la clave `lastRecord` y, cuando `recordCount` es mayor que 0, `lastRecord.date` y `lastRecord.km`.
  - Los umbrales y el perfil no cambian.

**Checkpoint**: la app se ve con los colores, las tipografías y los espacios de v4, con la disposición de v3. `GET /api/me` trae `lastRecord`. Los tests de los dos paquetes pasan.

---

## Fase 3: Componentes (también bloquea a las historias)

**Propósito**: los componentes de contracts/ui.md, cada uno con sus tests y jest-axe (fase 3 del plan). Las pantallas siguen siendo las de v3, salvo el tipo de cada botón y las props nuevas de `ConfirmDialog`.

**⚠️ CRITICAL**: las historias usan estos componentes.

`client/src/types/props.ts` lo editan casi todas las tareas de implementación de esta fase, así que esas tareas van una después de la otra. Los tests sí se pueden escribir en paralelo.

### Helpers y hooks

- [x] T017 [P] Tests de los helpers nuevos:
  - `client/__tests__/helpers/formatRecordCount.test.ts` (RN7): 0 → "Sin services", 1 → "1 service", 5 → "5 services" y 1000 → "1.000 services".
  - `client/__tests__/helpers/formatLastRecord.test.ts` (RN12): `{ date: "2026-03-15", km: 45000 }` → "Último: 15/03/2026 · 45.000 km".
  - `client/__tests__/helpers/formatDeleteVehicleText.test.ts` (RN8, CL18): 0, 1, 5 y 1000 → los cuatro textos de la tabla de RN8.
  - `client/__tests__/helpers/toIsoDate.test.ts`:
    - "15/03/2026" → "2026-03-15";
    - "", "15/3/2026" y "abc" → "";
    - no valida: también convierte una fecha posterior a hoy o anterior a 1900 (CL19).
- [x] T018 [P] Crear los helpers, cada uno en su archivo de `client/src/helpers/` y exportando su función. Depende de T017.
  - `formatRecordCount.ts`, con `vehicleNoRecords`, `vehicleOneRecord`, `vehicleRecordCount` y `groupThousands`.
  - `formatLastRecord.ts`: `texts.lastRecord(formatDate(date), formatKm(km))`.
  - `formatDeleteVehicleText.ts`: `cannotUndo` con 0, `deleteVehicleOneRecord` con 1 y `deleteVehicleRecords(groupThousands(n))` con más.
  - `toIsoDate.ts`.
- [x] T019 [P] Tests de los hooks:
  - `client/__tests__/hooks/useCoarsePointer.test.tsx`:
    - da `true` con `(pointer: coarse)` y `false` sin;
    - cambia al recibir `change` (`setCoarsePointer` de T008);
    - saca el listener al desmontarse.
  - `client/__tests__/hooks/useConfirmHistory.test.tsx` (research R8, CL28), con `createMemoryRouter`:
    - al abrirse, agrega una entrada con la misma dirección y `{ confirm: true }` en el estado;
    - Atrás (`router.navigate(-1)`) con la confirmación abierta avisa una sola vez que se cerró, y no vuelve a navegar;
    - `release()` saca la entrada con `navigate(-1)` y se resuelve recién cuando la dirección volvió a la entrada de abajo; mientras tanto, no llama a `onBack`;
    - si la entrada ya no está (se tocó Atrás), `release()` se resuelve enseguida, sin navegar;
    - montarla cerrada sobre una entrada con `{ confirm: true }`, como al actualizar, no abre nada.
- [x] T020 Crear los hooks, con sus tipos en `client/src/types/hooks.ts`. Depende de T008 y T019.
  - `client/src/hooks/useCoarsePointer.tsx`: `matchMedia("(pointer: coarse)")` con su listener.
  - `client/src/hooks/useConfirmHistory.tsx`: el comportamiento de T019 y research R8.
    - `useConfirmHistory(open, onBack)` devuelve `{ release: () => Promise<void> }`, con el comportamiento de T019.
    - `release` permite "primero se saca la entrada y después sigue" (research R8): sin esperarlo, el `go(-1)` llegaría después del `replace` a `#/` y volvería a la pantalla del vehículo.

### Botones y campos

- [x] T021 [P] Tests de `Action` en `client/__tests__/components/Action.test.tsx` (RN5, R4):
  - cada `variant` (`primary`, `secondary`, `text`, `dangerText` y `danger`) pone su clase `action--<variant>`;
  - con `icon`, el ícono va con `aria-hidden` antes del texto;
  - `pending` pone `aria-disabled` y el `pendingLabel`, no llama a `onClick` y no cambia la clase de color;
  - jest-axe sin violaciones en cada tipo.
- [x] T022 Rehacer `client/src/components/Action/Action.tsx` y `Action.css`. Depende de T021.
  - **Props**: `variant` obligatorio e `icon` opcional (un ícono de `lucide-react`), tipados en `ActionProps` de `client/src/types/props.ts`.
  - **Clases**: `action` y `action--<variant>`, que sirven también para un `<Link>` con aspecto de botón.
  - **Aspecto**:
    - alto mínimo `--control-height`, también en los de texto, que lo ganan con relleno;
    - esquinas `--radius-control`;
    - texto en `--font-size-md` semibold.
  - **Cada tipo** (RN5), y al pasar el mouse o presionar (`:hover` y `:active`, con `transition` de `var(--duration)`):
    - `primary`: fondo `--color-accent` y texto `--color-surface`; pasa a fondo `--color-accent-strong`;
    - `secondary`: fondo `--color-surface`, borde de 1 px `--color-line-strong` y texto `--color-ink`; pasa a fondo `--color-secondary-hover`;
    - `text`: sin fondo, texto `--color-accent` subrayado; pasa a texto `--color-accent-strong`;
    - `dangerText`: sin fondo, texto `--color-danger`; pasa a texto `--color-danger-strong`;
    - `danger`: fondo `--color-danger` y texto `--color-surface`; pasa a fondo `--color-danger-strong`;
    - mientras procesa, los mismos colores.
  - **Usos**: cada `<Action>` de `client/src/` recibe su tipo según la tabla de RN5:
    - secundario: Reintentar y Cancelar;
    - texto: Editar, Mostrar, Ocultar, Cerrar sesión, Corregir patente y Volver;
    - peligro en texto: "Eliminar" de la tarjeta del service, "Eliminar vehículo" de la pantalla y "Eliminar cuenta" de la sesión;
    - peligro: los que confirman una eliminación;
    - principal: el resto de las acciones de un formulario o de una pantalla.
- [x] T023 [P] Tests de los campos (RN6, R5, R6):
  - `client/__tests__/components/TextField.test.tsx`:
    - el orden es etiqueta, campo y línea de pista: la línea va después del campo;
    - la línea existe aunque no haya pista, y `aria-describedby` apunta siempre a ella;
    - el error reemplaza a la pista, con `aria-invalid`;
    - `prefix` ("$") y `suffix` ("km") van con `aria-hidden` y no forman parte del valor;
    - jest-axe.
  - `client/__tests__/components/PasswordField.test.tsx`:
    - la misma línea que `TextField`;
    - "Mostrar" está adentro del campo, y al tocarlo pasa a "Ocultar" y el campo a `type="text"`;
    - jest-axe.
  - `client/__tests__/components/WorkDoneField.test.tsx`:
    - una sola línea muestra, en este orden de prioridad, el error, "Máximo 500 caracteres.", "Máximo 20 renglones." o la pista "Hasta 500 caracteres.";
    - arranca con 3 renglones (`rows={3}`) y al escribir ajusta el alto con `scrollHeight`, sin pasar el máximo;
    - jest-axe.
  - `client/__tests__/components/DateField.test.tsx`, con `setCoarsePointer`:
    - con mouse, es un `TextField` con la pista "DD/MM/AAAA" y se escribe;
    - tocando la pantalla, muestra el valor DD/MM/AAAA (o nada) y tiene un `<input type="date">` con la etiqueta "Fecha", sin `min` ni `max`, con el valor de `toIsoDate`;
    - elegir `2026-03-15` llama a `onChange("15/03/2026")`, y borrar llama a `onChange("")`;
    - el error reemplaza a la pista;
    - jest-axe en las dos formas.
- [x] T024 Rehacer `client/src/components/TextField/` y `client/src/components/PasswordField/` (`.tsx` y `.css`) según T023 y research R5. Depende de T022 y T023.
  - **Línea de pista o error**: fija, debajo del campo, con el alto de un renglón de 14 px. Si el mensaje no entra, pasa a dos renglones.
  - **Campo**: alto `--control-height`, fondo `--color-surface`, esquinas `--radius-control` y borde de 1 px `--color-line-strong`. Con error, borde rojo de 2 px: el segundo píxel es un `box-shadow` interior, así el campo no cambia de tamaño.
  - **Adornos**: `prefix` y `suffix` en `TextFieldProps`, con el relleno del campo que los deja libres.
  - **Contraseña**: "Mostrar" y "Ocultar" como `Action` de tipo texto, adentro del campo, a la derecha.
  - **Etiquetas**: 14 px semibold (RN2).
  - **Distancias** (RN4): `--space-2` entre la etiqueta y el campo, y `--space-1` entre el campo y la línea. El componente no lleva margen exterior.
- [x] T025 Rehacer `client/src/components/WorkDoneField/` según T023. Depende de T024.
  - El alto va de 3 a 8 renglones, ajustado con `scrollHeight` entre el mínimo y el máximo del CSS, con `resize: none`.
  - Una sola línea debajo, con la prioridad de T023 y `aria-describedby`.
- [x] T026 Crear `client/src/components/DateField/DateField.tsx` y `DateField.css` según T023 y research R6. Depende de T018, T020 y T024.
  - `DateFieldProps` en `client/src/types/props.ts`: `id`, `value`, `onChange`, `error` e `inputRef`.
  - Con mouse, un `TextField` con `dateHint`.
  - Tocando la pantalla, el recuadro con el texto y, encima, el `<input type="date">` transparente, del mismo tamaño.

### Piezas de pantalla

- [x] T027 [P] Tests en `client/__tests__/components/` (contracts/ui.md "Componentes", RN2, RN9, R12, R13):
  - `Plate.test.tsx`: muestra la patente; `size="md"` y `size="lg"` ponen su clase; jest-axe.
  - `StateCard.test.tsx`: el ícono con `aria-hidden`, el título en `<h2>`, el texto y el botón o enlace que recibe; sin botón no dibuja nada en su lugar; jest-axe.
  - `SkeletonList.test.tsx`: `role="status"` con "Cargando…" escondido a la vista, y 3 tarjetas con `aria-hidden`, con la forma de `vehicle` o de `service`; jest-axe.
- [x] T028 Crear `client/src/components/Plate/`, `StateCard/` y `SkeletonList/` (`.tsx` y `.css`) según T027, con sus props en `client/src/types/props.ts`. Depende de T027.
  - **Chapa**:
    - en mayúsculas, Inter bold, sobre `--color-surface`, con borde de 2 px `--color-ink`;
    - esquinas de 0,25 rem y relleno de 0,25 rem arriba y abajo y 0,5 rem a los costados (contracts/ui.md);
    - 18 px con `md` y 24 px con `lg`.
  - **Estado**:
    - una tarjeta con fondo `--color-surface`, borde de 1 px `--color-line`, esquinas `--radius-card` y relleno `--space-3`;
    - el contenido centrado: ícono de 2 rem, título en `--font-size-lg` y texto secundario.
  - **Tarjetas grises**: en `--color-skeleton`, sin animación.
- [x] T029 [P] Tests en `client/__tests__/components/` (RN10, FR-016, R10), con `NoticeProvider` y timers falsos:
  - `Toast.test.tsx`:
    - la región `role="status"` está siempre, también sin aviso;
    - muestra el texto de la clave, y un aviso nuevo lo reemplaza;
    - el mismo aviso dos veces seguidas vacía el texto y lo vuelve a poner, para que se anuncie otra vez;
    - a los 3 s no queda texto;
    - jest-axe.
  - `ScreenAlert.test.tsx`: con un `alert` para la dirección actual, su texto en `role="alert"`; para otra dirección o sin `alert`, nada; jest-axe.
- [x] T030 Crear `client/src/components/Toast/` y `client/src/components/ScreenAlert/` según T029. Depende de T013 y T029.
  - **Aviso**:
    - abajo al centro, a `--space-3` del borde;
    - fondo `--color-ink`, texto `--color-surface`, relleno `--space-3`, esquinas `--radius-control` y hasta 30 rem de ancho;
    - aparece con una animación de `var(--duration)`.
  - **Mensaje fijo**: en `--color-danger`, en 14 px.

### Ventanas, confirmaciones y marcos

- [x] T031 [P] Tests en `client/__tests__/components/` (FR-005, RN8, CL21, CL28, research R7 y R8):
  - `Window.test.tsx`:
    - al montarse abre el `<dialog>` con `showModal`, y el `<h2>` del título es su `aria-labelledby`;
    - el foco va a `initialFocusRef`;
    - el evento `cancel` (Escape, y Atrás en Android) se cancela y llama a `onClose`;
    - un clic sobre el `<dialog>` mismo, que es el fondo, no llama a `onClose`;
    - al desmontarse, el foco va al primer `id` de `returnFocusIds` que esté en el documento y, si no hay ninguno, al `<h1>` de la pantalla;
    - jest-axe.
  - `ConfirmDialog.test.tsx`, dentro de un router de memoria:
    - el título en `<h2>`, el texto, "Cancelar" (secundario) y la acción con `confirmLabel` (peligro);
    - el foco arranca en "Cancelar";
    - Cancelar, Escape y Atrás llaman a `onCancel` y no a `onConfirm`;
    - confirmar llama a `onConfirm` con la función `release` del hook;
    - un clic en el fondo no la cierra;
    - con `pending`, la acción dice "Eliminando…" y no responde;
    - jest-axe.
- [x] T032 Crear `client/src/components/Window/Window.tsx` y `Window.css` según T031 y research R7, con `WindowProps` en `client/src/types/props.ts`: `title`, `initialFocusRef`, `returnFocusIds`, `onClose` y `children`. Depende de T031.
  - **En el celular**: pantalla completa, con todo el ancho, `100dvh` de alto, sin esquinas, relleno `--space-3` y desplazamiento adentro.
  - **Fondo**: `--color-backdrop` en `::backdrop`.
  - **Título**: Newsreader 18 px semibold.
  - **Botones**: apilados a todo el ancho, con la acción arriba.
  - **Aparición**: `@keyframes` de `var(--duration)`.
- [x] T033 Rehacer `client/src/components/ConfirmDialog/` según T031 y research R8. Depende de T018, T020, T022 y T031.
  - **Componente**:
    - props `title`, `text`, `confirmLabel`, `pending`, `onConfirm: (release: () => Promise<void>) => void` y `onCancel` (`ConfirmDialogProps`), con `useConfirmHistory`;
    - Cancelar y Escape hacen `await release()` y después `onCancel()`; Atrás llama a `onCancel()` sin navegar;
    - es una tarjeta centrada también en el celular, a `--space-3` de los bordes, con los botones apilados a todo el ancho y la acción arriba.
  - **Pantalla del vehículo**: adaptar las dos confirmaciones de `client/src/pages/VehiclePage/VehiclePage.tsx`, y sus tests en `client/__tests__/pages/VehiclePage.test.tsx`, a las props nuevas con los textos de RN8:
    - el service: `deleteRecordTitle` y `deleteRecordText(formatDate, formatKm)`;
    - el vehículo: `deleteVehicleTitle(plate)`, `formatDeleteVehicleText(records.length)` y "Eliminar vehículo";
    - al confirmar, la pantalla elimina y, con la respuesta, hace `await release()` antes de seguir como en v3 (ir a `#/`, devolver el foco o mostrar `saveError`).
  - **Textos**: borrar `deleteRecordQuestion` y `deleteVehicleQuestion` de `texts.ts` y de su test.
- [x] T034 [P] Tests en `client/__tests__/components/` (FR-002, FR-006, FR-015, CL9, research R11):
  - `AppHeader.test.tsx`, con los tests de `SessionBar.test.tsx` que siguen valiendo:
    - "Guantera" es un enlace a `#/`;
    - muestra el email de la cuenta, sin "Entraste como";
    - "Cerrar sesión" (texto) cierra la sesión como en v2;
    - sin conexión, "No se pudo guardar. Revisá tu conexión e intentá de nuevo." en `role="alert"`, debajo de la barra;
    - mientras se resuelve la sesión, solo "Guantera";
    - jest-axe.
  - `AuthCard.test.tsx`:
    - "Guantera" en un `<p>`, el lema, el título en `<h1 tabIndex={-1}>` y el contenido;
    - con `loading`: "Guantera", el lema, un bloque gris con `aria-hidden` y "Cargando…" en `role="status"`, sin título ni contenido;
    - jest-axe.
- [x] T035 Crear `client/src/components/AppHeader/` y `client/src/components/AuthCard/` según T034, con sus props. Depende de T022 y T034.
  - **Encabezado**:
    - 4 rem de alto, fondo `--color-surface` y una línea de 1 px `--color-line` abajo; no queda fijo arriba;
    - "Guantera" en Newsreader 18 px bold, `--color-accent`, sin subrayado salvo al pasar el mouse (RN1);
    - el email en 14 px, `--color-ink-muted`, con `min-width: 0` y `text-overflow: ellipsis` (CL9), oculto en el celular (lo muestra T070 desde 40em);
    - "Cerrar sesión" con la lógica de `client/src/components/SessionBar/SessionBar.tsx`.
  - **Tarjeta sin sesión**:
    - una grilla centrada sobre `min-height: 100dvh`, con la tarjeta de hasta 25 rem;
    - "Guantera" en Newsreader 24 px bold, `--color-accent`;
    - el lema en texto secundario;
    - el título en Newsreader 18 px semibold.
- [x] T036 [P] Tests en `client/__tests__/components/` (RN7, CA21, R15):
  - `VehicleCard.test.tsx`:
    - es un enlace a `#/vehiculos/7` con la chapa, "5 services" y "Último: 15/03/2026 · 45.000 km";
    - sin services, "Sin services" y no "Último"; con 1.000, "1.000 services";
    - la flecha con `aria-hidden`;
    - jest-axe.
  - `ServiceRecordItem.test.tsx`:
    - la fecha y el costo (o "—") en la primera línea, y el kilometraje en la segunda;
    - "Qué se hizo" completo, con sus saltos de línea;
    - "Editar" (texto) y "Eliminar" (peligro en texto);
    - sigue el `<dl>` con los `<dt>` escondidos a la vista;
    - jest-axe.
- [x] T037 Crear `client/src/components/VehicleCard/` y rehacer `client/src/components/ServiceRecordItem/` según T036 y contracts/ui.md. Depende de T018, T022, T028 y T036.
  - **Las dos tarjetas**: fondo `--color-surface`, borde de 1 px `--color-line`, esquinas `--radius-card`, relleno `--space-3` y sin sombras.
  - **Vehículo**:
    - la tarjeta entera es un `<Link>`;
    - al pasar el mouse, el borde pasa a `--color-line-strong`;
    - `ChevronRight` a la derecha.
  - **Service**:
    - la fecha y el costo en 16 px semibold, y los números con `tabular-nums`;
    - "Qué se hizo" a `--space-2`, con `white-space: pre-wrap` y `overflow-wrap: anywhere`;
    - los botones abajo a la derecha.

**Checkpoint**: los componentes están listos y probados. La app sigue con las pantallas de v3, con los botones de RN5 y las confirmaciones de RN8.

---

## Fase 4: User Stories 1 y 2 — Cargar un service desde el celular y borrar sin confundirlo (Priority: P1) 🎯 MVP

**Goal**: el producto mínimo de v4 en el celular:

- el marco con sesión y las ventanas con dirección propia, anidadas bajo su pantalla;
- "Mis vehículos" y la pantalla del vehículo en el orden de FR-003 y FR-004;
- el formulario de service con la fecha de hoy y el calendario del dispositivo;
- las confirmaciones de RN8 que se cierran con Atrás, y los botones de peligro;
- el bug de T076 de v3, corregido (FR-018).

**Independent Test**: en el celular de referencia, iniciar sesión, entrar a un vehículo y cargar un service con errores y sin errores, revisando colores, tipografías, campos, botones y el aviso final (US1). Recorrer todas las pantallas y ventanas buscando los botones rojos y los principales, y abrir y cancelar cada confirmación de eliminar (US2).

### Tests para User Stories 1 y 2

> Se escriben antes de T047–T054 y tienen que fallar.

- [x] T038 [P] [US1] Test del bug de T076 de v3 en `client/__tests__/router/GuanteraRouter.test.tsx`, antes que ningún otro (research R9, FR-018, CL24, escenario 13 de US7). Tiene que fallar con el código de v3.
  1. Desde "Mis vehículos", entrar a un vehículo.
  2. Abrir "Editar" de un service, y que el server responda `serviceNotFound` al guardar.
  3. Comprobar que se ve "Este service fue eliminado desde otro dispositivo.".
  4. Tocar "← Mis vehículos" una sola vez: se ve el `<h1>` "Mis vehículos".
- [x] T039 [US1] Tests de rutas y ventanas en `client/__tests__/router/GuanteraRouter.test.tsx` (FR-005, CL21, CL22, research R7 y R9). Depende de T038, que es el mismo archivo.
  - **Por dirección**:
    - `#/vehiculos/nuevo` y `#/eliminar-cuenta` muestran "Mis vehículos" debajo y la ventana;
    - `#/vehiculos/1/services/nuevo`, `…/services/5/editar` y `…/patente/corregir` muestran la pantalla del vehículo debajo y su ventana;
    - `vehiculos/nuevo` no se toma como un `:vehicleId`.
  - **Abrir y cerrar**:
    - el botón que abre cada ventana agrega una entrada al historial;
    - Atrás la cierra y deja la pantalla, sin volver a pedirla;
    - Cancelar y Escape la cierran sin guardar (`goBack`);
    - al cerrar, el foco vuelve al botón que la abrió.
  - **Entrar directo**: abrir la dirección de una ventana, cerrarla y tocar "← Mis vehículos" llega a "Mis vehículos" en un toque, y Atrás desde ahí vuelve al vehículo.
  - **Sin pedidos de más**: abrir y cerrar una ventana no vuelve a montar la pantalla de abajo ni hace otro `GET`.
- [x] T040 [P] [US1] Tests en `client/__tests__/router/AccountRoute.test.tsx` y `client/__tests__/router/VehicleRoute.test.tsx`:
  - con sesión se ven `AppHeader`, el contenido y la región del aviso;
  - `discardFreshList` se llama solo en las direcciones de un vehículo, y no en `#/`, `#/vehiculos/nuevo` ni `#/eliminar-cuenta`;
  - `VehicleRoute` dibuja `VehiclePage` cuando el vehículo está listo, y las ventanas del vehículo se ven encima.
- [x] T041 [P] [US2] Tests en `client/__tests__/pages/MyVehiclesPage.test.tsx` (FR-003, RN9, CA2, CA3, CA13, RN1 de v3):
  - el orden, de arriba abajo:
    1. el `<h1>` "Mis vehículos" y "Agregar vehículo" (principal, con ícono);
    2. `ScreenAlert`;
    3. la lista `<ul>` de `VehicleCard`, en el orden de RN3 de v3;
    4. una línea y "Eliminar cuenta" (peligro en texto), que lleva a `#/eliminar-cuenta`;
  - sin vehículos, el estado "Todavía no agregaste ningún vehículo." con "Agregá la patente para empezar tu libreta." y su "Agregar vehículo", y no el de arriba;
  - con 20 vehículos, "Agregar vehículo" no navega y muestra "Llegaste al máximo de 20 vehículos." en `role="alert"`;
  - en la pantalla ya no están "Cerrar sesión" (pasó al encabezado) ni "Entraste como";
  - el `<h1>` recibe el foco al llegar, salvo con una ventana encima;
  - hay un solo botón principal;
  - jest-axe con lista, sin vehículos y con el mensaje fijo.
- [x] T042 [P] [US1] Tests de la disposición en `client/__tests__/pages/VehiclePage.test.tsx` (FR-004, RN9, CA7, CA16, CA32):
  - el orden, de arriba abajo:
    1. "← Mis vehículos": un enlace a `#/`, con la flecha con `aria-hidden` y "Mis vehículos" como nombre accesible;
    2. el `<h1>` con la chapa grande, y debajo la cantidad;
    3. "Agregar service" (principal) y "Descargar libreta" (secundario);
    4. la lista `<ul>`, en el orden de RN6 de v1;
    5. una línea, "Corregir patente" (texto) y "Eliminar vehículo" (peligro en texto);
  - sin services, el estado "Todavía no cargaste ningún service." con "Cargá el primero con el ticket del taller." y su "Agregar service", sin el de arriba ni "Descargar libreta";
  - "Este service fue eliminado desde otro dispositivo." sale de `NoticeContext` y va arriba de la lista;
  - "Descargar libreta" con `vehicleNotFound` va a `#/` con "Este vehículo fue eliminado desde otro dispositivo.";
  - hay un solo botón principal;
  - jest-axe con services y sin services.
- [x] T043 [US2] Tests de las confirmaciones en `client/__tests__/pages/VehiclePage.test.tsx` (RN8, CA33, CL18, CL28). Depende de T042, que es el mismo archivo.
  - **Eliminar un service**:
    - el foco arranca en "Cancelar";
    - Cancelar, Escape y Atrás no eliminan nada, y se sigue en la pantalla;
    - confirmar elimina, muestra "Service eliminado." y pone el foco en el `<h1>`;
    - sin conexión, la confirmación se cierra y aparece `saveError`.
  - **Eliminar el vehículo**:
    - confirmar va a `#/` con `replace` y muestra "Vehículo eliminado.";
    - después de eliminar el vehículo, Atrás no vuelve a mostrar la pantalla del vehículo eliminado ni la confirmación;
    - con `vehicleNotFound`, va a `#/` con "Este vehículo fue eliminado desde otro dispositivo.".
  - **Historial**: Atrás con una confirmación abierta no sale de la pantalla del vehículo. Montar la pantalla sobre una entrada con `{ confirm: true }`, como al actualizar, no abre ninguna.
  - jest-axe con cada confirmación abierta.
- [x] T044 [P] [US1] Tests en `client/__tests__/pages/ServiceRecordFormPage.test.tsx` (FR-005, FR-009, RN6, CA15, CA18–CA20, CA30, CL11, CL19):
  - **Ventana**: "Agregar service" o "Editar service" sobre la pantalla del vehículo, con el foco en Fecha.
  - **Fecha**:
    - al agregar, trae la de hoy (`formatDate(getToday())`); al editar, la del service;
    - con mouse se escribe;
    - tocando la pantalla (`setCoarsePointer(true)`), elegir mañana en el calendario y tocar Guardar muestra "La fecha no puede ser posterior a hoy." y no guarda nada (CL19), y una fecha de 1899 muestra su mensaje de RN2 de v1.
  - **Otros campos**:
    - "Kilometraje" con "km" adentro, y "Costo (opcional)" con "$" adentro;
    - con "Qué se hizo" vacío, el error reemplaza a "Hasta 500 caracteres." (CA18).
  - **Guardar**:
    - dos toques guardan una sola vez, con "Guardando…" (CL11);
    - al guardar, la ventana se cierra y aparece "Service guardado." o "Service actualizado.".
  - **Errores**:
    - `vehicleNotFound` lleva a `#/` con su mensaje fijo;
    - `serviceNotFound` cierra la ventana (`goBack`) con "Este service fue eliminado desde otro dispositivo.";
    - sin conexión, `saveError` al lado de Guardar;
    - editar un service que no está en el vehículo muestra el estado "Página no encontrada" dentro de la ventana.
  - jest-axe con la ventana vacía, con errores y en el estado no encontrado.
- [x] T045 [P] [US1] Tests en `client/__tests__/pages/AddVehiclePage.test.tsx` y `client/__tests__/pages/EditPlatePage.test.tsx` (FR-005, RN6, contracts/ui.md "Ventanas"):
  - **Agregar vehículo**:
    - una ventana con "Patente", la pista "Ej.: AB 123 CD" y el foco;
    - al guardar va a `#/vehiculos/:id` con `replace` y muestra "Vehículo agregado.";
    - `plateInvalid` y `plateTaken` aparecen en el campo;
    - `vehicleLimitReached` cierra la ventana y deja "Llegaste al máximo de 20 vehículos." en "Mis vehículos", y entrar directo a `#/vehiculos/nuevo` con 20 vehículos hace lo mismo.
  - **Corregir patente**:
    - una ventana con la patente actual y la pista;
    - al guardar se cierra con "Patente corregida.";
    - `plateTaken` aparece en el campo;
    - `vehicleNotFound` lleva a `#/` con su mensaje fijo.
  - jest-axe en las dos.
- [x] T046 [P] [US2] Tests en `client/__tests__/pages/DeleteAccountPage.test.tsx` (RN8, CA15):
  - una ventana "Eliminar tu cuenta" con "Se borran tu email, tus vehículos y todos sus services.", "No se puede deshacer." en `<strong>` y "Si querés una copia, descargá la libreta de cada vehículo antes.";
  - "Contraseña" con el foco y "Mostrar" adentro;
  - "Cancelar" (secundario) y "Eliminar cuenta" (peligro, con "Eliminando…");
  - los errores y el final de v2 no cambian;
  - jest-axe.

### Implementación de User Stories 1 y 2

- [x] T047 [US1] Rutas en `client/src/router/GuanteraRouter.tsx` (contracts/ui.md "Rutas", research R7). Depende de T039.
  - `MyVehiclesPage` es la ruta `/`, con las hijas `vehiculos/nuevo` y `eliminar-cuenta`.
  - `/vehiculos/:vehicleId` (`VehicleRoute`) tiene las hijas `services/nuevo`, `services/:id/editar` y `patente/corregir`, sin `index`.
  - El resto, como en v3.
- [x] T048 [US1] Marco con sesión (FR-002, research R11). Depende de T035, T040 y T047.
  - `client/src/router/AccountRoute.tsx`:
    - con sesión, `AppHeader`, `<Outlet />` y `Toast`;
    - mientras resuelve la sesión o si falla, `AppHeader` con lo que corresponda y debajo lo de v3, que reemplaza T075;
    - `discardFreshList` solo en las direcciones de un vehículo: `/vehiculos/<algo>` que no sea `/vehiculos/nuevo`.
  - `client/src/router/VehicleRoute.tsx`: cuando el vehículo está listo, dibuja `<VehiclePage key={vehicleId} />` en lugar de `<Outlet />`.
- [x] T049 [US2] Rehacer `client/src/pages/MyVehiclesPage/MyVehiclesPage.tsx` y `.css` según T041 y contracts/ui.md "Mis vehículos". Depende de T037, T041 y T048.
  - **Estructura**: `<main className="screen my-vehicles-page">` con:
    - el título y "Agregar vehículo", que en el celular va debajo, a todo el ancho;
    - `ScreenAlert`;
    - los `VehicleCard` en un `<ul>`, a `--space-3` entre sí;
    - el separador (1 px `--color-line`, a `--space-5` de lo de arriba) con "Eliminar cuenta";
    - `<Outlet />`.
  - **Distancias** (RN4): `--space-4` entre el título y el contenido de la pantalla, y `--space-5` entre secciones.
  - **Comportamiento**:
    - el foco va al `<h1>` solo si `useOutlet()` está vacío;
    - con 20 vehículos, "Agregar vehículo" llama a `showAlert("vehicleLimitReached", "/")`;
    - ya no usa `useArrivalNotice`.
  - **Se borran**:
    - `client/src/components/SessionBar/` y `client/__tests__/components/SessionBar.test.tsx`;
    - `client/src/helpers/formatVehicleItem.ts` y `client/__tests__/helpers/formatVehicleItem.test.ts`;
    - `signedInAs` y `vehicleItem`, de `texts.ts` y de su test.
- [x] T050 [US1] Rehacer `client/src/pages/VehiclePage/VehiclePage.tsx` y `.css` según T042, T043 y contracts/ui.md "Pantalla del vehículo". Depende de T033, T037, T042, T043 y T048.
  - **Estructura**: `<main className="screen vehicle-page">` con:
    - "← Mis vehículos": un `<Link to="/" className="action action--text">`, con `backArrow` en un `<span aria-hidden="true">`;
    - el `<h1>` con `Plate size="lg"` y, debajo, la cantidad con `formatRecordCount`;
    - "Agregar service" (`Plus`) y "Descargar libreta" (`ArrowDown`) en una fila, la mitad del ancho cada uno;
    - `ScreenAlert` y `saveError`;
    - la lista, o el estado "Sin services" (`Wrench`);
    - el separador con "Corregir patente" y "Eliminar vehículo";
    - `<Outlet />` y las dos `ConfirmDialog`.
  - **Distancias** (RN4): `--space-4` entre el título y el contenido de la pantalla, y `--space-5` entre secciones.
  - **Al confirmar**:
    - el service: `await release()`, `showToast("recordDeleted")` y el foco al `<h1>`;
    - el vehículo: `await release()`, después `#/` con `replace` y `showToast("vehicleDeleted")`;
    - con `vehicleNotFound`: `await release()`, `showAlert("vehicleDeletedElsewhere", "/")` y `#/` con `replace`;
    - sin conexión: `await release()` y `saveError`.
  - **Descargar libreta** con `vehicleNotFound`: `showAlert("vehicleDeletedElsewhere", "/")` y `#/` con `replace`, en lugar del estado de la dirección de v3.
  - **Comportamiento**: ya no usa `useArrivalNotice`, y el foco va al `<h1>` al montarse solo si no hay una ventana encima.
- [x] T051 [US1] Pasar `client/src/pages/ServiceRecordFormPage/` a ventana, según T044 y contracts/ui.md "Ventanas". Depende de T026, T032, T044 y T050.
  - **Ventana**:
    - `Window` con `formTitleNew` o `formTitleEdit`;
    - `returnFocusIds`: `add-record` y `empty-add-record`, o `service-record-<id>-edit`;
    - `onClose` → `goBack(rutaDelVehículo)`;
    - sin `<h1>` propio: el título es el `<h2>` de `Window`.
  - **Campos**: `DateField` con `formatDate(getToday())` al agregar, `suffix` "km" y `prefix` "$". Botones Guardar (principal) y Cancelar (secundario).
  - **Al guardar**: `goBack` y `showToast("recordSaved")` o `showToast("recordUpdated")`.
  - **Errores**:
    - `serviceNotFound` → `showAlert("serviceDeletedElsewhere", rutaDelVehículo)` y `goBack`;
    - `vehicleNotFound` → `showAlert("vehicleDeletedElsewhere", "/")` y `#/` con `replace`;
    - un service que no está en el vehículo → `StateCard` "Página no encontrada" dentro de la ventana, con `FileQuestion`, `notFound`, `notFoundText` y "Ir a Mis vehículos".
  - Sin `RouteState`.
- [x] T052 [US1] Pasar `client/src/pages/AddVehiclePage/` y `client/src/pages/EditPlatePage/` a ventanas, según T045. Depende de T032, T045, T049 y T050.
  - **Agregar vehículo**:
    - `Window` con `returnFocusIds` `add-vehicle` y `empty-add-vehicle`, y `onClose` → `goBack("/")`;
    - `TextField` con `plateHint`;
    - al guardar, va a `#/vehiculos/:id` con `replace` y llama a `showToast("vehicleAdded")`;
    - `vehicleLimitReached`, al guardar o al montarse con 20 vehículos → `showAlert("vehicleLimitReached", "/")` y `goBack("/")`.
  - **Corregir patente**:
    - `Window` con `returnFocusIds` `edit-plate`, y `onClose` → `goBack(rutaDelVehículo)`;
    - `TextField` con `plateHint`;
    - al guardar, `goBack` y `showToast("plateUpdated")`.
  - **En las dos**:
    - `vehicleNotFound` → `showAlert("vehicleDeletedElsewhere", "/")` y `#/` con `replace`;
    - sin `<h1>` propio ni `RouteState`.
- [x] T053 [US2] Pasar `client/src/pages/DeleteAccountPage/` a ventana, según T046. Depende de T032, T046 y T049.
  - `Window` con `deleteAccountTitle`, `returnFocusIds` `delete-account` y `onClose` → `goBack("/")`.
  - Adentro, `deleteAccountText`, `<strong>{texts.cannotUndo}</strong>` y `deleteAccountCopyAdvice`.
  - `PasswordField` con el foco, "Cancelar" y "Eliminar cuenta" (peligro).
  - Se borra `deleteAccountQuestion` de `texts.ts` y de su test.
- [x] T054 [US1] Cierre de la fase. Depende de T047–T053.
  - `NoticeKey`, en `client/src/types/app.ts`, queda con `sessionClosed`, `passwordReset` y `accountDeleted` (data-model.md).
  - Se borran `client/src/hooks/useArrivalNotice.tsx` y `UseArrivalNotice`, que no tienen más usos (ver Decisiones).
  - `npm run lint`, `npm run type-check` y `npm test` pasan en `client/`, con T038 en verde.

**Checkpoint**: MVP de v4. Se validan V1 y V2 de [quickstart.md](./quickstart.md) en el celular. "← Mis vehículos" llega en un toque también después de "Este service fue eliminado desde otro dispositivo.".

---

## Fase 5: User Story 3 — Buscar cuándo se hizo un trabajo (Priority: P1)

**Goal**: la búsqueda en "Qué se hizo", con el contador, "Limpiar filtros" y el estado "Sin resultados" (FR-010, FR-013, RN13, RN15).

**Independent Test**: en un vehículo con services de textos variados, buscar palabras completas, partes de palabras, con y sin tildes, en mayúsculas y con varias palabras, y revisar los resultados y el contador.

### Tests para User Story 3

- [x] T055 [P] [US3] Tests en `client/__tests__/helpers/filterServiceRecords.test.ts` (RN13, CL1, CL13, CL14, research R14):
  - `normalizeSearchText` saca las tildes, la diéresis y la tilde de la ñ, y pasa a minúsculas: "Rotación" → "rotacion", "Caño" → "cano" y "Pingüino" → "pinguino";
  - `toSearchTerms` separa por uno o varios espacios, sin términos vacíos, y " " da `[]`;
  - `matchesTerms` pide todos los términos, en cualquier orden y como parte de una palabra:
    - "aceite", "ACEITE", "acei", "cambio aceite", "filtro aceite" y "aceite filtro" encuentran "Cambio de aceite y filtro", y "aceite correa" no;
    - "bateria" encuentra "Cambio de batería";
  - `filterRecords(records, terms, "")` mantiene el orden recibido, y con `[]` devuelve todos.
- [x] T056 [P] [US3] Tests en `client/__tests__/helpers/formatFilterCount.test.ts` (RN15, CL15):
  - (1, 2) → "Mostrando 1 de 2 services";
  - (2, 12) → "Mostrando 2 de 12 services";
  - (1, 1) → "Mostrando 1 de 1 service";
  - (2, 1000) → "Mostrando 2 de 1.000 services";
  - (1000, 1000) → "Mostrando 1.000 de 1.000 services".
- [x] T057 [P] [US3] Tests en `client/__tests__/components/ServiceRecordFilters.test.tsx` (RN6, RN15, FR-013):
  - la búsqueda es un `type="search"` con `aria-label` "Buscar en los services", el texto de ejemplo y `enterKeyHint="search"`, y la lupa va con `aria-hidden`;
  - escribir llama a `onQueryChange`;
  - con `filtering` y `shown` mayor que 0, el contador en `role="status"` y "Limpiar filtros" (secundario), que llama a `onClear`;
  - sin filtros activos, no hay contador ni "Limpiar filtros";
  - jest-axe.
- [x] T058 [P] [US3] Tests de la búsqueda en `client/__tests__/pages/VehiclePage.test.tsx` (CA23, CA24, CA27, CL1, CL2, CL4, CL5, CL8, CL16, CL27). Van después de T050, que es el mismo archivo.
  - **Resultados**: con "Cambio de aceite y filtro" (15/03/2026) y "Rotación de cubiertas" (10/01/2026), buscar "aceite" deja solo el primero y muestra "Mostrando 1 de 2 services". "ACEITE", "acei", "cambio aceite" y "filtro aceite" dan lo mismo.
  - **Sin resultados**:
    - se ve el estado "No hay services que coincidan." con "Probá con otra palabra o con otro año." y "Limpiar filtros", sin contador (CL16);
    - "Limpiar filtros" vuelve a mostrar todos y pone el foco en la búsqueda.
  - **Vacía**: con solo espacios se ven todos, sin contador (CL1). Sin services no hay búsqueda ni filtro (CL2).
  - **Cambios con la búsqueda activa**:
    - editar el service que coincide para que diga "Rotación de cubiertas" lo saca de la lista, con "Service actualizado." (CL4);
    - agregar uno que no coincide cambia el contador (CL5).
  - **Cuándo se limpia**: abrir y cerrar una ventana no limpia la búsqueda; pasar a otro vehículo, sí (CL27).
  - **Texto largo**: un "Qué se hizo" de 500 caracteres en 20 renglones se ve completo (CL8).
  - jest-axe con la búsqueda activa y sin resultados.

### Implementación de User Story 3

- [x] T059 [P] [US3] Crear los helpers de la búsqueda, sin `Intl` (`normalize("NFD")` y `/\p{M}/gu`). Depende de T055 y T056.
  - `client/src/helpers/filterServiceRecords.ts`: el objeto `filterServiceRecords`, con `normalizeSearchText`, `toSearchTerms`, `matchesTerms` y `filterRecords`.
  - `client/src/helpers/formatFilterCount.ts`.
- [x] T060 [P] [US3] Crear `client/src/components/ServiceRecordFilters/` según T057, con `ServiceRecordFiltersProps` en `client/src/types/props.ts`: `query`, `onQueryChange`, `filtering`, `shown`, `total`, `onClear` y `searchRef`. Depende de T057.
  - La búsqueda a todo el ancho, con la lupa adentro a la izquierda, y sin la cruz de `::-webkit-search-cancel-button` (aclaración del dueño, RN6).
  - Debajo, el contador (14 px, `tabular-nums`) con "Limpiar filtros".
- [x] T061 [US3] Integrar la búsqueda en `client/src/pages/VehiclePage/VehiclePage.tsx` según T058 y data-model.md "Búsqueda y filtro". Depende de T058, T059 y T060.
  - **Estado**: `query` con `useState`. Los textos normalizados se calculan con `useMemo`, una vez por lista de services, y `terms`, `shown` y `filtering`, en cada render.
  - **Pantalla**:
    - `ServiceRecordFilters` va debajo de los botones, y no aparece con "Sin services";
    - debajo, la lista filtrada o el estado "Sin resultados" (`SearchX`, con "Limpiar filtros" secundario).
  - **"Limpiar filtros"**: vacía la búsqueda y le pone el foco.

**Checkpoint**: US3 funciona sola sobre el MVP. Se valida V3. Con esto están las tres historias P1, y se puede publicar.

---

## Fase 6: User Story 4 — Revisar los services de un año (Priority: P2)

**Goal**: el filtro por año, solo o junto con la búsqueda (FR-011, FR-012, RN14, RN15).

**Independent Test**: en un vehículo con services de varios años, elegir años, combinarlos con búsquedas, eliminar el único service de un año, pasar a otro vehículo y descargar la libreta con filtros activos.

### Tests para User Story 4

- [x] T062 [P] [US4] Tests del año en los helpers y en el componente:
  - en `client/__tests__/helpers/filterServiceRecords.test.ts`:
    - `getRecordYears` da los años sin repetir, del más reciente al más antiguo: con services de 2024 y de 2026, `["2026", "2024"]` (RN14);
    - `filterRecords` con un año deja solo los de ese año; con términos y año, los que cumplen las dos cosas; y mantiene el orden;
  - en `client/__tests__/components/ServiceRecordFilters.test.tsx`:
    - el `<select>` tiene `aria-label` "Año", "Todos los años" con valor `""` y los años que recibe;
    - elegir un año llama a `onYearChange`;
    - jest-axe.
- [x] T063 [P] [US4] Tests del filtro en `client/__tests__/pages/VehiclePage.test.tsx` (CA25, CA26, CA28, CA29, CL3, CL5, CL15). Van después de T058, que es el mismo archivo.
  - **Opciones**: con services de 2024 y de 2026, no aparece 2025.
  - **Resultados**:
    - elegir 2026 deja solo esos services, en orden;
    - "aceite" con 2025 elegido deja solo los de 2025 con "aceite";
    - con 12 services, 2 de 2026 con "aceite": "Mostrando 2 de 12 services", y al agregar uno que no coincide, "Mostrando 2 de 13 services" (CL5);
    - con un solo service y su año elegido: "Mostrando 1 de 1 service".
  - **CL3**: con 2026 elegido, eliminar el único service de 2026 muestra "Service eliminado." y el filtro vuelve a "Todos los años". Lo mismo al editar su fecha a otro año.
  - **Libreta**: descargarla con filtros activos arma la libreta con todos los services (CA28).
  - **Cuándo se limpia**: salir del vehículo y volver a entrar deja la búsqueda y el filtro vacíos (CA29).

### Implementación de User Story 4

- [x] T064 [US4] Implementar el filtro por año. Depende de T061, T062 y T063.
  - `client/src/helpers/filterServiceRecords.ts`: suma `getRecordYears`.
  - `ServiceRecordFilters`:
    - suma `year`, `years` y `onYearChange`;
    - el `<select>` nativo, con `aria-label` "Año", la flecha del navegador y el borde, el fondo y la letra de RN6;
    - en el celular, debajo de la búsqueda.
  - `VehiclePage`:
    - `year` con `useState` y `years` calculado con los services;
    - `filterRecords` con el año;
    - "Limpiar filtros" también vuelve a "Todos los años";
    - CL3: si el año elegido ya no está en `years`, vuelve a `""` durante el render.

**Checkpoint**: se valida V4.

---

## Fase 7: User Story 5 — Ver qué vehículo está más atrasado (Priority: P2)

**Goal**: el último service de cada vehículo en "Mis vehículos" y en la pantalla del vehículo (FR-008, RN12). El server lo manda desde T015, y `VehicleCard` lo muestra desde T037.

**Independent Test**: con varios vehículos, con y sin services y con dos services el mismo día, revisar "Mis vehículos" y la pantalla de cada vehículo antes y después de cargar, editar y eliminar services.

### Tests para User Story 5

- [x] T065 [US5] Tests del último service (CA21, CA22, CL6, CL7, CL17, RN12):
  - en `client/__tests__/pages/VehiclePage.test.tsx`, después de T063, que es el mismo archivo:
    - debajo de la cantidad, "Último: …" del primero de `sortServiceRecordsForList`;
    - con dos services del mismo día, el de más km (CL7);
    - cambia al agregar uno más reciente, al eliminar el último o al editar su fecha a una más antigua, y desaparece si no quedan services (CL6);
    - no cambia con la búsqueda ni con el año (CL17);
  - en `client/__tests__/pages/MyVehiclesPage.test.tsx`:
    - cada tarjeta muestra el `lastRecord` de `GET /api/me`, y la de un vehículo sin services, "Sin services" sin "Último";
    - al volver de un vehículo donde se cargó un service más reciente, la lista se vuelve a pedir y la tarjeta muestra el nuevo (CA22);
  - en `client/__tests__/contexts/GuanteraProvider.test.tsx`: `vehicles` trae `lastRecord` tal como llega.

  Los tests de "Mis vehículos" y del Provider son de verificación: pueden pasar de entrada, porque ya lo hacen T015 y T037.

### Implementación de User Story 5

- [x] T066 [US5] Mostrar el último service en `client/src/pages/VehiclePage/VehiclePage.tsx`: `formatLastRecord` del primero de `sortServiceRecords.sortServiceRecordsForList(vehicle.records)`, en texto secundario, debajo de la cantidad y solo si hay services. Depende de T065.

**Checkpoint**: se valida V5.

---

## Fase 8: User Story 6 — Usar y mostrar Guantera en la computadora (Priority: P2)

**Goal**: la disposición de tablet y computadora, el email en el encabezado, las seis pantallas sin sesión en `AuthCard`, las ventanas centradas y la letra "Grande" (FR-002, FR-005, FR-006, RN3).

**Independent Test**: en una computadora, recorrer todas las pantallas con el mouse y solo con el teclado, con la letra del navegador normal y en "Grande".

### Tests para User Story 6

- [x] T067 [P] [US6] Tests de las pantallas sin sesión en `client/__tests__/pages/` (FR-006, CA14, RN5): `LoginPage`, `SignupPage`, `ConfirmEmailPage`, `RecoverPasswordPage`, `NewPasswordPage` y `EmailConfirmationLinkPage`.
  - Cada una se ve dentro de `AuthCard`, con "Guantera", "Tu libreta de services, siempre a mano." y su título de v2 en el `<h1>`.
  - La línea de FR-011 de v2 sigue debajo de "Crear cuenta", y los mensajes de v2 siguen dentro de la tarjeta.
  - "Crear una cuenta", "Me olvidé la contraseña", "Ya tengo cuenta" y "Volver a iniciar sesión" son enlaces.
  - El botón de Creá una contraseña nueva dice "Guardar contraseña", y "Guardando…" mientras guarda. El de Crear cuenta dice "Creando cuenta…" mientras crea.
  - jest-axe en cada una.
- [x] T068 [P] [US6] Test en `client/__tests__/pages/ServiceRecordFormPage.test.tsx` (escenario 13 de US6). Va después de T044, que es el mismo archivo.
  - Con mouse (`setCoarsePointer(false)`), borrar la fecha de hoy, escribir "15/03/2026" y tocar Guardar guarda esa fecha, sin ningún `<input type="date">`.
  - Es de verificación: puede pasar de entrada, por T026.

### Implementación de User Story 6

- [x] T069 [US6] Pasar a `AuthCard` las seis pantallas sin sesión, según T067: `client/src/pages/LoginPage/`, `SignupPage/`, `ConfirmEmailPage/`, `RecoverPasswordPage/`, `NewPasswordPage/` y `EmailConfirmationLinkPage/` (`.tsx` y `.css`). Depende de T035 y T067.
  - El `<h1>` y el contenido de v2 van dentro de la tarjeta.
  - Los enlaces de abajo van a `--space-3` del botón y a `--space-2` entre sí (RN4).
  - `NewPasswordPage` usa `savePassword`.
- [x] T070 [US6] Disposición de tablet y computadora (RN3, RN4, RN5, CA11, CA12, CL9), con `@media (min-width: 40em)` y `@media (min-width: 64em)`. Depende de T054, T064, T066 y T069.
  - `client/src/styles/global.css`: `.screen` con `max-width: none` y márgenes de `--space-4` desde 40em (así no la limita la regla `main` de v3, que sigue hasta T075), y como máximo 60 rem, centrado, desde 64em.
  - `AppHeader.css`: desde 40em, el email a la izquierda de "Cerrar sesión", cortado con "…".
  - `MyVehiclesPage.css`: desde 40em, "Agregar vehículo" a la derecha del título y 2 tarjetas por fila; desde 64em, 3 por fila.
  - `ServiceRecordFilters.css`: la búsqueda y el filtro en una fila.
  - `ServiceRecordFormPage.css`: Fecha y Kilometraje en la misma fila.
  - `VehiclePage.css`: "Agregar service" y "Descargar libreta" con el ancho de su texto, uno al lado del otro y alineados a la izquierda (fila "Botones de la pantalla del vehículo" de "Lo que la spec no fija" en contracts/ui.md).
  - `Window.css` y `ConfirmDialog.css`: centradas, de hasta 30 rem, con esquinas `--radius-card` y relleno `--space-4`, y los botones abajo a la derecha, con "Cancelar" a la izquierda de la acción.
  - `Toast.css`: abajo a la derecha, a `--space-3` de los bordes.
  - `VehicleCard.css`, `ServiceRecordItem.css`, `StateCard.css` y `AuthCard.css`: relleno `--space-4`.
- [x] T071 [US6] Revisar en Chrome de escritorio, con `dev.docker-compose.yml` y el modo dispositivo de DevTools. Depende de T070.
  - Anchos de 1.200, 800, 375 y 320 px, y la letra del navegador en "Grande" (CA9).
  - No hay desplazamiento de costado ni nada tapado, y el email se corta con "…" (CL9).
  - Lo que no ande se arregla en el `.css` de su componente o pantalla, antes de seguir.

**Checkpoint**: se valida V6.

---

## Fase 9: User Story 7 — Saber qué pasa: avisos, carga y estados (Priority: P3)

**Goal**:

- las tarjetas grises en todas las cargas (FR-015);
- los estados de error y no encontrado de RN9;
- las pantallas "Este enlace ya no sirve" (FR-007);
- los mensajes fijos que se borran con la próxima acción (FR-016);
- "reducir el movimiento" (RN11);
- un aviso que reemplaza a otro entre pantallas (CL10).

**Independent Test**: hacer cada acción de RF14, cargar pantallas con una conexión lenta y sin conexión, abrir direcciones que no existen y enlaces vencidos, y revisar avisos, tarjetas grises y estados.

### Tests para User Story 7

- [x] T072 [P] [US7] Tests de carga y estados de las rutas (FR-015, RN9, CA31, CL23, research R12 y R13):
  - `client/__tests__/router/AccountRoute.test.tsx`:
    - mientras resuelve la sesión, el encabezado con solo "Guantera";
    - en `#/`, el `<h1>` "Mis vehículos" con 3 tarjetas grises de vehículo;
    - en `#/vehiculos/1`, "← Mis vehículos", la patente gris y 3 tarjetas grises de service;
    - "Cargando…" en `role="status"`;
    - si falla, el estado "No se pudo cargar." con "Revisá tu conexión." y "Reintentar" (secundario), que vuelve a pedir;
  - `client/__tests__/router/VehicleRoute.test.tsx`:
    - mientras pide el vehículo, el esqueleto con la patente si está en la lista de "Mis vehículos", y gris si no (CL23);
    - con `404` o un `:vehicleId` inválido, el estado "No encontramos lo que buscás.";
    - sin conexión, "No se pudo cargar." con "Reintentar";
  - `client/__tests__/router/GuestRoute.test.tsx`: mientras resuelve, `AuthCard` con `loading`;
  - `client/__tests__/components/VehicleScreenSkeleton.test.tsx`: la patente, o un bloque gris con `aria-hidden` si es `null`, y 3 tarjetas grises de service;
  - jest-axe en cada estado.
- [x] T073 [P] [US7] Tests de las pantallas (RN9, FR-007, CA17, CA34), en `client/__tests__/pages/`:
  - `MyVehiclesPage.test.tsx`:
    - mientras pide la lista, el título y 3 tarjetas grises, sin "Agregar vehículo";
    - sin conexión, "No se pudo cargar." con "Reintentar";
  - `NotFoundPage.test.tsx`: "No encontramos lo que buscás.", "Puede que se haya eliminado." e "Ir a Mis vehículos", un enlace principal a `#/`;
  - `NewPasswordPage.test.tsx`:
    - mientras comprueba el enlace, `AuthCard` con `loading`;
    - con `linkExpired` o `invalidPayload`, el `<h1>` "Este enlace ya no sirve", el texto "Venció o ya se usó. Pedí uno nuevo para crear tu contraseña." y "Pedir un enlace nuevo", un enlace principal a `#/recuperar-contrasena`, sin el formulario;
    - sin conexión, "No se pudo cargar." con "Revisá tu conexión." y "Reintentar", debajo del título;
  - `EmailConfirmationLinkPage.test.tsx`:
    - mientras confirma, `AuthCard` con `loading`;
    - vencido o usado, "Este enlace ya no sirve", "Venció o ya se usó. Iniciá sesión para pedir uno nuevo." e "Iniciar sesión", un enlace principal a `#/iniciar-sesion`;
    - sin conexión, lo mismo que en `NewPasswordPage`;
  - jest-axe en cada estado.
- [x] T074 [P] [US7] Tests de avisos y mensajes fijos en `client/__tests__/router/GuanteraRouter.test.tsx` (FR-016, RN10, CL10). Van después de T039, que es el mismo archivo.
  - Con dos acciones seguidas en pantallas distintas, el segundo aviso reemplaza al primero: por ejemplo, "Service guardado." y después "Vehículo eliminado." (CL10). Cada aviso por separado ya lo prueban T043–T045, y los 3 s, T029.
  - Cada mensaje fijo queda en rojo hasta la próxima acción: por ejemplo, "Este service fue eliminado desde otro dispositivo." se va al tocar "Descargar libreta".
  - El reemplazo es de verificación, porque lo hace la Fase 4. Lo de la próxima acción falla hasta T077.

### Implementación de User Story 7

- [x] T075 [US7] Carga y estados de las rutas, según T072. Depende de T054 y T072.
  - Crear `client/src/components/VehicleScreenSkeleton/` (ver Decisiones): "← Mis vehículos", la `Plate` o un bloque gris, y `SkeletonList variant="service"`.
  - `client/src/router/AccountRoute.tsx`:
    - mientras resuelve, el encabezado y el esqueleto de la dirección: el `<h1>` "Mis vehículos" con `SkeletonList variant="vehicle"`, o `VehicleScreenSkeleton` sin patente;
    - si falla, `StateCard` con `WifiOff`, `loadErrorTitle`, `loadErrorText` y "Reintentar".
  - `client/src/router/VehicleRoute.tsx`: `VehicleScreenSkeleton` con la patente de `vehicles`, si está, y los estados de no encontrado y sin conexión.
  - `client/src/router/GuestRoute.tsx`: `AuthCard` con `loading`.
  - Se saca la regla de `main` de v3 de `client/src/styles/global.css`: todas las pantallas usan `.screen` o `AuthCard`.
- [x] T076 [US7] Estados de las pantallas, según T073. Depende de T069, T073 y T075.
  - `client/src/pages/MyVehiclesPage/MyVehiclesPage.tsx`: `SkeletonList variant="vehicle"` mientras pide la lista, sin "Agregar vehículo", y `StateCard` sin conexión.
  - `client/src/pages/NotFoundPage/`: un `StateCard` con `FileQuestion` dentro de `.screen`, con "Ir a Mis vehículos" como `<Link to="/" className="action action--primary">`.
  - `client/src/pages/NewPasswordPage/` y `client/src/pages/EmailConfirmationLinkPage/`:
    - `AuthCard` con `loading` mientras esperan;
    - la pantalla "Este enlace ya no sirve" de FR-007, con el título en el `<h1>`;
    - el estado sin conexión, debajo del título.
  - Se borran `loadError`, `linkExpired` y `requestAnotherLink` de `texts.ts` y de su test.
- [x] T077 [US7] Mensajes fijos hasta la próxima acción, según T074. Depende de T074 y T076.
  - `MyVehiclesPage`, `VehiclePage` y las ventanas llaman a `clearAlert()` al empezar cada acción: agregar, abrir una ventana, eliminar, descargar y guardar.
  - Es lo mismo que hacía `clearNotice` en v3.
- [x] T078 [US7] Movimiento (RN11, CA8, R16):
  - `grep -rnE "transition|animation" client/src --include=*.css` muestra que toda transición y animación usa `var(--duration)`, y que nada se anima al cerrarse ni al cargar;
  - con "reducir el movimiento", `--duration` es 0 ms (T004);
  - lo que no cumpla se corrige en su `.css`.

**Checkpoint**: se valida V7.

---

## Fase 10: User Story 8 — Entregar una libreta prolija (Priority: P3)

**Goal**: la libreta con Newsreader e Inter incluidas, los títulos en verde inglés y la patente como chapa (RN16, FR-017). "Preparando libreta…" en el botón, y la libreta cuando el server ya no tiene services (research R13).

**Independent Test**: descargar la libreta de un vehículo con 0, 1, 3 y 100 services, con y sin filtros, y abrirla en otro celular y en otra computadora que no tengan Guantera.

### Tests para User Story 8

- [x] T079 [P] [US8] Tests de la libreta en `client/__tests__/services/logbookPdfService.test.ts` (RN16, CA35, research R3, contrato de la libreta), con las TTF reales (T008):
  - **Tipografías**: las fuentes del PDF son Inter y Newsreader incrustadas: los `BaseFont` del documento incluyen `Inter` y `Newsreader`, con `FontFile2`. No queda Helvetica.
  - **Colores**: "Guantera", "Libreta de services" y cada "Service N.º X" en verde inglés (el operador `rg` con `rgb(31/255, 77/255, 58/255)` en el contenido), y el resto en tinta.
  - **Chapa**: la portada tiene un trazo sin relleno, con borde de 1,5 pt, alrededor de la patente.
  - **Lo de v1 sigue**: hojas A5, sin metadatos, los mismos bytes para el mismo contenido y una hoja por service.
  - **Caracteres**: "character set" pasa a Inter Regular y Bold: cada carácter de `supportedCharacters.ts` se codifica sin error.
  - **Textos adversos**:
    - se arman con el carácter de WinAnsi más ancho en Inter Regular, que el test busca con `widthOfTextAtSize`;
    - cada uno entra en una hoja con `LOGBOOK_WORK_DONE_MIN_SIZE` o más;
    - un texto común sigue saliendo en 11 pt.
- [x] T080 [P] [US8] Cobertura de glifos en `client/__tests__/assets/fonts.test.ts`, después de T008, que creó el archivo (research R3). Se comprueba con `@pdf-lib/fontkit`:
  - Inter Regular y Bold tienen glifo para cada carácter de `client/src/constants/supportedCharacters.ts`;
  - Newsreader SemiBold y Bold, para los textos fijos de la libreta (`appName`, `logbookSubtitle` y `recordHeading(n)`) y los dígitos;
  - los cinco `.woff2` están en `client/src/assets/fonts/`.
- [x] T081 [P] [US8] Tests de la descarga (RN5, FR-017, R13):
  - en `client/__tests__/pages/VehiclePage.test.tsx`, después de T065, que es el mismo archivo:
    - al tocar "Descargar libreta", el botón dice "Preparando libreta…" con `aria-disabled`, y dos toques arman una sola libreta;
    - si `GET /api/vehicles/:vehicleId` trae el vehículo sin services, la pantalla pasa a "Todavía no cargaste ningún service." y no se arma nada;
    - sin conexión, `downloadError` al lado del botón, en `role="alert"`;
  - en `client/__tests__/contexts/GuanteraProvider.test.tsx`: `fetchLatest` con el vehículo sin services reemplaza el vehículo abierto por esa respuesta.

### Implementación de User Story 8

- [x] T082 [US8] Libreta con tipografías en `client/src/services/logbookPdfService.ts`, según T079 y el contrato de la libreta. Depende de T079 y T080.
  - **Tipografías**:
    - `doc.registerFontkit(fontkit)`, y las cuatro TTF importadas con `?inline` y `embedFont(ttf, { subset: false })`;
    - Newsreader Bold para "Guantera", y Newsreader SemiBold para "Libreta de services" y "Service N.º X";
    - Inter Bold para la patente y los títulos de los datos, e Inter Regular para el resto.
  - **Colores**: verde inglés y tinta, con `rgb()`.
  - **Chapa**: con `drawSvgPath`, centrada como la patente: borde de 1,5 pt, esquinas de 3 pt, y 6 pt arriba y abajo y 10 pt a los costados.
  - **Constantes**: en `client/src/constants/vars.ts`, `LOGBOOK_ACCENT_RGB = [31, 77, 58]`, `LOGBOOK_INK_RGB = [28, 27, 25]` y las medidas de la chapa.
  - **Peor caso**: si no entra con 7 pt, bajar `LOGBOOK_WORK_DONE_MIN_SIZE` de a 0,5 pt hasta que entre, y anotar el valor en el paso 6 de `specs/001-libreta-services/contracts/libreta-pdf.md`.
- [x] T083 [US8] Descarga según T081, en `client/src/pages/VehiclePage/VehiclePage.tsx` y `client/src/contexts/GuanteraContext/GuanteraProvider.tsx`. Depende de T081.
  - "Descargar libreta" usa `pending` y `pendingLabel` `building`, en lugar del `role="status"` aparte (`download-status`).
  - `fetchLatest` reemplaza el vehículo abierto cuando el vehículo viene sin services, y la pantalla pasa a "Sin services".
  - `DownloadStatus`, en `client/src/types/states.ts`, queda en `"idle" | "building" | "error"`.

**Checkpoint**: se valida V8. Todas las historias están completas.

---

## Fase 11: Polish y cierre

**Propósito**: los controles de los dos paquetes, la imagen de producción, el recorrido de un agente, las verificaciones manuales del dueño (V1–V14 y las que vienen de 003) y el mantenimiento de CLAUDE.md y del mapa de specs (fase 10 del plan).

### Controles automáticos y del agente

- [x] T084 [P] Controles del client (quickstart.md "Controles automáticos"), en `client/`:
  - `npm run lint`, `npm run type-check`, `npm run test:coverage` (70 % o más) y `npm run build`;
  - los cinco `.woff2` quedan en `client/dist/assets/`, con hash en el nombre;
  - anotar el peso con gzip del chunk inicial y del de la libreta, que tiene que seguir fuera del inicial (research R19).
- [x] T085 [P] Controles del server, en `server/`: `npm run lint`, `npm run type-check`, `npm run test:coverage` (70 % o más) y `npm run build`.
- [x] T086 [P] Ningún valor suelto en los estilos (contracts/ui.md "Sistema visual", RN1, RN4, RN11):
  - `grep -rnE "#[0-9a-fA-F]{3,8}\b|rgb\(" client/src --include=*.css` solo encuentra `client/src/styles/global.css`;
  - ningún `.css` escribe una distancia de RN4 o una duración sin su variable;
  - ningún `.css` tiene comentarios, como pide el paso "Sin comentarios" de `.github/workflows/ci.yml`.
- [x] T087 Imagen de producción:
  - levantar `prod.docker-compose.yml` con `--build` y el `.env` de desarrollo;
  - `curl -sI` a la página y a un `.woff2` de `dist/assets`, en el puerto del client de `prod.docker-compose.yml`, muestra la CSP con `font-src 'self'` y el resto igual que en v3;
  - el `.woff2` tiene la caché inmutable.
- [x] T088 `nplus1 scan`, que viene de T069 de 003. Si sigue sin ver las rutas con `prefix: "/api"`, se anota como en v3, y el N+1 lo siguen controlando ESLint y los tests que cuentan consultas.
- [x] T089 Recorrido de un agente en Chrome de escritorio con lo que se puede probar ahí (fase 10.1 del plan).
  - Con `dev.docker-compose.yml`, Mailpit y los datos de prueba de quickstart.md.
  - Se recorren V2–V7 en la computadora y a 320 px con el modo dispositivo, V9 (b) y (d), V10 (a) y V13 en desarrollo.
  - Lo que se verificó se anota al final de esta lista, como en el cierre de 003.
  - Lo que falle se corrige con un test que falle antes.

### Verificaciones manuales de V1–V14 (las hace el dueño)

Cada una con el "Cómo" y el "Resultado esperado" de su fila en [quickstart.md](./quickstart.md#escenarios-de-validación).

- [ ] T090 V1 (US1): en el celular de referencia y en el iPhone, con el teléfono en inglés para CL20.
- [ ] T091 V2 (US2): en el celular y en la computadora. Incluye todas las formas de cerrar cada confirmación y actualizar con una abierta.
- [ ] T092 V3 (US3), con SC-001 en AD 100 AA.
- [ ] T093 V4 (US4), con el PDF para CA28.
- [ ] T094 V5 (US5).
- [ ] T095 V6 (US6): en Chrome, Firefox y Safari de Mac, con la letra del navegador en "Grande".
- [ ] T096 V7 (US7): con "Slow 4G", "Offline", "reducir el movimiento" y dos dispositivos para el escenario 13.
- [ ] T097 V8 (US8): con Acrobat Reader o `pdffonts`, en un celular y en una computadora sin las tipografías.
- [ ] T098 V9, el sistema visual: Lighthouse, axe DevTools, el cuentagotas, el modo oscuro y Rendered Fonts.
- [ ] T099 V10, la accesibilidad: teclado, TalkBack, VoiceOver, la letra al 200 % a 320 px y los gestores de contraseñas.
- [ ] T100 V11, el rendimiento en el celular de referencia (SC-002, SC-003, SC-008, SC-010).
- [ ] T101 V12, la prueba de 1.000 dueños con el script de k6 de esta rama, con el chequeo de `lastRecord` (T016).
- [ ] T102 V13, las tipografías sin terceros, en el entorno armado como producción.
- [ ] T103 V14: los criterios de v1–v3 que siguen vigentes, con la tabla "Cómo leer los escenarios de v3 en v4".

### Verificaciones que vienen de 003 (las hace el dueño)

Cada una según su fila en [quickstart.md](./quickstart.md#verificaciones-que-vienen-de-003). Las que repiten un V de arriba se pueden marcar juntas.

- [ ] T104 T077 de 003: V1–V8 de v3 (dentro de V14) y V1–V7 de esta guía, en el celular de referencia y en la computadora, con dos dispositivos reales y con "Slow 4G" y "Offline" reales.
- [ ] T105 T078 de 003: V14 con las libretas de 0, 1, 3 y 100 services (T167 de v2 y T096 de v1), más V8.
- [ ] T106 T079 de 003: V9 de v2 en producción (T168 de v2), con los headers de `/api/vehicles/<id>`, más V13 (CSP con `font-src 'self'`).
- [ ] T107 T080 de 003: V10 de v2 con el SMTP real, en Gmail y en Outlook (T169 de v2). Un enlace usado muestra "Este enlace ya no sirve".
- [ ] T108 T081 de 003: V11 de v2 con la tabla de v3 (T170 de v2 y T098 de v1), más V11.
- [ ] T109 T082 de 003: V12. La prueba de 1.000 dueños mide "Mis vehículos" con el último service.
- [ ] T110 T083 de 003: V13 de v2 en producción con `BACKUP_ENABLED=true`, y V12 de v3 (T172 de v2).
- [ ] T111 T084 de 003: V14 de v2 con Uptime Kuma (T173 de v2).
- [ ] T112 T085 de 003: V15 de v2 después de V1–V5 (T174 de v2). El registro de actividad sigue sin patentes, services ni búsquedas.
- [ ] T113 T086 de 003: V16 de v2 sobre las pantallas de v4 (T175 de v2 y T099 de v1), más V9 y V10, con la comprobación de T178 de v2 en el celular, Safari y Firefox.
- [ ] T114 T087 de 003: V17 de v2, con una libreta de cada vehículo (T176 de v2 y T100 de v1), más V8.
- [ ] T115 T088 de 003: la revisión de la línea de FR-011 de v2 por alguien que sepa de la ley 25.326, antes de publicar (T177 de v2). Si cambia el texto, se cambia primero en la spec.
- [ ] T116 T089 de 003: la comprobación de T004 de v2 al commitear. Un archivo mal formateado en `client/` y otro en `server/` se corrigen en el pre-commit.

### Mantenimiento

- [x] T117 Actualizar CLAUDE.md con las decisiones de diseño y convenciones nuevas de esta feature, una línea por decisión, con referencia a la spec (p. ej. '[003] …'). No agregar entradas por agregar: solo información transversal y relevante para futuras features. Candidatas (del plan):
  - `[004]` Sistema visual: los colores de RN1, los espacios de RN4 y la duración de RN11 son variables de `client/src/styles/global.css`; ningún `.css` escribe un valor suelto. Raíz `100%` (16 px con la letra normal) y cortes en `40em` y `64em`.
  - `[004]` Tipografías Inter y Newsreader recortadas a WinAnsi + "←" y servidas por Guantera: WOFF2 en la web y TTF en la libreta. CSP `font-src 'self'`.
  - La línea `[001]` de la libreta pasa a decir: pdf-lib con Inter y Newsreader incluidas (`@pdf-lib/fontkit`, TTF con `?inline`) desde `[004]`; siguen solo los caracteres WinAnsi.
  - `[004]` Botones con `Action` y su `variant` (los cinco tipos de RN5); íconos solo de `lucide-react`, con `aria-hidden`.
  - `[004]` Las ventanas tienen dirección propia y son rutas hijas de su pantalla, dentro de `Window` (`<dialog>`); se cierran con `goBack`. Las confirmaciones agregan una entrada al historial (`useConfirmHistory`).
  - `[004]` Avisos y mensajes fijos en `NoticeContext`, nunca en el estado de la dirección. "← Mis vehículos" es un enlace a `#/`.
  - `[004]` `GET /api/me` trae `lastRecord` de cada vehículo en la misma sentencia. La búsqueda y el filtro corren en el client (`filterServiceRecords`).
  - La convención de la raíz de 16 px de CLAUDE.md ("CSS en `rem` (raíz de 16 px)") pasa a decir raíz `100%`.

  En ese mismo paso, actualizar `specs/README.md`: la fila de 004 (número, nombre, qué aporta, estado y rama), las filas de 001, 002 y 003 si cambia su estado, las notas `001 -> 004`, `002 -> 004` y `003 -> 004`, y el fuera de alcance acumulado.

**Implementación (2026-12-01)**: T001–T089 y T117 hechas por un agente en la rama `004-diseno-busqueda`, sin commitear. T090–T116 quedan para el dueño.

- **Controles (T084–T088)**:
  - `client/`: lint, type-check y build pasan; 1.122 tests; cobertura (sentencias / ramas / funciones / líneas) 97,73 / 89,29 / 99,40 / 98,79 %. Los cinco `.woff2` quedan en `dist/assets/` con hash.
  - Peso con gzip: chunk inicial `index-*.js` 103,20 kB (97,07 kB en v3) y CSS 3,72 kB. El de la libreta, `logbookPdfService-*.js`, sigue afuera del inicial, pero pasa de 178,47 kB a 604,72 kB: `@pdf-lib/fontkit` pesa 714 kB minificado y las cuatro TTF van adentro con `?inline`. Hay que medir SC-009 (libreta de 100 services en menos de 3 s) en el celular de referencia (V8 y V11).
  - `server/`: lint, type-check, build y 374 tests pasan; cobertura 96,02 / 88,64 / 96,47 / 96,58 %.
  - T086: ningún color fuera de `global.css`, ninguna distancia de RN4 suelta y ningún comentario en los `.css`.
  - T087: la imagen de producción (con un nombre de proyecto aparte, para no tocar la de desarrollo) responde con `font-src 'self'` en la página, en `/assets/*.woff2` y en `/api`, el resto de la CSP igual que en v3, y los `.woff2` con `font/woff2` y la caché inmutable. En Chrome, las tipografías salen de `/assets/` del mismo origen, cada pantalla baja solo los cortes que usa y la consola no muestra violaciones de la CSP.
  - T088: `nplus1 scan` (modo `tests`) sigue sin capturar tráfico, como en T069 de 003. El N+1 lo siguen controlando ESLint y los tests que cuentan consultas: `GET /api/me` hace 2 sentencias con 0, 1 y 20 vehículos de 100 services.
- **Recorrido en Chrome de escritorio (T071 y T089)**, con `dev.docker-compose.yml`, la cuenta de prueba `v4-agente@guantera.test` (creada y confirmada por Mailpit) y los datos de quickstart.md. Los anchos de 320, 375 y 800 px se probaron con `<iframe>` del mismo origen, porque la ventana del navegador estaba maximizada:
  - **V2**: la confirmación de A 123 BCD dice "No se puede deshacer." y la de AD 100 AA "También se borran sus 100 services. …"; el foco arranca en Cancelar, que cierra sin cambiar nada y saca la entrada del historial. En el celular es una tarjeta centrada con "Eliminar vehículo" arriba.
  - **V3**: "rotacion" y "cano" encuentran, "cambio aceite" da 2, "aceite correa" da "No hay services que coincidan." y solo espacios muestra todo sin contador.
  - **V4 y V5**: "aceite" con 2026 da "Mostrando 2 de 12 services"; al agregar un service queda "Mostrando 2 de 13 services" con "Service guardado.", los filtros siguen y el último service pasa a la fecha de hoy.
  - **V6**: 3, 2 y 1 tarjetas por fila; el email largo se corta con "…" sin tapar "Cerrar sesión"; el fondo no cierra la ventana; Escape la cierra y devuelve el foco al botón; al actualizar con la ventana abierta, vuelve a abrirse sobre su pantalla. Con la letra raíz al 125 % no hay desplazamiento de costado a 320 px (la opción "Grande" del navegador la tiene que probar el dueño, porque mueve los cortes en `em`).
  - **V8**: la libreta de 100 services, armada en la página sin descargar el archivo, tarda 334 ms en esta computadora y pesa 155 kB, con 101 hojas y sin Helvetica.
  - **V9 (b) y (d)**: los colores calculados son los de RN1; los títulos y "Guantera" en Newsreader, el resto en Inter, y los montos y kilómetros con dígitos de ancho fijo.
  - **V10 (a) parcial**: el anillo verde de 2 px, separado 2 px; las ventanas son modales, con el foco en el primer campo y la pantalla de abajo sin desplazarse.
  - **V13 en desarrollo**: todos los pedidos van al origen de Guantera.
- **Corregido durante el recorrido** (solo `.css`): la ventana ocupaba todo el alto en la computadora (`height: fit-content`); "Descargar libreta" se cortaba a mitad de palabra a 320 px (menos relleno a los costados en el celular); "Cerrar sesión" pasaba a dos renglones con un email largo.
- **Decisiones al implementar** (no cambian la spec):
  - T003: Newsreader no tiene "←" en ninguna versión, así que solo las tres Inter lo tienen; la flecha de "← Mis vehículos" se dibuja con Inter. Inter 4.1 tampoco tiene U+00AD (guion blando), que RN4 de v1 acepta: después de `pyftsubset` se mapeó a su guion en los cinco archivos de Inter (`cmap[0xAD] = cmap[0x2D]` con fontTools), así la libreta lo imprime como "-", igual que Helvetica en v1.
  - T019: los tests de `useConfirmHistory` usan `MemoryRouter` en lugar de `createMemoryRouter`, porque los routers de datos necesitan `Request`, que jsdom no tiene. La app usa `HashRouter`, que también es declarativo.
  - `NotFoundPage` usa `StateCard` con su título en un `<h1>` que recibe el foco (prop `headingLevel`); "Ir a Mis vehículos" reemplaza la dirección, como en CL8 de v3.
  - Las regiones `role="status"` y `role="alert"` que existen siempre llevan la clase `.live-region`, que las saca de la disposición mientras están vacías. Los mensajes que aparecen y desaparecen (`saveError`, `downloadError`, `ScreenAlert`) se dibujan solo cuando hay texto.
  - En ventanas y confirmaciones la acción va primero en el código: arriba en el celular y a la derecha en la computadora (`row-reverse`).
  - Los adversos de la libreta se arman con "‰" (U+2030), el carácter más ancho de Inter Regular, y entran con 7 pt o más: `LOGBOOK_WORK_DONE_MIN_SIZE` sigue en 7.
- **Para el dueño**: T090–T116, en especial medir el peso nuevo de la libreta en el celular de referencia (V8, V11), la opción "Grande" del navegador (V6) y "Slow 4G", "Offline" y "reducir el movimiento" (V7). La base de desarrollo tiene la cuenta `v4-agente@guantera.test` con los vehículos AB 123 CD, AC 456 EF, A 123 BCD y AD 100 AA.

---

## Fase 12: Cambio de tipografías (aclaración del dueño del 2026-12-01)

**Goal**: sacar Newsreader, que con serifa hacía que Guantera pareciera un diario. Inter para todo, títulos incluidos, y Barlow Semi Condensed Bold solo para "Guantera" y la chapa, en la web y en la libreta (Clarifications del 2026-12-01, RN2, RN16, research R2 y R3). El dueño lo eligió entre cuatro opciones compuestas lado a lado. Reemplaza lo de Newsreader de T003, T004, T006, T032, T035 y T079–T082 (y de la Fase 10), y las líneas de tipografías de T117 y de su nota de implementación.

- [x] T118 Spec y documentos, antes que el código:
  - `spec.md`: Clarifications (Session 2026-12-01), escenario 1 de la User Story 1, escenarios 2 y 3 de la User Story 8, la fila de la libreta en "Cambios sobre v1, v2 y v3", RN2 (las dos tipografías, la tabla y la chapa), RN16 y Assumptions;
  - research R1, R2 y R3 (con el comando de recorte de Barlow), data-model.md "Archivos de tipografías", contracts/ui.md, plan.md y quickstart.md (V8 y V9);
  - `specs/001-libreta-services/contracts/libreta-pdf.md` (fuentes, portada, hoja de cada service y el enlace a R3) y `specs/README.md`.
- [x] T119 [P] Tipografías en `client/src/assets/fonts/` (research R2):
  1. En la carpeta temporal de T003, bajar `BarlowSemiCondensed-Bold.ttf` y su `OFL.txt` del repositorio de Google Fonts (`ofl/barlowsemicondensed`). Los originales no entran al repo.
  2. Recortar Barlow con el comando de R2, con y sin `--flavor=woff2`: `barlow-semi-condensed-700.woff2` y `barlow-semi-condensed-700.ttf`.
  3. Recortar Inter SemiBold con el comando de Inter de R2, sin `--flavor`: `inter-600.ttf`, con el guion blando mapeado al guion como en T003.
  4. Copiar sin cambios la licencia como `OFL-Barlow.txt`, y borrar los cuatro archivos `newsreader-*` y `OFL-Newsreader.txt`.
- [x] T120 [P] Tests primero, que tienen que fallar antes de T121 y T122:
  - `client/__tests__/assets/fonts.test.ts`: Inter Regular, SemiBold y Bold tienen glifo para cada carácter admitido y para "←"; Barlow Semi Condensed Bold, para `appName` y para todo lo que admite una patente (A–Z, 0–9 y espacio); los WOFF2 son `inter-400`, `inter-600`, `inter-700` y `barlow-semi-condensed-700`, y no queda ningún archivo de Newsreader.
  - `client/__tests__/services/logbookPdfService.test.ts`: los `BaseFont` son Inter (Regular, SemiBold y Bold) y BarlowSemiCondensed-Bold, con `FontFile2`, sin Newsreader ni Helvetica; "Guantera" y la patente de la portada en Barlow; "Libreta de services" y "Service N.º X" en Inter SemiBold y en verde inglés.
- [x] T121 Web (RN2). Depende de T119:
  - `client/src/styles/fonts.css`: cuatro `@font-face`, `"Inter"` en 400, 600 y 700 y `"Barlow Semi Condensed"` en 700.
  - `client/src/styles/global.css`: `--font-serif` pasa a `--font-plate: "Barlow Semi Condensed", "Arial Narrow", sans-serif`; `h1` y `h2` quedan con la letra de `body` y `font-weight: 600`.
  - `--font-plate` en `.app-header__brand`, `.auth-card__brand` y `.plate`; `.state-card__title` queda con la letra de `body`.
  - `client/vite.config.ts`: `build.assetsInlineLimit` deja siempre afuera los `.woff2`. El de Barlow pesa menos de 4 kB, y Vite lo incrustaría en el CSS como `data:`, que `font-src 'self'` bloquea.
- [x] T122 Libreta (RN16). Depende de T119 y T120:
  - `client/src/services/logbookPdfService.ts`: "Guantera" y la patente de la portada en Barlow Semi Condensed Bold; "Libreta de services" y "Service N.º X" en Inter SemiBold; el resto como estaba.
  - `LOGBOOK_PLATE_CAP_HEIGHT_RATIO` pasa a `700 / 1000`, la altura de las mayúsculas de Barlow Semi Condensed.
- [x] T123 Controles, como T084–T088: lint, type-check, tests, cobertura de 70 % o más y build en `client/`, con el peso nuevo del chunk de la libreta; y en Chrome de escritorio, V9 (d) y las fuentes de la libreta de V8.
- [x] T124 CLAUDE.md: las líneas `[001]` de la libreta y `[004]` de tipografías pasan a Inter y Barlow Semi Condensed; y la fila de 004 en `specs/README.md`.

**Implementación de la Fase 12 (2026-12-01)**: T118–T124 hechas por un agente, sin commitear.

- **Archivos**: `barlow-semi-condensed-700.woff2` pesa 3,8 kB y su TTF 8,4 kB, con 43 caracteres (mayúsculas, dígitos, espacio y las letras de "Guantera"); `inter-600.ttf`, 33,8 kB, tiene los mismos caracteres que las otras TTF de Inter, con el guion blando mapeado. Se borraron los cuatro archivos de Newsreader y su licencia.
- **Controles**: lint y type-check pasan; 1.126 tests; cobertura 97,68 / 89,29 / 99,10 / 98,74 %. En el build quedan cuatro `.woff2` en `dist/assets/` y el CSS no tiene ningún `data:`. El chunk de la libreta baja de 604,72 kB a 572,95 kB con gzip; el inicial y el CSS no cambian (103,19 kB y 3,72 kB).
- **Encontrado en el build**: Vite incrustaba el `.woff2` de Barlow en el CSS como `data:`, porque pesa menos de 4 kB, y en producción `font-src 'self'` lo habría bloqueado. Se corrigió en `vite.config.ts` (T121) y se comprobó en `dist/`.
- **En Chrome de escritorio (V9 (d) y V8)**: la página baja solo Inter 400 y 600 y Barlow Semi Condensed 700, ningún pedido de Newsreader; "Guantera" y las chapas en Barlow, títulos, textos y botones en Inter. La libreta de AC 456 EF, armada en la página sin descargarla, tarda 91 ms y pesa 69 kB: "Guantera" y la chapa en Barlow, centrada en su recuadro, y "Libreta de services" y "Service N.º 1" en Inter SemiBold verde.

---

## Fase 13: Paleta "Patente Mercosur" (aclaración del dueño del 2026-12-01)

**Goal**: cambiar la paleta de papel y verde inglés, muy vista en páginas hechas con inteligencia artificial, por la de la patente Mercosur: blanco, tinta y el azul de su franja (#0B3A8E, azul patente) sobre gris claro. El encabezado es una franja azul y cada chapa lleva la franja arriba, en la web y en la libreta (Clarifications del 2026-12-01, RN1, RN2, RN5 y RN16; research R1 y R3). El dueño la eligió entre cuatro paletas compuestas lado a lado. Los nombres de las variables no cambian; reemplaza los valores de color de T004 y de la Fase 10.

- [x] T125 Spec y documentos, antes que el código: `spec.md` (Clarifications, el resumen, los escenarios con colores, RN1 con sus contrastes, la chapa de RN2, RN5 y RN16), research R1 (variables y tabla de contrastes), R3 (colores y franja de la chapa), R11 y R18, contracts/ui.md (chapa, `AppHeader` y foco), plan.md, quickstart.md (V2, V8 y V10), el contrato de la libreta de 001 y `specs/README.md`.
- [x] T126 Tests primero, que tienen que fallar antes de T128: en `client/__tests__/services/logbookPdfService.test.ts`, los títulos en azul patente (11, 58, 142) y el texto en tinta (17, 20, 24); la chapa de la portada sigue con borde de tinta de 1,5 pt y suma un relleno en azul patente, su franja.
- [x] T127 Web (RN1, RN2 y RN5):
  - `client/src/styles/global.css`: los trece colores de RN1. El borde de campo es #7D838E (3,43 a 1 sobre el fondo).
  - `client/src/components/AppHeader/AppHeader.css`: fondo `--color-accent` sin línea abajo; "Guantera", el email y "Cerrar sesión" en `--color-surface`; "Cerrar sesión" engrosa su subrayado al pasar el mouse; el anillo de foco en `--color-surface`; `saveError` sobre una franja `--color-surface`, porque el rojo no se lee sobre el azul.
  - `client/src/components/Plate/Plate.css`: la franja con `box-shadow: inset 0 var(--space-1) 0 var(--color-accent)` y el relleno de arriba en `--space-2`. La chapa gris de `VehicleScreenSkeleton` toma el alto nuevo.
- [x] T128 Libreta (RN16). Depende de T126:
  - `client/src/constants/vars.ts`: `LOGBOOK_ACCENT_RGB` (11, 58, 142), `LOGBOOK_INK_RGB` (17, 20, 24) y `LOGBOOK_PLATE_BAND_HEIGHT` = 3 pt.
  - `client/src/services/logbookPdfService.ts`: antes del borde de la chapa, la franja como trazado relleno en azul patente con las esquinas de arriba redondeadas; la chapa crece 3 pt hacia arriba y la patente no se mueve.
- [x] T129 Controles, como T123: lint, type-check, tests, cobertura y build en `client/`; y en Chrome de escritorio, el encabezado, las chapas, los botones, el foco y la portada de la libreta.
- [x] T130 La fila de 004 en `specs/README.md`. CLAUDE.md no cambia: su línea `[004]` del sistema visual ya dice que los colores son variables de `global.css`.

**Implementación de la Fase 13 (2026-12-01)**: T125–T130 hechas por un agente, sin commitear.

- **Controles**: lint y type-check pasan; 1.127 tests; cobertura 97,69 / 89,29 / 99,11 / 98,74 %. Ningún `.css` fuera de `global.css` escribe un color. Con gzip, el CSS pasa de 3,72 kB a 3,78 kB; el chunk inicial (103,20 kB) y el de la libreta (573,01 kB) no cambian.
- **En Chrome de escritorio**, sobre la base de desarrollo: el encabezado es azul (11, 58, 142) con "Guantera", el email y "Cerrar sesión" en blanco, y el anillo de foco es blanco; el fondo es #F3F3F1; las chapas llevan la franja de 4 px y miden 38,5 px de alto en las tarjetas; botón principal azul. La portada de la libreta, armada en la página sin descargarla: títulos en azul patente y la chapa con su franja, centrada.

---

## Fase 14: Espacios de los formularios (aclaración del dueño del 2026-12-01)

**Goal**: achicar el espacio entre un campo y el siguiente y entre los enlaces de abajo, que el dueño vio de más en el inicio de sesión, sin perder la línea fija de pista de RN6 ni las áreas táctiles de 44 px (Clarifications del 2026-12-01, RN4). Reemplaza el `--space-3` entre campos de T005 y T069 y el `--space-2` entre enlaces de T069.

- [x] T131 Spec y contrato: RN4 y Clarifications en `spec.md`, y las pantallas sin sesión en contracts/ui.md.
- [x] T132 CSS:
  - `gap: var(--space-2)` en los formularios con campos: `login-page__form`, `signup-page__form`, `recover-password-page__form`, `new-password-page__form` y `window__form`; y en `service-record-form-page__row`, `var(--space-2) var(--space-3)`, así las dos columnas siguen a 16 px.
  - Sin `gap` en las listas de enlaces de las seis pantallas sin sesión.
- [x] T133 Comprobación en Chrome de escritorio, en `127.0.0.1` para no tocar la sesión del dueño en `localhost`: en el inicio de sesión hay 32 px del campo Email a la etiqueta Contraseña (antes 40), 8 px de la etiqueta al campo y 32 px del último campo al botón; al tocar "Entrar" vacío aparecen "Ingresá tu email." e "Ingresá tu contraseña." y el botón no se mueve. Los enlaces miden 44 px de alto, con 24 px entre sus textos. En "Creá tu cuenta", la línea de FR-011 de v2 queda a 8 px del botón. Solo cambian `.css`, así que los tests de Jest no cambian.

---

## Fase 15: Línea de pista solo cuando hace falta (aclaración del dueño del 2026-12-01)

**Goal**: que la línea de pista no ocupe lugar en los campos sin pista mientras no haya un error, como pidió el dueño al ver la Fase 14 (Clarifications del 2026-12-01, RN4 y RN6). Reemplaza lo de los campos de la Fase 14 (los 8 px debajo de la línea); lo de los enlaces sigue.

- [x] T134 Spec y documentos: RN4, RN6 y Clarifications en `spec.md`; research R5, contracts/ui.md y plan.md.
- [x] T135 CSS:
  - `.text-field__hint:empty` y `.password-field__hint:empty` con `display: none`. `DateField` usa la clase de `TextField`; `WorkDoneField` siempre tiene pista y su línea es una región `aria-live`, así que no cambia. El `<p>` sigue en el DOM, así que `aria-describedby` no cambia.
  - Los formularios vuelven a `gap: var(--space-3)`: `login-page__form`, `signup-page__form`, `recover-password-page__form`, `new-password-page__form`, `window__form` y `service-record-form-page__row`.
- [x] T136 Comprobación en Chrome de escritorio, en `127.0.0.1`: en el inicio de sesión hay 16 px del campo Email a la etiqueta Contraseña y del último campo al botón; al tocar "Entrar" vacío aparecen los dos errores y el formulario crece un renglón por cada uno. En "Creá tu cuenta", "Entre 8 y 64 caracteres." sigue debajo de Contraseña. Los tests de los campos pasan sin cambios.

---

## Fase 16: Cierre (2026-12-01)

**Goal**: probar en Chrome de escritorio todo lo que se puede probar ahí, corregir lo que aparezca y cerrar la spec. Lo manual pasa a la próxima spec.

- [x] T137 Bug encontrado en el recorrido de cierre: al pasar de una ventana de service a otra cambiando la dirección (de `services/:id/editar` a la de otro service, o entre `services/nuevo` y `services/:id/editar`), React reusaba el mismo `ServiceRecordFormPage` y la ventana conservaba los datos de la anterior. "Guardar" podía escribir en un service los datos de otro, y de "Agregar service" a "Editar service" se veía "No encontramos lo que buscás.". Primero un test en `client/__tests__/router/GuanteraRouter.test.tsx`, que falló; después `VehiclePage` y, para que las dos pantallas sigan la misma regla, `MyVehiclesPage` dibujan `<Outlet key={pathname} />`, así cada dirección monta su ventana de cero. Corregir patente no tenía el problema, porque `VehicleRoute` ya monta la pantalla con `key={vehicleId}`.

**Cierre (2026-12-01)**: el dueño dio por terminada esta spec, sin commitear todavía (el commit lo hace el dueño). Antes, un agente probó en Chrome de escritorio todo lo que se puede probar ahí, con `dev.docker-compose.yml` y la cuenta de prueba `v4-agente@guantera.test` en `localhost` (el server rechaza otro origen con `forbiddenOrigin`, así que se usó la misma dirección que el dueño). Se sumaron en la base de desarrollo, subiendo `vehicle_count` en la misma sentencia, AE 100 AB con 1 service, AE 500 AB con 5 (uno de 500 caracteres en 20 renglones) y AF 999 AA con 1.000. T090–T116 quedan sin marcar: lo que necesita al dueño, dispositivos reales o producción pasa a la próxima spec (lista de abajo).

- **Controles**: lint, type-check y build del client; 1.128 tests, con cobertura 97,69 / 89,29 / 99,11 / 98,74 %. El server no cambió desde su última corrida (374 tests). Peso con gzip: chunk inicial 103,27 kB, CSS 3,79 kB y libreta 573,01 kB.
- **Ya verificado por un agente en Chrome de escritorio**:
  - **V9 (a), (b) y (d)**, con axe-core (el de `node_modules` del proyecto) y un recorrido de los colores calculados, en "Mis vehículos", las ventanas Agregar vehículo, Eliminar tu cuenta, Agregar service, Editar service y Corregir patente, los vehículos con 0, 2, 5, 13, 100 y 1.000 services, la confirmación abierta, "No encontramos lo que buscás." (vehículo y service) y las seis pantallas sin sesión: ninguna falla de contraste ni de WCAG 2.1 A/AA; todos los colores, bordes y rellenos son de RN1; "Guantera" y las chapas en Barlow Semi Condensed y el resto en Inter. La única marca de axe es `autocomplete-valid` (ver "Para decidir").
  - **V2**: como mucho un botón azul con fondo por pantalla o ventana, y los rojos solo para eliminar; la confirmación no tiene botón principal. Los textos de RN8 con 0, 1, 5, 100 y 1.000 ("sus 1.000 services"), con el foco en Cancelar. Cancelar, Escape y Atrás del navegador la cierran sin eliminar nada y sin salir del vehículo, y el foco vuelve al botón; al actualizar con una abierta, no vuelve.
  - **V3**: "correa" en AD 100 AA da "Mostrando 25 de 100 services" y empieza por el más reciente (15/05/2023); "N.º 99" en AF 999 AA da "Mostrando 19 de 1.000 services" (cada palabra se busca por separado) en 160 ms en esta computadora; solo espacios muestra los 1.000 sin contador; el texto de 500 caracteres en 20 renglones se ve completo en su tarjeta.
  - **V4 y V5**: "Mostrando 1 de 1 service"; al pasar un service a 2025 aparece el año, y al eliminar el único de 2025 el filtro vuelve a "Todos los años" y el año desaparece de la lista. "Último" se actualiza al editar, eliminar y agregar; con dos del mismo día gana el de más km (CL7).
  - **V6 y V10 (c)**, con la app en marcos de 320, 375, 800 y 1.280 px, a 320 px con la letra al 200 % y a 1.280 px con la letra al 125 % (como la opción "Grande" de Chrome): sin desplazamiento de costado, nada cortado ni afuera de la pantalla y todos los controles de 44 px o más; una, dos y tres tarjetas por fila.
  - **V7**, con la red lenta simulada con `docker pause` del server y sin conexión con `docker stop`, como en 002 y 003: tarjetas grises con "Cargando…" en "Mis vehículos", nunca la pantalla en blanco; al entrar directo a un vehículo, el encabezado con solo "Guantera", "← Mis vehículos" y la chapa gris; "No se pudo cargar." con Reintentar, que anda cuando vuelve el server; "Guardando…" con `aria-disabled`, "No se pudo guardar. Revisá tu conexión e intentá de nuevo." con lo escrito y, con el server de vuelta, un solo service guardado. Los avisos "Service actualizado.", "Service guardado." y "Service eliminado." se van a los 3 s. "Este service fue eliminado desde otro dispositivo." y "Este vehículo fue eliminado desde otro dispositivo." (con otro dispositivo simulado por pedidos directos con la misma sesión) quedan en rojo hasta la próxima acción, y "← Mis vehículos" llega en un toque (FR-018, bug de T076 de 003); Atrás vuelve al vehículo. Con 20 vehículos, "Agregar vehículo" muestra "Llegaste al máximo de 20 vehículos." sin abrir la ventana.
  - **V8**, con las libretas armadas por la app y tomadas antes de guardar el archivo: A 123 BCD sin botón; AB 123 CD, AE 500 AB, AD 100 AA y AF 999 AA con su nombre de archivo, una hoja A5 por service más la portada (3, 5, 101 y 1.001), Inter Regular, SemiBold y Bold y Barlow Semi Condensed Bold incrustadas y sin metadatos; "Preparando libreta…" con `aria-disabled` y un solo archivo por toque; 0,4 s con 100 services y 1,6 s con 1.000 en esta computadora.
  - **V10 (a)**, solo con el teclado: anillo azul de 2 px en cada control, Enter abre la ventana con el foco en Fecha, Tab no sale de la ventana y Escape la cierra y devuelve el foco al botón.
  - **V13**: en desarrollo, ningún pedido a otro dominio y ninguna falla en la consola. Con la imagen de producción del client (con su nginx, en otro puerto): CSP con `font-src 'self'`, HSTS, `nosniff` y `Referrer-Policy`; las cuatro tipografías como `/assets/*.woff2` con `font/woff2` y caché inmutable, el CSS sin `data:`, y las pantallas sin sesión con Inter y Barlow cargadas sin violaciones de la CSP.
  - **Cerrar sesión** lleva a "Iniciá sesión" y Atrás no muestra datos.
  - **V15 de v2, en desarrollo**: el registro de actividad guarda solo eventos de cuenta con email e IP, y ni el registro ni la salida del server tienen patentes, services ni búsquedas.
- **Pasa a la próxima spec**:
  - V1 entera, en el celular de referencia y en el iPhone, con el teléfono en inglés (calendario, CL19, CL20 y "Slow 4G");
  - V2 en el celular: Atrás de Android, el gesto de Atrás del iPhone y la confirmación como tarjeta centrada;
  - V3, V4 y V5 en el celular de referencia, con SC-001;
  - V6 en Firefox y Safari de Mac, y con la opción "Grande" real del navegador (acá se emuló con la letra raíz al 125 %);
  - V7 con el throttling real de DevTools ("Slow 4G" y "Offline"), "reducir el movimiento" del sistema y dos dispositivos reales;
  - V8: abrir las libretas con Acrobat Reader o `pdffonts`, en un celular y en una computadora sin las tipografías, y el tiempo en el celular de referencia (SC-009, con el chunk de 573 kB);
  - V9 (a) con Lighthouse y (c), el modo oscuro del dispositivo;
  - V10 (b) TalkBack y VoiceOver, (c) el tamaño de texto real de Android y (d) los gestores de contraseñas de Chrome y Safari;
  - V11, el rendimiento en el celular de referencia; V12, la prueba de 1.000 dueños con k6; V13 y V14 en el entorno de producción completo;
  - T104–T116 (las de 003, con las de 002): producción con el SMTP real, las copias, Uptime Kuma, el registro con IPs reales, la revisión legal de FR-011 de v2 y la comprobación del pre-commit al commitear;
  - T069 de 003: `nplus1 scan` no ve las rutas con `prefix: "/api"`.
- **Para decidir en la próxima spec**: axe marca `autocomplete-valid` en el Email de iniciar sesión, crear cuenta y recuperar la contraseña, porque es `type="email"` con `autocomplete="username"` (decisión de v2, para que los gestores de contraseñas completen el email y la contraseña juntos). El propósito del campo está declarado, así que no es una falla de WCAG 1.3.5, pero HTML asocia `username` a los campos de texto. Cambiarlo a `autocomplete="email"` o a `type="text"` con `inputmode="email"` puede cambiar cómo completan los gestores (V10 (d)).
- **Datos de prueba**: la base de desarrollo queda con la cuenta `v4-agente@guantera.test` y sus vehículos AB 123 CD, AC 456 EF, A 123 BCD, AD 100 AA, AE 500 AB y AF 999 AA, que sirven para las verificaciones de la próxima spec. La sesión de desarrollo del dueño en este Chrome se reemplazó por la de prueba y quedó cerrada: hay que volver a entrar.

**Reapertura (2026-12-01)**: el mismo día del cierre, el dueño reabrió esta spec para auditar los espaciados, la escala tipográfica y la proporción de los botones en celular, tablet y computadora, contra Material Design 3, las Human Interface Guidelines de Apple y WCAG 2.1. El análisis, medido en Chrome, está en [auditoria-ui.md](./auditoria-ui.md). Los cambios se hacen cuando el dueño los autorice, primero en la spec. Lo que pasa a la próxima spec sigue igual.

---

## Fase 17: Espaciados, escala tipográfica y botones (auditoría del 2026-12-01)

**Goal**: aplicar los doce hallazgos de [auditoria-ui.md](./auditoria-ui.md), que el dueño autorizó completos (Clarifications del 2026-12-01; RN2 a RN6). Solo cambian valores visuales: ni textos ni comportamiento.

- [x] T138 Spec y documentos: Clarifications, RN2 (tabla por tamaño de pantalla e interlineados), RN3 (encabezado azul alineado con la columna, botones del vehículo y de los formularios en el celular, ventana del service de 560 px), RN4 (distancias por tamaño), RN5 (48 px con pantalla táctil, relleno de los botones) y RN6 (alto de los campos); contracts/ui.md y research R1. RN3 todavía decía que el encabezado era blanco con una línea abajo, de antes de la Fase 13.
- [x] T139 `client/src/styles/global.css`: tamaños por uso (`--font-size-title`, `--font-size-plate-title`, `--font-size-heading`, `--font-size-auth-title`, `--font-size-brand`, `--font-size-card-plate`, `--font-size-card-data`), `--measure`, distancias por uso (`--screen-top`, `--section-gap`, `--footer-gap`, `--card-gap`, `--action-padding-inline`) que cambian en 40em y 64em, y `--control-height` de 3 rem con `any-pointer: coarse`. `h1`, `h2` y `.screen` los usan.
- [x] T140 Componentes y pantallas: `Action` (relleno lateral y 16 px del lado del ícono; los de texto con ancho mínimo igual al alto), `Plate`, `AppHeader` y `Toast` alineados con la columna desde 64em, `AuthCard` (marca y lema agrupados, título más grande, botones a todo el ancho en el celular), `Window`, `ConfirmDialog` y `StateCard` (títulos), `ServiceRecordItem` (fecha, costo y medida de "Qué se hizo"), listas de tarjetas y esqueletos, `VehiclePage` (botones apilados en el celular) y la ventana del service de 35 rem.
- [x] T141 Controles: lint, type-check, tests, cobertura y build en `client/`.
- [x] T142 Comprobación en Chrome de escritorio a 320, 375, 820, 1.280 y 1.440 px, con las mismas medidas de la auditoría, más axe y los colores de RN1.
- [x] T143 CLAUDE.md (la línea `[004]` del sistema visual), `specs/README.md` y el estado de auditoria-ui.md.

**Implementación de la Fase 17 y nuevo cierre (2026-12-01)**: T138–T143 hechas por un agente, sin commitear. Con eso la spec se cierra otra vez; lo que pasa a la próxima spec sigue igual, más la comprobación de los 48 px en el celular real (en Chrome de escritorio el puntero es un mouse, así que se comprobó que la regla `any-pointer: coarse` está aplicada).

- **Controles**: lint, type-check y build del client; 1.128 tests, con cobertura 97,69 / 89,29 / 99,11 / 98,74 %. Con gzip: CSS 4,09 kB (antes 3,79), chunk inicial 103,28 kB y libreta 573,01 kB.
- **Medido en Chrome de escritorio**, con las mismas medidas de la auditoría:
  - **320 y 375 px**: "Agregar service" y "Descargar libreta" uno debajo del otro a todo el ancho, en una línea, con 16 px del lado del ícono y 20 del otro; ningún botón más alto que el control; título de 28 px y chapa de 28; 24 px del encabezado al título y entre bloques; 32 alrededor del pie. En las pantallas sin sesión, "Guantera" de 20 px, título de 22, 8 px entre marca y lema, 24 hasta el título y el botón principal a todo el ancho.
  - **820 px**: 32 px del encabezado al título; título de 28, chapa de 32 y títulos de ventana de 22; 24 px entre tarjetas y entre columnas; botones con 24 px (16 del lado del ícono); ventana del service de 560 px; título sin sesión de 24 y botones con el ancho de su texto.
  - **1.280 y 1.440 px**: "Guantera" empieza en la misma x que el título (160 px a 1.280) y "Cerrar sesión" termina en el borde derecho del contenido (1.120 px); 40 px del encabezado al título, 32 entre bloques y 48 alrededor del pie; título de 32 y chapa de 36; un texto largo de "Qué se hizo" ocupa 512 px, 67 caracteres en su primer renglón.
  - **320 px con la letra al 200 %**: sin desplazamiento de costado, nada cortado y todos los controles de 44 px o más; algunos botones pasan a dos renglones, como permite RN5.
  - **axe y colores**: ninguna falla en "Mis vehículos", el vehículo con y sin services, la ventana del service, "Eliminar tu cuenta", la confirmación y las dos pantallas de "Este enlace ya no sirve"; todos los colores de RN1. Sigue solo `autocomplete-valid` en los Email (pasa a la próxima spec).
- **Encontrado al comprobar**: `70ch` daba unos 96 caracteres por renglón, porque el "0" de Inter mide 10,1 px contra 7,4 de una letra promedio; `--measure` pasó a `32em`. RN5 aclara que los botones van en una sola línea con la letra normal, y que con la letra agrandada pueden pasar a dos renglones sin cortarse.
- **Decisión**: no se suma un tercer corte para los márgenes de 32 px desde 840 px que la auditoría dejaba como opcional; siguen los cortes de RN3.

---

## Fase 18: Bug encontrado por el dueño (2026-12-01)

- [x] T144 En la ventana del service en la computadora, el campo Kilometraje quedaba 12 px más abajo que Fecha. Lo causó la Fase 15: Kilometraje no tiene pista, así que su celda es más baja que la de Fecha; la fila estira las dos celdas a la misma altura, y como cada campo es una grilla, repartía ese alto extra entre la etiqueta y el campo. `.text-field`, `.password-field` y `.work-done-field` pasan a `align-content: start`, así el campo nunca reparte el alto que le sobra. Es un bug de disposición, que jsdom no calcula, así que no tiene un test de Jest: se midió en Chrome de escritorio antes (etiquetas a la misma altura y Kilometraje 12 px más abajo, con su etiqueta estirada de 21 a 33 px) y después (los dos campos a la misma altura), en "Agregar service" y en "Editar service". La spec sigue cerrada: el arreglo va en el mismo commit pendiente.
- [x] T145 La flecha del filtro por año quedaba pegada al borde derecho, en la computadora y en el celular: Chrome dibuja la suya a una distancia fija del borde e ignora el relleno del campo. Primero cambió la spec (Clarifications, RN5 y RN6) y research R5; después un test en `client/__tests__/components/ServiceRecordFilters.test.tsx`, que falló; y por último el `<select>` pasa a `appearance: none`, con `ChevronDown` de `lucide-react` (`aria-hidden`) a 16 px del borde derecho y 44 px de relleno para que el texto no la tape. En Chrome de escritorio, a 1.280 px y en un marco de 375 px: la flecha a 16 px del borde, centrada a lo alto, en tinta, y axe sin fallas.
- [x] T146 La flecha de "← Mis vehículos" salía subrayada: el subrayado del enlace llega a todo su contenido y un hijo no lo puede sacar. Primero la spec (Clarifications y RN1: solo el texto va subrayado) y contracts/ui.md; después un test de `BackLink` en `client/__tests__/components/BackLink.test.tsx`, que falló; y por último el componente nuevo `BackLink`, que reemplaza el enlace repetido en `VehiclePage` y `VehicleScreenSkeleton`: el enlace sin subrayado y el texto en su propio `<span>` subrayado. En Chrome de escritorio, el enlace sin subrayado, el texto subrayado y la flecha con `aria-hidden`, sin subrayar.
- [x] T147 Decisión del dueño después de T146: "← Mis vehículos" se subraya solo al pasar el mouse, como "Guantera", y nunca la flecha. Primero la spec (Clarifications, RN1 y la fila "Texto" de RN5) y contracts/ui.md; después `BackLink.css`: el enlace sin subrayado y el texto subrayado con `:hover`. Es solo CSS, que jsdom no aplica, así que el test de `BackLink` sigue cubriendo la estructura (la flecha fuera del texto). En Chrome de escritorio, con el mouse real: sin pasar el mouse, nada subrayado; con el mouse encima, el texto subrayado, la flecha sin subrayar y el color en #082C6E, como los demás botones de texto.
- [x] T148 Decisión del dueño: "Cerrar sesión" del encabezado se comporta como "Guantera" y "← Mis vehículos": sin subrayar y subrayado solo al pasar el mouse (antes iba subrayado y el subrayado se engrosaba). Primero la spec (Clarifications, RN1 y RN5) y contracts/ui.md; después `AppHeader.css`. Es solo CSS, que jsdom no aplica. En Chrome, con el mouse real y sin tocar el botón: sin el mouse, sin subrayado; con el mouse encima, subrayado y en blanco.

**Cierre final (2026-12-01)**: el dueño dio por terminada esta spec después de T144–T148. T001–T089, T117 y T118–T148 están hechas; T090–T116 quedan sin marcar porque pasan a la próxima spec. El commit lo hace el dueño. La próxima spec recibe, en un solo lugar:

- T090–T116: las verificaciones manuales de V1–V14 y las que vienen de 003 (con las de 002), según la lista del cierre de la Fase 16;
- la comprobación de los 48 px de alto con pantalla táctil en el celular real (Fase 17);
- T069 de 003: `nplus1 scan` no ve las rutas con `prefix: "/api"`;
- la decisión sobre `autocomplete="username"` en los campos de email (ver "Para decidir en la próxima spec").

La base de desarrollo conserva la cuenta `v4-agente@guantera.test` con AB 123 CD, AC 456 EF, A 123 BCD, AD 100 AA (100 services), AE 500 AB y AF 999 AA (1.000), útil para esas verificaciones.

---

## Dependencies & Execution Order

### Dependencias entre fases

- **Setup (Fase 1)**: T001 primero. Después, T002 y T003 en paralelo.
- **Foundational (Fase 2)**: depende de Setup.
  - **Client**:
    - T004 → T005;
    - T006 y T008 dependen de T003;
    - T006, T007, T008, T009, T010 y T012 van en paralelo;
    - T011 depende de T010, y T013, de T009 y T012.
  - **Server**: T014 → T015; T016 se puede escribir en paralelo y se corre después de T015. No depende del client.
- **Componentes (Fase 3)**: depende del client de la Fase 2 (T004–T013). Bloquea todas las historias.
  - Los tests T017, T019, T021, T023, T027, T029, T031, T034 y T036 van en paralelo.
  - Las implementaciones van en secuencia, porque comparten `client/src/types/props.ts`: T018, T020, T022 → T024 → T025 y T026; T028; T030; T032; T033; T035; T037.
- **US1 + US2 (Fase 4)**: depende de la Fase 3.
  - T038 va primero y tiene que fallar.
  - Los demás tests (T039–T046) van en paralelo: T039 va después de T038, y T043 después de T042.
  - Después, T047 → T048 → T049 → T050 → T051, T052 y T053 → T054.
- **US3 (Fase 5)**: depende de la Fase 4.
- **US4 (Fase 6)**: depende de US3, porque comparte `filterServiceRecords`, `ServiceRecordFilters` y `VehiclePage`.
- **US5 (Fase 7)**: depende de la Fase 4 y de T015. Se puede hacer antes de US3 o de US4, salvo los cambios en `VehiclePage.tsx` y su test, que van en el orden de la lista.
- **US6 (Fase 8)**: depende de la Fase 4. T070 también depende de US3, US4 y US5, porque toca sus `.css`.
- **US7 (Fase 9)**: depende de la Fase 4 y de T069 (las pantallas sin sesión en `AuthCard`).
- **US8 (Fase 10)**: depende de la Fase 4 y de T008. T081 va después de T065, que es el mismo archivo.
- **Polish (Fase 11)**: depende de todo lo anterior.
  - T084–T089 son automáticas o del agente.
  - T090–T116 las hace el dueño.
  - T117 va al final.
- **Cambio de tipografías (Fase 12)**: después de la Fase 11. T118 primero; T119 y T120 en paralelo; T121 depende de T119, y T122 de T119 y T120; T123 y T124 al final.
- **Paleta (Fase 13)**: después de la Fase 12. T125 primero; T126 y T127 en paralelo; T128 depende de T126; T129 y T130 al final.
- **Espacios (Fase 14)**: después de la Fase 13, en orden: T131, T132 y T133.
- **Línea de pista (Fase 15)**: después de la Fase 14, en orden: T134, T135 y T136.
- **Cierre (Fase 16)**: después de todo lo anterior. T137 va con su test primero.
- **Auditoría (Fase 17)**: después de la reapertura, en orden: T138 a T143.
- **Bug del dueño (Fase 18)**: T144, después de la Fase 17.

### Dependencias entre historias

```text
Setup → Foundational (base + API) → Componentes ─► US1 + US2 (MVP) ─┬─► US3 ─► US4 ─┐
                                                                    ├─► US5 ────────┼─► US6 ─► US7
                                                                    └─► US8         │
                                                            (todas) ──► Polish ◄────┘
```

### Dentro de cada fase

- Los tests se escriben primero y tienen que fallar, salvo los de verificación (ver Decisiones).
- En el client: tipos y helpers; después hooks y componentes; después rutas y pantallas.
- Estos archivos los editan varias tareas, que van en secuencia aunque estén en fases distintas:

  | Archivo                                                        | Tareas                                         |
  | -------------------------------------------------------------- | ---------------------------------------------- |
  | `client/src/pages/VehiclePage/VehiclePage.tsx`                 | T033, T050, T061, T064, T066, T077 y T083      |
  | `client/__tests__/pages/VehiclePage.test.tsx`                  | T033, T042, T043, T058, T063, T065 y T081      |
  | `client/src/constants/texts.ts` y su test                      | T010, T011, T033, T049, T053 y T076            |
  | `client/__tests__/router/GuanteraRouter.test.tsx`              | T038, T039 y T074                              |
  | `client/src/pages/MyVehiclesPage/MyVehiclesPage.tsx`           | T049, T076 y T077                              |
  | `client/__tests__/pages/MyVehiclesPage.test.tsx`               | T041, T065 y T073                              |
  | `client/src/types/props.ts`                                    | las implementaciones de la Fase 3, T060 y T064 |
  | `client/src/styles/global.css`                                 | T004, T070 y T075                              |
  | `client/src/router/AccountRoute.tsx`                           | T048 y T075                                    |
  | `client/src/router/VehicleRoute.tsx`                           | T048 y T075                                    |
  | `client/__tests__/router/AccountRoute.test.tsx`                | T040 y T072                                    |
  | `client/__tests__/router/VehicleRoute.test.tsx`                | T040 y T072                                    |
  | `client/__tests__/pages/ServiceRecordFormPage.test.tsx`        | T044 y T068                                    |
  | `NewPasswordPage` y `EmailConfirmationLinkPage`, con sus tests | T067, T069, T073 y T076                        |
  | `client/src/helpers/filterServiceRecords.ts` y su test         | T055, T059, T062 y T064                        |
  | `client/src/components/ServiceRecordFilters/` y su test        | T057, T060, T062 y T064                        |
  | `client/__tests__/contexts/GuanteraProvider.test.tsx`          | T065 y T081                                    |
  | `client/__tests__/assets/fonts.test.ts`                        | T008 y T080                                    |

### Parallel Opportunities

- **Setup**: T002 y T003.
- **Foundational**: el server (T014–T016) es independiente del client. En el client, T006, T007, T008, T009, T010 y T012 a la vez.
- **Componentes**: los nueve archivos de tests, a la vez.
- **Fase 4**: T040, T041, T042, T044, T045 y T046, a la vez, mientras T038 y T039 van en secuencia.
- **Fase 5**: T055, T056, T057 y T058; después, T059 y T060.
- **Con la Fase 4 terminada**: US5 y US8 pueden avanzar en paralelo con US3 y US4, respetando el orden de `VehiclePage.tsx` y de su test. Los tests de US6 (T067 y T068) se pueden escribir en cualquier momento.

---

## Parallel Example: Foundational

```bash
Task: "T006 client/src/styles/fonts.css y su import en client/src/index.css"
Task: "T007 color-scheme en client/index.html y font-src 'self' en client/nginx.conf"
Task: "T008 matchMedia y .ttf?inline en client/__tests__/ y client/jest.config.js"
Task: "T009 Tipos en client/src/types/ y lastRecord en client/__tests__/__mocks__/vehicle.mock.ts"
Task: "T010 Tests en client/__tests__/constants/texts.test.ts"
Task: "T012 Tests en client/__tests__/contexts/NoticeProvider.test.tsx"
Task: "T014 Tests en server/__tests__/routes/me.route.test.ts"
```

## Parallel Example: Componentes

```bash
Task: "T017 Tests de formatRecordCount, formatLastRecord, formatDeleteVehicleText y toIsoDate en client/__tests__/helpers/"
Task: "T019 Tests de useCoarsePointer y useConfirmHistory en client/__tests__/hooks/"
Task: "T021 Tests en client/__tests__/components/Action.test.tsx"
Task: "T023 Tests de TextField, PasswordField, WorkDoneField y DateField en client/__tests__/components/"
Task: "T027 Tests de Plate, StateCard y SkeletonList en client/__tests__/components/"
Task: "T029 Tests de Toast y ScreenAlert en client/__tests__/components/"
Task: "T031 Tests de Window y ConfirmDialog en client/__tests__/components/"
Task: "T034 Tests de AppHeader y AuthCard en client/__tests__/components/"
Task: "T036 Tests de VehicleCard y ServiceRecordItem en client/__tests__/components/"
```

## Parallel Example: User Stories 1 y 2

```bash
Task: "T040 [US1] Tests en client/__tests__/router/AccountRoute.test.tsx y VehicleRoute.test.tsx"
Task: "T041 [US2] Tests en client/__tests__/pages/MyVehiclesPage.test.tsx"
Task: "T042 [US1] Tests en client/__tests__/pages/VehiclePage.test.tsx"
Task: "T044 [US1] Tests en client/__tests__/pages/ServiceRecordFormPage.test.tsx"
Task: "T045 [US1] Tests en client/__tests__/pages/AddVehiclePage.test.tsx y EditPlatePage.test.tsx"
Task: "T046 [US2] Tests en client/__tests__/pages/DeleteAccountPage.test.tsx"
```

## Parallel Example: User Story 3

```bash
Task: "T055 [US3] Tests en client/__tests__/helpers/filterServiceRecords.test.ts"
Task: "T056 [US3] Tests en client/__tests__/helpers/formatFilterCount.test.ts"
Task: "T057 [US3] Tests en client/__tests__/components/ServiceRecordFilters.test.tsx"
Task: "T058 [US3] Tests de la búsqueda en client/__tests__/pages/VehiclePage.test.tsx"
```

## Parallel Example: User Stories 7 y 8

```bash
Task: "T072 [US7] Tests en client/__tests__/router/ y VehicleScreenSkeleton.test.tsx"
Task: "T073 [US7] Tests en client/__tests__/pages/"
Task: "T079 [US8] Tests en client/__tests__/services/logbookPdfService.test.ts"
Task: "T080 [US8] Tests en client/__tests__/assets/fonts.test.ts"
```

---

## Implementation Strategy

### MVP primero (US1 + US2)

La spec pone las dos en P1, y el plan las junta como producto mínimo de v4.

1. Fase 1: Setup.
2. Fase 2: Foundational, que bloquea todo. Al terminar, la app ya tiene los colores y las tipografías de v4, y el server ya es v4.
3. Fase 3: Componentes.
4. Fase 4: US1 + US2. **Parar y validar** V1 y V2 en el celular.
5. Fase 5: US3. **Parar y validar** V3. Con las tres historias P1 se puede publicar con `prod.docker-compose.yml`: el bug de T076 ya está corregido y las ventanas tienen su dirección.

### Entrega incremental

1. Setup + Foundational + Componentes: la base está lista.
2. US1 + US2: el MVP; se valida.
3. US3: la búsqueda. Se valida V3 y se publica.
4. US4: el filtro por año. Se valida V4.
5. US5: el último service en la pantalla del vehículo. Se valida V5.
6. US6: la computadora y las pantallas sin sesión. Se valida V6.
7. US7: carga, estados y enlaces que ya no sirven. Se valida V7.
8. US8: la libreta con tipografías. Se valida V8.
9. Polish: T084–T089 automáticas y del agente, T090–T116 manuales y T117 de mantenimiento.

### Con más de una persona

Con la Fase 3 terminada:

- A hace la Fase 4 y sigue con US3 y US4, que es el camino más largo y el que toca `VehiclePage`;
- B hace los tests de US6 (T067 y T068) y T069, y después US8 (T079, T080 y T082);
- las tareas que tocan `VehiclePage.tsx` o su test (T065, T066, T081 y T083) van en el orden de la lista.

---

## Notes

- Las tareas marcadas [P] tocan archivos distintos y no dependen de tareas sin terminar.
- La etiqueta [USn] relaciona la tarea con su historia de spec.md.
- Cada historia se puede probar sola en su checkpoint, a partir del MVP.
- Hay que comprobar que los tests fallan antes de implementar, salvo los de verificación (ver Decisiones).
- T090–T116 no las puede hacer un agente: necesitan celulares reales, lectores de pantalla, Safari, un SMTP real, el entorno de producción y Uptime Kuma.
- El dueño commitea a mano después de revisar. Ninguna tarea commitea.
- **Cuándo parar y preguntar** (principio 3 de la constitución):
  - si un texto, un color, una medida o un comportamiento no está en spec.md, data-model.md o contracts/;
  - si un componente necesita un color, una distancia o una duración que no está en RN1, RN4 o RN11;
  - si `GET /api/me` no se puede escribir con una sola sentencia y el desempate de RN12;
  - si la libreta de 100 services pasa los 3 s;
  - si el chunk inicial crece más de lo que suman el CSS y los íconos (research R19).
