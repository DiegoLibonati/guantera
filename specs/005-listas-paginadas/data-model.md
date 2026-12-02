# Data Model: Guantera v5 — Listas paginadas

**Spec**: [spec.md](./spec.md) · **Plan**: [plan.md](./plan.md) · **Decisiones**: [research.md](./research.md) · **Base**: data model de [v4](../004-diseno-busqueda/data-model.md) y [v3](../003-varios-vehiculos/data-model.md)

v5 no agrega datos: las tablas y columnas de v3 siguen igual, y la página no se guarda en ningún lado (Key Entities de la spec). Este documento dice cómo se arman las páginas, el índice que las sostiene y dónde vive cada cosa en el client.

## Glosario: spec → código

| Spec                                               | Server                                                       | Client                                                                        |
| -------------------------------------------------- | ------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| Página de "Mis vehículos" (RN2)                    | `VehicleDAO.findMe(accountId, page)` → `Me`                 | `vehicleList` de `GuanteraProvider` (`VehicleList`)                           |
| Página de services (RN2) y resultados (FR-006)     | `ServiceRecordDAO.search(…)` → `VehicleRecordsPage`         | `vehicle` de `GuanteraProvider` (`VehicleRecordsPage`)                        |
| "Página X de Y"                                    | `page` y `pageCount`                                         | `Paginator` con `page` y `pageCount`                                          |
| Total de vehículos (FR-007, máximo de 20)          | `vehicleCount` (`accounts.vehicle_count`)                    | `vehicleList.vehicleCount`                                                    |
| Cantidad de services, "Último", años del filtro    | `recordCount`, `lastRecord`, `years`                         | `vehicle.recordCount`, `vehicle.lastRecord`, `vehicle.years`                  |
| Contador "Mostrando X de Y services"               | `matchCount` de `recordCount`                                | `formatFilterCount(vehicle.matchCount, vehicle.recordCount)`                  |
| Búsqueda (lo que se escribe)                       | `query` en el cuerpo → `searchHelper.toSearchTerms` → `text[]` | `query` en `VehiclePage`; `recordsQuery`, la de la respuesta que se ve        |
| Año elegido                                        | `year` pedido; `year` aplicado en la respuesta (R4)          | `year` en `VehiclePage` (texto del `<select>`); `vehicle.year`, el aplicado   |
| Vista (página + búsqueda + año)                    | Cuerpo de `services/search`                                  | `RecordsView`; la última pedida, en una ref de `GuanteraProvider`             |
| Estado de la lista mientras espera (RN7)           | —                                                            | `recordsStatus` (`loading`, `ready`, `error`) y el estado de `MyVehiclesPage` |
| Página y año de la dirección (RN4, 2026-12-02)     | `?page=N` y el cuerpo de `services/search`, sin cambios      | `ListView` (`{ page, year }`), `?pagina=N&anio=AAAA` con `listAddress` y `useListAddress` |

## Tamaños y reglas

Constantes en `server/src/constants/vars.constant.ts`:

| Constante                | Valor     | Uso                                                                          |
| ------------------------ | --------- | ---------------------------------------------------------------------------- |
| `VEHICLES_PAGE_SIZE`     | `12`      | Vehículos por página (RN2)                                                   |
| `RECORDS_PAGE_SIZE`      | `10`      | Services por página, también en los resultados (RN2)                         |
| `MAX_PAGE`               | `999_999` | Página más alta que se acepta. Cualquier página de más se corrige con RN6    |
| `SEARCH_QUERY_MAX_CHARS` | `500`     | Largo máximo de `query`, el de "Qué se hizo" (research R3)                   |
| `MIN_SEARCH_YEAR`        | `1900`    | Año más bajo que se acepta, el de `MIN_DATE_ISO`                             |
| `MAX_SEARCH_YEAR`        | `9999`    | Año más alto que se acepta. Un año sin services se trata con R4              |

El client no conoce los tamaños: `pageCount` llega en cada respuesta. Suma `SEARCH_DEBOUNCE_MS = 300` y `SEARCH_QUERY_MAX_CHARS = 500` en `client/src/constants/vars.ts`.

