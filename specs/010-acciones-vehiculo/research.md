# Research: Guantera v10 — Barra de acciones del vehículo

**Spec**: [spec.md](./spec.md) · **Plan**: [plan.md](./plan.md)

La spec no dejó nada sin resolver: las cinco preguntas de antes de redactarla y las tres de `/speckit-clarify` tienen respuesta. Este documento junta las decisiones técnicas del plan. Cada una dice qué se eligió, por qué y qué se descartó. v10 cambia solo el client: no toca la base, la API, el server ni las dependencias.

## R1. La lógica de los menús, en un solo hook: `useMenuButton`

- **Decisión**: sacar de `useAccountMenu` un hook genérico, `hooks/useMenuButton.tsx`. Hace todo lo que hoy hace el menú de la cuenta:
  - el estado `open`, `buttonRef`, `panelRef` y `toggle`;
  - el foco en la primera opción al abrir;
  - `handleKeyDown`: flechas arriba y abajo en ronda, Escape (cierra y vuelve al botón) y Tab (cierra y sigue);
  - el paso del historial, con `useConfirmHistory`;
  - el toque afuera en la fase de captura: cierra, quita el paso y repite el toque sobre el control que se tocó;
  - `closeAndRelease`, que cierra y espera a que se quite el paso.

  `useAccountMenu` pasa a usarlo y conserva su API (`handleProfileClick`, `handleLogoutClick`), así `AccountMenu` y sus tests no cambian de comportamiento. `VehicleMenu` usa `useMenuButton` directo.
- **Por qué**: RN3 pide que el menú "Más acciones" funcione igual que el de la cuenta. Con una sola implementación, CL4 sale sola: con un menú abierto, tocar el botón del otro es un toque afuera, que cierra el primero y repite el toque sobre el segundo. Lo mismo pasa con CL5–CL7 y el escenario 5 de la User Story 2. Los 460 renglones de `AccountMenu.test.tsx` cuidan que la extracción no cambie nada.
- **Descartado**:
  - Copiar `useAccountMenu` en un hook nuevo: dos copias de la parte más delicada (historial y toque afuera), que se separarían con el primer arreglo.
  - Un componente de menú genérico con todo adentro: el de la cuenta tiene el email arriba y un `<Link>`, y el del vehículo, una línea y una opción en rojo. Un hook con la lógica y un componente con el aspecto (R4) cubren los dos con menos.

## R2. Elegir una opción: cerrar, quitar el paso y después actuar

- **Decisión**: las dos opciones hacen lo mismo que "Cerrar sesión" hoy:
  1. ponen el foco en "Más acciones", así no queda en una opción escondida;
  2. llaman a `closeAndRelease()`;
  3. cuando el paso del menú ya se quitó, actúan.

  `useMenuButton` lo ofrece como `chooseItem(action)`, y el menú de la cuenta también lo usa para "Mi perfil" y "Cerrar sesión" (al armar las tareas). "Corregir patente" navega a `#/vehicles/{vehículo}/edit` con el `search` de la pantalla, agregando un paso, como en v9. "Eliminar vehículo" abre la confirmación, que agrega su propio paso (`useConfirmHistory`), como en v4.
- **Historial que queda**: el mismo que en v9. Con la ventana abierta, [pantalla, ventana]; Atrás o `goBack` vuelven a la pantalla. Con la confirmación abierta, [pantalla, confirmación]. Los tests de historial de `GuanteraRouter.test.tsx`, por ejemplo "should stay on page 3 without asking again after Corregir patente and a cancelled delete", siguen valiendo; solo cambia cómo se llega a la opción.
- **Descartado**: reemplazar el paso del menú por la dirección de la ventana (`navigate(..., { replace: true })`), como hace el `<Link>` de "Mi perfil". Ahorra un ir y volver en el historial, pero depende de que el paso del menú ya esté puesto y no sirve para la confirmación, que necesita su propio paso. Una sola forma para las dos opciones es más fácil de probar.

## R3. Dónde se abre: `placeMenu`

