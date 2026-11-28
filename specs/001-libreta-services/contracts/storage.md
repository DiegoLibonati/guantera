# Contrato: datos guardados en el navegador

**Implementa**: FR-013, FR-015, FR-016, FR-017 · CL11, CL22, CL23, CL25 · **Decisiones**: [research R4, R5 y R21](../research.md#r4-persistencia)

## Dónde se guardan

- `window.localStorage` del origen donde está publicada Guantera.
- Una sola clave: `guantera`, en la constante `STORAGE_KEY` de `src/constants/vars.ts`.
- Si la clave no existe, no hay vehículo.
- Nada se manda fuera del navegador: no hay servidor de datos y la CSP bloquea los pedidos (research R16).

## Formato

El valor es un JSON. Los tipos están en `src/types/app.ts`:

```ts
interface StoredData {
  plate: string;
  records: ServiceRecord[];
  nextId: number;
}

interface ServiceRecord {
  id: number;
  date: string;
  km: number;
  workDone: string;
  costCents: number | null;
}
```

Ejemplo con los tres services de RN6 cargados en el orden 45.200, 30.000 y 45.000:

```json
{
  "plate": "AB 123 CD",
  "records": [
    {
      "id": 1,
      "date": "2026-03-15",
      "km": 45200,
      "workDone": "Cambio de aceite y filtro de aceite",
      "costCents": 8500000
    },
    {
      "id": 2,
      "date": "2026-01-10",
      "km": 30000,
      "workDone": "Service de los 30.000\nCambio de correa",
      "costCents": null
    },
    {
      "id": 3,
      "date": "2026-03-15",
      "km": 45000,
      "workDone": "Rotación de cubiertas",
      "costCents": 0
    }
  ],
  "nextId": 4
}
```

Lo que tiene que cumplir cada campo está en [data-model.md](../data-model.md#entidades). Lo que se guarda ya está validado y normalizado: no se guardan textos crudos del formulario.

## Operaciones (`src/services/storageService.ts`)

El archivo exporta por defecto el objeto `StorageService` con estas tres funciones, y aparte la clase `StorageUnavailableError`.

| Función                                                  | Qué hace                                                                                                                                                               | Errores                                                                                                                                        |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `StorageService.readStoredData(): StoredData \| null`    | Lee y parsea la clave. Si no existe, no es JSON o no tiene la forma de `StoredData`, devuelve `null`. Si no se puede acceder a `localStorage`, también devuelve `null` | No lanza                                                                                                                                       |
| `StorageService.writeStoredData(data: StoredData): void` | `setItem(STORAGE_KEY, JSON.stringify(data))`                                                                                                                           | Lanza `StorageUnavailableError` si `localStorage` no está disponible o `setItem` falla, por ejemplo con `QuotaExceededError` o `SecurityError` |
| `StorageService.removeStoredData(): void`                | `removeItem(STORAGE_KEY)`                                                                                                                                              | Lanza `StorageUnavailableError` si falla                                                                                                       |

## Cómo se hace cada cambio (FR-017)

Todas las acciones de `GuanteraProvider` siguen los mismos pasos:

1. `const current = StorageService.readStoredData()`: se lee lo último guardado, nunca la copia que el Provider tiene en memoria.
2. Si la acción necesita algo que ya no está (el vehículo o el service con ese `id`), no se escribe nada y se devuelve "no encontrado". La pantalla vuelve a `#/` (research R21).
3. Se calcula `next` a partir de `current`. Al cargar un service se usa `id = current.nextId` y se guarda `nextId = current.nextId + 1`.
4. `StorageService.writeStoredData(next)` o, al eliminar el vehículo, `StorageService.removeStoredData()`.
5. Solo si el paso 4 salió bien, se actualiza el estado de React con `next`. Si lanzó `StorageUnavailableError`, el estado no cambia y la pantalla muestra `storageError` (FR-016, CL23).

Los pasos 1 a 4 corren en el mismo paso síncrono, sin `await` en el medio.

| Acción            | Cálculo de `next`                                                                                                                                                                                                                      |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Registrar patente | `{ plate, records: [], nextId: 1 }`. Solo si `current` es `null`. Si otra pestaña ya registró un vehículo, no se escribe nada, el estado pasa a ser `current`, se devuelve "no encontrado" y la pantalla muestra ese vehículo (FR-017) |
| Corregir patente  | `{ ...current, plate }`                                                                                                                                                                                                                |
| Eliminar vehículo | Se borra la clave                                                                                                                                                                                                                      |
| Cargar service    | `{ ...current, records: [...current.records, { id: current.nextId, ...datos }], nextId: current.nextId + 1 }`                                                                                                                          |
| Editar service    | Se reemplaza el record con ese `id`, que se conserva                                                                                                                                                                                   |
| Eliminar service  | Se filtra el record con ese `id`. `nextId` no cambia                                                                                                                                                                                   |

## Varias pestañas (CL22)

- `GuanteraProvider` escucha `window` `storage`. Cuando `event.key` es `guantera`, o es `null` porque se borró todo el almacenamiento, vuelve a leer con `StorageService.readStoredData()` y actualiza el estado.
- Los formularios abiertos conservan lo que se escribió en ellos. Las guardas de ruta reaccionan si el vehículo o el service ya no existen (research R21).

## Lo que no hace (fuera de alcance)

- No pide almacenamiento persistente (`navigator.storage.persist()`), no sincroniza entre dispositivos, no exporta ni importa datos y no recupera datos borrados (CL11, CL25).
- No migra versiones: es el primer y único formato.
