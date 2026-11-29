# Data Model: Guantera v2 — Cuentas y datos en todos los dispositivos

**Fecha**: 2026-11-28 · **Spec**: [spec.md](./spec.md) · **Research**: [research.md](./research.md) · **Base**: [data-model de v1](../001-libreta-services/data-model.md)

Los datos se guardan en PostgreSQL 18 (research R4). Las reglas de validación de patente, fecha, kilometraje, qué se hizo y costo son las del [data-model de v1](../001-libreta-services/data-model.md#reglas-de-validación). Este documento agrega cómo se guardan, las entidades nuevas y cómo se hace cada cambio. El formato de la API está en [contracts/api.md](./contracts/api.md).

## Glosario: spec → código

Se suma al [glosario de v1](../001-libreta-services/data-model.md#glosario-spec--código).

| Spec                                  | Base de datos / código                                           |
| ------------------------------------- | ---------------------------------------------------------------- |
| Cuenta                                | `accounts` / `Account`                                           |
| Cuenta confirmada                     | `accounts.confirmed_at IS NOT NULL`                              |
| Sesión                                | `sessions` / `Session`                                           |
| Enlace de confirmación / recuperación | `accounts.link_*` con `link_purpose` igual a `confirm` / `reset` |
| Vehículo                              | `vehicles` / `Vehicle` (en v1 no tenía registro propio)          |
| Service                               | `services` / `ServiceRecord`                                     |
| Orden en que llegó a la cuenta        | `services.id`                                                    |
| Intentos fallidos y bloqueo (RN3)     | `login_guards`                                                   |
| Límite de emails (RN12)               | `email_sends`                                                    |
| Registro de actividad (RN13)          | `activity_log`                                                   |
| Copia de seguridad (RN11)             | Archivo `guantera-*.dump` en `BACKUP_DIR` (no es una tabla)      |
| Tombstone de una cuenta eliminada     | Archivo `BACKUP_DIR/tombstones/<account_id>` (no es una tabla)   |
| Libreta                               | `Logbook`. No se guarda: se arma en el client (RN7)              |

## Entidades

Todas las fechas y horas son `timestamptz` y las pone PostgreSQL con `now()`, nunca el reloj del server ni del dispositivo. La única excepción es `services.date`, que es la fecha del service que escribe el dueño.

### accounts

| Columna           | Tipo          | Reglas                                                                                                                          |
| ----------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `id`              | `uuid`        | PK, `DEFAULT uuidv7()`. Nunca se reutiliza, así que un tombstone nunca puede borrar otra cuenta (research R17)                  |
| `email`           | `text`        | `NOT NULL UNIQUE`. Normalizado según RN1: sin espacios al principio ni al final y en minúsculas. Hasta 254 caracteres (`CHECK`) |
| `password_hash`   | `text`        | `NOT NULL`. String PHC de argon2id (research R10)                                                                               |
| `created_at`      | `timestamptz` | `NOT NULL DEFAULT now()`. Se renueva cuando una cuenta nueva reemplaza a una sin confirmar (RN10)                               |
| `confirmed_at`    | `timestamptz` | `NULL` = sin confirmar                                                                                                          |
| `link_purpose`    | `text`        | `confirm`, `reset` o `NULL` (`CHECK`)                                                                                           |
| `link_token_hash` | `bytea`       | SHA-256 del token, 32 bytes, `UNIQUE`                                                                                           |
| `link_expires_at` | `timestamptz` | Vencimiento del enlace                                                                                                          |

- `CHECK`: las tres columnas `link_*` son todas `NULL` o ninguna lo es.
- `CHECK`: `link_purpose = 'confirm'` solo con `confirmed_at IS NULL`, y `link_purpose = 'reset'` solo con `confirmed_at IS NOT NULL`. RN4 no manda recuperación a una cuenta sin confirmar.
- Índice parcial `(created_at) WHERE confirmed_at IS NULL`, para la limpieza de RN10.
- Hay como máximo **una fila por email**: una cuenta nueva con el email de una sin confirmar la reemplaza en la misma fila (RN10, CL13).
- Tiene cero o un vehículo y cero o más sesiones. Las dos se borran en cascada.

### sessions

| Columna        | Tipo          | Reglas                                                               |
| -------------- | ------------- | -------------------------------------------------------------------- |
| `token_hash`   | `bytea`       | PK. SHA-256 del token de la cookie, 32 bytes (research R9)           |
| `account_id`   | `uuid`        | `NOT NULL`, FK → `accounts(id) ON DELETE CASCADE`                    |
| `created_at`   | `timestamptz` | `NOT NULL DEFAULT now()`                                             |
| `last_seen_at` | `timestamptz` | `NOT NULL DEFAULT now()`. Se renueva en cada pedido con sesión (RN5) |

- Índices: `(account_id)`, para cerrar todas las sesiones de una cuenta (RN4, RN9) y para la cascada, y `(last_seen_at)`, para la limpieza.
- Una sesión vale si `last_seen_at > now() - interval '30 days'`.

### vehicles

| Columna      | Tipo     | Reglas                                                                                                |
| ------------ | -------- | ----------------------------------------------------------------------------------------------------- |
| `id`         | `bigint` | PK, `GENERATED ALWAYS AS IDENTITY`. Identifica cada registro de patente (research R7)                 |
| `account_id` | `uuid`   | `NOT NULL UNIQUE`, FK → `accounts(id) ON DELETE CASCADE`. Un solo vehículo por cuenta (RF9)           |
| `plate`      | `text`   | `NOT NULL`. Patente en el formato de RN1 de v1, por ejemplo `AB 123 CD`. Hasta 9 caracteres (`CHECK`) |

- La misma patente puede estar en cuentas distintas (RN6): `plate` no es única.
- Si se elimina el vehículo y se vuelve a registrar, el nuevo tiene otro `id`.

### services

| Columna      | Tipo      | Reglas                                                                                                                   |
| ------------ | --------- | ------------------------------------------------------------------------------------------------------------------------ |
| `id`         | `bigint`  | PK, `GENERATED ALWAYS AS IDENTITY`. Es el orden en que llegó a la cuenta y desempata RN6 de v1 (RN7). Nunca se reutiliza |
| `vehicle_id` | `bigint`  | `NOT NULL`, FK → `vehicles(id) ON DELETE CASCADE`                                                                        |
| `request_id` | `uuid`    | `NOT NULL`. Lo genera el client al abrir el formulario Cargar service (research R8)                                      |
| `date`       | `date`    | `NOT NULL`. Desde `1900-01-01` (`CHECK`). El límite de "hoy" está en [Validación en el server](#validación-en-el-server) |
| `km`         | `integer` | `NOT NULL CHECK (km BETWEEN 0 AND 2000000)`                                                                              |
| `work_done`  | `text`    | `NOT NULL CHECK (char_length(work_done) BETWEEN 1 AND 500)`                                                              |
| `cost_cents` | `bigint`  | `NULL` = sin costo. `CHECK (cost_cents BETWEEN 0 AND 99999999999)`                                                       |

- `UNIQUE (vehicle_id, request_id)`. Ese índice también sirve para traer todos los services de un vehículo, porque empieza por `vehicle_id`, así que no hace falta otro.
- En la API, el JSON tiene los mismos nombres que el `ServiceRecord` de v1 (`id`, `date`, `km`, `workDone`, `costCents`). Así `sortServiceRecords`, `buildLogbookContent` y `ServiceRecordItem` siguen igual.

### login_guards (RN3)

| Columna        | Tipo          | Reglas                                                                                                 |
| -------------- | ------------- | ------------------------------------------------------------------------------------------------------ |
| `email_key`    | `bytea`       | PK. `HMAC-SHA256(EMAIL_KEY_SECRET, email normalizado)`. Vale igual para emails con y sin cuenta (CL18) |
| `failed_count` | `smallint`    | `NOT NULL`, de 1 a 5 (`CHECK`). Cuenta los intentos reservados que no terminaron bien (research R11)   |
| `locked_until` | `timestamptz` | Se pone en `now() + 15 minutos` cuando `failed_count` llega a 5                                        |

- Índice parcial `(locked_until) WHERE locked_until IS NOT NULL`, para la limpieza.
- No tiene FK a `accounts`, porque guarda también emails sin cuenta. No guarda el email.

### email_sends (RN12)

| Columna     | Tipo            | Reglas                                                                     |
| ----------- | --------------- | -------------------------------------------------------------------------- |
| `email_key` | `bytea`         | El mismo HMAC que `login_guards`                                           |
| `kind`      | `text`          | `confirm` o `reset` (`CHECK`). Cada tipo de email tiene su límite (T180)   |
| `sent_at`   | `timestamptz[]` | `NOT NULL`. Envíos de los últimos 60 minutos, de 1 a 5 elementos (`CHECK`) |

- PK `(email_key, kind)`, desde `0002_email_sends_kind.sql`. Las filas que ya existían quedaron como `confirm`.

### activity_log (RN13)

| Columna | Tipo          | Reglas                                                                                                                                                                                                                                       |
| ------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`    | `bigint`      | PK, `GENERATED ALWAYS AS IDENTITY`                                                                                                                                                                                                           |
| `at`    | `timestamptz` | `NOT NULL DEFAULT now()`. Índice BRIN                                                                                                                                                                                                        |
| `event` | `text`        | `NOT NULL`, uno de: `login_succeeded`, `login_failed`, `login_locked`, `confirmation_link_requested`, `reset_link_requested`, `account_created`, `account_confirmed`, `account_deleted`, `password_reset`, `email_failed`, `error` (`CHECK`) |
| `email` | `text`        | Email normalizado, si corresponde                                                                                                                                                                                                            |
| `ip`    | `inet`        | IP del pedido, si corresponde                                                                                                                                                                                                                |

- No tiene FK a `accounts`: las entradas de una cuenta eliminada quedan hasta cumplir 30 días (RN9, RN13).
- No hay columnas para contraseñas, tokens, enlaces, patentes ni services (SC-011).

### schema_migrations

| Columna      | Tipo          | Reglas                                              |
| ------------ | ------------- | --------------------------------------------------- |
| `name`       | `text`        | PK. Nombre del archivo, por ejemplo `0001_init.sql` |
| `applied_at` | `timestamptz` | `NOT NULL DEFAULT now()`                            |

### Lo que no se guarda en la base

- **Libreta**: la arma el client con `GET /api/me` ([data-model de v1](../001-libreta-services/data-model.md#logbook-no-se-guarda)).
- **Copias y tombstones**: son archivos en `BACKUP_DIR` (research R17 y [contracts/operations.md](./contracts/operations.md#copias-de-seguridad)).
- **Contraseñas y tokens**: nunca se guardan en claro. Solo quedan el hash argon2id y el SHA-256.

## Validación en el server

El server no interpreta texto libre: acepta solo valores ya normalizados y rechaza el resto con `400 invalidPayload` (research R19). El client sigue usando los helpers de v1, así que nunca provoca ese error. Las dos suites de tests usan estos ejemplos.

| Dato          | Se acepta                                                                  | Se rechaza (`invalidPayload`)                                                                                       |
| ------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `plate`       | `AB 123 CD`, `ABC 123`, `A 123 BCD`, `123 ABC`                             | `ab 123 cd`, `AB123CD`, `AB-123-CD`, `AB 12 CD`, `""`                                                               |
| `date`        | `2026-03-15`, `1900-01-01`, el día UTC de hoy más 1                        | `2026-02-30`, `15/03/2026`, `1899-12-31`, el día UTC de hoy más 2, `2026-3-15`                                      |
| `km`          | `0`, `45000`, `2000000`                                                    | `-1`, `2000001`, `45000.5`, `"45000"`                                                                               |
| `workDone`    | `Cambio de aceite`, 500 caracteres, 20 renglones, `Cambio\nde correa`      | `""`, `" Cambio"`, `"Cambio "`, 501 caracteres, 21 renglones, `Cambio 🚗`, texto en NFD (`e` + U+0301), `\t` o `\r` |
| `costCents`   | `null`, `0`, `8500000`, `99999999999`                                      | `-1`, `100000000000`, `850.5`, `"8500000"`                                                                          |
| `email`       | `ana@mail.com`; también `Ana@Mail.com`, que se guarda como `ana@mail.com`  | `ana@mail`, `ana mail.com`, `ana@@mail.com`, `""`, más de 254 caracteres                                            |
| `password`    | `auto1234`, `Auto1234`, 8 grafemas (`ñandú123`), 64 grafemas, con espacios | `""`, `auto123` (7), 65 grafemas                                                                                    |
| `requestId`   | UUID en minúsculas                                                         | Cualquier otro texto                                                                                                |
| ids en la URL | Enteros de 1 a 2^53 − 1 (`vehicleId`, `serviceId`)                         | `0`, `-1`, `abc`, `1.5`                                                                                             |

- **Email y contraseña** tienen sus propios códigos de error (`emailRequired`, `emailInvalid`, `passwordRequired`, `passwordTooShort`, `passwordTooLong`). Así el server responde con el mismo mensaje de RN1 o RN2 que el client, aunque el client ya los controla antes de mandar ([contracts/api.md](./contracts/api.md#errores)).
- **Los grafemas** se cuentan sobre la contraseña ya normalizada a NFC, con `Intl.Segmenter` (research R10).
- **El renglón** se cuenta como en v1: los renglones son la cantidad de `\n` más 1. El texto guardado nunca tiene `\r`, porque `normalizeWorkDone` de v1 ya pasa los saltos de línea a `\n`.

## Operaciones

Cada operación usa una cantidad fija de sentencias, que no depende de cuántos services haya (research R6). "S" es la validación de la sesión, que corre en cada pedido con sesión:

```sql
WITH s AS (
  UPDATE sessions SET last_seen_at = now()
  WHERE token_hash = $1 AND last_seen_at > now() - interval '30 days'
  RETURNING account_id
)
SELECT s.account_id, a.email FROM s JOIN accounts a ON a.id = s.account_id
```

Sin fila → `401 sessionClosed`. Devuelve también el email, que se usa para "Entraste como" y para calcular el `email_key` al eliminar la cuenta.

### Datos del vehículo

| Operación                       | Sentencias | Forma                                                                                                                                                                                                                                                                                                |
| ------------------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Traer la cuenta (`GET /api/me`) | S + 1      | `SELECT a.email, v.id, v.plate, COALESCE((SELECT json_agg(json_build_object(...) ORDER BY s.id) FROM services s WHERE s.vehicle_id = v.id), '[]') FROM accounts a LEFT JOIN vehicles v ON v.account_id = a.id WHERE a.id = $1`                                                                       |
| Registrar la patente            | S + 1      | `INSERT INTO vehicles (account_id, plate) VALUES ($1, $2) ON CONFLICT (account_id) DO UPDATE SET plate = EXCLUDED.plate RETURNING id, plate` (CL22)                                                                                                                                                  |
| Corregir la patente             | S + 1      | `UPDATE vehicles SET plate = $3 WHERE id = $1 AND account_id = $2 RETURNING id, plate`. Sin fila → `vehicleNotFound`                                                                                                                                                                                 |
| Eliminar el vehículo            | S + 1      | `DELETE FROM vehicles WHERE id = $1 AND account_id = $2`. Borra sus services en cascada. Con 0 filas igual responde `204` (CL23)                                                                                                                                                                     |
| Cargar un service               | S + 1 (+1) | CTE `v` (el vehículo con ese `id` en la cuenta) + `INSERT … SELECT … FROM v ON CONFLICT (vehicle_id, request_id) DO NOTHING RETURNING …`. Si es un pedido repetido, devuelve el service existente. Solo si el original todavía no era visible para esa sentencia, hace una lectura más (research R8) |
| Editar un service               | S + 1      | CTE `v` + `UPDATE services SET date, km, work_done, cost_cents WHERE id = $3 AND vehicle_id IN (SELECT id FROM v) RETURNING …`. Devuelve si encontró el vehículo y el service editado: sin vehículo → `vehicleNotFound`; sin service → `serviceNotFound`                                             |
| Eliminar un service             | S + 1      | CTE `v` + `DELETE FROM services WHERE id = $3 AND vehicle_id IN (SELECT id FROM v)`. Sin vehículo → `vehicleNotFound`; si no, `204` aunque no haya borrado nada (CL23)                                                                                                                               |

### Cuenta y sesión

| Operación                           | Sentencias                                           | Forma                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ----------------------------------- | ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Crear la cuenta                     | 1 transacción de 3 + envío                           | (1) `INSERT INTO accounts … ON CONFLICT (email) DO UPDATE SET password_hash, created_at = now(), link_* = nuevo enlace confirm WHERE accounts.confirmed_at IS NULL RETURNING id`. Sin fila → `ROLLBACK` y `emailTaken`. (2) Reserva de RN12. Sin fila → `ROLLBACK` y `emailRateLimited`: la cuenta no se crea. (3) `INSERT` en `activity_log` (`account_created`). `COMMIT`. Después se manda el email. Si falla, se devuelve la reserva y se registra `email_failed`, en 1 sentencia, y se responde `emailUnavailable`                             |
| Reenviar la confirmación            | 1 transacción de 3 + envío                           | (1) `UPDATE accounts SET link_* = nuevo enlace WHERE email = $1 AND confirmed_at IS NULL RETURNING id`. Sin fila → `COMMIT` sin enviar y `202`. (2) Reserva de RN12 (sin fila → `ROLLBACK` y `emailRateLimited`: el enlace anterior sigue). (3) `activity_log`. `COMMIT` y envío. Si falla, lo mismo que al crear la cuenta                                                                                                                                                                                                                         |
| Confirmar el email                  | 1                                                    | CTEs: `UPDATE accounts SET confirmed_at = now(), link_* = NULL WHERE link_token_hash = $1 AND link_purpose = 'confirm' AND link_expires_at >= now() RETURNING id, email` → `INSERT INTO sessions` → `INSERT INTO activity_log`. Sin fila → `linkExpired` (RN10, CL16, CL29)                                                                                                                                                                                                                                                                         |
| Iniciar sesión                      | 2 + argon2                                           | (1) CTE de reserva de RN3 (research R11) + `LEFT JOIN accounts ON email = $2`: una fila con el número de intento (o nada si está bloqueada), el `id`, el hash y `confirmed_at`. (2a) Si la contraseña es correcta y la cuenta está confirmada: CTEs `DELETE FROM login_guards` + `INSERT INTO sessions` + `activity_log`. (2b) Si es correcta pero la cuenta no está confirmada: `DELETE FROM login_guards` y `emailNotConfirmed`. (2c) Si es incorrecta: `activity_log` (`login_failed`, o `login_locked` si fue el quinto intento)                |
| Cerrar sesión                       | 1                                                    | `DELETE FROM sessions WHERE token_hash = $1`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Pedir la recuperación               | 1 transacción de 3; el envío va después de responder | (1) `UPDATE accounts SET link_* = nuevo enlace reset WHERE email = $1 AND confirmed_at IS NOT NULL RETURNING id`. (2) Si hubo fila, reserva de RN12; sin fila → `ROLLBACK`, el enlace anterior sigue y no se envía nada. (3) `activity_log` (`reset_link_requested`). `COMMIT`. Siempre `202` (RN4)                                                                                                                                                                                                                                                 |
| Comprobar el enlace de recuperación | 1                                                    | `SELECT 1 FROM accounts WHERE link_token_hash = $1 AND link_purpose = 'reset' AND link_expires_at >= now()`                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Crear la contraseña nueva           | 2 + argon2                                           | (1) `SELECT email FROM accounts WHERE link_token_hash = $1 AND link_purpose = 'reset' AND link_expires_at >= now()`. Sin fila → `linkExpired`, sin calcular el hash. (2) argon2, y el `email_key` a partir de ese email. (3) CTEs: `UPDATE accounts SET password_hash = $2, link_* = NULL WHERE` (el mismo enlace vigente) `RETURNING id` → `DELETE FROM sessions WHERE account_id IN (…)` → `DELETE FROM login_guards WHERE email_key = $3` → `activity_log` (`password_reset`). Sin fila, porque el enlace se usó entre (1) y (3) → `linkExpired` |
| Eliminar la cuenta                  | S + 2 + argon2 (+ tombstone)                         | El `email_key` sale del email que devolvió S. (1) Reserva de RN3 + `password_hash` de la cuenta, en una sentencia. Sin número de intento → `tooManyAttempts` (CL30). (2a) Correcta: se escribe el tombstone si `BACKUP_ENABLED`, y después CTEs `DELETE FROM accounts WHERE id = $1 RETURNING email` (cascada de sesiones, vehículo y services) → `DELETE FROM login_guards` → `activity_log` (`account_deleted`). (2b) Incorrecta: `activity_log` y `wrongPassword` (RN9)                                                                          |

### Reservas atómicas

**Reserva de RN3** (`$1` = `email_key`). Devuelve el número de intento, o ninguna fila si la cuenta está bloqueada:

```sql
INSERT INTO login_guards AS g (email_key, failed_count, locked_until)
VALUES ($1, 1, NULL)
ON CONFLICT (email_key) DO UPDATE SET
  failed_count = CASE WHEN g.locked_until IS NOT NULL AND g.locked_until <= now() THEN 1 ELSE g.failed_count + 1 END,
  locked_until = CASE
    WHEN g.locked_until IS NOT NULL AND g.locked_until <= now() THEN NULL
    WHEN g.failed_count + 1 >= 5 THEN now() + interval '15 minutes'
    ELSE NULL END
WHERE g.locked_until IS NULL OR g.locked_until <= now()
RETURNING failed_count
```

**Reserva de RN12** (`$1` = `email_key`, `$2` = `confirm` o `reset`). Devuelve la hora reservada como texto, para no perder los microsegundos al devolverla, o ninguna fila si se pasó el límite:

```sql
INSERT INTO email_sends AS e (email_key, kind, sent_at) VALUES ($1, $2, ARRAY[now()])
ON CONFLICT (email_key, kind) DO UPDATE SET
  sent_at = array_append(ARRAY(SELECT t FROM unnest(e.sent_at) t WHERE t > now() - interval '60 minutes'), now())
WHERE NOT EXISTS (SELECT 1 FROM unnest(e.sent_at) t WHERE t > now() - interval '1 minute')
  AND (SELECT count(*) FROM unnest(e.sent_at) t WHERE t > now() - interval '60 minutes') < 5
RETURNING now()::text AS reserved_at
```

Devolver la reserva si falla el SMTP, y registrar el fallo, en **una** sentencia. `$2` es el tipo y `$3`, el texto que devolvió la reserva. Si era la única, se borra la fila, porque el `CHECK` no permite un arreglo vacío:

```sql
WITH u AS (
  UPDATE email_sends SET sent_at = array_remove(sent_at, $3::timestamptz)
  WHERE email_key = $1 AND kind = $2 AND cardinality(sent_at) > 1
), d AS (
  DELETE FROM email_sends
  WHERE email_key = $1 AND kind = $2 AND cardinality(sent_at) = 1 AND sent_at[1] = $3::timestamptz
)
INSERT INTO activity_log (event, email, ip) VALUES ('email_failed', $4, $5)
```

### Limpieza (cada 10 minutos, research R16)

Una transacción con `pg_try_advisory_xact_lock` y **una** sentencia con CTEs que borran las cuentas sin confirmar de hace más de 7 días, las sesiones vencidas, las entradas del registro anteriores a `now() - interval '30 days' + interval '10 minutes'`, las filas de `login_guards` con el bloqueo vencido y las de `email_sends` sin envíos en los últimos 60 minutos.

## Estados

```text
Cuenta
  (no existe) ── Crear cuenta válida, email libre o sin confirmar ──────► sin confirmar + enlace confirm (24 h) + email
  (no existe) ── Crear cuenta con un email confirmado ──────────────────► sin cambios + emailTaken (CA4)
  sin confirmar ── Crear cuenta con el mismo email ─────────────────────► sin confirmar, con contraseña y enlace nuevos (RN10, CL13)
  sin confirmar ── Reenviar el enlace ──────────────────────────────────► sin confirmar + enlace nuevo; el anterior vence
  sin confirmar ── Tocar el enlace vigente ─────────────────────────────► confirmada + sesión en ese dispositivo (CA2)
  sin confirmar ── 7 días ──────────────────────────────────────────────► (borrada por la limpieza)
  confirmada ── Pedir recuperación ─────────────────────────────────────► confirmada + enlace reset (1 h) + email
  confirmada ── Crear contraseña nueva con el enlace vigente ───────────► contraseña nueva, sin sesiones, sin bloqueo (RN4)
  confirmada ── Eliminar cuenta con la contraseña correcta ────────────► (borrada con vehículo, services y sesiones; tombstone si hay copias) (RN9)
  cualquiera ── Reserva de RN12 rechazada ──────────────────────────────► sin cambios + emailRateLimited, o el mensaje de RN4

Enlace (en accounts.link_*)
  vigente ── se usa ─────────────────► (borrado)
  vigente ── se pide otro ───────────► reemplazado por el nuevo
  vigente ── pasa su plazo ──────────► vencido (queda guardado, pero ya no se acepta)
  cualquiera ── se elimina la cuenta ► (borrado)

Sesión
  (no existe) ── Iniciar sesión o confirmar el email ───────────────────► activa
  activa ── cualquier pedido ───────────────────────────────────────────► activa, last_seen_at = now() (RN5)
  activa ── 30 días sin pedidos ────────────────────────────────────────► vencida → sessionClosed; la limpieza la borra
  activa ── Cerrar sesión en ese dispositivo ───────────────────────────► (borrada; la cookie también)
  activa ── Contraseña nueva o cuenta eliminada ────────────────────────► (borrada) → sessionClosed en la próxima acción (FR-010)

Bloqueo (login_guards, por email)
  (sin fila) ── intento ────────────► failed_count 1
  n < 4 ── intento ─────────────────► n + 1
  4 ── intento ─────────────────────► 5 + locked_until = now() + 15 min (todavía se verifica)
  bloqueada ── intento ─────────────► sin cambios + tooManyAttempts
  bloqueo vencido ── intento ───────► failed_count 1, sin bloqueo
  cualquiera ── contraseña correcta, contraseña nueva o bloqueo vencido + limpieza ─► (sin fila)
```

El vehículo y los services siguen los [estados de v1](../001-libreta-services/data-model.md#cambios-de-estado), con dos cambios:

- "No se pudo escribir en el navegador" pasa a ser "no hubo respuesta del server", y aparecen los textos de FR-018.
- Se suman los casos de RN7: un vehículo o un service que ya no existe responde `vehicleNotFound` o `serviceNotFound`, salvo al eliminar un service, que responde `204`.
