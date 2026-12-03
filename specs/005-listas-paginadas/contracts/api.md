# Contrato: API del server (cambios sobre v4)

**Implementa**: FR-001, FR-002, FR-005–FR-008, FR-011, FR-014, FR-015 · RN2–RN4, RN6–RN8 · CL4, CL5, CL9–CL11, CL13, CL16 · **Decisiones**: [research R1–R5, R11–R13](../research.md) · **Datos**: [data-model.md](../data-model.md) · **Base**: [contracts/api.md de v4](../../004-diseno-busqueda/contracts/api.md) y [de v3](../../003-varios-vehiculos/contracts/api.md)

Siguen vigentes todas las reglas generales de v2 a v4: base `/api` en el mismo origen, JSON, esquemas TypeBox con `additionalProperties: false`, cookie de sesión, chequeo de `Origin` en los `POST`, `PUT`, `PATCH` y `DELETE`, `Cache-Control: no-store`, tiempos máximos y errores como `{ "code" }`. No hay códigos de error nuevos. Este documento dice solo qué cambia y qué se agrega.

## Objetos

```ts
interface VehicleSummary {
  id: number;
  plate: string;
  recordCount: number;
  lastRecord: LastRecord | null;
}

interface Me {
  email: string;
  vehicleCount: number;
  page: number;
  pageCount: number;
  vehicles: VehicleSummary[];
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

- `ServiceRecord`, `LastRecord`, `VehicleSummary` y `Vehicle` no cambian.
- `Me` suma `vehicleCount`, `page` y `pageCount`, y `vehicles` pasa a ser la página.
- `VehicleRecordsPage` es nuevo. Cómo se calcula cada campo está en [data-model.md](../data-model.md#página-de-services--post-apivehiclesvehicleidservicessearch).
- `page` es siempre la página que se aplicó, que puede ser menor que la pedida (RN6), y `pageCount` es 1 o más. El client no conoce los tamaños de página.

## `GET /api/me` 🔒 — Cuenta y una página de vehículos (FR-001, FR-007, RN2, RN3, RN6)

- **Consulta**: `page`, opcional, entero positivo como texto (`?page=2`). Sin `page`, la 1. Cualquier otro parámetro → `400 invalidPayload`.
- **`200`**: `Me`, con hasta 12 vehículos en el orden en que se agregaron. Por ejemplo, con 20 vehículos y `?page=2`:

  ```json
  {
    "email": "ana@mail.com",
    "vehicleCount": 20,
    "page": 2,
    "pageCount": 2,
    "vehicles": [
      { "id": 61, "plate": "123 ABC", "recordCount": 1, "lastRecord": { "date": "2026-03-15", "km": 45200 } }
    ]
  }
  ```

  (Con los 8 vehículos de la página 2; se muestra uno.) Con 11 vehículos y `?page=2`, responde la página 1 con los 11 y `pageCount` 1 (RN6). Sin vehículos: `vehicleCount` 0, `page` 1, `pageCount` 1 y `vehicles` `[]`.

- **Errores**: los de v3, más `400 invalidPayload` por `page` inválida (`0`, `-1`, `abc`, más de 6 cifras).
- **Se usa**: al abrir Guantera, después de iniciar sesión o de confirmar el email y al entrar a "Mis vehículos" (sin `page`), y al cambiar de página o reintentar (con `page`). Sigue renovando la cookie.
- **Esquemas**: `MeQuery` y `MeSchema` en `server/src/schemas/me.schema.ts`.

## `POST /api/vehicles/:vehicleId/services/search` 🔒 — Una página de services (FR-002, FR-005–FR-007, FR-011, FR-015) — **nuevo**

- **Cuerpo**: `{ "page": 1, "query": "", "year": null }`. Los tres son obligatorios. Reglas en [data-model.md](../data-model.md#validación-de-los-pedidos).
- **`200`**: `VehicleRecordsPage`. Por ejemplo, con 37 services, 15 con "aceite", y `{ "page": 1, "query": "Aceite", "year": null }`:

  ```json
  {
    "id": 42,
    "plate": "AB 123 CD",
    "recordCount": 37,
    "lastRecord": { "date": "2026-03-15", "km": 45200 },
    "years": [2026, 2025, 2024, 2020, 2019],
    "year": null,
    "matchCount": 15,
    "page": 1,
    "pageCount": 2,
    "records": [
      {
        "id": 1001,
        "date": "2026-03-15",
        "km": 45200,
        "workDone": "Cambio de aceite y filtro de aceite",
        "costCents": 8500000
      }
    ]
  }
  ```

  (`records` trae los 10 primeros resultados; se muestra uno.)

- **Reglas**:
  - Busca en todos los services del vehículo con RN13 y RN14 de v4, y ordena como RN3 (research R3, R5).
  - `recordCount`, `lastRecord` y `years` no dependen de la búsqueda ni del año (FR-007).
  - Si el vehículo no tiene services en `year`, responde `year: null` y `page: 1` (research R4).
  - Si `page` es de más, responde la última que exista (RN6).
  - Sin services: `recordCount` 0, `lastRecord` `null`, `years` `[]`, `matchCount` 0, `page` 1, `pageCount` 1 y `records` `[]`.
- **Errores**:
  - `404 vehicleNotFound` si el vehículo no está en la cuenta (CL9).
  - `400 invalidPayload` por el cuerpo o por `:vehicleId`.
  - `415 unsupportedMediaType` sin JSON.
  - `403 forbiddenOrigin` desde otro origen.
- **Se usa**: al entrar a la pantalla del vehículo y al actualizarla, al cambiar de página, al buscar, al elegir un año, al tocar "Limpiar filtros" o Reintentar, y después de agregar, editar o eliminar un service (research R7).
- **Privacidad** (FR-015): `query` viaja solo en el cuerpo. El server no la guarda ni la anota en ningún registro (research R12).
- **Esquemas**: `ServiceSearchBody` y `VehicleRecordsPageSchema` en `server/src/schemas/service_record.schema.ts`.

## `GET /api/vehicles/:vehicleId/services/:serviceId` 🔒 — Un service (CL13) — **nuevo**

- **`200`**: `ServiceRecord`.
- **Errores**:
  - `404 vehicleNotFound`, si el vehículo no está en la cuenta;
  - `404 serviceNotFound`, si el service no está en ese vehículo;
  - `400 invalidPayload`, por los ids.
- **Se usa**: solo en la ventana "Editar service", cuando el service no está en la página que se ve (research R11).

## `GET /api/vehicles/:vehicleId` 🔒 — Un vehículo con todos sus services

Sin cambios. Ahora lo usa solo "Descargar libreta" (FR-008): la pantalla del vehículo se arma con `services/search`.

## Escrituras

Sin cambios: `POST`, `PATCH` y `DELETE` de vehículos, y `POST`, `PUT` y `DELETE` de services, responden como en v4. Después de un cambio en un service, el client pide `services/search` con la vista que se ve (research R7).

## Consultas por endpoint

Reemplaza o suma estas filas a la [tabla de v3](../../003-varios-vehiculos/contracts/api.md#consultas-por-endpoint). "S" es la validación de la sesión. Ninguna depende de la cantidad de vehículos, de services ni de la página. Los tests de rutas lo comprueban con 0, 12, 13 y 20 vehículos de 100 services, y con 0, 10, 11 y 1.000 services en un vehículo.

| Endpoint                                         | Sentencias | Detalle                                                                                                                  |
| ------------------------------------------------ | ---------- | ------------------------------------------------------------------------------------------------------------------------ |
| `GET /api/me`                                    | S + 1      | Cuenta, total, página corregida y los vehículos de la página con su cantidad y su último service                        |
| `POST /api/vehicles/:vehicleId/services/search`  | S + 1      | Vehículo, totales, años, año aplicado, página corregida y los services de la página                                     |
| `GET /api/vehicles/:vehicleId/services/:serviceId` | S + 1    | El service, con `vehicle_found` para distinguir los dos `404`                                                            |
| `GET /api/vehicles/:vehicleId`                   | S + 1      | Sin cambios (libreta)                                                                                                    |

## Capas del server

| Capa           | Cambio                                                                                                                                                                                                                                                |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `migrations/`  | `0004_listas_paginadas.sql`: el índice de [data-model.md](../data-model.md#migración-0004)                                                                                                                                                            |
| `routes/`      | `me.route.ts`: `querystring: MeQuery`. `service_record.route.ts` suma `POST /vehicles/:vehicleId/services/search` y `GET /vehicles/:vehicleId/services/:serviceId`                                                                                    |
| `schemas/`     | `me.schema.ts`: `MeQuery` y `MeSchema` con `vehicleCount`, `page` y `pageCount`. `service_record.schema.ts`: `ServiceSearchBody` y `VehicleRecordsPageSchema`. La serialización usa el esquema, así que un campo que falte en él no sale              |
| `controllers/` | `MeController.getMe` lee `page` (con `idHelper.parseId`, que ya acepta solo enteros positivos). `ServiceRecordController` suma `search` y `get`                                                                                                        |
| `services/`    | `VehicleService.getMe(account, page)`. `ServiceRecordService` suma `search` (convierte `query` en palabras) y `get`                                                                                                                                  |
| `daos/`        | `VehicleDAO.findMe(accountId, page)`. `ServiceRecordDAO` suma `search` y `findById`, con el SQL de [data-model.md](../data-model.md)                                                                                                                 |
| `helpers/`     | `search.helper.ts` (nuevo): `searchHelper.normalizeSearchText` y `searchHelper.toSearchTerms`, copia de los del client                                                                                                                                |
| `constants/`   | `VEHICLES_PAGE_SIZE`, `RECORDS_PAGE_SIZE`, `MAX_PAGE`, `SEARCH_QUERY_MAX_CHARS`, `MIN_SEARCH_YEAR` y `MAX_SEARCH_YEAR` en `vars.constant.ts`                                                                                                         |
| `types/`       | `Me` con los campos nuevos, `VehicleRecordsPage` y `ServiceSearch` (`page`, `terms`, `year`) en `app.ts`                                                                                                                                             |
| `load/`        | `seed.ts` y `load-test.js` con el perfil de [research R13](../research.md#r13-rendimiento-y-prueba-de-carga-rn8-ca20-ca21-sc-001-sc-002)                                                                                                                |

## Prueba de 1.000 dueños

Sigue el perfil de v3 con los cambios de Assumptions de la spec ([research R13](../research.md#r13-rendimiento-y-prueba-de-carga-rn8-ca20-ca21-sc-001-sc-002)).

- **Acciones nuevas**, cada una con su umbral del 95 % por debajo de 1 s:
  - `listPage`: `GET /api/me?page=2`;
  - `vehiclePage`: la página 1 del vehículo de 1.000 services;
  - `nextPage`: dos veces la página siguiente;
  - `search`: "aceite";
  - `year`: un año.
- **Cambia**: `vehicle` pasa a ser `services/search` en la página 1. `create`, `edit` y `delete` miden el cambio más la página al día, en un `Trend` propio.
- **Chequeos**:
  - lo de cada respuesta es del dueño;
  - hasta 12 vehículos o 10 services por página, en orden;
  - cada service de una página termina con la patente de su vehículo;
  - el vehículo de 1.000 services tiene `pageCount` 100.
- **Libreta**: se sigue pidiendo de un vehículo de 100 services, con `GET /api/vehicles/:vehicleId`.
