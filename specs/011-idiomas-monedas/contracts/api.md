# Contrato: API del server (cambios sobre v10)

**Implementa**: FR-007, FR-009–FR-013 · RN2, RN3, RN7, RN10, RN13 · CA3, CA5, CA6, CA18–CA25 · CL5, CL6, CL8, CL9, CL14, CL26 · **Decisiones**: [research R1–R5, R14, R17](../research.md) · **Datos**: [data-model.md](../data-model.md) · **Base**: [contracts/api.md de v9](../../009-kilometraje-actual/contracts/api.md), [de v6](../../006-mi-perfil/contracts/api.md), [de v5](../../005-listas-paginadas/contracts/api.md), [de v3](../../003-varios-vehiculos/contracts/api.md) y [de v2](../../002-cuentas-sincronizacion/contracts/api.md)

Siguen vigentes todas las reglas generales de v2 a v10: base `/api` en el mismo origen, JSON, esquemas TypeBox con `additionalProperties: false`, cookie de sesión, chequeo de `Origin` en los `POST`, `PUT`, `PATCH` y `DELETE`, `Cache-Control: no-store`, tiempos máximos y errores como `{ "code" }`. Las direcciones no cambian, ni las de la API ni las de los enlaces de los emails (RN4). El server sigue sin conocer las millas: todas las distancias van en kilómetros. Este documento dice solo qué cambia y qué se agrega.

## Errores

No hay códigos de error nuevos. Lo nuevo usa estos:

| HTTP | `code` | Cuándo | Texto en el client |
| --- | --- | --- | --- |
| 400 | `invalidPayload` | `language` ausente o distinto de `"es-AR"` y `"en-US"`; `currency` ausente o distinta de `"ARS"`, `"USD"` y `null`; `currency` y `costCents` que no coinciden (uno `null` y el otro no); propiedades de más | No se muestra al usar la app: el client siempre manda valores válidos. Una pestaña con el client de v10 abierta durante la publicación ve `saveError` (research R4) |
| 401 | `noSession`, `sessionClosed` | Como en v2; también si la cuenta ya no existe al cambiar el idioma | Como en v2 |
| 403 | `forbiddenOrigin` | Desde otro origen, como en v5 | — |
| 415 | `unsupportedMediaType` | Sin `Content-Type: application/json` | — |

## Objetos

```ts
type Language = "es-AR" | "en-US";
type Currency = "ARS" | "USD";
```

### `Me` (`GET /api/me`)

Suma `language`, el idioma de la cuenta (FR-007):

```json
{
  "email": "ann@mail.com",
  "language": "en-US",
  "vehicleCount": 1,
  "page": 1,
  "pageCount": 1,
  "vehicles": [ … ]
}
```

El client lo aplica al abrir o actualizar Guantera, al iniciar sesión y al confirmar la cuenta (research R8). Las otras páginas de la lista lo traen igual, y el client no las usa para cambiar el idioma.

### `ServiceRecord`

Suma `currency`, al lado de `costCents`:

```json
{ "id": 7, "date": "2026-03-15", "km": 45000, "workDone": "Cambio de aceite", "costCents": 12000, "currency": "USD" }
```

- Con `costCents` entero, `currency` es `"ARS"` o `"USD"`. Con `costCents: null`, `currency: null` (FR-013, CL6).
- Los services de v10 con costo llegan con `"ARS"` (CA22).
- `km` sigue en kilómetros (FR-014).
- Lo traen la búsqueda (`records`), `GET .../services/:serviceId`, `GET /api/vehicles/:vehicleId` (libreta), el alta y la edición.

### `VehicleRecordsPage` (`POST /api/vehicles/:vehicleId/services/search`)

Suma `lastCurrency: Currency | null`: la moneda del service más reciente del vehículo que tiene costo, en el orden de "Último" (`date`, `km` e `id`, de mayor a menor), sin mirar la búsqueda ni el año. `null` si ningún service tiene costo o el vehículo no tiene services (RN7, CL14). La usa la ventana del service para la moneda que viene elegida (research R14).

## `POST /api/accounts` — Crear cuenta (FR-009) — **cambia**

