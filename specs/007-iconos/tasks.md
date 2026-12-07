---
description: "Lista de tareas para implementar Guantera v7 — Íconos"
---

# Tasks: Guantera v7 — Íconos

**Input**: documentos de diseño en `specs/007-iconos/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/ui.md](./contracts/ui.md), [quickstart.md](./quickstart.md). Base: [tasks.md de v6](../006-mi-perfil/tasks.md).

**Tests**: se incluyen. El plan los pide (Technical Context y research R18):

- client: Jest, Testing Library y jest-axe, con `renderAppStrict` para montar la app en una dirección: los componentes nuevos, el globo con temporizadores falsos, `placeTooltip` como función pura, las siete ventanas mientras guardan y los textos sin emojis;
- server: no cambia, pero sus controles se corren igual, porque los pide CI;
- una cobertura de 70 % o más en los dos paquetes.

En cada fase, los tests van primero y tienen que fallar antes de implementar, salvo los de verificación que marca la sección siguiente. Cada bug que aparezca lleva su test, que falla antes de corregirlo (CLAUDE.md).

**Organización**: las tareas están agrupadas por user story, así cada historia se puede implementar y probar por separado.

## Formato: `[ID] [P?] [Story] Descripción`

- **[P]**: se puede hacer en paralelo, porque toca otros archivos y no depende de tareas sin terminar.
- **[Story]**: la user story de la tarea (US1 a US4, como en spec.md).
- Cada tarea dice la ruta exacta de sus archivos, desde la raíz del repo.

## Decisiones de esta lista

- **Las fases son las del plan.** La fase 1 del plan (Base) es la Fase 2 (Foundational). Después, una fase por historia, en el orden de prioridad de la spec, y la Fase 7 de cierre (fase 6 del plan).
- **Qué se ve en el navegador al final de cada fase** (plan: la app se puede usar al final de cada una):
  - Fase 2: lo mismo que en v6, con el trazo de 1,75 px en los íconos que ya había. `IconButton`, `Tooltip`, `AlertMessage` y `FieldHint` existen, pero ninguna pantalla los usa todavía.
  - Fase 3 (US1): la tarjeta de service con el lápiz y el tacho, con sus globos.
  - Fase 4 (US2): los íconos con texto en todas las pantallas. Hasta la Fase 5, el campo de contraseña sigue con "Mostrar", las ventanas sin la X y el paginador como en v5.
  - Fase 5 (US3): el ojo, la X, el paginador de una fila y el globo del botón de la cuenta.
- **Textos que se sacan**: cada uno cuando el último que lo usa deja de usarlo. `edit` en US1 (T017), `show` y `hide` en US3 (T046) y `backArrow` en US4, con el test de textos (T051). `BackLink` deja de usar `backArrow` en US2 (T031).
- **`matchMedia` en los tests**: el mock responde cualquier consulta, y `jest.setup.ts` las pone todas en `false` antes de cada test. Es el celular de referencia: sin mouse y angosto. Así, si un test no dice otra cosa, el globo no aparece y el paginador muestra las flechas solas, "Página anterior" y "Página siguiente" (research R18: los tests que buscan por nombre pasan a los nombres nuevos). Los tests que necesitan la computadora llaman a `setMediaQuery(WIDE_SCREEN_QUERY, true)` o `setMediaQuery(HOVER_QUERY, true)`.
- **Comprobado al armar las tareas**, con jsdom 26.1.0, `lucide-react` 1.85.0 y `@testing-library/user-event` 14.6.13 del repo:
  - jsdom no tiene `showPopover` ni `hidePopover` (research R4), ni `PointerEvent`. `userEvent` (`hover`, `unhover` y `pointer` con `[TouchA]`) pone igual `pointerType` en los eventos que dispara. Con temporizadores falsos, `userEvent.setup({ advanceTimers: jest.advanceTimersByTime })`.
  - En jsdom, `:focus-visible` da cierto con cualquier foco, también con el que llega con un clic o un toque, y `userEvent` le pasa el foco al botón que presiona. Por eso, todo test que presiona un botón con el mouse o el dedo y después espera que no haya globo espía `Element.prototype.matches` para que `:focus-visible` dé falso, como en un navegador: los casos de "foco sin anillo" (CL10), el toque y el `pointerdown` de T009, y "Cancelar" con el mouse de T015. Sin el espía, un `useTooltip` correcto abre el globo por el foco y el test falla.
  - Cada ícono lleva la clase `lucide-{nombre de la spec}`, también los que en 1.85 son otro nombre (`lucide-trash-2`, `lucide-circle-alert`, `lucide-triangle-alert`, `lucide-link-2-off`, `lucide-file-question-mark` y `lucide-user-round`). Los tests buscan cada ícono con el selector `svg.lucide-…`, sin depender del dibujo.
  - Con `absoluteStrokeWidth` y el tamaño nominal, `stroke-width` vale `2.625` (16), `2.1` (20), `1.3125` (32) y `0.75` (56): 1,75 px en pantalla en los cuatro tamaños (research R2).
- **Tests de verificación.** Algunos tests comprueban algo que ya es así y pueden pasar de entrada:
  - las confirmaciones sin X (T027);
  - ningún ícono en los lugares de RN2 (los casos "sin `svg`" de T018–T029);
  - los nombres de los botones con texto y el recorrido de jest-axe de T053.

  Si alguno falla, es un bug: se corrige con ese test, que falló antes (CLAUDE.md).
- **Lo que jsdom no dibuja** no tiene test de Jest: la disposición, el subrayado, `pointer-events`, el alto contraste, la transición y los colores. Se mide en Chrome en T058, antes y después si hace falta corregir algo ([005]).
- **Ajustes de diseño encontrados al armar las tareas** (no cambian la spec; T002 los pasa a los documentos de diseño antes de implementar):
  - **`matchMedia.mock.ts`**: además de `setMediaQuery(query, matches)` (research R5), `resetMediaQueries()` para `jest.setup.ts` y `countMediaQueryListeners()` para el test de `useMediaQuery`, en lugar de `countPointerListeners`.
  - **Tipos** (data-model.md, "Constantes", dice "en sus archivos de siempre"): `IconSize` y `TooltipPlacement` en `client/src/types/app.ts`; `IconProps`, `IconButtonProps`, `TooltipProps`, `AlertMessageProps` y `FieldHintProps` en `client/src/types/props.ts`; `UseTooltip` y `UseMediaQuery` (`boolean`, en lugar de `UseCoarsePointer`) en `client/src/types/hooks.ts`.

## Reglas que valen para todas las tareas

Siguen todas las [reglas de la lista de v6](../006-mi-perfil/tasks.md#reglas-que-valen-para-todas-las-tareas), que incluyen las de v5 y v4: Node 22 en `client/`, fin de línea LF, sin comentarios, sin secretos, textos de `texts.ts`, convenciones del client, CSS con variables, `Action` con su `variant`, tests del client en inglés, servicios mockeados con `apiOk`, `apiHttpError`, `apiNetworkError` y `deferred()`, y commits del dueño. Lo que suma v7:

- **Solo cambia `client/`.** El server, la base y la API no se tocan.
- **Íconos**:
  - Todo ícono se dibuja con `Icon`. Ningún otro archivo de `client/src` dibuja un componente de `lucide-react`: lo importa y lo pasa como prop (`icon={Plus}`). `strokeWidth` y `absoluteStrokeWidth` aparecen solo en `client/src/components/Icon/Icon.tsx`.
  - La regla de v6 "la foto genérica es el único dibujo que no sale de `lucide-react`" deja de valer: desde T039, `Avatar` usa `UserRound`.
  - Ningún carácter ni emoji se usa como ícono.
  - El color sale de `currentColor`, con las variables de RN1 de v4. El tamaño sale de `--icon-size-*`. Ninguna medida ni color suelto en los `.css` ([004]).
- **Botones con solo un ícono**: solo los seis de RN3, con `IconButton`, o con `Tooltip` en el botón de la cuenta. Ningún botón con texto lleva globo, y el nombre de los botones con texto no cambia.
- **Tests del client**: montar la app en una dirección con `renderAppStrict`; buscar los botones por su nombre (`getByRole("button", { name })`) y los íconos con `svg.lucide-…`.
- **Formato**: antes de dar por terminada una tarea, `npm run lint` tiene que pasar en `client/`.
- **Commits**: el dueño commitea a mano. Ninguna tarea commitea.

---

## Fase 1: Setup (infraestructura compartida)

**Propósito**: confirmar que la rama parte de un estado sano, tomar el peso de partida y pasar a los documentos de diseño lo que decidió esta lista. v7 no suma dependencias (plan, Technical Context).

- [ ] T001 Comprobar el punto de partida en la rama `007-iconos`, antes de cambiar nada:
  - `npm run lint`, `npm run type-check` y `npm test` en `client/` (Node 22) y en `server/` (Node 24, con Docker corriendo);
  - `npm run build` en `client/`: anotar el peso con gzip del chunk inicial (`index-*.js`) y del CSS. Es la base para comparar en T054. T062 de 006 anotó 108,96 kB y 5,3 kB, antes de T123–T125;
  - `client/package-lock.json` fija `lucide-react` 1.85.0, y `client/node_modules/lucide-react/LICENSE` existe, con la ISC de Lucide y la MIT de Feather (research R1 y R17).

  Si algo falla antes de empezar, se avisa al dueño y no se arregla dentro de esta lista sin que lo decida.
- [ ] T002 [P] Pasar a los documentos de diseño lo que se comprobó y se decidió al armar esta lista (ver "Decisiones de esta lista"):
  - [research.md](./research.md):
    - R5: el mock responde cualquier consulta, todas en `false` antes de cada test, con `setMediaQuery`, `resetMediaQueries` y `countMediaQueryListeners`;
    - R18: en jsdom, `:focus-visible` da cierto con cualquier foco y no hay `PointerEvent`; los tests usan `userEvent`, espían `matches` cuando presionan un botón y esperan que no haya globo, y buscan cada ícono por su clase `lucide-…`;
  - [data-model.md](./data-model.md), "Constantes": en qué archivo de `client/src/types/` va cada tipo nuevo.

---

## Fase 2: Foundational (requisitos que bloquean todo)

**Propósito**: la base (fase 1 del plan): textos, constantes, variables, tipos, `useMediaQuery`, el `popover` en los tests, `Icon` con `Action`, `StateCard` y `VehicleCard`, el globo, `IconButton`, `AlertMessage`, `FieldHint` y la licencia.

**⚠️ CRITICAL**: ninguna historia puede empezar hasta terminar esta fase.

- [ ] T003 [P] Textos ([contracts/ui.md](./contracts/ui.md#textos)):
  1. Primero `client/__tests__/constants/texts.test.ts`, que tiene que fallar:
     - `texts.editRecordLabel("15/03/2026", "45.000 km")` es "Editar service del 15/03/2026 a 45.000 km";
     - `texts.deleteRecordLabel("15/03/2026", "45.000 km")` es "Eliminar service del 15/03/2026 a 45.000 km";
     - `showPassword` es "Mostrar contraseña", `hidePassword` "Ocultar contraseña" y `close` "Cerrar";
     - `previousPageLabel` es "Página anterior" y `nextPageLabel` "Página siguiente";
     - siguen `previousPage` ("Anterior"), `nextPage` ("Siguiente"), `accountMenu` ("Menú de la cuenta"), `backToMyVehicles` ("Mis vehículos") y `delete` ("Eliminar").
  2. Después `client/src/constants/texts.ts`, con las siete claves de "Se agregan" copiadas tal cual. `edit`, `show`, `hide` y `backArrow` siguen hasta que nadie los use (T017, T046 y T051).
- [ ] T004 [P] Constantes, tipos compartidos y variables ([data-model.md](./data-model.md#constantes)):
  - `client/src/constants/vars.ts`:
    - `ICON_STROKE_WIDTH = 1.75` e `ICON_SIZES = { error: 16, control: 20, state: 32, avatar: 56 } as const`;
    - `TOOLTIP_DELAY_MS = 500` y `TOOLTIP_VIEWPORT_MARGIN_PX = 8`;
    - `COARSE_POINTER_QUERY = "(pointer: coarse)"`, `WIDE_SCREEN_QUERY = "(min-width: 40em)"` y `HOVER_QUERY = "(any-hover: hover)"`;
  - `client/src/types/app.ts`: `IconSize` (`keyof typeof ICON_SIZES`) y `TooltipPlacement` (`top: number`, `left: number` y `side: "below" | "above"`);
  - `client/src/styles/global.css`, en `:root`, junto a las demás medidas por uso y sin cambiar en los cortes: `--icon-size-error: 1rem`, `--icon-size-control: 1.25rem`, `--icon-size-state: 2rem`, `--icon-size-avatar: 3.5rem`, `--tooltip-offset: var(--space-1)` y `--tooltip-max-width: 20rem`. `--paginator-row-gap` sigue hasta T049.
- [ ] T005 Consultas de medios y `popover` en los tests, y `useMediaQuery` (research R4 y R5; depende de T004):
  1. Primero la infraestructura de los tests:
     - `client/__tests__/__mocks__/matchMedia.mock.ts` responde cualquier consulta, con un valor por consulta (`false` si no se fijó). Suma `setMediaQuery(query, matches)`, que avisa solo a los oyentes de esa consulta, `resetMediaQueries()` y `countMediaQueryListeners()`. Salen `setCoarsePointer` y `countPointerListeners`.
     - `client/__tests__/jest.setup.ts`: `resetMediaQueries()` antes de cada test, en lugar de `setCoarsePointer(false)`. Suma `HTMLElement.prototype.showPopover` y `hidePopover`, como hoy `showModal` y `close`: ponen y sacan el atributo `data-popover-open`.
     - `client/__tests__/components/DateField.test.tsx` y `client/__tests__/pages/ServiceRecordFormPage.test.tsx` usan `setMediaQuery(COARSE_POINTER_QUERY, …)`.
  2. Después `client/__tests__/hooks/useMediaQuery.test.tsx`, que reemplaza a `useCoarsePointer.test.tsx` (se borra) y tiene que fallar:
     - devuelve el valor de la consulta al montarse;
     - cambia con `setMediaQuery` de esa consulta y no con la de otra;
     - al desmontarse quita su oyente (`countMediaQueryListeners`).
  3. Después `client/src/hooks/useMediaQuery.tsx`, con `useSyncExternalStore`, y `UseMediaQuery` en `client/src/types/hooks.ts`. `client/src/components/DateField/DateField.tsx` usa `useMediaQuery(COARSE_POINTER_QUERY)`. Se borran `client/src/hooks/useCoarsePointer.tsx` y `UseCoarsePointer`. Los tests de `DateField` y `ServiceRecordFormPage` pasan sin otros cambios.
- [ ] T006 [P] `Icon` ([contracts/ui.md](./contracts/ui.md#icon); research R2; depende de T004):
  1. Primero `client/__tests__/components/Icon.test.tsx`, que tiene que fallar:
     - con cada tamaño, un `<svg>` con `aria-hidden="true"`, `width` y `height` del tamaño nominal (16, 20, 32 y 56) y `stroke-width` `2.625`, `2.1`, `1.3125` y `0.75`;
     - las clases `icon icon--{size}`, la de `className` y la del ícono (`lucide-pencil` con `Pencil`);
     - sin texto ni `<title>`;
     - dentro de un botón con texto, el nombre del botón es solo el texto, y jest-axe no encuentra errores.
  2. Después `client/src/components/Icon/Icon.tsx` y `Icon.css`. En `client/src/types/props.ts`, `IconProps` (`icon: LucideIcon`, `size: IconSize` y `className?: string | undefined`), y también `AlertMessageProps` y `FieldHintProps` del contrato, así T011 y T012, que van en paralelo con T007, no tocan ese archivo:
     - dibuja `<Glyph aria-hidden="true" size={ICON_SIZES[size]} strokeWidth={ICON_STROKE_WIDTH} absoluteStrokeWidth className="icon icon--{size} {className}" />`;
     - `.icon { flex: none; display: block; }` y `.icon--{size}` con `width` y `height` de `var(--icon-size-{size})`.
- [ ] T007 `Action`, `StateCard` y `VehicleCard` con `Icon` ([contracts/ui.md](./contracts/ui.md#componentes-que-cambian); research R2 y R11; depende de T006):
  1. Primero los tests, que tienen que fallar:
     - `client/__tests__/components/Action.test.tsx`:
       - el ícono es un `Icon` de 20 px (`icon--control`, `stroke-width="2.1"` y `action__icon`) antes del texto;
       - con `iconPosition="end"`, va después del texto y el botón suma `action--icon-end`;
       - sin `icon`, ningún `svg`;
       - el nombre del botón es solo su texto;
     - `client/__tests__/components/StateCard.test.tsx`: el ícono con `icon--state` y `stroke-width="1.3125"` (hoy mide 2,33 px en pantalla);
     - `client/__tests__/components/VehicleCard.test.tsx`: la flecha `svg.lucide-chevron-right` con `icon--control` y `aria-hidden`.
  2. Después:
     - `client/src/components/Action/Action.tsx`: `<Icon icon={icon} size="control" className="action__icon" />`, antes o después de los hijos según `iconPosition`, con la clase `action--icon-end` si es `"end"`. `ActionProps.iconPosition?: "start" | "end"` en `client/src/types/props.ts`;
     - `client/src/components/Action/Action.css`: `.action__icon` deja `width` y `height`, que da `Icon`. La regla de hoy que achica el relleno izquierdo de `primary`, `secondary` y `danger` con `:has(> .action__icon)` no se aplica con `action--icon-end`, que achica el derecho;
     - `client/src/components/StateCard/StateCard.tsx` y `StateCard.css`: `Icon size="state"` con la clase `state-card__icon`, que deja `width` y `height`;
     - `client/src/components/VehicleCard/VehicleCard.tsx` y `VehicleCard.css`: `ChevronRight` con `Icon size="control"`, sin tamaño propio.
- [ ] T008 [P] `placeTooltip` ([contracts/ui.md](./contracts/ui.md#placetooltip-helper); research R4; depende de T004):
  1. Primero `client/__tests__/helpers/placeTooltip.test.ts`, que tiene que fallar, con una pantalla de 1.280 × 800 y `margin` 8:
     - un botón en el medio: `side: "below"`, `top` igual a `anchor.bottom` y `left` centrado con el botón;
     - un botón pegado abajo, con `anchor.bottom + height > 792`: `side: "above"` y `top` igual a `anchor.top - height` (CA13);
     - justo en el límite (`anchor.bottom + height = 792`): `side: "below"`;
     - contra el borde derecho, como el botón de la cuenta: `left` igual a `1280 - width - 8` (CL13); contra el izquierdo: `left` igual a 8;
     - un globo más ancho que una pantalla de 320: `left` igual a 8.
  2. Después `client/src/helpers/placeTooltip.ts`: una función pura con la firma del contrato, que devuelve `TooltipPlacement`.
- [ ] T009 El globo: `useTooltip` y `Tooltip` ([contracts/ui.md](./contracts/ui.md#tooltip-y-usetooltip); research R4; data-model.md, "Globo"; depende de T005 y T008):
  1. Primero `client/__tests__/components/Tooltip.test.tsx`, que tiene que fallar. Usa un botón de prueba con su `Tooltip`, temporizadores falsos y `setMediaQuery(HOVER_QUERY, true)` salvo donde dice otra cosa:
     - **con el mouse**: a los 499 ms de `user.hover`, nada; a los 500, el globo con el texto, `popover="manual"`, `aria-hidden="true"`, `data-popover-open` y la clase `tooltip--below` o `tooltip--above`;
     - el mouse sale antes de los 500 ms: no aparece;
     - **sin mouse**: con un toque (`pointer` con `[TouchA]`, CL3, con `matches` espiado) o sin `any-hover` (el celular), no aparece nunca, tampoco con el foco;
     - **con el teclado**: el foco con `:focus-visible` lo abre enseguida (CL10). Un foco sin `:focus-visible` (con `matches` espiado) no lo abre. `blur` lo cierra;
     - **se puede recorrer con el mouse** (CL8): del botón al globo sigue a la vista; al salir de los dos, se cierra;
     - **Escape** lo cierra, y el `keydown` llega con `defaultPrevented` falso (CL7);
     - **al presionar** (`pointerdown`, con `matches` espiado) se cierra, y el mouse no lo vuelve a abrir hasta salir del botón y entrar otra vez. El foco del teclado (sin el espía) sí lo abre;
     - **`disabled`**: si pasa a cierto, se cierra; mientras es cierto, no aparece (CL6);
     - si cambia `label` con el globo abierto, muestra el texto nuevo sin cerrarse;
     - la posición se escribe en `style.top` y `style.left` al abrirse, y otra vez con `resize` y con `scroll`;
     - al desmontarse no quedan temporizadores (`jest.getTimerCount()` en 0) ni oyentes en `document` y `window`;
     - jest-axe con el globo abierto: el nombre del botón no cambia y nada del globo se anuncia.
  2. Después:
     - `client/src/hooks/useTooltip.tsx` y `UseTooltip` en `client/src/types/hooks.ts`, con los estados de data-model.md: oyentes en el botón con `addEventListener` (`pointerenter`, `pointerleave`, `pointerdown`, `focus` y `blur`), `keydown` en `document` solo mientras está abierto, `matchMedia(HOVER_QUERY)` en el momento del evento y `TOOLTIP_DELAY_MS`;
     - `client/src/components/Tooltip/Tooltip.tsx` y `Tooltip.css`, y `TooltipProps` en `client/src/types/props.ts`:
       - el marcado del contrato, solo con `open`;
       - en `useLayoutEffect`: `showPopover()`, el tamaño con `getBoundingClientRect`, `placeTooltip` con `document.documentElement.clientWidth` y `clientHeight` y `TOOLTIP_VIEWPORT_MARGIN_PX`, y `top` y `left` con `element.style`;
       - mientras está abierto, `resize` y `scroll` (en captura y pasivo) lo vuelven a ubicar;
       - el CSS del contrato para `.tooltip`, `.tooltip--below`, `.tooltip--above` y `.tooltip__bubble`, sin el borde ni la transición, que suma T052.
- [ ] T010 `IconButton` ([contracts/ui.md](./contracts/ui.md#iconbutton); research R3; depende de T006 y T009):
  1. Primero `client/__tests__/components/IconButton.test.tsx`, que tiene que fallar:
     - un `<button type="button">` con su `id`, `aria-label` igual a `label`, sin texto visible, las clases `action action--{variant} icon-button` más `className` y un `Icon` de 20 px;
     - las tres variantes: `text`, `dangerText` y `secondary`;
     - el clic llama a `onClick` con `currentTarget` en el botón; con `ariaDisabled`, el botón tiene `aria-disabled="true"` y el clic no lo llama;
     - `ariaControls` pasa a `aria-controls`;
     - con `any-hover` y el mouse encima 500 ms, el globo dice `label`;
     - jest-axe en las tres variantes y con `ariaDisabled`.
  2. Después `client/src/components/IconButton/IconButton.tsx` y `IconButton.css`, e `IconButtonProps` en `client/src/types/props.ts`:
     - el marcado del contrato, con una ref propia para el `Tooltip`;
     - `.icon-button`: `width` y `min-width` de `var(--control-height)`, `padding: 0`, `text-decoration: none` en todos los estados y `background-clip: padding-box`;
     - `.icon-button.action--text` y `.icon-button.action--dangerText`: `background-color: var(--color-secondary-hover)` con `:hover` y `:active`. El color fuerte ya lo da `Action.css`.
- [ ] T011 [P] `AlertMessage` ([contracts/ui.md](./contracts/ui.md#alertmessage); research R9; depende de T006):
  1. Primero `client/__tests__/components/AlertMessage.test.tsx`, que tiene que fallar:
     - un `<p>` con `alert-message` y la clase de `className`;
     - adentro, `svg.lucide-circle-alert` de 20 px (`icon--control`) con `aria-hidden`, y el texto en un `<span>`;
     - con `role="alert"` es una región de alerta; sin `role`, no;
     - el texto que se anuncia es solo el mensaje;
     - jest-axe.
  2. Después `client/src/components/AlertMessage/AlertMessage.tsx` y `AlertMessage.css`, con `AlertMessageProps` de T006:
     - `.alert-message`: `display: flex`, `gap: var(--space-2)`, `font-size: var(--font-size-sm)` y `color: var(--color-danger)`;
     - su `.icon`: `margin-block: calc((1lh - var(--icon-size-control)) / 2)`.
- [ ] T012 [P] `FieldHint` ([contracts/ui.md](./contracts/ui.md#fieldhint); research R9; depende de T006):
  1. Primero `client/__tests__/components/FieldHint.test.tsx`, que tiene que fallar:
     - un `<p>` con su `id`, la clase `field-hint` y el texto;
     - con `error`: la clase `field-hint--error` y `svg.lucide-circle-alert` de 16 px (`icon--error`, `stroke-width="2.625"`) antes del texto;
     - sin `error`, ningún `svg`;
     - sin texto, el `<p>` queda vacío, sin ícono;
     - con `live`, `aria-live="polite"`; sin `live`, sin `aria-live`;
     - jest-axe.
  2. Después `client/src/components/FieldHint/FieldHint.tsx` y `FieldHint.css`, con `FieldHintProps` de T006:
     - las reglas de los `__hint` de hoy: `min-height: 1.25rem`, `margin-top: var(--space-1)`, `--font-size-sm`, `line-height: 1.25rem`, `--color-ink-muted` y `:empty { display: none }`;
     - `.field-hint--error`: `display: flex`, `gap: var(--space-2)` y `color: var(--color-danger)`;
     - su `.icon`: `margin-block: calc((1lh - var(--icon-size-error)) / 2)`.
- [ ] T013 [P] Licencia de los íconos (research R17):
  - `client/src/assets/icons/LICENSE-Lucide.txt`: una copia sin cambios de `client/node_modules/lucide-react/LICENSE`;
  - `README.md`, sección "Licencia": un párrafo con las licencias de terceros. Son Inter y Barlow Semi Condensed (OFL, en `client/src/assets/fonts/`) y Lucide (ISC, con la MIT de Feather, en `client/src/assets/icons/`).

**Checkpoint**: los componentes nuevos pasan sus tests y jest-axe; `Action`, `StateCard` y `VehicleCard` dibujan con `Icon`; lint, type-check y tests del client en verde; la app de v6 sigue funcionando en el navegador.

---

## Fase 3: User Story 1 — Tarjetas de service más livianas (Priority: P1) 🎯 MVP

**Goal**: cada tarjeta de service muestra el lápiz y el tacho en lugar de "Editar" y "Eliminar", con el nombre del service en el lector de pantalla y en el globo, y el foco vuelve al lápiz al cerrar su ventana (fase 2 del plan; research R12; CA6–CA9, CA13, CL1, CL10). Es el producto mínimo de v7.

**Independent Test**: en un vehículo con varios services, dos de ellos del mismo día, editar y eliminar desde el lápiz y el tacho con el mouse, con el teclado, tocando en el celular y con TalkBack o VoiceOver. Mirar los globos de los services que quedan cerca de los bordes de la pantalla.

### Tests para User Story 1

> Se escriben primero y tienen que fallar antes de implementar.

- [ ] T014 [P] [US1] Tests de `client/__tests__/components/ServiceRecordItem.test.tsx` ([contracts/ui.md](./contracts/ui.md#tarjeta-de-service)), con un service del 15/03/2026 a 45.000 km:
  - dos botones con los nombres exactos "Editar service del 15/03/2026 a 45.000 km" y "Eliminar service del 15/03/2026 a 45.000 km", con los `id` `service-record-{id}-edit` y `service-record-{id}-delete` (CA6, CA8);
  - las clases `action--text icon-button` y `action--dangerText icon-button`, con `svg.lucide-pencil` y `svg.lucide-trash-2`;
  - ningún texto visible "Editar" ni "Eliminar"; ningún `aria-describedby`; la fecha y el kilometraje sin `id` (R12);
  - dos services del mismo día, a 45.000 y a 46.200 km, tienen nombres distintos (CL1);
  - el clic en el lápiz llama a `onEdit`, y el del tacho, a `onDelete` con el botón;
  - con `any-hover`, el mouse 500 ms sobre el lápiz muestra un globo con el mismo texto que el nombre (CA7);
  - jest-axe.
- [ ] T015 [P] [US1] Tests de la tarjeta en la pantalla del vehículo:
  - `client/__tests__/pages/VehiclePage.test.tsx` y `client/__tests__/router/GuanteraRouter.test.tsx`: los tests de v4 a v6 que buscan "Editar" o "Eliminar" de una tarjeta pasan a los nombres nuevos y siguen probando lo mismo (R18);
  - en `client/__tests__/router/GuanteraRouter.test.tsx`, `describe` "service card icon buttons", con `renderAppStrict` y `setMediaQuery(HOVER_QUERY, true)`:
    - Enter sobre el lápiz abre "Editar service"; Escape la cierra, el foco vuelve al lápiz y aparece su globo (CL10);
    - con el mouse, "Cancelar" la cierra y el foco vuelve al lápiz sin globo (`:focus-visible` falso, con `matches` espiado);
    - el tacho abre "¿Eliminar este service?", y "Cancelar" devuelve el foco al tacho (CA9).

### Implementación de User Story 1

- [ ] T016 [US1] La tarjeta de service ([contracts/ui.md](./contracts/ui.md#tarjeta-de-service); research R12; depende de T003, T010 y T014):
  - `client/src/components/ServiceRecordItem/ServiceRecordItem.tsx`:
    - `IconButton` `text` con `Pencil` y `label={texts.editRecordLabel(formatDate(record.date), formatKm(record.km))}`;
    - `IconButton` `dangerText` con `Trash2` y `texts.deleteRecordLabel(…)`;
    - los mismos `id`, `onEdit` y `onDelete(event.currentTarget)`;
    - sin `describedBy` ni los `id` de la fecha y el kilometraje;
  - `client/src/components/ServiceRecordItem/ServiceRecordItem.css`: `service-record-item__actions` con `gap: var(--space-2)`, y salen las reglas de subrayado de "Editar".
- [ ] T017 [US1] Sacar `texts.edit` de `client/src/constants/texts.ts` y su fila de `client/__tests__/constants/texts.test.ts`. Antes, `grep -rn "texts\.edit\b" client/src client/__tests__` no encuentra nada. `delete` sigue (depende de T016).

**Checkpoint**: la tarjeta de service tiene el lápiz y el tacho; T014 y T015 en verde; con el mouse, los globos aparecen en el navegador.

---

## Fase 4: User Story 2 — Reconocer cada acción de un vistazo (Priority: P1)

**Goal**: los íconos con texto de RN4 y la foto de RN5 en todas las pantallas, y ninguno en los lugares de RN2 (fase 3 del plan; research R9–R11 y R13; CA2, CA3, CA14–CA22, CL9, CL14, CL16).

**Independent Test**: recorrer "Mis vehículos", la pantalla de un vehículo, "Mi perfil", las ventanas, las confirmaciones, las pantallas sin sesión y las de los enlaces. Provocar los estados vacíos y de error, los avisos y los mensajes en rojo. Comparar cada ícono con RN4 y buscar íconos en los lugares de RN2.

### Tests para User Story 2

> Se escriben primero y tienen que fallar antes de implementar. Cada uno comprueba también que no hay `svg` en los lugares de RN2 de su pantalla.

- [ ] T018 [P] [US2] Tests del menú en `client/__tests__/components/AccountMenu.test.tsx` (CA15):
  - con el menú abierto, "Mi perfil" tiene `svg.lucide-user-round` y "Cerrar sesión" `svg.lucide-log-out`, los dos de 20 px, con `aria-hidden` y antes del texto;
  - sus nombres siguen siendo exactamente "Mi perfil" y "Cerrar sesión";
  - el email (`#account-menu-email`) no tiene `svg`;
  - la flecha del botón es un `Icon` de 20 px (`icon--control`, `stroke-width="2.1"`).
