# Contrato: API del server (cambios sobre v2)

**Implementa**: FR-001–FR-008, FR-010–FR-014, FR-016 · RN1–RN5 · **Decisiones**: [research R2–R7](../research.md) · **Datos**: [data-model.md](../data-model.md) · **Base**: [contracts/api.md de v2](../../002-cuentas-sincronizacion/contracts/api.md)

Siguen vigentes todas las reglas generales de v2: base `/api` en el mismo origen, JSON, esquemas TypeBox con `additionalProperties: false`, cookie de sesión, chequeo de `Origin`, `Cache-Control: no-store`, tiempos máximos y errores como `{ "code" }`. También siguen igual los endpoints de cuenta, sesión, recuperación y salud. Este documento dice solo qué cambia y qué se agrega.

## Errores nuevos

| HTTP | `code`                | Cuándo                                                                                                   | Texto en el client    |
| ---- | --------------------- | -------------------------------------------------------------------------------------------------------- | --------------------- |
| 409  | `plateTaken`          | Agregar o corregir a una patente que ya tiene otro vehículo de la cuenta (RN2, CL1, CL2, CL4, CL16)      | `plateTaken`          |
| 409  | `vehicleLimitReached` | Agregar con la cuenta en 20 vehículos, aunque la patente también esté repetida (RN1, CL3, CL5, CL10)     | `vehicleLimitReached` |

Cambia cuándo aparece uno de v2:

| HTTP | `code`            | Cuándo en v3                                                                                                                        |
| ---- | ----------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| 404  | `vehicleNotFound` | El vehículo con ese `id` no está en la cuenta: se eliminó o es de otra cuenta (RN5, CL8, CL13). También en `GET /api/vehicles/:id` |

Los dos códigos nuevos van en `server/src/constants/codes.constant.ts` y en `ApiErrorCode` de `client/src/types/api.ts`.

## Objetos

```ts
interface ServiceRecord {
  id: number;
  date: string;
  km: number;
  workDone: string;
  costCents: number | null;
}

interface VehicleSummary {
  id: number;
  plate: string;
  recordCount: number;
}

interface Vehicle {
  id: number;
  plate: string;
  records: ServiceRecord[];
}

interface Me {
  email: string;
  vehicles: VehicleSummary[];
}
```

- `ServiceRecord` y `Vehicle` no cambian. `records` sigue ordenado por `id`, y el orden de la lista y de la libreta lo calcula el client (RN6 de v1).
- `Me.vehicle` de v2 se reemplaza por `Me.vehicles`, ordenada por `id`: el orden en que se agregaron (RN3).
- `recordCount` es la cantidad de services del vehículo en el momento del pedido (FR-014).

## Datos

### `GET /api/me` 🔒 — Cuenta y vehículos (FR-001, FR-003, FR-009, FR-014, RN3)

- **`200`**: `Me`, por ejemplo:

  ```json
  {
    "email": "ana@mail.com",
    "vehicles": [
      { "id": 42, "plate": "AB 123 CD", "recordCount": 5 },
      { "id": 57, "plate": "A 123 BCD", "recordCount": 0 },
      { "id": 61, "plate": "123 ABC", "recordCount": 1 }
    ]
  }
  ```

  `vehicles` es `[]` si la cuenta no tiene vehículos (CL7). La respuesta renueva el `Max-Age` de la cookie, como en v2.

- Se usa al abrir Guantera, después de iniciar sesión o de confirmar el email, al entrar a "Mis vehículos" y en su Reintentar (research R10).
- **Cambia sobre v2**: ya no trae services. Cada vehículo con sus services se pide con `GET /api/vehicles/:vehicleId`.

### `GET /api/vehicles/:vehicleId` 🔒 — Un vehículo con sus services (FR-004, FR-006, FR-012) — **nuevo**

