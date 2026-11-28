# Data Model: Guantera v1 — Libreta de services

**Fecha**: 2026-11-28 · **Spec**: [spec.md](./spec.md) · **Research**: [research.md](./research.md)

El formato exacto de lo que se guarda está en [contracts/storage.md](./contracts/storage.md). Los textos de los mensajes se nombran por su clave, que está en [contracts/ui.md](./contracts/ui.md#textos).

## Glosario: spec → código

El código usa nombres en inglés, como el boilerplate. Los textos que ve el dueño están en español (principio 2).

| Spec | Código |
|------|--------|
| Vehículo | `Vehicle`. No tiene registro propio: existe si existe la clave `guantera` |
| Patente | `plate` |
| Service | `ServiceRecord`. Se llama así para no confundirlo con la capa `src/services/` |
| Fecha | `date` |
| Kilometraje | `km` |
| Qué se hizo | `workDone` |
| Costo | `costCents` |
| Orden en que se cargó | `id` |
| Libreta | `Logbook` |
| Portada | `cover` |

## Entidades

### StoredData

Es todo lo guardado en el navegador de un dispositivo. Equivale al Vehículo de la spec con sus services.

| Campo | Tipo | Reglas |
|-------|------|--------|
| `plate` | `string` | Patente en el formato de RN1, con espacios. Ejemplo: `"AB 123 CD"` |
| `records` | `ServiceRecord[]` | De cero en adelante. Se guardan en cualquier orden; el orden se calcula al mostrarlos (RN6) |
| `nextId` | `number` | Entero ≥ 1, mayor que cualquier `id` de `records`. Es el `id` del próximo service |

Si no existe la clave `guantera`, no hay vehículo (FR-001). Hay un solo vehículo por navegador (FR-002).

### ServiceRecord

| Campo | Tipo | Reglas |
|-------|------|--------|
| `id` | `number` | Entero ≥ 1, único y nunca reutilizado. Indica en qué orden se cargó y solo sirve para desempatar en RN6. No se muestra |
| `date` | `string` | Fecha local en ISO `AAAA-MM-DD`, desde `1900-01-01` hasta hoy inclusive (RN2) |
| `km` | `number` | Entero de 0 a 2.000.000 (RN3) |
| `workDone` | `string` | En NFC, sin espacios al principio ni al final. De 1 a 500 caracteres, hasta 20 renglones, solo caracteres admitidos (RN4) |
| `costCents` | `number \| null` | Entero de 0 a 99.999.999.999, en centavos. `null` = sin costo (RN5) |

### Logbook (no se guarda)

Es la libreta que se arma cada vez que el dueño toca Descargar libreta (RN7). La arma `buildLogbookContent(data, today)` y la dibuja `logbookPdfService`. El detalle de cada hoja está en [contracts/libreta-pdf.md](./contracts/libreta-pdf.md).

| Campo | Tipo | Contenido |
|-------|------|-----------|
| `fileName` | `string` | `guantera-` + patente sin espacios + `.pdf` |
| `cover` | `CoverPage` | `title`, `subtitle`, `plate`, `downloadedOn`, `recordCount` y `footer` ("Página 1 de Y"), ya escritos como en RN7 |
| `pages` | `RecordPage[]` | Una por service, en el orden de la libreta (RN6). Cada una tiene `heading` ("Service N.º X"), los campos Fecha, Kilometraje, Costo y Qué se hizo ya formateados, y `footer` ("Página X de Y") |
| `totalPages` | `number` | `pages.length + 1` |

## Reglas de validación

Las reglas se aplican en el orden de cada tabla. La primera que falla da el mensaje del campo, y cada campo muestra un solo mensaje. Al tocar Guardar se validan los cuatro campos a la vez (FR-006). Antes de validar, se sacan los espacios del principio y del final de cada valor.

### Patente (RN1)

| Paso | Regla | Si falla |
|------|-------|----------|
| 1 | El valor no está vacío | `plateInvalid` |
| 2 | Solo tiene letras A–Z (mayúsculas o minúsculas), dígitos 0–9, espacios o guiones. Este control va antes de pasar a mayúsculas, porque `"ß".toUpperCase()` da `"SS"` | `plateInvalid` |
| 3 | Sin espacios ni guiones y en mayúsculas, coincide con `^[A-Z]{2}[0-9]{3}[A-Z]{2}$`, `^[A-Z]{3}[0-9]{3}$`, `^[A-Z][0-9]{3}[A-Z]{3}$` o `^[0-9]{3}[A-Z]{3}$` | `plateInvalid` |

Lo que se guarda es la forma compacta con un espacio entre cada grupo de letras y de números.

| Se escribe | Se guarda y se muestra | Archivo |
|------------|------------------------|---------|
| `ab-123-cd`, `ab123cd`, `A B-123 CD` | `AB 123 CD` | `guantera-AB123CD.pdf` |
| `abc123` | `ABC 123` | `guantera-ABC123.pdf` |
| `a 123 bcd` | `A 123 BCD` | `guantera-A123BCD.pdf` |
| `123abc` | `123 ABC` | `guantera-123ABC.pdf` |
| `AB 12 CD`, `AB.123.CD`, `AB/123/CD`, `ÑB 123 CD`, `ÁB 123 CD`, vacío | se rechaza | — |

### Fecha (RN2)

| Paso | Regla | Si falla |
|------|-------|----------|
| 1 | No está vacía | `dateRequired` |
| 2 | Coincide con `^(\d{2})/(\d{2})/(\d{4})$` | `dateInvalid` |
| 3 | El mes va de 1 a 12, el día existe en ese mes (con los bisiestos del calendario gregoriano) y la fecha es 01/01/1900 o posterior | `dateInvalid` |
| 4 | La fecha ISO no es posterior a hoy, la fecha local del dispositivo | `dateFuture` |

- Ejemplos, con hoy = 28/11/2026:
  - `28/11/2026` → `2026-11-28`, se acepta;
  - `29/11/2026` → `dateFuture`;
  - `31/02/2026`, `15/03/26`, `31/12/1899`, `5/3/2026`, `00/01/2026` → `dateInvalid`;
  - `29/02/2024` → se acepta;
  - `29/02/2025` → `dateInvalid`.
- Se muestra como `DD/MM/AAAA`.

### Kilometraje (RN3)

| Paso | Regla | Si falla |
|------|-------|----------|
| 1 | No está vacío | `kmRequired` |
| 2 | Coincide con `^(\d+\|\d{1,3}(\.\d{3})+)$` | `kmInvalid` |
| 3 | Sin los puntos, el número es ≤ 2.000.000 | `kmTooHigh` |

- Ejemplos:
  - `45000` y `45.000` → `45000`;
  - `1.200.000` → `1200000`;
  - `0` → `0`;
  - `2.000.000` → se acepta;
  - `2.000.001` → `kmTooHigh`;
  - `45,5`, `45.5`, `4.5000`, `-100`, `45 000`, `abc` → `kmInvalid`.
- No se compara con otros services (CL4).
- Se muestra con puntos de miles y " km": `45.000 km`, `0 km`, `1.200.000 km`.

### Qué se hizo (RN4)

**Normalización**, siempre y antes de todo: el texto pasa a NFC y cada `\t` pasa a ser un espacio.

**Medidas**, que se usan mientras se escribe y al guardar:

- `caracteres(v)` = `v.trim().length`
- `renglones(v)` = cantidad de `\n` en `v.trimStart()` + 1

**Mientras se escribe** (CL8, CL19, CL26):

| Situación | Resultado |
|-----------|-----------|
| Un cambio escrito deja `caracteres > 500` o `renglones > 20` | No se aplica |
| Un cambio pegado o arrastrado deja `caracteres > 500` o `renglones > 20` | Quedan los primeros 20 renglones y, de ahí, los primeros 500 caracteres. Se cuentan desde el primer carácter que no es un espacio, y los espacios del principio se conservan |
| `caracteres(v) == 500` | Se ve `workDoneMaxChars` |
| `renglones(v) == 20` | Se ve `workDoneMaxLines` |

**Al tocar Guardar**:

| Paso | Regla | Si falla |
|------|-------|----------|
| 1 | `v.trim()` no está vacío (CL7) | `workDoneRequired` |
| 2 | Cada carácter de `v.trim()` está en el conjunto admitido | `workDoneUnsupportedCharacters` (CL27) |

**Conjunto admitido**, que es lo que Helvetica de pdf-lib puede dibujar con WinAnsi (ver [research R7](./research.md#r7-caracteres-que-admite-qué-se-hizo-decidido-con-el-dueño)):

- `\n` (U+000A);
- U+0020–U+007E;
- U+00A0–U+00FF;
- € ‚ ƒ „ … † ‡ ˆ ‰ Š ‹ Œ Ž ‘ ’ “ ” • – — ˜ ™ š › œ ž Ÿ, que son U+20AC, U+201A, U+0192, U+201E, U+2026, U+2020, U+2021, U+02C6, U+2030, U+0160, U+2039, U+0152, U+017D, U+2018, U+2019, U+201C, U+201D, U+2022, U+2013, U+2014, U+02DC, U+2122, U+0161, U+203A, U+0153, U+017E y U+0178.

Ejemplos:

- `Cambio de aceite y filtro de aceite` → se acepta;
- `¿Pastillas? Sí — 2 × 1/2 €, 5W-30 «Elaion»` → se acepta;
- `Cambio de aceite 🚗`, `Revisión ✓`, `Filtro → nuevo`, `Ωmega` → `workDoneUnsupportedCharacters`.

**Se guarda** `v.trim()`. Los saltos de línea se respetan en la lista y en la libreta (CL20).

### Costo (RN5)

| Paso | Regla | Si falla |
|------|-------|----------|
| 1 | Si está vacío, el costo es `null` y no hay error | — |
| 2 | Coincide con `^\$?\s*(\d+\|\d{1,3}(?:\.\d{3})+)(?:[.,](\d{1,2}))?$` | `costInvalid` |
| 3 | `parte entera × 100 + decimales` ≤ 99.999.999.999. Con un solo decimal, el dígito vale decenas de centavos | `costTooHigh` |

| Se escribe | `costCents` | Se muestra |
|------------|-------------|------------|
| `85000` | 8500000 | `$ 85.000,00` |
| `85000,5` | 8500050 | `$ 85.000,50` |
| `85000.50` | 8500050 | `$ 85.000,50` |
| `85.000,50` | 8500050 | `$ 85.000,50` |
| `$ 85.000` | 8500000 | `$ 85.000,00` |
| `$85.000,50` | 8500050 | `$ 85.000,50` |
| `0` | 0 | `$ 0,00` |
| `1.234.56` | 123456 | `$ 1.234,56` |
| `999.999.999,99` | 99999999999 | `$ 999.999.999,99` |
| (vacío) | `null` | `—` |
| `85000,555`, `85,000`, `-500`, `85 000`, `$`, `,50`, `85.`, `abc` | — | `costInvalid` |
| `1.000.000.000` | — | `costTooHigh` |

## Orden (RN6)

- **Orden de la libreta**: `date` ascendente, después `km` ascendente, después `id` ascendente.
- **Orden de la lista**: exactamente el inverso de la libreta.
- **Ejemplo**: se cargan {10/01/2026, 30.000}, {15/03/2026, 45.000} y {15/03/2026, 45.200}, en cualquier orden. La libreta los muestra 30.000 → 45.000 → 45.200 y la lista 45.200 → 45.000 → 30.000.
- **Mismo día y mismo kilometraje** (CL21): en la libreta va primero el que se cargó primero (el `id` menor), y en la lista va último.

## Textos que se arman con datos (RN7 y confirmaciones)

| Texto | Cómo se arma |
|-------|--------------|
| `recordHeading(n)` | `Service N.º ${n}`, con n desde 1 en el orden de la libreta |
| `recordCount(n)` | `1 service registrado` si n = 1; si no, `${n} services registrados` |
| `downloadedOn(hoy)` | `Descargada el ${DD/MM/AAAA}` |
| `pageFooter(p, total)` | `Página ${p} de ${total}`, con total = services + 1 |
| `deleteRecordQuestion(r)` | `¿Eliminar el service del ${DD/MM/AAAA} a ${km formateado}? No se puede deshacer.` |
| `deleteVehicleQuestion(plate)` | `¿Eliminar el vehículo ${plate} y todos sus services? No se puede deshacer. Si querés una copia, descargá la libreta antes.` |

## Cambios de estado

```text
Vehículo
  (sin clave) ── registrar patente válida ─────────────► { plate, records: [], nextId: 1 }
  { plate, … } ── corregir con una patente válida ─────► { plate nueva, mismos records, mismo nextId }
  { plate, … } ── corregir con una patente no válida ──► sin cambios + plateInvalid (CL3)
  { plate, … } ── eliminar vehículo, confirmado ───────► (sin clave)
  { plate, … } ── eliminar vehículo, cancelado ────────► sin cambios

Service
  (no existe) ── Guardar con datos válidos ─► { id: nextId, … }, y nextId pasa a nextId + 1
  { id, … }   ── Editar y Guardar válido ───► { mismo id, datos nuevos }
  { id, … }   ── Eliminar, confirmado ──────► (no existe; el id no se reutiliza)
  cualquiera  ── Guardar con algún dato inválido ─► sin cambios + mensajes de cada campo (FR-006)
  cualquiera  ── Cancelar o Atrás ──────────► sin cambios, sin confirmación (FR-007)
```

Cualquier cambio que no se pueda escribir en el navegador deja todo como estaba y muestra `storageError` (FR-016, CL23).