- [ ] T019 [P] [US2] Tests de `client/__tests__/components/BackLink.test.tsx` (CA16; research R11):
  - el enlace a `#/` tiene `svg.lucide-arrow-left` con `action__icon` y `aria-hidden`, antes del texto;
  - su nombre es exactamente "Mis vehículos", y su texto no tiene "←";
  - no hay `.back-link__text`.
- [ ] T020 [P] [US2] Tests de "Mis vehículos" y de la pantalla del vehículo, en `client/__tests__/pages/MyVehiclesPage.test.tsx`, `client/__tests__/components/VehicleCard.test.tsx`, `client/__tests__/pages/VehiclePage.test.tsx` y `client/__tests__/components/ServiceRecordFilters.test.tsx`:
  - **"Mis vehículos"** (CA14, CA21, CL14):
    - "Agregar vehículo" con `svg.lucide-plus` antes del texto, con la lista y en "Sin vehículos";
    - "Sin vehículos" con `lucide-car` y "No se pudo cargar." con `lucide-wifi-off`, los dos con `icon--state`;
    - en la tarjeta de vehículo, el único `svg` es `lucide-chevron-right`: la patente, la cantidad de services y "Último: …" no tienen ícono (RN2);
    - "Reintentar" sin `svg` (RN2);
  - **botones** (CA14, CA16, CL14), con los nombres de siempre:
    - "Agregar service" con `svg.lucide-plus`, también en "Sin services";
    - "Descargar libreta" con `svg.lucide-file-down`, y no `lucide-arrow-down`;
    - "Corregir patente" con `svg.lucide-pencil`, y "Eliminar vehículo" con `svg.lucide-trash-2`;
    - "Limpiar filtros" con `svg.lucide-x`, al lado de "Mostrando X de Y services" y en "Sin resultados";
  - **mensajes**: los dos `vehicle-page__alert` (por ejemplo, "Este vehículo fue eliminado desde otro dispositivo.") con `svg.lucide-circle-alert` antes del texto, `role="alert"` y su clase (escenario 8);
  - **estados** (CA21): "Sin services" con `lucide-wrench`, "Sin resultados" con `lucide-search-x` y "No se pudo cargar." con `lucide-wifi-off`, los tres con `icon--state`;
  - **filtros** (CA17, CL9):
    - la búsqueda con `svg.lucide-search` dibujado por `Icon`;
    - el año con `svg.lucide-calendar` y `svg.lucide-chevron-down`, los dos con `aria-hidden`;
    - en el filtro, solo el campo de búsqueda y el `<select>` reciben el foco;
    - `#clear-filters` con `svg.lucide-x`;
  - **RN2** (CA2, CA3): ningún `svg` en el `<h1>` con la patente, la cantidad de services, "Último: …", "Mostrando X de Y services", "Página X de Y", los datos de las tarjetas ni "Reintentar" de "No se pudo cargar.".
