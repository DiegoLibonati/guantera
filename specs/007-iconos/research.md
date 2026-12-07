# Research: Guantera v7 — Íconos

**Spec**: [spec.md](./spec.md) · **Plan**: [plan.md](./plan.md)

Decisiones técnicas de v7. Cada una dice qué se eligió, por qué y qué se descartó. Las referencias sin "de vN" son de la spec 007.

v7 cambia solo el client. No hay migración, endpoints ni datos nuevos, y el server no se toca (principio 5, Assumptions).

## Resumen

| #   | Tema                                       | Decisión                                                                                                                                                           |
| --- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| R1  | Biblioteca de íconos                       | `lucide-react` 1.85.0, la que ya usa Guantera desde [004]. Sin dependencias nuevas. Íconos importados por nombre, dentro del JS                                     |
| R2  | Cómo se dibuja cada ícono                  | Componente `Icon`: `aria-hidden`, trazo de 1,75 px con `absoluteStrokeWidth` y el tamaño nominal, y el tamaño en `rem` con variables de `global.css`               |
| R3  | Botones con solo un ícono                  | Componente `IconButton`, con las clases de `Action` (`text`, `dangerText`, `secondary`) más `icon-button`, el nombre en `aria-label` y su globo                     |
| R4  | El globo                                   | `Tooltip` + `useTooltip`, propios, en la capa superior con `popover="manual"` y ubicados por `placeTooltip`. Solo con `any-hover: hover`                           |
| R5  | Consultas de medios en JS                  | `useMediaQuery` reemplaza a `useCoarsePointer`. Lo usan el campo "Fecha" y el paginador                                                                             |
| R6  | Paginador                                  | Una grilla de tres columnas en todos los anchos. Debajo de `40em`, `IconButton` con las flechas; desde `40em`, `Action` con texto y flecha                          |
| R7  | Ventanas: la X y cerrar mientras se guarda | `Window` dibuja la X junto al título y recibe `pending`: mientras se guarda, la X, Escape y "Cancelar" no hacen nada en las siete ventanas                          |
| R8  | Íconos dentro de los campos                | Dibujados encima del campo con `pointer-events: none`, así tocarlos es tocar el campo. El ojo es un `IconButton` dentro del campo                                  |
| R9  | Mensajes en rojo y errores de campo        | `AlertMessage` para todos los mensajes en rojo y `FieldHint` para la línea de los cuatro campos, los dos con `circle-alert`                                          |
| R10 | Avisos, confirmaciones, estados y enlaces  | El aviso suma la tilde; `ConfirmDialog`, el triángulo centrado; `StateCard` pasa por `Icon`; `AuthCard` suma `icon` y `text` para las pantallas de los enlaces       |
| R11 | Íconos con texto y subrayado               | `Action` suma `iconPosition`; los `<Link>` con clases de `Action` llevan `Icon` adentro. El subrayado de un contenedor flex queda solo debajo del texto             |
| R12 | Tarjeta de service                         | El lápiz y el tacho son `IconButton` con los mismos `id` y el nombre con la fecha y el kilometraje; sin `aria-describedby`                                          |
| R13 | Foto genérica y botón de la cuenta         | `Avatar` pasa a ser un círculo con `UserRound` adentro. El botón de la cuenta usa el mismo globo, apagado con el menú abierto                                       |
| R14 | Alto contraste                             | Todo ícono dibuja con `currentColor`, así toma el color del sistema. El globo tiene un borde transparente que el modo de alto contraste pinta                      |
| R15 | Sin emojis ni caracteres usados de ícono   | Sale `texts.backArrow`. Un test recorre `texts` buscando emojis y "+", "›", "←" y "▾" usados como íconos                                                           |
| R16 | Rendimiento                                | Los íconos son SVG dentro del JS: llegan con la pantalla, sin pedidos aparte ni parpadeo. Se anota el peso del chunk inicial                                        |
| R17 | Licencia                                   | `client/src/assets/icons/LICENSE-Lucide.txt`, copia del `LICENSE` del paquete (ISC y el MIT de Feather), citada en el README junto a las tipografías              |
| R18 | Pruebas                                    | Jest + Testing Library + jest-axe; `placeTooltip` como función pura; la disposición en Chrome con `<iframe>` ([005]); el modo de alto contraste emulado y real    |
| R19 | Lo que viene de 006                        | T069–T077 y T079–T120 de 006 pasan a esta spec, sin T121                                                                                                           |

## R1. Biblioteca de íconos (FR-001, RN1, RN7)

**Decisión**: seguir con `lucide-react` 1.85.0, que ya está en `client/package.json` desde [004] y fijado por `package-lock.json`. No se suma ninguna dependencia. Cada ícono se importa por su nombre, así el build incluye solo los que se usan.

Nombre de la spec → componente de `lucide-react`:

| Spec | Componente | Spec | Componente |
| --- | --- | --- | --- |
| `user-round` | `UserRound` | `calendar` | `Calendar` |
| `log-out` | `LogOut` | `circle-alert` | `CircleAlert` |
| `plus` | `Plus` | `circle-check` | `CircleCheck` |
| `chevron-right` | `ChevronRight` | `triangle-alert` | `TriangleAlert` |
| `chevron-left` | `ChevronLeft` | `car` | `Car` |
| `chevron-down` | `ChevronDown` | `wrench` | `Wrench` |
| `arrow-left` | `ArrowLeft` | `search-x` | `SearchX` |
| `file-down` | `FileDown` | `file-question-mark` | `FileQuestionMark` |
| `x` | `X` | `wifi-off` | `WifiOff` |
| `pencil` | `Pencil` | `link-2-off` | `Link2Off` |
| `trash-2` | `Trash2` | `mail-check` | `MailCheck` |
| `search` | `Search` | `mail-x` | `MailX` |
| `eye` | `Eye` | `eye-off` | `EyeOff` |

