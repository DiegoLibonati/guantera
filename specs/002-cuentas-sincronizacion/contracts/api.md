# Contrato: API del server

**Implementa**: FR-001–FR-010, FR-013–FR-019, FR-024, FR-025 · RN1–RN13 · **Decisiones**: [research R2, R4, R6–R14, R18–R20](../research.md) · **Datos**: [data-model.md](../data-model.md)

## Reglas generales

- **Base**: `/api`, en el mismo origen que la SPA. nginx (en producción) y Vite (en desarrollo) pasan `/api/` al server (research R18). No hay versión en la ruta: el client y el server se publican juntos (principio 1).
- **Formato**: JSON en UTF-8. Las rutas con cuerpo aceptan solo `Content-Type: application/json`. Cualquier otro tipo recibe `415`. Cada cuerpo tiene un máximo de 16 KB.
- **Esquemas**: cada ruta declara su entrada y su salida con TypeBox. La entrada usa `additionalProperties: false` y no convierte tipos: un campo de más, de otro tipo o fuera de rango da `400 invalidPayload`. La salida solo incluye los campos que declara su esquema.
- **Sesión**: cookie `__Host-guantera` en producción y `guantera` en desarrollo (`COOKIE_SECURE`). Es `HttpOnly; SameSite=Lax; Path=/` y dura 400 días (research R9). Las rutas marcadas con 🔒 necesitan sesión. Si no llega la cookie responden `401 noSession`, y si la sesión no vale, `401 sessionClosed`.
- **Origen**: `POST`, `PUT`, `PATCH` y `DELETE` exigen que el header `Origin`, si llega, sea igual a `APP_URL`. Si no, `403 forbiddenOrigin`.
- **Caché**: todas las respuestas de `/api/` llevan `Cache-Control: no-store`.
- **Tiempos**: el server corta cada pedido a los 15 s. Si está sobrecargado, o si el pool no da una conexión en 3 s, responde `503 unavailable` con `Retry-After` (research R20).
- **Errores**: siempre `{ "code": "<código>" }`. Los errores de campos suman `"fields"`. Ningún error incluye texto para el dueño: el client elige el texto exacto de la spec según el código ([contracts/ui.md](./ui.md#textos)).
- **Fechas**: `date` es `AAAA-MM-DD`. Los ids son números enteros.

## Errores

| HTTP | `code`                 | Cuándo                                                                                                                          | Texto en el client                                     |
| ---- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| 400  | `invalidFields`        | Email o contraseña no cumplen RN1/RN2. Trae `fields`, por ejemplo `{ "email": "emailInvalid", "password": "passwordTooShort" }` | El de cada campo (FR-001)                              |
| 400  | `invalidPayload`       | Cualquier otro dato no normalizado o fuera de rango (research R19). El client nunca lo provoca                                  | `saveError`                                            |
| 401  | `noSession`            | Ruta 🔒 sin cookie                                                                                                              | Ninguno: se ve Iniciá sesión                           |
| 401  | `sessionClosed`        | Ruta 🔒 con una cookie que no corresponde a una sesión válida                                                                   | `sessionClosed` (FR-010)                               |
| 401  | `invalidCredentials`   | Inicio de sesión con email o contraseña que no coinciden (RN3)                                                                  | `invalidCredentials`                                   |
| 403  | `emailNotConfirmed`    | Inicio de sesión correcto en una cuenta sin confirmar. Trae `email`                                                             | Pantalla Confirmá tu email con `confirmPending` (RN10) |
| 403  | `wrongPassword`        | Contraseña incorrecta al eliminar la cuenta (RN9)                                                                               | `wrongPassword`                                        |
| 403  | `forbiddenOrigin`      | Escritura desde otro origen                                                                                                     | Ninguno (no ocurre usando Guantera)                    |
| 404  | `vehicleNotFound`      | El vehículo con ese `id` no está en la cuenta (RN7)                                                                             | `vehicleDeletedElsewhere`                              |
| 404  | `serviceNotFound`      | El service con ese `id` no está en ese vehículo (RN7, CL5)                                                                      | `serviceDeletedElsewhere`                              |
| 404  | `notFound`             | Ruta de la API que no existe                                                                                                    | Ninguno                                                |
| 409  | `emailTaken`           | Crear una cuenta con el email de una confirmada (RN1, CA4)                                                                      | `emailTaken`                                           |
| 410  | `linkExpired`          | Enlace usado, vencido, reemplazado o de una cuenta eliminada (RN4, RN10, CL16, CL29)                                            | `linkExpired`                                          |
| 415  | `unsupportedMediaType` | Cuerpo que no es JSON                                                                                                           | Ninguno                                                |
| 429  | `tooManyAttempts`      | Bloqueo de RN3 al iniciar sesión o al eliminar la cuenta (CL30)                                                                 | `tooManyAttempts`                                      |
| 429  | `emailRateLimited`     | Límite de RN12 al crear la cuenta o al reenviar la confirmación                                                                 | `emailRateLimited`                                     |
| 500  | `internal`             | Error inesperado. Se registra como `error` en el registro de actividad                                                          | `saveError` o `loadError`                              |
| 503  | `emailUnavailable`     | El SMTP no aceptó el email al crear la cuenta o al reenviar                                                                     | `saveError`                                            |
| 503  | `unavailable`          | Sobrecarga, base caída o tombstone que no se pudo escribir                                                                      | `saveError`, `loadError` o `downloadError`             |

Sin respuesta (sin conexión, o el client cortó el pedido a los 15 s), el client actúa igual que con `5xx` (FR-018, FR-023).

Códigos de campo: `emailRequired`, `emailInvalid`, `passwordRequired`, `passwordTooShort` y `passwordTooLong`. Corresponden a las claves de texto con el mismo nombre.

## Objetos

```ts
interface ServiceRecord {
  id: number;
  date: string;
  km: number;
  workDone: string;
  costCents: number | null;
}

interface Vehicle {
  id: number;
  plate: string;
  records: ServiceRecord[];
}

interface Me {
  email: string;
  vehicle: Vehicle | null;
}
```

`ServiceRecord` tiene la misma forma que en v1 ([contracts/storage.md de v1](../../001-libreta-services/contracts/storage.md#formato)). `records` viene ordenado por `id`, que es el orden de llegada. El orden de la lista y de la libreta lo sigue calculando el client (RN6 de v1).

## Cuenta

### `POST /api/accounts` — Crear la cuenta (FR-001, FR-002, RN10, RN12)

- **Cuerpo**: `{ "email": string, "password": string }`.
- **`201`**: `{ "email": "ana@mail.com" }`, el email ya normalizado. Se manda el email de confirmación.
- **Errores**: `400 invalidFields`, `409 emailTaken`, `429 emailRateLimited`, `503 emailUnavailable`.
- Si el email es de una cuenta sin confirmar, la nueva la reemplaza: otra contraseña, otro enlace, y el anterior deja de funcionar (CL13).
- **Registro**: `account_created`, y `email_failed` si el SMTP falla.

### `POST /api/accounts/confirmation-emails` — Reenviar el enlace (RN10, RN12)

- **Cuerpo**: `{ "email": string }`.
- **`202`**: `{ "email": "ana@mail.com" }`. Si hay una cuenta sin confirmar con ese email, se crea un enlace nuevo (el anterior vence) y se manda. Si no hay, se responde igual y no se manda nada.
- **Errores**: `400 invalidFields`, `429 emailRateLimited` (el enlace anterior sigue), `503 emailUnavailable`.
- **Registro**: `confirmation_link_requested`, y `email_failed` si el SMTP falla.

### `POST /api/accounts/confirmations` — Confirmar el email (RN10, CL15, CL16)

- **Cuerpo**: `{ "token": string }`, de 43 caracteres base64url.
- **`200`**: `{ "email": "ana@mail.com" }` y `Set-Cookie` con una sesión nueva en este dispositivo.
- **Errores**: `400 invalidPayload`, `410 linkExpired`.
- **Registro**: `account_confirmed`.

### `POST /api/me/deletion` 🔒 — Eliminar la cuenta (FR-006, RN9, CL30)

- **Cuerpo**: `{ "password": string }`.
- **`204`** y `Set-Cookie` que borra la cookie. Se borran la cuenta, el vehículo, los services y todas las sesiones. Si `BACKUP_ENABLED=true`, antes se escribe el tombstone (research R17).
- **Errores**: `400 invalidFields` (contraseña vacía), `403 wrongPassword` (cuenta como intento fallido de RN3), `429 tooManyAttempts`, `401`, `503 unavailable` (el tombstone no se pudo escribir y no se borró nada).
- **Registro**: `account_deleted`, o `login_failed` / `login_locked`.

## Sesión

### `POST /api/sessions` — Iniciar sesión (FR-003, RN3)

- **Cuerpo**: `{ "email": string, "password": string }`.
- **`200`**: `{ "email": "ana@mail.com" }` y `Set-Cookie`.
- **Errores**:
  - `400 invalidFields`: solo `emailRequired`, `emailInvalid` o `passwordRequired`. Al iniciar sesión, el largo de la contraseña no se controla.
  - `401 invalidCredentials`: también para un email sin cuenta (CL18).
  - `403 emailNotConfirmed`: `{ "code": "emailNotConfirmed", "email": "ana@mail.com" }`.
  - `429 tooManyAttempts`: desde el sexto intento, aunque la contraseña sea correcta.
- Con un email sin cuenta, igual se verifica un hash falso, para que tarde lo mismo (research R10).
- **Registro**: `login_succeeded`, `login_failed` o `login_locked`.

### `DELETE /api/sessions/current` — Cerrar sesión (FR-004, RN5)

- **`204`** y `Set-Cookie` que borra la cookie. Borra solo la sesión de este dispositivo. Sin cookie, igual `204`.

## Recuperar la contraseña

### `POST /api/password-resets/emails` — Pedir el enlace (FR-005, RN4, RN12)

- **Cuerpo**: `{ "email": string }`.
- **`202`**, sin cuerpo. Responde lo mismo exista o no la cuenta, esté confirmada o no, y se pase o no el límite de RN12 (CL2, CL14, CL31). Solo manda el email si la cuenta existe, está confirmada y no se pasó el límite. El envío se hace después de responder.
- **Errores**: `400 invalidFields` (email vacío o inválido; el client ya los controla).
- **Registro**: `reset_link_requested`, y `email_failed` si el SMTP falla.

### `POST /api/password-resets/checks` — Comprobar el enlace al abrirlo (RN4)

- **Cuerpo**: `{ "token": string }`.
- **`204`** si el enlace vale. **`410 linkExpired`** si no. No consume el enlace.

### `POST /api/password-resets` — Crear la contraseña nueva (RN4, RN2, CL17)

- **Cuerpo**: `{ "token": string, "password": string }`.
- **`204`** y `Set-Cookie` que borra la cookie. Cierra todas las sesiones de la cuenta, también la de este dispositivo, y levanta el bloqueo de RN3.
- **Errores**: `400 invalidFields`, `410 linkExpired`.
- **Registro**: `password_reset`.

## Datos

### `GET /api/me` 🔒 — Cuenta, vehículo y services (FR-012, FR-013, RN7)

- **`200`**: `Me`, por ejemplo:

  ```json
  {
    "email": "ana@mail.com",
    "vehicle": {
      "id": 42,
      "plate": "AB 123 CD",
      "records": [
        {
          "id": 1001,
          "date": "2026-03-15",
          "km": 45200,
          "workDone": "Cambio de aceite y filtro de aceite",
          "costCents": 8500000
        },
        {
          "id": 1002,
          "date": "2026-01-10",
          "km": 30000,
          "workDone": "Service de los 30.000\nCambio de correa",
          "costCents": null
        }
      ]
    }
  }
  ```

  `vehicle` es `null` si la cuenta no tiene vehículo (FR-015). La respuesta renueva el `Max-Age` de la cookie.

- Se usa al abrir Guantera, en Reintentar (CL27) y al descargar la libreta (RN7, research R24).

### `POST /api/vehicles` 🔒 — Registrar la patente (FR-015, CL22)

- **Cuerpo**: `{ "plate": "AB 123 CD" }`.
- **`200`**: `{ "id": 42, "plate": "AB 123 CD" }`. Si la cuenta ya tenía un vehículo, queda la última patente que se guardó y se conservan sus services (RN7).

### `PATCH /api/vehicles/:vehicleId` 🔒 — Corregir la patente

- **Cuerpo**: `{ "plate": "AC 456 DE" }`.
- **`200`**: `{ "id": 42, "plate": "AC 456 DE" }`.
- **Error**: `404 vehicleNotFound`.

### `DELETE /api/vehicles/:vehicleId` 🔒 — Eliminar el vehículo

- **`204`**, también si ya no existía (CL23). Borra sus services.

### `POST /api/vehicles/:vehicleId/services` 🔒 — Cargar un service

- **Cuerpo**: `{ "requestId": "uuid", "date": "2026-03-15", "km": 45000, "workDone": "…", "costCents": 8500000 }`.
- **`201`** con el `ServiceRecord` guardado. Si llega otra vez el mismo `requestId`, responde `200` con el mismo service y no guarda otro (research R8).
- **Error**: `404 vehicleNotFound`.

### `PUT /api/vehicles/:vehicleId/services/:serviceId` 🔒 — Editar un service

- **Cuerpo**: `{ "date", "km", "workDone", "costCents" }`, todos obligatorios. `costCents` puede ser `null`.
- **`200`** con el `ServiceRecord` completo. Queda el último que se guardó (CL4).
- **Errores**: `404 vehicleNotFound`, `404 serviceNotFound` (CL5).

### `DELETE /api/vehicles/:vehicleId/services/:serviceId` 🔒 — Eliminar un service

- **`204`**, también si ya no existía (CL23).
- **Error**: `404 vehicleNotFound`.

## Operación

### `GET /api/health`

- **`200`** `{ "status": "ok" }` si la base responde a `SELECT 1`. Si no, **`503`** `{ "code": "unavailable" }`. No necesita sesión. Lo usan el healthcheck del compose y el control externo (FR-023, SC-010).

## Consultas por endpoint

Es la cantidad máxima de sentencias SQL por pedido. **No depende de la cantidad de services**, y los tests de rutas la verifican con 1 y con 100 services (research R6). "S" es la validación de la sesión.

| Endpoint                                       | Sentencias                              | Detalle                                                                                             |
| ---------------------------------------------- | --------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `POST /api/accounts`                           | 3 (+1 si falla el SMTP)                 | Transacción: alta o reemplazo, reserva de RN12 y registro. Si falla el SMTP, se devuelve la reserva |
| `POST /api/accounts/confirmation-emails`       | 3 (+1 si falla el SMTP)                 | Transacción: enlace nuevo, reserva y registro                                                       |
| `POST /api/accounts/confirmations`             | 1                                       | CTEs: confirmar, crear la sesión y registrar                                                        |
| `POST /api/me/deletion`                        | S + 2                                   | Reserva de RN3 con el hash, y eliminación o registro                                                |
| `POST /api/sessions`                           | 2                                       | Reserva de RN3 con la cuenta, y sesión o registro                                                   |
| `DELETE /api/sessions/current`                 | 1 (0 sin cookie)                        |                                                                                                     |
| `POST /api/password-resets/emails`             | 3 (+1 si falla el SMTP)                 | Transacción: enlace nuevo, reserva y registro. El envío va después                                  |
| `POST /api/password-resets/checks`             | 1                                       |                                                                                                     |
| `POST /api/password-resets`                    | 2                                       | Comprobar el enlace, y en una sentencia guardar, cerrar sesiones, levantar el bloqueo y registrar   |
| `GET /api/me`                                  | S + 1                                   | El vehículo con todos sus services en una sola fila (`json_agg`)                                    |
| `POST /api/vehicles`                           | S + 1                                   |                                                                                                     |
| `PATCH /api/vehicles/:vehicleId`               | S + 1                                   |                                                                                                     |
| `DELETE /api/vehicles/:vehicleId`              | S + 1                                   |                                                                                                     |
| `POST /api/vehicles/:vehicleId/services`       | S + 1 (+1 en una repetición simultánea) | research R8                                                                                         |
| `PUT /api/vehicles/:vehicleId/services/:id`    | S + 1                                   |                                                                                                     |
| `DELETE /api/vehicles/:vehicleId/services/:id` | S + 1                                   |                                                                                                     |
| `GET /api/health`                              | 1                                       |                                                                                                     |

`BEGIN` y `COMMIT` no se cuentan. La limpieza periódica no es un endpoint: son 2 sentencias cada 10 minutos (research R16).

## Emails

Son de texto plano, con remitente `MAIL_FROM` (nombre visible: Guantera). Los textos son exactamente los de "Textos de la interfaz" de la spec, con `[enlace]` reemplazado por:

| Email               | Asunto                             | Enlace                                 | Vence    |
| ------------------- | ---------------------------------- | -------------------------------------- | -------- |
| Confirmación (RN10) | Confirmá tu email de Guantera      | `{APP_URL}/#/confirmar-email/{token}`  | 24 horas |
| Recuperación (RN4)  | Recuperá tu contraseña de Guantera | `{APP_URL}/#/contrasena-nueva/{token}` | 1 hora   |

- El enlace va solo en su renglón, entre dos renglones vacíos (`…Guantera:\n\n{enlace}\n\nEl enlace…`), sin un punto ni otro signo pegado. Con el punto al final, Mailpit (y otros clientes que convierten el texto en enlace) lo sumaban al token, y el enlace daba vencido (T179).
- El token son 32 bytes aleatorios en base64url (43 caracteres). El server guarda solo su SHA-256.
- Al proveedor SMTP solo le llegan el email del dueño y el texto con el enlace (FR-019).