- [ ] T021 [P] [US2] Tests de `client/__tests__/pages/ProfilePage.test.tsx` (CA16):
  - `#change-email` y `#change-password` con `svg.lucide-pencil`, y `#delete-account` con `svg.lucide-trash-2`, como `action__icon` antes del texto;
  - sus nombres no cambian;
  - ningún `svg` en el `<h1>`, los `<h2>` de las tarjetas, el email ni el aviso del cambio pendiente (RN2).
- [ ] T022 [P] [US2] Tests de los campos (CA17, CA18; research R8 y R9):
  - `client/__tests__/components/TextField.test.tsx`:
    - con `icon={Calendar}`, el `svg` va después del `<input>`, con `text-field__icon` y `aria-hidden`, y no recibe el foco; sin `icon`, ningún `svg`;
    - la línea de abajo es un `FieldHint`: con error, `svg.lucide-circle-alert` de 16 px antes del mensaje; con la pista, ninguno;
    - `aria-describedby` sigue apuntando a esa línea;
  - `client/__tests__/components/DateField.test.tsx`:
    - con mouse (lo de siempre), un `TextField` con `svg.lucide-calendar` a la derecha;
    - con `setMediaQuery(COARSE_POINTER_QUERY, true)`, `svg.lucide-calendar` dentro de `date-field__control`, y el `<input type="date">` sigue siendo lo único que recibe el foco;
    - en los dos casos, la línea es un `FieldHint`;
  - `client/__tests__/components/PasswordField.test.tsx`: la línea es un `FieldHint`, con el ícono solo en el error. El ojo va en T040;
  - `client/__tests__/components/WorkDoneField.test.tsx`: la línea es un `FieldHint` con `aria-live="polite"`; el error lleva el ícono; la pista, "Máximo 500 caracteres." y "Máximo 20 renglones." no (RN2).
