# Data Model: Guantera v6 — Mi perfil

**Spec**: [spec.md](./spec.md) · **Plan**: [plan.md](./plan.md) · **Decisiones**: [research.md](./research.md) · **Base**: data model de [v5](../005-listas-paginadas/data-model.md), [v3](../003-varios-vehiculos/data-model.md) y [v2](../002-cuentas-sincronizacion/data-model.md)

v6 agrega un solo dato: el cambio de email pendiente, que se guarda mientras dura (Key Entities de la spec). Además, el registro de actividad suma una columna para el segundo email y tres eventos, y el límite de emails suma un tipo. Las cuentas, sesiones, vehículos y services siguen como en v5.

## Glosario: spec → código

| Spec                                                     | Server                                                                                        | Client                                                                     |
| -------------------------------------------------------- | --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Cambio de email pendiente (Key Entities)                 | Fila de `email_changes` (`EmailChangeDAO`)                                                    | `pendingEmail` de `GuanteraProvider`                                       |
| Enlace de cambio de email                                | `email_changes.token_hash` (SHA-256 del token de 43 caracteres)                               | `:token` de `#/confirmar-nuevo-email/:token`                               |
| Aviso "Te enviamos un enlace a…" (RN4)                   | `pendingEmail` de `GET /api/me/profile`, solo si no venció                                   | `texts.emailChangePending(pendingEmail)` en la tarjeta "Email"             |
| Contador de intentos (RN3 de v2, FR-014)                 | `login_guards` del email de la cuenta; `LoginGuardDAO.reserveForAccount`                      | —                                                                          |
| Límite de "Confirmá tu nuevo email de Guantera" (RN4)    | `email_sends` con `kind = 'email_change'`, sobre el email nuevo                               | `emailRateLimited`                                                         |
| Cambio de email pedido / email cambiado / contraseña cambiada (FR-015) | `activity_log`: `email_change_requested`, `email_changed`, `password_changed`, con `new_email` en los dos primeros | —                                                |
| Mi perfil (FR-004, FR-005)                               | `GET /api/me/profile` → `Profile`                                                             | `ProfilePage` en `#/perfil`; `email` y `pendingEmail` del provider        |
| Foto genérica (RN1)                                      | — (no es un dato)                                                                             | `Avatar` (SVG propio)                                                      |

## Constantes

`server/src/constants/vars.constant.ts`:

| Constante               | Valor                  | Uso                                                                                     |
| ----------------------- | ---------------------- | --------------------------------------------------------------------------------------- |
| `EMAIL_CHANGE_KIND`     | `"email_change"`       | Tipo de envío en `email_sends` (RN4)                                                    |
| `ACCOUNT_EMAIL_KEY`     | `"accounts_email_key"` | Restricción `UNIQUE` de `accounts.email`, para traducir el `23505` de la carrera (research R4) |

`EmailKind` (`server/src/types/app.ts`) suma `"email_change"`, y `ActivityEvent` los tres eventos. Los 24 horas del enlace van en el SQL, como los de la confirmación de v2. `server/src/constants/emails.constant.ts` suma `EMAIL_CHANGE_LINK_PATH = "/#/confirmar-nuevo-email/"` y `EMAIL_CHANGE_EMAIL` con el asunto y el texto de la spec.

Códigos de campo nuevos en `FIELD_CODES` (`codes.constant.ts`) y en `FieldErrorKey` del client: `emailUnchanged` y `passwordUnchanged`. `FieldErrors` suma la clave `newPassword`.

## Migración 0005

`server/migrations/0005_mi_perfil.sql`, que aplica el runner de v2 al arrancar:

```sql
CREATE TABLE email_changes (
  account_id uuid PRIMARY KEY REFERENCES accounts (id) ON DELETE CASCADE,
  email text NOT NULL CHECK (char_length(email) <= 254),
  token_hash bytea NOT NULL UNIQUE CHECK (octet_length(token_hash) = 32),
  expires_at timestamptz NOT NULL
);

CREATE INDEX email_changes_expires_at_idx ON email_changes (expires_at);

ALTER TABLE email_sends DROP CONSTRAINT email_sends_kind_check;
ALTER TABLE email_sends ADD CONSTRAINT email_sends_kind_check CHECK (kind IN ('confirm', 'reset', 'email_change'));

ALTER TABLE activity_log ADD COLUMN new_email text;
ALTER TABLE activity_log DROP CONSTRAINT activity_log_event_check;
ALTER TABLE activity_log ADD CONSTRAINT activity_log_event_check CHECK (event IN ('login_succeeded', 'login_failed', 'login_locked', 'confirmation_link_requested', 'reset_link_requested', 'account_created', 'account_confirmed', 'account_deleted', 'password_reset', 'email_failed', 'error', 'email_change_requested', 'email_changed', 'password_changed'));
ALTER TABLE activity_log ADD CONSTRAINT activity_log_new_email_check CHECK ((new_email IS NOT NULL) = (event IN ('email_change_requested', 'email_changed')));
```

- `email_sends_kind_check` y `activity_log_event_check` son los nombres que PostgreSQL les dio a los `CHECK` de `0002` y `0001`. El test de la migración lo comprueba sobre una base con datos de v5.
- No toca `accounts`, `vehicles` ni `services`, así que no hay nada que hacer con `vehicle_count`.
- `email_changes.email` tiene el mismo largo máximo que `accounts.email`, y ya llega normalizado (RN1 de v2).

### `email_changes`

| Columna      | Tipo          | Regla                                                                                     |
| ------------ | ------------- | ----------------------------------------------------------------------------------------- |
| `account_id` | `uuid`        | Clave. Una fila por cuenta como máximo; se borra con la cuenta (CL6)                      |
| `email`      | `text`        | El email nuevo pedido, normalizado. No es único: dos cuentas pueden pedir el mismo (CA19) |
| `token_hash` | `bytea`       | SHA-256 del token del enlace. Único. El token solo viaja en el email                     |
| `expires_at` | `timestamptz` | `now() + 24 horas` al pedirlo. El enlace sirve mientras `expires_at >= now()` (RN4)      |

**Ciclo de vida** (RN4, Key Entities):

| Evento                                                    | Qué pasa con la fila                                                               |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Pedir el cambio (envío reservado)                          | Se crea, o se reemplaza la anterior: email, token y vencimiento nuevos (CL2)      |
| Pedir el cambio con el email ocupado o el límite superado  | No cambia (CL17)                                                                    |
| Falla el envío del email                                   | Se borra si todavía tiene el token de ese pedido (CL30)                             |
| Abrir el enlace a tiempo                                   | Se borra. Si el email está libre, pasa a la cuenta; si no, el cambio se anula (RN6) |
| Cambiar la contraseña, o crear una con la recuperación     | Se borra (CL5, CL13)                                                                |
| Eliminar la cuenta                                         | Se borra en cascada (CL6)                                                           |
| Vence                                                      | `GET /api/me/profile` ya no la devuelve; la limpieza la borra en 10 minutos como máximo (CL4, CL23) |

### `activity_log`

| Evento                   | `email`                  | `new_email`        | Cuándo                                                       |
| ------------------------ | ------------------------ | ------------------ | ------------------------------------------------------------ |
| `email_change_requested` | El de la cuenta          | El pedido          | Se reservó el envío y se guardó el pedido                    |
| `email_changed`          | El anterior              | El nuevo           | Se abrió el enlace y el email cambió                         |
| `password_changed`       | El de la cuenta          | `NULL`             | Se cambió la contraseña desde "Mi perfil"                    |
| `email_failed`           | El email nuevo           | `NULL`             | El SMTP no aceptó el email de cambio (como en v2)            |
| `login_failed` / `login_locked` | El de la cuenta   | `NULL`             | Contraseña actual incorrecta en una ventana (como en v2)     |

Todos con `ip`. La limpieza los borra a los 30 días, como al resto.

## "Mi perfil" — `GET /api/me/profile`

```ts
interface Profile {
  email: string;
  pendingEmail: string | null;
}
```

```sql
SELECT email FROM email_changes WHERE account_id = $1 AND expires_at >= now()
```

`email` es el de la sesión (`request.account.email`, que `SessionDAO.touch` lee en cada pedido) y `pendingEmail` el de la fila, si hay. S + 1.

## Pedir el cambio — `POST /api/me/email-changes`

Orden (research R3). Cada paso que falla corta los siguientes:

| Paso | Qué hace                                                                                           | Si falla                                                           | Sentencias |
| ---- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | ---------- |
| 1    | `emailHelper.validateEmail(email)` y, si es válido, que no sea el email de la sesión. `passwordHelper.validateCurrentPassword(password)` | `400 invalidFields` con `email` (`emailRequired`, `emailInvalid`, `emailUnchanged`) y `password` (`passwordRequired`) | 0 |
| 2    | `LoginGuardDAO.reserveForAccount(clave del email de la sesión, accountId)`                         | Sin reserva: `429 tooManyAttempts`. Sin hash (cuenta borrada): `401 sessionClosed` | 1 |
| 3    | `PasswordService.verify(hash, password)`                                                           | `login_failed` o `login_locked` y `403 wrongPassword`              | +1         |
| 4    | `EmailChangeDAO.request` (abajo)                                                                    | `409 emailTaken` o `429 emailRateLimited`                          | 1          |
| 5    | `MailService.sendEmailChangeEmail(email nuevo, token)`                                              | `EmailChangeDAO.cancelAfterFailure` y `503 emailUnavailable`       | +1         |
| —    | `202 { pendingEmail }`                                                                              |                                                                    |            |

### `EmailChangeDAO.request`

Parámetros: `$1` clave del email de la sesión, `$2` clave del email nuevo, `$3` id de la cuenta, `$4` email nuevo, `$5` hash del token, `$6` email de la sesión, `$7` IP, `$8` tipo de envío (`EMAIL_CHANGE_KIND`).

```sql
WITH g AS (
  DELETE FROM login_guards WHERE email_key = $1
), t AS (
  SELECT EXISTS (SELECT 1 FROM accounts WHERE email = $4 AND confirmed_at IS NOT NULL) AS taken
), r AS (
  INSERT INTO email_sends AS e (email_key, kind, sent_at)
  SELECT $2::bytea, $8::text, ARRAY[now()] FROM t WHERE NOT t.taken
  ${EMAIL_SEND_LIMIT_SQL}
  RETURNING now()::text AS reserved_at
), c AS (
  INSERT INTO email_changes (account_id, email, token_hash, expires_at)
  SELECT $3::uuid, $4::text, $5::bytea, now() + interval '24 hours' FROM r
  ON CONFLICT (account_id) DO UPDATE SET
    email = EXCLUDED.email, token_hash = EXCLUDED.token_hash, expires_at = EXCLUDED.expires_at
), l AS (
  INSERT INTO activity_log (event, email, new_email, ip)
  SELECT 'email_change_requested', $6::text, $4::text, $7::inet FROM r
)
SELECT t.taken, (SELECT reserved_at FROM r) AS reserved_at FROM t
```

`EMAIL_SEND_LIMIT_SQL` (`server/src/constants/vars.constant.ts`) es la regla del límite de RN12 de v2, escrita una sola vez:

```sql
ON CONFLICT (email_key, kind) DO UPDATE SET
  sent_at = array_append(ARRAY(SELECT x FROM unnest(e.sent_at) x WHERE x > now() - interval '60 minutes'), now())
WHERE NOT EXISTS (SELECT 1 FROM unnest(e.sent_at) x WHERE x > now() - interval '1 minute')
  AND (SELECT count(*) FROM unnest(e.sent_at) x WHERE x > now() - interval '60 minutes') < 5
```

- `g` no depende de nada: la contraseña correcta deja el contador en 0 siempre (RN4).
- `taken` → `emailTaken`. `reserved_at` vacío → `emailRateLimited`. Si no, `reserved_at` va al paso 5.
- La regla del límite (`r`) es la de `EmailSendDAO.reserve`: las dos sentencias interpolan `EMAIL_SEND_LIMIT_SQL`, un dato fijo, nunca un valor del dueño. El `unnest` usa el alias `x` porque esta sentencia ya tiene un CTE `t`. El tipo llega como parámetro (`$8`), como `kind` en `EmailSendDAO.reserve`.
- Los parámetros de los `INSERT … SELECT` llevan su tipo (`::bytea`, `::uuid`, `::text`), porque ahí PostgreSQL no lo toma de la columna.
- Un `23503` en `c` (la cuenta se eliminó en el medio) → `401 sessionClosed` con `dbErrorHelper.isForeignKeyViolation`.

