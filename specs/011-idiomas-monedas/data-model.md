# Data Model: Guantera v11 — Inglés de Estados Unidos y moneda de cada service

**Spec**: [spec.md](./spec.md) · **Plan**: [plan.md](./plan.md) · **Decisiones**: [research.md](./research.md) · **Base**: data model de [v9](../009-kilometraje-actual/data-model.md), [v6](../006-mi-perfil/data-model.md), [v5](../005-listas-paginadas/data-model.md), [v3](../003-varios-vehiculos/data-model.md) y [v2](../002-cuentas-sincronizacion/data-model.md)

v11 agrega dos datos: el idioma de cada cuenta y la moneda de cada costo (Key Entities de la spec). Las distancias se siguen guardando en kilómetros: las millas existen solo en el client. El idioma recordado sin sesión vive en el navegador y no llega al server. Sesiones, vehículos, el registro de actividad y el límite de emails siguen como en v10.

## Glosario: spec → código

| Spec | Server | Client |
| --- | --- | --- |
| Idioma (RN1) | `'es-AR'` y `'en-US'` (`Language`) | `"es-AR"` y `"en-US"` (`Language`), también en `<html lang>` |
| Idioma de la cuenta (Key Entities, FR-007) | `accounts.language` | `language` de `GET /api/me`, aplicado con `setLanguage` en `reload()` |
| Idioma recordado en el navegador (Key Entities, FR-008) | — | `localStorage["guantera-language"]` |
| Idioma que se ve | — | `language` de `useLanguage()` (`LanguageProvider`) |
| Cambiar el idioma sin sesión (RN3) | — | `LanguageToggle` en `AuthCard` |
| Tarjeta "Idioma" (RN3) | `PUT /api/me/language` → `AccountDAO.updateLanguage` | `LanguageCard` en `ProfilePage`; `updateLanguage` del provider |
| Moneda (RN7) | `services.currency`, `'ARS'` o `'USD'` (`Currency`) | `currency` del service (`Currency \| null`) |
| Moneda que viene elegida (RN7, CL14) | `lastCurrency` de `POST .../services/search` | `vehicle.lastCurrency ?? DEFAULT_CURRENCY[language]` |
| Selector de moneda y monto (RN7) | — | `CostField` en `ServiceRecordFormPage` |
| Millas (RN6) | — (siempre kilómetros) | `kmToMiles`, `milesToKm`, `formatDistance`, `parseDistance`, `resolveKm` |
| Emails en el idioma de la cuenta (RN10) | `emails.constant.ts` por idioma; `MailService.send…(to, token, language)` | — |
| Libreta en el idioma que se usa (RN11) | — | `buildLogbookContent(data, todayIso, language)` |

## Constantes y tipos

- **Server**:
  - `types/app.ts` suma `Language = "es-AR" | "en-US"` y `Currency = "ARS" | "USD"`. `SessionAccount` suma `language`; `ServiceRecord` y `ServiceRecordData` suman `currency: Currency | null`; `VehicleRecordsPage` suma `lastCurrency: Currency | null`; `Me` suma `language`.
  - `vars.constant.ts` suma `LANGUAGES` (`["es-AR", "en-US"]`) y `CURRENCIES` (`["ARS", "USD"]`), que usan los esquemas. Ningún código nuevo en `codes.constant.ts`: se usan `invalidPayload`, `noSession` y `sessionClosed`.
  - Los esquemas suman `LanguageString` y `CurrencyString` (`account.schema.ts` y `service_record.schema.ts`), `SignupBody` (`account.schema.ts`, con `language`) y `LanguageBody` (`profile.schema.ts`).
  - `emails.constant.ts`: `CONFIRMATION_EMAIL`, `PASSWORD_RESET_EMAIL` y `EMAIL_CHANGE_EMAIL` pasan a `Record<Language, EmailTemplate>`.