- [ ] T023 [P] [US2] Tests de `client/__tests__/components/ScreenAlert.test.tsx` y `client/__tests__/components/AppHeader.test.tsx`:
  - `ScreenAlert`: un `AlertMessage` con `role="alert"`, la clase `screen-alert` y `svg.lucide-circle-alert` de 20 px;
  - `AppHeader`: el mensaje de "Cerrar sesión" sin conexión (CL27 de v6) con el mismo ícono, `role="alert"` y la clase `app-header__alert`.
- [ ] T024 [P] [US2] Tests de las seis pantallas con ventana: `client/__tests__/pages/AddVehiclePage.test.tsx`, `EditPlatePage.test.tsx`, `ServiceRecordFormPage.test.tsx`, `DeleteAccountPage.test.tsx`, `ChangeEmailPage.test.tsx` y `ChangePasswordPage.test.tsx`:
  - el `window__alert` ("No se pudo guardar. Revisá tu conexión e intentá de nuevo.", "Demasiados intentos…") con `svg.lucide-circle-alert` antes del texto, `role="alert"` y su clase (escenario 8);
  - el error de un campo con el ícono de 16 px: en "Agregar service", "Kilometraje" vacío al tocar "Guardar" (escenario 6, CA18);
  - en "Editar service", "No encontramos lo que buscás." con `svg.lucide-file-question-mark`;
  - RN2: ningún `svg` en "Guardar", "Enviar enlace", "Cancelar", el botón rojo de "Eliminar tu cuenta", sus textos de espera ni los títulos.
- [ ] T025 [P] [US2] Tests de las pantallas sin sesión: `client/__tests__/pages/LoginPage.test.tsx`, `SignupPage.test.tsx`, `RecoverPasswordPage.test.tsx`, `NewPasswordPage.test.tsx` y `ConfirmEmailPage.test.tsx`:
  - en "Iniciá sesión":
    - "Tu sesión se cerró. Iniciá sesión de nuevo." con `svg.lucide-circle-alert` (escenario 8);
    - "Tu cuenta fue eliminada." y "Listo. Ya podés entrar con tu contraseña nueva." sin ícono (CL16, RN2);
    - "Email o contraseña incorrectos." y "Demasiados intentos. Probá de nuevo en 15 minutos." con el ícono, dentro de la región `role="alert"`, que queda vacía cuando no hay mensaje;
  - los mensajes en rojo de las otras cuatro pantallas, con el ícono y dentro de su región;
  - RN2: ningún `svg` en "Entrar", "Crear cuenta", "Enviar enlace", "Guardar contraseña", "Reenviar el enlace", "Iniciar sesión", "Crear una cuenta", "Me olvidé la contraseña" ni en "Guantera".
- [ ] T026 [P] [US2] Tests de `client/__tests__/components/Toast.test.tsx` (CA19): `svg.lucide-circle-check` de 20 px, con `aria-hidden`, antes de "Service guardado.", y el texto que se anuncia es solo el mensaje.
- [ ] T027 [P] [US2] Tests de `client/__tests__/components/ConfirmDialog.test.tsx` (CA20; ver "Decisiones de esta lista"):
  - `svg.lucide-triangle-alert` con `icon--state`, arriba del `<h2>`, dentro de `confirm-dialog__header`, junto con el `<p>`;
  - ningún botón "Cerrar" ni `#window-close`;
  - "Cancelar" y el botón rojo, sin `svg` (RN2);
  - jest-axe.
- [ ] T028 [US2] Tests de `AuthCard` y de las pantallas de los enlaces (CA21; research R10):
  - `client/__tests__/components/AuthCard.test.tsx`:
    - con `icon` y `text`: `auth-card__state` con un `svg` de `icon--state` con `aria-hidden`, el `<h1>` y un `<p>` con el texto;
    - sin `icon`, como hoy;
  - `client/__tests__/pages/NewPasswordPage.test.tsx` y `EmailConfirmationLinkPage.test.tsx`: "Este enlace ya no sirve" con `svg.lucide-link-2-off`;
  - `client/__tests__/pages/EmailChangeLinkPage.test.tsx`: "Email actualizado" con `svg.lucide-mail-check`, "Este enlace ya no sirve" con `svg.lucide-link-2-off` y "No se pudo cambiar el email" con `svg.lucide-mail-x`;
  - en las tres pantallas:
    - "No se pudo cargar." sigue siendo `StateCard` con `lucide-wifi-off`;
    - "Guantera", el lema, "Pedir un enlace nuevo", "Iniciar sesión" y "Continuar" sin `svg`;
    - jest-axe en cada estado.

  Va después de T025, porque los dos tocan `NewPasswordPage.test.tsx`.
- [ ] T029 [P] [US2] Tests de `client/__tests__/components/Avatar.test.tsx` y `client/__tests__/pages/NotFoundPage.test.tsx`:
  - `Avatar` (CA22):
    - `<span class="avatar avatar--{size}" aria-hidden="true">` con `svg.lucide-user-round`, de `icon--control` en `header` y de `icon--avatar` (`stroke-width="0.75"`) en `profile`;
    - sin `clipPath` ni `id`;
    - jest-axe con los dos tamaños juntos;
  - `NotFoundPage`: `svg.lucide-file-question-mark`, e "Ir a Mis vehículos" sin `svg`.

### Implementación de User Story 2

- [ ] T030 [P] [US2] Menú de la cuenta (research R11 y R13; depende de T006 y T018):
  - `client/src/components/AccountMenu/AccountMenu.tsx`: `<Icon icon={UserRound} size="control" />` antes de "Mi perfil" y `<Icon icon={LogOut} size="control" />` antes de "Cerrar sesión". La flecha del botón pasa a `<Icon icon={ChevronDown} size="control" />`;
  - `client/src/components/AccountMenu/AccountMenu.css`: `account-menu__item` suma `gap: var(--space-2)`, y sale el tamaño propio de la flecha.
- [ ] T031 [P] [US2] `BackLink` (research R11; depende de T006 y T019):
  - `client/src/components/BackLink/BackLink.tsx`: `<Icon icon={ArrowLeft} size="control" className="action__icon" />` y `texts.backToMyVehicles`. Salen el `<span>` con `texts.backArrow` y `.back-link__text`;
  - `client/src/components/BackLink/BackLink.css`: `.action.back-link:hover { text-decoration: underline; }`.

  `texts.backArrow` sigue en `texts.ts` hasta T051.
- [ ] T032 [US2] Botones y filtros de la pantalla del vehículo (research R8 y R11; depende de T007 y T020):
  - `client/src/pages/VehiclePage/VehiclePage.tsx`:
    - `icon={FileDown}` en lugar de `ArrowDown`;
    - `icon={Pencil}` en "Corregir patente" e `icon={Trash2}` en "Eliminar vehículo";
    - `icon={X}` en "Limpiar filtros" de "Sin resultados";
  - `client/src/components/ServiceRecordFilters/ServiceRecordFilters.tsx` y `ServiceRecordFilters.css`:
    - la lupa y la flecha del año pasan por `Icon size="control"`;
    - el año suma `Icon icon={Calendar}` a la izquierda, en `--color-ink`, a `--space-3` del borde y con `pointer-events: none`;
    - el `<select>` suma a la izquierda `--space-3` + `--icon-size-control` + `--space-2`;
    - con `@container (max-width: 10em)`, las distancias pasan a `--space-2`;
    - "Limpiar filtros" con `icon={X}`.
- [ ] T033 [P] [US2] Botones de "Mi perfil" (research R11; depende de T006 y T021): en `client/src/pages/ProfilePage/ProfilePage.tsx`, `<Icon icon={Pencil} size="control" className="action__icon" />` antes del texto de `#change-email` y `#change-password`, y `Trash2` en `#delete-account`.
- [ ] T034 [P] [US2] Íconos y línea de los campos (research R8 y R9; depende de T012 y T022):
  - `client/src/components/TextField/TextField.tsx` y `TextField.css`, y `TextFieldProps.icon?: LucideIcon` en `client/src/types/props.ts`:
    - `icon` dibujado a la derecha con `Icon size="control"` y la clase `text-field__icon`, en `--color-ink`, con `pointer-events: none` y a `--space-3` del borde (`--space-2` con el campo angosto);
    - el `<input>` suma a la derecha `--space-3` + `--icon-size-control` + `--space-2`;
  - `client/src/components/DateField/DateField.tsx` y `DateField.css`:
    - con mouse, `TextField` con `icon={Calendar}`;
    - con pantalla táctil, `Icon icon={Calendar}` en `date-field__control`, a la derecha y detrás del `<input type="date">` transparente, que cubre todo el campo y queda encima (el toque le llega a él, CL9), y `date-field__display` deja ese lugar;
  - la línea de abajo es `FieldHint` en `TextField`, `PasswordField`, `DateField` con pantalla táctil y `WorkDoneField`:
    - `WorkDoneField` lo usa con `live` y con `error` solo si hay error;
    - el `id` de la línea y `aria-describedby` no cambian;
  - salen las reglas `__hint` de `TextField.css`, `PasswordField.css`, `DateField.css` y `WorkDoneField.css`, que pasaron a `FieldHint.css` (T012). Quedan las reglas `@container` de cada campo.
- [ ] T035 [US2] `AlertMessage` en los dieciséis mensajes en rojo (research R9; depende de T011, T020 y T023–T025):
  - `client/src/components/ScreenAlert/ScreenAlert.tsx`: `AlertMessage role="alert" className="screen-alert"`;
  - `client/src/components/AppHeader/AppHeader.tsx`: `AlertMessage role="alert" className="app-header__alert"`;
  - los `window__alert` de `AddVehiclePage.tsx`, `EditPlatePage.tsx`, `ServiceRecordFormPage.tsx`, `DeleteAccountPage.tsx`, `ChangeEmailPage.tsx` y `ChangePasswordPage.tsx` (en `client/src/pages/`), con `role="alert"` y su clase;
  - los dos `vehicle-page__alert` de `client/src/pages/VehiclePage/VehiclePage.tsx`;
  - "Tu sesión se cerró. Iniciá sesión de nuevo." de `client/src/pages/LoginPage/LoginPage.tsx`, con `role="alert"` y sus clases `login-page__notice login-page__notice--error`;
  - dentro de las regiones `role="alert"` de `LoginPage`, `SignupPage`, `RecoverPasswordPage`, `NewPasswordPage` y `ConfirmEmailPage`, un `AlertMessage` sin `role` y solo si hay mensaje, así la región queda vacía (`.live-region:empty`);
  - en el `.css` de cada lugar (`Window.css`, `VehiclePage.css`, `ScreenAlert.css`, `AppHeader.css` y los de las pantallas), queda solo la posición; el color y el tamaño de la letra los da `AlertMessage.css`;
  - los mensajes que no son rojos no cambian (RN2, CL16).