- **Cuerpo**: `{ "email": "ann@mail.com", "password": "…", "language": "en-US" }`. `language` es el idioma que se ve al tocar "Crear cuenta" y es obligatorio.
- **Lo demás no cambia**: respuestas, límite de emails, reemplazo de una cuenta sin confirmar y registro de actividad de v2. Si reemplaza una cuenta sin confirmar, el idioma también se reemplaza.
- **Email**: el de confirmación va en el idioma del cuerpo (escenario 2 de la User Story 5).

## `PUT /api/me/language` 🔒 — Cambiar el idioma de la cuenta (FR-006, FR-007, RN3, CL9) — **nuevo**

- **Cuerpo**: `{ "language": "en-US" }`.
- **`204`**: sin cuerpo. Quedó guardado; el client cambia el idioma y muestra el aviso.
- **Reglas**:
  - una sentencia: `UPDATE accounts SET language = $2 WHERE id = $1`. Dos cambios a la vez dejan el último que llegó (CL9);
  - mandar el mismo idioma que ya tiene da `204` y no cambia nada;
  - no registra actividad (Assumptions) y no toca las sesiones, los cambios de email pendientes ni los emails ya enviados (CL8).
- **Errores**: `400 invalidPayload`, `401 noSession` o `sessionClosed`, `403 forbiddenOrigin`, `415`.

## Alta y edición de un service — **cambian**

`POST /api/vehicles/:vehicleId/services` y `PUT /api/vehicles/:vehicleId/services/:serviceId` suman `currency` al cuerpo, obligatoria:

```json
{ "requestId": "…", "date": "2026-03-15", "km": 48280, "workDone": "Cambio de aceite", "costCents": 12000, "currency": "USD" }
```

- `currency` es `"ARS"` o `"USD"` si hay `costCents`, y `null` si no. Si no coinciden, `400 invalidPayload`.
- `km` siempre en kilómetros: el client convierte las millas antes de mandar (RN6).
- La respuesta es el `ServiceRecord` con su `currency`. El alta repetida con el mismo `requestId` devuelve el guardado, con su moneda, aunque el reintento traiga otra.
- La subida del kilometraje actual de v9 no cambia: compara kilómetros guardados.

## Emails (RN10, FR-012) — **cambian**

| Email | Idioma | Asunto en inglés |
| --- | --- | --- |
| Confirmar la cuenta, al crearla | El del cuerpo de `POST /api/accounts` | Confirm your Guantera email |
| Confirmar la cuenta, reenvío (`POST /api/accounts/confirmation-emails`) | El de la cuenta, aunque la pantalla esté en el otro idioma (CL26) | Confirm your Guantera email |
| Recuperar la contraseña (`POST /api/password-resets/emails`) | El de la cuenta (CA25) | Reset your Guantera password |
| Cambiar el email (`POST /api/me/email-changes`) | El de la cuenta al pedirlo | Confirm your new Guantera email |

- Los textos completos, en los dos idiomas, son los de "Emails" en la spec. Conservan los renglones de v2 y v6: el enlace solo en su renglón, con un renglón vacío antes y después.
- Los enlaces son los mismos en los dos idiomas.
- Un email ya enviado queda en su idioma aunque después cambie el de la cuenta (CL8).

## Cambian por dentro

| Endpoint | Cambio |
| --- | --- |
| Todos los que piden sesión | `SessionDAO.touch` trae también `a.language`, de la fila de la cuenta que ya lee |
| `GET /api/me` | `findMe` suma `a.language` |
| `POST .../services/search` | Suma `currency` en cada service y `lastCurrency` en la misma sentencia |
| `GET /api/vehicles/:vehicleId`, `GET .../services/:serviceId` | Suman `currency` en cada service |
| `POST /api/accounts/confirmation-emails`, `POST /api/password-resets/emails` | La sentencia que renueva el enlace devuelve también el idioma, para el email |

## Consultas por endpoint