Reglas que aplica el server en la misma sentencia (research R4):

- `pageCount = máx(1, ⌈total / tamaño⌉)`: una lista vacía tiene una página.
- `page = mín(página pedida, pageCount)` (RN6).
- `year` se aplica solo si el vehículo tiene algún service ese año. Si no tiene, `year` es `null` y `page` es `1` (RN4, CL10, CL16). La búsqueda se sigue aplicando.
- Sin búsqueda ni año, `matchCount` es igual a `recordCount`.

## Migración 0004

`server/migrations/0004_listas_paginadas.sql`, que aplica el runner de v2 al arrancar:

```sql
CREATE INDEX services_vehicle_id_list_order_idx ON services (vehicle_id, date DESC, km DESC, id DESC);
```

Es el orden de RN3 (research R5). No cambia ninguna columna ni restricción, y el `UNIQUE (vehicle_id, request_id)` sigue para el alta idempotente.

## Página de "Mis vehículos" — `GET /api/me?page=N`

```ts
interface VehicleList {
  vehicleCount: number;
  page: number;
  pageCount: number;
  vehicles: VehicleSummary[];
}

interface Me extends VehicleList {
  email: string;
}
```

`VehicleSummary` no cambia (`id`, `plate`, `recordCount`, `lastRecord`). `VehicleDAO.findMe` sigue siendo una sentencia. `vehicle_count` y las filas de `vehicles` se leen en la misma foto, y como agregar y eliminar los mueven juntos (v3), el total y la página nunca se contradicen:

```sql
WITH a AS (
  SELECT id, email, vehicle_count,
    GREATEST(1, ceil(vehicle_count / 12.0))::int AS page_count
  FROM accounts WHERE id = $1
), p AS (
  SELECT LEAST($2::int, page_count) AS page FROM a
)
SELECT a.email, a.vehicle_count AS "vehicleCount", p.page, a.page_count AS "pageCount",
  COALESCE((
    SELECT json_agg(json_build_object(
      'id', v.id, 'plate', v.plate,
      'recordCount', (SELECT count(*) FROM services s WHERE s.vehicle_id = v.id),
      'lastRecord', (SELECT json_build_object('date', s.date, 'km', s.km)
                     FROM services s WHERE s.vehicle_id = v.id
                     ORDER BY s.date DESC, s.km DESC, s.id DESC LIMIT 1)
    ) ORDER BY v.id)
    FROM (SELECT id, plate FROM vehicles WHERE account_id = a.id
          ORDER BY id LIMIT 12 OFFSET (SELECT (page - 1) * 12 FROM p)) v
  ), '[]'::json) AS vehicles
FROM a, p
```

