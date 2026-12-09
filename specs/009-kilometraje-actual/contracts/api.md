# Contrato: API del server (cambios sobre v8)

**Implementa**: FR-001–FR-009 · RN1–RN3, RN6–RN8 · CA2, CA5, CA6, CA8–CA12, CA14, CA16–CA18 · CL1–CL4, CL6, CL9, CL10, CL12–CL14, CL17 · **Decisiones**: [research R1–R8, R14](../research.md) · **Datos**: [data-model.md](../data-model.md) · **Base**: [contracts/api.md de v6](../../006-mi-perfil/contracts/api.md), [de v5](../../005-listas-paginadas/contracts/api.md), [de v3](../../003-varios-vehiculos/contracts/api.md) y [de v2](../../002-cuentas-sincronizacion/contracts/api.md)

Siguen vigentes todas las reglas generales de v2 a v8: base `/api` en el mismo origen, JSON, esquemas TypeBox con `additionalProperties: false`, cookie de sesión, chequeo de `Origin` en los `POST`, `PUT`, `PATCH` y `DELETE`, `Cache-Control: no-store`, tiempos máximos y errores como `{ "code" }`. v8 no cambió la API. Este documento dice solo qué cambia y qué se agrega.

## Errores

No hay códigos de error nuevos. El endpoint nuevo usa estos:

| HTTP | `code` | Cuándo | Texto en el client |
| --- | --- | --- | --- |
| 400 | `invalidPayload` | `km` no entero, fuera de 0 a 2.000.000 o `null`; `date` que no es una fecha válida desde el 01/01/1900 hasta mañana; propiedades de más; `vehicleId` que no es un número | No se muestra: el client valida antes con `parseKm` y manda la fecha de hoy |
| 401 | `noSession`, `sessionClosed` | Como en v2 | Como en v2 |
| 403 | `forbiddenOrigin` | Desde otro origen, como en v5 | — |
| 404 | `vehicleNotFound` | El vehículo no existe, es de otra cuenta o se eliminó desde otro dispositivo (RN7, CL14) | `vehicleDeletedElsewhere` en "Mis vehículos" |
| 415 | `unsupportedMediaType` | Sin `Content-Type: application/json` | — |

## Objetos

```ts
interface CurrentMileage {
  km: number;
  date: string;
}
```

- `km` es un entero entre 0 y 2.000.000, y `date` un día `AAAA-MM-DD`, sin hora: el día en que se guardó a mano o la fecha del service que lo hizo subir (RN1).
- Donde aparece, vale `null` si el vehículo no tiene kilometraje cargado ("Sin cargar").

Cambian tres objetos, que suman `currentMileage: CurrentMileage | null`:

| Objeto | Lo trae | Para |
| --- | --- | --- |
| `VehicleSummary` (cada vehículo de `Me`) | `GET /api/me` | La tarjeta de "Mis vehículos" (RN5). El client no muestra `date` |
| `VehicleRecordsPage` | `POST /api/vehicles/:vehicleId/services/search` | La tarjeta de la pantalla del vehículo (RN4) |
| `Vehicle` | `GET /api/vehicles/:vehicleId` | La portada de la libreta (RN6) |

Por ejemplo, un vehículo de `GET /api/me`:

```json
{
  "id": 1,
  "plate": "AB 123 CD",
  "recordCount": 3,
  "lastRecord": { "date": "2026-12-10", "km": 55000 },
  "currentMileage": { "km": 55000, "date": "2026-12-10" }
}
```

Y uno sin kilometraje: `"currentMileage": null`. `lastRecord` no cambia: sigue siendo el último service por fecha, que puede no ser el de más kilómetros.

## `PUT /api/vehicles/:vehicleId/mileage` 🔒 — Actualizar el kilometraje (FR-007, RN2, RN7) — **nuevo**

- **Cuerpo**: `{ "km": 52300, "date": "2026-12-08" }`. `km` es el número escrito, sin puntos; `date`, la fecha de hoy del dispositivo (research R4).
- **`200`**: `CurrentMileage`, lo guardado:

  ```json
  { "km": 52300, "date": "2026-12-08" }
  ```

- **Reglas**:
  - pisa el valor y la fecha anteriores, aunque el número sea menor (CL1) o igual (CA6), sin comparar con los services;
  - dos a la vez: queda el que se aplicó después (CL6);
  - repetir el mismo pedido deja lo mismo: no lleva `requestId`.
- **Errores**: `400 invalidPayload`, `401 noSession`, `401 sessionClosed`, `403 forbiddenOrigin`, `404 vehicleNotFound`, `415 unsupportedMediaType`. No guarda nada en ninguno.
- **Registro de actividad**: ninguno (Assumptions).
- **Esquemas**: `VehicleParams` (como en v3), `MileageBody` (`vehicle.schema.ts`) y `CurrentMileageSchema` (`me.schema.ts`).

## Cambian por dentro

