# Contrato: interfaz del client (cambios sobre v8)

**Implementa**: FR-002, FR-003, FR-005–FR-007, FR-009, FR-010 · RN2, RN4–RN7 · CA1–CA7, CA13–CA16 · CL1, CL5–CL7, CL11, CL14–CL16 · **Decisiones**: [research R9–R13](../research.md) · **Datos**: [data-model.md](../data-model.md#estado-del-client) · **Base**: [contracts/ui.md de v7](../../007-iconos/contracts/ui.md), [de v6](../../006-mi-perfil/contracts/ui.md), [de v5](../../005-listas-paginadas/contracts/ui.md) y [de v4](../../004-diseno-busqueda/contracts/ui.md), y [contracts/addresses.md de v8](../../008-mantenimiento-tecnico/contracts/addresses.md)

Sigue vigente todo el contrato de v4 a v8: sistema visual, ventanas, avisos, estados, foco, accesibilidad, la letra al 200 %, el criterio de subrayado, los íconos, las direcciones en inglés y las medidas en rem. Este documento dice solo qué cambia y qué se agrega.

## Sistema visual

Una variable nueva por uso en `client/src/styles/global.css` ([004]). No cambia en los cortes:

| Variable | Valor | Uso |
| --- | --- | --- |
| `--font-size-mileage` | `var(--font-size-lg)` | El valor de la tarjeta de la pantalla del vehículo: 18 px en todos los anchos (RN4, aclaración del 2026-12-09) |

El valor de "Mis vehículos" usa `--font-size-card-data`, que ya existe: 16 px, y 18 desde 64 rem, como la fecha y el costo de la tarjeta de service (RN5).

Los colores son los de RN1 de v4, sin ninguno nuevo:

| Elemento | Variable |
| --- | --- |
| Fondo, borde y esquinas de la tarjeta | `--color-surface`, `--color-line` (1 px, `0.0625rem`) y `--radius-card` (12 px), sin sombra |
| "Kilometraje actual", "Actualizado el …" y "Sin cargar" | `--color-ink-muted` (#5C6370), `--font-size-sm` (14 px) |
| El valor, en las dos tarjetas | `--color-ink` (#111418), `font-weight: 600`, `tabular-nums` |
| "Actualizar kilometraje" | El de `.action--text`, azul patente (#0B3A8E) |

**Subrayado** (criterio de v5, RN4 de v7 y aclaración del 2026-12-09): "Actualizar kilometraje" se subraya siempre y solo debajo del texto, como "Limpiar filtros". Es lo que ya hace `.action--text`; la tarjeta no lo cambia.

## Componentes

### `MileageCard` (nuevo)

`client/src/components/MileageCard/MileageCard.tsx` + `.css`. Props (`MileageCardProps`): `mileage: CurrentMileage | null` y `onUpdate: () => void`.

```html
<div class="mileage-card">
  <dl class="mileage-card__data">
    <dt class="mileage-card__label">Kilometraje actual</dt>
    <dd class="mileage-card__value">52.300 km</dd>
    <dd class="mileage-card__date">Actualizado el 08/12/2026</dd>
  </dl>
  <!-- Action id="update-mileage" variant="text" icon={Pencil} -->
</div>
```

- **Sin kilometraje**: un solo `<dd class="mileage-card__empty">Sin cargar</dd>`, en lugar del valor y la fecha. El botón es el mismo.
- **Valor**: `formatKm(km)`. **Fecha**: `texts.mileageUpdatedOn(formatDate(date))`.
- **Botón**: `Action id="update-mileage" variant="text" icon={Pencil}` "Actualizar kilometraje", que llama a `onUpdate`.
- **Estilos** (los de `.profile-page__card`, research R10):

  | Regla | Valor |
  | --- | --- |
  | `.mileage-card` | `display: grid`, `justify-items: start`, `gap: var(--space-2)`, `padding: var(--space-3)` (`--space-4` desde 40 rem), fondo, borde y esquinas de la tabla de arriba |
  | `.mileage-card__data` | `display: grid`, `gap: var(--space-1)` |
  | `.mileage-card__label`, `__date`, `__empty` | `--font-size-sm`, `--color-ink-muted` |
  | `.mileage-card__value` | `--font-size-mileage`, `font-weight: 600`, `--color-ink` |
  | `.mileage-card__value`, `__date` | `font-variant-numeric: tabular-nums` y `overflow-wrap: normal` (CL11) |

- **Ancho**: es un elemento más de la grilla de `.vehicle-page`, así que ocupa el mismo ancho que las tarjetas de los services (RN4).
- **Sin íconos** junto a la etiqueta, el valor ni la fecha (RN2 de v7). El único es el lápiz del botón.

### `VehicleCard` (cambia)

Entre `Plate` y `.vehicle-card__count`, si `vehicle.currentMileage` no es `null`:

```html
<span class="vehicle-card__mileage">
  <span class="visually-hidden">Kilometraje actual:</span>
  52.300 km
</span>
```

- El texto oculto es `texts.mileageSpokenPrefix`, seguido de un espacio, y el valor es `formatKm(km)`. El lector anuncia "Kilometraje actual: 52.300 km" entre la patente y la cantidad (RN5). Sin la fecha.
- **Estilo**: `--font-size-card-data`, `font-weight: 600`, `tabular-nums`, `--color-ink` y `overflow-wrap: normal`.
- Sin kilometraje, no se dibuja nada, y la cantidad va justo debajo de la chapa, como en v8 (CA13).

### Cambian

| Componente o página | Cambio |
| --- | --- |
| `VehiclePage` | Dibuja `MileageCard` justo después de `.vehicle-page__top`, con `vehicle.currentMileage` y `onUpdate` que limpia el aviso de la pantalla (`clearAlert`) y navega a `${vehiclePath}/mileage${search}` (research R10) |
| `VehicleScreenSkeleton`, `SkeletonList` | Sin cambios: el esqueleto no dibuja las líneas de la cantidad ni los botones, y tampoco la tarjeta |

## Rutas

```text
#/vehicles/:vehicleId/mileage     UpdateMileagePage     (nuevo, ventana)
```

- Ruta hija `mileage` de `/vehicles/:vehicleId`, junto a `edit`, `services/new` y `services/:id/edit`, dentro de `AccountRoute`.
- Hereda `?page` y `?year` de la pantalla: se abre con su `search` y se cierra con `goBack(vehiclePath)`, que lo conserva ([005]).
- **Vehículo inexistente o eliminado** (CL14): `VehicleRoute` muestra "No encontramos lo que buscás.", como con las otras ventanas del vehículo.
- **Al actualizar con la ventana abierta** (CL15): `VehicleRoute` carga el vehículo, dibuja la pantalla y la ventana se monta con el campo completo.
- **Sin dirección vieja**: `legacyAddresses.ts` no cambia. `GuanteraRouter.addresses.test.tsx` suma `"/vehicles/:vehicleId/mileage"` a `RN3_ADDRESSES`, que pasa de 17 direcciones a 18 ([008]).

## Estado

- **`GuanteraProvider`**: suma `updateMileage(km, date)` ([data-model.md](../data-model.md#guanteraprovider)). `vehicle` y `vehicleList` traen `currentMileage` de las respuestas.
- **`NoticeProvider`**: sin cambios. `ToastKey` suma `mileageUpdated`.
- **`VehicleService`** (`services/vehicleService.ts`): suma `updateMileage(vehicleId, km, date)`, `PUT /vehicles/${vehicleId}/mileage` con `{ km, date }`.

## Ventanas

### "Actualizar kilometraje" (`UpdateMileagePage`, FR-003, FR-007, RN2)

`client/src/pages/UpdateMileagePage/UpdateMileagePage.tsx` + `.css`, armada como `EditPlatePage`. Es la octava ventana con la X de v7.

- **`Window`**: título "Actualizar kilometraje", `initialFocusRef` en el campo, `returnFocusIds={["update-mileage"]}`, `onClose` que no hace nada mientras guarda y `pending` (CL2 de v7). A pantalla completa en el celular y centrada desde 40 rem; tocar el fondo no la cierra (FR-005 de v4).
- **Campo**: `TextField id="update-mileage-km"`, label "Kilometraje actual", pista "Lo que marca hoy el tablero.", `suffix="km"` (`texts.kmSuffix`), `inputMode="numeric"`, `autoComplete="off"`. Arranca con `groupThousands(vehicle.currentMileage.km)` ("52.300") o vacío (CA3).
- **Botones** (`window__actions`, en el orden de las demás ventanas): `Action id="update-mileage-save" variant="primary" type="submit"` "Guardar", con `pendingLabel` "Guardando…"; `Action id="update-mileage-cancel" variant="secondary"` "Cancelar", con `ariaDisabled` mientras guarda.
- **Al guardar**:
  1. `parseKm(km)`. Con error, el mensaje de `texts[error]` debajo del campo, en lugar de la pista, y el foco en el campo; no se manda nada (CA4, CL5).
  2. `updateMileage(valor, getToday())`:

     | Resultado | Qué se ve |
     | --- | --- |
     | `ok` | `goBack(vehiclePath)`, `showToast("mileageUpdated")` y el foco en "Actualizar kilometraje". La tarjeta ya muestra el valor y "Actualizado el" con la fecha de hoy (CA2, CA5, CA6) |
     | `vehicleNotFound` | `showAlert("vehicleDeletedElsewhere", "/vehicles")` y `navigate("/vehicles", { replace: true })` (RN7) |
     | `network` | `saveError` al lado de los botones (`window__alert`, `role="alert"`). La ventana sigue abierta con el número escrito (CL7) |
     | `sessionClosed` | El provider ya cerró la sesión: "Iniciá sesión" con "Tu sesión se cerró…" |
     | Otro error, por ejemplo `400 invalidPayload` si el reloj del dispositivo está adelantado más de un día | Lo mismo que `network`: `saveError`, sin textos nuevos (el provider convierte en `network` los códigos que no conoce) |

- **Cerrar sin guardar** (CL16): "Cancelar", la X, Escape y Atrás, sin confirmación, como las demás.

## Libreta

`buildLogbookContent` recibe `Pick<Vehicle, "plate" | "records" | "currentMileage">` y arma `cover.mileage` con `texts.coverMileage(formatKm(km), formatDate(date))`, o `null`. `logbookPdfService.drawCover` la dibuja debajo de la patente. El detalle de posiciones y letras está en el [contrato de la libreta](../../001-libreta-services/contracts/libreta-pdf.md#portada-hoja-1-ca14), que este plan actualiza (research R12).

## Textos

### Se agregan

En `client/src/constants/texts.ts`, tal cual la tabla "Textos de la interfaz" de la spec:

| Clave | Texto | Dónde |
| --- | --- | --- |
| `currentMileageLabel` | Kilometraje actual | Etiqueta de la tarjeta y del campo |
| `mileageNotSet` | Sin cargar | La tarjeta, sin kilometraje |
| `updateMileage` | Actualizar kilometraje | El botón de la tarjeta y el título de la ventana |
| `mileageHint` | Lo que marca hoy el tablero. | La pista del campo |
| `mileageUpdated` | Kilometraje actualizado. | El aviso al guardar |
| `mileageSpokenPrefix` | Kilometraje actual: | Solo para el lector de pantalla, en la tarjeta de "Mis vehículos" |
| `mileageUpdatedOn(date)` | Actualizado el `${date}` | La fecha de la tarjeta. Ejemplo: Actualizado el 08/12/2026 |
| `coverMileage(km, date)` | Kilometraje actual: `${km}`, al `${date}` | La portada de la libreta. Ejemplo: Kilometraje actual: 52.300 km, al 08/12/2026 |

### Se reusan

`kmSuffix` (km), `kmRequired`, `kmInvalid`, `kmTooHigh`, `save`, `cancel`, `saving`, `saveError`, `vehicleDeletedElsewhere`, `notFound` y `close` (la X).

### Se sacan

Ninguno.

## Foco

| Momento | El foco va a |
| --- | --- |
| Se abre "Actualizar kilometraje" | El campo "Kilometraje actual" (CA7) |
| Error del campo al guardar | El campo |
| Se guarda o se cierra la ventana | "Actualizar kilometraje" de la tarjeta (CA2) |
| Se abre la pantalla del vehículo | El `<h1>` de la patente, como en v4 (salvo con la ventana abierta) |

## Accesibilidad

- **Tarjeta del vehículo**: el `<dl>` hace que el lector lea "Kilometraje actual", el valor y "Actualizado el …", en ese orden, y después el botón (RN4).
- **Tarjeta de "Mis vehículos"**: el nombre accesible del enlace pasa a ser "AB 123 CD Kilometraje actual: 52.300 km 3 services Último: …" (RN5).
- **Ventana**: el campo tiene su `<label>`, y la pista o el error en `aria-describedby`, como los demás `TextField`. "km" lleva `aria-hidden` (v4).
- **Contraste**: los colores son los de RN1 de v4, que ya cumplen 4,5 a 1 en texto y 3 a 1 en el borde de la tarjeta.
- **jest-axe** sin excepciones en `MileageCard` con y sin kilometraje, `VehicleCard` con y sin kilometraje, `UpdateMileagePage` con y sin error y `VehiclePage` con la tarjeta.
- **Lo que jsdom no ve** (research R15): a 320 px con la letra al 200 %, la tarjeta y el botón pasan de renglón sin desplazarse de costado, y "2.000.000 km" y "Actualizado el 08/12/2026" no se parten dentro de un número (CL11). Se mide en Chrome con `<iframe>` del mismo origen ([005]).
