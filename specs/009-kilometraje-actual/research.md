# Research: Guantera v9 — Kilometraje actual

**Fecha**: 2026-12-09 · **Spec**: [spec.md](./spec.md) · **Plan**: [plan.md](./plan.md) · **Base**: research de [v8](../008-mantenimiento-tecnico/research.md), [v7](../007-iconos/research.md), [v6](../006-mi-perfil/research.md), [v5](../005-listas-paginadas/research.md), [v4](../004-diseno-busqueda/research.md), [v3](../003-varios-vehiculos/research.md), [v2](../002-cuentas-sincronizacion/research.md) y [v1](../001-libreta-services/research.md)

Siguen vigentes todas las decisiones de v1 a v8 salvo lo que este documento cambia. Las referencias a otras versiones dicen "R9 de v2"; sin esa aclaración, el número es de este documento.

La spec llegó al plan con ocho aclaraciones del dueño: cuatro antes de redactarla y cuatro con `/speckit-clarify`. Lo que la spec no decide es técnico (dónde se guarda el dato, el endpoint, cómo sube con un service en la misma sentencia, cómo se arma la tarjeta) y lo decide este documento. No queda nada sin aclarar.

## Resumen

| #   | Tema | Decisión en una línea |
| --- | --- | --- |
| R1  | Dónde vive el kilometraje actual (Key Entities, RN1) | Dos columnas nuevas en `vehicles`, `current_km` y `current_km_date`, con un `CHECK` de "las dos o ninguna" (migración `0006`) |
| R2  | Cómo arrancan los vehículos de v8 (FR-008, CL10) | La misma migración llena las columnas con el service de más kilómetros y, si empatan, la fecha más reciente (`DISTINCT ON`) |
| R3  | Actualizarlo a mano (RN2, FR-007, CL1, CL6) | `PUT /api/vehicles/:vehicleId/mileage` con `{ km, date }`: un `UPDATE` que pisa el valor y la fecha. Gana el último. Sin `requestId`, porque repetirlo da lo mismo |
| R4  | "Hoy" (Assumptions, RN2) | La fecha la manda el client (`getToday()`), y el server la valida como la fecha de un service |
| R5  | Subida al agregar un service (RN3, CA8, CA9, CA11, CL2, CL12, CL17) | En la misma sentencia del alta: si el `INSERT` se hizo, un `UPDATE` de `vehicles` condicionado a `current_km IS NULL OR current_km < km`. Un reintento con el mismo `requestId` no lo vuelve a subir |
| R6  | Subida al editar un service (RN3, CL3, CL4, CL9) | En la misma sentencia de la edición: se bloquea el service, se lee su kilometraje guardado y el vehículo sube solo si la edición lo cambió y supera al actual |
| R7  | Eliminar un service (RN3, CA10) | No cambia: la sentencia de eliminar no toca `vehicles` |
| R8  | Lecturas (FR-002, FR-005, FR-006, RN6, RN8) | `currentMileage: { km, date } \| null` en `GET /api/me`, `POST .../services/search` y `GET /api/vehicles/:vehicleId`, leído de la fila del vehículo en la misma sentencia |
| R9  | Ventana "Actualizar kilometraje" (RN2, FR-003, CL14–CL16) | `UpdateMileagePage`, ruta hija `mileage` de la pantalla del vehículo, como "Corregir patente": `TextField` con "km", `parseKm` y los mismos mensajes |
| R10 | Tarjeta de la pantalla del vehículo (RN4, FR-002) | Componente `MileageCard`: un `<dl>` con la etiqueta, el valor y la fecha, y el botón de texto con `Pencil`, debajo del encabezado de la pantalla |
| R11 | Tarjeta de "Mis vehículos" (RN5, FR-005) | Una línea más en `VehicleCard`, con `--font-size-card-data` y el nombre del dato solo para el lector de pantalla |
| R12 | Portada de la libreta (RN6, FR-006) | `CoverPage.mileage` y una línea más debajo de la patente; "Descargada el" y la cantidad bajan un renglón solo si está |
| R13 | Estado del client (RN7, CA16) | `updateMileage` en `GuanteraProvider` cambia el vehículo abierto con la respuesta, como `updatePlate`. "Mis vehículos" lo ve al volver a pedir la lista |
| R14 | Rendimiento y prueba de carga (RN8, CA17, CA18) | Sentencias fijas por endpoint, ninguna nueva en las lecturas; `load-test.js` suma la acción `mileage` y `seed.ts` llena el kilometraje de los vehículos sembrados |
| R15 | Pruebas | Rutas contra PostgreSQL real con conteo de sentencias y carreras; migración sobre una base de v8; tarjeta, ventana y libreta con Testing Library y jest-axe; disposición medida en Chrome |
| R16 | Lo que viene de 008 | T046–T050 y T052–T112 de 008, salvo las hechas, sobre v9, con lo que les falta |

