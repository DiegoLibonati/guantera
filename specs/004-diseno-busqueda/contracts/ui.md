# Contrato: interfaz (cambios sobre v3)

**Implementa**: FR-001–FR-016, FR-018, FR-019, FR-021 · RN1–RN15 · **Decisiones**: [research R1–R18](../research.md) · **Datos**: [data-model.md](../data-model.md) · **Base**: [contracts/ui.md de v3](../../003-varios-vehiculos/contracts/ui.md), [de v2](../../002-cuentas-sincronizacion/contracts/ui.md) y [de v1](../../001-libreta-services/contracts/ui.md)

Siguen vigentes los contratos de v1–v3 salvo lo que este documento cambia. Las medidas, los colores y las tipografías son los de RN1–RN11 de la spec: acá solo se dice cómo se aplican y lo que la spec no fija.

## Sistema visual

- **Variables** en `client/src/styles/global.css` ([research R1](../research.md#r1-base-visual-variables-medidas-y-modo-claro-rn1rn4-cl26)). Ningún `.css` escribe un color, una distancia de RN4 o una duración sueltos: usa la variable.
- **Tipografías** en `client/src/styles/fonts.css`, con los cuatro WOFF2 de `client/src/assets/fonts/` ([research R2](../research.md#r2-tipografías-servidas-por-guantera-fr-021-rn2)). `body` y los títulos (`h1` y `h2`, en Semibold) usan `--font-sans`; "Guantera" y la chapa usan `--font-plate`. Los números de los services, del contador y de las tarjetas usan `font-variant-numeric: tabular-nums` (RN2).
- **Raíz** `100%` y cortes en `40em` y `64em` (RN3). "Computadora" en este documento es desde 40em, salvo las 3 tarjetas por fila y el ancho máximo, que son desde 64em.
- **Contenido con sesión**: la clase `.screen` de `global.css` pone los márgenes de RN3 (16 px en el celular, 24 px desde 40em), el ancho máximo de 960 px desde 64em y los 32 px desde el encabezado.
- **Lo que la spec no fija** y decide el plan:

  | Elemento                            | Valor                                                                                                                                                                                                                                                                                                  |
  | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
  | Chapa (RN2)                         | Esquinas de 0,25 rem (4 px), franja azul patente de 0,25 rem arriba (`box-shadow` hacia adentro), relleno de 0,5 rem arriba, 0,25 rem abajo y 0,5 rem a los costados                                                                                                                                   |
  | Ancho máximo del contenido          | 60 rem (960 px), desde 64em                                                                                                                                                                                                                                                                            |
  | Botones de la pantalla del vehículo | En el celular, uno debajo del otro a todo el ancho, con "Agregar service" arriba. Desde 40em, con el ancho de su texto, uno al lado del otro y alineados a la izquierda (decisión del dueño; la mitad del ancho de cada uno en el celular partía el texto en dos renglones, aclaración del 2026-12-01) |
  | Separador al final de pantalla      | Línea de 1 px `--color-line`, a 32 px del contenido de arriba (RN4: entre secciones)                                                                                                                                                                                                                   |
  | Aviso                               | A 16 px del borde de abajo (y de la derecha desde 40em), relleno de 16 px, esquinas de 8 px, ancho máximo 30 rem                                                                                                                                                                                       |
  | Íconos                              | 20 px en botones, campos y tarjetas; 32 px en los estados (RN9); trazo de 1,75                                                                                                                                                                                                                         |

## Componentes

`client/src/components/`, cada uno en su carpeta PascalCase con `.tsx` y `.css` (CLAUDE.md).

| Componente              | Estado   | Qué hace                                                                                                                                                                                                                                                                        |
| ----------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Action`                | Cambia   | Suma `variant` (`primary`, `secondary`, `text`, `dangerText`, `danger`) e `icon`. Lo demás como en v2: `aria-disabled` y texto de espera (RN5, [research R4](../research.md#r4-botones-enlaces-e-íconos-rn5-rn1))                                                               |
| `AppHeader`             | Nuevo    | Encabezado de FR-002. Reemplaza a `SessionBar`, que se borra ([research R11](../research.md#r11-encabezado-y-marcos-de-pantalla-fr-002fr-004-fr-006-rn3-rn4))                                                                                                                   |
| `BackLink`              | Nuevo    | "← Mis vehículos" de la pantalla del vehículo y de su versión gris: `<Link to="/">` con aspecto de botón de texto, la flecha con `aria-hidden`; el texto se subraya solo al pasar el mouse, como "Guantera", y la flecha nunca (RN1)                                            |
| `AuthCard`              | Nuevo    | Tarjeta de las pantallas sin sesión (FR-006): "Guantera", el lema, el `<h1>` y el contenido. Con `loading`, un bloque gris en lugar del título y el contenido (FR-015)                                                                                                          |
| `ConfirmDialog`         | Cambia   | Confirmación de RN8: `title`, `text`, `confirmLabel`, `pending`, `onConfirm(release)`, `onCancel`. Usa `useConfirmHistory`, y la pantalla espera `release()` antes de seguir después de confirmar ([research R8](../research.md#r8-confirmaciones-para-eliminar-rn8-cl18-cl28)) |
| `DateField`             | Nuevo    | Campo Fecha en sus dos formas ([research R6](../research.md#r6-campo-fecha-calendario-del-dispositivo-o-teclado-rn6-fr-009-cl19-cl20))                                                                                                                                          |
| `PasswordField`         | Cambia   | Pista o error debajo, como `TextField`, y "Mostrar"/"Ocultar" adentro, a la derecha                                                                                                                                                                                             |
| `Plate`                 | Nuevo    | La patente como chapa, en Barlow Semi Condensed Bold, de 18 px (tarjetas) o 24 px (pantalla del vehículo)                                                                                                                                                                       |
| `ServiceRecordFilters`  | Nuevo    | Búsqueda, filtro por año, contador y "Limpiar filtros" (RN13–RN15). Recibe `query`, `year`, `years`, `shown`, `total` y sus cambios                                                                                                                                             |
| `ServiceRecordItem`     | Cambia   | Tarjeta de service de RN7                                                                                                                                                                                                                                                       |
| `SkeletonList`          | Nuevo    | Tres tarjetas grises (`variant` `vehicle` o `service`) con "Cargando…" para el lector de pantalla ([research R12](../research.md#r12-carga-con-tarjetas-grises-fr-015-rn9-cl23))                                                                                                |
| `StateCard`             | Nuevo    | Estado de RN9: ícono, `<h2>`, texto y botón opcional                                                                                                                                                                                                                            |
| `TextField`             | Cambia   | Etiqueta, campo y línea de pista o error debajo, que sin pista se ve solo con un error; `prefix` y `suffix` ([research R5](../research.md#r5-campos-rn6))                                                                                                                       |
| `Toast`                 | Nuevo    | El aviso de RN10, leído de `NoticeContext` ([research R10](../research.md#r10-avisos-y-mensajes-fijos-fr-014-fr-016-rn10-cl10))                                                                                                                                                 |
| `ScreenAlert`           | Nuevo    | El mensaje fijo de FR-016 de la pantalla actual, leído de `NoticeContext`, en `role="alert"`                                                                                                                                                                                    |
| `VehicleCard`           | Nuevo    | Tarjeta de vehículo de RN7: un `<Link>` con la chapa, la cantidad, el último service y la flecha                                                                                                                                                                                |
| `VehicleScreenSkeleton` | Nuevo    | Esqueleto de la pantalla del vehículo mientras carga: "← Mis vehículos", la patente o un bloque gris, y `SkeletonList` de services. Lo usan `AccountRoute` y `VehicleRoute` (FR-015, CL23)                                                                                      |
| `Window`                | Nuevo    | Ventana de FR-005 sobre `<dialog>`: `title`, `initialFocusRef`, `returnFocusIds`, `onClose` ([research R7](../research.md#r7-ventanas-fr-005-rn8-cl21-cl22))                                                                                                                    |
| `WorkDoneField`         | Cambia   | Crece de 3 a 8 renglones y una sola línea de pista, límite o error                                                                                                                                                                                                              |
| `SessionBar`            | Se borra | Lo reemplaza `AppHeader`. "Eliminar cuenta" pasa al final de "Mis vehículos"                                                                                                                                                                                                    |

**Hooks nuevos**: `useCoarsePointer` (`matchMedia("(pointer: coarse)")`, para `DateField`) `useConfirmHistory` (la entrada del historial de cada confirmación) y `useNoticeContext` (lee `NoticeContext`, como `useGuanteraContext`). Se borra `useArrivalNotice`: Iniciá sesión lee `location.state` directo.

**Helpers nuevos**: `filterServiceRecords`, `formatRecordCount`, `formatLastRecord`, `formatFilterCount`, `formatDeleteVehicleText` y `toIsoDate` (DD/MM/AAAA → `AAAA-MM-DD` para el campo nativo de `DateField`, sin validar). Se borra `formatVehicleItem` ([research R14 y R15](../research.md#r14-búsqueda-y-filtro-por-año-rn13rn15-fr-010fr-013-cl1-cl3cl5-cl13cl17-cl27)).

## Rutas

Siguen las direcciones de v3, con `HashRouter`. Lo nuevo es que las ventanas son rutas hijas de la pantalla que tapan.

| Ruta                                         | Ruta padre                      | Qué se ve                                                                                                         |
| -------------------------------------------- | ------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `#/`                                         | `AccountRoute`                  | "Mis vehículos" (`MyVehiclesPage`, con `<Outlet />`)                                                              |
| `#/vehiculos/nuevo`                          | `#/`                            | Ventana Agregar vehículo (`AddVehiclePage`) sobre "Mis vehículos"                                                 |
| `#/eliminar-cuenta`                          | `#/`                            | Ventana Eliminar tu cuenta (`DeleteAccountPage`) sobre "Mis vehículos"                                            |
| `#/vehiculos/:vehicleId`                     | `AccountRoute` (`VehicleRoute`) | Pantalla del vehículo (`VehiclePage`, con `<Outlet />`)                                                           |
| `#/vehiculos/:vehicleId/services/nuevo`      | `#/vehiculos/:vehicleId`        | Ventana Agregar service (`ServiceRecordFormPage mode="new"`)                                                      |
| `#/vehiculos/:vehicleId/services/:id/editar` | `#/vehiculos/:vehicleId`        | Ventana Editar service. Si el service no está en el vehículo, la ventana muestra el estado "Página no encontrada" |
| `#/vehiculos/:vehicleId/patente/corregir`    | `#/vehiculos/:vehicleId`        | Ventana Corregir patente (`EditPlatePage`)                                                                        |
| L1–L6                                        | Como en v2                      | Dentro de `AuthCard`                                                                                              |
| cualquier otra                               | —                               | Como en v3                                                                                                        |

- **`AccountRoute`** dibuja el marco con sesión: `AppHeader`, el contenido y `Toast`. Mientras resuelve la sesión, el encabezado con solo "Guantera" y las tarjetas grises de la dirección (research R12); si falla, el estado "No se pudo cargar." con Reintentar. Descarta la lista del arranque (`discardFreshList`) solo en las direcciones de un vehículo: `#/vehiculos/nuevo` y `#/eliminar-cuenta` muestran "Mis vehículos" debajo y la usan.
- **`VehicleRoute`** sigue cargando el vehículo de `:vehicleId` (v3). Mientras tanto, el esqueleto de la pantalla del vehículo con la patente si está en la lista de "Mis vehículos" (CL23). `404` o `:vehicleId` inválido → "Página no encontrada"; sin conexión → "No se pudo cargar." con Reintentar. Listo → `<VehiclePage key={vehicleId} />`.
- **`GuestRoute`**: mientras resuelve la sesión, `AuthCard` con `loading`.

## Estado

- **`GuanteraProvider`** (v3) no cambia de forma. `VehicleSummary` suma `lastRecord` ([contracts/api.md](./api.md)). Si `fetchLatest` trae el vehículo sin services, reemplaza el vehículo abierto por esa respuesta (research R13).
- **`NoticeProvider`** (nuevo, dentro de `GuanteraProvider` en `App.tsx`): `toast`, `showToast`, `alert`, `showAlert`, `clearAlert` ([data-model.md](../data-model.md#avisos-y-mensajes-fijos-noticecontext)).

  | Acción que termina bien | Aviso            |
  | ----------------------- | ---------------- |
  | Agregar un vehículo     | `vehicleAdded`   |
  | Corregir la patente     | `plateUpdated`   |
  | Eliminar un vehículo    | `vehicleDeleted` |
  | Agregar un service      | `recordSaved`    |
  | Editar un service       | `recordUpdated`  |
  | Eliminar un service     | `recordDeleted`  |

  | Situación                                                                                                       | Mensaje fijo              | Pantalla              |
  | --------------------------------------------------------------------------------------------------------------- | ------------------------- | --------------------- |
  | `vehicleNotFound` en cualquier acción sobre el vehículo                                                         | `vehicleDeletedElsewhere` | "Mis vehículos"       |
  | Agregar vehículo con 20 (al tocar el botón, al entrar directo a `#/vehiculos/nuevo` o por respuesta del server) | `vehicleLimitReached`     | "Mis vehículos"       |
  | `serviceNotFound` al guardar un service                                                                         | `serviceDeletedElsewhere` | Pantalla del vehículo |

- **Búsqueda y filtro**: `query` y `year` en `VehiclePage` ([data-model.md](../data-model.md#búsqueda-y-filtro-por-año)).

## Pantallas

Como en v1–v3, cada pantalla tiene un `<h1>` con `tabIndex={-1}` que recibe el foco al llegar, salvo que se abra con una ventana encima (research R7).

### Marco con sesión

- **`AppHeader`** (FR-002): fondo azul patente, con todo en blanco, también el anillo de foco (RN1). Desde 64em, el fondo sigue a todo el ancho y el contenido se alinea con la columna de 960 px, como `.screen` (RN3). "Guantera" a la izquierda, enlace a `#/`, sin subrayar salvo al pasar el mouse. A la derecha, desde 40em, el email solo, cortado con "…" (CL9), y "Cerrar sesión" (texto), sin subrayar salvo al pasar el mouse, como "Guantera". En el celular, solo "Cerrar sesión". Si cerrar sesión falla, `saveError` en un `role="alert"` debajo de la barra, sobre una franja blanca.
- **Contenido**: márgenes de 16 px en el celular y 24 px desde 40em; desde 64em, como máximo 960 px, centrado. Del encabezado al título, 32 px.
- **`Toast`**: abajo al centro en el celular, abajo a la derecha desde 40em.

### "Mis vehículos" (`MyVehiclesPage`, FR-003)

De arriba abajo:

1. `<h1>` "Mis vehículos" y "Agregar vehículo" (principal, con `Plus`): a la derecha del título desde 40em, debajo y a todo el ancho en el celular. No aparece con el estado "Sin vehículos".
2. `ScreenAlert`: `vehicleDeletedElsewhere` o `vehicleLimitReached`.
3. Según el estado: tarjetas grises (cargando), "No se pudo cargar." con Reintentar, "Sin vehículos" con "Agregar vehículo", o la lista de `VehicleCard` en el orden de RN3 de v3: una por fila en el celular, dos desde 40em y tres desde 64em, a 16 px entre sí. La lista es un `<ul>`.
4. Separador y "Eliminar cuenta" (peligro en texto), que navega a `#/eliminar-cuenta`.
5. `<Outlet />` para las ventanas.

**`VehicleCard`**: `<Link to="/vehiculos/:id">` que ocupa toda la tarjeta. Adentro, la chapa de 18 px; debajo, `formatRecordCount` en texto secundario; debajo, `formatLastRecord` si hay último service; a la derecha, `ChevronRight`. Al pasar el mouse, el borde pasa a `--color-line-strong` (RN7).

Con 20 vehículos, "Agregar vehículo" no navega: llama a `showAlert("vehicleLimitReached", "/")` (RN1 de v3).

### Pantalla del vehículo (`VehiclePage`, FR-004)

De arriba abajo:

1. "← Mis vehículos" (`BackLink`): `<Link to="/">` con aspecto de botón de texto; la flecha va con `aria-hidden` y nunca se subraya; el texto, solo al pasar el mouse (research R9, R17).
2. `<h1>` con la `Plate` de 28, 32 o 36 px según el ancho (RN2); debajo, `formatRecordCount` y `formatLastRecord` (si hay services), en texto secundario.
3. "Agregar service" (principal, `Plus`) y "Descargar libreta" (secundario, `ArrowDown`, "Preparando libreta…" mientras arma). En el celular, uno debajo del otro a todo el ancho; desde 40em, con el ancho de su texto y alineados a la izquierda (ver "Lo que la spec no fija"). `downloadError` al lado de "Descargar libreta", en `role="alert"`. No aparecen con "Sin services".
4. `ServiceRecordFilters`: la búsqueda y el filtro en una fila desde 40em, el filtro debajo en el celular; debajo, el contador y "Limpiar filtros" cuando corresponde. No aparecen con "Sin services".
5. `ScreenAlert` (`serviceDeletedElsewhere`) y, en el mismo lugar, `saveError` si eliminar un service falló sin conexión.
6. La lista de `ServiceRecordItem` (`<ul>`, a 16 px entre sí en el celular y 24 desde 40em) en el orden de RN6 de v1, filtrada; o "Sin services" con "Agregar service"; o "Sin resultados" con "Limpiar filtros".
7. Separador, "Corregir patente" (texto) y "Eliminar vehículo" (peligro en texto).
8. `<Outlet />` para las ventanas, y las dos `ConfirmDialog`.

**`ServiceRecordItem`** (RN7): primera línea con la fecha a la izquierda y el costo (o "—") a la derecha, los dos en semibold; segunda línea con el kilometraje en texto secundario; a 8 px, "Qué se hizo" completo con sus saltos de línea (`white-space: pre-wrap`, `overflow-wrap: anywhere`); abajo a la derecha, "Editar" (texto) y "Eliminar" (peligro en texto). Sigue el `<dl>` de v3 con los `<dt>` escondidos a la vista.

**Descargar libreta**: igual que en v3, con "Preparando libreta…" en el botón en lugar del `role="status"` aparte. Si la respuesta viene sin services, la pantalla pasa a "Sin services" y no se arma nada (research R13).

### Ventanas (FR-005)

Todas usan `Window`: título en `<h2>`, foco en el primer campo, Escape y Atrás cierran sin guardar, el fondo no cierra, y al cerrarse el foco vuelve al botón que la abre (research R7). Los botones son Guardar (principal) y Cancelar (secundario), salvo en Eliminar tu cuenta. `saveError` va al lado de Guardar (FR-016).

| Ventana            | Campos                                                                                                                                                                             | Al terminar bien                                         | Otros resultados                                                                                                        |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Agregar vehículo   | Patente, con la pista `plateHint`                                                                                                                                                  | `#/vehiculos/:id` con `replace` y `vehicleAdded`         | `plateInvalid` y `plateTaken` en el campo. `vehicleLimitReached` → se cierra y el mensaje fijo queda en "Mis vehículos" |
| Corregir patente   | Patente, con la actual y la pista `plateHint`                                                                                                                                      | Se cierra (`goBack`) con `plateUpdated`                  | `plateTaken` en el campo. `vehicleNotFound` → `#/` con `replace` y `vehicleDeletedElsewhere`                            |
| Agregar service    | Fecha (`DateField`, con hoy) y Kilometraje (`suffix` "km") en una fila desde 40em; Qué se hizo (`WorkDoneField`); Costo (opcional) (`prefix` "$")                                  | Se cierra con `recordSaved`                              | `vehicleNotFound` → `#/` con `replace` y `vehicleDeletedElsewhere`                                                      |
| Editar service     | Los mismos, con los datos del service                                                                                                                                              | Se cierra con `recordUpdated`                            | `serviceNotFound` → se cierra con `serviceDeletedElsewhere` (CL24). `vehicleNotFound` → como en Agregar service         |
| Eliminar tu cuenta | `deleteAccountText`, `cannotUndo` en negrita y `deleteAccountCopyAdvice`; Contraseña (`PasswordField`, con el foco). Botones Cancelar y "Eliminar cuenta" (peligro, "Eliminando…") | Como en v2: Iniciá sesión con "Tu cuenta fue eliminada." | Los errores de v2 (`wrongPassword`, `saveError`)                                                                        |

- **Desde 40em**: centrada, hasta 480 px (560 px la del service), esquinas de 12 px, relleno de 24 px, botones abajo a la derecha con Cancelar a la izquierda.
- **En el celular**: pantalla completa, relleno de 16 px, botones apilados a todo el ancho con la acción arriba.

### Confirmaciones (RN8)

| Confirmación         | Título                        | Texto                                      | Acción              |
| -------------------- | ----------------------------- | ------------------------------------------ | ------------------- |
| Eliminar un service  | `deleteRecordTitle`           | `deleteRecordText(fecha, km)`              | "Eliminar"          |
| Eliminar el vehículo | `deleteVehicleTitle(patente)` | `formatDeleteVehicleText(cantidad)` (CL18) | "Eliminar vehículo" |

- Foco en Cancelar. La acción es el botón de peligro y dice "Eliminando…" mientras procesa.
- Tarjeta centrada en cualquier ancho: en el celular, a 16 px de los bordes con los botones apilados (acción arriba); desde 40em, hasta 480 px con los botones a la derecha.
- Cancelar, Escape y Atrás la cierran sin eliminar (CL28). Al confirmar: el service → se cierra, `recordDeleted` y el foco al `<h1>`; el vehículo → `#/` con `replace` y `vehicleDeleted`. Sin conexión, se cierra y aparece `saveError`, como en v3.

### Pantallas sin sesión (FR-006, FR-007)

- **L1–L6** dentro de `AuthCard`, con el `<h1>` y el contenido de v2. Los enlaces de abajo ("Crear una cuenta", "Me olvidé la contraseña", …) van a 16 px del botón y sin espacio entre sus áreas táctiles de 44 px; dentro de cada formulario, 16 px entre un campo y lo que sigue, y la línea de pista se ve solo si hay pista o error (RN4 y RN6, aclaraciones del 2026-12-01). La línea de FR-011 de v2 sigue debajo de "Crear cuenta", y los mensajes de v2 siguen dentro de la tarjeta.
- **Esperas**: "Entrar" → "Entrando…", "Crear cuenta" → "Creando cuenta…", "Enviar enlace" y "Reenviar el enlace" → "Enviando…", "Guardar contraseña" → "Guardando…".
- **L6 Creá una contraseña nueva**: el botón pasa a `savePassword`. Mientras comprueba el enlace, `AuthCard` con `loading`. Enlace vencido, usado o reemplazado (`linkExpired` o `invalidPayload`): el `<h1>` pasa a `linkExpiredTitle`, el texto es `resetLinkExpired` y el botón principal `requestNewLink` lleva a `#/recuperar-contrasena`. Sin el formulario.
- **L4 Confirmación del email**: mientras confirma, `AuthCard` con `loading`. Vencido o usado: `<h1>` `linkExpiredTitle`, texto `confirmLinkExpired` y el botón principal `signIn` a `#/iniciar-sesion`.
- **Sin conexión** en L4 y L6: `loadErrorTitle`, `loadErrorText` y Reintentar (secundario), debajo del título.

### Estados (RN9)

`StateCard` con el ícono de [research R4](../research.md#r4-botones-enlaces-e-íconos-rn5-rn1):

| Estado                 | Ícono          | Título           | Texto            | Botón                                          |
| ---------------------- | -------------- | ---------------- | ---------------- | ---------------------------------------------- |
| Sin vehículos          | `Car`          | `noVehicles`     | `noVehiclesText` | "Agregar vehículo" (principal)                 |
| Sin services           | `Wrench`       | `emptyList`      | `emptyListText`  | "Agregar service" (principal)                  |
| Sin resultados         | `SearchX`      | `noResults`      | `noResultsText`  | "Limpiar filtros" (secundario)                 |
| Página no encontrada   | `FileQuestion` | `notFound`       | `notFoundText`   | "Ir a Mis vehículos" (enlace principal a `#/`) |
| Sin conexión al cargar | `WifiOff`      | `loadErrorTitle` | `loadErrorText`  | "Reintentar" (secundario)                      |

## Textos

Copiados tal cual de la spec a `client/src/constants/texts.ts`. El test de textos los compara.

### Se agregan

| Clave                        | Texto                                                                                                      |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `tagline`                    | Tu libreta de services, siempre a mano.                                                                    |
| `backArrow`                  | ←                                                                                                          |
| `plateHint`                  | Ej.: AB 123 CD                                                                                             |
| `workDoneHint`               | Hasta 500 caracteres.                                                                                      |
| `kmSuffix`                   | km                                                                                                         |
| `costPrefix`                 | $                                                                                                          |
| `searchLabel`                | Buscar en los services                                                                                     |
| `yearLabel`                  | Año                                                                                                        |
| `allYears`                   | Todos los años                                                                                             |
| `clearFilters`               | Limpiar filtros                                                                                            |
| `filterCount(shown, total)`  | Mostrando ${shown} de ${total} services                                                                    |
| `filterCountOne`             | Mostrando 1 de 1 service                                                                                   |
| `lastRecord(date, km)`       | Último: ${date} · ${km}                                                                                    |
| `noVehiclesText`             | Agregá la patente para empezar tu libreta.                                                                 |
| `emptyListText`              | Cargá el primero con el ticket del taller.                                                                 |
| `noResults`                  | No hay services que coincidan.                                                                             |
| `noResultsText`              | Probá con otra palabra o con otro año.                                                                     |
| `notFoundText`               | Puede que se haya eliminado.                                                                               |
| `goToMyVehicles`             | Ir a Mis vehículos                                                                                         |
| `loadErrorTitle`             | No se pudo cargar.                                                                                         |
| `loadErrorText`              | Revisá tu conexión.                                                                                        |
| `vehicleAdded`               | Vehículo agregado.                                                                                         |
| `plateUpdated`               | Patente corregida.                                                                                         |
| `vehicleDeleted`             | Vehículo eliminado.                                                                                        |
| `recordSaved`                | Service guardado.                                                                                          |
| `recordUpdated`              | Service actualizado.                                                                                       |
| `recordDeleted`              | Service eliminado.                                                                                         |
| `deleteRecordTitle`          | ¿Eliminar este service?                                                                                    |
| `deleteRecordText(date, km)` | ${date} · ${km}. No se puede deshacer.                                                                     |
| `deleteVehicleTitle(plate)`  | ¿Eliminar ${plate}?                                                                                        |
| `cannotUndo`                 | No se puede deshacer.                                                                                      |
| `deleteVehicleOneRecord`     | También se borra su service. No se puede deshacer. Si querés una copia, descargá la libreta antes.         |
| `deleteVehicleRecords(n)`    | También se borran sus ${n} services. No se puede deshacer. Si querés una copia, descargá la libreta antes. |
| `deleteAccountText`          | Se borran tu email, tus vehículos y todos sus services.                                                    |
| `deleteAccountCopyAdvice`    | Si querés una copia, descargá la libreta de cada vehículo antes.                                           |
| `linkExpiredTitle`           | Este enlace ya no sirve                                                                                    |
| `resetLinkExpired`           | Venció o ya se usó. Pedí uno nuevo para crear tu contraseña.                                               |
| `confirmLinkExpired`         | Venció o ya se usó. Iniciá sesión para pedir uno nuevo.                                                    |
| `requestNewLink`             | Pedir un enlace nuevo                                                                                      |
| `savePassword`               | Guardar contraseña                                                                                         |

### Cambian

| Clave                       | En v3                  | En v4                                                                            |
| --------------------------- | ---------------------- | -------------------------------------------------------------------------------- |
| `building`                  | Armando la libreta…    | Preparando libreta…                                                              |
| `creatingAccount`           | Creando la cuenta…     | Creando cuenta…                                                                  |
| `addRecord`, `formTitleNew` | Cargar service         | Agregar service                                                                  |
| `backToMyVehicles`          | Volver a Mis vehículos | Mis vehículos (con `backArrow` adelante, con `aria-hidden`)                      |
| `deleteAccountTitle`        | Eliminar cuenta        | Eliminar tu cuenta (título de la ventana; el botón sigue siendo `deleteAccount`) |

### Se sacan

`signedInAs`, `vehicleItem`, `deleteRecordQuestion`, `deleteVehicleQuestion`, `deleteAccountQuestion`, `linkExpired`, `requestAnotherLink` y `loadError`. Los reemplazan los de las tablas de arriba.

## Foco

| Momento                   | Adónde va el foco                                                       |
| ------------------------- | ----------------------------------------------------------------------- |
| Llegar a una pantalla     | Su `<h1>`, salvo que se llegue con una ventana encima                   |
| Abrir una ventana         | Su primer campo (Fecha, Patente o Contraseña)                           |
| Cerrar una ventana        | El botón que la abre (por `id`, research R7) o el `<h1>` de la pantalla |
| Abrir una confirmación    | Cancelar                                                                |
| Cancelar una confirmación | El botón que la abrió, o el `<h1>` si ya no está                        |
| Eliminar un service       | El `<h1>` de la pantalla del vehículo                                   |
| "Limpiar filtros"         | La búsqueda                                                             |
| Aparece un aviso          | No se mueve: el aviso se anuncia en su `role="status"`                  |

## Accesibilidad

Siguen las tablas de [v1](../../001-libreta-services/contracts/ui.md#accesibilidad), [v2](../../002-cuentas-sincronizacion/contracts/ui.md#accesibilidad) y [v3](../../003-varios-vehiculos/contracts/ui.md#accesibilidad). En v4 (FR-019, SC-005–SC-007):

| Criterio      | Cómo se cumple                                                                                                                                                                                                                                                            |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.3.1         | Listas de tarjetas en `<ul>`. Títulos de ventanas, confirmaciones y estados en `<h2>` debajo del `<h1>` de la pantalla. "Guantera" de las pantallas sin sesión es un `<p>`: el `<h1>` es el título de la pantalla                                                         |
| 1.4.3, 1.4.11 | Contraste de [research R1](../research.md#r1-base-visual-variables-medidas-y-modo-claro-rn1rn4-cl26): texto de 4,5 a 1 o más, bordes de campo y anillo de foco de 3 a 1 o más                                                                                             |
| 1.4.4, 1.4.10 | Todo en `rem` con la raíz al 100 % y cortes en `em`: con la letra del navegador agrandada o al 200 % a 320 px, nada se corta ni se superpone y no hay desplazamiento de costado (CL25). El email del encabezado se corta con "…" pero se puede leer completo en la cuenta |
| 2.1.1, 2.1.2  | Todo se usa con el teclado. Las ventanas y confirmaciones atrapan el foco mientras están abiertas y se cierran con Escape                                                                                                                                                 |
| 2.4.3         | El orden del foco sigue el de FR-003 y FR-004. En una ventana, el foco no sale hasta cerrarla, y vuelve al botón que la abrió                                                                                                                                             |
| 2.4.7, 2.4.13 | Anillo azul de 2 px separado 2 px del borde en todos los elementos, también sobre el botón principal, y blanco en el encabezado                                                                                                                                           |
| 2.4.11        | El aviso aparece abajo, ocupa a lo sumo 30 rem y se va a los 3 s: no tapa por completo el elemento con foco                                                                                                                                                               |
| 2.5.3         | El nombre accesible contiene el texto visible: "Mis vehículos" en "← Mis vehículos" (la flecha con `aria-hidden`)                                                                                                                                                         |
| 2.5.8         | Todos los botones, enlaces, campos y tarjetas miden 48 px o más de alto con pantalla táctil (`any-pointer: coarse`) y 44 px con mouse; los botones de texto, también de ancho (RN5)                                                                                       |
| 3.3.1, 3.3.2  | Cada campo tiene su etiqueta visible y su línea de pista o error en `aria-describedby`, con `aria-invalid`. La búsqueda y el filtro tienen `aria-label` (RN6)                                                                                                             |
| 4.1.2         | Ventanas y confirmaciones son `<dialog>` modales con `aria-labelledby`. Cada tarjeta de vehículo es un enlace con su texto como nombre                                                                                                                                    |
| 4.1.3         | `role="status"`: avisos, contador, "Cargando…" de las tarjetas grises y textos de espera de los botones. `role="alert"`: mensajes fijos de FR-016, `saveError` y `downloadError`                                                                                          |

jest-axe revisa "Mis vehículos" y la pantalla del vehículo en todos sus estados, las cinco ventanas, las dos confirmaciones, las pantallas sin sesión y los componentes nuevos. El contraste se mide sobre la app (SC-005), porque jsdom no calcula colores.