- **Decisión**: un helper puro, `helpers/placeMenu.ts`, hermano de `placeTooltip`. Recibe:
  - el rectángulo del botón;
  - el rectángulo del menú medido en su lugar de abajo (4 px debajo del botón y alineado a su borde derecho, sin corrimiento). De ahí saca la distancia al botón y el ancho, así JS no repite `--menu-offset` (cambio del 2026-12-12, al armar las tareas);
  - el tamaño de lo que se ve de la pantalla;
  - el margen.

  Devuelve `{ side: "below" | "above", shift }`:
  - `below` si el menú entra debajo, sin pasar el margen de abajo;
  - si no, `above` si entra arriba, a la misma distancia del botón, sin pasar el margen de arriba;
  - si no entra de ningún lado, el lado con más lugar, y `below` si empatan. Lo que no se ve se alcanza desplazando la pantalla, porque ningún contenedor de la pantalla recorta lo que se sale (CL14, cambio del 2026-12-12, al analizar las tareas);
  - `shift` corre el menú de costado lo justo para que quede a un margen de los dos bordes; si los dos no se pueden cumplir, gana el izquierdo. Alineado al borde derecho del botón, casi siempre vale 0 (RN3).

  El margen es `MENU_VIEWPORT_MARGIN_REM = 1` (16 px con la letra normal), leído en px con la letra de la raíz, como hace el globo con `TOOLTIP_VIEWPORT_MARGIN_REM`. Son los "16 px de cada lado" de RN3 de v6.
- **Cómo se aplica**: `VehicleMenu` lo calcula en un `useLayoutEffect` al abrir, antes de pintar, con el menú ya visible y en su lugar de abajo para medirlo. Cada vez que se abre se mide de nuevo desde abajo. El lado va como clase (`menu--above`), y el corrimiento como `translate` en el estilo del elemento. CSP no bloquea los estilos puestos desde JS; el globo hace lo mismo con `top` y `left`. El menú es `position: absolute` dentro de un contenedor `position: relative`, así que al desplazar la pantalla se mueve con el botón y no se vuelve a calcular (CL10).
- **Descartado**:
  - `position: fixed` con `top` y `left`, como el globo: obliga a recalcular en cada desplazamiento. El globo lo necesita porque vive en la capa superior (`popover`), y el menú no.
  - Ubicarlo con CSS (anchor positioning con `position-try-fallbacks`): no se puede confiar todavía en que funcione en todos los navegadores de v1, y el helper ya existe para el globo.
  - Que el menú de la cuenta también se abra arriba: está en el encabezado, arriba de todo, y la spec no lo cambia.

## R4. El mismo aspecto: componente `Menu`

