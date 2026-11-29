# Research: Guantera v3 — Varios vehículos en la misma cuenta

**Fecha**: 2026-11-29 · **Spec**: [spec.md](./spec.md) · **Plan**: [plan.md](./plan.md) · **Base**: [research de v2](../002-cuentas-sincronizacion/research.md)

Siguen vigentes todas las decisiones de v2 (R1–R28) salvo lo que este documento cambia. Las referencias a v2 dicen "R7 de v2"; sin esa aclaración, el número es de este documento.

La spec no deja nada sin aclarar: las ocho preguntas ya tienen respuesta del dueño (sección Clarifications). Lo que sigue son las decisiones técnicas para cumplirla con el stack que ya existe, sin dependencias nuevas.

## Resumen

| #   | Tema                                       | Decisión en una línea                                                                                                     |
| --- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| R1  | Varios vehículos en `vehicles`             | Se saca `UNIQUE (account_id)`. El orden de RN3 es `vehicles.id`                                                           |
| R2  | Máximo de 20 (RN1, RN5)                    | Contador `accounts.vehicle_count` con `CHECK`, que se mueve en la misma sentencia que agrega o elimina                    |
| R3  | Patente repetida (RN2, RN5)                | `UNIQUE (account_id, plate)`. El error 23505 de PostgreSQL pasa a ser `409 plateTaken`                                    |
| R4  | Agregar es idempotente                     | `requestId` en `POST /api/vehicles`, como el alta de services (R8 de v2)                                                  |
| R5  | Eliminar un vehículo (FR-008, CL14)        | Un `DELETE` que en la misma sentencia baja el contador. Con 0 filas, `204`                                                |
| R6  | API                                        | `GET /api/me` trae la lista resumida con la cantidad de services. Cada vehículo se pide con `GET /api/vehicles/:id`       |
| R7  | Rendimiento (RN4)                          | Las dos lecturas son de 1 sentencia por índice. Sin caché                                                                 |
| R8  | Cuentas de v2 (FR-011, SC-007)             | La migración `0003` no toca `vehicles.id`: el vehículo de v2 queda primero con todos sus services                          |
| R9  | Client: rutas                              | `#/vehiculos/:vehicleId` con el `id` del vehículo, y sus pantallas hijas debajo                                           |
| R10 | Client: qué se pide y cuándo               | La lista se pide cada vez que se entra a "Mis vehículos". El vehículo, cada vez que se entra a su dirección               |
| R11 | Client: vehículo eliminado o que no existe | Al abrir la dirección: "No encontramos lo que buscás.". Al hacer algo: "Este vehículo fue eliminado…" y "Mis vehículos"   |
| R12 | Client: pantallas                          | Nuevas `MyVehiclesPage` y `AddVehiclePage`. `HomePage` pasa a ser `VehiclePage`. Se borran `PlatePage` y `RootRoute`      |
| R13 | Prueba de 1.000 dueños                     | El sembrado y el script de k6 pasan al perfil de la spec, con chequeos de aislamiento por cuenta y por vehículo            |
| R14 | Lo que no cambia                           | Copias, tombstones, registro de actividad, limpieza, emails y la libreta                                                  |
| R15 | Pruebas                                    | Consultas por endpoint con 20 vehículos de 100 services, concurrencia de RN5 y la migración sobre datos de v2             |
| R16 | Verificaciones pendientes de 002           | T159, T167–T177 y las comprobaciones de T178 y T179 se hacen sobre v3, con la guía de [quickstart.md](./quickstart.md)    |

## R1. Varios vehículos por cuenta en la tabla `vehicles`

