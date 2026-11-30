# Contrato: interfaz (cambios sobre v2)

**Implementa**: FR-001–FR-012, FR-014, FR-015, FR-017 · User Stories 1–6 · CL1–CL22 · **Decisiones**: [research R9–R12](../research.md) · **Base**: [contracts/ui.md de v2](../../002-cuentas-sincronizacion/contracts/ui.md) y [de v1](../../001-libreta-services/contracts/ui.md)

Sigue vigente todo lo de los contratos de v1 y v2: las pantallas de cuenta (L1–L8), el formulario de service, la confirmación, la lista de services, la libreta, los botones con espera y las tablas de accesibilidad. Este documento dice solo qué cambia y qué se agrega. Las llamadas a la API están en [contracts/api.md](./api.md).

## Textos

Todos en `client/src/constants/texts.ts`, copiados tal cual de "Textos de la interfaz" de la spec (FR-017). El test de textos de v2 se amplía con esta tabla.

### Se agregan

| Clave                     | Texto                                                    | Origen               |
| ------------------------- | -------------------------------------------------------- | -------------------- |
| `myVehiclesTitle`         | Mis vehículos                                            | RN3                  |
| `addVehicle`              | Agregar vehículo (botón de "Mis vehículos" y título)     | FR-002               |
| `noVehicles`              | Todavía no agregaste ningún vehículo.                    | RN3, CA2, CL7        |
| `vehicleLimitReached`     | Llegaste al máximo de 20 vehículos.                      | RN1, CA11, CL3, CL10 |
| `plateTaken`              | Ya tenés un vehículo con esa patente.                    | RN2, CA9, CA10       |
| `backToMyVehicles`        | Volver a Mis vehículos                                   | FR-005, CL8          |
| `vehicleItem(plate, count)` | `[patente] · [cantidad]`, con `count` ya armado        | RN3                  |
| `vehicleRecordCount(n)`   | `[n] services`, con `n` ya formateado (`5`, `1.000`)     | RN3, CL11            |
| `vehicleOneRecord`        | 1 service                                                | RN3                  |
| `vehicleNoRecords`        | Sin services                                             | RN3                  |

El helper `client/src/helpers/formatVehicleItem.ts` elige entre los tres textos de cantidad y formatea con `groupThousands`:

| `recordCount` | Texto                       |
| ------------- | --------------------------- |
| 0             | `123 ABC · Sin services`    |
| 1             | `A 123 BCD · 1 service`     |
| 5             | `AB 123 CD · 5 services`    |
| 1000          | `AB 123 CD · 1.000 services` |

El separador es " · " (espacio, U+00B7, espacio), como en la spec.

### Cambian

| Clave                   | Texto nuevo                                                                                                                                                       | Origen |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| `deleteAccountQuestion` | ¿Eliminar tu cuenta? Se borran tu email, tus vehículos y todos sus services. No se puede deshacer. Si querés una copia, descargá la libreta de cada vehículo antes. | FR-010 |

### Se sacan

- `plateTitle` ("Ingresá la patente de tu vehículo"): la pantalla de la patente se reemplaza por Agregar vehículo.
- `goHome` ("Ir al inicio"): lo reemplaza `backToMyVehicles`.

Siguen sin cambios, y se usan en las pantallas nuevas: `plateLabel`, `plateInvalid`, `save`, `cancel`, `saving`, `loading`, `loadError`, `retry`, `saveError`, `notFound`, `vehicleDeletedElsewhere`, `emptyList`, `signedInAs` y los botones de la pantalla del vehículo.

## Rutas

Siguen con `HashRouter` y en español (research R9).

| Ruta                                         | Acceso                                 | Pantalla                                                                                  |
| -------------------------------------------- | -------------------------------------- | ----------------------------------------------------------------------------------------- |
| `#/`                                         | Con sesión (`AccountRoute`)            | **Mis vehículos** (`MyVehiclesPage`). Reemplaza a P1 y P2 de v2                           |
| `#/vehiculos/nuevo`                          | Con sesión                             | **Agregar vehículo** (`AddVehiclePage`). Reemplaza a P1                                    |
| `#/vehiculos/:vehicleId`                     | Con sesión (`VehicleRoute`)            | **Pantalla del vehículo** (`VehiclePage`, antes `HomePage`, P2)                           |
| `#/vehiculos/:vehicleId/services/nuevo`      | Con sesión (`VehicleRoute`)            | P3 para cargar                                                                            |
| `#/vehiculos/:vehicleId/services/:id/editar` | Con sesión (`VehicleRoute`)            | P3 para editar. Si el service no está en el vehículo → L8                                 |
| `#/vehiculos/:vehicleId/patente/corregir`    | Con sesión (`VehicleRoute`)            | P4                                                                                        |
| `#/eliminar-cuenta`                          | Con sesión                             | L7, sin cambios de ruta                                                                   |
| L1–L6                                        | Como en v2                             | Sin cambios. Después de entrar siguen yendo a `#/` (FR-001)                               |
| cualquier otra                               | —                                      | Con sesión, a `#/`. Sin sesión, a `#/iniciar-sesion`. Incluye `#/services/nuevo` y `#/patente/corregir` de v2 |