### `EmailChangeDAO.cancelAfterFailure`

Parámetros: `$1` id de la cuenta, `$2` hash del token, `$3` clave del email nuevo, `$4` momento de la reserva, `$5` email nuevo, `$6` IP, `$7` tipo de envío (`EMAIL_CHANGE_KIND`).

```sql
WITH c AS (
  DELETE FROM email_changes WHERE account_id = $1 AND token_hash = $2
), u AS (
  UPDATE email_sends SET sent_at = array_remove(sent_at, $4::timestamptz)
  WHERE email_key = $3 AND kind = $7 AND cardinality(sent_at) > 1
), d AS (
  DELETE FROM email_sends
  WHERE email_key = $3 AND kind = $7 AND cardinality(sent_at) = 1 AND sent_at[1] = $4::timestamptz
)
INSERT INTO activity_log (event, email, ip) VALUES ('email_failed', $5, $6)
```

El pedido se borra solo si todavía es el de este envío, y el intento no cuenta para el límite (CL30). Es `EmailSendDAO.releaseAfterFailure` más el borrado del pedido.

## Confirmar el cambio — `POST /api/email-changes/confirmations`

Parámetros: `$1` hash del token, `$2` IP. Sin sesión.

```sql
WITH c AS (
  DELETE FROM email_changes WHERE token_hash = $1 AND expires_at >= now()
  RETURNING account_id, email
), o AS (
  SELECT a.id, a.email FROM accounts a JOIN c ON a.id = c.account_id
), t AS (
  SELECT EXISTS (
    SELECT 1 FROM accounts a JOIN c ON a.email = c.email WHERE a.confirmed_at IS NOT NULL
  ) AS taken
), d AS (
  DELETE FROM accounts a USING c WHERE a.email = c.email AND a.confirmed_at IS NULL
  RETURNING a.id
), a AS (
  UPDATE accounts SET email = c.email, link_purpose = NULL, link_token_hash = NULL, link_expires_at = NULL
  FROM c, t
  WHERE accounts.id = c.account_id AND NOT t.taken AND (SELECT count(*) FROM d) >= 0
  RETURNING accounts.id
), l AS (
  INSERT INTO activity_log (event, email, new_email, ip)
  SELECT 'email_changed', o.email, c.email, $2::inet FROM a JOIN o ON o.id = a.id JOIN c ON c.account_id = a.id
)
SELECT c.email, t.taken FROM c, t
```

| Resultado                              | Respuesta                                                                                           |
| -------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Sin fila                               | `410 linkExpired` (usado, vencido, reemplazado, anulado, de una cuenta eliminada o que no existe)   |
| `taken`                                | `409 emailTaken`. El pedido ya se borró en `c` (RN6)                                                |
| Si no                                  | `200 { email }` con el email nuevo                                                                   |
| `23505` sobre `ACCOUNT_EMAIL_KEY`      | Otra cuenta confirmó ese email en el mismo momento (CA19): `DELETE FROM email_changes WHERE token_hash = $1` y `409 emailTaken` |

- `o` lee el email anterior de la foto de la sentencia, antes del `UPDATE`.
- `a` lee el resultado de `d`: la cuenta sin confirmar ya no tiene el email cuando `a` lo escribe (CL12). Sus enlaces se van con ella.
- `link_*` vacío anula el enlace de recuperación pendiente (CL14). Una cuenta confirmada no puede tener un enlace de confirmación (`CHECK` de v2).
- Las sesiones no se tocan (RN4).

## Cambiar la contraseña — `PUT /api/me/password`

| Paso | Qué hace                                                                                         | Si falla                                                             | Sentencias |
| ---- | ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------- | ---------- |
| 1    | `validateCurrentPassword(password)`; si las dos tienen valor y son iguales en NFC, `passwordUnchanged` en `newPassword` (también si la nueva es corta o larga); si no, `validateNewPassword(newPassword)` | `400 invalidFields` con `password` (`passwordRequired`) y `newPassword` (`passwordRequired`, `passwordTooShort`, `passwordTooLong`, `passwordUnchanged`) | 0 |
| 2    | `reserveForAccount`                                                                              | `429 tooManyAttempts` o `401 sessionClosed`                          | 1          |
| 3    | `PasswordService.verify`                                                                         | `login_failed` o `login_locked` y `403 wrongPassword`                | +1         |
| 4    | `PasswordService.hash(newPassword)` y `AccountDAO.changePassword` (abajo)                        | No escribió: `401 sessionClosed` (CL28)                              | 1          |
| —    | `204`                                                                                            |                                                                      |            |

