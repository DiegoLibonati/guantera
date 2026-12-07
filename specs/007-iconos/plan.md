# Implementation Plan: Guantera v7 — Íconos

**Branch**: `007-iconos` | **Date**: 2026-12-07 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/007-iconos/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

v7 suma íconos de Lucide, de línea y sin emojis, en las acciones, la navegación, los campos, los avisos, los mensajes en rojo, las confirmaciones, los estados y las pantallas de los enlaces. Seis botones muestran solo el ícono, con su nombre en el lector de pantalla y, con mouse, en un globo: el de la cuenta, el lápiz y el tacho de la tarjeta de service, el ojo de la contraseña, la X de las ventanas y las flechas del paginador en el celular.

**Enfoque técnico**: solo cambia el client. No hay migración, endpoints ni datos nuevos ([data-model.md](./data-model.md)).

- **Íconos** (research R1, R2): `lucide-react` 1.85.0, que Guantera ya usa, sin dependencias nuevas. Todo ícono pasa por un componente nuevo, `Icon`, que pone `aria-hidden` y el trazo de 1,75 px con `absoluteStrokeWidth`, y toma el tamaño en `rem` de cuatro variables nuevas de `global.css`. Los íconos son SVG dentro del JS, así que llegan con la pantalla (RN7).
- **Botones con solo un ícono** (R3, R4): `IconButton`, con las clases de `Action`, el nombre en `aria-label` y un globo propio (`Tooltip` + `useTooltip`).
  - El globo vive en la capa superior (`popover="manual"`) y lo ubica `placeTooltip`, una función pura: debajo, arriba si no entra, y corrido hasta verse entero.
  - Aparece solo en dispositivos con mouse (`any-hover: hover`): a los 500 ms con el mouse, o enseguida con el foco del teclado (`:focus-visible`). Se va con Escape, al salir del botón y del globo, al perder el foco y al presionar.
