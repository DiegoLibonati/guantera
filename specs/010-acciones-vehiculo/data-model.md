# Data Model: Guantera v10 — Barra de acciones del vehículo

**Spec**: [spec.md](./spec.md) · **Plan**: [plan.md](./plan.md) · **Research**: [research.md](./research.md)

## Datos guardados

v10 no cambia ningún dato guardado (Assumptions de la spec, "Datos"):

- sin migraciones, y PostgreSQL queda como en v9 (`0006_kilometraje_actual.sql` es la última);
- sin endpoints nuevos ni cambios en las respuestas: siguen vigentes [contracts/api.md de 009](../009-kilometraje-actual/contracts/api.md) y los de 006 y 002;
- sin cambios en el registro de actividad, las copias ni la libreta.

Las acciones de la barra y del menú llaman a lo mismo que en v9 (FR-005): `addRecord`, `updateMileage`, `fetchLatest` para la libreta, `updatePlate` y `deleteVehicle` del `GuanteraProvider`, con sus mismas respuestas y errores.

## Estado del client

Solo cambia el estado de la interfaz, que no se guarda en ningún lado y se pierde al cambiar de pantalla.

### `useMenuButton` (nuevo, R1)

| Estado | Tipo | Qué es |
| --- | --- | --- |
| `open` | `boolean` | Si el menú está abierto. Arranca en `false` cada vez que se monta la pantalla |
| Paso del historial | Entrada con `state: { confirm: true }` | La pone `useConfirmHistory` al abrir y la quita al cerrar de cualquier forma que no sea Atrás (RN3, CL6) |

Transiciones:

- **cerrado → abierto**: un clic o un toque en el botón, o Enter o Espacio sobre él. El foco va a la primera opción y se agrega el paso.
- **abierto → cerrado, con el foco en el botón**: Escape, o otro clic en el botón. Se quita el paso.
- **abierto → cerrado, sin mover el foco**: Atrás. El paso ya no está.
- **abierto → cerrado, con el foco en lo que sigue**: Tab (CL7). Se quita el paso.
- **abierto → cerrado, y además pasa lo que se tocó**: un toque afuera. Se quita el paso y se repite el toque sobre el control (CL4, escenario 5 de la User Story 2).
- **abierto → cerrado, y después la acción**: elegir una opción, con `chooseItem`. El foco va al botón, se quita el paso y después se abre la ventana o la confirmación (R2).

`useAccountMenu` conserva su estado y su API, ahora sobre `useMenuButton`.

### `VehicleMenu` (nuevo, R3)

| Estado | Tipo | Qué es |
| --- | --- | --- |
| `placement` | `MenuPlacement` = `{ side: "below" \| "above"; shift: number }` | Dónde se abrió el menú. Se calcula con `placeMenu` al abrir, antes de pintar, y no cambia mientras está abierto (CL10). Al cerrar vuelve a `{ side: "below", shift: 0 }` |

`MenuPlacement` va en `src/types/app.ts`, junto a `TooltipPlacement`.

### `VehicleActions` (nuevo, R6 y R7)

No tiene estado propio. Lee dos consultas, que cambian solas al cambiar el ancho:

| Consulta | Constante | Qué decide |
| --- | --- | --- |
| `(min-width: 64rem)` | `DESKTOP_QUERY` (nueva) | El orden y la disposición: una fila o dos (R6) |
| `(min-width: 40rem)` | `WIDE_SCREEN_QUERY` (existe) | Los textos cortos del celular (R7) |

### `VehiclePage` (cambia, R9 y R11)

| Estado | Antes (v9) | En v10 |
| --- | --- | --- |
| `openerRef` | El botón que abrió la confirmación: "Eliminar vehículo" del final o el tacho de un service | "Más acciones" para la confirmación del vehículo (lo pasa `onDeleteVehicle(opener)`), o el tacho de un service, como antes |
| `vehicleDialogOpen` | Se abre con `openVehicleDialog(event)` | Se abre cuando el menú ya quitó su paso (R2). El resto, igual |
| `status` de la libreta | `"idle" \| "building" \| "error"` | Igual. `VehicleActions` recibe `downloading = status === "building"` |

### Tipos que cambian

| Tipo | Archivo | Cambio |
| --- | --- | --- |
| `ActionProps.pendingLabel` | `types/props.ts` | `string` → `React.ReactNode` (R7) |
| `MileageCardProps` | `types/props.ts` | Sin `onUpdate` (R10) |
| `VehicleActionsProps`, `VehicleMenuProps`, `MenuProps` | `types/props.ts` | Nuevos ([contracts/ui.md](./contracts/ui.md)) |
| `UseMenuButton` | `types/hooks.ts` | Nuevo: `open`, `buttonRef`, `panelRef`, `toggle`, `handleKeyDown` y `chooseItem`. `UseAccountMenu` queda igual |
| `MenuPlacement` | `types/app.ts` | Nuevo |
