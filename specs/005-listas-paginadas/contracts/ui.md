# Contrato: interfaz del client (cambios sobre v4)

**Implementa**: FR-001–FR-004, FR-006, FR-007, FR-009–FR-013 · RN1, RN4–RN7 · CA1–CA19 · CL1–CL3, CL6–CL10, CL12–CL17 · **Decisiones**: [research R6–R11, R14](../research.md) · **Datos**: [data-model.md](../data-model.md#estado-del-client) · **Base**: [contracts/ui.md de v4](../../004-diseno-busqueda/contracts/ui.md)

Sigue vigente todo el contrato de v4: sistema visual, rutas, ventanas, confirmaciones, avisos, estados, foco y accesibilidad. Este documento dice solo qué cambia y qué se agrega.

## Sistema visual

Dos variables nuevas por uso en `client/src/styles/global.css` (research R8). No cambian en los cortes:

| Variable              | Valor            | Uso                                                      |
| --------------------- | ---------------- | -------------------------------------------------------- |
| `--paginator-gap`     | `var(--space-4)` | De la lista al paginador: 24 px (RN1)                    |
| `--paginator-row-gap` | `var(--space-2)` | Entre las dos filas del paginador en el celular: 8 px    |

La distancia del paginador a la línea del final de la pantalla sigue siendo `--footer-gap` (RN4 de v4).

"Editar" de cada service (`.service-record-item__actions > .action--text`) y "Corregir patente" (`.vehicle-page__footer > .action--text`) van con `text-decoration: none` y se subrayan con `:hover`, como "← Mis vehículos" (`BackLink`) y "Cerrar sesión" (`AppHeader`). El color al pasar el mouse y el anillo de foco siguen los de `.action--text` (aclaración del 2026-12-02).

Criterio para todas las pantallas, también las nuevas (aclaración del 2026-12-02):

- **Solo con `:hover`**: el encabezado, `BackLink` y un `.action--text` en una fila de acciones junto a otro botón. Lo pone el `.css` del contenedor (`text-decoration: none`, y `underline` con `:hover`), sin cambiar `Action`.
- **Siempre**: un enlace (`a`, subrayado en `global.css`) o un `.action--text` entre los textos y los campos de un formulario: los enlaces de iniciar sesión, crear cuenta, recuperar la contraseña y confirmar el email, y "Mostrar" de `PasswordField`.
- `.action--dangerText` sigue sin subrayado, como en v4.

### Letra al 200 % en un celular de 320 px (aclaración del 2026-12-02, research R17)

Con la letra normal, en todos los anchos, nada cambia. Una variable nueva por uso, que sí cambia en el corte de 40em:

| Variable                              | Valor                                   | Uso                                                                                              |
| ------------------------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `--full-width-action-padding-inline` | `var(--space-2)`; desde 40em, `var(--space-4)` | Relleno a los costados de los botones que ocupan todo el ancho en el celular: 8 px; desde 40em, el de siempre |

- **Encabezado** (`AppHeader.css`): en el celular la barra pasa de renglón (`flex-wrap: wrap`, sin espacio entre filas) con 8 px de relleno arriba y abajo, y la sesión va a la derecha (`margin-inline-start: auto`). Desde 40em, una sola fila, como en v4, con el email que se acorta con "…".
- **Botones que ocupan todo el ancho en el celular**: sus contenedores (`.my-vehicles-page__header`, `.vehicle-page__actions`, `.window__actions`, `.confirm-dialog__actions` y `.auth-card`) cambian `--action-padding-inline` por `--full-width-action-padding-inline`. El relleno izquierdo de un botón con ícono es el menor entre `--space-3` y `--action-padding-inline` menos `--space-1`: con la letra normal da los mismos 16 px de v4 en los botones comunes, y en los de todo el ancho la misma diferencia de 4 px entre los dos lados, así el ícono y el texto quedan donde estaban.
- **Campos angostos para su letra**: `.text-field__control`, `.password-field__control`, `.work-done-field`, `.service-record-filters__fields` y `.state-card` son contenedores (`container-type: inline-size`). Con `@container (max-width: 10em)`, que mide el ancho en la letra del campo y con la letra normal no se cumple en ningún ancho (el campo más angosto, el de la ventana en la computadora, mide unos 13em):
  - el relleno a los costados baja a `--space-2`; con prefijo ("$") el izquierdo es `--space-4`, con sufijo ("km") el derecho es `--space-5`, y el prefijo, el sufijo y los íconos quedan a `--space-2` del borde;
  - "Mostrar" deja de estar encima del campo de la contraseña y pasa debajo, a la derecha (`position: static` con `margin-inline-start: auto`);
  - en `StateCard` (contenedor también), el botón de la tarjeta usa `--full-width-action-padding-inline`;
  - los campos de un renglón y el filtro por año llevan `text-overflow: ellipsis` (también el texto de ejemplo de la búsqueda): lo que no entra termina en "…" mientras el campo no tiene el foco.
- **Títulos y botones** (`h1` y `.action`): `hyphens: auto` (y `-webkit-hyphens` para Safari), con `lang="es-AR"` en `index.html`: una palabra que no entra en su lugar se parte en sílabas, con guion. `overflow-wrap: anywhere` sigue como último recurso. Los párrafos no lo llevan.
- **Tarjeta de un vehículo** (`VehicleCard.css`): el enlace pasa de renglón; los datos ocupan el lugar que les sobra (`flex: 1 1 0`) y nunca menos que su palabra más ancha, y la cantidad y el último service no se parten dentro de una palabra (`overflow-wrap: normal`). Si no entran al lado de la flecha, la flecha baja a otro renglón, a la derecha.
- **Tarjeta de un service** (`ServiceRecordItem.css`): los datos pasan de renglón. La fecha no se parte (`overflow-wrap: normal`) y el costo va a la derecha (`margin-inline-start: auto`); si no entran juntos, el costo baja debajo de la fecha. El kilometraje y "Qué se hizo" ocupan cada uno su renglón, como en v4.

## Componentes

### `Paginator`

`components/Paginator/` (nuevo). Props: `page`, `pageCount`, `busy`, `onPrevious` y `onNext`.

- **Con `pageCount` 1, no dibuja nada** (FR-003, CL1–CL3).
- **"Anterior"** (`id="paginator-previous"`) y **"Siguiente"** (`id="paginator-next"`): `Action variant="secondary"`, sin ícono. "Anterior" no está en la página 1, y "Siguiente" no está en la última (RN1). Con `busy`, los dos llevan `ariaDisabled`: no responden y solo cambia el cursor, sin cambiar de color ni de texto (RN7).
- **Texto**: `texts.pageStatus(groupThousands(page), groupThousands(pageCount))` en un `<p class="paginator__status" aria-live="polite" aria-atomic="true">`. Va en 14 px (`--font-size-sm`), con `--color-ink-muted` y `tabular-nums` (RN1).
- **Disposición** (research R8):
  - **Celular**: `display: flex` con `flex-wrap: wrap` y `--paginator-row-gap` entre filas. El texto, primero (`order: -1`), con todo el ancho y centrado. Debajo, "Anterior" a la izquierda y "Siguiente" a la derecha (`margin-inline-start: auto`), cada uno con el ancho de su texto. Si no entran juntos, como con la letra al 200 %, "Siguiente" baja a una fila más, también a la derecha (aclaración del 2026-12-02).
  - **Desde 40em**: grilla con una fila `"previous status next"`, columnas `1fr auto 1fr`. Los botones quedan en los bordes de la columna de contenido.
  - **Siempre**: un botón que no está deja su celda vacía, que no ocupa lugar (`:empty` con `display: none`), y el otro no cambia de lado. Los botones tienen `max-width: 100%`, así su texto pasa a dos renglones solo si no entra en el ancho de la pantalla, y nada se desplaza de costado (CL12).

### `PagedList`

`components/PagedList/` (nuevo). Es lo que comparten las dos listas (FR-004). Props: `page`, `pageCount`, `busy`, `onPageChange(page)`, `contentRef` (opcional, para que la pantalla pase el foco a `paged-list__content` desde Reintentar) y `children`, que es lo que va en lugar de la lista: las tarjetas, las tarjetas grises, "No se pudo cargar.", "Sin resultados" o el estado vacío.

```html
<div class="paged-list">                                  <!-- columna con gap: var(--paginator-gap) -->
  <div class="paged-list__content" tabindex="-1" aria-busy="…">…children…</div>
  <Paginator … />
</div>
```

- `paged-list__content` no se desmonta al cambiar lo de adentro, así el foco no se pierde.
- Al tocar "Anterior" o "Siguiente", si `busy` es falso, `PagedList`:
  1. Lleva la pantalla arriba de todo con `window.scrollTo({ top: 0, left: 0, behavior: "instant" })`, sin animación, aunque el principio de `paged-list__content` ya esté a la vista (RN7, cambio del 2026-12-02).
  2. Le pasa el foco con `focus({ preventScroll: true })`. Con Tab se sigue por la primera tarjeta de la página nueva (CA19).
  3. Llama a `onPageChange(page − 1)` o `onPageChange(page + 1)`.
- `aria-busy="true"` mientras `busy`.

### Cambian

| Componente             | Cambio                                                                                                                                                                                                                  |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ServiceRecordFilters` | `years` pasa a `number[]` (cada opción, `String(year)`). `shown` y `total` reciben `matchCount` y `recordCount`. La búsqueda suma `maxLength={SEARCH_QUERY_MAX_CHARS}` (research R3). El resto, como en v4              |
| `TextField`            | `inputMode` admite también `"email"`, y `type` queda solo en `"text"`, porque ningún campo usa ya `"email"` (research R14)                                                                                               |
| `SkeletonList`         | Sin cambios: las mismas 3 tarjetas grises con la forma de cada lista, ahora también dentro de `PagedList` (Assumptions de la spec)                                                                                       |

### Se borran

- `helpers/filterServiceRecords.ts`: lo reemplaza `helpers/searchTerms.ts` (`searchTerms.normalizeSearchText` y `searchTerms.toSearchTerms`), porque filtra el server ([data-model.md](../data-model.md#búsqueda-de-lo-escrito-a-las-palabras)).
- `sortServiceRecords.sortServiceRecordsForList`: ordena el server. Queda `sortServiceRecordsForLogbook`.

## Rutas

Las rutas no cambian, pero la página va en la dirección (cambio del 2026-12-02, RN4, research R6): `#/?pagina=2` en "Mis vehículos" y `#/vehiculos/42?pagina=3&anio=2019` en un vehículo. La página 1 sin año no agrega nada, y el texto de la búsqueda nunca va (FR-015). Cambiar de página, elegir un año o buscar reemplaza la dirección (`replace`) sin tocar el historial, así que Atrás sale de la pantalla como en v4 (CL8). Abrir y cerrar ventanas no vuelve a montar la pantalla de abajo, y la página no cambia (FR-009).

- **`listAddress`** (helper): `readListView(search)` devuelve `{ page, year }` (`ListView`), con la página 1 o sin año si el valor no entra en los límites del server (página 1..999.999, año 1900..9999); `toListSearch(view)` la escribe (`""`, `?pagina=2`, `?anio=2019` o `?pagina=3&anio=2019`).
- **`useListAddress({ path, shown, onAddressChange })`** (hook): devuelve `{ address, ask }`. `ask(view)` reemplaza la dirección con esa vista. Cuando cambia `shown` (la vista que se ve, armada desde la respuesta), corrige la dirección si es otra (RN6, CL10), pero solo en `path` y sin `state.confirm`: con una ventana o una confirmación abierta espera a que se cierre. Si la dirección cambia por otra cosa que `ask` o la corrección (Atrás, Adelante o editarla), llama a `onAddressChange(view)`. Al montarse no la llama: la vista inicial la pide la ruta.
- **Ventanas**: `navigate` a una ventana suma el `search` de la pantalla (`/vehiculos/42/services/nuevo?pagina=2`, `/vehiculos/nuevo?pagina=2`, `/eliminar-cuenta?pagina=2`), y `goBack(fallback)` va a `fallback` con el `search` de la ventana cuando no hay historial.
- **`VehicleRoute`**: `openVehicle(vehicleId, readListView(search))` trae la página y el año de la dirección (`services/search`) y vuelve a correr si cambian, sin pedir nada cuando el vehículo ya está abierto. La patente conocida para el esqueleto sale de `vehicleList.vehicles`: después de actualizar, puede no estar si el vehículo es de la página 2, y el esqueleto va sin patente, como en v4 (CL23 de v4).
- **`AccountRoute`**: sin cambios. Lee el `Me` nuevo.

## Estado

- **`GuanteraProvider`**: los campos y funciones de [data-model.md](../data-model.md#guanteraprovider). `vehicles` pasa a `vehicleList`. `vehicle` pasa a ser `VehicleRecordsPage`. Suma `recordsQuery`, `recordsStatus`, `showVehiclesPage`, `changeRecordsPage`, `searchRecords`, `retryRecords` y `getRecord`. Desde el 2026-12-02, `enterMyVehicles(page = 1)`, `openVehicle(vehicleId, view?)` y `showRecords(view)` para la vista de la dirección.
- **Solo la respuesta más nueva cambia la pantalla** (research R6).
- **`NoticeProvider`**: sin cambios. Cambiar de página llama a `clearAlert` en las dos pantallas (CL14).

## Pantallas

### "Mis vehículos" (`MyVehiclesPage`, FR-001)

De arriba abajo, como en v4, con la lista dentro de `PagedList`:

1. `<h1>` "Mis vehículos" y "Agregar vehículo".
   - El botón aparece si `vehicleCount` es mayor que 0, y no se va al cambiar de página.
   - La primera vez que se entra, mientras carga, no aparece, como en v4.
   - Con `vehicleCount` en 20, muestra `vehicleLimitReached` en lugar de abrir la ventana (RN1 de v3).
2. `ScreenAlert`.
3. `PagedList` con `vehicleList.page`, `vehicleList.pageCount`, `busy` mientras carga una página y, adentro, según el estado:
   - tarjetas grises (`SkeletonList variant="vehicle"`);
   - "No se pudo cargar." con Reintentar (`my-vehicles-retry`), que vuelve a pedir la página que falló (RN7);
   - "Sin vehículos";
   - los `VehicleCard` de la página.
4. Separador y "Eliminar cuenta".
5. `<Outlet key={pathname} />`.

Al entrar, la página de la dirección: `enterMyVehicles(page)`, leída una vez al montarse (RN4). Con `useListAddress` en `/`: la vista que se ve es `{ page: vehicleList.page, year: null }` desde que llegó la primera lista, y si la dirección cambia desde afuera, `clearAlert` y `showVehiclesPage(page)`. Al tocar "Anterior" o "Siguiente", `clearAlert`, `ask({ page, year: null })`, `showVehiclesPage(page)` y las tarjetas grises solo en la lista: el título, el botón y el paginador quedan como estaban hasta que llega la página (RN7). Si falla, el paginador sigue mostrando la última página que se vio, y sus botones vuelven a responder.

### Pantalla del vehículo (`VehiclePage`, FR-002)

De arriba abajo, como en v4, con la lista dentro de `PagedList`:

1. "← Mis vehículos".
2. `<h1>` con la patente; debajo, `formatRecordCount(vehicle.recordCount)` y `formatLastRecord(vehicle.lastRecord)` (FR-007).
3. "Agregar service" y "Descargar libreta", si `recordCount` es mayor que 0.
4. `ServiceRecordFilters`, con `vehicle.years`. El contador y "Limpiar filtros" aparecen si hay búsqueda en `recordsQuery` o año en `vehicle.year`, y `matchCount` es mayor que 0 (como en v4, con lo que muestra la pantalla).
5. `ScreenAlert` y `saveError`.
6. `PagedList` con `vehicle.page`, `vehicle.pageCount` y `busy` si `recordsStatus` es `loading`. Adentro, según el estado:
   - `loading`: `SkeletonList variant="service"`;
   - `error`: "No se pudo cargar." con Reintentar (`records-retry`, `retryRecords`);
   - `ready` sin services: "Sin services" con "Agregar service" (v4);
   - `ready` con búsqueda o año y `matchCount` 0: "Sin resultados" con "Limpiar filtros" (v4);
   - `ready`: los `ServiceRecordItem` de `vehicle.records`, en el orden en que llegan.
7. Separador, "Corregir patente" y "Eliminar vehículo". La confirmación usa `formatDeleteVehicleText(vehicle.recordCount)` (FR-007).
8. `<Outlet key={pathname} />` y las dos `ConfirmDialog`.

Mientras `recordsStatus` es `loading`, todo lo que no está dentro de `PagedList` queda como estaba: la cantidad de services, el último service, los botones, la búsqueda, el filtro, el contador y el paginador (RN7).

**Búsqueda y filtro** (research R10):

- `query` y `year` (texto del `<select>`) son estado de `VehiclePage`, como en v4.
- **Escribir**: cambia `query` y, 300 ms después de la última letra, si las palabras (`searchTerms.toSearchTerms`) son distintas de las de la última búsqueda que pidió la pantalla, llama a `searchRecords(query, año)`. Elegir un año y "Limpiar filtros" también actualizan esas palabras. No mueve el foco ni la pantalla.
- **Elegir un año**: cancela la pausa y llama enseguida.
- **"Limpiar filtros"**: vacía los dos, cancela la pausa, llama enseguida y pasa el foco a la búsqueda.
- **Cuando llega una página**: el `<select>` toma `vehicle.year` (`""` si es `null`), así vuelve solo a "Todos los años" si el año se quedó sin services (CL10, CL16).
- **"Anterior" y "Siguiente"**: llaman a `changeRecordsPage`, que usa la búsqueda y el año de lo que se ve. No cancelan una pausa pendiente: si se escribió, al terminar la pausa se pide la página 1 de la búsqueda nueva.
- **La dirección** (cambio del 2026-12-02): `useListAddress` en `/vehiculos/:vehicleId`. La vista que se ve es `{ page: vehicle.page, year: vehicle.year }`, o la página 1 con ese año si hay búsqueda en `recordsQuery`, porque el texto nunca va en la dirección (FR-015). Buscar, elegir un año y "Limpiar filtros" llaman a `ask({ page: 1, year })`; "Anterior" y "Siguiente", a `ask({ page, year: vehicle.year })`, o la página 1 si hay búsqueda. Si la dirección cambia desde afuera, cancela la pausa, `clearAlert`, vacía la búsqueda, toma el año de la dirección y llama a `showRecords({ page, query: "", year })`.

**Si el vehículo ya no está** (`vehicleNotFound` al cambiar de página, buscar, elegir un año o reintentar): `showAlert("vehicleDeletedElsewhere", "/")` y `navigate("/", { replace: true })`, como en v4 (CL9).

**Descargar libreta**: sin cambios (FR-008). Sigue usando `fetchLatest`, que trae todos los services, sin importar la página, la búsqueda ni el año.

## Ventanas

- **Agregar service, Editar service y eliminar un service**: el botón sigue con "Guardando…" o "Eliminando…" hasta que la función del contexto devuelve, que es cuando ya llegó la página al día (research R7). Recién entonces se cierra, y aparece el aviso. La lista no pasa por las tarjetas grises (CL17). Sin conexión, en el cambio o en la página: `saveError` como en v4, y ningún aviso.
- **Editar service fuera de la página** (research R11, CL13): si `vehicle.records` no tiene el service de `:id`, la ventana llama a `getRecord(id)`.

  | Resultado de `getRecord` | Qué se ve                                                                                                   |
  | ------------------------ | ----------------------------------------------------------------------------------------------------------- |
  | Mientras espera          | La ventana no se abre; se ve la pantalla del vehículo                                                       |
  | El service               | La ventana con sus datos, con el foco en Fecha, como en v4                                                  |
  | `serviceNotFound`        | La ventana con "Página no encontrada" (v4)                                                                  |
  | `vehicleNotFound`        | "Mis vehículos" con `vehicleDeletedElsewhere`                                                               |
  | Sin conexión             | La ventana con `StateCard` "No se pudo cargar.", "Revisá tu conexión." y Reintentar (`record-retry`)        |
  | Reintentar               | La ventana sigue abierta; el botón pasa a "Cargando…" con `aria-disabled` hasta que llega el service        |

- **Corregir patente, Agregar vehículo, Eliminar tu cuenta**: sin cambios, salvo que "Agregar vehículo" sabe que se llegó al máximo por `vehicleList.vehicleCount` y no por los vehículos de la página (Assumptions de la spec). Al cerrarlas, la página sigue igual (RN4).

## Textos

### Se agregan

En `client/src/constants/texts.ts`, copiados de la spec:

| Clave        | Texto                                                        |
| ------------ | ------------------------------------------------------------ |
| `previousPage` | `Anterior`                                                 |
| `nextPage`   | `Siguiente`                                                  |
| `pageStatus` | `(page, pageCount) => \`Página ${page} de ${pageCount}\``    |

Se reusan sin cambios `loading` ("Cargando…"), `loadErrorTitle` ("No se pudo cargar."), `loadErrorText` ("Revisá tu conexión."), `retry` ("Reintentar") y los de v4 para los avisos y "No se pudo guardar.".

### Cambian y se sacan

Ninguno.

## Campo Email (research R14)

En `LoginPage`, `SignupPage` y `RecoverPasswordPage`, el `TextField` del Email pasa de `type="email"` a:

```text
type="text" inputMode="email" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false}
```

La validación, los mensajes y el orden de los campos no cambian. jest-axe corre en las tres pantallas sin excepciones.

## Foco

Siguen las reglas de v4, más:

| Situación                                  | Foco                                                                                       |
| ------------------------------------------ | ------------------------------------------------------------------------------------------ |
| "Anterior" o "Siguiente"                   | `paged-list__content` de esa pantalla, apenas se toca, sin esperar la página (RN7)          |
| Buscar o elegir un año                     | Se queda donde estaba (en la búsqueda o en el filtro)                                      |
| "Limpiar filtros"                          | La búsqueda (v4)                                                                           |
| "Reintentar" de la lista                   | `paged-list__content`, porque el botón desaparece                                          |
| Se cierra una ventana o confirmación       | Como en v4: el botón que la abrió o, si ya no está en la página, el `<h1>`                  |
| Ventana de editar abierta después de pedir el service | Fecha, como en v4                                                               |

## Accesibilidad

- **Lector de pantalla**:
  - "Página X de Y" se anuncia cuando llega una página nueva (región `polite` de `Paginator`, CA19). También cuando cambia por una búsqueda.
  - "Cargando…" lo anuncia `SkeletonList` (`role="status"`), y el contador, su `role="status"` de v4.
- **Teclado**: "Anterior" y "Siguiente" son botones de la secuencia normal, después de la lista y antes de la línea del final.
- **Medidas**:
  - Botones de `--control-height`: 48 px con pantalla táctil y 44 con mouse.
  - A 320 px, el paginador va en dos filas sin desplazarse de costado (CA18). Con la letra al 200 %, "Siguiente" baja a una fila más, a la derecha, y el texto de los botones no se parte (CL12, SC-005).
- **Contraste**: "Página X de Y" usa `--color-ink-muted` sobre `--color-paper`, que ya cumple 4,5:1 en v4.
- **jest-axe**: en `Paginator`, `PagedList` (con cada estado adentro), las dos pantallas en las páginas 1, del medio y última, la ventana de editar en sus cinco estados y las tres pantallas con el Email nuevo.