- [ ] T036 [P] [US2] Aviso (research R10; depende de T006 y T026): `client/src/components/Toast/Toast.tsx` y `Toast.css`:
  - `toast__message` pasa a una fila flex con `gap: var(--space-2)`;
  - adentro, `Icon icon={CircleCheck} size="control"`, con `margin-block: calc((1lh - var(--icon-size-control)) / 2)`, y el texto en un `<span>`.
- [ ] T037 [P] [US2] Confirmaciones (research R10; depende de T006 y T027): `client/src/components/ConfirmDialog/ConfirmDialog.tsx` y `ConfirmDialog.css`:
  - `confirm-dialog__header` con `Icon icon={TriangleAlert} size="state"` en `--color-danger`, el `<h2>` y el `<p>`;
  - es una columna centrada: `display: grid`, `justify-items: center`, `text-align: center` y `gap: var(--space-2)`;
  - los botones no cambian (RN5 de v4).
- [ ] T038 [US2] Pantallas de los enlaces (research R10; depende de T006, T028 y T035, que también toca `NewPasswordPage.tsx`):
  - `client/src/components/AuthCard/AuthCard.tsx` y `AuthCard.css`, y `AuthCardProps` suma `icon?: LucideIcon` y `text?: string`:
    - con `icon`, `<div class="auth-card__state">` con `Icon size="state"` en `--color-ink-muted`, el `<h1>` y `<p>{text}</p>`;
    - es una columna centrada (`justify-items: center` y `text-align: center`);
    - "Guantera", el lema y los `children` no cambian;
  - `client/src/pages/NewPasswordPage/NewPasswordPage.tsx` y `client/src/pages/EmailConfirmationLinkPage/EmailConfirmationLinkPage.tsx`: "Este enlace ya no sirve" con `icon={Link2Off}` y su texto en `text`;
  - `client/src/pages/EmailChangeLinkPage/EmailChangeLinkPage.tsx`: `MailCheck`, `Link2Off` y `MailX`;
  - en los `.css` de esas pantallas, salen las reglas de su título y su texto que ya no se usan;
  - en `client/src/pages/EmailConfirmationLinkPage/EmailConfirmationLinkPage.css` salen también `__alert`, `__form` y `__links`, que el `.tsx` ya no usaba antes de v7. Antes de sacarlas, `grep -rnE "email-confirmation-link-page__(alert|form|links)" client/src` las encuentra solo en ese `.css`.
- [ ] T039 [US2] Foto genérica y "Página no encontrada" (research R1 y R13; depende de T006, T029 y T035):
  - `client/src/components/Avatar/Avatar.tsx` y `Avatar.css`:
    - `<span class="avatar avatar--{size}" aria-hidden="true">` con `Icon icon={UserRound}`: `size="control"` en `header` y `size="avatar"` en `profile`;
    - `display: grid`, `place-items: center`, `border-radius: 50%`, fondo `--color-line`, color `--color-ink-muted` y el tamaño de `--avatar-size-header` o `--avatar-size-profile`;
    - salen el `<svg>` propio, el `clipPath` y `useId`;
    - la regla del anillo blanco con el menú abierto (`AccountMenu.css`) no cambia;
  - `client/src/pages/NotFoundPage/NotFoundPage.tsx` y `client/src/pages/ServiceRecordFormPage/ServiceRecordFormPage.tsx`: `FileQuestionMark` en lugar de `FileQuestion`.

**Checkpoint**: US1 y US2 funcionan juntas; T018–T029 en verde; cada pantalla muestra los íconos de RN4 y RN5, y ninguno en los lugares de RN2.

---

## Fase 5: User Story 3 — El ojo, la X y las flechas del paginador (Priority: P2)

**Goal**: el ojo de los campos de contraseña, la X de las siete ventanas (que mientras se guarda no hace nada, como "Cancelar" y Escape), el paginador de una fila y el globo del botón de la cuenta (fase 4 del plan; research R5–R8 y R13; CA10–CA13, CL2, CL3, CL6, CL7, CL11–CL13, CL15).

**Independent Test**: usar el ojo en cada campo de contraseña y cerrar cada ventana con la X, también mientras guarda. Recorrer el paginador en un celular de 320 px y en la computadora, con el mouse, con el teclado y con el lector de pantalla.

### Tests para User Story 3

> Se escriben primero y tienen que fallar antes de implementar.

- [ ] T040 [P] [US3] Tests del ojo en `client/__tests__/components/PasswordField.test.tsx` (CA10; research R8):
  - `#{id}-toggle` es un `IconButton` `text` llamado "Mostrar contraseña", con `svg.lucide-eye` y `aria-controls` igual al `id` del campo;
  - al tocarlo: el campo pasa a `type="text"`, el botón se llama "Ocultar contraseña" y tiene `svg.lucide-eye-off`; lo escrito sigue y el foco queda en el botón;
  - otro toque vuelve atrás;
  - no hay texto visible "Mostrar" ni "Ocultar";
  - con `any-hover` y el foco del teclado, el globo dice "Mostrar contraseña" y, después de Enter, "Ocultar contraseña", sin cerrarse;
  - jest-axe.