- **`AccountRoute`**: como en v2. Sin sesión, a Iniciá sesión. Después de iniciar sesión se va a `#/`, aunque se hubiera abierto la dirección de un vehículo (CL20). Lo único nuevo: con sesión, en cualquier ruta que no sea `#/`, llama a `discardFreshList()` (ver Estado y pedidos).
- **`VehicleRoute`**: es la ruta padre de `#/vehiculos/:vehicleId` y sus hijas. Lee `:vehicleId`:
  - si no es un entero de 1 a 2^53 − 1 (`parseRouteId`, en `client/src/helpers/parseRouteId.ts`), muestra L8 sin pedir nada;
  - si el vehículo abierto en el estado no es ese, pide `GET /api/vehicles/:vehicleId` y mientras tanto muestra `loading` en `role="status"`;
  - `404` → L8, con Volver a Mis vehículos y ningún dato (CL8, CL13);
  - sin conexión o `5xx` → `loadError` con `retry`, que repite el pedido;
  - `sessionClosed` → Iniciá sesión con el mensaje, como en v2.

  Pide solo cuando cambia `:vehicleId` o al montarse, nunca porque el estado cambie (research R10).
- `RootRoute` se borra.

## Estado y pedidos

`GuanteraProvider` guarda `{ status, email, vehicles, vehicle, signOutNotice }` (research R10):

| Parte      | Qué es                                                   | Cuándo se llena                                                                                                                       |
| ---------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `vehicles` | `VehicleSummary[]` de "Mis vehículos", con marca de recién traída | Con el `GET /api/me` que resuelve la sesión (al abrir Guantera, al iniciar sesión, al confirmar el email) y con cada entrada a "Mis vehículos" |
| `vehicle`  | El vehículo abierto, con sus services                    | Con `GET /api/vehicles/:vehicleId` al entrar a su dirección, o como `{ id, plate, records: [] }` recién agregado                      |

- **La lista del arranque** sirve solo para la primera pantalla que se muestra con esa sesión. Si es "Mis vehículos", la usa sin otro pedido (RN4). Si es otra, `AccountRoute` la descarta con `discardFreshList()`. Cualquier otra entrada a "Mis vehículos" vuelve a pedir `GET /api/me` (FR-014). Hay un test para el caso de abrir Guantera directo en un vehículo y después volver a la lista.
- **Al entrar a "Mis vehículos"** se olvida el vehículo abierto. Así, volver a entrar a un vehículo lo pide otra vez y muestra lo guardado.
- **Después de cada cambio** sobre el vehículo abierto (cargar, editar o eliminar un service, corregir la patente), el estado se actualiza con lo que devolvió el server, como en v2.
- **`vehicleNotFound` en una acción**: el Provider devuelve el motivo y no toca el vehículo abierto. La pantalla navega a `#/` con `replace` y `{ notice: "vehicleDeletedElsewhere" }`.
- **Eliminar el vehículo** (`204`): el Provider tampoco toca el vehículo abierto. La pantalla navega a `#/` con `replace`, y "Mis vehículos" lo olvida al entrar. Así no se ve un "Cargando…" de paso.
- **Acciones del Provider**: `reload` y `endSession` (v2), `enterMyVehicles` (usa o pide la lista y olvida el vehículo abierto), `discardFreshList` (descarta la lista del arranque), `openVehicle(id)`, `addVehicle(requestId, plate)` (devuelve el `id` del vehículo, para ir a su dirección), y las de v2 sobre el vehículo abierto: `updatePlate`, `deleteVehicle`, `addRecord`, `updateRecord`, `deleteRecord` y `fetchLatest` (que ahora pide `GET /api/vehicles/:vehicleId`). `registerPlate` se reemplaza por `addVehicle`.
- `ActionFailure` suma `plateTaken` y `vehicleLimitReached`. `NoticeKey` suma `vehicleLimitReached`. En `client/src/types/contexts.ts` se suman `ListResult` (`enterMyVehicles`), `OpenResult` (`openVehicle`) y `AddVehicleResult` (`addVehicle`).