- **Decisión**: un componente nuevo, `components/Menu/` (`Menu.tsx` y `Menu.css`), que dibuja:
  - el panel: `hidden` e `inert` cerrado, el ancho de `min(--menu-width, 100vw - 2 rem)`, el fondo, el borde, las esquinas, la sombra, la transición con `@starting-style` y la clase `menu--above`;
  - la lista `role="menu"`;
  - lo que vaya arriba de la lista, que le pasa quien lo usa (el email, en el de la cuenta).

  Las clases de las opciones viven en `Menu.css`: `menu__item`, `menu__item--danger` (rojo, y #8C1D18 al pasar el mouse o con el foco) y `menu__separator`. `AccountMenu` pasa a usar `Menu` y esas clases sin cambiar cómo se ve. `Menu` recibe además una `className`, y `AccountMenu` le pasa `account-menu__panel`, la clase con la que `AccountMenu.test.tsx` encuentra el panel. Así ese test sigue sin cambios (al armar las tareas). Las variables `--account-menu-width`, `--account-menu-offset` y `--account-menu-shadow` pasan a `--menu-width`, `--menu-offset` y `--menu-shadow`, porque el uso ahora es "menú" ([004]).
- **Por qué**: RN3 dice "el mismo aspecto". El arreglo del fondo de las opciones al abrir con un clic (T123 de 006) queda en un solo lugar y vale para los dos menús. Que un componente use las clases de otro ya pasa con `Action`: lo que navega es un `<Link>` con sus clases.
- **Descartado**: copiar en `VehicleMenu.css` las 50 líneas del panel y de las opciones de `AccountMenu.css`. Cualquier arreglo futuro habría que hacerlo dos veces.

## R5. El botón "Más acciones"

- **Decisión**: `VehicleMenu` dibuja su propio `<button>`, como `AccountMenu`, con:
  - las clases `action action--secondary icon-button` (blanco, borde gris, cuadrado de `--control-height`, como las flechas del paginador);
  - `Icon` con `Ellipsis` de `lucide-react` (`ellipsis`, que existe en la 1.85);
  - `aria-label` "Más acciones para AB 123 CD", con la patente de la pantalla;
  - `aria-haspopup="menu"`, `aria-expanded` y `aria-controls`;
  - `Tooltip` con "Más acciones", desactivado mientras el menú está abierto (CL6 de v7).

  Con `aria-expanded="true"`, el botón conserva el fondo `--color-secondary-hover` (aclaración del 2026-12-12).
- **Nombre y globo**: el nombre empieza con el texto del globo, así cumple WCAG 2.5.3 (el control por voz con "Más acciones" funciona). El globo es `aria-hidden`, como siempre, así que el lector lo anuncia una sola vez.
- **Descartado**: `IconButton`. Usa el mismo texto para el nombre y el globo, y no recibe `ref`, `aria-haspopup`, `aria-expanded` ni `onKeyDown`. Sumarle todo eso cambia un componente que usan seis botones, para un solo caso que `AccountMenu` ya resuelve con su botón propio.

## R6. El orden del foco sigue lo que se ve: `DESKTOP_QUERY`

- **Decisión**: `VehicleActions` lee `useMediaQuery(DESKTOP_QUERY)`, con la constante nueva `DESKTOP_QUERY = "(min-width: 64rem)"` en `vars.ts`, y arma el DOM en el orden en que se ve:

  | Ancho | Con services | Sin services |
  | --- | --- | --- |
  | Computadora (desde 64 rem) | Una fila: "Agregar service", "Actualizar kilometraje", "Descargar libreta", "Más acciones" | Una fila: "Actualizar kilometraje", "Más acciones" |
  | Celular y tablet | Fila 1: "Agregar service", "Más acciones". Fila 2: "Actualizar kilometraje", "Descargar libreta" | Una fila: "Actualizar kilometraje", "Más acciones" |

  La primera fila es siempre `.vehicle-actions__row`, y "Más acciones" va siempre ahí, con su `key`. En la computadora, esa misma fila tiene los cuatro botones. Así, al cruzar el corte (por ejemplo, al girar una tablet), React conserva "Más acciones" y "Agregar service" en lugar de crearlos otra vez, y un menú abierto sigue abierto con su paso en el historial. "Actualizar kilometraje" y "Descargar libreta" cambian de contenedor y se crean otra vez; si uno tenía el foco, lo pierde. React solo mueve un elemento sin crearlo otra vez dentro del mismo padre, así que un contenedor distinto por ancho (`.vehicle-actions--wide`) habría creado otra vez el menú: se cerraría y dejaría un paso muerto en el historial (al armar las tareas).
- **Por qué**: aclaración de `/speckit-clarify`. Con el DOM y la vista en el mismo orden, el foco y el lector nunca saltan hacia atrás (técnica C27 de WCAG para 1.3.2 y 2.4.3). Es la misma herramienta con la que el paginador elige entre `IconButton` y `Action` ([007]).
- **Descartado**:
  - Un solo DOM reordenado con `order` o con la grilla: en el celular, el foco iría de "Agregar service" a la fila 2 y volvería a subir a "Más acciones", que es lo que el dueño descartó.
  - `reading-flow`: solo funciona en Chrome.

## R7. "Kilometraje", "Libreta" y "Preparando…" en el celular

- **Decisión**: `VehicleActions` lee también `useMediaQuery(WIDE_SCREEN_QUERY)`. En el celular, el texto de cada botón de la fila 2 se arma con dos partes:
  - el texto corto, en un `<span aria-hidden="true">`, que es el que se ve;
  - el completo, en un `<span className="visually-hidden">`, que es el que se anuncia.

  Lo mismo para "Preparando…" / "Preparando libreta…". Para eso, `ActionProps.pendingLabel` pasa de `string` a `React.ReactNode`. `Action` ya pone `pendingLabel` en el botón y en su región `aria-live`, y lo que es `aria-hidden` no se lee, así que el lector dice "Preparando libreta…" (RN2, aclaración del 2026-12-12). En la tablet y en la computadora va solo el texto completo.
- **Por qué**: el nombre del botón es el completo y contiene el que se ve (WCAG 2.5.3), sin depender de `aria-label`.
- **Descartado**:
  - `aria-label` con el nombre completo: `Action` lo saca mientras procesa, así que el lector oiría "Preparando…".
  - Los dos textos siempre en el DOM, ocultando uno u otro con CSS: el proyecto escribe los cortes con `min-width`, y del celular para arriba habría que deshacer `.visually-hidden` a partir de 40 rem. Elegir con `useMediaQuery` es lo que ya hace el paginador.

## R8. La disposición, en CSS

- **Decisión**: `VehicleActions.css`:
  - `.vehicle-actions`: grilla con `gap: var(--space-2)` y `--action-padding-inline: var(--full-width-action-padding-inline)`, como hoy `.vehicle-page__actions`.
  - `.vehicle-actions__row`: grilla `minmax(0, 1fr) auto` con `gap: var(--space-2)`, con el botón ancho y "Más acciones" a su derecha (fila 1, y la única fila sin services en el celular y la tablet). Desde `@media (min-width: 64rem)`, el mismo corte que `DESKTOP_QUERY`, pasa a flex con `flex-wrap: wrap` y `justify-content: flex-start`, con cada botón del ancho de su texto. Si no entran, pasan a la fila siguiente (CL11).
  - `.vehicle-actions__pair`: flex con `flex-wrap: wrap` y `gap: var(--space-2)`. Cada botón lleva `flex: 1 1 calc(50% - var(--space-2) / 2)` y `min-width: min(100%, max-content)`: si los dos textos entran en su mitad, quedan mitad y mitad; si uno no entra en la suya, el segundo baja y los dos ocupan todo el ancho, en el mismo orden (CL3). Nunca quedan de anchos distintos (cambio del 2026-12-12, al analizar las tareas).

  La barra es hija directa de `.vehicle-page`, así que su distancia a la tarjeta y a la búsqueda es `--section-gap`, de 24 px y 32 desde 64 rem (aclaración del 2026-12-12), sin reglas propias.
- **Cuentas con la letra normal, a 320 px**:
  - cada mitad de la fila 2 mide 140 px;
  - "Kilometraje" ocupa unos 125: el texto, de unos 82 px en Inter de 16 px, más el ícono de 20, 8 entre los dos, el relleno de `min(--space-3, --full-width-action-padding-inline − --space-1)` del lado del ícono, el del otro lado y el borde.

  Entra en un renglón, como pide RN5 de v4. El recorrido en Chrome (R13) lo mide.
- **Descartado**:
  - una consulta de contenedor con un ancho en rem para pasar a una columna. El ancho depende de lo que mide "Kilometraje" en Inter, y con `flex-wrap` se ajusta solo;
  - `flex: 1 1 0`: si los dos caben en un renglón pero uno no cabe en su mitad, toma lo que necesita y quedan de anchos distintos, por ejemplo a 320 px con la letra entre 110 % y 123 %.

## R9. Cómo se reparte la pantalla del vehículo

- **Decisión**: dos componentes nuevos de `components/`, que presentan; `VehiclePage` sigue orquestando.
  - `VehicleActions`: la barra (orden, textos, disposición). Dibuja los tres `Action` y `VehicleMenu`.
  - `VehicleMenu`: el botón "Más acciones" y su menú, con `useMenuButton`, `placeMenu` y `Menu`.

  `VehiclePage` le pasa a `VehicleActions` lo que hoy decide ella:
  - la patente, si hay services y si la libreta se está preparando;
  - `onAddRecord`, `onUpdateMileage` y `onDownload`;
  - `onEditPlate` y `onDeleteVehicle(opener)`, con el botón del menú como `opener`, como `ServiceRecordItem` con `onDelete(opener)`.

  Se borran `.vehicle-page__actions`, `.vehicle-page__footer` y sus reglas de subrayado. `--footer-gap` se queda, porque lo usa "Mi perfil" con "Eliminar cuenta".
- **ids**:
  - `add-record`, `update-mileage` y `download-logbook` no cambian. Los usan `NEW_RECORD_OPENERS`, `UPDATE_MILEAGE_OPENERS` y los tests.
  - Nuevos: `vehicle-menu-button`, `vehicle-menu-list`, `vehicle-menu-edit-plate` y `vehicle-menu-delete`.
  - `EDIT_PLATE_OPENERS` pasa de `["edit-plate"]` a `["vehicle-menu-button"]`.
- **Descartado**: dejar la barra dentro de `VehiclePage.tsx`. Ya tiene 510 renglones, y el orden por ancho con los textos cortos es presentación, que va en `components/` (CLAUDE.md).

## R10. La tarjeta del kilometraje sin botón

- **Decisión**: `MileageCard` pierde `onUpdate` y su `Action`; `MileageCardProps` queda en `{ mileage }`. El `<dl>`, el orden de lectura y los estilos de la tarjeta no cambian (RN4). El subrayado que pedía la aclaración del 2026-12-09 de v9 se va con el botón.

## R11. A dónde vuelve el foco

- **Decisión**: se usan los mismos mecanismos de siempre, con otro destino:

  | Se cierra | Cómo vuelve el foco | A dónde |
  | --- | --- | --- |
  | El menú, con Escape | `handleKeyDown` de `useMenuButton` | "Más acciones" |
  | El menú, con Tab | `handleKeyDown` (cierra y deja seguir) | Lo que sigue en el orden de R6 (CL7) |
  | "Corregir patente", con "Cancelar", la X, Escape, Atrás o al guardar, también si se abrió desde su dirección | `Window` busca por id al desmontarse (`EDIT_PLATE_OPENERS`) | "Más acciones" (CL9) |
  | "Actualizar kilometraje" | `Window` con `UPDATE_MILEAGE_OPENERS` = `["update-mileage"]` | El botón de la barra ("Kilometraje" en el celular) |
  | La confirmación, al cancelar, con Atrás o si falla sin conexión | `focusOpenerAfterClose` de `VehiclePage` con `openerRef` | "Más acciones" (CA8, CL8) |
  | La confirmación, al eliminar | `navigate("/vehicles")` | "Mis vehículos", como en v4 |

## R12. Textos y constantes

- **Decisión**:
  - `texts.ts` suma `moreActions` ("Más acciones"), `moreActionsFor(plate)` ("Más acciones para AB 123 CD"), `updateMileageShort` ("Kilometraje"), `downloadLogbookShort` ("Libreta") y `buildingShort` ("Preparando…"). "Corregir patente", "Eliminar vehículo", "Agregar service", "Actualizar kilometraje", "Descargar libreta" y "Preparando libreta…" ya están.
  - `vars.ts` suma `DESKTOP_QUERY` y `MENU_VIEWPORT_MARGIN_REM`.
  - `global.css` renombra las tres variables del menú (R4). No suma colores ni medidas: el fondo del botón abierto es `--color-secondary-hover`, y el rojo fuerte, `--color-danger-strong`.

## R13. Pruebas

- **Unitarias** (Jest, Testing Library, jest-axe, con `setMediaQuery` para los anchos):
  - `placeMenu`: abajo, arriba, el lado con más lugar cuando no entra en ninguno, el corrimiento hacia los dos lados y el margen en rem.
  - `Menu`: cerrado (`hidden`, `inert`), la clase de cada lado y los roles.
  - `VehicleMenu`:
    - el nombre con la patente, `aria-haspopup`, `aria-expanded` y `aria-controls`;
    - abrir con un clic, con Enter y con Espacio, con el foco en "Corregir patente";
    - las flechas en ronda, salteando la línea, que tiene `role="separator"` y no es una opción;
    - cerrar con Escape, Tab, otro clic, un toque afuera y Atrás;
    - el globo "Más acciones" a los 500 ms, y nunca con el menú abierto ni sin `any-hover`;
    - la clase de arriba con el botón cerca del borde de abajo (`getBoundingClientRect` simulado);
    - la opción en rojo, y jest-axe abierto y cerrado.
  - `VehicleActions`:
    - el orden del DOM en los tres anchos, con y sin services;
    - los textos cortos, con sus nombres completos;
    - "Preparando…", anunciado como "Preparando libreta…";
    - jest-axe.
  - `MileageCard`: sin botón. `Action`: `pendingLabel` como nodo. `texts`: los nuevos sin caracteres como ícono.
- **De la pantalla y del router**:
  - `VehiclePage`:
    - el orden de los bloques (FR-001) y que no haya nada después de la lista (FR-002);
    - cada acción desde la barra y desde el menú (FR-005), y el foco de R11;
    - CL2 con el vehículo eliminado en el mock, y CL8 sin conexión.
  - `GuanteraRouter.test.tsx`: un helper que abre "Más acciones" y elige la opción, en lugar de tocar el botón de abajo. Las pruebas de historial y de dirección siguen igual (R2). Una prueba nueva de CL4, con el menú de la cuenta y el del vehículo.
  - `AccountMenu.test.tsx`: sin cambios; tiene que pasar igual después de R1 y R4.
  - `EditPlatePage.test.tsx`: el foco vuelve a `vehicle-menu-button`.
- **Disposición en Chrome**, como en [005]: marcos `<iframe>` del mismo origen a 320, 390, 768, 1.024 y 1.280 px, con la letra normal y al 200 %:
  - las filas de RN2 y el renglón de cada botón;
  - el menú abajo y arriba (CL1), y completo a 320 px (CA14);
  - que nada se desplace de costado.

## R14. Lo que viene de 009

- **Decisión**: el resto de T046–T116 de [tasks.md de 009](../009-kilometraje-actual/tasks.md), con lo que le falta a cada una según su "Cierre (2026-12-12)", se hace sobre v10. Está en [quickstart.md](./quickstart.md#verificaciones-que-vienen-de-009) y será parte de las tareas de esta versión. Donde se pueda, va junto con los escenarios de v10: TalkBack y VoiceOver con V4, y la letra "Grande" real con V6.
