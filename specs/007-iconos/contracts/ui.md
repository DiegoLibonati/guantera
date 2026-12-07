# Contrato: interfaz del client (cambios sobre v6)

**Spec**: [spec.md](../spec.md) · **Plan**: [plan.md](../plan.md) · **Research**: [research.md](../research.md) · **Base**: [contracts/ui.md de 006](../../006-mi-perfil/contracts/ui.md)

Lo que no está acá sigue como en v6. v7 no cambia la API ([contracts/api.md de 006](../../006-mi-perfil/contracts/api.md)), las rutas ni el estado del provider.

## Sistema visual

- **Colores**: solo los de RN1 de v4 (`global.css`). No se suma ninguno. Cada ícono dibuja con `currentColor` y toma el color del texto de su elemento (RN1):

  | Dónde                                                                | Color                                                  | Al pasar el mouse o presionar                               |
  | -------------------------------------------------------------------- | ------------------------------------------------------ | ----------------------------------------------------------- |
  | `Action` o `IconButton` `text` (lápiz, ojo, X, "Corregir patente", "Mis vehículos") | `--color-accent`                          | `--color-accent-strong`; el `IconButton`, además, fondo `--color-secondary-hover` |
  | `Action` o `IconButton` `dangerText` (tacho, "Eliminar vehículo", "Eliminar cuenta") | `--color-danger`                         | `--color-danger-strong`; el `IconButton`, además, fondo `--color-secondary-hover` |
  | `Action` o `IconButton` `secondary` (paginador, "Descargar libreta", "Limpiar filtros", "Cambiar email", "Cambiar contraseña") | `--color-ink` | Fondo `--color-secondary-hover`, como hoy |
  | `Action` `primary` ("Agregar vehículo", "Agregar service")           | `--color-surface`                                      | Como hoy                                                    |
  | Opciones del menú de la cuenta                                       | `--color-ink`                                          | Como hoy                                                    |
  | Íconos dentro de los campos                                          | La lupa en `--color-ink-muted`, como hoy. El calendario y la flecha del filtro y el calendario del campo "Fecha" en `--color-ink`, el color del texto del campo | No cambian |
  | Tarjeta de vehículo, estados y pantallas de los enlaces              | `--color-ink-muted`                                    | No cambian                                                  |
  | Línea de error, mensajes en rojo y confirmaciones                    | `--color-danger`                                       | No cambian                                                  |
  | Aviso                                                                | `--color-surface`                                      | No cambia                                                   |
  | Foto genérica                                                        | `--color-ink-muted` sobre `--color-line`               | No cambia                                                   |