- **Client**:
  - `types/app.ts` suma `Language`, `Currency` y `Texts` (la forma del diccionario en español); `ServiceRecord` y `ServiceRecordData` suman `currency`; `VehicleRecordsPage` suma `lastCurrency`; `Me` suma `language`; `ServiceRecordFormValues` suma `currency: Currency`; `ToastKey` suma `"languageUpdated"`; `LogbookContent` suma los títulos de los datos de cada hoja.
  - `types/contexts.ts` suma `LanguageContextValue` (`language`, `texts`, `setLanguage`) y `updateLanguage: (language: Language) => Promise<ActionResult>` en el contexto de la cuenta; `types/props.ts`, las props de `LanguageToggle`, `LanguageCard` y `CostField`.
  - `vars.ts` suma `LANGUAGE_STORAGE_KEY` (`"guantera-language"`), `DEFAULT_LANGUAGE` (`"es-AR"`), `DEFAULT_CURRENCY` (`{ "es-AR": "ARS", "en-US": "USD" }`) y las constantes de la conversión (`KM_PER_MILE_MILLIONTHS = 1_609_344`). `KM_MAX` y `COST_MAX_CENTS` no cambian.
  - `texts.ts` exporta `texts: Record<Language, Texts>` ([contracts/ui.md](./contracts/ui.md#textos)).

## Migración 0007

`server/migrations/0007_idiomas_monedas.sql`, que aplica el runner de v2 al arrancar, en la misma transacción que las demás pendientes (research R1, R2, R3):

```sql
ALTER TABLE accounts
  ADD COLUMN language text NOT NULL DEFAULT 'es-AR'
    CHECK (language IN ('es-AR', 'en-US'));

ALTER TABLE services
  ADD COLUMN currency text CHECK (currency IN ('ARS', 'USD'));

UPDATE services SET currency = 'ARS' WHERE cost_cents IS NOT NULL;

ALTER TABLE services
  ADD CONSTRAINT services_currency_pair_check
    CHECK ((cost_cents IS NULL) = (currency IS NULL));
```

### `accounts` después de 0007

| Columna | Tipo | Regla |
| --- | --- | --- |
| Las de v2 y v3 | Como en v10 | Sin cambios |
| `language` | `text NOT NULL DEFAULT 'es-AR'` | `'es-AR'` o `'en-US'`. Las cuentas de v10 quedan en `'es-AR'` (FR-009, CA6) |

### `services` después de 0007

| Columna | Tipo | Regla |
| --- | --- | --- |
| Las de v1 a v5 | Como en v10 | Sin cambios. `km` sigue en kilómetros (FR-014) |
| `currency` | `text`, admite `NULL` | `'ARS'` o `'USD'` |
| — | `services_currency_pair_check` | Con costo, con moneda; sin costo, sin moneda (FR-013, CL6). Los services de v10 con costo quedan en `'ARS'` (CA22) |

**Quién inserta services por SQL**: el sembrado de la prueba de carga y los tests que insertan services con `cost_cents` tienen que mandar `currency` (research R3). Los que insertan sin costo no cambian.

## Idioma de la cuenta

### Crear la cuenta — `AccountDAO.createOrReplaceUnconfirmed`

Suma `language` al `INSERT` y a `ON CONFLICT ... DO UPDATE SET` (`language = EXCLUDED.language`): si se reemplaza una cuenta sin confirmar, vale el idioma del último alta (research R4). La sentencia sigue siendo una.

### Cambiar el idioma — `AccountDAO.updateLanguage`

```sql
UPDATE accounts SET language = $2 WHERE id = $1
```

Una sentencia, sin bloqueo propio: dos cambios a la vez dejan el último (CL9). Si no actualiza ninguna fila, la cuenta ya no existe y la respuesta es la de una sesión cerrada, como en los demás endpoints de la cuenta.

### Lecturas que suman `language`

| Sentencia | Cambio |
| --- | --- |
| `SessionDAO.touch` (cada pedido con sesión) | `SELECT s.account_id, a.email, a.language`: ya hace `JOIN accounts` |
| `VehicleDAO.findMe` (`GET /api/me`) | Suma `a.language` a la fila de la cuenta que ya lee |
| `AccountDAO.renewConfirmLink` (reenvío del enlace) | `RETURNING id, language` |
| `AccountDAO.setResetLink` (recuperación) | `RETURNING id, language` |

Ninguna lectura suma una sentencia ([contracts/api.md](./contracts/api.md#consultas-por-endpoint)).

## Moneda de cada service

### Agregar, editar y leer

- `ServiceRecordDAO.create`: el `INSERT` suma `currency`, y el `RETURNING`, el `SELECT` del reintento con el mismo `requestId` y `findByRequestId` la devuelven. La subida del kilometraje de v9 no cambia.
- `ServiceRecordDAO.update`: `SET ... cost_cents = $7, currency = $8`, y la devuelve. El bloqueo de v9 no cambia.
- `ServiceRecordDAO.findById`, la búsqueda y `VehicleDAO.findById` (libreta) suman `currency` a cada service (`'currency', s.currency` en los `json_build_object`).

### `lastCurrency` en la búsqueda

`ServiceRecordDAO.search` suma una columna a su sentencia (research R14):

```sql
(
  SELECT s.currency FROM services s
  WHERE s.vehicle_id = v.id AND s.currency IS NOT NULL
  ORDER BY s.date DESC, s.km DESC, s.id DESC
  LIMIT 1
) AS "lastCurrency"
```

Mira todos los services del vehículo, sin la búsqueda ni el año, en el orden de "Último" (RN12 de v4), igual que `lastRecord`.

## Validación de los pedidos

| Pedido | Regla | Si no se cumple |
| --- | --- | --- |
| `POST /api/accounts` | `language` es `"es-AR"` o `"en-US"` (TypeBox) | `400 invalidPayload` |
| `PUT /api/me/language` | `{ language }`, nada más | `400 invalidPayload` |
| Alta y edición de un service | `currency` es `"ARS"`, `"USD"` o `null` (TypeBox) | `400 invalidPayload` |
| Alta y edición de un service | `currency === null` si y solo si `costCents === null` (`ServiceRecordService`, `isNormalizedData`) | `400 invalidPayload`, sin llegar a la base |

Los límites del monto (`0` a `99999999999` centavos) y del kilometraje (`0` a `2000000` km) son los de v1, para las dos monedas y los dos idiomas.

## Estado del client

### `LanguageProvider` (nuevo)

| Estado | Inicial | Cambia con |
| --- | --- | --- |
| `language` | Lo guardado en `localStorage` si es válido; si no, `navigator.languages[0]` (`en` o `en-…` da `"en-US"`; lo demás, `"es-AR"`) (research R7) | `setLanguage(language)`, que también lo guarda en `localStorage` (dentro de un `try`) |

- `texts` es `texts[language]`, del mismo objeto en cada dibujo.
- Un efecto de diseño pone `document.documentElement.lang = language`.
- `setLanguage` lo llaman `LanguageToggle` (sin sesión), `reload()` (al abrir la sesión) y `updateLanguage` (después de guardarlo en la cuenta). Nada más.

### `GuanteraProvider`

| Acción | Cambio en v11 |
| --- | --- |
| `reload()` | Con la sesión abierta, `setLanguage(result.data.language)` y el estado `signedIn` en el mismo dibujo (research R8) |
| `applyList` | No toca el idioma |
| `endSession` | No toca el idioma (CL11) |
| `updateLanguage(language)` (nueva) | `AccountService.updateLanguage`; si sale bien, `setLanguage`. Devuelve `ActionResult`, como `updateMileage` |
| `addRecord`, `updateRecord` | Mandan `currency` con el resto del service |

`VehicleRecordsPage` trae `lastCurrency`, y `emptyRecordsPage` la arranca en `null`.

### Ventana del service (`ServiceRecordFormPage`)

| Campo | Al agregar | Al editar | Al guardar |
| --- | --- | --- | --- |
| `km` | Vacío | `toDisplayDistance(record.km, language)` | `resolveKm(values.km, language, record?.km ?? null)`: kilómetros, y los mismos de antes si el número no cambió (CL12) |
| `cost` | Vacío | `formatAmount(record.costCents, language)`, o vacío | `parseCost(values.cost, language)` |
| `currency` | `vehicle.lastCurrency ?? DEFAULT_CURRENCY[language]` (CA20, CA21, CL14) | `record.currency`, o la de agregar si no tiene costo (CL15) | La elegida si hay monto; `null` si el monto está vacío (CL6) |

### Ventana "Actualizar kilometraje" (`UpdateMileagePage`)

El campo arranca con `toDisplayDistance(currentMileage.km, language)` y se guarda `resolveKm(valor, language, currentMileage.km)`: si el número no cambió, los mismos kilómetros con la fecha de hoy (CL13).

### Tarjeta "Idioma" (`LanguageCard`, en `ProfilePage`)

| Estado | Valor |
| --- | --- |
| `chosen` | El idioma marcado: el que se ve, o el que se tocó mientras se guarda |
| `pending` | `true` mientras se guarda: se ignoran los cambios |
| `failed` | `true` si no se pudo guardar: muestra `saveError` y `chosen` vuelve al idioma que se ve (CL18) |

## Transiciones del idioma que se ve

```text
Primera visita ──(navegador en inglés)──> en-US
              └─(cualquier otro)───────> es-AR
Sin sesión ──(LanguageToggle)──> el otro, recordado en el navegador
Abrir la sesión (iniciar, confirmar la cuenta, actualizar) ──> el de la cuenta, recordado
Con sesión ──(LanguageCard, guardado)──> el elegido, en la cuenta y recordado
Con sesión ──(LanguageCard, error)──> sin cambios
Salir (cerrar sesión, eliminar la cuenta, sesión cerrada) ──> sin cambios (CL11)
```
