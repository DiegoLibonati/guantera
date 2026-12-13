# Contrato de interfaz: Guantera v10

**Spec**: [spec.md](../spec.md) · **Plan**: [plan.md](../plan.md) · **Research**: [research.md](../research.md) · **Base**: [contracts/ui.md de 009](../../009-kilometraje-actual/contracts/ui.md) y [contracts/addresses.md de 008](../../008-mantenimiento-tecnico/contracts/addresses.md)

Lo que v10 cambia en la interfaz. El resto sigue como en v9. No cambian la API, las direcciones ni la libreta.

## Pantalla del vehículo

Orden de `VehiclePage`, de arriba hacia abajo (FR-001). Entre bloques, `--section-gap` (24 px y 32 desde 64 rem):

1. `BackLink` ("Mis vehículos").
2. El encabezado: el `<h1>` con la chapa, la cantidad de services y "Último: …", como en v9.
3. `MileageCard`, sin botón.
4. `VehicleActions`, la barra.
5. Si no se pudo descargar la libreta, `AlertMessage` con `downloadError`, como hoy.
6. Con services, `ServiceRecordFilters`.
7. `ScreenAlert` y, si falló guardar o eliminar, `AlertMessage` con `saveError`, como hoy.
8. `PagedList`, con las tarjetas, los estados y el paginador.
9. `<Outlet key={pathname} />` y las dos `ConfirmDialog`, como hoy.

Ya no están `.vehicle-page__actions` ni `.vehicle-page__footer`: no hay nada después de `PagedList` que se vea (FR-002).

## `VehicleActions` (nuevo)

`components/VehicleActions/VehicleActions.tsx` y `.css`. Presenta la barra; no llama a la API.

```ts
interface VehicleActionsProps {
  plate: string;
  hasRecords: boolean;
  downloading: boolean;
  onAddRecord: () => void;
  onUpdateMileage: () => void;
  onDownload: () => void;
  onEditPlate: () => void;
  onDeleteVehicle: (opener: HTMLButtonElement) => void;
}
```

### Botones

| id | Componente | Variante | Ícono | Texto completo | Texto en el celular | Mientras procesa |
| --- | --- | --- | --- | --- | --- | --- |
| `add-record` | `Action` | `primary` | `Plus` | Agregar service | Agregar service | — |
| `update-mileage` | `Action` | `secondary` | `Gauge` | Actualizar kilometraje | Kilometraje (solo con services) | — |
| `download-logbook` | `Action` | `secondary` | `FileDown` | Descargar libreta | Libreta | Preparando libreta… / en el celular, Preparando… |
| `vehicle-menu-button` | `VehicleMenu` | `secondary`, cuadrado | `Ellipsis` | — | — | — |

- **Textos en el celular** (sin `WIDE_SCREEN_QUERY`), solo para los dos de la fila 2:

  ```tsx
  <span aria-hidden="true">Kilometraje</span>
  <span className="visually-hidden">Actualizar kilometraje</span>
  ```

  Igual para "Libreta" y "Preparando…" (este, como `pendingLabel`). El nombre accesible es siempre el texto completo (R7).
- **Sin services**: no hay `add-record` ni `download-logbook`, y `update-mileage` dice "Actualizar kilometraje" en todos los anchos (RN5).

### Orden y disposición (R6, R8)

| Ancho | Con services | Sin services |
| --- | --- | --- |
| Desde 64 rem (`DESKTOP_QUERY`) | `div.vehicle-actions` > `div.vehicle-actions__row`: `add-record`, `update-mileage`, `download-logbook`, `vehicle-menu-button` | `div.vehicle-actions` > `div.vehicle-actions__row`: `update-mileage`, `vehicle-menu-button` |
| Menos de 64 rem | `div.vehicle-actions`, con `div.vehicle-actions__row` (`add-record`, `vehicle-menu-button`) y debajo `div.vehicle-actions__pair` (`update-mileage`, `download-logbook`) | `div.vehicle-actions` > `div.vehicle-actions__row`: `update-mileage`, `vehicle-menu-button` |

- `.vehicle-actions`: grilla, `gap: var(--space-2)`, `--action-padding-inline: var(--full-width-action-padding-inline)`.
- `.vehicle-actions__row`: grilla `minmax(0, 1fr) auto`, `gap: var(--space-2)`. Desde `@media (min-width: 64rem)`: flex, `flex-wrap: wrap`, `justify-content: flex-start`, con cada botón del ancho de su texto.
- `.vehicle-actions__pair`: flex, `flex-wrap: wrap`, `gap: var(--space-2)`; cada botón `flex: 1 1 calc(50% - var(--space-2) / 2)` y `min-width: min(100%, max-content)`: mitad y mitad, o uno debajo del otro si el texto de uno no entra en su mitad.
- "Más acciones" está siempre dentro de `.vehicle-actions__row` y lleva siempre la misma `key`, así React no lo crea otra vez al cruzar los 64 rem (R6).
- El orden del DOM es el orden del foco y del lector (aclaración del 2026-12-12). Ningún `tabindex` positivo ni `order` de CSS.

