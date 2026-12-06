# Contrato: API del server (cambios sobre v5)

**Implementa**: FR-003, FR-004, FR-006–FR-008, FR-011, FR-012, FR-014–FR-016, FR-018 · RN4–RN8 · CL1–CL6, CL11–CL18, CL20, CL28, CL30 · **Decisiones**: [research R1–R8, R15](../research.md) · **Datos**: [data-model.md](../data-model.md) · **Base**: [contracts/api.md de v5](../../005-listas-paginadas/contracts/api.md), [de v3](../../003-varios-vehiculos/contracts/api.md) y [de v2](../../002-cuentas-sincronizacion/contracts/api.md)

Siguen vigentes todas las reglas generales de v2 a v5: base `/api` en el mismo origen, JSON, esquemas TypeBox con `additionalProperties: false`, cookie de sesión, chequeo de `Origin` en los `POST`, `PUT`, `PATCH` y `DELETE`, `Cache-Control: no-store`, tiempos máximos y errores como `{ "code" }`. Este documento dice solo qué cambia y qué se agrega.

## Errores

No hay códigos de error nuevos. Cambia cuándo se usan algunos:

| HTTP | `code`             | Cuándo, además de lo de v2 a v5                                                                                                  | Texto en el client                                      |
| ---- | ------------------ | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| 400  | `invalidFields`    | Campos de "Cambiar email" y "Cambiar contraseña". Trae `fields` con `email`, `password` o `newPassword`                          | El de cada campo                                        |
| 401  | `sessionClosed`    | También al cambiar la contraseña, si otro cambio ganó en el mismo momento (CL28)                                                | `sessionClosed`                                         |
| 403  | `wrongPassword`    | Contraseña actual incorrecta en "Cambiar email" o "Cambiar contraseña". Cuenta como intento fallido de RN3 de v2                | `wrongPassword` ("La contraseña es incorrecta.")        |
| 409  | `emailTaken`       | El email nuevo es de otra cuenta confirmada, al pedir el cambio o al abrir el enlace (RN4, RN6)                                  | Al pedir, `emailTaken`; al abrir el enlace, la pantalla "No se pudo cambiar el email" |
| 410  | `linkExpired`      | Enlace de cambio de email usado, vencido, reemplazado, anulado o de una cuenta eliminada (RN6, CL6)                             | La pantalla "Este enlace ya no sirve" de RN6            |
| 429  | `tooManyAttempts`  | También en "Cambiar email" y "Cambiar contraseña" (CL11)                                                                         | `tooManyAttempts`                                       |
| 429  | `emailRateLimited` | También al pedir el cambio de email (CL17)                                                                                       | `emailRateLimited`                                      |
| 503  | `emailUnavailable` | También cuando el SMTP no acepta el email de cambio (CL30)                                                                       | `saveError` (el client trata `5xx` como sin conexión)   |

Códigos de campo nuevos: `emailUnchanged` ("Ese ya es tu email.") en `email`, y `passwordUnchanged` ("La contraseña nueva tiene que ser distinta de la actual.") en `newPassword`. Corresponden a las claves de texto con el mismo nombre. `fields` suma la clave `newPassword`.

## Objetos

```ts
interface Profile {
  email: string;
  pendingEmail: string | null;
}
```

`Me`, `VehicleRecordsPage` y el resto no cambian.

## `GET /api/me/profile` 🔒 — "Mi perfil" (FR-004, FR-005, FR-013, RN4) — **nuevo**

- **`200`**: `Profile`, por ejemplo con un cambio pendiente:

  ```json
  { "email": "ana@mail.com", "pendingEmail": "ana.perez@mail.com" }
  ```

  `pendingEmail` es `null` si no hay un cambio pendiente o si venció (CL4, CL23).

- **Errores**: `401 noSession`, `401 sessionClosed`. Cualquier parámetro de consulta → `400 invalidPayload`.
- **Se usa**: al entrar a "Mi perfil" y en su Reintentar. Renueva la cookie, como `GET /api/me`.
- **Esquemas**: `ProfileQuery` (un objeto sin propiedades, con `additionalProperties: false`, como `MeQuery`) y `ProfileSchema` en `server/src/schemas/profile.schema.ts`.

