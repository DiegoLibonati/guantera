# Data Model: Guantera v9 — Kilometraje actual

**Spec**: [spec.md](./spec.md) · **Plan**: [plan.md](./plan.md) · **Decisiones**: [research.md](./research.md) · **Base**: data model de [v6](../006-mi-perfil/data-model.md), [v5](../005-listas-paginadas/data-model.md), [v3](../003-varios-vehiculos/data-model.md) y [v2](../002-cuentas-sincronizacion/data-model.md)

v9 agrega un dato al vehículo: el kilometraje actual y su fecha (Key Entities de la spec). Las cuentas, sesiones, services, el registro de actividad y el límite de emails siguen como en v8. No se guarda el historial de valores anteriores (RN1).

## Glosario: spec → código

| Spec | Server | Client |
| --- | --- | --- |
| Kilometraje actual (Key Entities, RN1) | `vehicles.current_km` | `currentMileage.km` (`CurrentMileage`) |
| Fecha del kilometraje actual | `vehicles.current_km_date` | `currentMileage.date` (`AAAA-MM-DD`) |
| "Sin cargar" | Las dos columnas en `NULL` | `currentMileage === null` |
| Actualizarlo a mano (RN2) | `PUT /api/vehicles/:vehicleId/mileage` → `VehicleDAO.updateMileage` | `UpdateMileagePage` en `#/vehicles/:vehicleId/mileage`; `updateMileage` del provider |
| Subida automática (RN3) | Paso `raised` de `ServiceRecordDAO.create` y `ServiceRecordDAO.update` | — (llega con la vista pedida otra vez) |
| Tarjeta de la pantalla del vehículo (RN4) | `currentMileage` de `POST .../services/search` | `MileageCard` en `VehiclePage` |
| Tarjeta de "Mis vehículos" (RN5) | `currentMileage` de cada vehículo de `GET /api/me` | `.vehicle-card__mileage` en `VehicleCard` |
| Portada de la libreta (RN6) | `currentMileage` de `GET /api/vehicles/:vehicleId` | `CoverPage.mileage` de `buildLogbookContent` |
| "Hoy" (Assumptions) | Validada con `dateHelper.isValidServiceDate` | `getToday()` |

## Constantes y tipos

- **Server**:
  - `server/src/types/app.ts` suma `CurrentMileage { km: number; date: string }`. `Vehicle`, `VehicleSummary` y `VehicleRecordsPage` suman `currentMileage: CurrentMileage | null`.
  - `KM_MAX` (`vars.constant.ts`) ya existe y no cambia. Ningún código nuevo en `codes.constant.ts`: se usan `invalidPayload` y `vehicleNotFound`.
  - Los esquemas suman `CurrentMileageSchema` (`me.schema.ts`, junto a `LastRecordSchema`, para que lo usen `me`, `service_record` y `vehicle` sin importarse en círculo) y `MileageBody` (`vehicle.schema.ts`).
