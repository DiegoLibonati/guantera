# Data Model: Guantera v4 — Diseño, búsqueda y último service

**Spec**: [spec.md](./spec.md) · **Plan**: [plan.md](./plan.md) · **Base**: [data-model.md de v3](../003-varios-vehiculos/data-model.md)

v4 no agrega ni cambia ningún dato guardado (principio 5, Key Entities de la spec): no hay migración, y las tablas, las copias y los tombstones quedan como en v3. Este documento describe lo que se deriva de los datos que ya existen y el estado que vive solo en la pantalla.

## Glosario: spec → código

| Spec                  | Código                                                                                                   |
| --------------------- | -------------------------------------------------------------------------------------------------------- |
| Último service        | `lastRecord` en `VehicleSummary` (de `GET /api/me`) y el primero de la lista en la pantalla del vehículo |
| Búsqueda              | `query` (texto) y sus términos normalizados (`filterServiceRecords.toSearchTerms`)                       |
| Filtro por año        | `year` (`""` es "Todos los años")                                                                        |
| Contador              | `formatFilterCount(shown, total)`                                                                        |
| Aviso (RN10)          | `toast` de `NoticeContext`                                                                               |
| Mensaje fijo (FR-016) | `alert` de `NoticeContext`                                                                               |
| Ventana (FR-005)      | Ruta hija de su pantalla, dibujada en `Window`                                                           |
| Confirmación (RN8)    | `ConfirmDialog` con una entrada propia en el historial (`useConfirmHistory`)                             |

## Último service

**Definición** (RN12): el primero de los services del vehículo en el orden de RN6 de v1: fecha más reciente; con la misma fecha, más kilómetros; con la misma fecha y los mismos kilómetros, el que se cargó último (mayor `id`). Sin services, no hay.

**En el server**, dentro de la sentencia de `VehicleDAO.findMe` (sigue siendo una sola):

```sql
SELECT a.email,
  COALESCE((
    SELECT json_agg(json_build_object(
      'id', v.id,
      'plate', v.plate,
      'recordCount', (SELECT count(*) FROM services s WHERE s.vehicle_id = v.id),
      'lastRecord', (
        SELECT json_build_object('date', s.date, 'km', s.km)
        FROM services s WHERE s.vehicle_id = v.id
        ORDER BY s.date DESC, s.km DESC, s.id DESC
        LIMIT 1
      )
    ) ORDER BY v.id)
    FROM vehicles v WHERE v.account_id = a.id
  ), '[]'::json) AS vehicles
FROM accounts a
WHERE a.id = $1
```

- `json_build_object` de un `date` da `"2026-03-15"`, el mismo formato que `ServiceRecord.date`.
- La subconsulta sin filas da `NULL`, que llega como `"lastRecord": null`.
- Usa el índice `(vehicle_id, request_id)` de v2 para encontrar los services de cada vehículo, igual que `recordCount`. No se agrega ningún índice (research R15).

**En el client**:

| Dónde                 | De dónde sale                                                      | Cuándo cambia                                                                                                    |
| --------------------- | ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| Tarjeta de vehículo   | `VehicleSummary.lastRecord`                                        | Cada vez que se entra a "Mis vehículos", que vuelve a pedir la lista (R10 de v3), así refleja lo guardado (CA22) |
| Pantalla del vehículo | `sortServiceRecords.sortServiceRecordsForList(vehicle.records)[0]` | Apenas se agrega, se edita o se elimina un service (CL6). La búsqueda y el filtro no lo tocan (CL17)             |

**Tipos** (iguales en `client/src/types/app.ts` y `server/src/types/app.ts`):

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

## Búsqueda y filtro por año

Viven solo en la pantalla del vehículo (`VehiclePage`) y no se guardan en la cuenta ni en el dispositivo (RN15).

| Estado  | Tipo     | Valor inicial | Se limpia                                                                                                            |
| ------- | -------- | ------------- | -------------------------------------------------------------------------------------------------------------------- |
| `query` | `string` | `""`          | Con "Limpiar filtros", al salir de la pantalla del vehículo y al actualizar. No al abrir o cerrar una ventana (CL27) |
| `year`  | `string` | `""`          | Igual que `query`, y además cuando el año elegido se queda sin services (CL3)                                        |

**Derivados** (se calculan en cada render, sin guardarse):

| Derivado    | Regla                                                                                                                                              |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `terms`     | `toSearchTerms(query)`: NFD, sin marcas diacríticas (`\p{M}`), en minúsculas, separado por espacios y sin vacíos. Solo espacios → `[]` (CL1, CL14) |
| `years`     | Los años (`date.slice(0, 4)`) de los services del vehículo, sin repetir, del más reciente al más antiguo (RN14)                                    |
| `sorted`    | `sortServiceRecordsForList(vehicle.records)` (RN6 de v1)                                                                                           |
| `shown`     | Los de `sorted` cuyo texto normalizado contiene todos los `terms` y, si `year` no está vacío, cuya fecha empieza con `year` (RN15)                 |
| `filtering` | `terms.length > 0` o `year !== ""`                                                                                                                 |
| Contador    | Si `filtering` y `shown.length > 0`: `formatFilterCount(shown.length, vehicle.records.length)`                                                     |

**Estados de la lista de services**:

```text
                    ┌──────────────────────────┐
  sin services ───▶ │ "Sin services" (RN9)     │  sin búsqueda, filtro, Agregar service de arriba ni Descargar libreta
                    └──────────────────────────┘
                    ┌──────────────────────────┐
  con services ───▶ │ Lista completa           │  filtering = false: sin contador
                    └────────────┬─────────────┘
                     escribir o elegir año │ ▲ Limpiar filtros, o vaciar búsqueda y año
                                           ▼ │
                    ┌──────────────────────────┐
                    │ Lista filtrada           │  shown > 0: contador "Mostrando X de Y services"
                    └────────────┬─────────────┘
                       shown = 0 │ ▲ shown > 0
                                 ▼ │
                    ┌──────────────────────────┐
                    │ "Sin resultados" (RN9)   │  sin contador, con "Limpiar filtros" (CL16)
                    └──────────────────────────┘
```

Agregar, editar o eliminar un service recalcula todo con los filtros que estén: el contador cambia (CL5) y un service que deja de coincidir sale de la lista (CL4). Eliminar el último service del vehículo lleva a "Sin services".

## Avisos y mensajes fijos (`NoticeContext`)

| Estado  | Tipo                                      | Claves                                                                                                     |
| ------- | ----------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `toast` | `{ key: ToastKey; id: number } \| null`   | `vehicleAdded`, `plateUpdated`, `vehicleDeleted`, `recordSaved`, `recordUpdated`, `recordDeleted` (FR-014) |
| `alert` | `{ key: AlertKey; path: string } \| null` | `vehicleDeletedElsewhere`, `vehicleLimitReached`, `serviceDeletedElsewhere` (FR-016)                       |

- **Aviso**: `showToast(key)` lo reemplaza y suma 1 al `id`. Se borra solo a los `TOAST_DURATION_MS` (3.000) del último `id` (RN10, CL10).
- **Mensaje fijo**: `showAlert(key, path)` lo deja para la pantalla `path`. Se borra con `clearAlert()` al empezar la próxima acción, o cuando la dirección pasa a ser otra que `path`. Así un mensaje que se deja para la pantalla de abajo sobrevive al cierre de la ventana.
- `NoticeKey` de v3 queda solo con los mensajes de las pantallas sin sesión: `sessionClosed`, `passwordReset` y `accountDeleted`.

## Ventanas y confirmaciones

**Ventana** (FR-005): existe mientras su ruta está activa.

```text
 tocar el botón (push) ─▶ abierta ──Guardar con éxito──▶ cerrada (goBack) + aviso
 abrir su dirección    ─▶   │  ──Cancelar / Escape / Atrás──▶ cerrada (goBack o Atrás), sin guardar
                            │  ──fondo──▶ sigue abierta (CL21)
```

Al cerrarse, el foco vuelve al botón que la abre, buscado por `id` (research R7), o al `<h1>` de la pantalla.

**Confirmación** (RN8): existe mientras la pantalla tiene elegido un service o el vehículo para eliminar.

```text
 cerrada ──Eliminar──▶ abierta (+1 entrada, { confirm: true }) ──Cancelar / Escape──▶ cerrada (navigate(-1))
                          │                                     ──Atrás──▶ cerrada (el navegador sacó la entrada)
                          │──confirmar──▶ eliminando ("Eliminando…") ──204──▶ navigate(-1) ─▶ aviso, o #/ con replace
                                                                       ──sin conexión──▶ navigate(-1) + saveError
 actualizar la pantalla con una abierta ─▶ cerrada (la entrada queda en el historial, pero nada la abre)
```

## Campo Fecha

| Forma (research R6) | Qué ve el dueño        | Valor del control           | Valor del formulario |
| ------------------- | ---------------------- | --------------------------- | -------------------- |
| Mouse o trackpad    | Lo que escribe         | El texto escrito            | El texto escrito     |
| Pantalla táctil     | `DD/MM/AAAA` (o vacío) | `AAAA-MM-DD` del calendario | `formatDate(valor)`  |

En las dos formas, el formulario guarda `DD/MM/AAAA` y lo valida `validateServiceRecordForm` con RN2 de v1. Al agregar, arranca con `formatDate(getToday())` (FR-009).

## Archivos de tipografías

No son datos del dueño, pero son parte de lo que entrega Guantera (FR-021). Recortados con los comandos de research R2: los de Inter a WinAnsi + "←", y el de Barlow Semi Condensed a lo que lleva una patente y "Guantera". Desde el 2026-12-01 reemplazan a los de Newsreader (aclaración del dueño).

| Archivo (en `client/src/assets/fonts/`) | Corte                      | Se usa en                                                       |
| --------------------------------------- | -------------------------- | --------------------------------------------------------------- |
| `inter-400.woff2`                       | Inter Regular              | Web: texto, campos, pistas                                      |
| `inter-600.woff2`                       | Inter SemiBold             | Web: títulos, botones, etiquetas, fecha y costo de cada service |
| `inter-700.woff2`                       | Inter Bold                 | Web: "No se puede deshacer."                                    |
| `barlow-semi-condensed-700.woff2`       | Barlow Semi Condensed Bold | Web: "Guantera" y la chapa                                      |
| `inter-400.ttf`                         | Inter Regular              | Libreta: datos, fecha de descarga, pie                          |
| `inter-600.ttf`                         | Inter SemiBold             | Libreta: "Libreta de services" y "Service N.º X"                |
| `inter-700.ttf`                         | Inter Bold                 | Libreta: títulos de los datos                                   |
| `barlow-semi-condensed-700.ttf`         | Barlow Semi Condensed Bold | Libreta: "Guantera" y la patente de la portada                  |
| `OFL-Inter.txt`, `OFL-Barlow.txt`       | —                          | Licencias SIL OFL 1.1                                           |