## `VehicleMenu` (nuevo)

`components/VehicleMenu/VehicleMenu.tsx` y `.css`. El botón "Más acciones" y su menú.

```ts
interface VehicleMenuProps {
  plate: string;
  onEditPlate: () => void;
  onDeleteVehicle: (opener: HTMLButtonElement) => void;
}
```

### Marcado

```tsx
<div className="vehicle-menu">
  <button
    id="vehicle-menu-button"
    type="button"
    className="action action--secondary icon-button vehicle-menu__button"
    aria-label="Más acciones para AB 123 CD"
    aria-haspopup="menu"
    aria-expanded={open}
    aria-controls="vehicle-menu-list"
  >
    <Icon icon={Ellipsis} size="control" />
  </button>
  <Tooltip anchorRef={buttonRef} label="Más acciones" disabled={open} />
  <Menu listId="vehicle-menu-list" labelledBy="vehicle-menu-button" ...>
    <li role="none">
      <button id="vehicle-menu-edit-plate" role="menuitem" tabIndex={-1} className="menu__item">
        <Icon icon={Pencil} size="control" /> Corregir patente
      </button>
    </li>
    <li role="separator" className="menu__separator" />
    <li role="none">
      <button id="vehicle-menu-delete" role="menuitem" tabIndex={-1} className="menu__item menu__item--danger">
        <Icon icon={Trash2} size="control" /> Eliminar vehículo
      </button>
    </li>
  </Menu>
</div>
```

- `.vehicle-menu`: `position: relative` y `flex: none`.
- `.vehicle-menu__button[aria-expanded="true"]`: `background-color: var(--color-secondary-hover)` (aclaración del 2026-12-12).
- La lista se nombra con el botón: el lector anuncia "Más acciones para AB 123 CD, menú" y sus dos opciones. La línea tiene `role="separator"` y no es una opción (RN3).

### Comportamiento

El de `useMenuButton` (R1), igual que el menú de la cuenta (RN3 de v6):

| Acción | Resultado |
| --- | --- |
| Clic, toque, Enter o Espacio en el botón | Abre, con el foco en "Corregir patente" y un paso en el historial |
| Flecha abajo / arriba | Pasa a la otra opción, en ronda |
| Escape | Cierra, quita el paso y pone el foco en el botón |
| Tab | Cierra, quita el paso y el foco sigue al próximo elemento (CL7) |
| Otro clic en el botón | Cierra y quita el paso (CL5) |
| Atrás | Cierra sin salir de la pantalla (CL6) |
| Toque afuera | Cierra, quita el paso y, si se tocó un control (por ejemplo, "Agregar service" o el botón de la cuenta), repite el toque (CL4) |
| "Corregir patente" | `chooseItem(onEditPlate)`: foco al botón, `closeAndRelease()` y después `onEditPlate()` (R2) |
| "Eliminar vehículo" | `chooseItem(() => onDeleteVehicle(button))`: foco al botón, `closeAndRelease()` y después `onDeleteVehicle(button)` (R2) |

### Posición (R3)

- Por defecto, `top: calc(100% + var(--menu-offset))` y `right: 0`.
- Al abrir, con el panel en su lugar de abajo y sin corrimiento, `placeMenu(button.getBoundingClientRect(), panel.getBoundingClientRect(), { width: clientWidth, height: clientHeight }, MENU_VIEWPORT_MARGIN_REM × letra de la raíz)` decide:
  - `side`: con `above`, la clase `menu--above` cambia a `top: auto; bottom: calc(100% + var(--menu-offset))`;
  - `shift`: va como `translate` en px, en el estilo del panel.

## `Menu` (nuevo)

`components/Menu/Menu.tsx` y `.css`. El aspecto de los dos menús (R4).

```ts
interface MenuProps {
  listId: string;
  labelledBy: string;
  open: boolean;
  panelRef: React.RefObject<HTMLDivElement | null>;
  className?: string | undefined;
  side?: "below" | "above" | undefined;
  shift?: number | undefined;
  header?: React.ReactNode;
  onKeyDown: (event: React.KeyboardEvent<HTMLElement>) => void;
  children: React.ReactNode;
}
```