- En 1.85, `Trash2`, `CircleAlert`, `TriangleAlert` y `Link2Off` son otros nombres de `Trash`, `CircleExclamationPoint`, `TriangleExclamationPoint` y `LinkHorizontalOff`, con el mismo dibujo (comprobado al planificar, dibujándolos). Se importan con el nombre de la spec, así el código y la spec dicen lo mismo.
- `FileQuestion`, que hoy usan `NotFoundPage` y `ServiceRecordFormPage`, pasa a `FileQuestionMark`: es el mismo dibujo con el nombre de la spec.
- `ArrowDown` de "Descargar libreta" pasa a `FileDown`.

**Por qué**: cumple FR-001 (una familia, de línea) sin agregar nada. Los componentes dibujan un `<svg>` dentro de la página, con el JS de la pantalla, así que no hay pedidos aparte (RN7, R16). La CSP no cambia: un `<svg>` dentro del documento no es una imagen ni una tipografía.

**Alternativas descartadas**:

- Una tipografía de íconos: es un pedido aparte, con un cuadro vacío o un parpadeo mientras llega (lo que prohíbe RN7), y el lector de pantalla puede leer sus caracteres.
- Un archivo de sprites SVG: también es un pedido aparte y puede verse después del texto con una conexión lenta.
- Copiar los SVG al repo: duplica la biblioteca y obliga a mantenerlos a mano, con la misma licencia.

## R2. Cómo se dibuja cada ícono (RN1, FR-007, CA4, SC-001)

**Decisión**: un componente presentacional nuevo, `Icon` (`client/src/components/Icon/`), por el que pasan todos los íconos de Guantera:

- Recibe el componente de Lucide (`icon`), el tamaño (`size`: `"error"`, `"control"`, `"state"` o `"avatar"`) y una clase opcional.
- Dibuja el ícono con `aria-hidden="true"`, `strokeWidth={ICON_STROKE_WIDTH}` (1,75), `absoluteStrokeWidth` y `size` igual al tamaño nominal de `ICON_SIZES` (16, 20, 32 o 56).
- El CSS le da el tamaño en `rem` con las variables nuevas `--icon-size-error` (1 rem), `--icon-size-control` (1,25 rem), `--icon-size-state` (2 rem) y `--icon-size-avatar` (3,5 rem).
- `Action`, `IconButton`, `StateCard`, `AuthCard` y los demás reciben el componente de Lucide y lo dibujan con `Icon`. Ningún archivo dibuja un componente de Lucide directamente.

**Por qué**:

- **Trazo de 1,75 px en todos los tamaños** (RN1): `absoluteStrokeWidth` calcula el trazo como `1,75 × 24 / size`. Con `size` igual al tamaño nominal, el trazo mide 1,75 px en los cuatro tamaños con la letra normal (comprobado al planificar: con `size={20}`, `stroke-width="2.1"` en el `viewBox` de 24). Hoy, con `strokeWidth={1.75}` sin `absoluteStrokeWidth`, mide 1,46 px a 20 px y 2,33 px a 32 px: dos grosores distintos (SC-001).
- **Crecen con la letra** (RN1, CA4): el tamaño está en `rem`, así que con la letra grande el ícono y su trazo crecen juntos, igual que el texto. Las medidas en px de la spec son las de la letra normal (spec, introducción).
- **Nunca se anuncian** (FR-007): `aria-hidden` está en un solo lugar y no se puede olvidar.
- **Sin valores sueltos** ([004]): los tamaños son variables de `global.css`, y los números de `ICON_SIZES` (`constants/vars.ts`) son los mismos con la letra de 16 px. Un test de `Icon` comprueba el `stroke-width` de cada tamaño.

**Ajuste al implementar** (2026-12-07): en `lucide-react` 1.85, `absoluteStrokeWidth` está marcada como obsoleta, y ESLint (`@typescript-eslint/no-deprecated`) la rechaza. La que la reemplaza, `nonScalingStroke`, es `vector-effect: non-scaling-stroke`, la alternativa descartada abajo. Por eso `Icon` calcula el mismo trazo que hacía `absoluteStrokeWidth`, `ICON_STROKE_WIDTH × ICON_VIEWBOX_SIZE / ICON_SIZES[size]` (`ICON_VIEWBOX_SIZE` = 24, el `viewBox` de Lucide), y lo pasa en `strokeWidth`. El resultado es el mismo: `stroke-width` 2,625, 2,1, 1,3125 y 0,75.

**Alternativas descartadas**:

- `vector-effect: non-scaling-stroke` (`nonScalingStroke` en `lucide-react` 1.85): deja el trazo en 1,75 px de pantalla aunque la letra esté al 200 %, y los íconos de 40 px se verían finos al lado del texto.
- Pasar `aria-hidden`, `strokeWidth`, `absoluteStrokeWidth` y `size` en cada uso: son unos treinta lugares, y el `size` tiene que coincidir con el CSS en cada uno.

## R3. Botones con solo un ícono (RN3, FR-003, FR-004, CL1, CL15)

**Decisión**: un componente nuevo, `IconButton` (`client/src/components/IconButton/`), para los botones de RN3 salvo el de la cuenta (R13):

- **Props**: `id`, `icon`, `label`, `variant` (`"text"`, `"dangerText"` o `"secondary"`), `ariaDisabled`, `ariaControls`, `className` y `onClick`.
- **Marcado**: `<button type="button" aria-label={label}>` con las clases `action action--{variant} icon-button`, el ícono de 20 px (`Icon size="control"`) y, al lado, su `Tooltip` (R4).
- **Variantes**: el lápiz, el ojo y la X son `text` (azul patente); el tacho, `dangerText` (rojo); las flechas del paginador, `secondary` (blanco, borde gris y tinta). Reusan los colores de `Action.css` y sus estados al pasar el mouse.
- **`icon-button`**: cuadrado de `--control-height` (48 px con pantalla táctil y 44 con mouse), sin relleno y sin subrayado. En `text` y `dangerText` suma el fondo `--color-secondary-hover` al pasar el mouse o presionar, con `--radius-control`. El color fuerte ya lo ponen `.action--text:hover` y `.action--dangerText:hover`.
- **`background-clip: padding-box`**: el borde transparente de 1 px de `.action` deja ver el borde del campo debajo del ojo cuando toma fondo (R8).
- **`ariaDisabled`**: como en `Action`, el clic no hace nada y el cursor es `progress`. Lo usa la X mientras se guarda (R7).
- **Foco**: el anillo de `:focus-visible` de siempre (RN5 de v4).