- [ ] T041 [P] [US3] Tests de la X en `client/__tests__/components/Window.test.tsx` ([contracts/ui.md](./contracts/ui.md#ventanas); research R7):
  - `window__header` tiene el `<h2>` y después `#window-close`: un `IconButton` `text` llamado "Cerrar", con `svg.lucide-x`. En el documento va antes de los `children`;
  - al abrirse, el foco va a `initialFocusRef`, y Shift+Tab desde ahí llega a la X (escenario 10);
  - el clic en la X llama una vez a `onClose`, y Escape (el evento `cancel`) también;
  - con `pending`:
    - la X tiene `aria-disabled="true"` y su clic no llama a `onClose`;
    - el `cancel` queda con `defaultPrevented` y no llama a `onClose`;
    - cuando `pending` vuelve a falso, la X y Escape cierran otra vez;
  - con `any-hover` y el foco del teclado en la X, el globo "Cerrar";
  - jest-axe con y sin `pending`.
- [ ] T042 [P] [US3] Tests de las cuatro ventanas de v4 mientras guardan, en `client/__tests__/pages/AddVehiclePage.test.tsx`, `EditPlatePage.test.tsx` y `ServiceRecordFormPage.test.tsx` ("Agregar service" y "Editar service"). Tienen que fallar antes de T048 (CL2, aclaración de `/speckit-plan`):
  - **con el guardado en camino** (`deferred()`):
    - la X y "Cancelar" tienen `aria-disabled="true"`;
    - tocar la X, tocar "Cancelar" o apretar Escape no cierra la ventana: no se llama a `goBack` y la dirección no cambia;
    - cuando el guardado termina bien, la ventana se cierra o abre el vehículo como en v6, con su aviso;
    - si falla, la ventana sigue abierta con su mensaje, y la X y "Cancelar" vuelven a funcionar;
  - **sin guardar**: la X cierra igual que "Cancelar", y el foco vuelve al botón que la abrió (`returnFocusIds` de cada pantalla), también al lápiz en "Editar service" (CA11);
  - en "Editar service", los estados "No se pudo cargar." y "No encontramos lo que buscás." también tienen la X, que cierra.
- [ ] T043 [P] [US3] Tests de la X en las ventanas de v6: `client/__tests__/pages/DeleteAccountPage.test.tsx`, `ChangeEmailPage.test.tsx` y `ChangePasswordPage.test.tsx`:
  - la X cierra con `goBack("/perfil")`, y el foco vuelve a `#delete-account`, `#change-email` o `#change-password`;
  - mientras envía, la X tiene `aria-disabled="true"` y no cierra;
  - el test de `DeleteAccountPage` que busca "Mostrar" pasa a "Mostrar contraseña".
- [ ] T044 [P] [US3] Tests del paginador ([contracts/ui.md](./contracts/ui.md#paginador); research R6; data-model.md, "Paginador"):
  - `client/__tests__/components/Paginator.test.tsx`:
    - **angosto**, lo de siempre: `#paginator-previous` y `#paginator-next` son `IconButton` `secondary` llamados "Página anterior" y "Página siguiente", con `svg.lucide-chevron-left` y `svg.lucide-chevron-right` y sin texto, con "Página 2 de 4" en el medio (CA12);
    - en la página 1, solo "Página siguiente", y `.paginator__previous` queda vacío pero está; en la última, al revés (RN6);
    - **desde 640 px** (`setMediaQuery(WIDE_SCREEN_QUERY, true)`): `Action` `secondary` "Anterior", con la flecha antes del texto, y "Siguiente", con la flecha después y `action--icon-end`;
    - si la consulta cambia con el paginador a la vista, cambian los botones;
    - **`busy`**: `aria-disabled` en los dos anchos, y el clic no llama;
    - **globo**: con `any-hover`, "Página siguiente" lo muestra en el angosto; desde 640 px, "Siguiente" no tiene globo (FR-003);
    - jest-axe en los dos anchos;
  - `client/__tests__/components/PagedList.test.tsx`, `client/__tests__/pages/VehiclePage.test.tsx`, `client/__tests__/pages/MyVehiclesPage.test.tsx` y `client/__tests__/router/GuanteraRouter.test.tsx`: los tests que buscan "Anterior" o "Siguiente" pasan a "Página anterior" y "Página siguiente", o fijan `WIDE_SCREEN_QUERY` si prueban la computadora. Siguen probando lo mismo.
- [ ] T045 [P] [US3] Tests del globo del botón de la cuenta en `client/__tests__/components/AccountMenu.test.tsx` (`describe` "tooltip", con `setMediaQuery(HOVER_QUERY, true)`; escenario 8):
  - el mouse 500 ms sobre `#account-menu-button` muestra "Menú de la cuenta";
  - el clic abre el menú y el globo desaparece; con el menú abierto no vuelve, aunque el mouse siga encima (CL6);
  - con el menú cerrado, el foco del teclado lo muestra, y Escape lo cierra;
  - el botón sigue con `aria-label="Menú de la cuenta"`;
  - sin `any-hover`, nunca aparece;
  - jest-axe con el globo a la vista.

### Implementación de User Story 3

- [ ] T046 [P] [US3] El ojo (research R8; depende de T003, T010 y T040):
  - `client/src/components/PasswordField/PasswordField.tsx`: `IconButton` `text` con `id="{id}-toggle"`, `icon={visible ? EyeOff : Eye}`, `label={visible ? texts.hidePassword : texts.showPassword}`, `ariaControls={id}` y `className="password-field__toggle"`, con el mismo `useState`;
  - `client/src/components/PasswordField/PasswordField.css`:
    - el ojo, con posición absoluta en `top: 0` y `right: 0`, del alto del campo;
    - el `<input>` deja a la derecha `var(--control-height)`;
    - con `@container (max-width: 10em)`, el ojo pasa debajo del campo, a la derecha, con las reglas de hoy (CL15);
  - después, se sacan `texts.show` y `texts.hide` de `client/src/constants/texts.ts` y sus filas de `client/__tests__/constants/texts.test.ts`.
- [ ] T047 [P] [US3] La X en `Window` ([contracts/ui.md](./contracts/ui.md#ventanas); research R7; depende de T003, T010 y T041):
  - `client/src/components/Window/Window.tsx`, y `WindowProps.pending?: boolean` en `client/src/types/props.ts`:
    - `window__header` con el `<h2>` y `<IconButton id="window-close" className="window__close" variant="text" icon={X} label={texts.close} ariaDisabled={pending} onClick={onClose} />`;
    - `onCancel` siempre hace `preventDefault()`, y llama a `onClose` solo sin `pending`;
  - `client/src/components/Window/Window.css`:
    - `.window__header`: `display: flex`, `align-items: flex-start`, `gap: var(--space-2)` y `margin-bottom: var(--space-4)`;
    - `.window__title`: `flex: 1 1 auto`, `min-width: 0` y sin `margin-bottom`;
    - `.window__close`: `flex: none` y `margin-block: calc((var(--font-size-heading) * 1.25 - var(--control-height)) / 2)`.
- [ ] T048 [US3] Las siete ventanas pasan `pending` (research R7; data-model.md, "Ventana"; depende de T042, T043 y T047):
  - `client/src/pages/AddVehiclePage/AddVehiclePage.tsx`: un `close` que vuelve sin hacer nada si `pendingRef.current` y si no hace `goBack("/")`. Lo usan `Window` y "Cancelar", que suma `ariaDisabled={pending}`. `closeWithLimit` no cambia;
  - `client/src/pages/EditPlatePage/EditPlatePage.tsx` y `client/src/pages/ServiceRecordFormPage/ServiceRecordFormPage.tsx`:
    - `close` vuelve sin hacer nada si `pendingRef.current`, y "Cancelar" suma `ariaDisabled={pending}`;
    - después de guardar, ponen `pendingRef.current = false` antes de llamar a `close`, así siguen cerrando;
  - las siete ventanas pasan `pending` a `Window`. También `DeleteAccountPage`, `ChangeEmailPage` y `ChangePasswordPage`, cuyo `close` y "Cancelar" ya lo respetan. En "Editar service", las ventanas de "No se pudo cargar." y "No encontramos lo que buscás." no guardan nada, así que pasan `false`.
- [ ] T049 [P] [US3] Paginador de una fila ([contracts/ui.md](./contracts/ui.md#paginador); research R6; depende de T005, T007, T010 y T044):
  - `client/src/components/Paginator/Paginator.tsx`, con `useMediaQuery(WIDE_SCREEN_QUERY)`:
    - angosto: `IconButton` `secondary` con `ChevronLeft` y `texts.previousPageLabel`, y con `ChevronRight` y `texts.nextPageLabel`, con `ariaDisabled={busy}`;
    - desde 640 px: `Action` `secondary` con `icon={ChevronLeft}` y "Anterior", y con `icon={ChevronRight}`, `iconPosition="end"` y "Siguiente";
    - los mismos `id`;
  - `client/src/components/Paginator/Paginator.css`:
    - la grilla del contrato con las columnas `var(--control-height) minmax(0, 1fr) var(--control-height)` y, desde `40em`, `minmax(0, 1fr) auto minmax(0, 1fr)`;
    - `.paginator__status` centrado, con `min-width: 0`;
    - la caja de la flecha que falta conserva su columna;
    - salen las reglas de v5 para el celular: `flex-wrap`, `order: -1`, `flex-basis: 100%` y `:empty { display: none }`;
  - `client/src/styles/global.css`: sale `--paginator-row-gap`.
- [ ] T050 [P] [US3] Globo del botón de la cuenta (research R13; depende de T009, T030 y T045): en `client/src/components/AccountMenu/AccountMenu.tsx`, `<Tooltip anchorRef={buttonRef} label={texts.accountMenu} disabled={open} />` junto al botón, con la ref del botón de `useAccountMenu`.

**Checkpoint**: US1 a US3 funcionan; T040–T045 en verde; las siete ventanas no se cierran mientras guardan; el paginador va en una fila en el celular.

---

## Fase 6: User Story 4 — Con lector de pantalla, alto contraste, letra grande y conexión lenta (Priority: P3)

**Goal**: ningún emoji ni carácter usado como ícono en los textos, el globo visible en el modo de alto contraste y sin transición con "reducir el movimiento", y los nombres y jest-axe de las pantallas que cambiaron (fase 5 del plan; research R14–R16; CA1, CA4, CA23, CA24, CL4, FR-006, FR-007).

**Independent Test**: recorrer la aplicación con TalkBack o VoiceOver, con el modo de alto contraste de Windows, con la letra al 200 % en un celular de 320 px, con la opción de reducir el movimiento y con una conexión lenta. Descargar una libreta.

- [ ] T051 [P] [US4] Textos sin emojis ni caracteres usados de ícono (research R15; depende de T031):
  1. Primero, en `client/__tests__/constants/texts.test.ts`, un test que tiene que fallar por `backArrow`:
     - recorre todas las claves de `texts`, y llama a las funciones con valores de ejemplo ("15/03/2026", "45.000 km", "ana@mail.com", "AB 123 CD", 2, 4…);
     - ningún texto tiene un emoji (`/\p{Extended_Pictographic}/u`), "←", "›" ni "▾";
     - ninguno empieza con "+".
  2. Después se saca `backArrow` de `client/src/constants/texts.ts`, con su fila de `texts.test.ts`. Desde T031 nadie lo usa: `grep -rn "backArrow" client/src client/__tests__` lo confirma.
- [ ] T052 [P] [US4] El globo con alto contraste y movimiento reducido (research R4 y R14; CA23, CL4; depende de T009), en `client/src/components/Tooltip/Tooltip.css`:
  - `.tooltip__bubble` suma `border: 0.0625rem solid transparent`;
  - `.tooltip` aparece con `transition: opacity var(--duration)` y `@starting-style { opacity: 0; }`, como el menú de la cuenta, y se va sin transición;
  - ningún `.css` usa `forced-color-adjust`.

  Es CSS, que jsdom no calcula: se mide en Chrome en T058, con la emulación de `forced-colors` y de "reducir el movimiento".
- [ ] T053 [P] [US4] Nombres y jest-axe de las pantallas que cambiaron (FR-007, FR-009, SC-002; escenario 1; ver "Decisiones de esta lista"):
  - **nombres** (`toHaveAccessibleName`, exactos): "Agregar service", "Descargar libreta", "Limpiar filtros", "Corregir patente" y "Eliminar vehículo" en `client/__tests__/pages/VehiclePage.test.tsx`; "Agregar vehículo" en `MyVehiclesPage.test.tsx`; "Cambiar email", "Cambiar contraseña" y "Eliminar cuenta" en `ProfilePage.test.tsx`; "Anterior" y "Siguiente" desde 640 px en `Paginator.test.tsx`;
  - **ningún ícono se anuncia**: en esas pantallas, `container.querySelectorAll("svg:not([aria-hidden='true'])")` está vacío;
  - **solo los seis botones de RN3 muestran únicamente un ícono** (FR-003, SC-002): en cada pantalla del recorrido de jest-axe de abajo, todo `button` o `a` cuyo `textContent` queda vacío es uno de estos: `#account-menu-button`, `#service-record-{id}-edit`, `#service-record-{id}-delete`, `#{id}-toggle` de un campo de contraseña, `#window-close`, `#paginator-previous` o `#paginator-next`;
  - **jest-axe** con los íconos nuevos a la vista, en `client/__tests__/router/GuanteraRouter.test.tsx` con `renderAppStrict`:
    - la pantalla de un vehículo con los filtros, el paginador, un mensaje en rojo y un aviso;
    - una ventana con la X, un error de campo, el `window__alert` y el globo de la X abierto;
    - las dos confirmaciones;
    - "Mi perfil" con el menú abierto;
    - "Iniciá sesión" con "Tu sesión se cerró…" y "Email o contraseña incorrectos.".

**Checkpoint**: las cuatro historias funcionan; T051 y T053 en verde.

---

## Fase 7: Polish y cierre

**Propósito**: los controles de los dos paquetes, las búsquedas de quickstart.md, `nplus1`, el recorrido de un agente en Chrome, las verificaciones manuales del dueño (V1–V8 y las que vienen de 006) y el mantenimiento de CLAUDE.md y del mapa de specs (fase 6 del plan).

### Controles automáticos y del agente

- [ ] T054 [P] Controles del client ([quickstart.md](./quickstart.md#controles-automáticos)), en `client/`:
  - `npm run lint`, `npm run type-check`, `npm run test:coverage` (70 % o más) y `npm run build`;
  - anotar el peso con gzip del chunk inicial y del CSS, contra el de T001 y el de v6 (108,96 kB);
  - la libreta (`logbookPdfService-*.js`) sigue fuera del chunk inicial, y ningún ícono se carga con `import()` (R16).
- [ ] T055 [P] Controles del server, que no cambia: en `server/`, `npm run lint`, `npm run type-check`, `npm run test:coverage` (70 % o más) y `npm run build`. `git diff --stat main -- server/` no muestra nada.
- [ ] T056 [P] Búsquedas de [quickstart.md](./quickstart.md#controles-automáticos) y otras de esta lista, sin `node_modules`:
  - `grep -rn "strokeWidth\|absoluteStrokeWidth" client/src`: solo `client/src/components/Icon/Icon.tsx` (R2);
  - `grep -rn "←\|›\|▾" client/src`: nada;
  - `grep -rnE "#[0-9a-fA-F]{3,8}\b|rgb\(" client/src --include=*.css`: solo `client/src/styles/global.css` ([004]);
  - `grep -rn "forced-color-adjust" client/src`: nada (R14);
  - `grep -rnE "useCoarsePointer|setCoarsePointer|FileQuestion\b|paginator-row-gap" client/src client/__tests__`: nada;
  - `grep -rn "icon={ArrowDown}" client/src`: nada. No se busca `ArrowDown` solo, porque `client/src/hooks/useAccountMenu.tsx` lo usa como nombre de tecla;
  - `git diff main -- client/src/helpers/buildLogbookContent.ts client/src/services/logbookPdfService.ts`: vacío (FR-006, SC-009);
  - ningún `.tsx`, `.ts` ni `.css` nuevo tiene comentarios, y el paso "Sin comentarios" de `.github/workflows/ci.yml`, corrido en local, pasa.
- [ ] T057 `nplus1 scan` otra vez (T069 de 003; quickstart.md). v7 no toca el server. Si sigue sin ver las rutas con `prefix: "/api"` o sin capturar las consultas de los tests, se anota como en T066 de 006.
- [ ] T058 Recorrido de un agente en Chrome de escritorio con lo que se puede probar ahí (fase 6.2 del plan; research R18):
  - **datos**: `dev.docker-compose.yml` y los de [quickstart.md](./quickstart.md#datos-de-prueba), con cuentas de prueba creadas por la API y confirmadas con Mailpit, sin tocar las del dueño, que se eliminan al terminar (como en T067 de 006);
  - **anchos y letra** (con `<iframe>` del mismo origen, como en 005):
    - a 320, 375, 800 y 1.280 px;
    - a 320 px con la letra al 200 % (`font-size: 200%` en la raíz del marco): el paginador en una fila, con "Página X de Y" en dos renglones si hace falta (CL5, SC-004); el ojo debajo del campo angosto (CL15); el título de "Corregir patente" pasa de renglón antes de la X (CL11); el lápiz y el tacho centrados; nada se desplaza de costado (SC-006);
    - con la letra normal, los renglones y los bordes contra el CSS del último commit ([005]): solo cambia lo que pide v7;
    - con "Página siguiente" enfocada, cruzar los 640 px: el foco no queda en "Siguiente", como acepta research R6. Se anota, sin corregirlo;
  - **íconos**: centrados a lo alto con su texto y a 8 px; los tamaños de 16, 20, 32 y 56 px con el trazo de 1,75 px (SC-001); los colores de la tabla de contracts/ui.md; con el mouse, el color fuerte y el fondo #EDEEF1 en el lápiz, el tacho, el ojo y la X (CA7);
  - **globos** (SC-003):
    - a los 0,5 s con el mouse y enseguida con Tab;
    - cerca de los cuatro bordes: el último service pegado abajo, arriba del botón (CA13); el del botón de la cuenta, corrido a la izquierda (CL13);
    - el mouse pasa al globo sin cerrarlo (CL8); Escape cierra el globo y la ventana (CL7); ninguno con el menú abierto (CL6);
    - debajo de 640 px con mouse, "Página anterior" y "Página siguiente" (CL12);
  - **subrayado**: con el mouse, solo debajo del texto en "Mis vehículos" y "Corregir patente" (R11); los botones con solo un ícono, nunca;
  - **campos** (CL9): el clic en el calendario de "Fecha" pone el cursor para escribir; la lupa pone el cursor en la búsqueda; el calendario y la flecha del año abren la lista;
  - **ventanas mientras guardan** (CL2, SC-008): con `docker compose pause server`, en las siete ventanas, tocar "Guardar" y enseguida la X, "Cancelar" y Escape;
  - **DevTools**: la emulación de `forced-colors` (todos los íconos se ven, el borde del globo, CL17), "reducir el movimiento" (el globo sin transición, CL4), "Slow 4G" (los íconos con el texto, CA24) y "Offline";
  - **axe-core** en las pantallas de V2;
  - lo que se verificó se anota al final de esta lista, como en el cierre de 006. Lo que falle se corrige con un test que falle antes o, si es de disposición, midiéndolo en Chrome antes y después ([005]).

### Verificaciones manuales de V1–V8 (las hace el dueño)

Cada una con el "Cómo" y el "Resultado esperado" de su fila en [quickstart.md](./quickstart.md#escenarios-de-validación), con sus datos de prueba.

- [ ] T059 V1 (US1): la tarjeta de service en AB 123 CD y en AC 456 EF, en el celular y en la computadora; TalkBack y VoiceOver para el escenario 5; CL10 con el teclado y con el mouse.
- [ ] T060 V2 (US2): cada ícono en su lugar, en todas las pantallas, con los estados de quickstart.md provocados (CL9, CL14, CL16).
- [ ] T061 V3 (US3): el ojo, la X, el paginador y el botón de la cuenta, con "Slow 4G" para CL2, la tablet con mouse para CL3 y la letra al 200 % para CL11.
- [ ] T062 V4: solo con el teclado en la computadora, y solo con TalkBack y con VoiceOver (FR-004, FR-007, SC-002).
- [ ] T063 V5: el modo de alto contraste real de Windows y el verificador de contraste (CA23, CL17, SC-005).
- [ ] T064 V6: la letra en "Grande" y al 200 % en el celular de 320 px, y Chrome de escritorio a 320, 375, 800 y 1.280 px (CA4, CL5, CL11, CL15, SC-006).
- [ ] T065 V7: "Slow 4G" real, la opción de reducir el movimiento del sistema y los tiempos de v2 a v6 en el celular de referencia (CA24, CL4, SC-007).
- [ ] T066 V8: la libreta de AB 123 CD, igual que en v6 (CA5, FR-006, SC-009).

### Verificaciones que vienen de 006 (las hace el dueño)

Cada una según su fila en [tasks.md de v6](../006-mi-perfil/tasks.md#verificaciones-manuales-de-v1v10-las-hace-el-dueño) y la [guía de v6](../006-mi-perfil/quickstart.md), que incluye las de 005, 004, 003 y 002, leída en v7 con la tabla [Cómo leer los escenarios de v6 a v2 en v7](./quickstart.md#cómo-leer-los-escenarios-de-v6-a-v2-en-v7). Las que repiten un V de arriba se pueden marcar juntas. T078 de 006 ya está hecha, y T121 de 006 no pasa, porque "Editar" deja de existir (Assumptions).

- [ ] T067 (T069 de 006) V1 de v6 (US1): el menú en "Mis vehículos", en un vehículo y en "Mi perfil", en el celular y en la computadora, contando los Atrás, con "Offline" para CL27 y "reducir movimiento" para CL29 de v6.
- [ ] T068 (T070 de 006) V2 de v6 (US2): "Mi perfil" y "Eliminar cuenta", con "Slow 4G" para CA11, dos cuentas para CA13 y una ventana privada para CL26 de v6.
- [ ] T069 (T071 de 006) V3 de v6 (US3): cambiar la contraseña con Ana en dos dispositivos, con el bloqueo compartido, el enlace de recuperación y el cambio de email pedidos antes, y los dos "Guardar" casi a la vez (CL28 de v6).
- [ ] T070 (T072 de 006) V4 de v6 (US4): cambiar el email con Ana, mirando cada email en Mailpit, con Beto y Carla para CA19, `sinconfirmar@mail.com` para CL12 y la sesión de Beto para CL15 de v6.
- [ ] T071 (T073 de 006) V5 de v6 (US5): dos dispositivos, "Offline", "Slow 4G" y el SMTP caído (CL8, CL20 y CL30 de v6).
- [ ] T072 (T074 de 006) V6 de v6: solo con el teclado en la computadora, y solo con TalkBack y con VoiceOver en los celulares (CA5, CA6 y SC-007 de v6), junto con T062.
- [ ] T073 (T075 de 006) V7 de v6: el celular de 320 px con la letra al 200 % y Chrome de escritorio a 320, 375, 800 y 1.280 px, con el verificador de contraste (CL9, CL21, CL22, SC-008 y SC-009 de v6), junto con T064.
- [ ] T074 (T076 de 006) V8 de v6: los tiempos en el celular de referencia con 4G (SC-001 y SC-003 de v6) y, en producción, el email en Gmail y en Outlook (SC-004 de v6), junto con T065.
- [ ] T075 (T077 de 006) V9 de v6: la prueba de 1.000 dueños con `seed.ts` y `load-test.js` de esta rama, contra producción o un servidor igual, con el SMTP apuntando a un correo de prueba (CA27 y SC-002 de v6).
- [ ] T076 (T079 de 006, T079 de 005) V1 de v5 (US1): en el celular de referencia y en la computadora, con "Slow 4G" para el escenario 5 y el PDF para el 12.
- [ ] T077 (T080 de 006, T080 de 005) V2 de v5 (US2): en el celular y en la computadora, mirando la pestaña Red de DevTools al escribir rápido.
- [ ] T078 (T081 de 006, T081 de 005) V3 de v5 (US3): con Beto (20 vehículos) y Carla (12).
- [ ] T079 (T082 de 006, T082 de 005) V4 de v5 (US4): con AB 123 CD, volviendo a dejar 37 services antes de cada escenario, y "Slow 4G" para el 9.
- [ ] T080 (T083 de 006, T083 de 005) V5 de v5 (US5): con dos dispositivos reales, "Offline" y "No throttling".
- [ ] T081 (T084 de 006, T084 de 005) V6 de v5: el paginador a 320, 375, 800 y 1.280 px y con la letra al 200 % en el celular, ahora en una fila (junto con T064); AF 999 AA y A 123 BCD (10.000 services) para CL11 de v5.
- [ ] T082 (T085 de 006, T085 de 005) V7 de v5: teclado, TalkBack y VoiceOver en las dos listas, con las flechas "Página anterior" y "Página siguiente" en el celular.
- [ ] T083 (T086 de 006, T086 de 005) V8 de v5: los tiempos en el celular de referencia (SC-001 y SC-004 de v5).
- [ ] T084 (T087 de 006, T087 de 005) V9 de v5: la prueba de 1.000 dueños, junto con T075.
- [ ] T085 (T088 de 006, T088 de 005) V10 de v5: lo que se busca no queda en registros (Docker, `activity_log` y, en producción, el proxy del servidor).
- [ ] T086 (T089 de 006, T089 de 005) V11 de v5: actualizar con la ventana de editar abierta (CL13 de v5), también sin conexión y con el service eliminado desde la computadora.
- [ ] T087 (T090 de 006, T090 de 005) V12 de v5: el campo Email con los gestores de contraseñas de Chrome y Safari del iPhone, el teclado del celular, y axe DevTools y Lighthouse en las tres pantallas. También "Email nuevo" de "Cambiar email" (`autocomplete="email"`): el gestor no completa el email actual.
- [ ] T088 (T091 de 006, T091 de 005, T090 de 004) V1 de v4 en el celular de referencia y en el iPhone, con el teléfono en inglés (calendario, CL19, CL20 y "Slow 4G"). En v7, tocar el calendario del campo "Fecha" también abre el del dispositivo.
- [ ] T089 (T092 de 006, T092 de 005, T091 de 004) V2 de v4 en el celular y en la computadora: Atrás de Android, el gesto de Atrás del iPhone, la confirmación como tarjeta centrada y todas las formas de cerrarla, también la X de las ventanas.
- [ ] T090 (T093 de 006, T093 de 005, T092 de 004) V3 de v4 en el celular de referencia, con SC-001 de v4 en AD 100 AA.
- [ ] T091 (T094 de 006, T094 de 005, T093 de 004) V4 de v4, con el PDF para CA28 de v4.
- [ ] T092 (T095 de 006, T095 de 005, T094 de 004) V5 de v4.
- [ ] T093 (T096 de 006, T096 de 005, T095 de 004) V6 de v4 en Chrome, Firefox y Safari de Mac, con la opción "Grande" real del navegador (también CA4 de v7).
- [ ] T094 (T097 de 006, T097 de 005, T096 de 004) V7 de v4 con el throttling real de DevTools ("Slow 4G" y "Offline"), "reducir el movimiento" del sistema y dos dispositivos reales.
- [ ] T095 (T098 de 006, T098 de 005, T097 de 004) V8 de v4: las libretas con Acrobat Reader o `pdffonts`, en un celular y en una computadora sin las tipografías, y el tiempo en el celular de referencia (SC-009 de v4, con el chunk de la libreta que anota T054).
- [ ] T096 (T099 de 006, T099 de 005, T098 de 004) V9 de v4 (a) con Lighthouse y (c) con el modo oscuro del dispositivo.
- [ ] T097 (T100 de 006, T100 de 005, T099 de 004) V10 de v4 (b) TalkBack y VoiceOver, (c) el tamaño de texto real de Android y (d) los gestores de contraseñas (junto con T087).
- [ ] T098 (T101 de 006, T101 de 005, T100 de 004) V11 de v4, el rendimiento en el celular de referencia (SC-002, SC-003, SC-008 y SC-010 de v4), junto con T083.
- [ ] T099 (T102 de 006, T102 de 005, T101 de 004) V12 de v4, la prueba de 1.000 dueños, junto con T075.
- [ ] T100 (T103 de 006, T103 de 005, T102 de 004) V13 de v4, las tipografías sin terceros, en el entorno de producción completo. En v7, también que ningún ícono se pide a otro servicio (RN7).
- [ ] T101 (T104 de 006, T104 de 005, T103 de 004) V14 de v4, los criterios de v1–v3 que siguen vigentes, con las tablas de cambios de v4, v5, v6 y v7.
- [ ] T102 (T105 de 006, T105 de 005, T104 de 004, T077 de 003) V1–V8 de v3 y V1–V7 de v4, en el celular de referencia y en la computadora, con dos dispositivos reales y con "Slow 4G" y "Offline" reales.
- [ ] T103 (T106 de 006, T106 de 005, T105 de 004, T078 de 003) las libretas de 0, 1, 3 y 100 services (T167 de v2 y T096 de v1), más V8 de v4.
- [ ] T104 (T107 de 006, T107 de 005, T106 de 004, T079 de 003) V9 de v2 en producción (T168 de v2), con los encabezados de `/api/vehicles/<id>`, más V13 de v4.
- [ ] T105 (T108 de 006, T108 de 005, T107 de 004, T080 de 003) V10 de v2 con el SMTP real, en Gmail y en Outlook (T169 de v2). Un enlace usado muestra "Este enlace ya no sirve", con el eslabón cortado. Junto con SC-004 de v6 de T074.
- [ ] T106 (T109 de 006, T109 de 005, T108 de 004, T081 de 003) V11 de v2 con la tabla de v3 (T170 de v2 y T098 de v1), más V11 de v4.
- [ ] T107 (T110 de 006, T110 de 005, T109 de 004, T082 de 003) la prueba de 1.000 dueños mide "Mis vehículos" con el último service, junto con T075.
- [ ] T108 (T111 de 006, T111 de 005, T110 de 004, T083 de 003) V13 de v2 en producción con `BACKUP_ENABLED=true`, y V12 de v3 (T172 de v2). La copia incluye `email_changes`.
- [ ] T109 (T112 de 006, T112 de 005, T111 de 004, T084 de 003) V14 de v2 con Uptime Kuma (T173 de v2).
- [ ] T110 (T113 de 006, T113 de 005, T112 de 004, T085 de 003) V15 de v2 después de V1–V5 (T174 de v2). El registro de actividad sigue sin patentes, services, búsquedas, contraseñas ni enlaces, junto con T085.
- [ ] T111 (T114 de 006, T114 de 005, T113 de 004, T086 de 003) V16 de v2 sobre las pantallas de v7 (T175 de v2 y T099 de v1), más V9 y V10 de v4, con la comprobación de T178 de v2 en el celular, Safari y Firefox.
- [ ] T112 (T115 de 006, T115 de 005, T114 de 004, T087 de 003) V17 de v2, con una libreta de cada vehículo (T176 de v2 y T100 de v1), más V8 de v4.
- [ ] T113 (T116 de 006, T116 de 005, T115 de 004, T088 de 003) la revisión de la línea de FR-011 de v2 por alguien que sepa de la ley 25.326, antes de publicar (T177 de v2). Si cambia el texto, se cambia primero en la spec.
- [ ] T114 (T117 de 006, T117 de 005, T116 de 004, T089 de 003) la comprobación de T004 de v2 al commitear. Un archivo mal formateado en `client/` y otro en `server/` se corrigen en el pre-commit.
- [ ] T115 (T118 de 006, T118 de 005) Los 48 px de alto con pantalla táctil en el celular real (Fase 17 de v4): "Anterior" y "Siguiente" desde 640 px, el botón de la cuenta y las opciones del menú junto con los botones de v4 (CA18 de v4, RN2 y RN3 de v6), y los 48 × 48 px del lápiz, el tacho, el ojo, la X y las flechas del paginador (RN3 de v7).
- [ ] T116 (T119 de 006, T136 de 005) Escenarios 4 y 9 de V1 de v5 (con F5 y con la dirección copiada en otra pestaña, también con 2019 elegido y con "aceite" escrito), el 9 de V3 de v5 y V11 de v5, en el celular y en la computadora.
- [ ] T117 (T120 de 006) La letra grande en el celular real, Android y iPhone (recorrido de T077 de 005):
  - el encabezado con el botón de la cuenta en la segunda fila, el menú, "Mi perfil" y sus ventanas, y las tarjetas, los botones y los campos de T138 de 005;
  - que Safari parta con guion (`-webkit-hyphens`) aunque no tenga `hyphenate-limit-chars`;
  - en v7, que los íconos crezcan con el texto, el paginador siga en una fila y el ojo pase debajo del campo angosto (CL5, CL15).

### Mantenimiento

- [ ] T118 Actualizar CLAUDE.md con las decisiones de diseño y convenciones nuevas de esta feature, una línea por decisión, con referencia a la spec (p. ej. '[003] …'). No agregar entradas por agregar: solo información transversal y relevante para futuras features. Candidatas (del plan):
  - `[007]` Todo ícono se dibuja con `Icon`: `aria-hidden`, trazo de 1,75 px con `absoluteStrokeWidth` y el tamaño de `ICON_SIZES`, y el tamaño en `rem` de `--icon-size-*`. Nunca un carácter ni un emoji como ícono.
  - `[007]` Los botones con solo un ícono son la lista cerrada de RN3 de 007, con `IconButton` (o `Tooltip` en el botón de la cuenta): el nombre en `aria-label` y el mismo texto en el globo, que solo aparece con `any-hover: hover`, a los 500 ms con el mouse o enseguida con `:focus-visible`, en la capa superior (`popover="manual"`). Ningún botón con texto lleva globo.
  - `[007]` Los mensajes en rojo son `AlertMessage` y la línea de los campos es `FieldHint`, los dos con `circle-alert`.
  - `[007]` `Window` dibuja la X y recibe `pending`: mientras se guarda, la X, Escape y "Cancelar" (`ariaDisabled`) no hacen nada en todas las ventanas.
  - `[007]` `useMediaQuery` con las consultas de `vars.ts` (reemplaza a `useCoarsePointer`). El paginador elige `IconButton` o `Action` con `WIDE_SCREEN_QUERY`. En los tests, todas las consultas valen `false` salvo que el test las fije.
  - La línea `[004]` de botones e íconos pasa a decir que los íconos se dibujan con `Icon` y que la foto genérica es `UserRound` (ya no un SVG propio). La de `[005]` del subrayado cambia "← Mis vehículos" por "Mis vehículos" y suma que el subrayado va solo debajo del texto.
  - La línea `[002]` de N+1 dice el resultado de T057.

  En ese mismo paso, actualizar `specs/README.md`:
  - la fila de 007 (número, nombre, qué aporta, estado y rama);
  - las filas de 004, 005 y 006 si cambia su estado;
  - las notas `004 -> 007`, `005 -> 007` y `006 -> 007`, con lo que haya cambiado al implementar;
  - el fuera de alcance acumulado.

---

## Dependencies & Execution Order

### Dependencias entre fases

- **Fase 1 (Setup)**: sin dependencias. Si T001 falla, se para y se avisa al dueño.
- **Fase 2 (Foundational)**: depende de la Fase 1. Bloquea todo lo demás.
  - T003, T004 y T013 no dependen de nada.
  - T005, T006 y T008 dependen de T004.
  - T007, T011 y T012 dependen de T006.
  - T009 depende de T005 y T008, y T010 de T006 y T009.
- **Fase 3 (US1)**: depende de la Fase 2. T016 depende de T003, T010 y T014; T017 de T016.
- **Fase 4 (US2)**: depende de la Fase 2.
  - Los tests T018–T027 y T029, en paralelo. T028 va después de T025, porque los dos tocan `NewPasswordPage.test.tsx`. `VehiclePage.test.tsx` también está en T015, de la Fase 3.
  - T030, T031, T033, T034, T036 y T037, en paralelo, cada una después de su test.
  - En orden: T032, T035, T038 y T039, porque comparten `VehiclePage.tsx`, `NewPasswordPage.tsx` y `ServiceRecordFormPage.tsx`.
- **Fase 5 (US3)**: depende de la Fase 2.
  - Comparte archivos con la Fase 4: `AccountMenu.tsx` (T030 y T050), los tests de las pantallas con ventana (T024, T042 y T043) y `PasswordField` (T034 y T046). Conviene hacerla después de la Fase 4.
  - T048 depende de T047. T049 usa `iconPosition` (T007) y `useMediaQuery` (T005).
- **Fase 6 (US4)**: T051 depende de T031; T052 de T009; T053 de las fases 3 a 5.
- **Fase 7 (Polish y cierre)**: depende de todas. T118 es la última tarea de la lista.

### Dependencias entre historias

- **US1 (P1)**: después de la Fase 2. No depende de otras historias.
- **US2 (P1)**: después de la Fase 2. No depende de US1, salvo `VehiclePage.test.tsx`, que comparten.
- **US3 (P2)**: después de la Fase 2. Usa `IconButton` como US1 y toca archivos de US2 (ver arriba).
- **US4 (P3)**: revisa lo de US1 a US3. T051 necesita que `BackLink` ya no use `backArrow` (US2).

### Dentro de cada fase

- Los tests primero, y tienen que fallar antes de implementar (salvo los de verificación de "Decisiones de esta lista").
- Client: constantes y tipos → hooks y helpers → componentes → pantallas.
- Al final de cada fase: lint, type-check y tests del client, y la app se puede usar en el navegador.

### Parallel Opportunities

- Fase 1: T002 en paralelo con T001.
- Fase 2: T003, T004 y T013 a la vez; después T005, T006 y T008; después T007, T011 y T012.
- Fase 3: T014 y T015.
- Fase 4: los tests T018 a T027 y T029 (T028 después de T025); T030, T031, T033, T034, T036 y T037.
- Fase 5: los tests T040 a T045; T046, T047, T049 y T050.
- Fase 6: T051, T052 y T053.
- Fase 7: T054, T055 y T056; las verificaciones manuales, en el orden que le sirva al dueño.

---

## Parallel Example: Foundational

```bash
# Primero:
Task: "T003 Textos en client/src/constants/texts.ts"
Task: "T004 Constantes, tipos y variables en vars.ts, types/app.ts y global.css"
Task: "T013 Licencia de Lucide y README"

# Después de T004:
Task: "T005 matchMedia.mock.ts, jest.setup.ts y useMediaQuery"
Task: "T006 Icon en client/src/components/Icon/"
Task: "T008 placeTooltip en client/src/helpers/placeTooltip.ts"

# Después de T006:
Task: "T007 Action, StateCard y VehicleCard con Icon"
Task: "T011 AlertMessage en client/src/components/AlertMessage/"
Task: "T012 FieldHint en client/src/components/FieldHint/"
```

## Parallel Example: User Story 1

```bash
Task: "T014 Tests de ServiceRecordItem en client/__tests__/components/ServiceRecordItem.test.tsx"
Task: "T015 Tests de la tarjeta en VehiclePage.test.tsx y GuanteraRouter.test.tsx"
```

## Parallel Example: User Story 2

```bash
# Tests:
Task: "T018 Tests del menú en client/__tests__/components/AccountMenu.test.tsx"
Task: "T019 Tests de BackLink en client/__tests__/components/BackLink.test.tsx"
Task: "T022 Tests de los campos (TextField, DateField, PasswordField, WorkDoneField)"
Task: "T026 Tests del aviso en client/__tests__/components/Toast.test.tsx"
Task: "T027 Tests de las confirmaciones en client/__tests__/components/ConfirmDialog.test.tsx"

# Implementación:
Task: "T030 Íconos del menú en client/src/components/AccountMenu/"
Task: "T031 BackLink con ArrowLeft"
Task: "T034 Íconos y FieldHint en los campos"
Task: "T036 Tilde del aviso en client/src/components/Toast/"
Task: "T037 Triángulo de las confirmaciones en client/src/components/ConfirmDialog/"
```

## Parallel Example: User Story 3

```bash
Task: "T040 Tests del ojo en client/__tests__/components/PasswordField.test.tsx"
Task: "T041 Tests de la X en client/__tests__/components/Window.test.tsx"
Task: "T042 Tests de las cuatro ventanas de v4 mientras guardan"
Task: "T044 Tests del paginador en client/__tests__/components/Paginator.test.tsx"
Task: "T045 Tests del globo del botón de la cuenta"
```

---

## Implementation Strategy

### MVP primero (US1)

1. Fase 1: Setup.
2. Fase 2: Foundational (las piezas nuevas, sin cambios visibles salvo el trazo).
3. Fase 3: US1 (el lápiz y el tacho).
4. **Parar y validar**: V1 de quickstart.md en el navegador.

### Entrega incremental

1. Setup + Foundational → `Icon`, el globo, `IconButton`, `AlertMessage` y `FieldHint` listos.
2. US1 → la tarjeta de service con el lápiz, el tacho y sus globos (MVP).
3. US2 → los íconos con texto en todas las pantallas.
4. US3 → el ojo, la X, el paginador de una fila y el globo del botón de la cuenta.
5. US4 → los textos sin emojis, el globo con alto contraste y sin movimiento, y los nombres revisados.
6. Polish y cierre → controles, recorrido del agente, verificaciones del dueño y mantenimiento.

### Con más de una persona

1. Juntas: Setup y Foundational.
2. Después: una con US1 y US3 (`IconButton`, ventanas y paginador); la otra con US2.
3. US3 espera a que US2 termine `AccountMenu`, `PasswordField` y los tests de las pantallas con ventana (ver "Dependencias entre fases").
4. US4 y el cierre, al final.

---

## Notes

- [P] = otros archivos y sin dependencias pendientes.
- [Story] relaciona cada tarea con su user story de spec.md.
- Cada historia se puede completar y probar por separado.
- Los tests fallan antes de implementar; cada bug lleva su test que falla antes de corregirlo.
- El dueño commitea a mano; ninguna tarea commitea.
- Parar en cualquier checkpoint para validar la historia por separado.
