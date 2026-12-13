# Contrato: interfaz del client (cambios sobre v10)

**Implementa**: FR-001–FR-006, FR-008, FR-010–FR-012, FR-014, FR-015 · RN1–RN9, RN11, RN12 · CA1, CA2, CA4, CA7–CA24, CA26–CA28 · CL1–CL7, CL11–CL25 · **Decisiones**: [research R6–R16, R18, R19](../research.md) · **Datos**: [data-model.md](../data-model.md#estado-del-client) · **Base**: [contracts/ui.md de v10](../../010-acciones-vehiculo/contracts/ui.md), [de v9](../../009-kilometraje-actual/contracts/ui.md), [de v7](../../007-iconos/contracts/ui.md), [de v6](../../006-mi-perfil/contracts/ui.md), [de v5](../../005-listas-paginadas/contracts/ui.md) y [de v4](../../004-diseno-busqueda/contracts/ui.md), y [contracts/addresses.md de v8](../../008-mantenimiento-tecnico/contracts/addresses.md)

Sigue vigente todo el contrato de v4 a v10: sistema visual, ventanas, avisos, estados, foco, accesibilidad, la letra al 200 %, el criterio de subrayado, los íconos, las direcciones en inglés, las medidas en rem y la barra de acciones. Todo lo que dicen esos contratos con un texto en español vale igual con su texto en inglés. Este documento dice solo qué cambia y qué se agrega.

## Idioma

### `LanguageProvider` y `useLanguage()` (nuevos)

`client/src/contexts/LanguageContext/` con `LanguageContext.tsx` y `LanguageProvider.tsx`, y `client/src/hooks/useLanguage.tsx`.

- Va en `App.tsx` por fuera de `GuanteraProvider`: `HashRouter > LanguageProvider > GuanteraProvider > NoticeProvider > GuanteraRouter`.
- `useLanguage()` da `{ language, texts, setLanguage }`. `texts` es `texts[language]`.
- El idioma inicial, lo que se guarda en `localStorage["guantera-language"]` y `<html lang>` siguen [research R7](../research.md#r7-idioma-inicial-y-recordado-rn2-fr-004-fr-008-cl1-cl2-cl17). Leer y escribir `localStorage` es E/S, así que va en `client/src/services/languageStorageService.ts` (`LanguageStorageService.read()` y `write(language)`, cada uno dentro de un `try`), y el idioma del navegador lo interpreta el helper puro `detectLanguage` (agregado al armar las tareas).
- Todo componente o página que muestra un texto lo toma de `useLanguage()`. Ninguno importa `texts` directamente (salvo `LanguageProvider`, y los helpers que reciben `language`).
- `LanguageContext` se crea con `null` y `useLanguage()` falla fuera de `LanguageProvider`, como `useGuanteraContext()`. En los tests, los componentes sueltos se montan con `renderWithLanguage`, y las utilidades que montan la app ya incluyen el provider (tasks.md).

### Qué cambia de idioma y qué no (RN4)

| Cambia | No cambia |
| --- | --- |
| Todo texto de `texts`: títulos, botones, etiquetas, pistas, errores, avisos, estados vacíos, confirmaciones, globos y nombres para el lector de pantalla | "Guantera", la patente, lo que escribió el dueño y las direcciones |
| Fechas, números, distancias y costos (R11, R12, R15) | La pestaña del navegador: "Guantera" en los dos idiomas (CA16) |
| `<html lang>` (RN12) | Lo escrito en los campos (RN3, CL25) |

## Sistema visual

Una variable nueva por uso en `client/src/styles/global.css` ([004]):

| Variable | Valor | Uso |
| --- | --- | --- |
| `--cost-amount-min-width` | La que permite que con la letra normal el selector y el monto entren en una fila desde 320 px, en `rem`. Se fija al implementar, midiendo en Chrome (R13, CL24) | Base flexible del monto en la fila de moneda y monto |

Sin colores nuevos. El selector de moneda usa los colores, el borde, las esquinas y el foco de los campos (`.text-field__input`), y la tarjeta "Idioma" los de las tarjetas de "Mi perfil".

## Componentes

### `LanguageToggle` (nuevo)

`client/src/components/LanguageToggle/` (`.tsx` + `.css`). Lo dibuja `AuthCard` al pie, debajo de todo su contenido, solo sin sesión (RN3).

```html
<div class="auth-card__footer">
  <button type="button" class="action action--text" lang="en-US">
    <svg aria-hidden="true">…languages…</svg>
    English
  </button>
</div>
```

- Texto: el nombre corto del otro idioma, `texts.languageToggle`: "English" en español y "Español" en inglés, con `lang` del idioma que nombra (RN12).
- Al tocarlo: `setLanguage(otro)`. Sin pedido al server, sin paso en el historial, sin tocar la cuenta (CL26). El foco queda en el botón.
- Subrayado: como los botones de texto entre los textos de un formulario, siempre ([005]).

### `AuthCard` (cambia)

Suma el pie con `LanguageToggle` si `status !== "signedIn"`. Lo usan iniciar sesión, crear cuenta, recuperar la contraseña, crear una contraseña nueva, "Confirmá tu email" y las tres pantallas de los enlaces de los emails (RN3).

### `LanguageCard` (nuevo)

`client/src/components/LanguageCard/` (`.tsx` + `.css`). Props (`LanguageCardProps`): `chosen: Language`, `pending: boolean`, `failed: boolean` y `onChoose: (language: Language) => void`. `ProfilePage` la dibuja después de la tarjeta "Contraseña" y antes de "Eliminar cuenta".

```html
<section class="profile-card">
  <h2 id="language-title">Idioma</h2>
  <div role="radiogroup" aria-labelledby="language-title" class="language-card__options">
    <label class="language-card__option" lang="es-AR">
      <input type="radio" name="language" value="es-AR" checked />
      Español (Argentina)
    </label>
    <label class="language-card__option" lang="en-US">
      <input type="radio" name="language" value="en-US" />
      English (United States)
    </label>
  </div>
  <!-- solo si no se pudo guardar -->
  <p class="alert-message">…No se pudo guardar. Revisá tu conexión e intentá de nuevo.</p>
</section>
```

- Las opciones van una debajo de la otra, en el orden de RN1, sin íconos ni banderas (CA7), cada una de al menos `--control-height` de alto, con toda la fila tocable.
- Elegir la otra la guarda al instante (R10). Mientras se guarda, el grupo lleva `aria-disabled="true"` y un cambio no hace nada. Si sale bien, el aviso "Language updated." o "Idioma actualizado.", ya en el idioma nuevo. Si falla, `AlertMessage` con `saveError`, en el idioma que se veía, y vuelve la opción de antes (CL18).
- El `<h2>` lleva el mismo `hyphens` de los títulos de las tarjetas de "Mi perfil" ([006]).

### `CostField` (nuevo)

`client/src/components/CostField/` (`.tsx` + `.css`). Props (`CostFieldProps`): `amount`, `currency`, `onAmountChange`, `onCurrencyChange`, `error` e `inputRef`. Reemplaza al `TextField` de costo de la ventana del service.

```html
<div class="cost-field">
  <label for="service-record-cost" class="text-field__label">Costo (opcional)</label>
  <div class="cost-field__row">
    <div class="cost-field__currency">
      <span class="cost-field__code" aria-hidden="true">USD <svg>…chevron-down…</svg></span>
      <select aria-label="Moneda" class="cost-field__select">
        <option value="ARS">ARS — Peso argentino</option>
        <option value="USD" selected>USD — Dólar estadounidense</option>
      </select>
    </div>
    <div class="text-field__control"><input id="service-record-cost" inputmode="decimal" … /></div>
  </div>
  <p class="field-hint">…</p>
</div>
```

- **Selector**: el `<select>` nativo, transparente, ocupa todo el `.cost-field__currency`, y el `span` de abajo muestra el código y la flecha. La flecha gira con `:open`, como la del año ([007]). El ancho lo da el código (RN7).
- **Monto**: el campo de siempre, sin el "$" de v4. Su `<label>` es "Costo (opcional)" o "Cost (optional)", y el error o la pista van en su `aria-describedby`.
- **Fila**: `display: flex; flex-wrap: wrap; gap: var(--space-2)` (no hay una variable `--field-gap`: la ventana del service usa las `--space-*`, como `ServiceRecordFormPage.css`); el selector con `flex: none`; el monto con `flex: 1 1 var(--cost-amount-min-width)`. Si no entran, el monto pasa abajo a todo el ancho (CL24).
- **Monedas**: los códigos `ARS` y `USD` son datos (`CURRENCIES` de `vars.ts`), iguales en los dos idiomas; los nombres son textos.

### Cambian

| Componente o página | Cambio |
| --- | --- |
| Todos los que muestran textos | `useLanguage()` en lugar de importar `texts` |
| `DateField` | Pista y lectura en el formato del idioma; en el celular, el texto encima del calendario con `formatDate(…, language)` (R11) |
| `ServiceRecordFormPage` | `CostField`; el kilometraje con `suffix` `texts.kmSuffix` ("km" o "mi"); valores iniciales y guardado del [data-model](../data-model.md#ventana-del-service-servicerecordformpage) |
| `UpdateMileagePage` | Sufijo y pista del idioma; arranca con `toDisplayDistance` y guarda con `resolveKm` (CL13) |
| `ServiceRecordItem` | Fecha, distancia y costo con el idioma y la moneda; los nombres de "Editar" y "Eliminar" con la fecha y la distancia del idioma (CA17) |
| `VehicleCard`, `MileageCard`, `VehiclePage`, `MyVehiclesPage`, `Paginator`, `ServiceRecordFilters` | Fechas, distancias, contadores y "Página X de Y" con el idioma |
| `ProfilePage` | Suma `LanguageCard` y orquesta `updateLanguage` |
| `ConfirmDialog` de eliminar un service o un vehículo | Fecha, distancia y cantidad con el idioma |

### Íconos

RN4 de v7 suma `Languages`, solo en `LanguageToggle`. Se dibuja con `Icon`. No hay un test que liste los íconos de toda la app: `LanguageToggle.test.tsx` comprueba la clase `lucide-languages`, y `CostField.test.tsx` la `lucide-chevron-down` del selector.

## Rutas

Sin rutas nuevas ni cambios en las direcciones: son las mismas en los dos idiomas (RN4, RN3 de v8). `GuanteraRouter.addresses.test.tsx` no suma filas. La tarjeta "Idioma" no tiene dirección propia (aclaración del 2026-12-13).

## Formatos

| Dato | Español | Inglés | Helper |
| --- | --- | --- | --- |
| Fecha | 15/03/2026 | 03/15/2026 | `formatDate(iso, language)` |
| Fecha que se escribe | DD/MM/AAAA | MM/DD/YYYY | `parseDate(raw, todayIso, language)` |
| Número | 45.000 | 45,000 | `groupThousands(n, language)` |
| Distancia | 45.000 km | 27,962 mi | `formatDistance(km, language)` |
| Distancia en un campo | 45.000 | 27,962 | `toDisplayDistance(km, language)` |
| Costo | $ 85.000,50 · US$ 120,00 | ARS 85,000.50 · $120.00 | `formatCost(cents, currency, language)` |
| Monto en un campo | 85.000,50 | 85,000.50 | `formatAmount(cents, language)` |
| Sin costo | — | — | `formatCost(null, null, language)` |

## Libreta

`buildLogbookContent(data, todayIso, language)` arma todo el contenido en el idioma que se ve al tocar "Descargar libreta", también los títulos de los datos de cada hoja, y `logbookPdfService` solo lo dibuja. El detalle está en el [contrato de la libreta](../../001-libreta-services/contracts/libreta-pdf.md), que este plan actualizó con la nota "Modificado por 011" (research R16).

## Textos

`client/src/constants/texts.ts` exporta `texts: Record<Language, Texts>`, con los textos tal cual la sección "Textos de la interfaz" de la spec. El español define `Texts`, y el inglés tiene que tener las mismas claves con los mismos datos (research R18). Todos los textos de v1 a v10 suman su versión en inglés con la misma clave.

### Se agregan

| Clave | Español | Inglés | Dónde |
| --- | --- | --- | --- |
| `languageToggle` | English | Español | `LanguageToggle`, con `lang` del idioma que nombra |
| `languageTitle` | Idioma | Language | Título de `LanguageCard` y nombre del grupo |
| `languageNameEs` | Español (Argentina) | Español (Argentina) | Opción de `LanguageCard`, con `lang="es-AR"` |
| `languageNameEn` | English (United States) | English (United States) | Opción de `LanguageCard`, con `lang="en-US"` |
| `languageUpdated` | Idioma actualizado. | Language updated. | Aviso (`ToastKey`) |
| `currencyLabel` | Moneda | Currency | `aria-label` del selector |
| `currencyNameArs` | ARS — Peso argentino | ARS — Argentine peso | Opción del selector |
| `currencyNameUsd` | USD — Dólar estadounidense | USD — US dollar | Opción del selector |

### Cambian

| Clave | Español | Inglés |
| --- | --- | --- |
| `costInvalid` | El costo tiene que ser un monto con hasta 2 decimales. | Cost must be an amount with up to 2 decimals. |
| `costTooHigh(max)` (pasa a recibir el máximo) | El costo no puede superar `${max}`. | Cost can't be more than `${max}`. |
| `kmSuffix` | km | mi |
| `kmTooHigh` | El kilometraje no puede superar los 2.000.000 km. | Mileage can't be more than 1,242,742 mi. |
| `mileageHint` | Lo que marca hoy el tablero. | What your dashboard shows today, in miles. |
| `dateHint` | DD/MM/AAAA | MM/DD/YYYY |

### Se sacan

`costPrefix` ("$"): lo reemplaza el selector de moneda (RN7).

## Foco

| Momento | El foco va a |
| --- | --- |
| Se toca `LanguageToggle` | Se queda en el botón, que cambia de texto |
| Se elige una opción de `LanguageCard`, se guarde o no | Se queda en el radio que se tocó; si falla, en el que vuelve a estar marcado |
| Error del costo al guardar un service | El campo del monto, como hasta v10 |
| Cambia el idioma | Nada se monta de nuevo: el foco no se mueve |

## Accesibilidad

- **Pronunciación** (RN12): `<html lang>` sigue al idioma; los nombres de los idiomas llevan su propio `lang`.
- **Tarjeta "Idioma"**: grupo de radios con nombre, "1 de 2" y el estado marcado del navegador. El aviso del cambio entra por la región de avisos de v4.
- **Selector de moneda**: el lector anuncia "Moneda" o "Currency" y la opción completa, por ejemplo "USD — Dólar estadounidense". El `span` con el código está oculto para el lector.
- **Botones de solo un ícono**: sus nombres llevan la fecha y la distancia del idioma (CA17). Los globos dicen lo mismo, en el idioma que se ve.
- **jest-axe** sin excepciones en `LanguageToggle`, `LanguageCard` (con y sin error), `CostField` (con y sin error), `AuthCard` con y sin sesión, `ProfilePage` y `ServiceRecordFormPage` en los dos idiomas.
- **Lo que jsdom no ve** (research R19): a 320 px con la letra al 200 % y con la letra normal, en los dos idiomas, ningún texto se corta ni se superpone, nada se desplaza de costado, la fila de moneda y monto entra en una fila con la letra normal y pasa de renglón solo con la letra grande (CA15, CL24). Se mide en Chrome con `<iframe>` del mismo origen o con Chrome sin ventana por CDP ([005], [010]).