### `AccountDAO.changePassword`

Parámetros: `$1` id de la cuenta, `$2` hash nuevo, `$3` hash que se verificó, `$4` hash del token de la sesión de este pedido (`tokenHelper.hashToken(request.sessionToken)`, el token que guarda el plugin de sesión; `SessionAccount` no cambia), `$5` clave del email de la sesión, `$6` IP.

```sql
WITH a AS (
  UPDATE accounts SET password_hash = $2, link_purpose = NULL, link_token_hash = NULL, link_expires_at = NULL
  WHERE id = $1 AND password_hash = $3
  RETURNING id, email
), s AS (
  DELETE FROM sessions WHERE account_id IN (SELECT id FROM a) AND token_hash <> $4
), c AS (
  DELETE FROM email_changes WHERE account_id IN (SELECT id FROM a)
), g AS (
  DELETE FROM login_guards WHERE email_key = $5
), l AS (
  INSERT INTO activity_log (event, email, ip) SELECT 'password_changed', email, $6::inet FROM a
)
SELECT count(*)::int AS changed FROM a
```

- `password_hash = $3`: si otro cambio ganó, la fila tiene otro hash y no se escribe (research R5).
- `s` deja abierta solo la sesión de este dispositivo (RN5). `c` anula el cambio de email (CL5). `link_*` anula la recuperación (CA24).
- `g` vuelve el contador a 0 aunque otro cambio haya ganado: la contraseña que se escribió era correcta.

## Cambios en sentencias que ya existían

| Dónde                              | Cambio                                                                                                     |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `AccountDAO.applyPasswordReset`    | Suma `c AS (DELETE FROM email_changes WHERE account_id IN (SELECT id FROM a))` (CL13)                    |
| `LoginGuardDAO.reserveForDeletion` | Pasa a llamarse `reserveForAccount`: la usan "Eliminar tu cuenta", "Cambiar email" y "Cambiar contraseña" |
| `EmailSendDAO.reserve`             | Su regla del límite pasa a `EMAIL_SEND_LIMIT_SQL`, compartida con `EmailChangeDAO.request` (el `unnest` con el alias `x`). `EmailKind` suma `email_change` |
| `CleanupDAO.deleteExpired`         | Suma `DELETE FROM email_changes WHERE expires_at < now()` (research R8)                                    |
| `AccountDAO.deleteWithLog`         | Sin cambios: la cascada borra el pedido                                                                    |
| `SessionDAO.touch`                 | Sin cambios: lee el email actual de la cuenta en cada pedido, así una sesión ve el email nuevo enseguida   |

## Validación de los pedidos

| Pedido                          | Campo          | Regla del esquema (si no, `400 invalidPayload`)            | Reglas de negocio (`400 invalidFields`)                                       |
| ------------------------------- | -------------- | ---------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `POST /api/me/email-changes`    | `email`        | Texto de hasta 1024                                        | RN1 de v2 (vacío, formato, 254) y distinto del email de la sesión            |
|                                 | `password`     | Texto de hasta 1024                                        | No vacía                                                                      |
| `PUT /api/me/password`          | `password`     | Texto de hasta 1024                                        | No vacía                                                                      |
|                                 | `newPassword`  | Texto de hasta 1024                                        | RN2 de v2 (8 a 64 grafemas) y distinta de `password`                          |
| `POST /api/email-changes/confirmations` | `token` | `^[A-Za-z0-9_-]{43}$`, como los enlaces de v2            | —                                                                             |
| `GET /api/me/profile`           | —              | Sin parámetros                                              | —                                                                             |

Todos los cuerpos con `additionalProperties: false` y `Content-Type: application/json` (si no, `415`).

## Estado del client

### `GuanteraProvider`

Suma a lo de v5:

| Campo o función             | Qué es                                                                                                                                                                                  |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pendingEmail`              | El email del cambio pendiente que mostró "Mi perfil", o `null`                                                                                                                         |
| número de pedido del perfil | Sube con cada `enterProfile` y con `setPendingEmail`, `endSession` y `reload`: una respuesta con un número viejo se descarta                                                          |
| `enterProfile()`            | Cierra el vehículo abierto (`vehicle` a `null`, como `enterMyVehicles`), pide `GET /api/me/profile` y, si es la respuesta más nueva, guarda `email` y `pendingEmail`. Devuelve `ListResult` (`ok`, `network` o `sessionClosed`); una respuesta descartada devuelve `ok` |
| `setPendingEmail(email)`    | Guarda el email pedido (o `null`) que devolvió una ventana                                                                                                                             |
| `email`                     | Como en v5. Ahora también lo actualiza `enterProfile`, así el menú muestra el email nuevo (escenario 9 de la User Story 4)                                                             |

`AccountRoute` descarta la lista recién pedida (`discardFreshList`) también en `#/perfil` y sus ventanas.

### "Mi perfil": qué pasa con cada evento

| Evento                                            | Estado de `ProfilePage` | Pedido                     | Después                                                                                   |
| ------------------------------------------------- | ----------------------- | -------------------------- | ----------------------------------------------------------------------------------------- |
| Entrar (menú, Atrás, "Continuar", actualizar)     | `loading`               | `enterProfile()`           | `ready` con `email` y `pendingEmail`; foco en el título si no se entró con una ventana    |
| Sin conexión                                      | `error`                 | —                          | "No se pudo cargar." con Reintentar, que vuelve a `loading` y pide otra vez                |
| `sessionClosed`                                   | —                       | —                          | "Iniciá sesión" con "Tu sesión se cerró. Iniciá sesión de nuevo." (CL20)                  |
| "Enviar enlace" responde `202`                    | sigue `ready`           | —                          | `setPendingEmail(pendingEmail)`; la ventana se cierra y la región del aviso lo anuncia    |
| "Guardar" (contraseña) responde `204`             | sigue `ready`           | —                          | `setPendingEmail(null)`; aviso "Contraseña actualizada."; la ventana se cierra            |
| "Eliminar cuenta" responde `204`                  | —                       | —                          | `endSession("accountDeleted")`, como en v4                                                |

### Ventanas

Cada ventana guarda lo escrito, el error de cada campo, el mensaje de al lado de los botones y si está enviando (`pendingRef`, como en v4). Lo escrito no se borra con ningún error (CL8). Los helpers puros:

| Helper                                               | Devuelve                                                                                                        |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `validateEmailChange(email, password, currentEmail)` | `{ ok: true, value: { email, password } }` normalizados, o los errores de `email` (`emailRequired`, `emailInvalid`, `emailUnchanged`) y `password` (`passwordRequired`) |
| `validatePasswordChange(password, newPassword)`      | `{ ok: true, value: { password, newPassword } }` en NFC, o los errores de `password` (`passwordRequired`) y `newPassword` (`passwordRequired`, `passwordTooShort`, `passwordTooLong`, `passwordUnchanged`). `passwordUnchanged` va primero: si las dos tienen valor y son iguales en NFC, es ese error aunque la nueva sea corta o larga |

Los dos usan `validateEmail` y `validatePassword` de v2, devuelven los errores con `EmailChangeErrors` y `PasswordChangeErrors` (`client/src/types/app.ts`), y tienen los mismos casos de prueba que el server.

### Menú de la cuenta

| Estado          | Dónde                                                    | Qué es                                                                                               |
| --------------- | -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `open`          | `useAccountMenu`                                         | Si el menú está abierto                                                                              |
| paso del menú   | `useConfirmHistory(open, close)`                         | La entrada del historial con `{ confirm: true }` mientras el menú está abierto (research R11)        |
| toque en espera | `useAccountMenu`                                         | El control que se tocó afuera, que se toca otra vez cuando `release()` quitó el paso                 |
| `pending`       | `AppHeader`                                              | Si "Cerrar sesión" está esperando la respuesta, para no mandar dos                                   |
| `saveError`     | `AppHeader`                                              | "No se pudo guardar…" en el encabezado si "Cerrar sesión" no llegó (CL27), como en v5                |
