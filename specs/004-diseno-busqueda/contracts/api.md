# Contrato: API del server (cambios sobre v3)

**Implementa**: FR-008 · RN12, RN17 · CA21, CA22 · CL6, CL7 · **Decisiones**: [research R15](../research.md#r15-último-service-rn12-fr-008-ca21-ca22-cl6-cl7-cl17) · **Datos**: [data-model.md](../data-model.md#último-service) · **Base**: [contracts/api.md de v3](../../003-varios-vehiculos/contracts/api.md)

Siguen vigentes todas las reglas y todos los endpoints de v3. v4 cambia un solo campo de una sola respuesta: no hay endpoints nuevos, errores nuevos ni cambios en lo que el server acepta.

## Objetos

```ts
interface LastRecord {
  date: string;
  km: number;
}

interface VehicleSummary {
  id: number;
  plate: string;
  recordCount: number;
  lastRecord: LastRecord | null;
}
```

- `lastRecord` es el último service del vehículo según RN12: fecha más reciente, después más kilómetros y después el de mayor `id` (el que se cargó último). `date` tiene el mismo formato que `ServiceRecord.date` (`AAAA-MM-DD`).
- Sin services, `lastRecord` es `null` y `recordCount` es `0`.
- `ServiceRecord`, `Vehicle` y `Me` no cambian.

## `GET /api/me` 🔒 — Cuenta y vehículos (FR-008, RN12)

- **`200`**: `Me`, con `lastRecord` en cada vehículo. Por ejemplo:

  ```json
  {
    "email": "ana@mail.com",
    "vehicles": [
      {
        "id": 1,
        "plate": "AB 123 CD",
        "recordCount": 5,
        "lastRecord": { "date": "2026-03-15", "km": 45200 }
      },
      { "id": 7, "plate": "A 123 BCD", "recordCount": 0, "lastRecord": null }
    ]
  }
  ```

  Con dos services del 15/03/2026, a 45.000 km y a 45.200 km, `lastRecord` es el de 45.200 (CL7).

- Errores: los de v3.
- **Esquema**: `MeSchema` en `server/src/schemas/me.schema.ts` suma `lastRecord: Type.Union([Type.Object({ date: Type.String(), km: Type.Integer() }), Type.Null()])` en `VehicleSummarySchema`. La serialización de la respuesta usa ese esquema, así que sin él el campo no saldría.

## Consultas por endpoint

Sin cambios: `GET /api/me` sigue haciendo S + 1, una sola sentencia además de la sesión, con 0, 1 o 20 vehículos de 100 services. El último service sale de una subconsulta dentro de esa sentencia ([data-model.md](../data-model.md#último-service)). Los tests que cuentan consultas lo comprueban con los mismos números de v3.

## Prueba de 1.000 dueños

`server/load/load-test.js` suma un chequeo a la respuesta de `GET /api/me`: cada vehículo trae `lastRecord`, y si `recordCount` es mayor que 0, tiene `date` y `km`. Los umbrales y el perfil siguen como en v3 (RN17).
