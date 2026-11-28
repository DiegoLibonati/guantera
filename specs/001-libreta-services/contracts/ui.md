# Contrato: interfaz

**Implementa**: FR-001–FR-012, FR-014, FR-016, FR-018–FR-020 · User Stories 1–6 · **Decisiones**: [research R9, R10, R12, R13, R14 y R18](../research.md#r9-campos-del-formulario)

## Textos

Todos los textos están en `src/constants/texts.ts`, copiados tal cual de la spec (FR-019). El código no escribe textos sueltos que vea el dueño. Un test compara este archivo con la tabla de abajo.

### Mensajes

| Clave                           | Texto                                                                                                                       | Origen         |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | -------------- |
| `plateInvalid`                  | La patente no es válida. Ejemplos válidos: AB 123 CD, ABC 123, A 123 BCD, 123 ABC.                                          | RN1            |
| `dateRequired`                  | Ingresá la fecha del service.                                                                                               | RN2            |
| `dateInvalid`                   | La fecha no es válida. Usá el formato DD/MM/AAAA.                                                                           | RN2, CL14      |
| `dateFuture`                    | La fecha no puede ser posterior a hoy.                                                                                      | RN2, CL15      |
| `kmRequired`                    | Ingresá el kilometraje.                                                                                                     | RN3            |
| `kmInvalid`                     | El kilometraje tiene que ser un número entero, sin decimales.                                                               | RN3, CL16      |
| `kmTooHigh`                     | El kilometraje no puede superar los 2.000.000 km.                                                                           | RN3, CL17      |
| `workDoneRequired`              | Ingresá qué se hizo.                                                                                                        | RN4, CL7       |
| `workDoneMaxChars`              | Máximo 500 caracteres.                                                                                                      | RN4, CL8, CL19 |
| `workDoneMaxLines`              | Máximo 20 renglones.                                                                                                        | RN4, CL26      |
| `workDoneUnsupportedCharacters` | Sacá los emojis o símbolos especiales: no se pueden poner en la libreta.                                                    | RN4, CL27      |
| `costInvalid`                   | El costo tiene que ser un monto en pesos, con hasta 2 decimales.                                                            | RN5, CL18      |
| `costTooHigh`                   | El costo no puede superar $ 999.999.999,99.                                                                                 | RN5            |
| `storageError`                  | No se pudo guardar en este dispositivo. Probá de nuevo o usá otro navegador.                                                | FR-016, CL23   |
| `emptyList`                     | Todavía no cargaste ningún service.                                                                                         | FR-008, FR-012 |
| `storageNotice`                 | Tus datos se guardan solo en este dispositivo. Descargá la libreta para tener una copia.                                    | FR-014         |
| `building`                      | Armando la libreta…                                                                                                         | FR-011         |
| `deleteRecordQuestion(r)`       | ¿Eliminar el service del [fecha] a [kilometraje]? No se puede deshacer.                                                     | CA12           |
| `deleteVehicleQuestion(plate)`  | ¿Eliminar el vehículo [patente] y todos sus services? No se puede deshacer. Si querés una copia, descargá la libreta antes. | CA18           |

### Títulos, campos y botones

| Clave                                                | Texto                                                                                   |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `appName`                                            | Guantera (es el `<title>` del documento)                                                |
| `plateTitle`                                         | Ingresá la patente de tu vehículo                                                       |
| `plateLabel`                                         | Patente                                                                                 |
| `save` / `cancel`                                    | Guardar / Cancelar                                                                      |
| `edit` / `delete`                                    | Editar / Eliminar                                                                       |
| `addRecord`                                          | Cargar service                                                                          |
| `downloadLogbook`                                    | Descargar libreta                                                                       |
| `editPlate`                                          | Corregir patente                                                                        |
| `deleteVehicle`                                      | Eliminar vehículo                                                                       |
| `formTitleNew` / `formTitleEdit`                     | Cargar service / Editar service                                                         |
| `dateLabel` / `dateHint`                             | Fecha / DD/MM/AAAA                                                                      |
| `kmLabel`                                            | Kilometraje                                                                             |
| `workDoneLabel`                                      | Qué se hizo                                                                             |
| `costLabel`                                          | Costo (opcional)                                                                        |
| `fieldDate`, `fieldKm`, `fieldWorkDone`, `fieldCost` | Fecha, Kilometraje, Qué se hizo, Costo. Se usan en la libreta y como `<dt>` en la lista |
| `noCost`                                             | —                                                                                       |

Los textos de la libreta (`Libreta de services`, `recordHeading`, `recordCount`, `downloadedOn` y `pageFooter`) están en [data-model.md](../data-model.md#textos-que-se-arman-con-datos-rn7-y-confirmaciones).

## Rutas

| Ruta                    | Condición                                     | Pantalla                              |
| ----------------------- | --------------------------------------------- | ------------------------------------- |
| `#/`                    | No hay vehículo                               | P1 Patente                            |
| `#/`                    | Hay vehículo                                  | P2 Principal                          |
| `#/services/nuevo`      | Hay vehículo (`VehicleRoute`)                 | P3 Formulario de service, para cargar |
| `#/services/:id/editar` | Hay vehículo y existe el service con ese `id` | P3 Formulario de service, para editar |
| `#/patente/corregir`    | Hay vehículo (`VehicleRoute`)                 | P4 Corregir patente                   |
| cualquier otra          | —                                             | Redirige a `#/`                       |

Si no se cumple la condición, la ruta redirige a `#/`, también cuando el dato desaparece por un cambio en otra pestaña (research R21). Al salir de P3 o P4 con Guardar o Cancelar, se vuelve con `navigate(-1)` si se llegó desde la app y con `navigate("/", { replace: true })` si no. Atrás equivale a Cancelar.

## Pantallas

### P1 Patente (User Story 1)

- `<h1>` `plateTitle`.
- `<form noValidate>` con:
  - el campo `plateLabel`, que es un `TextField` con `autocapitalize="characters"`, `autocorrect="off"`, `spellcheck={false}` y `autocomplete="off"`;
  - el botón `save`, de tipo submit.
- No hay Cancelar ni ninguna opción para cargar services (CA1).
- **Guardar**:
  - Si la patente no es válida, aparece `plateInvalid` junto al campo, el foco va al campo y no se guarda nada (CA4).
  - Si es válida, se registra. La misma ruta `#/` pasa a mostrar P2 con la patente formateada (CA2, CA3).
  - Si falla el guardado, aparece `storageError` en `role="alert"` y la pantalla sigue en P1.

### P2 Principal (User Stories 1, 3, 4, 5 y 6)

Orden de los elementos en el DOM:

1. `<h1>` con la patente en el formato de RN1, por ejemplo `AB 123 CD`.
2. `<p>` `storageNotice`, siempre visible, también con la lista vacía (FR-014, CA19).
3. Acciones:
   - `addRecord`: va a `#/services/nuevo`.
   - `downloadLogbook`: arma la libreta ([contracts/libreta-pdf.md](./libreta-pdf.md)). Mientras la arma, lleva `aria-disabled="true"`, ignora los toques y en la región `role="status"` de al lado se lee `building`. Si no hay services, esa región muestra `emptyList` y no se descarga nada (CA16).
   - `editPlate`: va a `#/patente/corregir`.
   - `deleteVehicle`: abre la confirmación con `deleteVehicleQuestion(plate)`. Con Eliminar se borra todo y se ve P1 (CA18). Con Cancelar no cambia nada.
4. Lista:
   - Con services, un `<ul>` en el orden de la lista (RN6).
   - Sin services, un `<p>` con `emptyList`.
5. Región `role="alert"` para `storageError`, si falla una eliminación.

**Cada service de la lista** (`ServiceRecordItem`, FR-008):

- Un `<dl>` con `<dt>` visualmente ocultos (`fieldDate`, `fieldKm`, `fieldWorkDone`, `fieldCost`) y estos `<dd>`:

  | Dato        | Ejemplo             | Notas                                                                                             |
  | ----------- | ------------------- | ------------------------------------------------------------------------------------------------- |
  | Fecha       | `15/03/2026`        |                                                                                                   |
  | Kilometraje | `45.000 km`         |                                                                                                   |
  | Qué se hizo | texto completo      | Con `white-space: pre-wrap` y `overflow-wrap: anywhere`, para respetar los saltos de línea (CL20) |
  | Costo       | `$ 85.000,00` o `—` |                                                                                                   |

- Botones `edit` y `delete`, con `aria-describedby` apuntando a la fecha y al kilometraje del service.
  - `edit` va a `#/services/:id/editar`.
  - `delete` abre la confirmación con `deleteRecordQuestion(r)`. Con Eliminar, el service desaparece y el foco va al `<h1>`. Con Cancelar, el service sigue (CA12).

### P3 Formulario de service (User Stories 2 y 5)

- `<h1>` `formTitleNew` o `formTitleEdit`.
- `<form noValidate>` con los campos en este orden:

  | Campo           | Elemento                                                                                                                                                                      | Al cargar | Al editar                                            |
  | --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ---------------------------------------------------- |
  | `dateLabel`     | `<input type="text">` con ayuda visible `dateHint` (`aria-describedby`)                                                                                                       | Vacío     | `DD/MM/AAAA`                                         |
  | `kmLabel`       | `<input type="text" inputmode="numeric">`                                                                                                                                     | Vacío     | Con puntos de miles, sin " km". Ejemplo: `45.000`    |
  | `workDoneLabel` | `<textarea>` con límites mientras se escribe ([data-model](../data-model.md#qué-se-hizo-rn4)). `workDoneMaxChars` y `workDoneMaxLines` van en una región `aria-live="polite"` | Vacío     | El texto guardado                                    |
  | `costLabel`     | `<input type="text" inputmode="decimal">`                                                                                                                                     | Vacío     | Como en la lista, por ejemplo `$ 85.000,00`, o vacío |

- Botones `save` (submit) y `cancel`.
- **Guardar**:
  - Se validan los cuatro campos a la vez (FR-006).
  - Si hay errores, cada mensaje aparece junto a su campo, con `aria-invalid="true"` y `aria-describedby`, el foco va al primer campo con error y no se guarda nada.
  - Si no hay errores, se carga o se edita el service y se vuelve a P2, donde ya se ve (FR-007, CA5, CA11).
  - Si falla el guardado, aparece `storageError` en `role="alert"`, los datos quedan escritos y se puede volver a intentar.
- **Cancelar**: vuelve a P2 sin guardar ni pedir confirmación (FR-007).

### P4 Corregir patente (User Story 6)

- `<h1>` `editPlate`.
- `<form noValidate>` con el campo `plateLabel`, que arranca con la patente actual, y los botones `save` y `cancel`.
- **Guardar**:
  - Si la patente no es válida, aparece `plateInvalid` y queda la anterior (CL3).
  - Si es válida, se actualiza sin pedir confirmación, conserva los services y se vuelve a P2 (FR-003, CA17).
  - Si falla el guardado, aparece `storageError`.
- **Cancelar**: vuelve sin cambios.

### Confirmación (`ConfirmDialog`)

- `<dialog>` abierto con `showModal()` y `aria-labelledby` apuntando al `<p>` con la pregunta.
- Botones `delete` y `cancel`. El foco arranca en `cancel`, la opción que no destruye nada.
- Esc equivale a Cancelar. Al cerrarse, el foco vuelve al botón que lo abrió o, si ese botón ya no existe, al `<h1>`.

## Accesibilidad

Cumple WCAG 2.2 nivel AA (FR-020, SC-008).

| Criterio              | Cómo se cumple                                                                                                                                                                                                 |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.3.1, 2.4.6, 3.3.2   | `<main>`, un `<h1>` por pantalla, `<label for>` en cada campo, ayuda de la fecha con `aria-describedby`, la lista como `<ul>` y `<dl>`                                                                         |
| 1.4.3, 1.4.11         | Texto con contraste de 4,5:1 o más. Bordes de los campos y foco con 3:1 o más                                                                                                                                  |
| 1.4.4, 1.4.10, 1.4.12 | Unidades `rem` sobre una raíz de `16px` fijos, sin alturas fijas y `overflow-wrap: anywhere`. Con el zoom del navegador al 200 % y a 320 px de ancho no hay scroll de costado ni nada cortado (FR-018, SC-005) |
| 2.1.1, 2.1.2          | Todo es `<button>`, `<input>` y `<textarea>` nativos. El `<dialog>` atrapa el foco y se cierra con Esc                                                                                                         |
| 2.4.3                 | Al cambiar de pantalla, el foco va al `<h1>` (`tabIndex={-1}`)                                                                                                                                                 |
| 2.4.7, 2.4.11         | `:focus-visible` con un contorno de 3 px o más, que el contenido de la página nunca tapa                                                                                                                       |
| 2.5.3                 | El nombre accesible de cada botón es su texto visible                                                                                                                                                          |
| 2.5.8                 | Objetivos táctiles de 44 × 44 px o más                                                                                                                                                                         |
| 3.3.1, 3.3.3          | Los errores tienen texto, están asociados a su campo y el foco va al primero                                                                                                                                   |
| 4.1.2                 | `aria-invalid`, `aria-describedby` y `aria-disabled` en el botón de descarga mientras se arma la libreta                                                                                                       |
| 4.1.3                 | `building` y `emptyList` (al descargar) en `role="status"`, `storageError` en `role="alert"`, y los límites de "Qué se hizo" en `aria-live="polite"`                                                           |

`<html lang="es-AR">` y `<title>Guantera</title>`.