- **Client**:
  - `client/src/types/app.ts` suma `CurrentMileage`; `Vehicle`, `VehicleSummary` y `VehicleRecordsPage` suman `currentMileage`; `CoverPage` suma `mileage: string | null`; `ToastKey` suma `"mileageUpdated"`.
  - `types/contexts.ts` suma `updateMileage: (km: number, date: string) => Promise<ActionResult>`, y `types/props.ts`, `MileageCardProps`.
  - `KM_MAX` (`vars.ts`) ya existe. Los textos nuevos están en [contracts/ui.md](./contracts/ui.md#textos).

## Migración 0006

`server/migrations/0006_kilometraje_actual.sql`, que aplica el runner de v2 al arrancar, en la misma transacción que las demás pendientes (research R1, R2):

```sql
ALTER TABLE vehicles
  ADD COLUMN current_km integer CHECK (current_km BETWEEN 0 AND 2000000),
  ADD COLUMN current_km_date date CHECK (current_km_date >= DATE '1900-01-01'),
  ADD CONSTRAINT vehicles_current_km_pair_check
    CHECK ((current_km IS NULL) = (current_km_date IS NULL));

UPDATE vehicles v SET current_km = s.km, current_km_date = s.date
FROM (
  SELECT DISTINCT ON (vehicle_id) vehicle_id, km, date
  FROM services
  ORDER BY vehicle_id, km DESC, date DESC
) s
WHERE v.id = s.vehicle_id;
```

### `vehicles` después de 0006

| Columna | Tipo | Regla |
| --- | --- | --- |
| `id`, `account_id`, `plate`, `request_id` | Como en v3 | Sin cambios |
| `current_km` | `integer`, admite `NULL` | Entre 0 y 2.000.000, como `services.km` (RN2) |
| `current_km_date` | `date`, admite `NULL` | Desde el 01/01/1900, como `services.date` |
| — | `vehicles_current_km_pair_check` | Las dos cargadas o las dos en `NULL` |

- **Ciclo de vida** (RN1): arranca en `NULL` al agregar el vehículo (`VehicleDAO.add` no cambia) o con el service de más kilómetros al migrar (FR-008). Después solo cambia con la carga a mano o con la subida de un service, y nunca vuelve a `NULL`. Se mantiene al corregir la patente (CL8) y se borra con el vehículo y con la cuenta, por la cascada de v3.
- **Copias** (v2): `pg_dump` ya incluye las columnas nuevas. `backup.sh`, `restore.sh` y los tombstones no cambian.
- **Sembrados** (`load/seed.ts`): suma, después de los services, el `UPDATE` de la migración, limitado a los vehículos de las cuentas `carga-%@guantera.test` (research R14). Los tests que insertan services con SQL directo no suben el kilometraje: el que lo necesite lo fija con un `UPDATE` propio.

## Actualizar el kilometraje — `PUT /api/vehicles/:vehicleId/mileage`

`VehicleDAO.updateMileage(vehicleId, accountId, km, date)`, una sentencia (research R3):

```sql
UPDATE vehicles SET current_km = $3, current_km_date = $4
WHERE id = $1 AND account_id = $2
RETURNING current_km AS km, current_km_date AS date
```

- Sin fila: el vehículo no existe, es de otra cuenta o se eliminó → `vehicleNotFound` (RN7).
- Con fila: devuelve `{ km, date }`, lo guardado. Pisa el valor anterior aunque sea mayor o igual (CL1, CA6). Dos a la vez: queda el que se aplicó después (CL6).

`VehicleService.updateMileage(account, vehicleId, { km, date })` rechaza con `invalidPayload` la fecha que no pasa `dateHelper.isValidServiceDate` antes de llamar al DAO (research R4).

## Agregar un service — `ServiceRecordDAO.create`

Suma el paso `raised` a la sentencia de v3; el resto no cambia (research R5):

```sql
WITH v AS (
  SELECT id FROM vehicles WHERE id = $1 AND account_id = $2
), ins AS (
  INSERT INTO services (vehicle_id, request_id, date, km, work_done, cost_cents)
  SELECT v.id, $3::uuid, $4::date, $5::integer, $6::text, $7::bigint FROM v
  ON CONFLICT (vehicle_id, request_id) DO NOTHING
  RETURNING id, date, km, work_done, cost_cents
), raised AS (
  UPDATE vehicles SET current_km = ins.km, current_km_date = ins.date
  FROM ins
  WHERE vehicles.id = $1
    AND (vehicles.current_km IS NULL OR vehicles.current_km < ins.km)
), found AS (
  -- igual que en v3
)
SELECT ...  -- igual que en v3
```

| Situación | `ins` | `raised` | Kilometraje actual |
| --- | --- | --- | --- |
| Service de 55.000 km con 52.300 actuales (CA8) | 1 fila | Actualiza | 55.000, con la fecha del service |
| Service de 45.000 km con 52.300 actuales (CA9) | 1 fila | 0 filas | Sigue en 52.300, con su fecha |
| Primer service, de 30.000 km, sin kilometraje (CA11) | 1 fila | Actualiza | 30.000, con la fecha del service |
| Service de 0 km sin kilometraje (CL17) | 1 fila | Actualiza | 0, con la fecha del service |
| Mismos kilómetros que el actual (CL12) | 1 fila | 0 filas | No cambia, ni su fecha |
| Más kilómetros y una fecha anterior a la del actual (CL2) | 1 fila | Actualiza | El del service, con la fecha del service |
| Reintento con el mismo `requestId` | 0 filas | 0 filas | No cambia, aunque después se haya bajado a mano |
| Vehículo eliminado a la vez | — | 0 filas | La clave foránea falla (`23503`) → `vehicleNotFound`, como en v3 |

Los comentarios del bloque son de este documento: el código de Guantera no lleva comentarios (CLAUDE.md).

## Editar un service — `ServiceRecordDAO.update`

La edición bloquea primero el vehículo, lee los kilómetros guardados con el service bloqueado y suma `raised` (research R6):

```sql
WITH v AS (
  SELECT id FROM vehicles WHERE id = $1 AND account_id = $2
  FOR NO KEY UPDATE
), u AS (
  UPDATE services s SET date = $4, km = $5, work_done = $6, cost_cents = $7
  FROM (
    SELECT id, km FROM services
    WHERE id = $3 AND vehicle_id IN (SELECT id FROM v)
    FOR UPDATE
  ) old
  WHERE s.id = old.id
  RETURNING s.id, s.date, s.km, s.work_done, s.cost_cents, old.km AS previous_km
), raised AS (
  UPDATE vehicles SET current_km = u.km, current_km_date = u.date
  FROM u
  WHERE vehicles.id = $1
    AND u.km <> u.previous_km
    AND (vehicles.current_km IS NULL OR vehicles.current_km < u.km)
)
SELECT EXISTS (SELECT 1 FROM v) AS vehicle_found, u.id, u.date, u.km, u.work_done, u.cost_cents
FROM (VALUES (1)) AS one (x) LEFT JOIN u ON true
```

| Situación | `u.km <> previous_km` | Kilometraje actual |
| --- | --- | --- |
| 40.000 a mano; un service de 55.000 cambia solo "Qué se hizo" (escenario 5 de la User Story 2) | No | Sigue en 40.000 |
| El mismo service pasa a 55.100 km (CL3) | Sí | 55.100, con la fecha del service después de la edición |
| Solo cambia la fecha, "Qué se hizo" o el costo del service que lo hizo subir (CL9) | No | No cambia, ni su fecha |
| Se le bajan los kilómetros (CL4) | Sí | No baja |
| Cambian los kilómetros, pero quedan iguales o por debajo del actual | Sí | No cambia |
| Otro dispositivo le había cambiado los kilómetros (RN7) | Se compara contra lo guardado al aplicar | Según esa comparación |
| El service no existe o es de otro vehículo | — (`u` vacío) | No cambia; `serviceNotFound`, como en v3 |
| Se elimina el vehículo o la cuenta al mismo tiempo | — | La edición espera al vehículo. Si se eliminó, `v` viene vacío y responde `vehicleNotFound` |

**Orden de los bloqueos**: `v` bloquea el vehículo antes de tocar el service. Eliminar el vehículo o la cuenta bloquea el vehículo y, por la cascada, sus services. Con el orden al revés, las dos sentencias se esperarían entre sí y PostgreSQL cortaría una con `40P01`. `FOR NO KEY UPDATE` no choca con el `FOR KEY SHARE` de la clave foránea de un alta.

## Eliminar un service — `ServiceRecordDAO.delete`

Sin cambios: no toca `vehicles`. El kilometraje actual nunca baja al eliminar (CA10).

## Lecturas que suman `currentMileage`

Cada una suma las dos columnas a la fila del vehículo que ya lee, sin consultas ni `JOIN` nuevos (research R8). El objeto se arma igual en las tres:

```sql
CASE WHEN v.current_km IS NULL THEN NULL
  ELSE json_build_object('km', v.current_km, 'date', v.current_km_date) END
```

| Sentencia | Cambio |
| --- | --- |
| `VehicleDAO.findMe` | La subconsulta de la página de vehículos suma `current_km, current_km_date`, y el `json_build_object` de cada vehículo, `'currentMileage'` |
| `ServiceRecordDAO.search` | `v` suma las dos columnas, y el `SELECT` final, `AS "currentMileage"` |
| `VehicleDAO.findById` | El `SELECT` suma `AS "currentMileage"` |
| `VehicleDAO.add`, `updatePlate`, `delete` | Sin cambios. `updatePlate` no toca el kilometraje (CL8) |

## Validación de los pedidos

| Pedido | Campo | Regla del esquema (si no, `400 invalidPayload`) | Regla del service (`400 invalidPayload`) |
| --- | --- | --- | --- |
| `PUT /api/vehicles/:vehicleId/mileage` | `vehicleId` | Como en v3 (`idHelper.parseId`) | — |
| | `km` | Entero entre 0 y 2.000.000 (no acepta `null` ni decimales) | — |
| | `date` | Texto de hasta 10 caracteres | `dateHelper.isValidServiceDate` |

Cuerpo con `additionalProperties: false` y `Content-Type: application/json` (si no, `415`), como los demás.

## Estado del client

### `GuanteraProvider`

Suma a lo de v8 (research R13):

| Campo o función | Qué es |
| --- | --- |
| `vehicle.currentMileage` | El kilometraje del vehículo abierto, como lo trajo la última búsqueda o como lo dejó `updateMileage` |
| `vehicleList.vehicles[i].currentMileage` | El de cada vehículo de la página de "Mis vehículos" |
| `updateMileage(km, date)` | `PUT` del kilometraje. Si sale bien, cambia `vehicle.currentMileage` con la respuesta y devuelve `{ ok: true }`. Si no, `fail` lo traduce a `vehicleNotFound`, `sessionClosed` o `network` |
| `emptyRecordsPage(id, plate, currentMileage)` | Suma el kilometraje: `null` al agregar un vehículo y el de la respuesta en `fetchLatest` |

### Ventana "Actualizar kilometraje"

| Estado | Qué es |
| --- | --- |
| `km` | Lo escrito. Arranca con `groupThousands(vehicle.currentMileage.km)` o vacío, y no se borra con ningún error (CL7) |
| `error` | La clave de `parseKm` (`kmRequired`, `kmInvalid`, `kmTooHigh`), que reemplaza a la pista |
| `saveError` | "No se pudo guardar…" al lado de los botones, sin conexión |
| `pending` y `pendingRef` | Si está guardando. `Window` no se cierra mientras tanto ([007]) |

| Evento | Después |
| --- | --- |
| "Guardar" con un error de `parseKm` | El mensaje debajo del campo y el foco en el campo. No se manda nada (CA4, CL5) |
| El `PUT` responde `200` | `goBack` a la pantalla con su `search`, foco en "Actualizar kilometraje" y aviso "Kilometraje actualizado." (CA2) |
| `vehicleNotFound` | Aviso "Este vehículo fue eliminado desde otro dispositivo." y "Mis vehículos" con `replace` (RN7) |
| `network` | "No se pudo guardar. Revisá tu conexión e intentá de nuevo." y la ventana sigue abierta (CL7) |
| `sessionClosed` | "Iniciá sesión" con "Tu sesión se cerró…", como en las demás ventanas |