**Por qué**: el nombre en `aria-label` es el único nombre del botón, y el globo muestra el mismo texto. Así el lector de pantalla lo anuncia una sola vez (FR-004, RN3). Reusar las clases de `Action` mantiene los colores de RN5 de v4 en un solo lugar.

**Alternativas descartadas**:

- Un modo `iconOnly` dentro de `Action`: `Action` maneja `pending`, `pendingLabel` y su región en vivo, que ningún botón de RN3 usa, y el subrayado de sus variantes de texto. Separarlo deja las dos piezas más simples.
- El nombre en un texto oculto dentro del botón: es otro lugar para el mismo texto, y el globo tendría que repetirlo.

## R4. El globo (RN3, CL3, CL4, CL6–CL8, CL10, CL12, CL13, CA13, SC-003)

**Decisión**: código propio, sin dependencias. Un componente `Tooltip` (`client/src/components/Tooltip/`) con la lógica en `useTooltip` (`client/src/hooks/useTooltip.tsx`), y la ubicación en el helper puro `placeTooltip` (`client/src/helpers/placeTooltip.ts`).

- **Qué recibe**: `anchorRef` (el botón), `label` y `disabled`. El hook escucha los eventos del botón con `addEventListener`, así `IconButton` y `AccountMenu` no tienen que juntar manejadores.
- **Cuándo puede aparecer**: solo si `window.matchMedia("(any-hover: hover)").matches` es cierto en ese momento, es decir, en un dispositivo con mouse: una computadora o una tablet con mouse. En un celular nunca aparece (RN3, RN6).
- **Con el mouse**: `pointerenter` con `pointerType === "mouse"` lo abre a los `TOOLTIP_DELAY_MS` (500 ms). Un toque en la pantalla tiene `pointerType` `"touch"` y no lo abre, también en una tablet con mouse (CL3).
- **Con el teclado**: el evento `focus` lo abre enseguida si el botón cumple `:focus-visible`. Si el foco vuelve al botón al cerrar una ventana con el teclado, tiene el anillo y aparece; si se cerró con el mouse, no (CL10).
- **Cuándo se va**:
  - el mouse sale del botón y del globo (CL8);
  - el botón pierde el foco;
  - Escape, escuchado en `document` mientras está abierto, sin `preventDefault`, así en una ventana Escape también la cierra (CL7);
  - `disabled` pasa a cierto: el botón de la cuenta con el menú abierto (CL6);
  - se presiona el botón con el mouse o el dedo (`pointerdown`). No vuelve hasta que el mouse sale y entra otra vez.
- **El globo se puede recorrer con el mouse** (CL8, WCAG 1.4.13): el elemento del globo tiene un relleno transparente de `--tooltip-offset` (4 px) del lado del botón, y adentro está la burbuja. El hueco entre el botón y la burbuja es parte del globo, así que el mouse pasa de uno al otro sin cerrarlo.
- **Capa superior**: el globo es un `<span popover="manual" aria-hidden="true">` que se dibuja solo mientras está abierto, al lado del botón, y se muestra con `showPopover()` en un efecto de diseño. Queda por encima de todo, también de la ventana (`<dialog>` modal) en la que esté el botón, y su posición es siempre la de la pantalla. Como es hijo del mismo contenedor que el botón, dentro de una ventana no queda inerte.
- **Ubicación** (`placeTooltip`): recibe el rectángulo del botón, el tamaño del globo y el de la pantalla, y devuelve `top`, `left` y el lado.
  - Va debajo, centrado con el botón.
  - Si no entra debajo, va arriba (CA13).
  - Se corre a un costado hasta quedar a `TOOLTIP_VIEWPORT_MARGIN_PX` (8 px) del borde, como el del botón de la cuenta, contra el borde derecho (CL13).
  - La pantalla es `document.documentElement.clientWidth` y `clientHeight`, sin la barra de desplazamiento.
  - Se vuelve a calcular al abrirse, al cambiar el texto (el ojo), con `resize` y con `scroll` (en captura y pasivo) mientras está abierto.
  - La posición se escribe con `element.style`, que la CSP `style-src 'self'` permite. Nunca un atributo `style` escrito como texto.
- **Aspecto** (RN3): fondo `--color-ink`, texto `--color-surface` de `--font-size-sm`, `--radius-control`, relleno `--space-1` `--space-2` y ancho máximo `min(var(--tooltip-max-width), 100vw - 2 * var(--space-2))`, con el texto en varios renglones si hace falta.
- **Transición** (RN11 de v4, CL4): aparece con `opacity` en `var(--duration)` y `@starting-style`, como el menú de la cuenta. Con "reducir el movimiento", `--duration` ya vale `0ms` en `global.css`. Se va sin transición.
- **Lector de pantalla** (RN3): el globo tiene `aria-hidden` y no lleva `role="tooltip"` ni `aria-describedby`. El nombre ya está en `aria-label`, así que se anuncia una sola vez.

**Por qué**:

- Cumple todas las reglas del globo de RN3 y WCAG 1.4.13: se cierra con Escape, se puede recorrer con el mouse y queda a la vista hasta que se va el mouse o el foco.
- Cerrar al presionar no está en la lista de RN3, pero sale de la misma regla que CL6: el lápiz, el tacho y la X abren o cierran una ventana, y el globo quedaría encima de ella hasta mover el mouse. Para WCAG 1.4.13, presionar es una forma de descartarlo. Con el teclado, el globo del ojo sigue a la vista y cambia de "Mostrar contraseña" a "Ocultar contraseña".
- La capa superior evita depender del orden de apilado con la tarjeta siguiente, el menú y el aviso, y de que ningún contenedor cambie la posición de un `position: fixed` (un `transform`, un `filter` o la contención de diseño).

**Alternativas descartadas**:

- El atributo `title`: no aparece con el teclado, su demora y su lugar los decide el navegador, no se le puede dar el aspecto de RN3, y algunos lectores de pantalla lo leen además del `aria-label`.
- Un `position: fixed` común, sin capa superior: depende de lo que dice el punto anterior.
- `position-anchor` y `position-try` de CSS: Safari los sumó recién en la versión 26, de septiembre de 2025, así que no están en todos los navegadores de los últimos dos años (Assumptions de v1).
- Una biblioteca de posicionamiento: es una dependencia nueva para unas pocas líneas.

**En los tests**: jsdom 26 no tiene `showPopover` ni `hidePopover` (comprobado al planificar). `__tests__/jest.setup.ts` los define como hoy define `showModal` y `close`.

## R5. Consultas de medios en JS (RN6, RN4)

**Decisión**: `useMediaQuery(query)` (`client/src/hooks/useMediaQuery.tsx`), con `useSyncExternalStore`, reemplaza a `useCoarsePointer`. Las consultas son constantes de `constants/vars.ts`:

- `COARSE_POINTER_QUERY` (`"(pointer: coarse)"`): el campo "Fecha", como hoy.
- `WIDE_SCREEN_QUERY` (`"(min-width: 40em)"`): el paginador (R6). Es el mismo corte de 640 px de RN3 de v4 que usa el CSS, también en `em`.
- `HOVER_QUERY` (`"(any-hover: hover)"`): el globo. No necesita el hook, porque se mira en el momento del evento (R4).

`__tests__/__mocks__/matchMedia.mock.ts` pasa a responder cualquier consulta, con un valor por consulta (`false` si no se fijó):

- `setMediaQuery(query, matches)` reemplaza a `setCoarsePointer` y avisa solo a los oyentes de esa consulta;
- `resetMediaQueries()` las pone todas en `false`, y `jest.setup.ts` la llama antes de cada test. Es el celular de referencia: sin mouse y angosto;
- `countMediaQueryListeners()` reemplaza a `countPointerListeners`, para el test de `useMediaQuery`.

Los tipos van en sus archivos de `client/src/types/`: `UseMediaQuery` (`boolean`) en `hooks.ts`, en lugar de `UseCoarsePointer`.

**Por qué**: el paginador necesita saber el ancho en JS, porque cambia el nombre que se anuncia y el globo (R6). Un hook para cualquier consulta evita tener dos copias de la misma lógica.

**Alternativa descartada**: un `useWideScreen` aparte, copia de `useCoarsePointer`.

## R6. Paginador (RN6, CL5, CL12, SC-004, escenarios 5–7 de la User Story 3)

**Decisión**:

- **Debajo de `40em`** (celular y CL12): las flechas son `IconButton` `secondary` con `ChevronLeft` y `ChevronRight` y los nombres "Página anterior" y "Página siguiente", con su globo si hay mouse.
- **Desde `40em`**: son `Action` `secondary` con "Anterior" y "Siguiente", como en v5, con `ChevronLeft` a la izquierda y `ChevronRight` a la derecha (`iconPosition="end"`, R11).
- **Disposición**: `.paginator` es siempre una grilla con las áreas `previous status next`.
  - Debajo de `40em`, las columnas son `var(--control-height) minmax(0, 1fr) var(--control-height)`. La columna de la flecha que falta queda vacía, así "Página X de Y" no se mueve (RN6). Con la letra grande, el texto pasa a dos renglones y las flechas siguen en la fila (CL5).
  - Desde `40em`, `minmax(0, 1fr) auto minmax(0, 1fr)`, como en v5.
  - **Cuando no entra** (aclaración de F1, después de implementar): `.paginator` es un contenedor (`container-type: inline-size`), y la grilla pasa a un hijo, `.paginator__bar`, porque un contenedor no puede consultarse a sí mismo. Con `@container (max-width: 12.75em)`, las áreas son `"status status" "previous next"`, con columnas `auto auto`, `justify-content: space-between` y `row-gap: var(--space-2)`. Las columnas `auto` sirven también para "Anterior" y "Siguiente", aunque desde `40em` la consulta no se cumple con la letra del navegador: con la letra al 200 %, `40em` son 1.280 px.
  - **Por qué 12,75 em**: el `em` de la consulta es la letra del paginador, así que el corte crece con ella. En Chrome, con flechas de 2,75 rem, "Página X de Y" entra en dos renglones desde estos anchos del paginador: "Página 1 de 4", 10,38 em; "Página 1 de 1.000", 11,38; "Página 12 de 1.000", 11,75; "Página 999 de 1.000", 12,25. Con las flechas de 3 rem de la pantalla táctil, 0,5 em más, así que 12,75 em cubre hasta "Página 999 de 1.000" en el celular.
  - **Dónde cae**: a 320 px, el paginador mide 18 em con la letra normal y 14 con la "Grande", así que sigue en una fila. Con la letra al 150 %, mide 11,33 em y "Página X de Y" va arriba; a 360 px ya mide 13 y vuelve a la fila. Con la letra al 200 %, va arriba hasta 472 px (12,75 em), en un renglón, y a 480 px vuelve a la fila, en dos.
  - **Lo que se acepta**: "Página 1.000 de 1.000" y las que siguen, con más de 9.990 services, pueden ocupar tres renglones en la fila entre 12,75 y 13,63 em. Subir el corte a 13,75 em los cubre, pero manda arriba el texto a 360 px con la letra al 150 % y a 480 px al 200 %, donde los textos de siempre entran.
  - Salen las reglas de v5 para el celular: `flex-wrap`, `order: -1`, `flex-basis: 100%` y `:empty { display: none }`. Sale `--paginator-row-gap` de `global.css`.