- **Ventanas** (R7): `Window` dibuja la X junto al título y recibe `pending`. Mientras se guarda, la X, Escape y "Cancelar" no hacen nada en las siete ventanas: las cuatro de v4 se suman a lo que ya hacen las de v6 (aclaración de `/speckit-plan`).
- **Paginador** (R5, R6): una grilla de tres columnas en todos los anchos. Debajo de 640 px, flechas solas (`IconButton`); desde 640 px, "Anterior" y "Siguiente" con flecha (`Action` con `iconPosition`). `useMediaQuery` reemplaza a `useCoarsePointer`.
- **Mensajes y campos** (R8, R9): `AlertMessage` para los dieciséis mensajes en rojo y `FieldHint` para la línea de los cuatro campos, los dos con `circle-alert`. Los íconos dentro de los campos tienen `pointer-events: none`, así tocarlos es tocar el campo. El ojo es un `IconButton` dentro del campo.
- **Avisos, confirmaciones, estados y enlaces** (R10, R13): el aviso suma la tilde; `ConfirmDialog`, el triángulo, con el título y el texto centrados; `AuthCard` suma `icon` y `text` para las pantallas de los enlaces; `Avatar` pasa a ser un círculo con `UserRound`.
- **Lo que viene de 006** (R19): T069–T077 y T079–T120 se hacen sobre v7 ([quickstart.md](./quickstart.md#verificaciones-que-vienen-de-006)).

## Technical Context

**Language/Version**: sin cambios. Client: TypeScript 5.9 y React 19 sobre Node.js 22. Server: TypeScript 5.9 strict con ESM sobre Node.js 24 (no cambia).

**Primary Dependencies**: sin dependencias nuevas. Client: `react`, `react-dom`, `react-router`, `pdf-lib`, `@pdf-lib/fontkit` y `lucide-react` 1.85.0, que pasa de 10 íconos a 26 (research R1). Plataforma web, sin bibliotecas: el atributo `popover` y `showPopover()` (Baseline 2024), `matchMedia`, `@starting-style` y la unidad `lh`.

**Storage**: sin cambios. PostgreSQL 18 sigue como en v6, sin migración.

**Testing**:

- **Client**: Jest + Testing Library + jest-axe, con `renderAppStrict` para montar la app en una dirección. Los componentes nuevos, el globo con temporizadores falsos, `placeTooltip` como función pura, las siete ventanas mientras guardan y los textos sin emojis ([research R18](./research.md#r18-pruebas-fr-009-sc-001sc-010)). `jest.setup.ts` suma `showPopover` y `hidePopover`, que jsdom 26 no tiene.
- **Server**: sin cambios. Sus controles se corren igual en CI.
- **Cobertura**: 70 % o más en los dos paquetes.
- **Disposición**: Chrome de escritorio con `<iframe>` del mismo origen, a 320 px con la letra al 200 % y con la letra normal contra el CSS del último commit ([005]). También la emulación de `forced-colors`.
- **Manual**: [quickstart.md](./quickstart.md), V1–V8 y las verificaciones que vienen de 006.

**Target Platform**: sin cambios. Los navegadores de los últimos 2 años de v1, en celular y computadora, y Linux con Docker Compose en los servidores del dueño.

**Project Type**: aplicación web con una SPA (client) y una API REST JSON (server) en el mismo origen.

**Performance Goals** (RN7, SC-003, SC-007):

- Los íconos aparecen con el texto, sin cuadros vacíos ni parpadeo, también con "Slow 4G".
- Los tiempos de v2 a v6 no cambian.
- El globo aparece a los 0,5 s con el mouse y enseguida con el teclado.
- Se anota el peso con gzip del chunk inicial contra el de v6 (108,96 kB).

**Constraints**:

- Solo los lugares de RN3, RN4 y RN5, y ninguno de RN2 (FR-002).
- Solo los seis botones de RN3 muestran únicamente el ícono (FR-003).
- Ningún ícono que va con texto se anuncia (FR-007).
- Ningún emoji ni carácter usado como ícono (FR-006).
- Solo colores de RN1 de v4, y ningún valor suelto en los `.css`: las medidas nuevas son variables por uso ([004]).
- WCAG 2.2 AA, 320 px y letra al 200 % (FR-009). Los botones miden 48 px con pantalla táctil y 44 con mouse.
- La CSP no cambia: la posición del globo se escribe con `element.style`, que `style-src 'self'` permite.
- Textos exactos de la spec, en español de Argentina.
- Sin comentarios ni secretos (CLAUDE.md).

**Scale/Scope** (solo `client/`):

- **Componentes**:
  - 5 nuevos: `Icon`, `IconButton`, `Tooltip`, `AlertMessage` y `FieldHint`.
  - 19 que cambian: `Action`, `AccountMenu`, `AppHeader`, `AuthCard`, `Avatar`, `BackLink`, `ConfirmDialog`, `DateField`, `Paginator`, `PasswordField`, `ScreenAlert`, `ServiceRecordFilters`, `ServiceRecordItem`, `StateCard`, `TextField`, `Toast`, `VehicleCard`, `Window` y `WorkDoneField`.
- **Pantallas** (16 que cambian):
  - las de las siete ventanas: `AddVehiclePage`, `EditPlatePage`, `ServiceRecordFormPage` ("Agregar service" y "Editar service"), `DeleteAccountPage`, `ChangeEmailPage` y `ChangePasswordPage`;
  - las pantallas sin sesión: `LoginPage`, `SignupPage`, `RecoverPasswordPage`, `NewPasswordPage` y `ConfirmEmailPage`;
  - las de los enlaces: `EmailConfirmationLinkPage` y `EmailChangeLinkPage`;
  - `NotFoundPage`, `ProfilePage` y `VehiclePage`.
- **Hooks**: 2 nuevos (`useTooltip` y `useMediaQuery`), y `useCoarsePointer` se borra.
- **Helpers**: 1 nuevo (`placeTooltip`).
- **Además**: `texts.ts`, `vars.ts`, los tipos, `global.css`, `matchMedia.mock.ts`, `jest.setup.ts`, la licencia de Lucide y el README.
- **Server**: nada.

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principio (constitución 2.0.0)           | Cómo lo cumple el plan | Antes de Phase 0 | Después de Phase 1 |
| ---------------------------------------- | ---------------------- | ---------------- | ------------------ |
| **1. Lo más simple que cumpla la spec**  | Sin dependencias nuevas: la biblioteca de íconos ya está, y el globo son unas pocas líneas propias con `popover` del navegador, sin una biblioteca de posicionamiento (R4). Los componentes nuevos quitan repetición: `Icon` (unos treinta lugares, R2), `AlertMessage` (dieciséis mensajes) y `FieldHint` (cuatro campos, R9). Un solo `useMediaQuery` en lugar de dos hooks iguales (R5). Lo que no es lo más corto sale de la spec y está en research: `absoluteStrokeWidth`, por el trazo igual en todos los tamaños de RN1 (R2); la capa superior del globo, por CA13 y CL13 dentro de las ventanas (R4); el paginador que elige el botón en JS, porque el nombre cambia con el ancho (R6) | ✅ | ✅ |
| **2. Español de Argentina**              | Los textos nuevos copiados tal cual de la spec en `texts.ts` ([contracts/ui.md](./contracts/ui.md#textos)), con voseo. Los nombres de los botones de la tarjeta usan `formatDate` y `formatKm`: "Editar service del 15/03/2026 a 45.000 km" | ✅ | ✅ |
| **3. Cero alcance fantasma**             | Solo lo de la spec y sus aclaraciones, y la de `/speckit-plan`: las cuatro ventanas de v4 dejan de cerrarse mientras guardan, decidido por el dueño y anotado en la spec (CL2 y la tabla de cambios). Lo que el plan decide por su cuenta es técnico y sale de requisitos que sí están: cerrar el globo al presionar, por la misma regla que CL6 (R4); el borde transparente del globo para el alto contraste, por CA23 (R14); y el archivo de licencia, por Assumptions (R17). Nada de lo que la spec deja afuera: ni globos en botones con texto o en el celular, ni un botón para borrar la búsqueda, ni íconos en la libreta | ✅ | ✅ |
| **4. Verificable sin leer código**       | [quickstart.md](./quickstart.md) relaciona cada escenario, CA, CL y SC con una comprobación en la app (V1–V8): el mouse y el teclado, TalkBack y VoiceOver, el modo de alto contraste de Windows, el verificador de contraste, la letra al 200 % en 320 px, "Slow 4G", la opción de reducir el movimiento y la libreta descargada | ✅ | ✅ |
| **5. Respeto por los datos del usuario** | No se pide ni se guarda ningún dato nuevo: ni en la base, ni en la dirección, ni en el navegador. El server no cambia. Los íconos vienen con Guantera y no se piden a otro servicio | ✅ | ✅ |

**Convenciones de CLAUDE.md**:

- Se mantienen las capas del client: `pages/` orquesta, `components/` presenta (`Icon`, `IconButton`, `Tooltip`, `AlertMessage` y `FieldHint`), `hooks/` tiene la lógica reusable (`useTooltip` y `useMediaQuery`), `helpers/` las reglas puras (`placeTooltip`) y `contexts/` el estado, que no cambia.
- Se mantienen también:
  - un `.tsx` + `.css` por componente en su carpeta PascalCase, y los helpers en camelCase;
  - los tipos exportados solo en `src/types/` y las constantes en `constants/` (`ICON_SIZES`, `TOOLTIP_DELAY_MS` y las consultas de medios);
  - los botones con `Action` y su `variant`, y lo que navega como un `<Link>` con las clases de `Action`;
  - las ventanas como rutas hijas dentro de `Window`;
  - los tests espejo en `__tests__/`, sin comentarios y sin secretos.
- "Íconos solo de `lucide-react`, con `aria-hidden`" ([004]) se cumple ahora sin excepciones: la foto genérica deja de ser un dibujo propio (R13). La regla se afina: siempre a través de `Icon`.
- Las variables nuevas de `global.css` son por uso (`--icon-size-control`, `--tooltip-offset`…), y ningún `.css` escribe un valor suelto.

**Resultado**: pasa en los dos momentos. No hay violaciones que justificar.

## Project Structure

### Documentation (this feature)

```text
specs/007-iconos/
├── spec.md              # Spec (con las aclaraciones del 2026-12-07, también la de /speckit-plan)
├── plan.md              # Este archivo
├── research.md          # Phase 0: decisiones R1–R19
├── data-model.md        # Phase 1: sin datos nuevos; glosario, constantes y estado del client
├── quickstart.md        # Phase 1: controles, datos de prueba, escenarios V1–V8 y verificaciones que vienen de 006
├── contracts/
│   └── ui.md            # Componentes nuevos y que cambian, íconos por lugar, ventanas, paginador, textos, foco y accesibilidad
├── checklists/
│   └── requirements.md  # Checklist de la spec
└── tasks.md             # Phase 2 (/speckit-tasks; no lo crea /speckit-plan)
```

v7 no tiene `contracts/api.md`: la API no cambia. Siguen vigentes [contracts/api.md de 006](../006-mi-perfil/contracts/api.md), [contracts/libreta-pdf.md de v1](../001-libreta-services/contracts/libreta-pdf.md) y [contracts/operations.md de v2](../002-cuentas-sincronizacion/contracts/operations.md).

Este plan también actualizó [specs/README.md](../README.md): las filas de 004 y 007 y la nota `004 -> 007`, con la aclaración de las ventanas que se guardan.

### Source Code (repository root)

Solo lo que cambia. El resto queda como en el [plan de v6](../006-mi-perfil/plan.md#source-code-repository-root).

```text
.
├── CLAUDE.md                                   # Paso de mantenimiento al final (ver Fases)
├── README.md                                   # "Licencia": las tipografías y los íconos
├── specs/README.md                             # Mapa de specs (actualizado al planificar y otra vez al cerrar)
└── client/
    ├── src/
    │   ├── assets/icons/LICENSE-Lucide.txt     # Nuevo: copia del LICENSE de lucide-react (ISC y MIT de Feather)
    │   ├── styles/global.css                   # --icon-size-*, --tooltip-offset, --tooltip-max-width; sale --paginator-row-gap
    │   ├── components/
    │   │   ├── Icon/  IconButton/  Tooltip/  AlertMessage/  FieldHint/   # Nuevos
    │   │   ├── Action/                         # Icon, iconPosition
    │   │   ├── Window/                         # La X y pending
    │   │   ├── Paginator/                      # Grilla de tres columnas, IconButton o Action según el ancho
    │   │   ├── PasswordField/                  # El ojo
    │   │   ├── ServiceRecordItem/              # El lápiz y el tacho
    │   │   ├── AccountMenu/  Avatar/           # El globo de la cuenta, los íconos del menú, UserRound
    │   │   ├── AuthCard/  ConfirmDialog/  StateCard/  Toast/              # Íconos de estado, triángulo, tilde
    │   │   ├── TextField/  DateField/  WorkDoneField/  ServiceRecordFilters/   # Íconos de los campos y FieldHint
    │   │   └── AppHeader/  ScreenAlert/  BackLink/  VehicleCard/          # AlertMessage, ArrowLeft, Icon
    │   ├── pages/                              # Las 16 pantallas de Scale/Scope
    │   ├── hooks/useTooltip.tsx  useMediaQuery.tsx   # Nuevos; sale useCoarsePointer.tsx
    │   ├── helpers/placeTooltip.ts             # Nuevo
    │   ├── constants/texts.ts  vars.ts         # Los textos de contracts/ui.md; ICON_*, TOOLTIP_* y las consultas
    │   └── types/                              # IconSize, TooltipPlacement, props y UseTooltip
    └── __tests__/                              # Espejo de lo de arriba; mocks/matchMedia.mock.ts y jest.setup.ts
```

**Structure Decision**: los dos paquetes de v6, `client/` y `server/`, con sus capas. v7 solo toca `client/` y no agrega carpetas de primer nivel. Los íconos son componentes en `components/`; la lógica del globo, un hook en `hooks/`; y su ubicación, una función pura en `helpers/`, que se prueba sin navegador.

## Fases de implementación

El detalle va en `tasks.md` (`/speckit-tasks`). Cada fase termina con los tests del client en verde, y la app se puede usar en el navegador al final de cada una.

1. **Base**:
   - las constantes de `vars.ts`, las variables de `global.css`, los tipos y los textos de [contracts/ui.md](./contracts/ui.md#textos) (los que se sacan, recién cuando nadie los usa);
   - `useMediaQuery`, que reemplaza a `useCoarsePointer` en `DateField`, con `matchMedia.mock.ts` para cualquier consulta;
   - `showPopover` y `hidePopover` en `jest.setup.ts`;
   - `Icon`, y `Action`, `StateCard` y `VehicleCard` dibujando con `Icon` (con `iconPosition` en `Action`);
   - `placeTooltip`, `useTooltip`, `Tooltip` e `IconButton`, con jest-axe;
   - `AlertMessage` y `FieldHint`;
   - `LICENSE-Lucide.txt` y el README.
2. **User Story 1 (P1)**: `ServiceRecordItem` con el lápiz y el tacho, sus nombres y sin `aria-describedby`; el foco que vuelve al lápiz con y sin globo (CL10). Es el producto mínimo de v7.
3. **User Story 2 (P1)**: los íconos con texto de RN4 y RN5.
   - El menú de la cuenta, `BackLink` y los botones de `VehiclePage` y `ProfilePage`.
   - Los campos: el calendario del filtro y del campo "Fecha", y `FieldHint` en los cuatro campos.
   - Los mensajes y avisos: `AlertMessage` en los dieciséis mensajes en rojo, y la tilde del aviso.
   - El triángulo de las confirmaciones, `AuthCard` con `icon` y `text` en las tres pantallas de los enlaces, `FileQuestionMark` y `Avatar` con `UserRound`.
4. **User Story 3 (P2)**:
   - el ojo de `PasswordField`;
   - la X y `pending` en `Window`, con las siete ventanas pasando `pending` y las cuatro de v4 sin cerrar mientras guardan (test que falla antes);
   - el paginador de una fila;
   - el globo del botón de la cuenta.
5. **User Story 4 (P3)**:
   - el test de textos sin emojis ni caracteres usados de ícono, y sin `backArrow`;
   - el borde del globo para el alto contraste;
   - la transición con `var(--duration)`;
   - los tests de `jest-axe` de las pantallas que cambiaron.
6. **Polish y cierre**:
   1. Lint, type-check, cobertura de 70 % o más y build en `client/`, con el peso del chunk inicial. Los controles de `server/`, que no cambia. Las búsquedas de [quickstart.md](./quickstart.md#controles-automáticos). `nplus1 scan` otra vez (T069 de 003).
   2. Un recorrido de un agente en Chrome de escritorio con lo que se pueda probar ahí:
      - las pantallas a 320, 375, 800 y 1.280 px;
      - la letra al 200 % medida con `<iframe>` del mismo origen, y la letra normal contra el CSS del último commit ([005]);
      - los globos cerca de los cuatro bordes y el subrayado solo debajo del texto;
      - la emulación de `forced-colors`, "Slow 4G" y "Offline".
   3. Verificaciones manuales de [quickstart.md](./quickstart.md): V1–V8 y las que vienen de 006 (T069–T077 y T079–T120, con las de 005, 004, 003 y 002). Las hace el dueño.
   4. **Mantenimiento**: Actualizar CLAUDE.md con las decisiones de diseño y convenciones nuevas de esta feature, una línea por decisión, con referencia a la spec (p. ej. '[003] …'). No agregar entradas por agregar: solo información transversal y relevante para futuras features. Candidatas:
      - `[007]` Todo ícono se dibuja con `Icon`: `aria-hidden`, trazo de 1,75 px con `absoluteStrokeWidth` y el tamaño de `ICON_SIZES`, y el tamaño en `rem` de `--icon-size-*`. Nunca un carácter ni un emoji como ícono.
      - `[007]` Los botones con solo un ícono son la lista cerrada de RN3 de 007, con `IconButton` (o `Tooltip` en el botón de la cuenta): el nombre en `aria-label` y el mismo texto en el globo, que solo aparece con `any-hover: hover`, a los 500 ms con el mouse o enseguida con `:focus-visible`, en la capa superior (`popover="manual"`). Ningún botón con texto lleva globo.
      - `[007]` Los mensajes en rojo son `AlertMessage` y la línea de los campos es `FieldHint`, los dos con `circle-alert`.
      - `[007]` `Window` dibuja la X y recibe `pending`: mientras se guarda, la X, Escape y "Cancelar" (`ariaDisabled`) no hacen nada en todas las ventanas.
      - `[007]` `useMediaQuery` con las consultas de `vars.ts` (reemplaza a `useCoarsePointer`). El paginador elige `IconButton` o `Action` con `WIDE_SCREEN_QUERY`.
      - La línea `[004]` de botones e íconos pasa a decir que los íconos se dibujan con `Icon` y que la foto genérica es `UserRound` (ya no un SVG propio). La de `[005]` del subrayado cambia "← Mis vehículos" por "Mis vehículos" y suma que el subrayado va solo debajo del texto.

      En ese mismo paso, actualizar `specs/README.md`:
      - la fila de 007 (número, nombre, qué aporta, estado y rama);
      - las filas de 004, 005 y 006 si cambia su estado;
      - las notas `004 -> 007`, `005 -> 007` y `006 -> 007`, con lo que haya cambiado al implementar;
      - el fuera de alcance acumulado.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

Siguen vigentes las justificaciones de v1 a v6 (ver el [plan de v4](../004-diseno-busqueda/plan.md#complexity-tracking)). v7 no agrega violaciones: no suma dependencias, capas ni paquetes, y no toca el server. Las tres decisiones que no son las más cortas salen de la spec y están en research: `absoluteStrokeWidth` con el tamaño nominal (R2, RN1), el globo en la capa superior (R4, CA13 y CL13) y el paginador que elige el botón en JS (R6, los nombres que cambian con el ancho).
