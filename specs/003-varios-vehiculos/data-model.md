# Data Model: Guantera v3 — Varios vehículos en la misma cuenta

**Fecha**: 2026-11-29 · **Spec**: [spec.md](./spec.md) · **Research**: [research.md](./research.md) · **Base**: [data-model de v2](../002-cuentas-sincronizacion/data-model.md)

Todo lo del [data-model de v2](../002-cuentas-sincronizacion/data-model.md) sigue vigente: las tablas, la validación en el server, las reservas atómicas, la limpieza y los estados de la cuenta, el enlace, la sesión y el bloqueo. Este documento dice qué cambia en `accounts` y `vehicles`, cómo se migra y cómo se hace cada operación sobre vehículos. El formato de la API está en [contracts/api.md](./contracts/api.md).

## Glosario: spec → código

Se suma al [glosario de v2](../002-cuentas-sincronizacion/data-model.md#glosario-spec--código).

| Spec                                        | Base de datos / código                                        |
| ------------------------------------------- | ------------------------------------------------------------- |
| Vehículos de la cuenta                      | Filas de `vehicles` con ese `account_id`                      |
| Cantidad de vehículos de la cuenta (RN1)    | `accounts.vehicle_count`                                      |
| Orden en que se agregó (RN3)                | `vehicles.id`                                                 |
| Dirección del vehículo (FR-006)             | `#/vehiculos/{vehicles.id}` en el client                      |
| Cantidad de services de un vehículo (RN3)   | `count(*)` de `services` con ese `vehicle_id`, al leer        |
| "Mis vehículos"                             | `GET /api/me` → `Me.vehicles` (`VehicleSummary[]`)            |
| Pantalla del vehículo                       | `GET /api/vehicles/:vehicleId` → `Vehicle`                    |

## Entidades que cambian

### accounts

Se suma una columna. Las demás quedan como en v2.

| Columna         | Tipo       | Reglas                                                                                                                           |
| --------------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `vehicle_count` | `smallint` | `NOT NULL DEFAULT 0 CHECK (vehicle_count BETWEEN 0 AND 20)`. Cantidad de vehículos de la cuenta. Solo la cambian agregar y eliminar un vehículo, en la misma sentencia (research R2) |

- Invariante: `vehicle_count = (SELECT count(*) FROM vehicles WHERE account_id = accounts.id)`. Los tests de concurrencia lo comprueban (research R15).
- Ahora tiene de **0 a 20** vehículos (RN1), y siguen borrándose en cascada con la cuenta (FR-010).

### vehicles

| Columna      | Tipo     | Reglas                                                                                                                            |
| ------------ | -------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `id`         | `bigint` | PK, `GENERATED ALWAYS AS IDENTITY`. Identifica el vehículo, es su dirección (FR-006) y es el orden de RN3. Nunca se reutiliza     |
| `account_id` | `uuid`   | `NOT NULL`, FK → `accounts(id) ON DELETE CASCADE`. **Ya no es `UNIQUE`**                                                         |
| `plate`      | `text`   | `NOT NULL`. Patente en el formato de RN1 de v1, por ejemplo `AB 123 CD`. Hasta 9 caracteres (`CHECK`). Sin cambios                |
| `request_id` | `uuid`   | `NOT NULL`. **Nueva**. La genera el client al abrir Agregar vehículo (research R4). En los vehículos de v2, `gen_random_uuid()`   |

- `UNIQUE (account_id, plate)`, con el nombre `vehicles_account_id_plate_key`: una patente no se repite dentro de la cuenta (RN2). Como empieza por `account_id`, también sirve para traer los vehículos de una cuenta y para la cascada. Cuentas distintas sí pueden tener la misma patente (RN6 de v2).
- `UNIQUE (account_id, request_id)`, con el nombre `vehicles_account_id_request_id_key` (research R4).
- Si se elimina un vehículo y se vuelve a agregar la misma patente, el nuevo tiene otro `id`, otra dirección y ningún service (CL12).
- Corregir la patente no cambia el `id`: el vehículo sigue en su lugar y en su dirección (FR-006, FR-007).

### services

Sin cambios. Cada service pertenece a un solo vehículo por `vehicle_id` y no se puede pasar a otro: ninguna operación cambia `vehicle_id`.

## Migración 0003

`server/migrations/0003_varios_vehiculos.sql`. El runner de v2 la aplica al arrancar, en la misma transacción que las demás pendientes (research R8). Sin comentarios, como todo el código (CLAUDE.md):

```sql
ALTER TABLE accounts ADD COLUMN vehicle_count smallint NOT NULL DEFAULT 0 CHECK (vehicle_count BETWEEN 0 AND 20);
UPDATE accounts SET vehicle_count = 1 WHERE id IN (SELECT account_id FROM vehicles);
ALTER TABLE vehicles DROP CONSTRAINT vehicles_account_id_key;
ALTER TABLE vehicles ADD COLUMN request_id uuid;
UPDATE vehicles SET request_id = gen_random_uuid();
ALTER TABLE vehicles ALTER COLUMN request_id SET NOT NULL;
ALTER TABLE vehicles ADD CONSTRAINT vehicles_account_id_plate_key UNIQUE (account_id, plate);
ALTER TABLE vehicles ADD CONSTRAINT vehicles_account_id_request_id_key UNIQUE (account_id, request_id);
```

- `vehicles_account_id_key` es el nombre que PostgreSQL le puso a la `UNIQUE` de `0001_init.sql`. El test de la migración lo comprueba.
- No cambia ningún `id` ni ningún service: el vehículo de cada cuenta de v2 queda primero en "Mis vehículos" con todos sus services (FR-011, SC-007).
- v2 tenía como máximo un vehículo por cuenta, así que el índice `(account_id, plate)` se crea sin conflictos.

## Validación en el server

Sigue la tabla de [v2](../002-cuentas-sincronizacion/data-model.md#validación-en-el-server). `plate`, `requestId` e ids en la URL se aceptan y se rechazan igual que en v2. Lo nuevo:

| Dato                              | Regla                                                                                                                          |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `requestId` en `POST /api/vehicles` | Obligatorio, UUID en minúsculas, el mismo patrón que el de los services. Otro texto → `400 invalidPayload`                   |
| Patente repetida en la cuenta     | `409 plateTaken`, al agregar y al corregir (RN2). Con 20 vehículos y la patente repetida, `409 vehicleLimitReached` (RN1)      |
| Vehículo número 21                | `409 vehicleLimitReached` (RN1, CL3, CL5, CL10)                                                                               |

## Operaciones

"S" es la validación de la sesión de v2. Cada operación usa una cantidad fija de sentencias, que no depende de cuántos vehículos ni cuántos services haya. Los services siguen con las sentencias de v2 (cargar, editar y eliminar), que ya filtran por vehículo y por cuenta.

| Operación                                    | Sentencias                | Forma                                                                                                                                                                                                                                                                                                                                                                                                          |
| -------------------------------------------- | ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Traer la cuenta y sus vehículos (`GET /api/me`) | S + 1                  | `SELECT a.email, COALESCE((SELECT json_agg(json_build_object('id', v.id, 'plate', v.plate, 'recordCount', (SELECT count(*) FROM services s WHERE s.vehicle_id = v.id)) ORDER BY v.id) FROM vehicles v WHERE v.account_id = a.id), '[]'::json) AS vehicles FROM accounts a WHERE a.id = $1`. Sin fila → `sessionClosed`, como en v2                                                                                |
| Traer un vehículo (`GET /api/vehicles/:id`)  | S + 1                     | `SELECT v.id, v.plate, COALESCE((SELECT json_agg(json_build_object('id', s.id, 'date', s.date, 'km', s.km, 'workDone', s.work_done, 'costCents', s.cost_cents) ORDER BY s.id) FROM services s WHERE s.vehicle_id = v.id), '[]'::json) AS records FROM vehicles v WHERE v.id = $1 AND v.account_id = $2`. Sin fila → `vehicleNotFound`                                                                         |
| Agregar un vehículo                          | S + 1 (S + 2 si no agrega) | (1) CTE `a`: `UPDATE accounts SET vehicle_count = vehicle_count + 1 WHERE id = $1 AND vehicle_count < $4 RETURNING id` → `INSERT INTO vehicles (account_id, plate, request_id) SELECT id, $2, $3 FROM a RETURNING id, plate`. Con fila → `201`. (2) Sin fila, o con 23505 (la sentencia entera se deshace): `SELECT id, plate FROM vehicles WHERE account_id = $1 AND request_id = $2`. Con fila → `200` (repetición). Sin fila → `plateTaken` si hubo 23505, o `vehicleLimitReached` si no (research R2–R4) |
| Corregir la patente                          | S + 1                     | `UPDATE vehicles SET plate = $3 WHERE id = $1 AND account_id = $2 RETURNING id, plate`, como en v2. Sin fila → `vehicleNotFound`. 23505 → `plateTaken` y queda la anterior (CL2). La misma patente → se guarda igual (CL9)                                                                                                                                                                                       |
| Eliminar un vehículo                         | S + 1                     | CTE `d`: `DELETE FROM vehicles WHERE id = $1 AND account_id = $2 RETURNING account_id` → `UPDATE accounts SET vehicle_count = vehicle_count - 1 WHERE id IN (SELECT account_id FROM d)`. Borra sus services en cascada. Con 0 filas, `204` y el contador no cambia (CL14)                                                                                                                                      |
| Eliminar la cuenta                           | Como en v2                | La cascada de `DELETE FROM accounts` borra todos sus vehículos con sus services (FR-010)                                                                                                                                                                                                                                                                                                                        |

`$4` es `MAX_VEHICLES` (20). El 23505 se reconoce con `dbErrorHelper.isUniqueViolation` (research R3).

### Cambios desde dos dispositivos (RN5)

Se suman a la tabla de R7 de v2. Cada caso se resuelve con una sola sentencia y los bloqueos de fila de PostgreSQL en READ COMMITTED.

| Caso                                                          | Cómo se resuelve                                                                                                                                                         |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| La misma patente agregada desde los dos (CA14, CL4)           | `vehicles_account_id_plate_key` deja pasar a una. La otra recibe 23505, no encuentra su `requestId` y responde `plateTaken`                                              |
| Con 19 vehículos, un alta desde cada uno (CL5)                | El segundo `UPDATE accounts` espera al primero, vuelve a evaluar `vehicle_count < 20` sobre la fila confirmada y no inserta: `vehicleLimitReached`                        |
| Dos patentes distintas sin pasar de 20 (CL15)                 | Las dos suben el contador una después de la otra y se insertan. El `id` sale después del bloqueo, así que es el orden en que llegaron a la cuenta                         |
| Dos correcciones del mismo vehículo (CL16)                    | El `UPDATE` de la fila del vehículo se ordena por su bloqueo: queda la última                                                                                            |
| Una corrección y un alta a la misma patente (CL16)            | El índice deja pasar a la primera. La otra responde `plateTaken`                                                                                                         |
| Services en vehículos distintos (RN5)                         | Dos `INSERT` independientes, cada uno con su `vehicle_id`                                                                                                                |
| Cambio sobre un vehículo eliminado desde el otro (CA15, CL6)  | Las sentencias de services, corregir y traer un vehículo no encuentran el vehículo con ese `id` en la cuenta → `vehicleNotFound`                                          |
| Eliminar dos veces el mismo vehículo (CL14)                   | El segundo `DELETE` espera, no encuentra la fila y no baja el contador: `204`                                                                                            |
| Eliminar la cuenta y uno de sus vehículos a la vez            | Interbloqueo que PostgreSQL detecta y resuelve cancelando una de las dos. No deja nada a medias (research R5)                                                            |

## Estados

```text
Vehículo (por cuenta)
  (no existe) ── Agregar, patente válida, libre en la cuenta, cuenta con menos de 20 ─► existe, sin services, al final de la lista (FR-002, RN3)
  (no existe) ── Agregar con 20 vehículos (con o sin patente repetida) ───────────────► sin cambios + vehicleLimitReached (RN1, CL3, CL10)
  (no existe) ── Agregar una patente que ya está en la cuenta ─────────────────────────► sin cambios + plateTaken (RN2, CL1)
  existe ── Agregar otra vez con el mismo requestId ────────────────────────────────────► sin cambios + 200 con ese vehículo (research R4)
  existe ── Corregir a una patente libre o a la misma ──────────────────────────────────► misma fila, mismo id y lugar, patente nueva (FR-007, CL9)
  existe ── Corregir a la patente de otro vehículo de la cuenta ────────────────────────► sin cambios + plateTaken (RN2, CL2)
  existe ── Eliminar ───────────────────────────────────────────────────────────────────► (borrado con sus services; vehicle_count − 1) (FR-008)
  (no existe) ── Eliminar ──────────────────────────────────────────────────────────────► sin cambios + 204 (CL14)
  (no existe) ── Abrir su dirección, cargar, editar, corregir o descargar ───────────────► vehicleNotFound (CL8, CL13, RN5)
  cualquiera ── Eliminar la cuenta ─────────────────────────────────────────────────────► (borrado con la cuenta) (FR-010)

Cuenta: vehicle_count
  n < 20 ── Agregar ─────► n + 1
  20 ── Agregar ────────► 20 + vehicleLimitReached
  n > 0 ── Eliminar uno ─► n − 1
```

Los services siguen los estados de [v1](../001-libreta-services/data-model.md#cambios-de-estado) y [v2](../002-cuentas-sincronizacion/data-model.md#estados), dentro de cada vehículo.

## Client

Los tipos viven en `client/src/types/` y siguen los nombres de la API ([contracts/api.md](./contracts/api.md#objetos)):

| Tipo             | Forma                                                                            | Dónde se usa                                                     |
| ---------------- | -------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `VehicleSummary` | `{ id: number; plate: string; recordCount: number }`                             | La lista de "Mis vehículos"                                       |
| `Me`             | `{ email: string; vehicles: VehicleSummary[] }`                                  | Respuesta de `GET /api/me`                                        |
| `Vehicle`        | `{ id: number; plate: string; records: ServiceRecord[] }`, igual que en v2       | El vehículo abierto, la lista de services y la libreta            |
| `ServiceRecord`  | Igual que en v1 y v2                                                             | Sin cambios                                                       |

El estado de `GuanteraProvider`, cuándo se pide cada cosa y los tipos de resultado de sus acciones (`ListResult`, `OpenResult` y `AddVehicleResult`) están en [research R10](./research.md#r10-client-qué-se-pide-y-cuándo-fr-014-fr-015-rn4) y [contracts/ui.md](./contracts/ui.md#estado-y-pedidos).