- Los `id` `paginator-previous` y `paginator-next` no cambian.

**Por qué**: el nombre que se anuncia cambia con el ancho ("Página anterior" o "Anterior", textos de la interfaz), y el globo solo existe con las flechas solas (CL12). El CSS puede esconder un texto, pero no cambiar el nombre ni sacar el globo.

**Lo que se acepta**: al cruzar los 640 px con una flecha enfocada, por ejemplo al girar el celular, el botón se vuelve a montar y el foco no queda en él. Es un caso que la spec no pide, y resolverlo agrega un efecto que mira el foco.

**Alternativa descartada**: un solo botón con el texto escondido por CSS debajo de 640 px. El nombre sería "Anterior" en el celular, y la spec pide "Página anterior".

## R7. Ventanas: la X y cerrar mientras se guarda (FR-005, RN3, CL2, CL7, CL11, aclaraciones del 2026-12-07)

**Decisión**:

- **La X**: `Window` dibuja una fila `window__header` con el `<h2>` y un `IconButton` `text` con `X`, `id="window-close"` y el nombre "Cerrar", que llama a `onClose`. Va en las siete ventanas, también en los estados "No se pudo cargar." y "No encontramos lo que buscás." de "Editar service". `ConfirmDialog` no cambia de estructura y no la lleva.
- **Disposición** (CL11):
  - La fila es flex, con `align-items: flex-start` y `gap: var(--space-2)`.
  - El título tiene `flex: 1 1 auto` y `min-width: 0`, así pasa de renglón antes de llegar a la X.
  - La X está alineada con el primer renglón del título: un margen vertical negativo de `(alto del renglón del título - --control-height) / 2`, con el renglón de `--font-size-heading` × 1,25.
  - El `margin-bottom` del título pasa a la fila.
  - En el celular la ventana ocupa la pantalla, y la X queda arriba a la derecha igual.
- **Orden de Tab**: la X está en el documento después del título y antes del formulario. El foco sigue yendo al primer campo al abrir (`initialFocusRef`), y desde ahí Shift+Tab llega a la X (aclaración del 2026-12-07).
- **Foco al cerrar**: la X llama a `onClose`, que hace `goBack`. La ventana se desmonta y el foco vuelve al botón que la abrió por `returnFocusIds`, como con "Cancelar" (CA11).
- **Mientras se guarda** (CL2 y la aclaración de `/speckit-plan`): `Window` recibe `pending`.
  - Con `pending`, la X tiene `ariaDisabled` y el evento `cancel` del `<dialog>` (Escape) hace `preventDefault()` sin llamar a `onClose`. La regla queda en un solo lugar para las siete ventanas.
  - "Agregar vehículo", "Corregir patente" y "Agregar service" o "Editar service" pasan a hacer lo que ya hacen las de v6: `close` vuelve sin hacer nada si `pendingRef.current`, y "Cancelar" lleva `ariaDisabled={pending}`.
  - Atrás no cambia: cambia la dirección y la ventana se desmonta, como en v6. La aclaración nombra la X, "Cancelar" y Escape.
  - `ServiceRecordFormPage` y `EditPlatePage` llaman a `close` después de guardar. Ponen `pendingRef.current = false` antes, así que siguen cerrando.

**Por qué**: es lo que decidió el dueño al planificar. Además, hoy en las ventanas de v4 se puede cerrar mientras el guardado sigue, y la respuesta llega a una ventana que ya no está.

**Alternativa descartada**: chequear `pending` en cada página. Ya lo hacen las de v6, pero la X y Escape nacen en `Window`, y el chequeo en `Window` cubre a las siete.

## R8. Íconos dentro de los campos (RN4, CL9, CL15, aclaraciones del 2026-12-07)

**Decisión**:

- **Íconos que no son botones**: se dibujan encima del campo, con posición absoluta, `pointer-events: none` y `aria-hidden` (R2). Un toque sobre ellos llega al campo de abajo, así tocarlos es tocar el campo (CL9). No reciben el foco.
  - **Búsqueda**: la lupa a la izquierda, como hoy.
  - **Filtro por año**: el calendario a la izquierda y la flecha de Guantera a la derecha, a `--space-3` (16 px) del borde, como hoy. El `<select>` suma a la izquierda el mismo espacio que la búsqueda. Tocar cualquiera de los dos íconos abre la lista.
  - **Campo "Fecha"**: `TextField` suma la prop `icon`, dibujada a la derecha, y el `<input>` suma a la derecha `--space-3` + el ícono + `--space-2`.
    - En la computadora, `DateField` usa `TextField` con `icon={Calendar}`. El clic en el calendario llega al `<input>`, que pone el cursor para escribir, sin calendario (aclaración del 2026-12-07).
    - Con pantalla táctil, `DateField` dibuja el calendario en su `date-field__control`, detrás del `<input type="date">` transparente que cubre todo el campo. El toque llega al `<input>` y abre el calendario del dispositivo.
  - **Con el campo angosto** (`@container (max-width: 10em)`, [005]): las distancias pasan a `--space-2`, como hoy.
- **El ojo**: `PasswordField` cambia el `Action` de texto por un `IconButton` `text` con `Eye` o `EyeOff`, los nombres "Mostrar contraseña" u "Ocultar contraseña" y `ariaControls` al campo.
  - Va con posición absoluta arriba a la derecha del campo (`top: 0`, `right: 0`), del alto del campo.
  - El `<input>` deja a la derecha `--control-height` en lugar del espacio de "Mostrar".
  - Con el fondo de `:hover`, el borde transparente y `background-clip: padding-box` (R3) dejan ver el borde del campo.
  - Lo escrito no se borra: es el mismo `useState` de hoy.
  - Con el campo angosto, el ojo pasa debajo, a la derecha, como "Mostrar" en v5 (CL15): las mismas reglas de `@container` de hoy.