## `POST /api/me/email-changes` 🔒 — Pedir el cambio de email (FR-006, FR-014, RN4, RN12 de v2) — **nuevo**

- **Cuerpo**: `{ "email": "ana.perez@mail.com", "password": "auto1234" }`: el email nuevo y la contraseña actual.
- **`202`**: `{ "pendingEmail": "ana.perez@mail.com" }`, el email ya normalizado. Se mandó a ese email "Confirmá tu nuevo email de Guantera". La cuenta sigue con su email hasta que se abre el enlace.
- **Errores**, en este orden ([data-model.md](../data-model.md#pedir-el-cambio--post-apimeemail-changes)):
  1. `400 invalidFields`: `email` con `emailRequired`, `emailInvalid` o `emailUnchanged` (el mismo de la cuenta, también con mayúsculas o espacios, CL1); `password` con `passwordRequired`. No suma intentos.
  2. `429 tooManyAttempts`: la cuenta está bloqueada, aunque la contraseña sea correcta (CL11).
  3. `403 wrongPassword`: suma al contador de RN3 de v2. No dice si el email nuevo tiene cuenta.
  4. `409 emailTaken`: el email nuevo es de una cuenta confirmada. Una sin confirmar no lo ocupa (CL12).
  5. `429 emailRateLimited`: se pasó el límite de este tipo para ese email. El cambio pendiente anterior, si lo hay, sigue igual (CL17).
  6. `503 emailUnavailable`: el SMTP no aceptó el email. No queda ningún cambio pendiente, y el intento no cuenta para el límite (CL30).
- **Con la contraseña correcta**, el contador de RN3 de v2 vuelve a 0, también si después responde `409`, `429 emailRateLimited` o `503`.
- **Pedir otro cambio** reemplaza el pendiente: el enlace anterior deja de servir (CL2).
- **Email**: al email nuevo, con el texto de "Emails" (abajo). El server espera la respuesta del SMTP antes de responder.
- **Registro**: `email_change_requested` (email de la cuenta y email pedido); `login_failed` o `login_locked`; `email_failed`.
- **Esquemas**: `EmailChangeBody` (igual a `CredentialsBody`) y `PendingEmailResponse` en `profile.schema.ts`.

## `POST /api/email-changes/confirmations` — Abrir el enlace (FR-011, RN4, RN6, RN7) — **nuevo**

- **Cuerpo**: `{ "token": string }`, de 43 caracteres base64url. No necesita sesión y no abre una.
- **`200`**: `{ "email": "ana.perez@mail.com" }`, el email nuevo de la cuenta. En la misma sentencia:
  - la cuenta pasa a tener ese email; los vehículos, los services y las sesiones no cambian;
  - el enlace de recuperación pendiente deja de servir (CL14);
  - si el email era de una cuenta sin confirmar, esa cuenta se borra con sus enlaces (CL12);
  - el email anterior queda libre (RN10 de v2).
- **Errores**:
  - `410 linkExpired`: el enlace ya se usó, venció, se reemplazó, se anuló (contraseña nueva, envío fallido, RN6) o la cuenta se eliminó (CL6, CL16).
  - `409 emailTaken`: otra cuenta confirmada ya tiene ese email, también si lo confirmó en el mismo momento (CA19). El cambio pendiente se anula.
  - `400 invalidPayload`: el token no tiene la forma de un token de Guantera. El client lo muestra como `410`.
- **Registro**: `email_changed` (email anterior y nuevo).
- **Esquemas**: `TokenBody` (el de v2) y `EmailResponse`.

## `PUT /api/me/password` 🔒 — Cambiar la contraseña (FR-007, FR-012, FR-014, RN5, RN7) — **nuevo**

- **Cuerpo**: `{ "password": "auto1234", "newPassword": "moto5678" }`: la actual y la nueva.
- **`204`**, sin cuerpo y sin tocar la cookie. En la misma sentencia:
  - la contraseña nueva reemplaza a la anterior;
  - se cierran todas las sesiones de la cuenta menos la de este pedido (RN5);
  - dejan de servir el enlace de recuperación (CA24) y el cambio de email pendiente (CL5);
  - el contador de RN3 de v2 vuelve a 0.
  
  No se manda ningún email.
- **Errores**, en este orden ([data-model.md](../data-model.md#cambiar-la-contraseña--put-apimepassword)):
  1. `400 invalidFields`: `password` con `passwordRequired`; `newPassword` con `passwordRequired`, `passwordTooShort`, `passwordTooLong` o `passwordUnchanged` (igual a `password`, CL18). No suma intentos.
  2. `429 tooManyAttempts` (CL11).
  3. `403 wrongPassword`: suma al contador.
  4. `401 sessionClosed`: otro cambio de contraseña de la cuenta ganó en el mismo momento y cerró esta sesión (CL28). La contraseña de este pedido no queda guardada.
- **Registro**: `password_changed`; `login_failed` o `login_locked`.
- **Esquemas**: `PasswordChangeBody` en `profile.schema.ts`.

## Cambian por dentro

| Endpoint o tarea                  | Cambio                                                                                                                                  |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /api/password-resets`       | También borra el cambio de email pendiente (CL13). Respuestas sin cambios                                                              |
| `POST /api/me/deletion`           | El cambio pendiente se borra en cascada (CL6). Usa `reserveForAccount`, el mismo contador que las otras dos ventanas. Respuestas sin cambios |
| `POST /api/sessions`              | Sin cambios. Su contador es el mismo que el de las tres ventanas, porque se lleva por email (CA23)                                     |
| Limpieza periódica                | También borra los cambios pendientes vencidos (research R8)                                                                             |
| `GET /api/me`                     | Sin cambios. Su `email` es siempre el actual, también después de un cambio desde otro dispositivo (RN7)                                |

## Emails

Suma una fila a la [tabla de v2](../../002-cuentas-sincronizacion/contracts/api.md#emails). Texto plano, remitente `MAIL_FROM` (nombre visible: Guantera), con `[enlace]` solo en su renglón, con un renglón vacío antes y otro después:

| Email           | Asunto                                | Enlace                                          | Vence    |
| --------------- | ------------------------------------- | ----------------------------------------------- | -------- |
| Cambio de email | Confirmá tu nuevo email de Guantera   | `APP_URL` + `/#/confirmar-nuevo-email/` + token | 24 horas |

Texto:

```text
Hola. Tocá este enlace para confirmar tu nuevo email de Guantera:

[enlace]

El enlace sirve una sola vez y vence en 24 horas. Si no pediste este cambio, ignorá este email.
```

Va solo al email nuevo, y el SMTP recibe solo ese email y el enlace (FR-016). En `server/src/constants/emails.constant.ts` como `EMAIL_CHANGE_EMAIL` y `EMAIL_CHANGE_LINK_PATH`.

## Consultas por endpoint

Suma o reemplaza estas filas en las tablas de [v2](../../002-cuentas-sincronizacion/contracts/api.md#consultas-por-endpoint), [v3](../../003-varios-vehiculos/contracts/api.md#consultas-por-endpoint) y [v5](../../005-listas-paginadas/contracts/api.md#consultas-por-endpoint). "S" es la validación de la sesión. Ninguna depende de la cantidad de vehículos ni de services: los tests de rutas lo comprueban con 0 y 20 vehículos de 100 services.

| Endpoint                                   | Sentencias                                         | Detalle                                                                                                                                    |
| ------------------------------------------ | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `GET /api/me/profile`                      | S + 1                                              | El cambio pendiente, si no venció                                                                                                          |
| `POST /api/me/email-changes`               | S + 2 (+1 si falla el SMTP)                        | Reserva de RN3 con el hash. Después, o el registro del intento fallido, o en una sentencia: contador a 0, email ocupado, reserva del límite, cambio pendiente y registro. Si falla el SMTP: anular, devolver la reserva y registrar. Con campos inválidos, S |
| `POST /api/email-changes/confirmations`    | 1 (+1 si otra cuenta gana en el mismo momento)     | Consumir el enlace, borrar la cuenta sin confirmar, cambiar el email, anular la recuperación y registrar. Con `23505`, anular el pedido     |
| `PUT /api/me/password`                     | S + 2                                              | Reserva de RN3 con el hash, y el cambio (contraseña, otras sesiones, enlaces, contador y registro) o el registro del intento fallido. Con campos inválidos, S |
| `POST /api/password-resets`                | 2                                                  | Sin cambios en la cantidad: la segunda sentencia también borra el cambio pendiente                                                        |
| `POST /api/me/deletion`                    | S + 2                                              | Sin cambios                                                                                                                                |

`BEGIN` y `COMMIT` no se cuentan. La limpieza sigue siendo de 2 sentencias cada 10 minutos.

## Capas del server

| Capa           | Cambio                                                                                                                                                                                                                                  |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `migrations/`  | `0005_mi_perfil.sql` ([data-model.md](../data-model.md#migración-0005))                                                                                                                                                                 |
| `routes/`      | `profile.route.ts` (nuevo): `GET /me/profile`, `POST /me/email-changes`, `POST /email-changes/confirmations` y `PUT /me/password`. Los tres de la cuenta llevan `onRequest: [app.requireSession]`                                       |
| `schemas/`     | `profile.schema.ts` (nuevo): `ProfileQuery` (sin propiedades), `ProfileSchema`, `EmailChangeBody`, `PendingEmailResponse` y `PasswordChangeBody`. Reusa `TokenBody` y `EmailResponse` de `account.schema.ts`                            |
| `controllers/` | `profile.controller.ts` (nuevo): `getProfile` (renueva la cookie), `requestEmailChange` (`202`), `confirmEmailChange` (`200`) y `changePassword` (`204`)                                                                                |
| `services/`    | `profile.service.ts` (nuevo), con el orden de [data-model.md](../data-model.md). `MailService.sendEmailChangeEmail`. `AccountService.deleteAccount` usa `reserveForAccount`                                                              |
| `daos/`        | `email_change.dao.ts` (nuevo): `findPending`, `request`, `cancelAfterFailure`, `confirm` y `cancelByToken`. `AccountDAO.changePassword` y `applyPasswordReset`. `LoginGuardDAO.reserveForAccount`. `EmailSendDAO` comparte su regla. `CleanupDAO.deleteExpired` |
| `helpers/`     | Sin archivos nuevos: `emailHelper`, `passwordHelper`, `emailKeyHelper`, `tokenHelper` y `dbErrorHelper` alcanzan                                                                                                                        |
| `constants/`   | `EMAIL_CHANGE_KIND` y `ACCOUNT_EMAIL_KEY` en `vars.constant.ts`; `emailUnchanged` y `passwordUnchanged` en `FIELD_CODES`; `EMAIL_CHANGE_EMAIL` y `EMAIL_CHANGE_LINK_PATH` en `emails.constant.ts`                                       |
| `types/`       | `Profile`, `EmailKind` con `email_change`, `ActivityEvent` con los tres eventos y `FieldErrors` con `newPassword`, en `app.ts`                                                                                                           |
| `app.ts`       | Registra `profileRoutes` con `prefix: "/api"`                                                                                                                                                                                            |
| `load/`        | `load-test.js` con `profile`, `emailChange` y `passwordChange`, y las dos contraseñas ([research R15](../research.md#r15-rendimiento-y-prueba-de-carga-rn8-ca27-sc-001-sc-002)). `seed.ts` sin cambios: vuelve a crear las cuentas con `LOAD_PASSWORD` |

## Prueba de 1.000 dueños

Sigue el perfil de v5 con los cambios de Assumptions de la spec ([research R15](../research.md#r15-rendimiento-y-prueba-de-carga-rn8-ca27-sc-001-sc-002)).

- **Acciones nuevas**, al final de cada vuelta, cada una con su umbral del 95 % por debajo de 1 s:
  - `profile`: `GET /api/me/profile`;
  - `emailChange`: `POST /api/me/email-changes` a `cambio-NNNN@guantera.test`, el buzón de prueba del dueño, con la contraseña de la vuelta;
  - `passwordChange`: `PUT /api/me/password`, de la contraseña de la vuelta a la otra (`LOAD_PASSWORD` y `LOAD_PASSWORD` con `-2`).
- **Cambia**: `login` usa la contraseña que dejó la vuelta anterior.
- **Chequeos**:
  - "Mi perfil" trae el email del dueño, y `pendingEmail` es `null` o su buzón;
  - el pedido responde `202` con su buzón;
  - la contraseña responde `204`, y la vuelta siguiente entra con la nueva.
- **Correo**: el server de la prueba manda a un SMTP de prueba, nunca a casillas reales (README).