## Pantallas nuevas

Como en v2, todas tienen un `<h1>` con `tabIndex={-1}` que recibe el foco al llegar, y los mensajes que no son de un campo van en `role="alert"` (errores) o `role="status"` (esperas).

### Mis vehículos (`MyVehiclesPage`, `#/`)

De arriba abajo (RN3, FR-009):

1. `<h1>` `myVehiclesTitle`.
2. `SessionBar`: `<p>` `signedInAs(email)` y los botones `logout` y `deleteAccount`, como en v2. Está también sin vehículos y mientras carga la lista, porque el email ya se conoce.
3. `<div role="alert">`: `vehicleDeletedElsewhere` si se llegó con ese mensaje (CA15), o `vehicleLimitReached` si se tocó Agregar vehículo con 20 (CA11). Vacío si no.
4. Según la lista:
   - **Cargando**: `<p role="status">` `loading` (FR-015).
   - **Error**: `<p role="alert">` `loadError` y el botón `retry`, que vuelve a pedir (CL17).
   - **Lista**: el botón `addVehicle` y, debajo, un `<ul>` con un `<li>` por vehículo, en el orden de la API. Cada `<li>` tiene un `<Link>` a `#/vehiculos/:id` con el texto de `formatVehicleItem` ("AB 123 CD · 5 services"). Sin vehículos, en lugar del `<ul>` va `<p>` `noVehicles` (CL7).

- **Agregar vehículo**: si la lista mostrada tiene 20 o más, muestra `vehicleLimitReached` en la región del punto 3 y no navega (RN1). El foco queda en el botón. Si no, va a `#/vehiculos/nuevo`.
- En la lista no hay otras acciones: corregir y eliminar siguen en la pantalla del vehículo (FR-003).
- Cada vez que se entra, la lista muestra lo guardado en la cuenta en ese momento (FR-014). No cambia sola (CL21).

### Agregar vehículo (`AddVehiclePage`, `#/vehiculos/nuevo`)

Sale de `PlatePage` de v2, sin `SessionBar`:

- `<h1>` `addVehicle`. `<form noValidate>` con `TextField` `plateLabel` (`autocapitalize="characters"`, `autocorrect="off"`, `spellcheck={false}`, `autocomplete="off"`, como en v2), y los botones `save` (submit, pendiente `saving`) y `cancel`. Debajo, `<div role="alert">`.
- **Al montarse**: genera un `requestId` con `createRequestId` y lo usa en todos los intentos de Guardar (research R4). Si la lista del estado ya tiene 20, va a `#/` con `replace` y `vehicleLimitReached`, sin mostrar el formulario.
- **Guardar**: valida con `parsePlate` de v1. Resultados:

  | Resultado                         | Qué hace                                                                                                            |
  | --------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
  | Patente vacía o inválida          | `plateInvalid` al lado del campo, con `aria-invalid`, y el foco en el campo (RN1 de v1)                            |
  | `201` o `200`                     | El vehículo entra al estado sin services y se va a `#/vehiculos/:id` con `replace` (FR-002)                        |
  | `plateTaken`                      | `plateTaken` al lado del campo, como `emailTaken` en L2, y el foco en el campo (CA9, CL1, CA14)                     |
  | `vehicleLimitReached`             | `vehicleLimitReached` en el `role="alert"` del formulario, y no se agrega (CL10, CL5)                              |
  | Sin conexión, `5xx`               | `saveError` en el `role="alert"`, y la patente escrita queda (CL18)                                                |
  | `sessionClosed`                   | Iniciá sesión con `sessionClosed`, como en v2                                                                      |

- **Cancelar**: va a `#/` sin pedir confirmación y sin agregar nada (FR-002, escenario 9 de la User Story 1).
- **Doble toque**: `pending` se activa antes del primer `await`, como en v2 (FR-025 de v2).

## Cambios en las pantallas de v2

### Pantalla del vehículo (`VehiclePage`, antes `HomePage`)