**Por qué**: `pointer-events: none` hace que el ícono sea parte del campo sin código. Es lo que ya hacen la lupa y la flecha del filtro desde v4.

## R9. Mensajes en rojo y errores de campo (RN4, aclaración del 2026-12-07, CL16, escenarios 6 y 8 de la User Story 2)

**Decisión**:

- **`AlertMessage`** (`client/src/components/AlertMessage/`), componente nuevo: un `<p>` con `CircleAlert` de 20 px y el texto, en rojo y con `--font-size-sm`.
  - Recibe `text`, `role` (opcional, `"alert"`) y `className`.
  - Es una fila flex con `gap: var(--space-2)`. El ícono queda centrado con el primer renglón: `margin-block: calc((1lh - var(--icon-size-control)) / 2)`.
  - Lo usan todos los mensajes en rojo que no son de un campo:
    - `ScreenAlert`;
    - el de debajo del encabezado (`AppHeader`, CL27 de v6);
    - los `window__alert` de las seis páginas con ventana (con `role="alert"` y su clase, que los tests buscan);
    - los dos `vehicle-page__alert`;
    - "Tu sesión se cerró. Iniciá sesión de nuevo." en `LoginPage`;
    - los de las pantallas sin sesión que viven en un `<div role="alert" class="… live-region">`: `LoginPage`, `SignupPage`, `RecoverPasswordPage`, `NewPasswordPage` y `ConfirmEmailPage`. Ahí el `div` sigue siendo la región, y `AlertMessage` va adentro sin `role`.
  - Los mensajes que no son rojos no cambian (RN2, CL16).
- **`FieldHint`** (`client/src/components/FieldHint/`), componente nuevo para la línea de debajo de los campos.
  - Recibe `id`, `text`, `error` (booleano) y `live`.
  - Con `error`, suma `CircleAlert` de 16 px (`size="error"`) antes del texto, con el mismo centrado.
  - Lo usan `TextField`, `PasswordField`, `DateField` con pantalla táctil y `WorkDoneField`, este con `live` (su `aria-live="polite"` de hoy).
  - Las reglas `__hint` de cada campo pasan a `FieldHint.css`. Siguen el alto mínimo de 1,25 rem y `:empty { display: none }`.
  - La pista y los avisos de límite de "Qué se hizo" no llevan ícono, porque no son error (RN2).

**Por qué**: hoy el mismo `<p>` rojo está en dieciséis lugares y la línea del campo en cuatro. Con un componente, el ícono, su tamaño y su centrado quedan en un solo lugar.

## R10. Avisos, confirmaciones, estados y pantallas de los enlaces (RN4, escenarios 7, 9–11 de la User Story 2)

**Decisión**:

- **Aviso** (`Toast`): `toast__message` pasa a una fila flex con `CircleCheck` de 20 px, blanco por `currentColor`, y el texto, centrado con el primer renglón como en R9.
- **Confirmaciones** (`ConfirmDialog`): suma arriba del título `TriangleAlert` de 32 px (`size="state"`) en `--color-danger`. El ícono, el título y el texto van en una columna centrada (`text-align: center`, `justify-items: center`). Los botones no cambian (RN5 de v4). Vale para "¿Eliminar este service?" y "¿Eliminar AB 123 CD?", que usan el mismo componente.
- **Estados** (`StateCard`): dibuja su ícono con `Icon size="state"`. Así el trazo pasa de 2,33 a 1,75 px (R2). `FileQuestion` pasa a `FileQuestionMark`.
- **Pantallas de los enlaces** (`AuthCard`): suma las props `icon` y `text`. Si recibe `icon`, dibuja el ícono de 32 px en gris, el `<h1>` y el texto en una columna centrada. "Guantera", el lema y los botones (los `children`) quedan donde están. Las usan:
  - `NewPasswordPage` y `EmailConfirmationLinkPage`, para "Este enlace ya no sirve", con `Link2Off`;
  - `EmailChangeLinkPage`, para "Email actualizado" (`MailCheck`), "Este enlace ya no sirve" (`Link2Off`) y "No se pudo cambiar el email" (`MailX`).

  "No se pudo cargar." de esas pantallas sigue siendo `StateCard`, que ya va centrado.

**Por qué**: es el mismo patrón que `StateCard` (ícono gris de 32 px arriba del título, todo centrado), sin repetirlo en tres páginas.

## R11. Íconos con texto y subrayado (RN1, RN4, criterio de subrayado de v5)

**Decisión**:

- **`Action`** dibuja su ícono con `Icon` y suma `iconPosition` (`"start"` o `"end"`, por defecto `"start"`). Con `"end"`, el ícono va después del texto y la clase `action--icon-end` achica el relleno derecho en lugar del izquierdo: es la regla `:has(> .action__icon)` de hoy, del otro lado. La usa "Siguiente".
- **Los `<Link>` con las clases de `Action`** llevan `Icon` con la clase `action__icon` antes del texto: "Mis vehículos" (`BackLink`), y "Cambiar email", "Cambiar contraseña" y "Eliminar cuenta" de "Mi perfil".
- **Íconos nuevos en botones**: "Descargar libreta" (`FileDown`), "Limpiar filtros" en sus dos lugares (`X`, CL14), "Corregir patente" (`Pencil`) y "Eliminar vehículo" (`Trash2`), en `VehiclePage` y `ServiceRecordFilters`. "Agregar vehículo" y "Agregar service" ya tienen `Plus` en los dos lugares.
- **El menú de la cuenta**: `account-menu__item` suma `gap: var(--space-2)`, con `UserRound` antes de "Mi perfil" y `LogOut` antes de "Cerrar sesión", en el color del texto.
- **La tarjeta de vehículo**: `ChevronRight` pasa por `Icon`.
- **Color**: todos dibujan con `currentColor`, así toman el color del texto del elemento y cambian con él al pasar el mouse (RN1). "Eliminar vehículo" y "Eliminar cuenta" quedan rojos como su texto.
- **Subrayado**: `.action` es un contenedor flex, y la decoración de texto de un contenedor flex se dibuja solo debajo del texto: ni debajo del `<svg>` ni en el `gap`.
  - `BackLink` deja el `<span>` que separaba la flecha "←" del texto. El subrayado con `:hover` pasa a `.action.back-link:hover`.
  - Las demás reglas del criterio de v5 siguen como están.
  - Se comprueba en Chrome (R18), porque jsdom no dibuja.