Es un esquema: la forma exacta la fijan los tests de [research R15](./research.md#r15-pruebas), y los `12` salen de `VEHICLES_PAGE_SIZE`, como parámetro. Sin filas, la cuenta ya no existe → `sessionClosed`, como en v3. Si PostgreSQL no aceptara la subconsulta dentro del `OFFSET`, la página se calcula con `row_number()` sobre los vehículos de la cuenta, que son 20 como mucho.

## Página de services — `POST /api/vehicles/:vehicleId/services/search`

```ts
interface RecordsView {
  page: number;
  query: string;
  year: number | null;
}

interface VehicleRecordsPage {
  id: number;
  plate: string;
  recordCount: number;
  lastRecord: LastRecord | null;
  years: number[];
  year: number | null;
  matchCount: number;
  page: number;
  pageCount: number;
  records: ServiceRecord[];
}
```

- `RecordsView` es el cuerpo del pedido. En el server, `query` se convierte en `terms: string[]` con `searchHelper.toSearchTerms` antes de llegar al DAO.
- `recordCount`, `lastRecord` y `years` salen de todos los services del vehículo, sin búsqueda ni año (FR-007). `years` va de mayor a menor, como `getRecordYears` de v4.
- `matchCount` y `pageCount` salen de los services que cumplen la búsqueda y el año aplicado.
- `records` tiene hasta 10 services de la página aplicada, en el orden de RN3. `ServiceRecord` no cambia.

`ServiceRecordDAO.search(vehicleId, accountId, page, terms, year)` es una sentencia:

```sql
WITH v AS (
  SELECT id, plate FROM vehicles WHERE id = $1 AND account_id = $2
), y AS (
  SELECT $4::int AS year
  WHERE EXISTS (
    SELECT 1 FROM services s, v
    WHERE s.vehicle_id = v.id
      AND s.date >= make_date($4::int, 1, 1) AND s.date < make_date($4::int + 1, 1, 1)
  )
), m AS (
  SELECT s.id, s.date, s.km, s.work_done, s.cost_cents
  FROM services s, v
  WHERE s.vehicle_id = v.id
    AND (NOT EXISTS (SELECT 1 FROM y)
         OR (s.date >= make_date((SELECT year FROM y), 1, 1)
             AND s.date < make_date((SELECT year FROM y) + 1, 1, 1)))
    AND NOT EXISTS (
      SELECT 1 FROM unnest($5::text[]) AS t (term)
      WHERE strpos(lower(regexp_replace(normalize(s.work_done, NFD), '[̀-ͯ]', '', 'g')
                         COLLATE "pg_c_utf8"), t.term) = 0
    )
), c AS (
  SELECT count(*)::int AS match_count, GREATEST(1, ceil(count(*) / 10.0))::int AS page_count FROM m
), p AS (
  SELECT CASE WHEN $4::int IS NOT NULL AND NOT EXISTS (SELECT 1 FROM y) THEN 1
              ELSE LEAST($3::int, c.page_count) END AS page,
         c.match_count, c.page_count
  FROM c
)
SELECT v.id, v.plate,
  (SELECT count(*)::int FROM services s WHERE s.vehicle_id = v.id) AS "recordCount",
  (SELECT json_build_object('date', s.date, 'km', s.km) FROM services s WHERE s.vehicle_id = v.id
   ORDER BY s.date DESC, s.km DESC, s.id DESC LIMIT 1) AS "lastRecord",
  COALESCE((SELECT json_agg(ys.year ORDER BY ys.year DESC)
            FROM (SELECT DISTINCT extract(year FROM s.date)::int AS year
                  FROM services s WHERE s.vehicle_id = v.id) ys), '[]'::json) AS years,
  (SELECT year FROM y) AS year,
  p.match_count AS "matchCount", p.page, p.page_count AS "pageCount",
  COALESCE((SELECT json_agg(json_build_object('id', r.id, 'date', r.date, 'km', r.km,
                    'workDone', r.work_done, 'costCents', r.cost_cents)
                    ORDER BY r.date DESC, r.km DESC, r.id DESC)
            FROM (SELECT * FROM m ORDER BY date DESC, km DESC, id DESC
                  LIMIT 10 OFFSET (SELECT (page - 1) * 10 FROM p)) r), '[]'::json) AS records
FROM v, p
```

- Sin filas: el vehículo no está en la cuenta → `vehicleNotFound`.
- `$5` llega `'{}'` sin búsqueda: `NOT EXISTS` sobre un arreglo vacío deja pasar todo.
- El rango `[̀-ͯ]` se escribe con la barra escapada en el `.ts`, para que lo lea PostgreSQL y no JavaScript. La paridad con `searchHelper.normalizeSearchText` la garantiza un test (research R3).
- Como el de "Mis vehículos", es un esquema: los tamaños van como parámetro, y los tests de R15 fijan la forma final.

## Un service — `GET /api/vehicles/:vehicleId/services/:serviceId`

`ServiceRecordDAO.findById(vehicleId, accountId, serviceId)`, una sentencia con el patrón de `update` de v2, que distingue vehículo y service:

```sql
WITH v AS (SELECT id FROM vehicles WHERE id = $1 AND account_id = $2)
SELECT EXISTS (SELECT 1 FROM v) AS vehicle_found, s.id, s.date, s.km, s.work_done, s.cost_cents
FROM (VALUES (1)) AS one (x)
LEFT JOIN services s ON s.id = $3 AND s.vehicle_id IN (SELECT id FROM v)
```

`vehicle_found` falso → `vehicleNotFound`; service nulo → `serviceNotFound`.

## Búsqueda: de lo escrito a las palabras

Idéntico en `client/src/helpers/searchTerms.ts` (`searchTerms`) y `server/src/helpers/search.helper.ts` (`searchHelper`):

```text
normalizeSearchText(texto) = texto.normalize("NFD") sin \p{M}, en minúsculas
toSearchTerms(búsqueda)    = normalizeSearchText(búsqueda) separado por espacios, sin vacíos
```

- **Server**: arma las palabras para el DAO.
- **Client**: decide si hay búsqueda (para el contador y "Sin resultados") y si cambiaron las palabras (research R10). Ya no filtra: `filterServiceRecords.ts` se reemplaza por `searchTerms.ts`, y `sortServiceRecordsForList` se borra porque ordena el server. La libreta sigue con `sortServiceRecordsForLogbook`.

## Validación de los pedidos

| Pedido                    | Campo        | Regla (si no, `400 invalidPayload`)                                                                 |
| ------------------------- | ------------ | --------------------------------------------------------------------------------------------------- |
| `GET /api/me`             | `page`       | Opcional. Texto `^[1-9][0-9]{0,5}$`. No se admite ningún otro parámetro                             |
| `services/search`         | `page`       | Entero de 1 a `MAX_PAGE`                                                                            |
|                           | `query`      | Texto de hasta `SEARCH_QUERY_MAX_CHARS`. Puede ser vacío o tener solo espacios (= sin búsqueda)     |
|                           | `year`       | `null` o entero de `MIN_SEARCH_YEAR` a `MAX_SEARCH_YEAR`                                            |
|                           | (el cuerpo)  | Los tres campos son obligatorios, sin campos de más, `Content-Type: application/json` (o `415`)    |
| `services/:serviceId`     | `:serviceId` | Como en v2: entero de 1 a 2^53 − 1                                                                  |

`query` no se normaliza antes de mandarla: no se guarda, así que no aplica la regla de "el server rechaza lo que no esté normalizado". El server la normaliza él mismo.

## Estado del client

### `GuanteraProvider`

| Campo o función                     | Qué es                                                                                                                                                                                    |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `vehicleList`                       | La última página de "Mis vehículos" que llegó (`VehicleList`). Reemplaza a `vehicles`                                                                                                     |
| `vehicle`                           | La última `VehicleRecordsPage` que llegó, o `null` fuera de la pantalla de un vehículo                                                                                                    |
| `recordsQuery`                      | `query` de la vista que produjo `vehicle`                                                                                                                                                 |
| `recordsStatus`                     | `ready`, `loading` o `error`, del último pedido de services                                                                                                                               |
| ref de la última vista              | La última `RecordsView` pedida, para reintentar (research R6)                                                                                                                             |
| número de pedido                    | Sube con cada pedido de services; una respuesta con un número viejo se descarta                                                                                                          |
| `enterMyVehicles(page = 1)`         | Esa página de "Mis vehículos", la de la dirección (cambio del 2026-12-02). En la página 1 usa la que trajo el arranque (`freshList`, como en v3)                                           |
| `showVehiclesPage(page)`            | Pide esa página de "Mis vehículos" y, si llega, reemplaza `vehicleList`. Tiene su propio número de pedido, que también suben `enterMyVehicles` y `endSession`: una página que llega tarde se descarta |
| `openVehicle(vehicleId, view?)`     | La página y el año de la dirección (`ListView`), sin búsqueda; sin `view`, la página 1 sin año. No pide nada si `vehicle` ya es ese vehículo (recién agregado)                             |
| `changeRecordsPage(page)`           | Esa página, con `recordsQuery` y `vehicle.year` (la vista que se ve). Pasa a `loading`                                                                                                     |
| `searchRecords(query, year)`        | Página 1 con esa búsqueda y ese año. Pasa a `loading`                                                                                                                                     |
| `showRecords(view)`                 | Esa `RecordsView`, cuando la dirección cambia mientras se ve la pantalla (cambio del 2026-12-02). Pasa a `loading`                                                                         |
| `retryRecords()`                    | La última vista pedida otra vez. Pasa a `loading`                                                                                                                                         |
| `getRecord(id)`                     | Un service, para la ventana de editar (research R11)                                                                                                                                      |
| `addRecord`, `updateRecord`, `deleteRecord` | El cambio y después la vista que se ve (`vehicle.page`, `recordsQuery`, `vehicle.year`), sin pasar a `loading`; devuelven `ok` cuando llegó la página (research R7)               |
| `addVehicle`                        | Deja en `vehicle` el vehículo nuevo como `VehicleRecordsPage` vacía (`recordCount` 0, `years` vacío, `page` y `pageCount` 1)                                                               |
| `updatePlate`                       | Cambia solo `vehicle.plate`, como en v4                                                                                                                                                   |
| `fetchLatest`                       | Sin cambios: `GET /api/vehicles/:vehicleId` para la libreta. Si el vehículo llega sin services, `vehicle` pasa a la página vacía (R13 de v4)                                              |

`changeRecordsPage`, `searchRecords`, `showRecords`, `retryRecords` y `openVehicle` devuelven `{ ok: true }` o `{ ok: false, reason: "network" | "sessionClosed" | "vehicleNotFound" }`, como `OpenResult` de v3. Una respuesta descartada devuelve `{ ok: true }` y no cambia nada.

### Lista de services: qué pasa con cada evento

| Evento                                   | `recordsStatus` mientras espera | Vista pedida                                     | Después                                                                    |
| ---------------------------------------- | ------------------------------- | ------------------------------------------------ | -------------------------------------------------------------------------- |
| Entrar a la pantalla (`VehicleRoute`)    | — (esqueleto de la pantalla)    | página y año de la dirección, sin búsqueda       | `VehiclePage` con `ready`; la dirección se corrige si el server corrigió la página |
| La dirección cambia (Atrás, Adelante o editarla) | `loading`               | página y año de la dirección, sin búsqueda       | `ready`; la búsqueda queda vacía                                           |
| "Anterior" o "Siguiente"                 | `loading`                       | página ± 1, con la búsqueda y el año que se ven  | `ready`; anuncia "Página X de Y"                                           |
| Dejar de escribir 300 ms                 | `loading`                       | página 1, búsqueda escrita, año elegido          | `ready`; el contador se anuncia como en v4                                 |
| Elegir un año                            | `loading`                       | página 1, búsqueda escrita, año nuevo            | `ready`                                                                    |
| "Limpiar filtros"                        | `loading`                       | página 1, sin búsqueda, sin año                  | `ready`; foco en la búsqueda, como en v4                                   |
| "Reintentar"                             | `loading`                       | la última vista pedida                           | `ready` o `error`                                                          |
| Guardar o eliminar un service            | sigue igual (sin `loading`)     | la vista que se ve, después del cambio           | la ventana o la confirmación se cierra con la lista al día y el aviso      |
| Llega la respuesta del último pedido     | —                               | —                                                | `ready`; `VehiclePage` toma `vehicle.year` para el filtro (R4)             |
| La del último pedido falla sin conexión  | —                               | —                                                | `error`; el resto de la pantalla queda como estaba                         |
| `vehicleNotFound`                        | —                               | —                                                | "Mis vehículos" con `vehicleDeletedElsewhere` (CL9)                        |

### "Mis vehículos"

`MyVehiclesPage` guarda su estado (`loading`, `ready`, `error`) y la página que pidió por última vez, para que Reintentar vuelva a pedir esa misma (RN7). Al montarse pide la página de la dirección, y la mantiene al día con `useListAddress` (cambio del 2026-12-02). La primera vez que entra, `loading` muestra las tarjetas grises sin el botón "Agregar vehículo", como en v4. Al cambiar de página, el botón sigue en su lugar y las tarjetas grises van solo en la lista. El máximo de 20 se controla con `vehicleList.vehicleCount`, no con los vehículos de la página (Assumptions de la spec).