- **Sin `SessionBar`** (FR-009). El resto de la pantalla de v2 queda igual: `<h1>` con la patente, la región `role="status"` de la libreta, la lista de services en el orden de RN6 de v1, el `role="alert"` y los dos diálogos de confirmación.
- **Botones**, en este orden y debajo del `<h1>`: `backToMyVehicles`, `addRecord`, `downloadLogbook`, `editPlate` y `deleteVehicle`.
  - **Volver a Mis vehículos**: `goBack` con respaldo `#/` (research R9). Un toque (SC-002).
  - **Cargar service** y **Corregir patente** navegan a las rutas hijas de su `:vehicleId`. **Editar** de cada service, a `#/vehiculos/:vehicleId/services/:id/editar`.
- **Descargar libreta**: igual que en v2, pero pide `GET /api/vehicles/:vehicleId` (research R10). Con `vehicleNotFound`, va a `#/` con `vehicleDeletedElsewhere` (CA15). Sin services, `emptyList` y no descarga nada, aunque otros vehículos tengan (FR-012). El nombre del archivo y el contenido salen de esa respuesta (CA12).
- **Eliminar vehículo**: la confirmación de v1 con `deleteVehicleQuestion(plate)`. Con `204`, también si ya no existía, va a `#/` con `replace` y sin mensaje (FR-008, CL14). Sin conexión, como en v2: el diálogo se cierra y `saveError` en el `role="alert"`.
- **Eliminar un service** con `vehicleNotFound`: va a `#/` con `vehicleDeletedElsewhere` (antes iba a P1).
- La precarga de pdf-lib (research R24 de v2) sigue en esta pantalla.

### P3 Formulario de service y P4 Corregir patente

- Toman el vehículo abierto de `VehicleRoute`.
- **Guardar y Cancelar** vuelven a la pantalla del vehículo (FR-005): Atrás del historial, o `#/vehiculos/:vehicleId` con `replace` si se entró directo. No tienen el botón Volver a Mis vehículos.
- `vehicleNotFound` al guardar → `#/` con `vehicleDeletedElsewhere` (CA15, CL6). `serviceNotFound` → la pantalla del vehículo con `serviceDeletedElsewhere`, como en v2.
- **P4 Corregir patente** suma `plateTaken` al lado del campo, y queda la patente anterior (CA10, CL2). Corregir a la misma patente escrita de otra forma se guarda sin mensaje (CL9).

### L7 Eliminar cuenta

- Usa el texto nuevo de `deleteAccountQuestion` (FR-010). Cancelar vuelve a "Mis vehículos". El resto, como en v2.

### L8 No encontramos lo que buscás

- El botón pasa a ser `backToMyVehicles` → `#/` con `replace` (CL8). Sigue sin mostrar ningún dato.

### `useRouter`

- `goBack(fallback = "/")`: si `location.key` es `"default"`, navega a `fallback` con `replace`; si no, `navigate(-1)`. Las pantallas hijas del vehículo pasan `/vehiculos/:vehicleId` como respaldo.

## Accesibilidad

Siguen los criterios de las tablas de [v1](../../001-libreta-services/contracts/ui.md#accesibilidad) y [v2](../../002-cuentas-sincronizacion/contracts/ui.md#accesibilidad). En las pantallas nuevas (FR-017, SC-009):

| Criterio | Cómo se cumple                                                                                                                                                                                  |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.3.1    | "Mis vehículos" usa un `<ul>` de enlaces debajo del `<h1>`. Sin vehículos, un `<p>`                                                                                                             |
| 1.4.10   | A 320 px y con la letra al 200 %, el texto de cada vehículo pasa de renglón sin cortarse. Los enlaces ocupan el ancho de la lista                                                               |
| 2.4.3    | El orden del foco sigue el de RN3: título, Cerrar sesión, Eliminar cuenta, Agregar vehículo y los vehículos. En la pantalla del vehículo, Volver a Mis vehículos es el primer control después del título |
| 2.4.4    | Cada vehículo es un `<a>` cuyo nombre accesible es su texto ("AB 123 CD · 5 services"). Volver a Mis vehículos dice adónde va                                                                   |
| 2.5.8    | Los enlaces de la lista miden 2,75 rem o más de alto, como los botones (CLAUDE.md)                                                                                                             |
| 3.3.1    | `plateInvalid` y `plateTaken` al lado del campo, con `aria-invalid` y `aria-describedby`, y el foco vuelve al campo                                                                             |
| 4.1.3    | `loading` en `role="status"`. `loadError`, `vehicleLimitReached`, `vehicleDeletedElsewhere` y `saveError` en `role="alert"`. `saving` en la región `aria-live` del botón, como en v2             |

jest-axe revisa `MyVehiclesPage` (cargando, con error, sin vehículos y con 20), `AddVehiclePage` (con errores) y `VehiclePage`.