**Por qué**: es la forma de agregar un ícono que ya usan `Action` y `StateCard`, del otro lado para "Siguiente".

## R12. Tarjeta de service (RN3, CL1, escenarios 1–7 de la User Story 1)

**Decisión**:

- "Editar" y "Eliminar" pasan a ser dos `IconButton`: `text` con `Pencil` y `dangerText` con `Trash2`.
- Los nombres son `texts.editRecordLabel(fecha, km)` y `texts.deleteRecordLabel(fecha, km)`, con `formatDate` y `formatKm`: "Editar service del 15/03/2026 a 45.000 km".
- Los `id` siguen siendo `service-record-{id}-edit` y `service-record-{id}-delete`, porque `returnFocusIds` de "Editar service" y el foco de la confirmación los usan.
- Sale `aria-describedby` con la fecha y el kilometraje: ya están en el nombre, y se leerían dos veces. Salen los `id` de la fecha y el kilometraje, que ya nadie usa.
- `service-record-item__actions` pasa de `gap: var(--space-3)` a `var(--space-2)` (8 px, RN3). Salen las reglas de subrayado de "Editar".

**Por qué**: el nombre con la fecha y el kilometraje distingue dos services del mismo día (CL1), y es el mismo texto del globo.

## R13. Foto genérica y botón de la cuenta (RN5, CL6, CL13, CL17, escenario 8 de la User Story 3)

**Decisión**:

- **`Avatar`** pasa a ser un `<span class="avatar avatar--{size}" aria-hidden="true">` con fondo `--color-line` (#DCDDE1), `border-radius: 50%` y, en el centro, `UserRound` en `--color-ink-muted` (#5C6370).
  - En el encabezado, el círculo mide `--avatar-size-header` (32 px) y el ícono 20 px (`size="control"`).
  - En "Mi perfil", el círculo mide `--avatar-size-profile` (96 px) y el ícono 56 px (`size="avatar"`).
  - Sale el dibujo propio, con su `clipPath` y `useId`. La regla del anillo blanco con el menú abierto (`.account-menu__button[aria-expanded="true"] .avatar`) sigue igual.
- **El botón de la cuenta** sigue siendo el de `AccountMenu`, con el patrón de botón de menú de v6. Suma `<Tooltip anchorRef={buttonRef} label={texts.accountMenu} disabled={open} />`.
  - Con el menú abierto no hay globo (CL6), y al abrirlo con el mouse el `pointerdown` lo cierra (R4).
  - Contra el borde derecho, `placeTooltip` lo corre a la izquierda (CL13).
  - La flecha del botón pasa por `Icon`.

**Por qué**: la spec reemplaza el dibujo de v6 por el ícono de Lucide, en el mismo círculo y con los mismos colores. La silueta sobre el círculo sigue dando 4,4 a 1 (RN1 de v6).

## R14. Alto contraste (CA23, RN6, CL17, SC-005)

**Decisión**: no hace falta código propio para los íconos.

- Lucide dibuja con `stroke="currentColor"`. En el modo de alto contraste de Windows (`forced-colors: active`), el navegador cambia `color` por el del sistema (`CanvasText`, `ButtonText` o `LinkText`), y los íconos lo siguen.
- Ningún archivo usa `forced-color-adjust: none`.
- El fondo del `IconButton` al pasar el mouse lo reemplaza el sistema. El anillo de foco sigue, porque es un `outline`.
- **El globo** tiene `border: 0.0625rem solid transparent`. El modo de alto contraste pinta ese borde, así el globo se distingue del fondo.
- **La foto genérica**: el círculo puede no verse, porque es un fondo, pero la silueta sí (CL17).

**Cómo se comprueba**: con la emulación de `forced-colors` de DevTools en el recorrido de Chrome, y con Windows real en las verificaciones del dueño (quickstart V5).

## R15. Sin emojis ni caracteres usados de ícono (FR-006, CA1, escenario 8 de la User Story 4)

**Decisión**:

- Sale `texts.backArrow` ("←"), con su fila de `__tests__/constants/texts.test.ts`.
- Un test nuevo en `texts.test.ts` recorre todos los textos, con valores de ejemplo para las funciones. Comprueba que ninguno tiene un emoji (`\p{Extended_Pictographic}`) ni los caracteres "←", "›" o "▾", y que ninguno empieza con "+".
- La libreta ya no puede tener emojis: "Qué se hizo" solo acepta WinAnsi desde v1 (RN4 de v1), y la libreta no dibuja íconos. `buildLogbookContent` y sus tests no cambian (FR-006, SC-009).

## R16. Rendimiento (RN7, FR-008, CA24, SC-007)

**Decisión**: no hace falta nada más que R1.

- Los íconos son `<svg>` que dibuja el mismo JS de la pantalla. No hay pedidos aparte, ni cuadros vacíos, ni parpadeo con una conexión lenta.
- Ningún ícono se carga con `import()`. La libreta sigue en su propio chunk.
- Se anota el peso con gzip del chunk inicial antes y después, como en T062 de 006 (108,96 kB).
- Los tiempos de v2 a v6 se comprueban otra vez con "Slow 4G" (quickstart V7).

## R17. Licencia (Assumptions)

**Decisión**:

- `client/src/assets/icons/LICENSE-Lucide.txt` es una copia sin cambios de `client/node_modules/lucide-react/LICENSE`.
- Tiene la licencia ISC de Lucide y la MIT de Feather, de la que salen varios de los íconos que usa Guantera (`x`, `plus`, `search`, `calendar`, `log-out`, `arrow-left`, `trash-2` y los `chevron-*`).
- La sección "Licencia" del `README.md` suma un párrafo con las licencias de terceros: Inter y Barlow Semi Condensed (OFL, `client/src/assets/fonts/`) y Lucide (ISC, `client/src/assets/icons/`).

**Por qué**: las dos licencias piden conservar el aviso. Así se cita junto a las licencias de las tipografías, como dice la spec.

## R18. Pruebas (FR-009, SC-001–SC-010)

**Decisión**:

- **Jest + Testing Library + jest-axe**, con los tests espejo en `client/__tests__/`. Los componentes nuevos tienen el suyo:
  - **`Icon`**: el `stroke-width` de cada tamaño y `aria-hidden`.
  - **`IconButton`**: el nombre, las variantes, `ariaDisabled` y axe.
  - **`Tooltip` y `useTooltip`**, con temporizadores falsos:
    - los 500 ms con el mouse;
    - nada con `pointerType` `"touch"` ni sin `any-hover`;
    - enseguida con el foco del teclado, y nada si el foco no cumple `:focus-visible`;
    - Escape, salir del botón y del globo, pasar del botón al globo, `pointerdown` y `disabled`.
  - **`placeTooltip`**: debajo, arriba, corrido a cada costado y en una pantalla angosta.
  - **`AlertMessage`** y **`FieldHint`**.
  - **`useMediaQuery`**, que reemplaza el test de `useCoarsePointer`.
- **Lo que jsdom 26 no hace como un navegador** (comprobado al armar las tareas, con `@testing-library/user-event` 14.6):
  - no tiene `PointerEvent` ni `showPopover` y `hidePopover`. `userEvent` (`hover`, `unhover` y `pointer` con `[TouchA]`) pone igual `pointerType` en los eventos que dispara, y `jest.setup.ts` define los dos métodos del `popover`;
  - `:focus-visible` da cierto con cualquier foco, también con el que llega con un clic o un toque. Por eso, todo test que presiona un botón con el mouse o el dedo y después espera que no haya globo espía `Element.prototype.matches` para que `:focus-visible` dé falso, como en un navegador;
  - cada ícono lleva la clase `lucide-{nombre}`, también los que en 1.85 son otro nombre (`lucide-trash-2`, `lucide-circle-alert`…). Los tests buscan cada ícono con el selector `svg.lucide-…`, sin depender del dibujo;
  - las consultas de medios valen todas `false` salvo que el test las fije (R5): sin globo y con el paginador angosto.
- **Los tests que buscan por nombre** cambian a los nombres nuevos: "Editar service del…", "Eliminar service del…", "Mostrar contraseña", "Cerrar", "Página anterior". Los de v4 a v6 siguen probando lo mismo con esos nombres.
- **Las cuatro ventanas de v4** suman el caso "mientras se guarda, la X, Escape y Cancelar no hacen nada", escrito antes del cambio (CLAUDE.md, "cada bug lleva un test que falla antes").
- **Disposición**, que jsdom no calcula: el recorrido en Chrome de escritorio con `<iframe>` del mismo origen ([005]):
  - a 320 px con la letra al 200 %: el paginador en una fila, el ojo debajo del campo angosto, el título de la ventana que pasa de renglón antes de la X y nada que se desplace de costado;
  - con la letra normal, los renglones y los bordes contra el CSS del último commit;
  - los globos cerca de los cuatro bordes;
  - el subrayado solo debajo del texto;
  - la emulación de `forced-colors`.
- **Verificaciones manuales**: [quickstart.md](./quickstart.md).

## R19. Lo que viene de 006 (Assumptions, "Pendientes de v6")

**Decisión**: T069–T077 y T079–T120 de [tasks.md de 006](../006-mi-perfil/tasks.md), con lo que les falta según "Pasa a la próxima spec", se hacen sobre v7. Incluyen las de 005, 004, 003 y 002, y T069 de 003 (`nplus1`).

- T121 (el subrayado de "Editar" al cerrar su ventana en el celular) no pasa, porque "Editar" deja de existir (Assumptions).
- Los escenarios de esas verificaciones nombran botones que cambiaron, y [quickstart.md](./quickstart.md#cómo-leer-los-escenarios-de-v6-a-v2-en-v7) dice cómo leerlos.

## R20. La flecha de los desplegables (aclaración del pedido del dueño, después de implementar)

**Decisión**:

- **Menú de la cuenta**: `AccountMenu` dibuja `ChevronUp` con el menú abierto y `ChevronDown` cerrado (`icon={open ? ChevronUp : ChevronDown}`). Sale del mismo estado que `aria-expanded`, así que cambia igual con el mouse, el teclado, Escape, un toque afuera y Atrás.
- **Filtro por año**: el `<select>` es nativo y su lista la dibuja el dispositivo, así que React no sabe si está abierta. `ServiceRecordFilters.css` gira la flecha con `.service-record-filters__year:open + .service-record-filters__year-icon { transform: translateY(-50%) rotate(0.5turn); }`.
  - El giro va en el mismo `transform` que centra el ícono. La propiedad `rotate` se aplica después de `translateY(-50%)` y bajaría el ícono una altura entera.
  - Un navegador que no reconoce `:open` descarta la regla, y la flecha queda hacia abajo, como antes.
  - Sin transición: la del menú cambia de ícono, y las dos se ven iguales.

**Por qué**: es lo que pidió el dueño, y `ChevronUp` es el mismo dibujo que `ChevronDown` dado vuelta, así que los dos desplegables se ven iguales abiertos. Reemplazar el `<select>` por una lista propia cambiaría la lista del celular, que la aclaración del 2026-12-07 deja al dispositivo.