## R1. Dónde vive el kilometraje actual (Key Entities, RN1)

- **Decisión**: dos columnas nuevas en `vehicles` ([data-model.md](./data-model.md#migración-0006)):
  - `current_km integer`, con `CHECK (current_km BETWEEN 0 AND 2000000)`, el mismo rango que `services.km`;
  - `current_km_date date`, con `CHECK (current_km_date >= DATE '1900-01-01')`, el mismo piso que `services.date`;
  - `vehicles_current_km_pair_check`: `(current_km IS NULL) = (current_km_date IS NULL)`. Las dos están cargadas o ninguna (Key Entities: "está cargada si y solo si el kilometraje lo está").
- **Por qué en `vehicles`**: es un solo valor por vehículo, sin historial (RN1). Así se mantiene al corregir la patente (CL8), se borra con el vehículo y con la cuenta por la cascada que ya existe, va en las copias diarias sin tocar `backup.sh`, y las lecturas lo toman de la fila que ya leen, sin un `JOIN`.
- **Alternativas descartadas**:
  - **Una tabla `vehicle_mileages`** (como `email_changes` en R1 de v6): en v6 la tabla separaba un dato que vive solo mientras está pendiente. El kilometraje vive tanto como el vehículo, y una tabla sumaría un `JOIN` a las tres lecturas y un `INSERT ... ON CONFLICT` al guardar.
  - **Calcularlo con el service de más kilómetros**: no puede bajar a mano (CL1) ni quedarse al eliminar un service (CA10).
  - **Un trigger en `services`**: la regla quedaría fuera de los DAOs, donde CLAUDE.md pide el SQL a mano, y no ve si la edición cambió los kilómetros sin leer `OLD` (R6).
- **"Una vez cargado, se cambia pero no se borra"**: ningún endpoint acepta `null` (R3) y ninguna sentencia lo vuelve a `NULL`. No hace falta un trigger que lo impida.

## R2. Cómo arrancan los vehículos de v8 (FR-008, CA12, CL10, SC-003)

- **Decisión**: la migración `0006_kilometraje_actual.sql`, después de sumar las columnas, las llena en un solo `UPDATE`:
  - toma, por vehículo, el service de más kilómetros con `DISTINCT ON (vehicle_id) ... ORDER BY vehicle_id, km DESC, date DESC`;
  - si varios tienen esos kilómetros, gana la fecha más reciente (aclaración del 2026-12-08);
  - los vehículos sin services quedan con las dos columnas en `NULL` ("Sin cargar").
- **Corre una vez**: el runner de v2 aplica las migraciones pendientes en una transacción con su lock y las registra en `schema_migrations`. Si algo falla, no queda nada a medias.
- **No inserta en `vehicles`**: solo actualiza, así que `accounts.vehicle_count` no cambia ([003] de CLAUDE.md).
- **Tiempo**: sumar columnas que admiten `NULL` sin valor por defecto no reescribe la tabla. El `UPDATE` recorre `services` una vez, con el índice `services_vehicle_id_list_order_idx` de v5 o un orden en memoria; con los datos de un dueño (hasta 20 vehículos por cuenta) es instantáneo.
- **Alternativa descartada**: llenarlo con un script aparte o al primer pedido. Podría quedar sin correr, y SC-003 pide que todos los vehículos lo muestren al publicar v9.

## R3. Actualizarlo a mano (RN2, FR-007, CA2, CA5, CA6, CL1, CL6)

- **Decisión**: `PUT /api/vehicles/:vehicleId/mileage` 🔒 con `{ "km": 52300, "date": "2026-12-08" }` ([contracts/api.md](./contracts/api.md#put-apivehiclesvehicleidmileage---actualizar-el-kilometraje-fr-007-rn2-rn7--nuevo)). Responde `200` con `{ km, date }`, lo guardado.
- **Una sentencia**: `UPDATE vehicles SET current_km = $3, current_km_date = $4 WHERE id = $1 AND account_id = $2 RETURNING ...`. Sin fila, `404 vehicleNotFound` (RN7: el vehículo se eliminó en otro dispositivo, o no es de la cuenta).
- **Gana el último (CL6)**: es un `UPDATE` que pisa el valor. Dos a la vez se ordenan por el bloqueo de la fila, y queda el que se aplicó después.
- **Menor que el actual o igual (CL1, CA5, CA6)**: se guarda igual, sin comparar. Guardar el mismo número solo cambia la fecha.
- **Sin `requestId`**: el alta de services y la de vehículos son idempotentes con `requestId` ([002], [003]) porque repetirlas crearía otra fila. Repetir este `PUT` deja el mismo valor y la misma fecha, así que ya es idempotente.
- **Por qué `PUT` sobre `/mileage`**: reemplaza un dato entero del vehículo, como `PUT /api/me/password` reemplaza la contraseña (R2 de v6). `PATCH /api/vehicles/:vehicleId` ya es "Corregir patente", con `{ plate }`; sumarle `km` mezclaría dos acciones con avisos, errores y pruebas de carga distintos.
- **Validación**, repetida en client y server ([002]):
  - el esquema exige `km` entero entre 0 y 2.000.000 y `date` de hasta 10 caracteres, sin otras propiedades;
  - el service del server rechaza la fecha que no pasa `dateHelper.isValidServiceDate` (R4);
  - el client valida con `parseKm`, el mismo del campo "Kilometraje" de un service (R9).
- **Registro de actividad**: no suma eventos (Assumptions), como los services y los vehículos.

## R4. "Hoy" (Assumptions, RN2)

- **Decisión**: el client manda la fecha de hoy del dispositivo con `getToday()`, el mismo helper que da la fecha con la que arranca un service nuevo y "Descargada el" de la libreta.
- **Validación en el server**: `dateHelper.isValidServiceDate`, la de la fecha de un service: `AAAA-MM-DD` real, desde el 01/01/1900 y hasta mañana en UTC. Ese margen de un día ya existe para que un dispositivo adelantado en su zona horaria pueda guardar su "hoy".
- **Por qué no `current_date` en el server**: el server corre en UTC. En la Argentina, de 21 a 24 h ya es el día siguiente en UTC, y "Actualizado el" mostraría mañana. La spec dice que "hoy" es la fecha del dispositivo.

## R5. Subida al agregar un service (RN3, CA8, CA9, CA11, CL2, CL12, CL17)

- **Decisión**: `ServiceRecordDAO.create` suma un paso a su sentencia ([data-model.md](./data-model.md#agregar-un-service--servicerecorddaocreate)):
  - `raised`: `UPDATE vehicles SET current_km = ins.km, current_km_date = ins.date FROM ins WHERE vehicles.id = $1 AND (current_km IS NULL OR current_km < ins.km)`.
  - `ins` es el `INSERT ... ON CONFLICT DO NOTHING RETURNING` que ya existe: si el service ya estaba (un reintento con el mismo `requestId`), `ins` viene vacío y `raised` no hace nada.
- **Por qué en la misma sentencia**: CLAUDE.md pide cada regla de concurrencia en una sola sentencia atómica, y el alta ya es una. Si fueran dos, una carga a mano entre las dos podría quedar pisada por un valor viejo.
- **Concurrencia (CL13, RN7)**: con `READ COMMITTED`, si otro pedido tiene la fila del vehículo bloqueada, el `UPDATE` espera y vuelve a evaluar la condición sobre la versión confirmada. Así, cada cambio se aplica sobre lo guardado en ese momento:
  - si la carga a mano llega primero, el service la compara con ella y sube si tiene más kilómetros;
  - si el service llega primero, la carga a mano pisa el valor.
- **Sin bloqueos cruzados**: el `INSERT` en `services` toma `FOR KEY SHARE` sobre el vehículo por la clave foránea, y el `UPDATE` toma `FOR NO KEY UPDATE`, que no chocan. Dos altas a la vez en el mismo vehículo se ordenan por el segundo bloqueo, como cualquier `UPDATE`.
- **Casos de la spec**:
  - mayor que el actual o sin kilometraje (CA8, CA11, CL17 con 0 km): sube, con la fecha del service;
  - igual o menor (CA9, CL12): no cambia nada;
  - con una fecha anterior a la del actual (CL2): sube igual, con la fecha del service.
- **El vehículo eliminado a la vez**: no cambia. El `UPDATE` no encuentra la fila, el `INSERT` falla por la clave foránea (`23503`) y el service responde `vehicleNotFound`, como en v3.
- **Respuesta**: no cambia. Después de guardar, la ventana espera la vista que se ve, pedida otra vez ([005]), y esa respuesta ya trae el kilometraje nuevo (R8).

## R6. Subida al editar un service (RN3, CL3, CL4, CL9, aclaraciones del 2026-12-08 y del 2026-12-09)

- **Decisión**: `ServiceRecordDAO.update` lee los kilómetros guardados del service en la misma sentencia y sube el vehículo solo si la edición los cambió ([data-model.md](./data-model.md#editar-un-service--servicerecorddaoupdate)):
  - `v` bloquea el vehículo de la cuenta: `SELECT id FROM vehicles WHERE id = $1 AND account_id = $2 FOR NO KEY UPDATE`;
  - `UPDATE services s SET ... FROM (SELECT id, km FROM services WHERE id = $3 AND vehicle_id IN (SELECT id FROM v) FOR UPDATE) old WHERE s.id = old.id RETURNING ..., old.km AS previous_km`;
  - `raised`: `UPDATE vehicles ... FROM u WHERE vehicles.id = $1 AND u.km <> u.previous_km AND (current_km IS NULL OR current_km < u.km)`.
- **Por qué el bloqueo**: sin `FOR UPDATE`, `old.km` sale de la foto del comienzo de la sentencia. Si otro dispositivo cambió los kilómetros del service entre medio, la comparación se haría contra un valor que ya no está guardado. Con el bloqueo se compara contra lo guardado en el momento de aplicar el cambio, como pide RN7 ("cada cambio se aplica sobre lo que hay guardado en ese momento"). Es el patrón conocido de `UPDATE ... FROM (SELECT ... FOR UPDATE)` para devolver el valor anterior.
- **Orden de los bloqueos**: `v` bloquea primero la fila del vehículo (`FOR NO KEY UPDATE`) y después `old` bloquea el service. Es el mismo orden que eliminar el vehículo o la cuenta: el vehículo y, por la cascada, sus services. Con el orden al revés, una edición que sube el kilometraje y una eliminación a la vez se esperarían entre sí, y PostgreSQL cortaría una con `40P01` (un 500). `FOR NO KEY UPDATE` no choca con el `FOR KEY SHARE` de la clave foránea de un alta, y dos ediciones del mismo vehículo se ordenan por el vehículo, como la carga a mano.
- **Casos de la spec**:
  - solo cambian la fecha, "Qué se hizo" o el costo (CL9, escenario 5 de la User Story 2): `u.km = previous_km`, no se toca el vehículo, ni su fecha;
  - los kilómetros suben por encima del actual (CL3): sube, con la fecha que queda en el service después de la edición;
  - los kilómetros bajan (CL4) o quedan por debajo del actual: no cambia nada.
- **Alternativas descartadas**:
  - **Que el client diga si cambió los kilómetros**: con dos dispositivos, el client compara contra lo que cargó, no contra lo guardado.
  - **Comparar solo contra el kilometraje actual**: es la lectura al pie de la letra de RN3 de la descripción, que el dueño descartó el 2026-12-08 (con 40.000 km a mano, editar el texto de un service de 55.000 lo volvería a subir).
  - **Leer el service en una sentencia y editar en otra**: rompe "una sentencia por regla" y deja la misma carrera.
  - **Sin bloquear el vehículo en `v`**: la sentencia queda igual de corta, pero se traba con la eliminación del vehículo o de la cuenta.
- **Respuesta**: no cambia, como en R5.

## R7. Eliminar un service (RN3, CA10)

- **Decisión**: la sentencia de `ServiceRecordDAO.delete` no cambia. Eliminar un service nunca baja el kilometraje actual ni cambia su fecha, aunque ese service haya sido el que lo hizo subir.

## R8. Lecturas (FR-002, FR-005, FR-006, RN6, RN8)

- **Decisión**: un objeto nuevo, `CurrentMileage = { km, date }`, que vale `null` sin kilometraje cargado, en las tres lecturas que ya existen ([contracts/api.md](./contracts/api.md#objetos)):
  - `GET /api/me`: cada vehículo de la página suma `currentMileage`, para "Mis vehículos";
  - `POST /api/vehicles/:vehicleId/services/search`: suma `currentMileage`, para la tarjeta de la pantalla del vehículo;
  - `GET /api/vehicles/:vehicleId`: suma `currentMileage`, para la portada de la libreta. Como se pide al tocar "Descargar libreta", la portada trae lo guardado aunque la pantalla no se haya actualizado (RN6, RN7 de v2).
- **Misma sentencia**: las tres ya leen la fila del vehículo; solo suman dos columnas al `json_build_object` o al `SELECT`. Ninguna suma consultas ni `JOIN`.
- **Por qué el mismo objeto en las tres**: un solo esquema (`CurrentMileageSchema`) y un solo tipo en cada paquete. "Mis vehículos" no muestra la fecha (RN5), pero mandarla son unos 20 bytes por vehículo, de la propia cuenta, y evita un segundo formato del mismo dato.
- **Alternativa descartada**: un `GET /api/vehicles/:vehicleId/mileage` aparte para la tarjeta. Sumaría un pedido al abrir el vehículo y una carrera entre dos respuestas.

## R9. Ventana "Actualizar kilometraje" (RN2, FR-003, CA2–CA7, CL5, CL7, CL14–CL16)

- **Decisión**: una página nueva, `UpdateMileagePage`, ruta hija `mileage` de `/vehicles/:vehicleId`, dentro de `Window`, armada como `EditPlatePage` ([contracts/ui.md](./contracts/ui.md#actualizar-kilometraje-updatemileagepage-fr-003-fr-007-rn2)):
  - el campo es `TextField` con `suffix="km"`, `inputMode="numeric"` y la pista "Lo que marca hoy el tablero.", igual que el campo "Kilometraje" del service (mismo teclado, RN2);
  - viene con `groupThousands(km)` del kilometraje guardado ("52.300"), o vacío;
  - valida con `parseKm`: los mismos tres mensajes de RN3 de v1, que ya están en `texts.ts`;
  - "Guardar" llama a `updateMileage(km, getToday())`. Si sale bien, cierra con `goBack`, el foco vuelve a "Actualizar kilometraje" (`returnFocusIds`) y aparece "Kilometraje actualizado.".
- **Errores**:
  - sin conexión, "No se pudo guardar. Revisá tu conexión e intentá de nuevo." dentro de la ventana, sin borrar el número (CL7);
  - con el vehículo eliminado, el aviso de RN5 de v3 en "Mis vehículos" (RN7);
  - mientras guarda, `pending` en `Window`: la X, "Cancelar" y Escape no hacen nada ([007]).
- **Dirección**: `#/vehicles/{vehículo}/mileage` hereda `?page` y `?year` de la pantalla, porque se abre con `navigate(\`${vehiclePath}/mileage${search}\`)` y se cierra con `goBack`, como las demás ventanas ([005]). Un vehículo que no existe muestra "No encontramos lo que buscás." por `VehicleRoute` (CL14). Al actualizar con la ventana abierta, `VehicleRoute` carga el vehículo antes de dibujar la ventana, así que el campo viene completo (CL15).
- **Controles de 008**: la dirección se suma a `RN3_ADDRESSES` de `GuanteraRouter.addresses.test.tsx` ([008] de CLAUDE.md). No tiene dirección vieja, así que `legacyAddresses.ts` no cambia, y los `grep` de direcciones no la tocan.
- **Alternativa descartada**: editar el kilometraje en la misma tarjeta, sin ventana. La spec pide la ventana, con su dirección, como las otras siete.

## R10. Tarjeta de la pantalla del vehículo (RN4, FR-002, CA1)

- **Decisión**: un componente nuevo, `MileageCard`, que recibe `mileage` y `onUpdate` ([contracts/ui.md](./contracts/ui.md#mileagecard-nuevo)):
  - un `<dl>` con `<dt>` "Kilometraje actual" y uno o dos `<dd>`: el valor y "Actualizado el …", o "Sin cargar";
  - el botón `Action` `variant="text"` con `Pencil`, `id="update-mileage"`.
- **Lugar**: en `VehiclePage`, justo después de `.vehicle-page__top`. Con services queda arriba de "Agregar service" y "Descargar libreta", y sin services, arriba del estado "Sin services", porque esos botones no se dibujan (RN4).
- **Por qué `<dl>`**: es como la tarjeta de service, que ya presenta sus datos con `<dl>`. El lector de pantalla lee la etiqueta, el valor y la fecha en ese orden, y después el botón (RN4). No es un `<h2>`: la etiqueta mide 14 px en gris, como un dato, y un título en la pantalla del vehículo sería el único.
- **Estilo**: el de `.profile-page__card` (fondo, borde, esquinas y relleno de `--space-3`, `--space-4` desde 40 rem), con una variable por uso nueva, `--font-size-mileage`, que vale `--font-size-lg` (18 px) en todos los anchos ([004]). La etiqueta, la fecha y "Sin cargar" usan `--font-size-sm` y `--color-ink-muted`. El valor y la fecha llevan `tabular-nums` y `overflow-wrap: normal`, como las fechas desde v5 (CL11).
- **Subrayado**: `.action--text` ya se subraya siempre y solo debajo del texto ([005], [007]). La tarjeta no lo saca, como sí hace `.vehicle-page__footer` (RN4: "siempre, como 'Limpiar filtros'").
- **Alternativa descartada**: generalizar `.profile-page__card` en un componente `Card`. Haría falta tocar "Mi perfil" sin que la spec lo pida; se repiten cinco declaraciones con las mismas variables.

## R11. Tarjeta de "Mis vehículos" (RN5, FR-005, CA13)

- **Decisión**: `VehicleCard` suma, entre la chapa y la cantidad de services, `<span className="vehicle-card__mileage">` con el nombre del dato en un `.visually-hidden` ("Kilometraje actual:") y el valor con `formatKm`. Sin kilometraje, no se dibuja.
- **Estilo**: `--font-size-card-data` (16 px, 18 desde 64 rem), `font-weight: 600`, `tabular-nums` y tinta, como la fecha y el costo de la tarjeta de service (aclaración del 2026-12-08). `overflow-wrap: normal`, como las otras líneas de la tarjeta.
- **Por qué el nombre oculto**: la tarjeta es un enlace, y su nombre accesible es el texto que contiene. Con el nombre del dato, el lector anuncia "Kilometraje actual: 52.300 km" entre la patente y la cantidad (escenario 3 de la User Story 3). No va un `<dl>` como en R10: dentro del enlace todo es texto en línea (`<span>`), como hoy.

## R12. Portada de la libreta (RN6, FR-006, CA14, CA15)

- **Decisión** ([contrato de la libreta](../001-libreta-services/contracts/libreta-pdf.md#portada-hoja-1-ca14), modificado por 009):
  - `CoverPage` suma `mileage: string | null`, que `buildLogbookContent` arma con `texts.coverMileage(formatKm(km), formatDate(date))`: "Kilometraje actual: 52.300 km, al 08/12/2026";
  - `drawCover` la dibuja en Inter Regular 12, centrada, con la línea base en y = 280, donde hoy va "Descargada el". "Descargada el" y la cantidad de services bajan un renglón de 20 pt (y = 260 y 240);
  - sin kilometraje, `mileage` es `null` y las líneas quedan donde están en v8 (y = 280 y 260): la portada es igual a la de v8 (RN6);
  - `drawCover` dibuja las líneas que haya, en orden, desde `LOGBOOK_COVER_TEXT_Y` (280) y bajando de a `LOGBOOK_COVER_LINE_GAP` (20), dos constantes nuevas de `vars.ts` que reemplazan los dos números que hoy están escritos en la función.
- **Entra en el ancho**: el texto más largo, "Kilometraje actual: 2.000.000 km, al 31/12/2026", mide menos que el ancho útil de 339,53 pt en Inter Regular 12, y lo comprueba un test con `widthOfTextAtSize`. Todos sus caracteres son de WinAnsi (RN4 de v1).
- **No cambian**: las hojas de los services, la cantidad de hojas, el tamaño, el nombre del archivo, los metadatos ni el pie (RN6).
- **La portada sin kilometraje no se da usando la app**: desde v9, todo vehículo con services tiene kilometraje. La migración se lo da a los que ya tenían (R2), el primer service se lo da a los demás (R5, CA11), y nada lo vuelve a "Sin cargar" (RN1). Sin services no hay botón de la libreta (RN9 de v4). Por eso CA15 se comprueba con la libreta de cualquier vehículo con services, que siempre lleva la línea, y la portada sin kilometraje de RN6 la cuidan solo los tests de `buildLogbookContent` y de la portada con `currentMileage: null` (aclaración del 2026-12-09, después del análisis).

## R13. Estado del client (RN7, CA16, User Story 2)

- **Decisión**: `GuanteraProvider` suma `updateMileage(km, date)`:
  - llama a `VehicleService.updateMileage`, y si sale bien cambia `vehicle.currentMileage` con la respuesta (`changeVehicle`), como `updatePlate` cambia la patente;
  - los errores pasan por `fail`, como en `updatePlate`: `vehicleNotFound`, `sessionClosed` o `network`.
- **Después de un service**: no hace falta nada nuevo. `addRecord`, `updateRecord` y `deleteRecord` ya piden otra vez la vista que se ve ([005]), y la respuesta trae `currentMileage` (R8).
- **"Mis vehículos" (CA16)**: al volver, `enterMyVehicles` pide la lista otra vez, porque `AccountRoute` descarta la lista fresca al entrar a un vehículo. En otro dispositivo, el valor nuevo se ve al actualizar (RN7).
- **Vehículos nuevos y libreta sin services**: `emptyRecordsPage` suma `currentMileage`, `null` al agregar un vehículo y el de la respuesta en `fetchLatest`.
- **Una respuesta vieja de la lista**: si un cambio de página estaba en camino al guardar, su respuesta puede traer el valor anterior. Es la misma situación que ya tiene "Corregir patente" y no la cubre ninguna regla de la spec; la ventana es modal, así que hace falta cambiar de página y abrirla antes de que llegue esa respuesta.

## R14. Rendimiento y prueba de carga (RN8, CA17, CA18, SC-004, SC-006)

- **Sentencias por endpoint** ([contracts/api.md](./contracts/api.md#consultas-por-endpoint)): `PUT .../mileage`, 1; el alta y la edición de un service siguen en 1 (el alta, 2 en el reintento, como en v3); las tres lecturas no cambian. Lo comprueban los tests que cuentan sentencias.
- **`load-test.js`**: cada vuelta suma `PUT /api/vehicles/:vehicleId/mileage` con la etiqueta `mileage`, el umbral `p(95)<1000` y un `check` de que responde `200` con el número mandado. Va en el vehículo de la vuelta, después de abrirlo, con un número que cambia en cada vuelta y la fecha de hoy.
- **`seed.ts`**: después de sembrar los services, llena el kilometraje de los vehículos de las cuentas `carga-%@guantera.test` con el `UPDATE` de la migración (R2), limitado a esos vehículos: el sembrado se corre contra producción o un servidor igual, y sin el filtro pisaría el kilometraje de todos. Así las cuentas de 20 vehículos de 100 services tienen kilometraje, como pide CA18.
- **README**: la tabla de acciones de la prueba suma `mileage`.

## R15. Pruebas

- **Server** (Jest, `app.inject()` contra PostgreSQL real):
  - **migración**: sobre una base de v8, con services de 30.000, 45.000 (15/03) y 45.000 km (20/04) y un vehículo sin services: quedan 45.000 / 2026-04-20 y `NULL` (CA12, CL10). Los `CHECK` rechazan un kilometraje sin fecha y uno fuera de rango. Se registra una sola vez;
  - **`PUT .../mileage`** (`mileage.route.test.ts`, nuevo): `200` con lo guardado; menor (CL1) e igual con otra fecha (CA6); `400` con decimales, negativo, más de 2.000.000, `null`, fecha mal formada, futura o propiedades de más; `404` con un vehículo de otra cuenta o eliminado (RN7); `401` sin sesión; dos a la vez dejan uno de los dos completo (CL6); una sentencia;
  - **alta y edición** (`service_record.route.test.ts`): CA8, CA9, CA11, CL2, CL12 y CL17 al agregar; el reintento con el mismo `requestId` después de bajar a mano no vuelve a subir; CL3, CL4 y CL9 al editar, con el escenario 5 de la User Story 2; CA10 al eliminar; el conteo de sentencias igual que en v8;
  - **carreras** (`concurrency.route.test.ts`): la carga a mano y un service a la vez terminan en uno de los dos órdenes de CL13; una edición que espera a otra que le cambió los kilómetros compara contra lo guardado (R6), con un `UPDATE` sin confirmar en otra transacción; una edición que sube el kilometraje y la eliminación del vehículo a la vez: la eliminación responde 204, la edición 404 y ninguna 500. `waitForLockWait` pasa al nivel del archivo y cuenta las esperas de bloqueo (`wait_event_type = 'Lock'`);
  - **lecturas**: `currentMileage` en `GET /api/me`, la búsqueda y `GET /api/vehicles/:vehicleId`, `null` sin kilometraje, y solo el de la cuenta; mismo conteo de sentencias.
- **Client** (Jest + Testing Library + jest-axe, `renderAppStrict` para montar en una dirección):
  - `MileageCard` y `VehicleCard`, con y sin kilometraje, el orden y el nombre para el lector de pantalla;
  - `UpdateMileagePage`: foco, campo vacío y completo, los tres errores, guardar, menor, igual, sin conexión, vehículo eliminado, `pending`, CL14 y CL15;
  - `VehiclePage`: el lugar de la tarjeta con y sin services, y el valor nuevo después de guardar un service;
  - `GuanteraProvider.updateMileage`, `VehicleService.updateMileage`, `buildLogbookContent` con y sin kilometraje, y la portada de `logbookPdfService` (posiciones y ancho);
  - `GuanteraRouter.addresses.test.tsx` con la dirección nueva.
- **Disposición**: Chrome de escritorio con `<iframe>` del mismo origen ([005]): la tarjeta y la ventana a 320 px con la letra al 200 %, y "Mis vehículos" a 320, 768 y 1.280 px con la letra normal. Se comprueba que nada se desplaza de costado y que "2.000.000 km" y "Actualizado el 08/12/2026" no se parten dentro de un número (CL11).
- **Cada bug lleva un test que falla antes de la corrección** (CLAUDE.md).

## R16. Lo que viene de 008

- **Decisión**: T046–T050 y T052–T112 de [tasks.md de 008](../008-mantenimiento-tecnico/tasks.md), salvo T065, T069, T078, T093 y T101 (hechas el 2026-12-08), se hacen sobre v9, con lo que les falta según "Pasa a la próxima spec" de ese `tasks.md` y Assumptions de la spec ([quickstart.md](./quickstart.md#verificaciones-que-vienen-de-008)).
- **T069 de 003**: `nplus1 scan` se corre otra vez en el cierre. Si sigue sin ver las rutas de `/api` (y sin capturar consultas en modo `tests`), el N+1 lo siguen controlando ESLint y los tests que cuentan sentencias.
- **El pre-commit** (T052 y T108 de 008): se comprueba al hacer el primer commit de v9, que hace el dueño.