- **Tamaños**: las variables nuevas `--icon-size-error`, `--icon-size-control`, `--icon-size-state` y `--icon-size-avatar` ([data-model.md](../data-model.md#constantes)). El globo usa `--tooltip-offset` y `--tooltip-max-width`. Ningún `.css` escribe un valor suelto ([004]).
- **Espacio entre ícono y texto**: `--space-2` (8 px, RN1), con `align-items: center` en los botones y el menú, y centrado con el primer renglón en los mensajes, la línea de error y el aviso.

## Componentes nuevos

### `Icon`

```ts
interface IconProps {
  icon: LucideIcon;
  size: IconSize;
  className?: string | undefined;
}
```

- Dibuja `<Glyph aria-hidden="true" size={ICON_SIZES[size]} strokeWidth={ICON_STROKE_WIDTH * ICON_VIEWBOX_SIZE / ICON_SIZES[size]} className="icon icon--{size} {className}" />`: el trazo que daba `absoluteStrokeWidth`, obsoleta en `lucide-react` 1.85 ([research R2](../research.md#r2-cómo-se-dibuja-cada-ícono-rn1-fr-007-ca4-sc-001)).
- `.icon { flex: none; display: block; }` y `.icon--{size} { width: var(--icon-size-{size}); height: var(--icon-size-{size}); }`.
- Es el único lugar que dibuja un componente de `lucide-react` (research R2).

### `IconButton`

```ts
interface IconButtonProps {
  id: string;
  icon: LucideIcon;
  label: string;
  variant: "text" | "dangerText" | "secondary";
  ariaDisabled?: boolean | undefined;
  ariaControls?: string | undefined;
  className?: string | undefined;
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
}
```

- **Marcado**:

  ```html
  <button id type="button" aria-label="{label}" aria-disabled aria-controls
          class="action action--{variant} icon-button {className}">
    <Icon size="control" />
  </button>
  <Tooltip anchorRef label="{label}" />
  ```

- **`aria-disabled`**: el clic no llama a `onClick`, como en `Action`.
- **`.icon-button`**: `width` y `min-width` de `var(--control-height)`, `padding: 0`, `text-decoration: none` en todos los estados y `background-clip: padding-box`.
- **`.icon-button.action--text` y `.icon-button.action--dangerText`**: `background-color: var(--color-secondary-hover)` con `:hover` y `:active`. El color fuerte ya lo da `Action.css`.

### `Tooltip` y `useTooltip`

```ts
interface TooltipProps {
  anchorRef: RefObject<HTMLElement | null>;
  label: string;
  disabled?: boolean | undefined;
}
```

- **`useTooltip(anchorRef, disabled)`** devuelve `open`, `tooltipRef` y los manejadores `onPointerEnter` y `onPointerLeave` del globo. Escucha en el botón `pointerenter`, `pointerleave`, `pointerdown`, `focus` y `blur`, y en `document` `keydown` (Escape) mientras está abierto. Las reglas están en [research R4](../research.md#r4-el-globo-rn3-cl3-cl4-cl6cl8-cl10-cl12-cl13-ca13-sc-003) y en el [estado del globo](../data-model.md#globo-usetooltip).
- **`Tooltip`** dibuja, solo con `open`:

  ```html
  <span popover="manual" aria-hidden="true" class="tooltip tooltip--{below|above}">
    <span class="tooltip__bubble">{label}</span>
  </span>
  ```

  En un efecto de diseño: `showPopover()`, mide su tamaño, llama a `placeTooltip` y escribe `top` y `left` con `element.style`. Con `resize` y `scroll` (en captura) vuelve a ubicarse.
- **`.tooltip`** pisa lo que el navegador le da a `[popover]`: `inset: auto`, `margin: 0`, `border: 0`, `padding: var(--tooltip-offset) 0`, `overflow: visible`, `background: none` y `color: inherit`. Tiene `position: fixed`.
  - `.tooltip--below` deja el relleno solo arriba, y `.tooltip--above`, solo abajo: es el puente que el mouse cruza entre el botón y la burbuja.
  - Aparece con `opacity` en `var(--duration)` y `@starting-style`.
- **`.tooltip__bubble`**:
  - `display: block`;
  - ancho máximo `min(var(--tooltip-max-width), 100vw - 2 * var(--space-2))`;
  - relleno `var(--space-1) var(--space-2)`;
  - `font-size: var(--font-size-sm)`, `line-height: 1.25`;
  - `color: var(--color-surface)` sobre `var(--color-ink)`;
  - `border: 0.0625rem solid transparent`, para el alto contraste;
  - `border-radius: var(--radius-control)`.

### `placeTooltip` (helper)

```ts
placeTooltip(
  anchor: { top: number; right: number; bottom: number; left: number },
  size: { width: number; height: number },
  viewport: { width: number; height: number },
  margin: number
): TooltipPlacement
```

- **`side`**: `"below"` si `anchor.bottom + size.height <= viewport.height - margin`. Si no, `"above"`.
- **`top`**: `anchor.bottom` debajo, o `anchor.top - size.height` arriba.
- **`left`**: el centro del botón menos `size.width / 2`, limitado a `[margin, viewport.width - size.width - margin]`. Si el globo es más ancho que la pantalla, `margin`.

### `AlertMessage`

```ts
interface AlertMessageProps {
  text: string;
  role?: "alert" | undefined;
  className?: string | undefined;
}
```

- **Marcado**: `<p role class="alert-message {className}"><Icon icon={CircleAlert} size="control" /><span>{text}</span></p>`.
- **`.alert-message`**: `display: flex`, `gap: var(--space-2)`, `font-size: var(--font-size-sm)` y `color: var(--color-danger)`.
- **Su `.icon`**: `margin-block: calc((1lh - var(--icon-size-control)) / 2)`.

### `FieldHint`

```ts
interface FieldHintProps {
  id: string;
  text: string | undefined;
  error: boolean;
  live?: boolean | undefined;
}
```

- **Marcado**: `<p id aria-live={live ? "polite" : undefined} class="field-hint field-hint--error?">`, con `<Icon icon={CircleAlert} size="error" />` antes del texto solo si `error`.
- **CSS**: el de los `__hint` de hoy (`min-height: 1.25rem`, `margin-top: var(--space-1)`, `--font-size-sm`, `line-height: 1.25rem`, `--color-ink-muted` y `:empty { display: none }`). Con `--error`: `display: flex`, `gap: var(--space-2)` y `color: var(--color-danger)`. Su `.icon` lleva `margin-block: calc((1lh - var(--icon-size-error)) / 2)`.

### `useMediaQuery`

`useMediaQuery(query: string): boolean`, con `useSyncExternalStore`. Reemplaza a `useCoarsePointer` (que se borra, con su tipo `UseCoarsePointer`).

## Componentes que cambian

| Componente               | Cambio                                                                                                                                                                                                                                                       |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Action`                 | El ícono pasa por `Icon size="control"` con la clase `action__icon`. Suma `iconPosition` (`"start"` por defecto, o `"end"`): con `"end"` el ícono va después del texto y la clase `action--icon-end` achica el relleno derecho en lugar del izquierdo (la regla `:has(> .action__icon)` de hoy, del otro lado). `.action__icon` deja `width` y `height`, que da `Icon` |
| `AccountMenu`            | `<Tooltip anchorRef={buttonRef} label={texts.accountMenu} disabled={open} />` junto al botón. "Mi perfil" con `UserRound` y "Cerrar sesión" con `LogOut`, de 20 px, antes del texto (`account-menu__item` suma `gap: var(--space-2)`). La flecha del botón pasa por `Icon` |
| `AppHeader`              | El mensaje de "Cerrar sesión" sin conexión es `AlertMessage role="alert" className="app-header__alert"`                                                                                                                                                     |
| `AuthCard`               | Suma `icon?: LucideIcon` y `text?: string`. Con `icon`: `<div class="auth-card__state">` con `Icon size="state"` en `--color-ink-muted`, el `<h1>` y `<p>{text}</p>`, centrados (`justify-items: center`, `text-align: center`). "Guantera", el lema y los `children` no cambian |
| `Avatar`                 | `<span class="avatar avatar--{size}" aria-hidden="true">` con `Icon icon={UserRound}`: `size="control"` en `header` y `size="avatar"` en `profile`. `display: grid`, `place-items: center`, `border-radius: 50%`, fondo `--color-line` y color `--color-ink-muted`. Sale el `<svg>` propio |
| `BackLink`               | `<Icon icon={ArrowLeft} size="control" className="action__icon" />` y el texto. Salen el `<span>` de "←" y `.back-link__text`. `.action.back-link:hover { text-decoration: underline; }` |
| `ConfirmDialog`          | Arriba del título, `Icon icon={TriangleAlert} size="state"` en `--color-danger`. El ícono, el `<h2>` y el `<p>` van en `confirm-dialog__header`, una columna centrada con `gap: var(--space-2)`. Los botones no cambian |
| `DateField`              | Con mouse, `TextField` con `icon={Calendar}`. Con pantalla táctil, `Icon icon={Calendar}` en `date-field__control`, a la derecha y detrás del `<input type="date">` transparente, que cubre todo el campo y queda encima, así el toque le llega a él (CL9); `date-field__display` deja lugar a la derecha. La línea es `FieldHint`. Usa `useMediaQuery(COARSE_POINTER_QUERY)` |
| `Paginator`              | Ver [Paginador](#paginador)                                                                                                                                                                                                                                  |
| `PasswordField`          | El `Action` de texto pasa a `IconButton` `text` (`id="{id}-toggle"`, `icon={visible ? EyeOff : Eye}`, `label={visible ? texts.hidePassword : texts.showPassword}`, `ariaControls={id}`), con `top: 0` y `right: 0`. El `<input>` deja a la derecha `var(--control-height)`. Con `@container (max-width: 10em)`, el ojo pasa debajo, a la derecha, como hoy. La línea es `FieldHint` |
| `ScreenAlert`            | `AlertMessage role="alert" className="screen-alert"`                                                                                                                                                                                                        |
| `ServiceRecordFilters`   | La lupa pasa por `Icon`. El año suma `Icon icon={Calendar}` a la izquierda, en `--color-ink`, a `--space-3` del borde, y el `<select>` suma a la izquierda `--space-3` + ícono + `--space-2`; la flecha sigue a la derecha. "Limpiar filtros" con `icon={X}`. Con `@container (max-width: 10em)`, las distancias pasan a `--space-2` |
| `ServiceRecordItem`      | Ver [Tarjeta de service](#tarjeta-de-service)                                                                                                                                                                                                               |
| `StateCard`              | El ícono pasa por `Icon size="state"`. `.state-card__icon` deja `width` y `height`                                                                                                                                                                           |
| `TextField`              | Suma `icon?: LucideIcon`: `Icon size="control"` a la derecha, en `--color-ink`, con `pointer-events: none`, a `--space-3` del borde (`--space-2` con el campo angosto), y el `<input>` suma a la derecha `--space-3` + ícono + `--space-2`. La línea es `FieldHint` |
| `Toast`                  | `toast__message` es una fila flex con `gap: var(--space-2)`: `Icon icon={CircleCheck} size="control"`, centrado con el primer renglón, y el texto en un `<span>`                                                                                         |
| `VehicleCard`            | La flecha pasa por `Icon`                                                                                                                                                                                                                                    |
| `Window`                 | Ver [Ventanas](#ventanas)                                                                                                                                                                                                                                    |
| `WorkDoneField`          | La línea es `FieldHint live`, con `error` solo si hay error: la pista y los avisos de límite no llevan ícono (RN2)                                                                                                                                       |

## Íconos por lugar

Todos de 20 px salvo donde dice otro tamaño. "Componente" es el que importa el archivo de la columna "Dónde".

| Lugar (spec)                                             | Componente de Lucide       | Dónde                                                    |
| -------------------------------------------------------- | -------------------------- | -------------------------------------------------------- |
| Botón de la cuenta (RN3)                                 | `UserRound` en `Avatar`, `ChevronDown` (`ChevronUp` con el menú abierto) | `AccountMenu`, `Avatar`                      |
| Lápiz y tacho de la tarjeta de service (RN3)             | `Pencil`, `Trash2`         | `ServiceRecordItem`                                      |
| Ojo (RN3)                                                | `Eye`, `EyeOff`            | `PasswordField`                                          |
| X de las ventanas (RN3)                                  | `X`                        | `Window`                                                 |
| Flechas del paginador (RN3, RN4)                         | `ChevronLeft`, `ChevronRight` | `Paginator`                                           |
| "Mi perfil" y "Cerrar sesión" del menú                   | `UserRound`, `LogOut`      | `AccountMenu`                                            |
| "Agregar vehículo", también en "Sin vehículos"           | `Plus`                     | `MyVehiclesPage` (ya está)                               |
| Tarjeta de vehículo                                      | `ChevronRight`             | `VehicleCard`                                            |
| "Mis vehículos" para volver                              | `ArrowLeft`                | `BackLink`                                               |
| "Agregar service", también en "Sin services"             | `Plus`                     | `VehiclePage` (ya está)                                  |
| "Descargar libreta"                                      | `FileDown`                 | `VehiclePage`                                            |
| "Limpiar filtros", en los dos lugares (CL14)             | `X`                        | `ServiceRecordFilters`, `VehiclePage`                    |
| "Corregir patente"                                       | `Pencil`                   | `VehiclePage`                                            |
| "Eliminar vehículo"                                      | `Trash2`                   | `VehiclePage`                                            |
| "Cambiar email" y "Cambiar contraseña"                   | `Pencil`                   | `ProfilePage`                                            |
| "Eliminar cuenta"                                        | `Trash2`                   | `ProfilePage`                                            |
| Búsqueda                                                 | `Search`                   | `ServiceRecordFilters` (ya está)                         |
| Filtro por año                                           | `Calendar`, `ChevronDown` (girada con `:open`) | `ServiceRecordFilters`                                   |
| Campo "Fecha"                                            | `Calendar`                 | `DateField`                                              |
| Línea de error, de 16 px                                 | `CircleAlert`              | `FieldHint`                                              |
| Avisos                                                   | `CircleCheck`              | `Toast`                                                  |
| Mensajes en rojo                                         | `CircleAlert`              | `AlertMessage`                                           |
| Confirmaciones, de 32 px                                 | `TriangleAlert`            | `ConfirmDialog`                                          |
| "Sin vehículos", de 32 px                                | `Car`                      | `MyVehiclesPage` (ya está)                               |
| "Sin services", de 32 px                                 | `Wrench`                   | `VehiclePage` (ya está)                                  |
| "Sin resultados", de 32 px                               | `SearchX`                  | `VehiclePage` (ya está)                                  |
| "Página no encontrada", de 32 px                         | `FileQuestionMark`         | `NotFoundPage`, `ServiceRecordFormPage`                  |
| "No se pudo cargar.", de 32 px                           | `WifiOff`                  | Donde ya está                                            |
| "Este enlace ya no sirve", de 32 px                      | `Link2Off`                 | `NewPasswordPage`, `EmailConfirmationLinkPage`, `EmailChangeLinkPage` |
| "Email actualizado", de 32 px                            | `MailCheck`                | `EmailChangeLinkPage`                                    |
| "No se pudo cambiar el email", de 32 px                  | `MailX`                    | `EmailChangeLinkPage`                                    |
| Foto de "Mi perfil", de 56 px                            | `UserRound`                | `Avatar`                                                 |

Ningún otro lugar lleva ícono (RN2, FR-002). En particular: ni "Guardar", "Cancelar", "Entrar", "Crear cuenta", "Enviar enlace", "Guardar contraseña", "Pedir un enlace nuevo", "Reenviar el enlace", "Continuar", "Iniciar sesión", "Ir a Mis vehículos", "Reintentar" y el botón rojo de las confirmaciones, ni sus textos de espera, ni los enlaces de las pantallas sin sesión, ni los títulos, los datos o los emails.

## Tarjeta de service

```html
<div class="service-record-item__actions">
  <IconButton id="service-record-{id}-edit" variant="text" icon={Pencil}
              label="Editar service del 15/03/2026 a 45.000 km" />
  <IconButton id="service-record-{id}-delete" variant="dangerText" icon={Trash2}
              label="Eliminar service del 15/03/2026 a 45.000 km" />
</div>
```

- El nombre es `texts.editRecordLabel(formatDate(record.date), formatKm(record.km))`, y lo mismo con `deleteRecordLabel`.
- Sin `aria-describedby`. Salen los `id` de la fecha y el kilometraje.
- `onEdit` y `onDelete(event.currentTarget)` no cambian.
- `gap: var(--space-2)`. Salen las reglas de subrayado.

## Ventanas

```html
<dialog class="window" aria-labelledby="{titleId}">
  <div class="window__header">
    <h2 id="{titleId}" class="window__title">{title}</h2>
    <IconButton id="window-close" className="window__close" variant="text" icon={X}
                label="Cerrar" ariaDisabled={pending} onClick={onClose} />
  </div>
  {children}
</dialog>
```

- **`WindowProps`** suma `pending?: boolean`. Con `pending`, `onCancel` hace `preventDefault()` y no llama a `onClose`.
- **`.window__header`**: `display: flex`, `align-items: flex-start`, `gap: var(--space-2)` y `margin-bottom: var(--space-4)`.
- **`.window__title`**: `flex: 1 1 auto`, `min-width: 0` y sin `margin-bottom`. Sigue partiendo palabras como hoy.
- **`.window__close`**: `flex: none` y `margin-block: calc((var(--font-size-heading) * 1.25 - var(--control-height)) / 2)`, centrado con el primer renglón del título. El `id` `window-close` queda para los tests; ningún `.css` usa selectores de id.
- **Cada ventana pasa `pending`** y su "Cancelar" lleva `ariaDisabled={pending}`. Las cuatro ventanas de v4 (las de `AddVehiclePage`, `EditPlatePage` y `ServiceRecordFormPage`) suman a `close` (o a su `onClose`) el chequeo de `pendingRef.current` que ya tienen las de v6.
- **`ConfirmDialog`** no lleva X.

## Paginador

```html
<div class="paginator">
  <div class="paginator__bar">
    <div class="paginator__previous">
      <!-- debajo de 40em -->
      <IconButton id="paginator-previous" variant="secondary" icon={ChevronLeft}
                  label="Página anterior" ariaDisabled={busy} />
      <!-- desde 40em -->
      <Action id="paginator-previous" variant="secondary" icon={ChevronLeft}
              ariaDisabled={busy}>Anterior</Action>
    </div>
    <p class="paginator__status" aria-live="polite" aria-atomic="true">Página 2 de 4</p>
    <div class="paginator__next">
      <!-- debajo de 40em: IconButton "Página siguiente" con ChevronRight -->
      <!-- desde 40em: Action "Siguiente" con ChevronRight e iconPosition="end" -->
    </div>
  </div>
</div>
```

- `.paginator { container-type: inline-size; }`: es el contenedor, y la grilla es `.paginator__bar` (F1, research R6).
- `.paginator__bar { display: grid; grid-template-areas: "previous status next"; grid-template-columns: var(--control-height) minmax(0, 1fr) var(--control-height); align-items: center; column-gap: var(--space-3); }`.
- Desde `40em`: `grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr)`, como en v5.
- `.paginator__status` en su área, centrado, con `min-width: 0`: con la letra grande pasa a dos renglones.
- `@container (max-width: 12.75em)`: `grid-template-areas: "status status" "previous next"`, `grid-template-columns: auto auto`, `justify-content: space-between` y `row-gap: var(--space-2)`. "Página X de Y" va arriba, y las flechas debajo, una en cada borde.
- La caja de la flecha que falta queda vacía y conserva su columna.

## Textos

### Se agregan

| Clave                          | Texto                                                  |
| ------------------------------ | ------------------------------------------------------ |
| `editRecordLabel(date, km)`    | `` `Editar service del ${date} a ${km}` ``             |
| `deleteRecordLabel(date, km)`  | `` `Eliminar service del ${date} a ${km}` ``           |
| `showPassword`                 | Mostrar contraseña                                     |
| `hidePassword`                 | Ocultar contraseña                                     |
| `close`                        | Cerrar                                                 |
| `previousPageLabel`            | Página anterior                                        |
| `nextPageLabel`                | Página siguiente                                       |

`previousPage` ("Anterior"), `nextPage` ("Siguiente"), `accountMenu` ("Menú de la cuenta") y `backToMyVehicles` ("Mis vehículos") siguen.

### Se sacan

`edit` ("Editar"), `show` ("Mostrar"), `hide` ("Ocultar") y `backArrow` ("←"). `delete` ("Eliminar") sigue, porque es el botón de "¿Eliminar este service?".

## Foco

- **Ventanas**: al abrirse, el foco va al primer campo, como en v4. La X es lo primero que se puede enfocar en el documento de la ventana: Shift+Tab desde el primer campo llega a ella, y con el anillo aparece el globo "Cerrar". La X, "Cancelar" y Escape devuelven el foco al botón que abrió la ventana (`returnFocusIds`), también al lápiz de la tarjeta.
- **Confirmaciones**: el foco va a "Cancelar", como en v4. Al cerrarse vuelve al tacho o a "Eliminar vehículo", como hoy.
- **El ojo**: el foco queda en el ojo al tocarlo. Con el teclado, el globo cambia de texto sin cerrarse.
- **El paginador**: al cambiar de página, el foco va a la lista, como en v5. Al cruzar los 640 px con una flecha enfocada (al girar el celular o con el zoom), el botón se vuelve a montar y el foco no queda en él. Se acepta (research R6).
- **El globo**: nunca recibe el foco.

## Accesibilidad

- **Nombres** (FR-004, FR-007):
  - cada `IconButton` y el botón de la cuenta tienen su nombre de RN3 en `aria-label`;
  - el globo tiene `aria-hidden`;
  - todo `Icon` tiene `aria-hidden`, así un botón con texto se anuncia solo con su texto;
  - el nombre de los botones con texto no cambia.
- **Tamaño** (RN3): 48 × 48 px con `any-pointer: coarse` y 44 × 44 con mouse (`--control-height`). El botón de la cuenta mide lo de RN2 de v6.
- **Contraste** (SC-005): todos los colores son de RN1 de v4. Cada ícono da al menos 3 a 1 contra su fondo: azul patente, rojo, tinta y gris sobre blanco o sobre #EDEEF1, blanco sobre azul patente, sobre rojo y sobre tinta, y #5C6370 sobre #DCDDE1 (4,4 a 1, RN5).
- **Alto contraste** (CA23, CL17): research R14.
- **Movimiento** (CL4): el globo usa `var(--duration)`, que con "reducir el movimiento" vale `0ms`.
- **Ancho y letra** (RN6, CL5, CL11, CL15): a 320 px con la letra al 200 %, nada se desplaza de costado, "Página X de Y" va arriba de las flechas, el título de la ventana pasa de renglón antes de la X y el ojo pasa debajo del campo angosto.
- **jest-axe** sin excepciones en los componentes nuevos y en los que cambian.