Suma o reemplaza estas filas en las tablas de [v2](../../002-cuentas-sincronizacion/contracts/api.md#consultas-por-endpoint), [v3](../../003-varios-vehiculos/contracts/api.md#consultas-por-endpoint), [v5](../../005-listas-paginadas/contracts/api.md#consultas-por-endpoint), [v6](../../006-mi-perfil/contracts/api.md#consultas-por-endpoint) y [v9](../../009-kilometraje-actual/contracts/api.md#consultas-por-endpoint). "S" es la validación de la sesión. Ninguna depende de la cantidad de vehículos ni de services.

| Endpoint | Sentencias | Detalle |
| --- | --- | --- |
| `PUT /api/me/language` | S + 1 | El `UPDATE` de la cuenta. Con el cuerpo inválido, S |
| `POST /api/accounts` | Como en v2 | El idioma va en la misma sentencia del alta |
| `GET /api/me`, `POST .../services/search`, `GET /api/vehicles/:vehicleId` | Como en v9 | Suman columnas de las filas que ya leen; `lastCurrency` es una subconsulta de la misma sentencia |
| Alta y edición de un service | Como en v9 | La moneda va en la misma sentencia |
| Emails | Como en v2 y v6 | El idioma sale de una sentencia que ya existe |

## Capas del server

| Capa | Cambio |
| --- | --- |
| `migrations/` | `0007_idiomas_monedas.sql` ([data-model.md](../data-model.md#migración-0007)) |
| `routes/` | `profile.route.ts` suma `PUT /me/language`, con `onRequest: [app.requireSession]`. `account.route.ts`: el alta usa `SignupBody` |
| `schemas/` | `account.schema.ts`: `LanguageString` y `SignupBody` (`CredentialsBody` sigue para iniciar sesión). `profile.schema.ts`: `LanguageBody`. `me.schema.ts`: `MeSchema` con `language`. `service_record.schema.ts`: `CurrencyString`, `currency` en `recordFields` y en `ServiceRecordSchema`, `lastCurrency` en `VehicleRecordsPageSchema` |
| `controllers/` | `profile.controller.ts`: `updateLanguage` (`204`). `account.controller.ts`: pasa `language` al service |
| `services/` | `profile.service.ts`: `updateLanguage`. `account.service.ts`: `createAccount` con `language`, y el reenvío con el idioma de la cuenta. `password_reset.service.ts`: `PendingReset` lleva `language`. `service_record.service.ts`: `isNormalizedData` exige el par. `mail.service.ts`: cada envío recibe `language` |
| `daos/` | `account.dao.ts`: `createOrReplaceUnconfirmed` con `language`, `renewConfirmLink` y `setResetLink` lo devuelven, `updateLanguage` nuevo. `session.dao.ts`: `touch` con `language`. `vehicle.dao.ts`: `findMe` con `language`, `findById` con `currency`. `service_record.dao.ts`: `create`, `update`, `findById`, `findByRequestId` y `search` con `currency`, y `search` con `lastCurrency` |
| `constants/` | `emails.constant.ts`: cada plantilla por idioma. `vars.constant.ts`: `LANGUAGES` y `CURRENCIES`. Sin códigos nuevos |
| `plugins/` | `session.plugin.ts`: `request.account` lleva `language` |
| `types/` | `Language`, `Currency`, y los campos nuevos de `SessionAccount`, `Me`, `ServiceRecord`, `ServiceRecordData` y `VehicleRecordsPage` (`app.ts`) |
| `load/` | `seed.ts` y `load-test.js` ([abajo](#prueba-de-1000-dueños)) |

## Prueba de 1.000 dueños

Sigue el perfil de v9 ([contracts/api.md de v9](../../009-kilometraje-actual/contracts/api.md#prueba-de-1000-dueños)), con estos cambios (RN13, SC-009, research R17):

- **Datos**: `npm run load:seed` deja la mitad de las cuentas con `language = 'en-US'` y los services sembrados con costo en `'ARS'` o `'USD'`, alternados.
- **Alta y edición**: cada service de la vuelta manda `currency`, la mitad `"USD"`, y la libreta y la búsqueda traen las dos monedas.
- **Acción nueva** `language`: una vez por dueño, después de abrir "Mi perfil", `PUT /api/me/language` al otro idioma. Chequeo: responde `204`, y el `GET /api/me` siguiente trae el idioma nuevo. Umbral: el de las acciones de "Mi perfil", el 95 % por debajo de 1 s.
- **Sin cambios**: el resto de las acciones, sus umbrales, `http_req_failed` en 0, `checks` en 100 % y el chequeo de que nadie recibe datos de otra cuenta.