- Dibuja `div.menu` (con `.menu--above` si corresponde y la `className` que reciba), con `hidden` e `inert` mientras está cerrado. Adentro van `header` y la `ul#listId` con `role="menu"`, `aria-labelledby` y `onKeyDown`.
- `Menu.css` tiene lo que hoy está en `AccountMenu.css` para el panel y las opciones, con los nombres nuevos:
  - el panel: `position: absolute`, `z-index: 1`, el ancho, el fondo, el borde, las esquinas, la sombra, la transición y `@starting-style`;
  - `.menu__item`: tinta, 16 px, a todo el ancho, `min-height: var(--control-height)`, `gap: var(--space-2)` y relleno `var(--space-3)`. Toma fondo `--color-secondary-hover` con `:hover` y `:focus-visible`, y el anillo de `[tabindex="-1"]:focus-visible`, como hoy;
  - `.menu__item--danger`: `color: var(--color-danger)`, que pasa a `var(--color-danger-strong)` con `:hover` y `:focus-visible` (aclaración del 2026-12-12);
  - `.menu__separator`: `border-top: 0.0625rem solid var(--color-line)`.

## `AccountMenu` (cambia, sin cambios visibles)

- Usa `useAccountMenu`, que ahora está armado sobre `useMenuButton` (R1).
- Su panel pasa a ser `Menu`, con el email como `header`, `listId="account-menu-list"`, `labelledBy="account-menu-email"` y `className="account-menu__panel"`, la clase con la que lo encuentra `AccountMenu.test.tsx`. Las opciones usan `menu__item`.
- Se mantienen:
  - el botón;
  - `#account-menu-email` y la línea entre el email y la lista, que queda en `AccountMenu.css`;
  - el `<Link replace>` de "Mi perfil";
  - "Cerrar sesión";
  - el anillo de la foto y la flecha.
- Sus tests no cambian.

## `MileageCard` (cambia)

- `MileageCardProps = { mileage: CurrentMileage | null }`.
- Sin el botón `update-mileage` ni el ícono `Pencil`. El `<dl>` y su CSS, como en v9 (RN4).

## `Action` (cambia el tipo)

- `pendingLabel?: React.ReactNode`. El componente no cambia: pone `pendingLabel` en el botón y en la región `aria-live`, como ahora.

## Ventanas y foco (R11)

| Página | Constante | Antes | En v10 |
| --- | --- | --- | --- |
| `EditPlatePage` | `EDIT_PLATE_OPENERS` | `["edit-plate"]` | `["vehicle-menu-button"]` |
| `UpdateMileagePage` | `UPDATE_MILEAGE_OPENERS` | `["update-mileage"]` (en la tarjeta) | `["update-mileage"]` (en la barra) |
| `ServiceRecordFormPage` | `NEW_RECORD_OPENERS` | `["add-record", "empty-add-record"]` | Igual |

Al cancelar la confirmación de eliminar el vehículo, cerrarla con Atrás o fallar sin conexión, el foco va a `openerRef`, que es "Más acciones" (CA8, CL8).

## Textos

### Se agregan

| Clave en `texts.ts` | Texto |
| --- | --- |
| `moreActions` | Más acciones |
| `moreActionsFor(plate)` | Más acciones para ${plate}. Por ejemplo: Más acciones para AB 123 CD |
| `updateMileageShort` | Kilometraje |
| `downloadLogbookShort` | Libreta |
| `buildingShort` | Preparando… |

### Se reusan

`addRecord`, `updateMileage`, `downloadLogbook`, `building`, `editPlate` y `deleteVehicle`, sin cambios.

## Constantes y variables

| Dónde | Nombre | Valor |
| --- | --- | --- |
| `vars.ts` | `DESKTOP_QUERY` (nueva) | `"(min-width: 64rem)"` |
| `vars.ts` | `MENU_VIEWPORT_MARGIN_REM` (nueva) | `1` |
| `global.css` | `--menu-width` (antes `--account-menu-width`) | `15rem` |
| `global.css` | `--menu-offset` (antes `--account-menu-offset`) | `var(--space-1)` |
| `global.css` | `--menu-shadow` (antes `--account-menu-shadow`) | `0 0.5rem 1.5rem rgb(17 20 24 / 12%)` |

No se suman colores ni medidas: todo sale de RN1 y RN4 de v4.

## Accesibilidad

- El orden del DOM de la barra es el que se ve, en cada ancho (R6).
- Los nombres accesibles:
  - "Agregar service", "Actualizar kilometraje" y "Descargar libreta", también en el celular;
  - "Más acciones para AB 123 CD", con su estado (`aria-expanded`);
  - "Preparando libreta…", también en el celular, como nombre y en la región `aria-live`.
- Cada nombre contiene el texto que se ve (WCAG 2.5.3).
- jest-axe sin excepciones en `VehicleActions`, `VehicleMenu` (abierto y cerrado), `Menu`, `AccountMenu` y `VehiclePage`.
- Los controles miden `--control-height` (48 px con `any-pointer: coarse` y 44 con mouse), también las opciones del menú.