| Endpoint | Cambio | Contrato |
| --- | --- | --- |
| `POST /api/vehicles/:vehicleId/services` | Si el service se agregó y tiene más kilómetros que el actual, o el vehículo no tiene kilometraje, lo sube con la fecha del service, en la misma sentencia (RN3, research R5). Un reintento con el mismo `requestId` (`200`) no sube nada | Sin cambios |
| `PUT /api/vehicles/:vehicleId/services/:serviceId` | Sube el kilometraje solo si la edición cambió los kilómetros guardados del service y los nuevos superan al actual, en la misma sentencia (RN3, research R6) | Sin cambios |
| `DELETE /api/vehicles/:vehicleId/services/:serviceId` | Sin cambios: nunca baja el kilometraje (CA10) | Sin cambios |
| `PATCH /api/vehicles/:vehicleId` | Sin cambios: corregir la patente mantiene el kilometraje (CL8) | Sin cambios |
| `DELETE /api/vehicles/:vehicleId` y `POST /api/me/deletion` | El kilometraje se borra con el vehículo, por la fila | Sin cambios |
| `GET /api/me` | Cada vehículo suma `currentMileage` | Suma un campo |
| `POST /api/vehicles/:vehicleId/services/search` | Suma `currentMileage` | Suma un campo |
| `GET /api/vehicles/:vehicleId` | Suma `currentMileage`. Es lo guardado al tocar "Descargar libreta" (RN6) | Suma un campo |

Las respuestas del alta y la edición de un service no cambian: el client pide otra vez la vista que se ve ([005]), y esa respuesta trae el kilometraje nuevo.

## Consultas por endpoint

Suma o reemplaza estas filas en las tablas de [v2](../../002-cuentas-sincronizacion/contracts/api.md#consultas-por-endpoint), [v3](../../003-varios-vehiculos/contracts/api.md#consultas-por-endpoint), [v5](../../005-listas-paginadas/contracts/api.md#consultas-por-endpoint) y [v6](../../006-mi-perfil/contracts/api.md#consultas-por-endpoint). "S" es la validación de la sesión. Ninguna depende de la cantidad de vehículos ni de services: los tests de rutas lo comprueban con 0 y 20 vehículos de 100 services.

| Endpoint | Sentencias | Detalle |
| --- | --- | --- |
| `PUT /api/vehicles/:vehicleId/mileage` | S + 1 | El `UPDATE` del vehículo de la cuenta. Con el cuerpo inválido, S |
| `POST /api/vehicles/:vehicleId/services` | S + 1 (+1 en la carrera del reintento) | Sin cambios en la cantidad: la misma sentencia agrega el service y sube el kilometraje |
| `PUT /api/vehicles/:vehicleId/services/:serviceId` | S + 1 | Sin cambios en la cantidad: la misma sentencia bloquea el vehículo y el service, en ese orden, edita el service y sube el kilometraje |
| `GET /api/me`, `POST .../services/search`, `GET /api/vehicles/:vehicleId` | Como en v5 | Suman dos columnas de la fila del vehículo que ya leen |

## Capas del server

| Capa | Cambio |
| --- | --- |
| `migrations/` | `0006_kilometraje_actual.sql` ([data-model.md](../data-model.md#migración-0006)) |
| `routes/` | `vehicle.route.ts` suma `PUT /vehicles/:vehicleId/mileage`, con `onRequest: [app.requireSession]` |
| `schemas/` | `me.schema.ts`: `CurrentMileageSchema`, que suma `VehicleSummarySchema`. `service_record.schema.ts`: `VehicleRecordsPageSchema` lo suma. `vehicle.schema.ts`: `MileageBody` y `VehicleSchema` con `currentMileage`. El `km` de `MileageBody` es el mismo `Type.Integer({ minimum: 0, maximum: 2000000 })` de `recordFields`, extraído para que lo usen los dos |
| `controllers/` | `vehicle.controller.ts`: `updateMileage` (`200`), con `idHelper.parseId` como los demás |
| `services/` | `vehicle.service.ts`: `updateMileage`, que valida la fecha con `dateHelper` y traduce la fila vacía a `vehicleNotFound` |
| `daos/` | `vehicle.dao.ts`: `updateMileage`, y `findMe` y `findById` con `currentMileage`. `service_record.dao.ts`: `create` y `update` con `raised`, y `search` con `currentMileage` |
| `helpers/`, `constants/` | Sin cambios: `dateHelper`, `idHelper`, `KM_MAX` y los códigos de v8 alcanzan |
| `types/` | `CurrentMileage`, y `currentMileage` en `Vehicle`, `VehicleSummary` y `VehicleRecordsPage` (`app.ts`) |
| `load/` | `load-test.js` con la acción `mileage`; `seed.ts` llena el kilometraje de los vehículos sembrados (research R14) |

## Prueba de 1.000 dueños

Sigue el perfil de v6 ([contracts/api.md de v6](../../006-mi-perfil/contracts/api.md#prueba-de-1000-dueños)), con un cambio (RN8):

- **Acción nueva** `mileage`: en cada vuelta, después de abrir el vehículo de la vuelta, `PUT /api/vehicles/:vehicleId/mileage` con un número que cambia en cada vuelta (entre 0 y 2.000.000) y la fecha de hoy. Umbral: el 95 % por debajo de 1 s.
- **Chequeo**: responde `200` con el mismo `km` que se mandó.
- **Datos**: `npm run load:seed` deja con kilometraje a todos los vehículos sembrados que tienen services, así las cuentas de 20 vehículos de 100 services cumplen CA18.
- **Sin cambios**: el resto de las acciones, sus umbrales, `http_req_failed` en 0 y `checks` en 100 %. El alta y la edición de un service de la vuelta pueden subir el kilometraje; sus umbrales no cambian (RN8).