- **`200`**: `Vehicle`, por ejemplo:

  ```json
  {
    "id": 42,
    "plate": "AB 123 CD",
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

- **Errores**: `404 vehicleNotFound` si el vehículo no está en la cuenta, sin decir si existe en otra (FR-016 de v2). `400 invalidPayload` si `:vehicleId` no es un entero de 1 a 2^53 − 1.
- Se usa al entrar a la dirección del vehículo o actualizarla, en su Reintentar y al tocar Descargar libreta (research R10).

### `POST /api/vehicles` 🔒 — Agregar un vehículo (FR-002, RN1, RN2, RN5)

- **Cuerpo**: `{ "requestId": "uuid", "plate": "AB 123 CD" }`. Los dos son obligatorios.
- **`201`**: `{ "id": 42, "plate": "AB 123 CD" }`. El vehículo queda al final de la lista, sin services.
- **`200`**: el mismo cuerpo, si ya se había agregado un vehículo con ese `requestId` en la cuenta. No agrega otro (research R4).
- **Errores**:
  - `409 vehicleLimitReached`: la cuenta ya tiene 20. Gana sobre `plateTaken` (RN1).
  - `409 plateTaken`: otro vehículo de la cuenta tiene esa patente (RN2).
  - `400 invalidPayload`: patente no normalizada o `requestId` inválido.
- **Cambia sobre v2**: antes registraba la patente y, si ya había un vehículo, lo reemplazaba (`ON CONFLICT (account_id) DO UPDATE`, CL22 de v2). Ahora siempre agrega o falla.

### `PATCH /api/vehicles/:vehicleId` 🔒 — Corregir la patente (FR-007, RN2)

- **Cuerpo** y **`200`**: como en v2.
- **Errores**: `404 vehicleNotFound` y, nuevo, `409 plateTaken`. Corregir a la misma patente escrita de otra forma llega normalizada igual y responde `200` (CL9).

### `DELETE /api/vehicles/:vehicleId` 🔒 — Eliminar un vehículo (FR-008)

- **`204`**, también si ya no existía (CL14). Borra sus services y libera un lugar de los 20 (RN1).

### Services

`POST /api/vehicles/:vehicleId/services`, `PUT` y `DELETE /api/vehicles/:vehicleId/services/:serviceId` no cambian. Ya filtran por vehículo y por cuenta, así que lo que se carga, edita o elimina pertenece solo a ese vehículo (FR-004, RN5).

### `POST /api/me/deletion` 🔒 — Eliminar la cuenta (FR-010)

Sin cambios en el endpoint. La cascada ya borra todos los vehículos de la cuenta con sus services. Solo cambia el texto de la confirmación en el client.

## Consultas por endpoint

Reemplaza las filas de vehículos de la [tabla de v2](../../002-cuentas-sincronizacion/contracts/api.md#consultas-por-endpoint). Las demás filas no cambian. **No depende de la cantidad de vehículos ni de services**: los tests de rutas lo comprueban con 0, 1 y 20 vehículos de 100 services (research R15). "S" es la validación de la sesión.

| Endpoint                          | Sentencias                                        | Detalle                                                                                                        |
| --------------------------------- | ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `GET /api/me`                     | S + 1                                             | Los vehículos con su cantidad de services en una fila (`json_agg` y `count(*)` por vehículo)                   |
| `GET /api/vehicles/:vehicleId`    | S + 1                                             | El vehículo con todos sus services en una fila (`json_agg`)                                                    |
| `POST /api/vehicles`              | S + 1 (S + 2 si no agrega)                        | Contador y alta en una sentencia. Si no agrega (máximo o 23505), una lectura por `requestId` (research R4)     |
| `PATCH /api/vehicles/:vehicleId`  | S + 1                                             | 23505 → `plateTaken`                                                                                           |
| `DELETE /api/vehicles/:vehicleId` | S + 1                                             | Baja y contador en una sentencia                                                                               |

## Capas del server

| Capa          | Cambio                                                                                                                                                                                       |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `routes/`     | `vehicle.route.ts` suma `GET /vehicles/:vehicleId`                                                                                                                                            |
| `schemas/`    | `me.schema.ts`: `MeSchema` con `vehicles` (`VehicleSummarySchema`). `vehicle.schema.ts`: `AddVehicleBody` (`requestId` + `plate`), `VehicleSchema` para `GET`. El patrón del `requestId` es el de `service_record.schema.ts` |
| `controllers/`| `VehicleController` suma `getVehicle` y responde `201` o `200` en `add`                                                                                                                       |
| `services/`   | `VehicleService`: `getMe`, `getVehicle`, `add` (con la lectura de research R4), `updatePlate` (con `plateTaken`) y `delete`                                                                   |
| `daos/`       | `VehicleDAO`: `findMe`, `findById`, `add`, `findByRequestId`, `updatePlate` y `delete`, con el SQL de [data-model.md](../data-model.md#operaciones)                                           |
| `helpers/`    | `db_error.helper.ts` (nuevo): `dbErrorHelper.isUniqueViolation` y `isForeignKeyViolation`, que hoy está suelta en `service_record.service.ts`                                                 |
| `constants/`  | `MAX_VEHICLES = 20` en `vars.constant.ts`. `plateTaken` y `vehicleLimitReached` en `codes.constant.ts`                                                                                         |
| `types/`      | `VehicleSummary` y `Me` con `vehicles` en `app.ts`                                                                                                                                            |
| `migrations/` | `0003_varios_vehiculos.sql` ([data-model.md](../data-model.md#migración-0003))                                                                                                                |
| `load/`       | `seed.ts` y `load-test.js` con el perfil de research R13                                                                                                                                      |