- **Decisión**: la tabla `vehicles` de v2 sirve tal cual, con tres cambios en la migración `0003` ([data-model.md](./data-model.md#migración-0003)):
  - se saca `UNIQUE (account_id)`, que limitaba a un vehículo por cuenta (RF9 de v2);
  - se agrega `UNIQUE (account_id, plate)` para RN2 (R3). Ese índice empieza por `account_id`, así que también sirve para traer los vehículos de una cuenta y para la cascada al eliminarla;
  - se agrega `request_id` para R4.

  El orden de RN3 ("en el orden en que se agregaron") es `vehicles.id`, que ya es `GENERATED ALWAYS AS IDENTITY`. Corregir la patente no cambia el `id`, así que no cambia el lugar en la lista (FR-007). No hace falta una columna de posición.

- **Motivo**: el `id` ya cumple todo lo que la spec pide del orden. Es el mismo criterio que v2 usa para los services (`services.id`, R7 de v2). Dentro de una cuenta, dos altas a la vez se ordenan por el bloqueo de R2: la segunda toma su `id` después de que la primera terminó, así que el `id` es el orden en que llegaron a la cuenta (CL15).
- **Alternativas**:
  - Una columna `position` con `UNIQUE (account_id, position)`: dos altas a la vez eligen la misma posición y una falla, cuando CL15 pide que se agreguen las dos.
  - Una columna `created_at`: dos altas en el mismo microsegundo empatan, y el `id` ya está.

## R2. Máximo de 20 vehículos en una sola sentencia (RN1, RN5)

- **Decisión**: `accounts` suma la columna `vehicle_count smallint NOT NULL DEFAULT 0 CHECK (vehicle_count BETWEEN 0 AND 20)`. Agregar un vehículo es **una** sentencia que sube el contador solo si está por debajo de 20 y, con esa fila, inserta el vehículo:

  ```sql
  WITH a AS (
    UPDATE accounts SET vehicle_count = vehicle_count + 1
    WHERE id = $1 AND vehicle_count < $4
    RETURNING id
  )
  INSERT INTO vehicles (account_id, plate, request_id)
  SELECT id, $2, $3 FROM a
  RETURNING id, plate
  ```

  `$4` es `MAX_VEHICLES` (20), de `server/src/constants/vars.constant.ts`. Sin fila → la cuenta ya tiene 20 → `409 vehicleLimitReached`. Eliminar un vehículo baja el contador en la misma sentencia (R5). El `CHECK` es la red de seguridad: aunque una sentencia estuviera mal, la base no deja pasar de 20.

- **Motivo**:
  - CL5 pide que, con 19 vehículos y dos altas a la vez, se agregue una sola. En READ COMMITTED, el `UPDATE` de la segunda espera el bloqueo de la fila de la cuenta y, cuando la primera termina, vuelve a evaluar `vehicle_count < 20` sobre la fila ya confirmada (R7 de v2). Ve 20 y no inserta nada.
  - CL15 pide que dos patentes distintas, con 5 vehículos, se agreguen las dos: la segunda ve 6 y sigue.
  - RN1 dice que, con 20 vehículos y la patente repetida, gana el mensaje del máximo: con 20, el `INSERT` no llega a correr, así que el índice de R3 nunca se entera.
  - Es la regla de CLAUDE.md: cada regla de concurrencia es una sola sentencia atómica.
- **Alternativas**:
  - `INSERT … SELECT … WHERE (SELECT count(*) FROM vehicles WHERE account_id = $1) < 20`: las dos altas de CL5 cuentan 19 sobre la misma foto de la base y se agregan las dos. Quedan 21.
  - Bloquear la cuenta con `SELECT … FOR UPDATE` en una CTE y contar en la misma sentencia: el conteo usa la foto del principio de la sentencia, de antes de esperar el bloqueo. Sigue dando 21.
  - Un `pg_advisory_xact_lock` por cuenta y después contar e insertar: son dos sentencias y una transacción, contra la regla de CLAUDE.md.
  - `SERIALIZABLE` con reintentos: más código para el mismo resultado.
  - Un trigger que cuente: la regla queda escondida en la base, lejos del DAO que la usa.

  El costo del contador es mantenerlo: solo lo tocan agregar y eliminar un vehículo, y eliminar la cuenta borra la fila entera. Los tests de concurrencia comprueban al final de cada caso que `vehicle_count` es igual a la cantidad de filas de `vehicles` de esa cuenta (R15).

## R3. Patente repetida dentro de la cuenta (RN2, RN5)

- **Decisión**: `UNIQUE (account_id, plate)` (con el nombre `vehicles_account_id_plate_key`). La patente se guarda normalizada según RN1 de v1 (`AB 123 CD`) y el server rechaza cualquier otra forma (R19 de v2), así que comparar el texto guardado es comparar con las reglas de RN1 de v1: "ab-123-cd" y "AB 123 CD" llegan al server como `AB 123 CD`.
  - **Agregar**: si la patente ya está, el `INSERT` de R2 falla con el error 23505 y la sentencia entera se deshace, con la suba del contador incluida. Después de la lectura de R4, el server responde `409 plateTaken`.
  - **Corregir**: `UPDATE vehicles SET plate = $3 WHERE id = $1 AND account_id = $2 RETURNING id, plate`, igual que en v2. Si la patente es la de otro vehículo de la cuenta, falla con 23505 → `409 plateTaken` y queda la anterior (CL2). Corregir a la misma patente escrita de otra forma (CL9) guarda el mismo valor, y una fila no choca consigo misma en el índice.
  - **Dos dispositivos**: si se agrega la misma patente desde los dos a la vez (CA14, CL4), o una corrección y un alta llevan a la misma patente (CL16), el índice deja pasar a la primera y la otra recibe 23505. Dos correcciones del mismo vehículo se ordenan por el bloqueo de la fila: queda la última (CL16).
  - **Vehículo eliminado** (CL12): su fila ya no existe, así que la patente se puede volver a agregar. Es un vehículo nuevo, con otro `id` y sin services.
  - **Cuentas distintas** (RN6 de v2): el índice incluye `account_id`, así que la misma patente puede estar en muchas cuentas.

  El 23505 se reconoce por `code` y por el nombre de la restricción, en un helper nuevo `server/src/helpers/db_error.helper.ts` (`dbErrorHelper.isUniqueViolation`). Ahí también pasa la comprobación de 23503 que hoy está suelta en `service_record.service.ts`. Cualquier otro error sigue al `error_handler` como `500 internal`.

- **Motivo**: el índice único es la única forma de garantizar RN2 con dos dispositivos a la vez sin bloquear nada más. Un `NOT EXISTS` en la misma sentencia lee la foto del principio y no ve el alta del otro dispositivo, así que de todos modos hay que contar con el 23505. Con un solo camino para los dos casos (repetida antes o repetida al mismo tiempo), hay menos código.
- **Alternativas**:
  - `ON CONFLICT (account_id, plate) DO NOTHING` en el alta: no falla, así que el contador de R2 quedaría sumado sin vehículo.
  - Comprobar primero con un `SELECT` y después insertar: dos sentencias con un hueco entre las dos.

## R4. Agregar un vehículo es idempotente

- **Decisión**: la pantalla Agregar vehículo genera un `requestId` al abrirse, con `createRequestId` de v2, y lo manda en todos los intentos de Guardar de ese formulario. `vehicles.request_id` es `uuid NOT NULL` con `UNIQUE (account_id, request_id)`. El server hace:
  1. la sentencia de R2;
  2. **solo si no agregó nada** (sin fila o 23505), una lectura: `SELECT id, plate FROM vehicles WHERE account_id = $1 AND request_id = $2`.
     - Si la encuentra, es una repetición del mismo pedido: `200` con ese vehículo.
     - Si no, `409 plateTaken` (hubo 23505) o `409 vehicleLimitReached` (no hubo fila).

  Así son S + 1 sentencias cuando agrega y S + 2 cuando no, siempre una cantidad fija.

- **Motivo**: en 4G, el pedido puede llegar al server y perderse la respuesta (R8 de v2). El dueño ve "No se pudo guardar…" (CL18), toca Guardar otra vez, y sin `requestId` vería "Ya tenés un vehículo con esa patente.", aunque le acaban de decir que no se guardó. Con el `requestId`, el segundo intento abre la pantalla del vehículo como si el primero hubiera respondido. RN2 ya impide que queden dos vehículos iguales, así que esto no protege datos: evita un mensaje que contradice al anterior. La lectura va después para que una repetición gane también con 20 vehículos: si el pedido original fue el número 20, la repetición encuentra la cuenta llena, pero igual responde `200` con su vehículo.
- **Alternativas**:
  - Sin `requestId`: la cuenta queda bien, pero el dueño recibe dos mensajes que se contradicen.
  - Buscar por patente en el client después de `plateTaken`: no distingue la repetición propia de un alta desde otro dispositivo, que CA14 pide mostrar como repetida.
  - Una CTE que busque el `requestId` antes de subir el contador: la sentencia es más larga, y la repetición simultánea igual necesita la lectura de después.

## R5. Eliminar un vehículo (FR-008, CL14)

- **Decisión**: una sentencia que borra el vehículo y, si borró algo, baja el contador:

  ```sql
  WITH d AS (
    DELETE FROM vehicles WHERE id = $1 AND account_id = $2 RETURNING account_id
  )
  UPDATE accounts SET vehicle_count = vehicle_count - 1
  WHERE id IN (SELECT account_id FROM d)
  ```

  Los services se borran en cascada, como en v2. Con 0 filas (ya eliminado, CL14) responde `204` y el contador no cambia: si dos dispositivos eliminan el mismo vehículo a la vez, el segundo `DELETE` espera, no encuentra la fila y no baja nada.

- **Motivo**: es la misma sentencia de v2 más el contador. Con 20 vehículos, eliminar uno deja la cuenta en 19 y se puede agregar otro (escenario 8 de la User Story 5).
- **Interbloqueo aceptado**: eliminar la cuenta y eliminar uno de sus vehículos en el mismo instante, desde dos dispositivos, toman los bloqueos de la cuenta y del vehículo en orden inverso. PostgreSQL detecta el interbloqueo y cancela una de las dos sentencias, que no deja nada a medias. Ese dispositivo muestra "No se pudo guardar…" y, si vuelve a intentar, ve el resultado de la otra acción. No se ordenan los bloqueos para un cruce que necesita dos toques en el mismo instante y no puede dejar datos inconsistentes (principio 1). Agregar un vehículo, cargar services o corregir la patente no forman ciclos con nada.

## R6. API: la lista resumida y cada vehículo por separado (RN3, RN4, FR-006, FR-014)

- **Decisión**: se separa lo que v2 traía junto en `GET /api/me` ([contracts/api.md](./contracts/api.md)):
  - **`GET /api/me`** trae el email y la lista de vehículos, cada uno con `id`, `plate` y `recordCount`, en el orden de RN3. No trae services. Es lo que necesita "Mis vehículos", y lo que el client usa al abrir Guantera para saber si hay sesión.
  - **`GET /api/vehicles/:vehicleId`** (nuevo) trae un vehículo con todos sus services, como el `vehicle` de v2. Se usa al entrar a la dirección del vehículo, en Reintentar y al descargar la libreta. Si el vehículo no está en la cuenta, `404 vehicleNotFound`, sin decir si existe en otra (FR-016 de v2).
  - **`POST /api/vehicles`** pasa de "registrar la patente" a "agregar un vehículo" (R2–R4): `201` con `{ id, plate }`, o `200` si es una repetición.
  - **`PATCH`** y **`DELETE /api/vehicles/:vehicleId`** y los tres endpoints de services quedan con la misma forma. Suman `409 plateTaken` en el `PATCH`.
  - Dos códigos nuevos: `plateTaken` y `vehicleLimitReached`, los dos `409`.
- **Motivo**:
  - Con 20 vehículos de 100 services, la forma de v2 mandaría 2.000 services (unos 500 KB sin comprimir) para mostrar 20 renglones. RN4 pide "Mis vehículos" en menos de 1 segundo con esa cuenta, en 4G.
  - La cantidad de services se cuenta en la misma sentencia, así que la lista siempre muestra lo guardado en ese momento (FR-014), sin un contador más que mantener.
  - Pedir cada vehículo por su `id` es lo que necesita FR-006: la dirección abre ese vehículo, también al actualizar la pantalla.
  - Como en v2, la API no tiene versión: el client y el server se publican juntos.
- **Alternativas**:
  - Mantener `GET /api/me` con todo: pesa 25 veces más en el peor caso de RN4.
  - Una columna `record_count` en `vehicles`: otro contador para mantener en cada alta y baja de services, cuando contar 100 filas por índice tarda microsegundos.
  - `GET /api/vehicles` aparte de `GET /api/me`: serían dos pedidos al abrir Guantera, uno detrás del otro, y RN4 mide desde el ícono.

## R7. Rendimiento con 20 vehículos de 100 services (RN4)

- **Decisión**:
  - **`GET /api/me`**: S + 1. La sentencia trae los vehículos por el índice `(account_id, plate)`, los ordena por `id` (son 20 como mucho) y cuenta los services de cada uno con una subconsulta sobre el índice `(vehicle_id, request_id)` de v2, todo agregado con `json_agg` en una fila ([data-model.md](./data-model.md#operaciones)). Con 20 vehículos son 2.000 entradas de índice, menos de un milisegundo, y la respuesta pesa alrededor de 1 KB.
  - **`GET /api/vehicles/:vehicleId`**: S + 1, la misma lectura que v2 hacía para su único vehículo, filtrada por `id` y por cuenta. 100 services siguen siendo unos 25 KB, unos 5 KB con gzip.
  - **Agregar y eliminar un vehículo**: S + 1 (S + 2 si no agrega). Bloquean la fila de la cuenta unos microsegundos.
  - **Client**: al abrir Guantera hay un solo pedido antes de ver "Mis vehículos" (R10), y pdf-lib sigue fuera del bundle inicial (R24 de v2).
  - No se agrega caché, réplicas ni índices además de los de R1.
- **Motivo**: las mismas medidas de R20 de v2 alcanzan. La cuenta de 20 vehículos lee un poco más en "Mis vehículos" y lo mismo que en v2 en cada vehículo. La prueba de R13 lo comprueba con la carga de la spec.
- **Alternativas**: caché de la lista en el server, que habría que invalidar en cada service cargado o eliminado (FR-014).

## R8. Migración de las cuentas de v2 (FR-011, SC-007)

- **Decisión**: `server/migrations/0003_varios_vehiculos.sql`, con sentencias `ALTER TABLE` y `UPDATE` ([data-model.md](./data-model.md#migración-0003)). El runner de v2 aplica todas las migraciones pendientes en una sola transacción (R5 de v2), así que si algo falla no queda nada a medias. La migración:
  - suma `accounts.vehicle_count` y le pone 1 a cada cuenta que ya tiene vehículo;
  - suma `vehicles.request_id`, lo completa con `gen_random_uuid()` en las filas de v2 y lo deja `NOT NULL`;
  - cambia `UNIQUE (account_id)` por `UNIQUE (account_id, plate)` y agrega `UNIQUE (account_id, request_id)`.

  No cambia ningún `id` ni ningún service. El vehículo de cada cuenta de v2 queda con su `id`, que es menor que el de cualquier vehículo que se agregue después, así que aparece primero en "Mis vehículos" con todos sus services.
- **Motivo**: FR-011 y SC-007 piden que no se pierda nada. Como v2 tenía como máximo un vehículo por cuenta, no puede haber patentes repetidas dentro de una cuenta y el índice nuevo se crea sin conflictos.
- **Alternativas**: copiar los datos a tablas nuevas. Más pasos, y cambiarían los `id`.

## R9. Client: rutas y dirección de cada vehículo (FR-001, FR-005, FR-006)

- **Decisión**: siguen `HashRouter` y las rutas en español ([contracts/ui.md](./contracts/ui.md#rutas)):

  | Ruta                                         | Pantalla                                |
  | -------------------------------------------- | --------------------------------------- |
  | `#/`                                         | Mis vehículos                           |
  | `#/vehiculos/nuevo`                          | Agregar vehículo                        |
  | `#/vehiculos/:vehicleId`                     | Pantalla del vehículo                   |
  | `#/vehiculos/:vehicleId/services/nuevo`      | Cargar service                          |
  | `#/vehiculos/:vehicleId/services/:id/editar` | Editar service                          |
  | `#/vehiculos/:vehicleId/patente/corregir`    | Corregir patente                        |
  | `#/eliminar-cuenta`                          | Eliminar cuenta (sin cambios de ruta)   |

  - La dirección usa el `id` del vehículo, no la patente: así no cambia al corregirla (FR-006) y un vehículo eliminado y vuelto a agregar tiene otra dirección (CL12).
  - Las direcciones de v2 (`#/services/nuevo`, `#/patente/corregir`) caen en la ruta comodín y llevan a `#/`.
  - Después de iniciar sesión, confirmar el email o abrir Guantera, siempre `#/` (FR-001). Sin sesión, la dirección de un vehículo lleva a Iniciá sesión, y después a `#/`, no a ese vehículo (CL20). Las pantallas de v2 ya navegan a `#/`, así que no cambian.
- **Volver**:
  - **Volver a Mis vehículos**, en la pantalla del vehículo, vuelve como el Cancelar de v1 (`useRouter().goBack`): si se llegó desde la lista, Atrás del historial; si se entró directo a la dirección, `#/` con `replace`. Así Atrás del navegador no se llena de idas y vueltas.
  - **Guardar y Cancelar** del formulario de service y de Corregir patente vuelven a la pantalla del vehículo (FR-005). Si se entró directo, por ejemplo después de actualizar la pantalla, van a `#/vehiculos/:vehicleId` con `replace`, y no a `#/` como en v2. `goBack` suma un destino de respaldo para eso.
  - **Agregar vehículo**: Guardar va a `#/vehiculos/:id` con `replace`, así Atrás desde el vehículo nuevo lleva a "Mis vehículos" y no al formulario. Cancelar va a `#/` (FR-002).
- **Motivo**: `HashRouter` sigue sirviendo sin configuración en nginx (R12 de v1), y cada vehículo tiene su dirección.
- **Alternativas**:
  - La patente en la dirección (`#/vehiculos/AB123CD`): cambia al corregirla, contra FR-006.
  - Guardar el vehículo elegido en el estado sin dirección: actualizar la pantalla lo perdería, contra CA8.

## R10. Client: qué se pide y cuándo (FR-014, FR-015, RN4)

- **Decisión**: `GuanteraProvider` guarda `{ status, email, vehicles, vehicle, signOutNotice }`:
  - **`vehicles`**: la lista de "Mis vehículos" (`VehicleSummary[]`), con una marca de si está recién traída.
  - **`vehicle`**: el vehículo abierto, con sus services (`Vehicle`, igual que en v2).

  Cuándo se pide cada cosa:
  - **Al abrir Guantera, al iniciar sesión y al confirmar el email**: `GET /api/me`, como en v2. Resuelve la sesión y deja la lista recién traída.
  - **Cada vez que se entra a "Mis vehículos"**: si la lista está recién traída, se usa y se marca como usada. Si no, se pide `GET /api/me`. Mientras tanto se ve "Cargando…", y si falla, "No se pudo cargar…" con Reintentar (FR-015). Así, al abrir Guantera hay un solo pedido (RN4), y al volver de un vehículo se ven las cantidades guardadas en ese momento (FR-014, CL21). Al entrar, también se olvida el vehículo abierto.
  - **Cada vez que se entra a la dirección de un vehículo**: si el vehículo abierto no es ese `id`, se pide `GET /api/vehicles/:vehicleId`. Así se cumplen CA8 (actualizar la pantalla) y CL22 (cada pestaña con el suyo). Al volver del formulario de service no se pide nada, porque el estado ya tiene lo que devolvió el server, como en v2 (R23 de v2). Recién agregado, el vehículo entra al estado como `{ id, plate, records: [] }` sin otro pedido.
  - **Descargar libreta**: `GET /api/vehicles/:vehicleId` en ese momento, en lugar de `GET /api/me` (R24 de v2). Como en v2, esa respuesta no actualiza la lista.
  - **Agregar vehículo**: el límite de RN1 se controla al tocar el botón con la lista que se está mostrando (`vehicles.length >= MAX_VEHICLES`). Si la cuenta llegó a 20 desde otro dispositivo, lo dice el server al tocar Guardar (CL10).

  La carga del vehículo depende solo del `:vehicleId` de la dirección, no de que el estado cambie. Si una acción recibe `vehicleNotFound`, el Provider no toca el vehículo abierto: la pantalla navega a `#/` con el mensaje, y "Mis vehículos" lo olvida al entrar. Así no se ve un "Cargando…" o un "No encontramos…" de paso.
- **Motivo**: FR-014 pide la lista guardada "cada vez que se entra", y RN4 mide "Mis vehículos" desde el ícono. Volver a pedir la lista en cada entrada es más simple que actualizar las cantidades a mano después de cada service, y cubre también los cambios de otro dispositivo.
- **Alternativas**:
  - TanStack Query o SWR: otra dependencia para dos lecturas (R23 de v2).
  - Pedir la lista también en la primera entrada: dos pedidos seguidos al abrir Guantera.
  - Mostrar la lista anterior mientras se actualiza: las cantidades cambiarían solas, contra CL21 y FR-015.

## R11. Client: vehículo eliminado o que no existe (RN5, CL6, CL8, CL13, CL14)

- **Decisión**: el mismo `404 vehicleNotFound` del server se muestra distinto según qué hacía el dueño:

  | Situación                                                                                 | Qué hace la app                                                                                     |
  | ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
  | Se abre o se actualiza la dirección de un vehículo eliminado o de otra cuenta (CL8, CL13) | "No encontramos lo que buscás." con Volver a Mis vehículos, y ningún dato                           |
  | `:vehicleId` que no es un número entero válido                                            | Lo mismo, sin pedir nada al server                                                                  |
  | Guardar o eliminar un service, Corregir patente o Descargar libreta (CA15, CL6)           | Va a `#/` con `replace` y "Este vehículo fue eliminado desde otro dispositivo." en `role="alert"`   |
  | Eliminar el vehículo que ya se eliminó (CL14)                                             | `204`: va a `#/` sin mensaje, como cualquier eliminación (FR-008)                                   |
  | Volver a Mis vehículos (RN5)                                                              | La lista se pide de nuevo (R10), ya sin ese vehículo y sin mensaje                                  |
  | Editar un service que no está en el vehículo (`#/vehiculos/5/services/999/editar`)        | "No encontramos lo que buscás." con Volver a Mis vehículos, como en v2                              |

  `vehicleDeletedElsewhere` deja de llevar a la pantalla de la patente: ahora siempre lleva a "Mis vehículos". `serviceDeletedElsewhere` sigue volviendo a la pantalla del vehículo, como en v2.
- **Motivo**: es lo que piden RN5 y CL8. Abrir una dirección es "buscar algo", y un cambio sobre algo que ya no está es "te lo eliminaron desde otro lado".

## R12. Client: pantallas que cambian (FR-002–FR-005, FR-009, RN3)

- **Decisión**:

  | Pantalla o parte                                  | Cambio                                                                                                                                                                                                         |
  | ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | `MyVehiclesPage` (nueva)                          | "Mis vehículos": título, `SessionBar`, Agregar vehículo y la lista, en ese orden (RN3). Cada vehículo es un enlace a su dirección                                                                              |
  | `AddVehiclePage` (nueva, sale de `PlatePage`)     | Título Agregar vehículo, campo Patente, Guardar y Cancelar. Suma `requestId`, `plateTaken` y `vehicleLimitReached`. Ya no tiene `SessionBar`                                                                  |
  | `VehiclePage` (es `HomePage` con otro nombre)     | Suma Volver a Mis vehículos. Pierde `SessionBar`. Las acciones navegan a las rutas hijas de su `:vehicleId`. Al eliminar el vehículo va a `#/`                                                                |
  | `VehicleRoute`                                    | Pasa a cargar el vehículo de `:vehicleId` y mostrar "Cargando…", "No se pudo cargar…" o "No encontramos…" antes de las pantallas hijas                                                                         |
  | `RootRoute` y `PlatePage`                         | Se borran: `#/` siempre es "Mis vehículos"                                                                                                                                                                      |
  | `EditPlatePage`, `ServiceRecordFormPage`          | Toman el vehículo abierto. Corregir patente suma `plateTaken` al lado del campo. Guardar y Cancelar vuelven a la pantalla del vehículo (R9)                                                                   |
  | `NotFoundPage`                                    | El botón pasa a ser Volver a Mis vehículos                                                                                                                                                                     |
  | `DeleteAccountPage`                               | Texto nuevo de `deleteAccountQuestion`. Cancelar vuelve a "Mis vehículos"                                                                                                                                       |
  | `SessionBar`                                      | Sin cambios, solo se usa en "Mis vehículos" (FR-009)                                                                                                                                                           |
  | Helper nuevo `formatVehicleItem`                  | "AB 123 CD · 5 services", "· 1 service", "· Sin services", con `groupThousands` desde 1.000 (CL11)                                                                                                             |
  | Textos                                            | Los de "Textos de la interfaz" de la spec. Se sacan `plateTitle` y `goHome` ([contracts/ui.md](./contracts/ui.md#textos))                                                                                      |

  Las páginas renombradas se mueven con `git mv` (lo hace el dueño al commitear), así se conserva su historia. Cada una sigue con su `.tsx` y su `.css` en una carpeta PascalCase.
- **Motivo**: `HomePage` ya es "la pantalla del vehículo" desde v1. El nombre nuevo evita confundirla con "Mis vehículos", que es la pantalla de inicio desde v3. Cada vehículo de la lista es un enlace porque lleva a una dirección: se puede abrir en otra pestaña (CL22) y su nombre accesible es su texto (WCAG 2.4.4).
- **Alternativas**: dejar `HomePage` con su nombre. Funciona, pero "Home" pasa a ser otra pantalla.

## R13. Prueba de 1.000 dueños con el perfil nuevo (RN4, CA17, SC-004)

- **Decisión**: se cambian `server/load/seed.ts` y `server/load/load-test.js` (R21 de v2) al perfil de Assumptions:
  - **Sembrado**: las mismas 1.000 cuentas `carga-0000…0999@guantera.test`. Las pares tienen 1 vehículo con 1 service; las impares, 20 vehículos con 100 services cada uno, unos 1.000.500 services. Siguen siendo sentencias `INSERT … SELECT … FROM generate_series(…)`, sin bucles: cuentas (con su `vehicle_count`), vehículos y services. La patente del vehículo `j` de la cuenta `i` es `chr(65 + j) || 'A ' || lpad(i, 3, '0') || ' AA'` (de `AA 000 AA` a `TA 999 AA`). El texto de cada service termina con la patente de su vehículo, para el chequeo de aislamiento.
  - **Escenario**: 1.000 usuarios virtuales durante 10 minutos, con 30 s entre acciones (unas 33 por segundo).
    - Cuentas con 1 vehículo: iniciar sesión, ver "Mis vehículos" (`GET /api/me`), agregar un vehículo (`ZZ nnn ZZ`), elegir su vehículo original y ver su lista (`GET /api/vehicles/:id`), cargar, editar y eliminar un service, descargar la libreta (`GET /api/vehicles/:id`) y eliminar el vehículo agregado. Terminan la vuelta igual que la empezaron.
    - Cuentas con 20 vehículos: lo mismo sin agregar ni eliminar el vehículo. Cada vuelta eligen el vehículo `__ITER % 20` de la lista.
  - **Etiquetas y umbrales**: `login`, `list`, `vehicle`, `create`, `edit`, `delete`, `addVehicle` y `deleteVehicle` con `p(95)<1000`; `logbook` con `p(95)<3000` (RN8 de v2); `http_req_failed` igual a 0 y `checks` igual a 1.
  - **Aislamiento**: cada respuesta de `GET /api/me` tiene el email del usuario virtual y solo patentes con su número. Cada `GET /api/vehicles/:id` tiene el `id` pedido, una patente de esa cuenta, y todos sus services terminan con esa patente. Los services que carga la prueba también llevan la patente en el texto. Así se comprueban las dos cosas de SC-004: ningún dato de otra cuenta y ningún service de otro vehículo.
  - **Dónde corre**: igual que en v2, en una máquina de la misma red que el entorno de prueba armado como producción. Al terminar se borran las cuentas `carga-*`, y la cascada se lleva sus vehículos y services.
- **Motivo**: es el perfil que fijó el dueño. Mantener k6 y el sembrado de v2 deja comparar los resultados con los de v2.

## R14. Lo que no cambia: copias, registro de actividad, limpieza, libreta y emails (CL19)

- **Copias y tombstones** (R17 de v2): `pg_dump` incluye `vehicle_count` y `request_id`, y la copia es una foto consistente, así que restaurar deja el contador bien. Un vehículo eliminado después de la última copia vuelve con sus services (CL19), igual que un service. El `DELETE` de los tombstones al restaurar borra la cuenta entera en cascada, así que una cuenta eliminada sigue sin volver.
- **Registro de actividad** (R15 de v2): no suma eventos y sigue sin patentes ni services.
- **Limpieza** (R16 de v2): no cambia. Borrar una cuenta sin confirmar no deja contadores sueltos, porque el contador está en la misma fila.
- **Eliminar la cuenta**: la cascada de v2 ya borra todos sus vehículos con sus services. Solo cambia el texto de la confirmación (FR-010).
- **Libreta**: `buildLogbookContent`, `getLogbookFileName` y `LogbookPdfService` reciben un `Vehicle`, igual que en v2. Solo cambia de dónde sale ese vehículo (R10). El contrato [libreta-pdf.md de v1](../001-libreta-services/contracts/libreta-pdf.md) no cambia.
- **Emails**: no cambian.

## R15. Pruebas

- **Server** (Jest contra PostgreSQL real, como en v2):
  - **Consultas por endpoint**: `GET /api/me` con 0 vehículos, con 1 y con 20 de 100 services hace las mismas sentencias. `GET /api/vehicles/:id`, con 1 y con 100 services. `POST /api/vehicles` cuenta S + 1 al agregar y S + 2 al responder `plateTaken`, `vehicleLimitReached` o una repetición ([contracts/api.md](./contracts/api.md#consultas-por-endpoint)).
  - **Reglas**: RN1 con 19, 20 y 20 con la patente repetida (gana `vehicleLimitReached`); RN2 al agregar y al corregir, CL9 y CL12; el `requestId` repetido con y sin la cuenta llena; el orden de RN3, también después de corregir; el `404` para un vehículo de otra cuenta, sin datos.
  - **Concurrencia** (en `concurrency.route.test.ts`, con pedidos en paralelo): CA14, CL5, CL15, CL16, dos eliminaciones del mismo vehículo, un alta y una baja a la vez, y services en vehículos distintos (RN5). Al final de cada caso, `vehicle_count` coincide con la cantidad de filas de la cuenta y no hay patentes repetidas (SC-006).
  - **Migración**: una base con el esquema de v2 y una cuenta con vehículo y services pasa a `0003` y queda con `vehicle_count = 1`, el mismo `id` y los mismos services (FR-011, SC-007).
  - **Helpers**: `dbErrorHelper` con errores 23505 y 23503 de las dos restricciones y con otros errores.
- **Client** (Jest + Testing Library + jest-axe, como en v2): `MyVehiclesPage` (cargando, error y Reintentar, sin vehículos, la lista en orden con los tres formatos y 1.000, `SessionBar`, el máximo al tocar Agregar vehículo, los enlaces y el mensaje de vehículo eliminado), `AddVehiclePage` (patente inválida, `plateTaken`, `vehicleLimitReached`, sin conexión con lo escrito, doble toque, Cancelar y la navegación con `replace`), `VehicleRoute` (carga por `:vehicleId`, `404`, `:vehicleId` inválido, Reintentar), `VehiclePage` (sin `SessionBar`, Volver a Mis vehículos, libreta con `GET /api/vehicles/:id`, `vehicleNotFound` lleva a `#/`), `formatVehicleItem`, el Provider y el test de textos. Cada bug que aparezca lleva un test que falla antes de corregirlo (CLAUDE.md).
- **Carga**: R13.
- **Manual**: [quickstart.md](./quickstart.md).

## R16. Verificaciones pendientes de 002

- **Decisión**: T159 y T167–T177 de [tasks.md de v2](../002-cuentas-sincronizacion/tasks.md), con las comprobaciones de T178 y T179 de su Fase 11, se hacen sobre v3. [quickstart.md](./quickstart.md#verificaciones-que-vienen-de-002) dice cómo leer cada una: donde nombran la pantalla de la patente o la principal, se usan "Mis vehículos", Agregar vehículo o la pantalla del vehículo. La prueba de carga de T171 usa el perfil de R13.
- **T159 (`nplus1 scan`)**: en v2 quedó trabado. En modo `tests` no capturó las consultas de Jest, y en modo `exercise` no encontró las rutas con el prefijo `/api`. `scan` no recibe una cookie ni una lista de rutas: solo `mode`, `command`, `base_url`, `path` y `safe_methods`. En v3 se vuelve a correr en modo `exercise` con `base_url` apuntando al server de `dev.docker-compose.yml`. Si sigue sin ver las rutas, se deja anotado como limitación de la herramienta, y las otras dos capas de R6 de v2 (lint y tests que cuentan consultas) siguen controlando el N+1. Las rutas nuevas de esta spec quedan cubiertas por esos tests.
- **Motivo**: es lo que pide Assumptions de la spec. Hacerlas sobre v3 evita probar dos veces pantallas que cambian.
