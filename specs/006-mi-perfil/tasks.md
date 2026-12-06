---
description: "Lista de tareas para implementar Guantera v6 — Mi perfil"
---

# Tasks: Guantera v6 — Mi perfil

**Input**: documentos de diseño en `specs/006-mi-perfil/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/api.md](./contracts/api.md), [contracts/ui.md](./contracts/ui.md), [quickstart.md](./quickstart.md). Base: [tasks.md de v5](../005-listas-paginadas/tasks.md).

**Tests**: se incluyen. El plan los pide (Technical Context y research R16):

- server: Jest con `app.inject()` contra PostgreSQL real, con cada respuesta de los cuatro endpoints, el orden de errores de RN4, el contador compartido, el límite de emails, el SMTP que falla, las dos carreras, la recuperación y el cambio que se anulan entre sí, la limpieza, el registro y el conteo de sentencias;
- client: Jest, Testing Library y jest-axe, con `renderAppStrict` para montar la app en una dirección: el menú y el historial, las pantallas, las ventanas, el provider y los dos helpers de validación;
- k6 con el perfil nuevo, y una cobertura de 70 % o más en los dos paquetes.

En cada fase, los tests van primero y tienen que fallar antes de implementar, salvo los de verificación que marca la sección siguiente. Cada bug que aparezca lleva su test, que falla antes de corregirlo (CLAUDE.md).

**Organización**: las tareas están agrupadas por user story, así cada historia se puede implementar y probar por separado.

## Formato: `[ID] [P?] [Story] Descripción`

- **[P]**: se puede hacer en paralelo, porque toca otros archivos y no depende de tareas sin terminar.
- **[Story]**: la user story de la tarea (US1 a US5, como en spec.md).
- Cada tarea dice la ruta exacta de sus archivos, desde la raíz del repo.

## Decisiones de esta lista

- **Las fases son las del plan.** Las fases 1 (Base) y 2 (API) del plan van juntas en la Fase 2 (Foundational), como en 005. La fase 3 del plan (Client base) es la Fase 3 de esta lista, y también bloquea a las historias. Después, una fase por historia, en el orden de prioridad de la spec, y la Fase 9 de cierre.
- **`#/perfil` entra en la Fase 4 (US1)**, con `ProfilePage` mínima: "← Mis vehículos", el título y `enterProfile()` al montarse, sin mostrar la respuesta. El plan pide solo el título y "← Mis vehículos"; se suma `enterProfile()` porque cierra el vehículo abierto (research R9): sin eso, Atrás desde "Mi perfil" volvería a la pantalla de un vehículo con la búsqueda anterior, que no está en la dirección. Los estados de carga y el contenido llegan en la Fase 5.
- **Entre la Fase 4 y la Fase 5**, actualizar en `#/perfil` muestra mientras carga la sesión las tarjetas grises de "Mis vehículos", y "Eliminar cuenta" sigue al final de "Mis vehículos". La Fase 5 los pasa a "Mi perfil".
- **Entre la Fase 5 y las fases 6 y 7**, "Cambiar email" y "Cambiar contraseña" ya están en "Mi perfil" con su dirección, pero sus ventanas todavía no: esas direcciones caen en la ruta `*` y llevan a "Mis vehículos". El escenario 7 de US2 (CA28) se prueba con "Eliminar cuenta" en la Fase 5 y con cada ventana en su fase.
- **Tests de verificación.** Algunos tests comprueban algo que ya hizo una fase anterior, y pueden pasar de entrada:
  - los de "Eliminar tu cuenta" de T024, que ya cubren la cascada de T005 y el contador de T010 y T016;
  - los del router de T060 (US5), que ya resuelven las ventanas de las fases 6 y 7 y el manejo de `401` de v2.

  Si alguno falla, es un bug: se corrige con ese test, que falló antes (CLAUDE.md).
- **La app se puede usar en el navegador al final de cada fase** (plan).
- **Ajustes de diseño encontrados al armar las tareas** (no cambian la spec; T003 los pasa a los documentos de diseño antes de implementar):
  - **`EMAIL_SEND_LIMIT_SQL`** en `server/src/constants/vars.constant.ts`: la regla del límite de RN12 de v2 (`ON CONFLICT (email_key, kind) DO UPDATE SET … WHERE …` sobre el alias `e`), escrita una sola vez como `WORK_DONE_SEARCH_SQL`. La usan `EmailSendDAO.reserve` y `EmailChangeDAO.request`. data-model.md dice que se comparte "igual que `RESERVE_ATTEMPT`", pero ese fragmento vive dentro de su DAO, y este lo usan dos. El `unnest` usa el alias `x`, porque `EmailChangeDAO.request` tiene un CTE que se llama `t`.
  - **La sesión de este pedido** en `PUT /api/me/password` (`$4` de `AccountDAO.changePassword`) es `tokenHelper.hashToken(request.sessionToken)`, que ya guarda el plugin de sesión. `SessionAccount` no cambia.
  - **`Avatar` usa `useId()`** para el `id` de su `clipPath`: con "Mi perfil" abierta hay dos fotos en la pantalla (encabezado y perfil), y dos `id` iguales son un error de axe (`duplicate-id`).
  - **Tipos nuevos que los contratos no nombran**: `AvatarProps` y `AccountMenuProps` en `client/src/types/props.ts`; `UseAccountMenu` en `client/src/types/hooks.ts`; `Profile`, `EmailChangeErrors` y `PasswordChangeErrors` en `client/src/types/app.ts`. En el server, `Profile` y `PendingEmail` en `server/src/types/app.ts`.

## Reglas que valen para todas las tareas

Siguen todas las [reglas de la lista de v5](../005-listas-paginadas/tasks.md#reglas-que-valen-para-todas-las-tareas), que incluyen las de v4: paquetes, Node 22 en `client/` y 24 en `server/`, fin de línea LF, sin comentarios, sin secretos, textos de `texts.ts`, convenciones del client y del server, SQL con cantidad fija de sentencias, CSS con variables, íconos de `lucide-react`, `Action` con su `variant`, tests del client en inglés y del server en español, y commits del dueño. Lo que suma v6:

- **Server**:
  - cada endpoint nuevo hace la cantidad de sentencias de [contracts/api.md](./contracts/api.md#consultas-por-endpoint), sin contar `BEGIN` ni `COMMIT`, y los tests la cuentan con `countQueries()` de `server/__tests__/__mocks__/db.mock.ts`;
  - cada regla de concurrencia es una sola sentencia: el email que se queda la primera cuenta (CA19) y la contraseña que gana (CL28);
  - el contador de RN3 de v2 lo comparten el inicio de sesión y las tres ventanas de "Mi perfil" (`LoginGuardDAO.reserveForAccount`);
  - ninguna contraseña, hash ni enlace va a `activity_log`, a un mensaje de registro ni a una respuesta;
  - el SMTP recibe solo el email nuevo y el enlace (FR-016); los tests de envío usan el `sendSpy` de `Mailer` que ya usa `server/__tests__/routes/account.route.test.ts`, con `mockRejectedValueOnce(new Error("smtp"))` para el SMTP caído.
- **Client**:
  - la foto genérica (`Avatar`) es el único dibujo que no sale de `lucide-react` (research R12);
  - el menú no tapa la pantalla con una capa: los toques de afuera los ve un oyente de `document` en la fase de captura (research R11);
  - las tres ventanas de la cuenta son rutas hijas de `ProfilePage`, dentro de `Window`, y se cierran con `goBack("/perfil")`;
  - nada de la cuenta se guarda en el navegador: el aviso del cambio pendiente sale siempre del server.
- **Tests del client**:
  - los servicios se mockean con `jest.mock("@/services/accountService")` y `jest.mock("@/services/vehicleService")`, con `apiOk`, `apiHttpError`, `apiNetworkError` y `deferred()` de `client/__tests__/__mocks__/vehicle.mock.ts`;
  - los pasos del historial se cuentan con el Atrás de prueba de `client/__tests__/router/GuanteraRouter.test.tsx` (`navigate(-1)`) y la dirección con `AddressProbe`: cuántos Atrás hacen falta para salir de la pantalla;
  - montar la app en una dirección, con `renderAppStrict`.
- **Formato**: antes de dar por terminada una tarea, `npm run lint` tiene que pasar en el paquete que tocó.
- **Commits**: el dueño commitea a mano. Ninguna tarea commitea.

---

## Fase 1: Setup (infraestructura compartida)

**Propósito**: confirmar que la rama parte de un estado sano, que la base tiene los nombres de restricciones que usa la migración y que los documentos de diseño dicen lo mismo que esta lista. v6 no suma dependencias (plan, Technical Context).

- [X] T001 Comprobar el punto de partida en la rama `006-mi-perfil`, antes de cambiar nada: `npm run lint`, `npm run type-check` y `npm test` en `client/` (Node 22) y en `server/` (Node 24, con Docker corriendo). Si algo falla antes de empezar, se avisa al dueño y no se arregla dentro de esta lista sin que lo decida.
- [X] T002 [P] Comprobar en la base de tests (`server/test.docker-compose.yml`, puerto 5433) y en la de desarrollo (`dev.docker-compose.yml`), con `psql`, los nombres que usan la migración `0005` y `ACCOUNT_EMAIL_KEY` ([data-model.md](./data-model.md#migración-0005)):
  - `SELECT conname FROM pg_constraint WHERE conrelid = 'email_sends'::regclass AND contype = 'c';` incluye `email_sends_kind_check`;
  - lo mismo con `activity_log` incluye `activity_log_event_check`;
  - con `accounts` y `contype = 'u'`, `accounts_email_key`.

  Si algún nombre es otro, se avisa al dueño antes de seguir: cambian la migración y la constante.
- [X] T003 [P] Pasar a los documentos de diseño los ajustes de esta lista y los de `/speckit-analyze`, con las aclaraciones del 2026-12-05 que ya están en spec.md (las dos "durante `/speckit-analyze`"):
  - [research.md](./research.md): R3 (`EMAIL_SEND_LIMIT_SQL` y el tipo de envío como parámetro), R5 (el orden de los errores de "Contraseña nueva": primero `passwordUnchanged`, después las reglas de RN2 de v2; y la sesión de este pedido), R12 (`useId()` en `Avatar`) y R13 (cuándo desaparece el aviso anterior en CL30: el client no distingue el SMTP caído de la falta de conexión, así que después de "No se pudo guardar…" "Cambiar email" pide otra vez "Mi perfil");
  - [data-model.md](./data-model.md): `EmailChangeDAO.request` y `cancelAfterFailure` (alias `x`, `EMAIL_SEND_LIMIT_SQL` y `EMAIL_CHANGE_KIND` como parámetro, `$8` y `$7`), "Cambios en sentencias que ya existían" (`EmailSendDAO.reserve`), el paso 1 de `PUT /api/me/password` (`validateCurrentPassword`; si las dos tienen valor y son iguales en NFC, `passwordUnchanged`; si no, `validateNewPassword`) y la tabla de los helpers del client;
  - [contracts/api.md](./contracts/api.md): `ProfileQuery` (sin propiedades, con `additionalProperties: false`) en los esquemas de `GET /api/me/profile` y en "Capas del server";
  - [contracts/ui.md](./contracts/ui.md): `Avatar` y la fila de sin conexión o `5xx` de "Cambiar email".

---

## Fase 2: Foundational (requisitos que bloquean todo)

**Propósito**: la base (fase 1 del plan: migración, constantes, tipos, textos, variables de CSS y `Avatar`) y la API con sus tests (fase 2 del plan: el contador y el límite compartidos, los cuatro endpoints, la recuperación, la limpieza y la prueba de carga).

**⚠️ CRITICAL**: ninguna historia puede empezar hasta terminar esta fase.

### Server: base

- [X] T004 [P] Test de la migración en `server/__tests__/migrations/migrate.test.ts`, que tiene que fallar antes de T005. Sobre una base con datos de v5 (una cuenta confirmada con un vehículo y services, filas de `email_sends` de `confirm` y `reset`, y entradas de `activity_log`), después de migrar:
  - `email_changes` tiene `account_id uuid` como clave, que referencia a `accounts (id)` con `ON DELETE CASCADE`; `email text NOT NULL` con `CHECK (char_length(email) <= 254)`; `token_hash bytea NOT NULL UNIQUE` con `CHECK (octet_length(token_hash) = 32)`; y `expires_at timestamptz NOT NULL`. Existe `email_changes_expires_at_idx` sobre `expires_at`;
  - eliminar la cuenta borra su fila de `email_changes` (CL6), y una segunda fila con la misma `account_id` falla con `23505`;
  - `email_sends.kind` acepta `email_change`, sigue aceptando `confirm` y `reset`, y rechaza otro valor; las filas de antes siguen iguales;
  - `activity_log` tiene `new_email text`; acepta `email_change_requested`, `email_changed` y `password_changed`; `activity_log_new_email_check` exige `new_email` en `email_change_requested` y `email_changed` y lo rechaza en cualquier otro evento; las entradas de antes siguen válidas, con `new_email` `NULL`;
  - la tabla de migraciones registra `0005_mi_perfil.sql`, y volver a correr el runner no falla ni la aplica dos veces;
  - ninguna columna ni restricción de `accounts`, `vehicles` ni `services` cambia, y `vehicle_count` sigue igual.
- [X] T005 Migración `server/migrations/0005_mi_perfil.sql` con las sentencias de [data-model.md](./data-model.md#migración-0005), sin comentarios y sin tocar `accounts`, `vehicles` ni `services` (depende de T002 y T004).
- [X] T006 [P] Constantes del server ([data-model.md](./data-model.md#constantes), [contracts/api.md](./contracts/api.md#emails)):
  - `server/src/constants/vars.constant.ts`: `EMAIL_CHANGE_KIND = "email_change"` y `ACCOUNT_EMAIL_KEY = "accounts_email_key"`;
  - `server/src/constants/codes.constant.ts`: `FIELD_CODES` suma `emailUnchanged` y `passwordUnchanged`;
  - `server/src/constants/emails.constant.ts`: `EMAIL_CHANGE_LINK_PATH = "/#/confirmar-nuevo-email/"` y `EMAIL_CHANGE_EMAIL` con el asunto "Confirmá tu nuevo email de Guantera" y el texto "Hola. Tocá este enlace para confirmar tu nuevo email de Guantera:\n\n[enlace]\n\nEl enlace sirve una sola vez y vence en 24 horas. Si no pediste este cambio, ignorá este email.", copiados tal cual de la spec.
- [X] T007 [P] Tipos en `server/src/types/app.ts` ([contracts/api.md](./contracts/api.md#objetos)):
  - `Profile` con `email: string` y `pendingEmail: string | null`, y `PendingEmail` con `pendingEmail: string`;
  - `EmailKind` suma `"email_change"`;
  - `ActivityEvent` suma `"email_change_requested"`, `"email_changed"` y `"password_changed"`;
  - `FieldErrors` pasa a `Partial<Record<"email" | "password" | "newPassword", FieldCode>>`.
- [X] T008 [P] Test de `MailService.sendEmailChangeEmail` en `server/__tests__/services/mail.service.test.ts`, que tiene que fallar antes de T009: manda a `ana.perez@mail.com` y a nadie más, desde `MAIL_FROM`, con el asunto "Confirmá tu nuevo email de Guantera" y el texto de la spec, con el enlace `APP_URL` + `/#/confirmar-nuevo-email/` + token solo en su renglón, con un renglón vacío antes y otro después, sin ningún signo pegado.
- [X] T009 `MailService.sendEmailChangeEmail(to, token)` en `server/src/services/mail.service.ts`, con `sendWithLink`, `EMAIL_CHANGE_LINK_PATH` y `EMAIL_CHANGE_EMAIL` (depende de T006 y T008).
- [X] T010 El contador y el límite compartidos (research R3; data-model.md, "Cambios en sentencias que ya existían"), con los tests de v2 a v5 como red: tienen que seguir pasando sin cambios.
  - `server/src/daos/login_guard.dao.ts`: `reserveForDeletion` pasa a llamarse `reserveForAccount` (y `DeletionReservation`, `AccountReservation`), sin cambiar su sentencia; `server/src/services/account.service.ts` (`deleteAccount`) la usa con el nombre nuevo.
  - `server/src/constants/vars.constant.ts`: `EMAIL_SEND_LIMIT_SQL`, el texto `ON CONFLICT (email_key, kind) DO UPDATE SET sent_at = array_append(ARRAY(SELECT x FROM unnest(e.sent_at) x WHERE x > now() - interval '60 minutes'), now()) WHERE NOT EXISTS (SELECT 1 FROM unnest(e.sent_at) x WHERE x > now() - interval '1 minute') AND (SELECT count(*) FROM unnest(e.sent_at) x WHERE x > now() - interval '60 minutes') < 5`. Es un dato fijo que se interpola en el SQL, nunca un valor del dueño.
  - `server/src/daos/email_send.dao.ts`: `reserve` usa `EMAIL_SEND_LIMIT_SQL` en lugar de su copia.
  - `server/__tests__/routes/account.route.test.ts`, `password_reset.route.test.ts` y `account_deletion.route.test.ts` pasan sin cambios.

### Server: `GET /api/me/profile`

- [X] T011 [P] Tests en `server/__tests__/routes/profile.route.test.ts` ([contracts/api.md](./contracts/api.md#get-apimeprofile---mi-perfil-fr-004-fr-005-fr-013-rn4--nuevo)), que tienen que fallar antes de T013:
  - sin cambio pendiente: `200 { "email": "ana@mail.com", "pendingEmail": null }`;
  - con una fila en `email_changes` (sembrada con `runSql`, con `expires_at` de mañana): `pendingEmail` es el email de la fila;
  - con `expires_at` en el pasado: `pendingEmail` `null` (CL4, CL23);
  - con el email de la cuenta cambiado en la base (otro dispositivo), `email` es el nuevo (RN7);
  - el cambio pendiente de otra cuenta no aparece (aislamiento);
  - la respuesta tiene exactamente las claves `email` y `pendingEmail`, renueva la cookie (`Set-Cookie`) como `GET /api/me`, y lleva `Cache-Control: no-store`;
  - `401 noSession` sin cookie, `401 sessionClosed` con la sesión borrada y `400 invalidPayload` con cualquier parámetro (`?pagina=1`);
  - S + 1 sentencias (2), con 0 vehículos y con 20 vehículos de 100 services (`seedVehicles`, `seedServices`).
- [X] T012 [P] Esquemas en `server/src/schemas/profile.schema.ts` ([contracts/api.md](./contracts/api.md), "Capas del server"), con `additionalProperties: false` en todos:
  - `ProfileQuery`: objeto sin propiedades, como `MeQuery` de `server/src/schemas/me.schema.ts`;
  - `ProfileSchema`: `email` texto y `pendingEmail` texto o `null`;
  - `EmailChangeBody`: igual a `CredentialsBody` (`email` y `password`, texto de hasta 1024);
  - `PendingEmailResponse`: `pendingEmail` texto;
  - `PasswordChangeBody`: `password` y `newPassword`, texto de hasta 1024.
- [X] T013 `GET /api/me/profile` en las cuatro capas (depende de T005, T007, T011 y T012):
  - `server/src/routes/profile.route.ts` (nuevo): `app.get("/me/profile")` con `onRequest: [app.requireSession]`, `querystring: ProfileQuery` y `response: { [SUCCESS_STATUS.ok]: ProfileSchema }`;
  - `server/src/controllers/profile.controller.ts` (nuevo): `ProfileController.getProfile`, que renueva la cookie como `MeController` y responde `200`;
  - `server/src/services/profile.service.ts` (nuevo): `ProfileService.getProfile(account)` devuelve `{ email: account.email, pendingEmail }`;
  - `server/src/daos/email_change.dao.ts` (nuevo): `EmailChangeDAO.findPending(accountId, executor)` con `SELECT email FROM email_changes WHERE account_id = $1 AND expires_at >= now()`;
  - `server/src/app.ts`: registra `profileRoutes` con `prefix: "/api"`.

### Server: `PUT /api/me/password`

- [X] T014 [P] Tests en `server/__tests__/routes/password_change.route.test.ts` ([contracts/api.md](./contracts/api.md#put-apimepassword---cambiar-la-contraseña-fr-007-fr-012-fr-014-rn5-rn7--nuevo)), que tienen que fallar antes de T016:
  - **`204`** sin cuerpo y sin `Set-Cookie`, con `{ password: "auto1234", newPassword: "moto5678" }` (CA20):
    - `POST /api/sessions` entra con "moto5678" y no con "auto1234";
    - la cookie de este pedido sigue sirviendo (`GET /api/me` responde `200`), y la de otra sesión de la misma cuenta da `401 sessionClosed`;
    - un enlace de recuperación pedido antes da `410` en `POST /api/password-resets/checks` (CA24);
    - un cambio de email pendiente se borra de `email_changes` (CL5);
    - `login_guards` ya no tiene la fila del email de la cuenta;
    - `activity_log` tiene `password_changed` con el email de la cuenta, la IP y `new_email` `NULL`, y ninguna entrada tiene "auto1234", "moto5678" ni un hash;
    - no se manda ningún email (`sendSpy` sin llamar).
  - **`400 invalidFields`**, sin sumar un intento (`login_guards` igual) y con S sentencias:
    - `password` vacía → `password: passwordRequired`;
    - `newPassword` vacía → `newPassword: passwordRequired`; "moto567" → `passwordTooShort` (CA22); 65 grafemas → `passwordTooLong`;
    - `newPassword` igual a `password`, también una en NFC y la otra en NFD → `newPassword: passwordUnchanged` (CA21, CL18); también si es corta ("moto567" en los dos) o de 65 grafemas (aclaración del 2026-12-05);
    - los dos campos con error a la vez vuelven juntos.
  - **`403 wrongPassword`** con la actual incorrecta: suma un intento y registra `login_failed`; el quinto registra `login_locked`; el sexto, con la contraseña correcta, responde `429 tooManyAttempts` y no cambia nada (CL11).
  - **Contador compartido** (CA23): 3 fallos en `POST /api/sessions` y 2 en este endpoint bloquean la cuenta: el siguiente pedido, aquí o al iniciar sesión, responde `429` aunque la contraseña sea correcta. Una contraseña actual correcta vuelve el contador a 0.
  - **El resto**: `400 invalidPayload` con una propiedad de más, un valor que no es texto o más de 1024 caracteres; `415` sin JSON; `403 forbiddenOrigin` sin `Origin`; `401 noSession` y `401 sessionClosed`.
  - **Sentencias**: S + 2 con `204` y con `403`; S + 1 con la cuenta bloqueada; S con campos inválidos.
- [X] T015 [P] Test de CL28 en `server/__tests__/routes/concurrency.route.test.ts` (research R5): dos `PUT /api/me/password` de dos sesiones de la misma cuenta, en paralelo con `Promise.all` (dos conexiones del pool), con contraseñas nuevas distintas. Uno responde `204` y el otro `401 sessionClosed`; la contraseña que queda es la del `204`; solo sigue abierta su sesión; hay un solo `password_changed`. Tiene que fallar antes de T016.
- [X] T016 `PUT /api/me/password` en las cuatro capas ([data-model.md](./data-model.md#cambiar-la-contraseña--put-apimepassword); depende de T007, T010, T012, T014 y T015):
  - `server/src/routes/profile.route.ts`: `app.put("/me/password")` con `onRequest: [app.requireSession]` y `body: PasswordChangeBody`;
  - `ProfileController.changePassword`: `204` sin cuerpo y sin tocar la cookie;
  - `ProfileService.changePassword(account, sessionToken, rawPassword, rawNewPassword, ip)`, en el orden de data-model.md:
    1. `passwordHelper.validateCurrentPassword`; si las dos tienen valor y son iguales (NFC), `passwordUnchanged` en `newPassword`; si no, `validateNewPassword`; con errores, `invalidFields` con los dos campos;
    2. `LoginGuardDAO.reserveForAccount` con la clave del email de la sesión: sin reserva, `tooManyAttempts`; sin hash, `sessionClosed`;
    3. `PasswordService.verify`; incorrecta: `login_failed` o `login_locked` (con `MAX_FAILED_ATTEMPTS`, como `deleteAccount`) y `wrongPassword`;
    4. `PasswordService.hash(newPassword)` y `AccountDAO.changePassword`; si no escribió, `sessionClosed` (CL28);
  - `server/src/daos/account.dao.ts`: `AccountDAO.changePassword({ accountId, passwordHash, verifiedHash, sessionHash, emailKey, ip }, executor)` con el SQL de [data-model.md](./data-model.md#accountdaochangepassword); `sessionHash` es `tokenHelper.hashToken(request.sessionToken)`.

### Server: `POST /api/me/email-changes`

- [X] T017 [P] Tests de pedir el cambio en `server/__tests__/routes/email_change.route.test.ts` (`describe` "pedir el cambio"; [contracts/api.md](./contracts/api.md#post-apimeemail-changes---pedir-el-cambio-de-email-fr-006-fr-014-rn4-rn12-de-v2--nuevo)), que tienen que fallar antes de T018:
  - **`202`** con `{ email: " Ana.Perez@Mail.com ", password: "auto1234" }` (CA14, CL1):
    - la respuesta es `{ "pendingEmail": "ana.perez@mail.com" }`;
    - `sendSpy` mandó un solo email, a `ana.perez@mail.com`, con el enlace de un token de 43 caracteres;
    - `email_changes` tiene una fila de la cuenta con `ana.perez@mail.com`, el SHA-256 del token y `expires_at` a 24 horas;
    - la cuenta sigue con `ana@mail.com`: `POST /api/sessions` entra con él;
    - `activity_log` tiene `email_change_requested` con `email` `ana@mail.com`, `new_email` `ana.perez@mail.com` y la IP.
  - **Otro pedido** a otro email reemplaza la fila: una sola fila, con el email y el token nuevos (CL2).
  - **`400 invalidFields`**, sin sumar un intento, sin mandar nada y con S sentencias: `email` vacío → `emailRequired`; "ana@" → `emailInvalid`; " ANA@mail.com " en la cuenta `ana@mail.com` → `emailUnchanged` (CL1); `password` vacía → `passwordRequired`; los dos a la vez.
  - **`429 tooManyAttempts`** con la cuenta bloqueada, aunque la contraseña sea correcta; no manda nada (CL11).
  - **`403 wrongPassword`**: suma un intento, registra `login_failed` (o `login_locked` en el quinto) y no manda nada (CA17). Con la contraseña incorrecta y el email de otra cuenta confirmada, también `403`, nunca `409` (RN4).
  - **`409 emailTaken`** con `beto@mail.com`, confirmada (CA16): no manda nada y el pedido anterior, si había, sigue igual. Con el email de una cuenta sin confirmar responde `202` (CL12).
  - **`429 emailRateLimited`** (CL17):
    - un segundo pedido al mismo email antes del minuto: no manda nada, y la fila de antes sigue con su token;
    - con 5 envíos de `email_change` en la última hora (sembrados en `email_sends`, como en `account.route.test.ts`): `429`;
    - los envíos de `confirm` y `reset` a ese email no cuentan.
  - **`503 emailUnavailable`** con `sendSpy.mockRejectedValueOnce(new Error("smtp"))` (CL30):
    - `email_changes` no tiene ninguna fila de la cuenta, tampoco si había un pedido anterior;
    - la reserva se devolvió: pedirlo otra vez enseguida responde `202`, no `429`;
    - `activity_log` tiene `email_failed` con el email nuevo.
  - **Contador**: la contraseña correcta deja `login_guards` sin la fila del email de la cuenta, también cuando después responde `409`, `429 emailRateLimited` o `503`.
  - **El resto**: `400 invalidPayload`, `415`, `403 forbiddenOrigin`, `401 noSession` y `401 sessionClosed`, como en T014.
  - **Sentencias**: S + 2 con `202`, `403`, `409` y `429 emailRateLimited`; S + 3 con `503`; S + 1 con la cuenta bloqueada; S con campos inválidos.
- [X] T018 `POST /api/me/email-changes` en las cuatro capas ([data-model.md](./data-model.md#pedir-el-cambio--post-apimeemail-changes); depende de T006, T007, T009, T010, T012, T013 y T017):
  - `server/src/routes/profile.route.ts`: `app.post("/me/email-changes")` con `onRequest: [app.requireSession]`, `body: EmailChangeBody` y `response: { [SUCCESS_STATUS.accepted]: PendingEmailResponse }`;
  - `ProfileController.requestEmailChange`: `202` con `{ pendingEmail }`;
  - `ProfileService.requestEmailChange(account, rawEmail, rawPassword, ip)`, en el orden de data-model.md:
    1. `emailHelper.validateEmail`, y si es válido y es el email de la sesión, `emailUnchanged`; `passwordHelper.validateCurrentPassword`; con errores, `invalidFields` con los dos campos;
    2. `reserveForAccount`: sin reserva, `tooManyAttempts`; sin hash, `sessionClosed`;
    3. `PasswordService.verify`; incorrecta: `login_failed` o `login_locked` y `wrongPassword`;
    4. `tokenHelper.createToken()` y `EmailChangeDAO.request`: `taken` → `emailTaken`; sin `reservedAt` → `emailRateLimited`; un `23503` (`dbErrorHelper.isForeignKeyViolation`) → `sessionClosed`;
    5. `MailService.sendEmailChangeEmail`; si falla, `EmailChangeDAO.cancelAfterFailure` y `emailUnavailable`;
  - `server/src/daos/email_change.dao.ts`: `request` con el SQL de [data-model.md](./data-model.md#emailchangedaorequest), que interpola `EMAIL_SEND_LIMIT_SQL`, recibe `EMAIL_CHANGE_KIND` como `$8` (como `EmailSendDAO.reserve` recibe `kind`) y devuelve `{ taken, reservedAt }`; `cancelAfterFailure` con el SQL de [data-model.md](./data-model.md#emailchangedaocancelafterfailure), con `EMAIL_CHANGE_KIND` como `$7`.

### Server: `POST /api/email-changes/confirmations`

- [X] T019 Tests de abrir el enlace en `server/__tests__/routes/email_change.route.test.ts` (`describe` "abrir el enlace"; [contracts/api.md](./contracts/api.md#post-apiemail-changesconfirmations---abrir-el-enlace-fr-011-rn4-rn6-rn7--nuevo)), con el token del texto que mandó `sendSpy` (depende de T017, mismo archivo). Tienen que fallar antes de T021:
  - **`200 { "email": "ana.perez@mail.com" }`**, sin cookie y sin `Set-Cookie` (CL3, CA15):
    - `accounts.email` es el nuevo; `POST /api/sessions` entra con él y no con `ana@mail.com`;
    - los vehículos y los services son los mismos;
    - la sesión de la cuenta sigue abierta y `GET /api/me` trae el email nuevo (RN7);
    - la fila de `email_changes` ya no está;
    - `activity_log` tiene `email_changed` con `email` `ana@mail.com`, `new_email` `ana.perez@mail.com` y la IP;
    - `ana@mail.com` queda libre: `POST /api/accounts` con él responde `201` (SC-005).
  - **`410 linkExpired`** (RN6): el mismo enlace por segunda vez (CL16); vencido (`expires_at` en el pasado); el primero de dos pedidos (CL2, CA18); después de cambiar la contraseña (CL5) y de crear una con la recuperación (CL13); de una cuenta eliminada (CL6); un token que no existe.
  - **`400 invalidPayload`** con un token que no tiene la forma de 43 caracteres base64url.
  - **`409 emailTaken`** si `ana.perez@mail.com` pasó a ser de una cuenta confirmada después del pedido: la cuenta sigue con `ana@mail.com` y la fila de `email_changes` se borró (RN6).
  - **Cuenta sin confirmar** con `ana.perez@mail.com` (CL12): se borra, y su enlace de confirmación da `410` en `POST /api/accounts/confirmations`.
  - **Recuperación pendiente** de `ana@mail.com` (CL14): después de confirmar, `POST /api/password-resets/checks` con ese enlace da `410`.
  - **Sentencias**: 1.
- [X] T020 Test de CA19 en `server/__tests__/routes/concurrency.route.test.ts` (research R4; depende de T015, mismo archivo), que tiene que fallar antes de T021:
  - Beto y Carla piden cambiar a `nuevo@mail.com` y abren sus enlaces en paralelo: uno responde `200` y el otro `409 emailTaken`; `nuevo@mail.com` es de una sola cuenta; la fila de `email_changes` de la otra se borró; hay un solo `email_changed`.
  - Para forzar el `23505`: una transacción aparte cambia el email de una tercera cuenta a `nuevo@mail.com` sin hacer `COMMIT`; la confirmación de Carla espera; después del `COMMIT`, Carla recibe `409 emailTaken` y su fila de `email_changes` ya no está.
- [X] T021 `POST /api/email-changes/confirmations` en las cuatro capas ([data-model.md](./data-model.md#confirmar-el-cambio--post-apiemail-changesconfirmations); depende de T018, T019 y T020):
  - `server/src/routes/profile.route.ts`: `app.post("/email-changes/confirmations")`, sin sesión, con `body: TokenBody` y `response: { [SUCCESS_STATUS.ok]: EmailResponse }` de `server/src/schemas/account.schema.ts`;
  - `ProfileController.confirmEmailChange`: `200` con `{ email }`, sin tocar la cookie;
  - `ProfileService.confirmEmailChange(token, ip)`: `tokenHelper.hashToken` y `EmailChangeDAO.confirm`; sin fila, `linkExpired`; `taken`, `emailTaken`; un `23505` sobre `ACCOUNT_EMAIL_KEY` (`dbErrorHelper.isUniqueViolation`) → `EmailChangeDAO.cancelByToken` y `emailTaken`;
  - `server/src/daos/email_change.dao.ts`: `confirm` con el SQL de data-model.md, que devuelve `{ email, taken }` o `null`, y `cancelByToken` (`DELETE FROM email_changes WHERE token_hash = $1`).

### Server: recuperación, eliminación y limpieza

- [X] T022 [P] Tests de R6 en `server/__tests__/routes/password_reset.route.test.ts`, que tienen que fallar antes de T025:
  - con un cambio de email pendiente, crear una contraseña con el enlace de recuperación (`POST /api/password-resets`) borra la fila de `email_changes`, y su enlace da `410` (CL13); siguen siendo 2 sentencias;
  - pedir un enlace de recuperación (`POST /api/password-resets/emails`) no toca el cambio pendiente, y pedir un cambio de email no anula el enlace de recuperación (aclaración del 2026-12-05).
- [X] T023 [P] Tests de la limpieza en `server/__tests__/services/cleanup.service.test.ts`, que tienen que fallar antes de T025: borra las filas de `email_changes` con `expires_at` en el pasado y deja las que no vencieron (research R8); sigue siendo una sola sentencia de borrado.
- [X] T024 [P] Tests de verificación en `server/__tests__/routes/account_deletion.route.test.ts` (ver "Decisiones de esta lista"):
  - eliminar la cuenta con un cambio pendiente borra su fila de `email_changes`, y su enlace da `410` (CL6);
  - el contador es el mismo de las ventanas: 4 fallos en "Eliminar tu cuenta" y 1 en `PUT /api/me/password` bloquean la cuenta, y `POST /api/me/deletion` responde `429` con la contraseña correcta.
- [X] T025 Las sentencias que ya existían ([data-model.md](./data-model.md#cambios-en-sentencias-que-ya-existían); depende de T005, T022 y T023):
  - `server/src/daos/account.dao.ts`: `applyPasswordReset` suma `c AS (DELETE FROM email_changes WHERE account_id IN (SELECT id FROM a))`;
  - `server/src/daos/cleanup.dao.ts`: `deleteExpired` suma `c AS (DELETE FROM email_changes WHERE expires_at < now())`.

### Server: prueba de carga

- [X] T026 [P] `server/load/load-test.js` ([research R15](./research.md#r15-rendimiento-y-prueba-de-carga-rn8-ca27-sc-001-sc-002); [contracts/api.md](./contracts/api.md#prueba-de-1000-dueños)), con la misma forma de etiquetas, umbrales y chequeos que ya usa el script:
  - **acciones nuevas**, al final de cada vuelta, cada una con su `Trend` y su umbral `p(95)<1000`: `profile` (`GET /api/me/profile`), `emailChange` (`POST /api/me/email-changes` a `cambio-NNNN@guantera.test`, con NNNN el número del dueño) y `passwordChange` (`PUT /api/me/password`), con `Origin` y `Content-Type: application/json`;
  - **dos contraseñas**: `LOAD_PASSWORD` y `LOAD_PASSWORD` con `-2` al final; la de cada vuelta sale de su número (`__ITER`), así `login` usa la que dejó la vuelta anterior y `passwordChange` pasa a la otra;
  - **chequeos**: `profile` trae el email del dueño y `pendingEmail` es `null` o su buzón; `emailChange` responde `202` con su buzón; `passwordChange` responde `204`;
  - `server/load/seed.ts` no cambia: vuelve a crear las cuentas con `LOAD_PASSWORD`.

### Client: base

- [X] T027 [P] Textos y tipos del client ([contracts/ui.md](./contracts/ui.md#textos)):
  1. Primero `client/__tests__/constants/texts.test.ts`, que tiene que fallar: `texts.emailChangePending("ana.perez@mail.com")` es "Te enviamos un enlace a ana.perez@mail.com para confirmar el cambio."; `texts.emailChangedText("ana.perez@mail.com")` es "Desde ahora entrás con ana.perez@mail.com."; `texts.emailUnchanged` es "Ese ya es tu email."; `texts.passwordUnchanged` es "La contraseña nueva tiene que ser distinta de la actual."; `texts.passwordChanged` es "Contraseña actualizada.".
  2. Después `client/src/constants/texts.ts`, con las 19 claves de "Se agregan" copiadas tal cual (`accountMenu`, `myProfile`, `profileTitle`, `emailCardTitle`, `passwordCardTitle`, `changeEmail`, `changePassword`, `newEmailLabel`, `currentPasswordLabel`, `emailUnchanged`, `passwordUnchanged`, `passwordChanged`, `emailChangedTitle`, `emailChangeLinkExpired`, `emailChangeFailedTitle`, `emailChangeFailedText`, `continue`, `emailChangePending(email)` y `emailChangedText(email)`).
  3. Y los tipos: `client/src/types/app.ts` suma `Profile` (`email`, `pendingEmail: string | null`), `EmailChangeErrors` (`Partial<Record<"email" | "password", FieldErrorKey>>`) y `PasswordChangeErrors` (`Partial<Record<"password" | "newPassword", FieldErrorKey>>`); `FieldErrorKey` suma `emailUnchanged` y `passwordUnchanged`; `ToastKey` suma `passwordChanged`. `client/src/types/api.ts`: `ApiErrorBody.fields` suma la clave `newPassword`.
- [X] T028 [P] Variables nuevas en `client/src/styles/global.css` ([contracts/ui.md](./contracts/ui.md#sistema-visual)), junto a las demás distancias por uso y sin cambiar en los cortes: `--avatar-size-header: 2.5rem`, `--avatar-size-profile: 6rem`, `--account-button-padding: var(--space-1)`, `--account-menu-width: 15rem`, `--account-menu-offset: var(--space-1)`, `--account-menu-shadow: 0 0.5rem 1.5rem rgb(17 20 24 / 12%)` y `--profile-identity-gap: var(--space-3)`.
- [X] T029 [P] Foto genérica `Avatar` ([contracts/ui.md](./contracts/ui.md#avatar-nuevo); research R12):
  1. Primero `client/__tests__/components/Avatar.test.tsx`, que tiene que fallar: dibuja un `<svg aria-hidden="true" focusable="false">` sin texto ni `<title>`; lleva la clase de su tamaño (`avatar--header` o `avatar--profile`); dos `Avatar` en la misma pantalla no repiten ningún `id`; jest-axe con los dos tamaños, también juntos.
  2. Después `client/src/components/Avatar/Avatar.tsx` y `Avatar.css`, y `AvatarProps` (`size: "header" | "profile"`) en `client/src/types/props.ts`: un círculo relleno y la silueta de cabeza y hombros, recortada por el círculo con un `clipPath` cuyo `id` sale de `useId()`; los colores con `fill: var(--color-line)` y `fill: var(--color-ink-muted)` en `Avatar.css`; el tamaño con `--avatar-size-header` o `--avatar-size-profile`. Ningún color ni medida suelta en el `.tsx` ni en el `.css`.

**Checkpoint**: la API nueva responde y está probada; los dos paquetes pasan lint, type-check y tests; la app de v5 sigue funcionando en el navegador.

---

## Fase 3: Client base (también bloquea a las historias)

**Propósito**: lo que comparten las pantallas nuevas (fase 3 del plan): el servicio, el estado del provider, los dos helpers, el esqueleto de "Mi perfil", `AuthCard` sin título y el paso del historial que llega tarde.

- [X] T030 [P] `AccountService` ([contracts/api.md](./contracts/api.md)):
  1. Primero `client/__tests__/services/accountService.test.ts`, que tiene que fallar: `getProfile()` llama a `ApiService.request("GET", "/me/profile")`; `requestEmailChange("ana.perez@mail.com", "auto1234")` a `ApiService.request("POST", "/me/email-changes", { email, password })`; `confirmEmailChange(token)` a `ApiService.request("POST", "/email-changes/confirmations", { token })`; `changePassword("auto1234", "moto5678")` a `ApiService.request("PUT", "/me/password", { password, newPassword })`.
  2. Después `client/src/services/accountService.ts`, con las cuatro funciones y la respuesta `{ pendingEmail: string }` en una interfaz local, como `EmailResponse`.
- [X] T031 [P] Helpers de validación ([data-model.md](./data-model.md#ventanas); research R13), con los mismos casos que el server (T014 y T017):
  1. Primero `client/__tests__/helpers/validateEmailChange.test.ts` y `client/__tests__/helpers/validatePasswordChange.test.ts`, que tienen que fallar:
     - `validateEmailChange(email, password, "ana@mail.com")`: `""` → `email: emailRequired`; "ana@" → `emailInvalid`; " ANA@mail.com " → `emailUnchanged` (CL1); contraseña vacía → `password: passwordRequired`; los dos errores juntos; " Ana.Perez@Mail.com " con "auto1234" → `{ ok: true, value: { email: "ana.perez@mail.com", password: "auto1234" } }`;
     - `validatePasswordChange(password, newPassword)`: actual vacía → `password: passwordRequired`; nueva vacía → `passwordRequired`; "moto567" → `passwordTooShort`; 65 grafemas → `passwordTooLong`; igual a la actual, también NFC contra NFD → `passwordUnchanged`; corta e igual → `passwordUnchanged`; válidas → `{ ok: true, value }` en NFC.
  2. Después `client/src/helpers/validateEmailChange.ts` y `client/src/helpers/validatePasswordChange.ts`, con `validateEmail` y `validatePassword` de v2, y el resultado `{ ok: true, value } | { ok: false, errors }` con `EmailChangeErrors` o `PasswordChangeErrors`, como `validateServiceRecordForm`.
- [X] T032 [P] `ProfileSkeleton` ([contracts/ui.md](./contracts/ui.md#profileskeleton-nuevo)):
  1. Primero `client/__tests__/components/ProfileSkeleton.test.tsx`, que tiene que fallar: un `role="status"` con "Cargando…" escondido, como `SkeletonList`; un círculo, una barra y dos tarjetas grises con `aria-hidden`; jest-axe.
  2. Después `client/src/components/ProfileSkeleton/ProfileSkeleton.tsx` y `ProfileSkeleton.css`: el círculo de `--avatar-size-profile` con la barra al lado, con la disposición de la identidad de "Mi perfil", y dos tarjetas con la altura de "Email" y "Contraseña", con los colores y la animación de `SkeletonList`.
- [X] T033 [P] `AuthCard` sin título ([contracts/ui.md](./contracts/ui.md#cambian)):
  1. Primero, en `client/__tests__/components/AuthCard.test.tsx`, que tiene que fallar: sin `title`, `AuthCard` no dibuja su `<h1>` y sí `children`; con `title`, todo igual que antes.
  2. Después `AuthCardProps.title?: string | undefined` en `client/src/types/props.ts` y `client/src/components/AuthCard/AuthCard.tsx`, que dibuja el `<h1>` solo si llega `title`.
- [X] T034 [P] El paso del historial que llega tarde (research R11; [contracts/ui.md](./contracts/ui.md#cambian)):
  1. Primero, en `client/__tests__/hooks/useConfirmHistory.test.tsx`, que tienen que fallar: abrir y cerrar en el mismo `act`, antes de que el paso llegue a la dirección: cuando llega, se quita, no llama a `onBack` y el historial queda como antes de abrir; `release()` llamado mientras el paso está en camino espera a que llegue, lo quita y se resuelve. Los tests de v4 siguen pasando.
  2. Después `client/src/hooks/useConfirmHistory.tsx`: si el paso llega cuando `open` ya es falso, `navigate(-1)` en ese momento; `release()` espera al paso que está en camino.
- [X] T035 [P] Tests del estado de la cuenta en `client/__tests__/contexts/GuanteraProvider.test.tsx` (`describe` "profile"; [data-model.md](./data-model.md#guanteraprovider)), que tienen que fallar antes de T036:
  - `enterProfile()` pide `AccountService.getProfile` una vez, guarda `email` y `pendingEmail` y devuelve `{ ok: true }`;
  - cierra el vehículo abierto (`vehicle` a `null`), como `enterMyVehicles`;
  - con dos `enterProfile` seguidos (`deferred()`), la respuesta del primero, que llega después, no cambia nada y devuelve `{ ok: true }`;
  - `setPendingEmail("ana.perez@mail.com")` con un `enterProfile` en camino: la respuesta vieja no pisa el aviso;
  - sin conexión: `{ ok: false, reason: "network" }`, sin cambiar `email` ni `pendingEmail`;
  - `401 sessionClosed`: `endSession("sessionClosed")` y `{ ok: false, reason: "sessionClosed" }`;
  - `endSession` y `reload` vuelven `pendingEmail` a `null`;
  - con el email cambiado en el server, `email` pasa a ser el nuevo (escenario 9 de US4, CL15).
- [X] T036 Estado de la cuenta en el provider (research R9; depende de T030 y T035):
  - `client/src/types/contexts.ts`: `GuanteraContext` suma `pendingEmail: string | null`, `enterProfile: () => Promise<ListResult>` y `setPendingEmail: (email: string | null) => void`;
  - `client/src/contexts/GuanteraContext/GuanteraProvider.tsx`: `pendingEmail` en el estado; un número de pedido propio (`profileRequestRef`) que suben `enterProfile`, `setPendingEmail`, `endSession` y `reload`; `enterProfile` cierra el vehículo, pide la cuenta y guarda solo la respuesta más nueva; los errores pasan por `fail`, como las otras lecturas.

**Checkpoint**: los servicios, el provider, los helpers y los componentes nuevos pasan sus tests y jest-axe; ninguna pantalla los usa todavía.

---

## Fase 4: User Story 1 — Ir a la cuenta desde la foto (Priority: P1) 🎯 MVP

**Goal**: el encabezado muestra el botón de la cuenta, con la foto y la flecha, y el menú se abre y se cierra de todas las formas de RN3, con el historial como si no se hubiera abierto (fase 4 del plan; research R10 y R11). "Mi perfil" del menú lleva a `#/perfil`, con `ProfilePage` mínima (ver "Decisiones de esta lista").

**Independent Test**: en "Mis vehículos", en la pantalla de un vehículo y en "Mi perfil", abrir y cerrar el menú con el mouse, tocando, con el teclado y con el lector de pantalla, en el celular y en la computadora, y cerrar sesión desde el menú.

### Tests para User Story 1

> Se escriben primero y tienen que fallar antes de implementar.

- [X] T037 [P] [US1] Tests de `AccountMenu` en `client/__tests__/components/AccountMenu.test.tsx`, con `renderWithProvider`, `email` y un `onLogout` de prueba ([contracts/ui.md](./contracts/ui.md#accountmenu-nuevo)):
  - **cerrado**: el botón `#account-menu-button` tiene `aria-label="Menú de la cuenta"`, `aria-haspopup="menu"`, `aria-expanded="false"` y `aria-controls="account-menu-list"`; la foto y la flecha llevan `aria-hidden`; el panel tiene `hidden` e `inert`; jest-axe (CA1, CA6);
  - **abierto con un clic**: `aria-expanded="true"`; el panel sin `hidden` ni `inert`; el email en `#account-menu-email`; `role="menu"` con `aria-labelledby="account-menu-email"`; "Mi perfil" (`<a role="menuitem" href="#/perfil">`) y "Cerrar sesión" (`<button role="menuitem">`), los dos con `tabindex="-1"`; el foco en "Mi perfil"; jest-axe (CA2, RN3);
  - **teclado** (CA5): Enter y Espacio sobre el botón abren con el foco en "Mi perfil"; la flecha abajo pasa a "Cerrar sesión" y desde ahí vuelve a "Mi perfil"; la flecha arriba desde "Mi perfil" va a "Cerrar sesión"; Escape cierra y deja el foco en el botón; Tab y Mayúsculas+Tab cierran, dejan el foco en el botón y no cancelan la tecla (`defaultPrevented` falso);
  - **otro clic en el botón** cierra; pasar el mouse no abre (CA3);
  - **"Cerrar sesión"** cierra y llama a `onLogout` una vez (FR-003);
  - **un toque en un lugar vacío** cierra y no llama a nada; con el menú cerrado, un clic afuera no se frena (`defaultPrevented` falso);
  - **email de 60 caracteres**: el texto está entero en el DOM y el nombre del menú es el email completo (CA8).
- [X] T038 [P] [US1] Tests de `AppHeader` en `client/__tests__/components/AppHeader.test.tsx`: con sesión, el botón de la cuenta y ningún email ni "Cerrar sesión" a la vista (CA1); sin sesión, sin botón; dos toques en "Cerrar sesión" del menú llaman una vez a `AccountService.logout`; sin conexión, el menú se cierra, aparece "No se pudo guardar. Revisá tu conexión e intentá de nuevo." en el encabezado y la sesión sigue (CL27); jest-axe con el menú abierto y cerrado. Los tests de v5 del email y de "Cerrar sesión" sueltos se reemplazan por estos.
- [X] T039 [P] [US1] Tests del menú y el historial en `client/__tests__/router/GuanteraRouter.test.tsx` (`describe` "account menu", con `renderAppStrict`; research R11):
  - en una pantalla a la que se llegó desde otra, abrir el menú agrega un paso: Atrás lo cierra y sigue en la misma pantalla, y el Atrás siguiente sale como si el menú no se hubiera abierto (CA4, CL10);
  - abrir el menú en "Mis vehículos" no hace ningún pedido nuevo (`mockedAccounts` y `mockedService` sin llamadas después del toque) y no aparece "Cargando…" (CA26, FR-013);
  - cerrarlo con Escape, con el botón, con Tab, con un toque en un lugar vacío y con "Cerrar sesión" quita el paso: un solo Atrás sale de la pantalla;
  - **un solo toque afuera** (CL7, aclaración del 2026-12-05): con el menú abierto en "Mis vehículos", tocar la tarjeta de un vehículo cierra el menú y abre el vehículo, y un Atrás vuelve a "Mis vehículos"; en un vehículo, tocar "Guantera" lleva a "Mis vehículos", y un Atrás vuelve al vehículo; en la página 1 de "Mis vehículos", tocar "Siguiente" pasa a `?pagina=2` sin pasos de más; en un vehículo, tocar la búsqueda cierra el menú y deja el foco en el campo;
  - "Mi perfil" desde la página 2 de "Mis vehículos" lleva a `#/perfil`, y Atrás vuelve a `/?pagina=2` (RN3);
  - "Mi perfil" estando en `#/perfil`: el menú se cierra y no hay pasos de más (CL25);
  - abrir y cerrar enseguida no deja pasos de más;
  - "Cerrar sesión" del menú lleva a "Iniciá sesión" (FR-003).

### Implementación de User Story 1

- [X] T040 [US1] Lógica del menú (research R10 y R11; depende de T034):
  - `client/src/types/props.ts`: `AccountMenuProps` (`email: string`, `onLogout: () => void`); `client/src/types/hooks.ts`: `UseAccountMenu`;
  - `client/src/hooks/useAccountMenu.tsx`: `open`; `useConfirmHistory(open, close)`; abrir con el foco en "Mi perfil"; las flechas, Escape y Tab (cerrar con `flushSync`, foco al botón, sin `preventDefault`); "Mi perfil" en `#/perfil` cierra y llama a `release()` sin navegar; "Cerrar sesión" cierra, espera `release()` y llama a `onLogout`;
  - mientras el menú está abierto, un oyente de `click` en `document`, en la fase de captura: si el toque es fuera del panel y del botón, lo frena (`preventDefault` y `stopPropagation`), busca el control con `closest("a[href], button, label, input, select, textarea")`, cierra, espera `release()` y, si el control sigue en la pantalla (`isConnected`), le hace `click()`. En un lugar vacío, solo cierra. El oyente se quita al cerrarse.
- [X] T041 [US1] `client/src/components/AccountMenu/AccountMenu.tsx` y `AccountMenu.css` (contracts/ui.md, "AccountMenu"; depende de T029 y T040):
  - el HTML del contrato, con `Avatar size="header"` y `ChevronDown` de `lucide-react` con el mismo tamaño y grosor que la flecha de `ServiceRecordFilters`, en blanco; "Mi perfil" es `<Link to="/perfil" replace role="menuitem">`;
  - **botón**: `min-height: var(--control-height)`, relleno `--account-button-padding` a los costados y entre la foto y la flecha, `--radius-control`, sin fondo; `:hover` y `:active` con `--color-accent-strong` y la transición de `--duration`; nunca subrayado; con `aria-expanded="true"`, la foto con `box-shadow: 0 0 0 0.125rem var(--color-surface)`;
  - **panel**: `position: absolute`, `top: calc(100% + var(--account-menu-offset))`, `right: 0`, un `z-index` sobre el contenido; `width: min(var(--account-menu-width), calc(100vw - 2 * var(--space-3)))`; `--color-surface`, borde de 1 px `--color-line`, `--radius-card`, `--account-menu-shadow` y `overflow: hidden`;
  - **email**: `--font-size-sm`, `--color-ink-muted`, relleno `--space-3`, en un renglón con `text-overflow: ellipsis`, `white-space: nowrap`, `overflow: hidden` y `overflow-wrap: normal`;
  - **opciones**: `border-top` de 1 px `--color-line` en la lista; a todo el ancho, `min-height: var(--control-height)`, relleno `--space-3` a los costados, a la izquierda, `--color-ink`, 16 px y sin subrayado; `:hover` y `:focus` con `--color-secondary-hover` (desde T123, `:focus-visible` en lugar de `:focus`); `:focus-visible` con el anillo `--color-accent` por dentro (`outline-offset` negativo);
  - **transición** (CL29): `opacity` con `--duration`, `@starting-style { opacity: 0 }` para la entrada y `transition-behavior: allow-discrete` sobre `display` para la salida.
- [X] T042 [US1] Encabezado ([contracts/ui.md](./contracts/ui.md#cambian); depende de T041):
  - `client/src/components/AppHeader/AppHeader.tsx`: dentro de `.app-header__session`, `<AccountMenu email={email} onLogout={…} />` con el `handleLogout` de siempre, en lugar de `.app-header__email` y la `Action` "Cerrar sesión"; el `saveError` del encabezado sigue (CL27);
  - `client/src/components/AppHeader/AppHeader.css`: se borran `.app-header__email` (también la de `@media (min-width: 40em)`) y las reglas de `.app-header__session > .action`; `.app-header__session` queda como contenedor del botón, con `margin-inline-start: auto`, así con la letra al 200 % baja a una segunda fila, a la derecha (CL21).
- [X] T043 [US1] `ProfilePage` mínima y su ruta (ver "Decisiones de esta lista"):
  - `client/src/pages/ProfilePage/ProfilePage.tsx` y `ProfilePage.css`: `<main className="screen profile-page">` con `BackLink` ("← Mis vehículos" a `#/`) y `<h1 tabIndex={-1}>` "Mi perfil", que recibe el foco al montarse; `enterProfile()` una vez al montarse (con `active` en el efecto, como "Mis vehículos");
  - `client/src/router/GuanteraRouter.tsx`: `<Route path="/perfil" element={<ProfilePage />} />` dentro de `AccountRoute`.

**Checkpoint**: el menú funciona de todas las formas en las tres pantallas; T037–T039 en verde; "Mi perfil" muestra su título.

---

## Fase 5: User Story 2 — Ver la cuenta y eliminarla desde "Mi perfil" (Priority: P1)

**Goal**: "Mi perfil" completa, con sus tres estados, la identidad, las dos tarjetas y "Eliminar cuenta", que deja "Mis vehículos" y pasa a `#/perfil/eliminar-cuenta` (fase 5 del plan). Con la Fase 4, es el producto mínimo de v6.

**Independent Test**: entrar a "Mi perfil" desde el menú en el celular y en la computadora; actualizar, volver con "← Mis vehículos", comparar dos cuentas, eliminar una cuenta desde ahí y recorrer la pantalla a 320 px con la letra al 200 %.

### Tests para User Story 2

> Se escriben primero y tienen que fallar antes de implementar.

- [X] T044 [P] [US2] Tests de `ProfilePage` en `client/__tests__/pages/ProfilePage.test.tsx` ([contracts/ui.md](./contracts/ui.md#mi-perfil-profilepage-fr-004-fr-005-rn9)):
  - **cargando**: "← Mis vehículos", el título y `ProfileSkeleton` con "Cargando…", sin la foto ni las tarjetas (FR-013);
  - **lista**, en el orden de CA9: "← Mis vehículos"; el `<h1>` "Mi perfil"; la foto (`aria-hidden`) y el email en un `<p>`; la `<section>` "Email" con su `<h2>`, el email, la región `role="status"` vacía y `<a id="change-email" href="#/perfil/email">` "Cambiar email" con las clases `action action--secondary`; la `<section>` "Contraseña" con su `<h2>` y `<a id="change-password" href="#/perfil/contrasena">` "Cambiar contraseña"; al final, `<a id="delete-account" href="#/perfil/eliminar-cuenta">` "Eliminar cuenta" con `action action--dangerText`;
  - **con un cambio pendiente**: la región `role="status"` dice `texts.emailChangePending("ana.perez@mail.com")`;
  - **sin botón principal** (RN9) y sin ninguna opción para cambiar la foto (CA13): ningún `.action--primary`, `input` ni botón además de los enlaces;
  - **sin conexión**: `StateCard` con "No se pudo cargar.", "Revisá tu conexión." y Reintentar (`#profile-retry`), que vuelve a cargando y pide otra vez; con la conexión de vuelta, "Mi perfil" (escenario 10 de US2);
  - **foco**: el `<h1>` al montarse, salvo que se entre con una ventana abierta (`/perfil/eliminar-cuenta`);
  - `enterProfile()` una sola vez con `StrictMode`;
  - jest-axe en los tres estados y con el cambio pendiente.
- [X] T045 [P] [US2] Tests de "Mi perfil" en `client/__tests__/router/GuanteraRouter.test.tsx` (`describe` "Mi perfil", con `renderAppStrict`):
  - actualizar en `#/perfil`: mientras carga la sesión, el encabezado, "← Mis vehículos", el título y `ProfileSkeleton`; después, "Mi perfil" con el email (CA11);
  - "← Mis vehículos" lleva a la página 1 de "Mis vehículos" con un solo toque, también si se entró desde la página 2 (CA12), y "Mis vehículos" se pide otra vez al volver (`discardFreshList`);
  - `#/eliminar-cuenta` con la sesión iniciada lleva a "Mis vehículos" (CL24);
  - `#/perfil` sin sesión lleva a "Iniciá sesión", y al entrar, a "Mis vehículos" (CL26);
  - "Eliminar cuenta" abre la ventana sobre "Mi perfil" en `#/perfil/eliminar-cuenta`; "Cancelar", Escape y Atrás la cierran, vuelven a `#/perfil` y el foco vuelve a "Eliminar cuenta" (CA28); con la contraseña, lleva a "Iniciá sesión" con "Tu cuenta fue eliminada." (CA25);
  - actualizar con `#/perfil/eliminar-cuenta` vuelve a abrir la ventana sobre "Mi perfil", con el campo vacío;
  - sin conexión, elegir "Mi perfil" en el menú muestra "No se pudo cargar." con Reintentar (escenario 10).
- [X] T046 [P] [US2] Tests de `client/__tests__/pages/MyVehiclesPage.test.tsx`: no hay "Eliminar cuenta" ni `.my-vehicles-page__footer`, y lo último de la pantalla es la lista con su paginador (CA10, FR-009). Los tests de v5 que abrían "Eliminar tu cuenta" desde aquí se pasan a T045 o se borran.
- [X] T047 [P] [US2] Tests de `client/__tests__/pages/DeleteAccountPage.test.tsx` y `client/__tests__/router/AccountRoute.test.tsx`:
  - `DeleteAccountPage`: "Cancelar" y Escape vuelven a `/perfil` (`goBack("/perfil")`) y el foco vuelve a `#delete-account`; textos, campo, botones y mensajes iguales a v5 (FR-008);
  - `AccountRoute`: mientras carga la sesión en `/perfil` y en `/perfil/eliminar-cuenta`, dibuja el encabezado, `<main class="screen profile-page">` con "← Mis vehículos", el título y `ProfileSkeleton`; con la sesión iniciada en `/perfil`, llama a `discardFreshList`.

### Implementación de User Story 2

- [X] T048 [US2] `ProfilePage` completa (contracts/ui.md, "Mi perfil"; depende de T027, T029, T032, T036 y T043):
  - `client/src/pages/ProfilePage/ProfilePage.tsx`: estado `loading`, `error` o `ready` (`ListStatus` de `client/src/types/states.ts`, como `MyVehiclesPage`), con `enterProfile()` al montarse y en Reintentar (`StateCard` con `WifiOff` y `#profile-retry`, `variant="secondary"`, que pasa a `loading`); la identidad, las dos tarjetas (`<section aria-labelledby>`), la región `role="status"` del aviso, que siempre está, los tres `<Link>` con las clases de `Action` y `<Outlet key={pathname} />`; el foco en el `<h1>` salvo con una ventana abierta;
  - `client/src/pages/ProfilePage/ProfilePage.css`:
    - la columna de contenido con `--section-gap` entre los bloques;
    - **identidad**: `display: flex`, `flex-wrap: wrap`, `align-items: center` y `gap: var(--profile-identity-gap)`; el email con `flex: 0 1 max-content` y `min-width: 0` (CL22);
    - **tarjetas**: como `VehicleCard` (`--color-surface`, borde de 1 px `--color-line`, `--radius-card` y su relleno); `<h2>` con `--font-size-heading`; el email y el aviso a `--space-2`; el aviso con `--font-size-sm` y `--color-ink-muted`; el botón a `--space-3`;
    - **botones de las tarjetas**: en el celular a todo el ancho, con `--action-padding-inline: var(--full-width-action-padding-inline)` en la tarjeta; desde `@media (min-width: 40em)`, `width: auto` y a la izquierda (RN9);
    - **al final**: `.profile-page__footer` con la línea y las distancias de `.my-vehicles-page__footer` (`--footer-gap`).
- [X] T049 [US2] Rutas (depende de T048):
  - `client/src/router/GuanteraRouter.tsx`: `/perfil` con la ruta hija `eliminar-cuenta` (`DeleteAccountPage`); se borra `eliminar-cuenta` de las hijas de `/`, así `#/eliminar-cuenta` cae en `*` (CL24);
  - `client/src/router/AccountRoute.tsx`: mientras carga la sesión en `/perfil` o una de sus ventanas, `AppHeader` y `<main className="screen profile-page">` con `BackLink`, el `<h1>` "Mi perfil" y `ProfileSkeleton`; `discardFreshList` también en `/perfil` y sus ventanas.
- [X] T050 [US2] "Eliminar cuenta" cambia de lugar (depende de T049):
  - `client/src/pages/DeleteAccountPage/DeleteAccountPage.tsx`: `goBack("/perfil")`; nada más cambia (el mismo `returnFocusIds`);
  - `client/src/pages/MyVehiclesPage/MyVehiclesPage.tsx` y `MyVehiclesPage.css`: se borran `handleDeleteAccount`, el `div.my-vehicles-page__footer` con "Eliminar cuenta" y su regla de CSS (FR-009).

**Checkpoint**: US1 y US2 funcionan juntas (MVP de v6); T044–T047 en verde.

---

## Fase 6: User Story 3 — Cambiar la contraseña (Priority: P2)

**Goal**: la ventana "Cambiar contraseña" en `#/perfil/contrasena`, con sus errores, el aviso "Contraseña actualizada." y el aviso del cambio de email que desaparece (fase 6 del plan; RN5).

**Independent Test**: con la sesión abierta en la computadora y en el celular, cambiar la contraseña en la computadora y usar el celular; probar los errores de la ventana, el bloqueo compartido con el inicio de sesión, y un enlace de recuperación y un cambio de email pedidos antes.

### Tests para User Story 3

> Se escriben primero y tienen que fallar antes de implementar.

- [X] T051 [P] [US3] Tests de `client/__tests__/pages/ChangePasswordPage.test.tsx` ([contracts/ui.md](./contracts/ui.md#cambiar-contraseña-changepasswordpage-fr-007-fr-012-rn5)):
  - título "Cambiar contraseña" y el foco en "Contraseña actual" (`#change-password-current`, `autocomplete="current-password"`, sin pista); "Contraseña nueva" (`#change-password-new`, `autocomplete="new-password"`, pista "Entre 8 y 64 caracteres."); "Guardar" (`#change-password-submit`) y "Cancelar" (`#change-password-cancel`);
  - **sin enviar nada** (`changePassword` sin llamar): las dos vacías; "moto567" (CA22); 65 grafemas; igual a la actual (CA21, CL18); cada error en la línea de su campo y el foco en el primero;
  - **`204`**: `setPendingEmail(null)`, el aviso "Contraseña actualizada." (FR-012), la ventana se cierra y el foco vuelve a `#change-password`;
  - **`400 invalidFields`**: el error de cada campo que vino (`password`, `newPassword`);
  - **`403 wrongPassword`**: "La contraseña es incorrecta." en "Contraseña actual", con el foco ahí;
  - **`429 tooManyAttempts`**: "Demasiados intentos. Probá de nuevo en 15 minutos." al lado de los botones, con `role="alert"` (CA23, CL11);
  - **`401`**: `endSession`, con "Tu sesión se cerró…" si fue `sessionClosed` (CL20, CL28);
  - **sin conexión o `5xx`**: "No se pudo guardar. Revisá tu conexión e intentá de nuevo." al lado de los botones, y lo escrito sigue ahí (CL8);
  - **dos toques en "Guardar"**: un solo pedido, "Guardando…" y "Cancelar" con `aria-disabled` mientras espera (RN7);
  - "Cancelar" y Escape cierran con `goBack("/perfil")`;
  - jest-axe sin errores, con errores de campo y con el mensaje al lado de los botones.
- [X] T052 [P] [US3] Tests de la ventana en `client/__tests__/router/GuanteraRouter.test.tsx`: "Cambiar contraseña" abre `#/perfil/contrasena` sobre "Mi perfil"; actualizar con la ventana abierta la vuelve a abrir con los campos vacíos (CL19); Atrás la cierra (CA28); con un cambio de email pendiente en "Mi perfil", guardar la contraseña nueva deja la región del aviso vacía (CL5).

### Implementación de User Story 3

- [X] T053 [US3] `client/src/pages/ChangePasswordPage/ChangePasswordPage.tsx` y `ChangePasswordPage.css`, y la ruta hija `contrasena` de `/perfil` en `client/src/router/GuanteraRouter.tsx` (contracts/ui.md, "Cambiar contraseña"; depende de T030, T031, T036 y T049):
  - `Window` con `initialFocusRef` en "Contraseña actual" y `returnFocusIds={["change-password"]}`; dos `PasswordField`; `Action` "Guardar" con `pendingLabel` "Guardando…" y "Cancelar" con `ariaDisabled` mientras envía; `pendingRef` para un solo pedido;
  - al enviar, `validatePasswordChange` y después `AccountService.changePassword`, con la tabla de respuestas del contrato; con `204`, `setPendingEmail(null)`, `showToast("passwordChanged")` y `goBack("/perfil")`;
  - el `.css` con las distancias de las otras ventanas, sin valores sueltos.

**Checkpoint**: US3 funciona sola sobre "Mi perfil"; T051 y T052 en verde.

---

## Fase 7: User Story 4 — Cambiar el email (Priority: P2)

**Goal**: la ventana "Cambiar email" en `#/perfil/email`, con sus errores y el aviso del cambio pendiente, y la pantalla del enlace en sus cinco estados, con "Continuar" (fase 7 del plan; RN4, RN6).

**Independent Test**: con una cuenta con vehículos y services, pedir el cambio a un email propio, abrir el enlace con sesión y sin sesión, e iniciar sesión con los dos emails; probar los errores de la ventana, el límite de emails, los enlaces vencidos, usados o reemplazados, y dos cuentas que piden el mismo email.

### Tests para User Story 4

> Se escriben primero y tienen que fallar antes de implementar.

- [X] T054 [P] [US4] Tests de `client/__tests__/pages/ChangeEmailPage.test.tsx` ([contracts/ui.md](./contracts/ui.md#cambiar-email-changeemailpage-fr-006-rn4)):
  - título "Cambiar email" y el foco en "Email nuevo" (`#change-email-email`, `type="text"`, `inputmode="email"`, `autocomplete="email"`, `autocapitalize="none"`, `autocorrect="off"`, `spellcheck="false"`, sin pista); "Contraseña actual" (`#change-email-password`, `autocomplete="current-password"`, sin pista); "Enviar enlace" (`#change-email-submit`) y "Cancelar" (`#change-email-cancel`);
  - **sin enviar nada** (`requestEmailChange` sin llamar), en la cuenta `ana@mail.com`: email vacío → "Ingresá tu email."; "ana@" → "El email no es válido."; " ANA@mail.com " → "Ese ya es tu email." (CL1); contraseña vacía → "Ingresá tu contraseña."; el foco en el primer campo con error;
  - **`202 { pendingEmail }`**: `setPendingEmail("ana.perez@mail.com")`, la ventana se cierra, el foco vuelve a `#change-email` y la región de la tarjeta "Email" dice "Te enviamos un enlace a ana.perez@mail.com para confirmar el cambio." (CA14);
  - **`400 invalidFields`**: el error de cada campo que vino;
  - **`403 wrongPassword`**: "La contraseña es incorrecta." en "Contraseña actual", con el foco ahí (CA17);
  - **`409 emailTaken`**: "Ya existe una cuenta con ese email." en "Email nuevo", con el foco ahí (CA16);
  - **`429 tooManyAttempts`** y **`429 emailRateLimited`**: "Demasiados intentos…" y "Esperá unos minutos para pedir otro enlace." al lado de los botones, con `role="alert"` (CL11, CL17);
  - **`401`**: `endSession`, con "Tu sesión se cerró…" si fue `sessionClosed` (CL20);
  - **sin conexión o `5xx`**: "No se pudo guardar…" al lado de los botones, y lo escrito sigue ahí (CL8, CL30);
  - **dos toques en "Enviar enlace"**: un solo pedido, "Enviando…" y "Cancelar" con `aria-disabled` (RN7);
  - "Cancelar" y Escape cierran con `goBack("/perfil")`;
  - jest-axe sin errores, con errores de campo y con el mensaje al lado de los botones.
- [X] T055 [P] [US4] Tests de `client/__tests__/pages/EmailChangeLinkPage.test.tsx` ([contracts/ui.md](./contracts/ui.md#pantalla-del-enlace-de-cambio-emailchangelinkpage-fr-011-rn4-rn6)), con `renderAppStrict` en `/confirmar-nuevo-email/<token>`:
  - **esperando**: `AuthCard` con el bloque gris y "Cargando…"; `confirmEmailChange` una sola vez por token con `StrictMode`;
  - **`200`**: `<h1>` "Email actualizado", "Desde ahora entrás con ana.perez@mail.com." y "Continuar", un enlace a `#/perfil` con `action action--primary` (CA15);
  - **`410`** y **`400`**: "Este enlace ya no sirve" y "Venció o ya se usó. Pedí el cambio de nuevo desde Mi perfil." (CA18, RN6);
  - **`409 emailTaken`**: "No se pudo cambiar el email" y "Ese email ya lo usa otra cuenta." (CA19);
  - **sin conexión**: un solo `<h1>`, el de `StateCard` ("No se pudo cargar."), con "Revisá tu conexión." y Reintentar (`#email-change-retry`, `variant="secondary"`), que vuelve a esperar y pide otra vez;
  - el foco va al `<h1>` cuando llega la respuesta;
  - no cambia el `email` del provider (CL15);
  - jest-axe en los cinco estados.
- [X] T056 [P] [US4] Tests en `client/__tests__/router/GuanteraRouter.test.tsx`:
  - `#/confirmar-nuevo-email/<token>` sin sesión muestra la pantalla, sin pasar a "Iniciá sesión", y "Continuar" lleva a "Iniciá sesión" (CL3);
  - con la sesión de la cuenta, "Continuar" lleva a "Mi perfil", que pide la cuenta otra vez y muestra el email nuevo, también en el menú (escenario 9 de US4);
  - con la sesión de otra cuenta, "Continuar" muestra el "Mi perfil" de esa sesión, con su email (CL15);
  - "Cambiar email" abre `#/perfil/email` sobre "Mi perfil"; actualizar con la ventana abierta la vuelve a abrir con los campos vacíos (CL19); Atrás la cierra (CA28).

### Implementación de User Story 4

- [X] T057 [US4] `client/src/pages/ChangeEmailPage/ChangeEmailPage.tsx` y `ChangeEmailPage.css`, y la ruta hija `email` de `/perfil` en `client/src/router/GuanteraRouter.tsx` (contracts/ui.md, "Cambiar email"; depende de T030, T031, T036 y T049):
  - `Window` con `initialFocusRef` en "Email nuevo" y `returnFocusIds={["change-email"]}`; `TextField` con los atributos del contrato y `PasswordField`; `Action` "Enviar enlace" con `pendingLabel` "Enviando…" y "Cancelar" con `ariaDisabled` mientras envía; `pendingRef`;
  - al enviar, `validateEmailChange(email, password, email de la cuenta)` y después `AccountService.requestEmailChange`, con la tabla de respuestas del contrato; con `202`, `setPendingEmail(pendingEmail)` y `goBack("/perfil")`.
- [X] T058 [US4] `client/src/pages/EmailChangeLinkPage/EmailChangeLinkPage.tsx` y `EmailChangeLinkPage.css`, y la ruta `/confirmar-nuevo-email/:token` en `client/src/router/GuanteraRouter.tsx`, junto a `/confirmar-email/:token` y fuera de `GuestRoute` y `AccountRoute` (contracts/ui.md, "Pantalla del enlace de cambio"; depende de T030 y T033):
  - pide `AccountService.confirmEmailChange(token)` una sola vez por token, con una ref, como `EmailConfirmationLinkPage`;
  - los cinco estados de la tabla del contrato; "Continuar" es `<Link to="/perfil" replace className="action action--primary">`; sin conexión, `AuthCard` sin `title` y `StateCard` con `headingLevel={1}`;
  - el foco al `<h1>` cuando llega la respuesta.

**Checkpoint**: US3 y US4 funcionan solas sobre "Mi perfil"; T054–T056 en verde.

---

## Fase 8: User Story 5 — Con dos dispositivos, mala conexión y carga (Priority: P3)

**Goal**: los casos de dos dispositivos, sin conexión y con el SMTP caído en las pantallas (fase 8 del plan; CL8, CL20, CL28, CL30), y el aviso anterior que desaparece en ese momento cuando el email no se pudo mandar (aclaración del 2026-12-05). La prueba de carga (escenario 6) ya está en T026, y se corre en T077. Lo del provider que usa US5 (la respuesta más nueva y `setPendingEmail`, que gana a una respuesta vieja) ya lo prueba T035.

**Independent Test**: cambiar la contraseña y el email en la computadora y seguir usando el celular; guardar sin conexión; cambiar la contraseña en los dos dispositivos casi a la vez; correr la prueba de 1.000 dueños con el perfil nuevo.

### Tests para User Story 5

- [X] T059 [P] [US5] Tests de CL30 con un cambio pendiente anterior en `client/__tests__/pages/ChangeEmailPage.test.tsx` (`describe` "email that could not be sent"), que tienen que fallar antes de T061:
  - con "Mi perfil" mostrando un cambio pendiente, "Enviar enlace" responde `5xx`: "No se pudo guardar…" al lado de los botones, lo escrito sigue ahí y `AccountService.getProfile` se pide una vez más;
  - si responde `{ pendingEmail: null }`, la región del aviso queda vacía y la ventana sigue abierta con lo escrito;
  - si no hay conexión, el aviso sigue igual;
  - si responde `401 sessionClosed`, "Iniciá sesión" con "Tu sesión se cerró…".
- [X] T060 [P] [US5] Tests de verificación en `client/__tests__/router/GuanteraRouter.test.tsx` (`describe` "two devices and bad connection"; ver "Decisiones de esta lista"):
  - con la sesión cerrada desde otro dispositivo y "Mi perfil" abierta, cada una de estas lleva a "Iniciá sesión" con "Tu sesión se cerró. Iniciá sesión de nuevo.": "Enviar enlace", "Guardar" de la contraseña, "Eliminar cuenta" y Reintentar de "Mi perfil" (CL20, escenario 1);
  - con el email cambiado desde otro dispositivo, entrar a "Mi perfil" muestra el email nuevo en la pantalla y en el menú, y la sesión sigue (escenario 2, RN7);
  - "Guardar" de la contraseña con `401 sessionClosed` lleva a "Iniciá sesión" sin el aviso "Contraseña actualizada." (escenario 5, CL28);
  - sin conexión, "Enviar enlace" y "Guardar" muestran "No se pudo guardar…" y lo escrito sigue ahí (escenario 3, CL8);
  - con el SMTP caído y sin cambio pendiente, "Mi perfil" no muestra ningún aviso (escenario 7, CL30).

### Implementación de User Story 5

- [X] T061 [US5] `client/src/pages/ChangeEmailPage/ChangeEmailPage.tsx`: después de "No se pudo guardar…", `void enterProfile()`, sin esperarlo y sin cambiar lo escrito ni el mensaje (depende de T057 y T059).

**Checkpoint**: las cinco historias funcionan; los casos de dos dispositivos y de mala conexión pasan en las pantallas.

---

## Fase 9: Polish y cierre

**Propósito**: los controles de los dos paquetes, la imagen de producción, `nplus1`, el recorrido de un agente, el README, las verificaciones manuales del dueño (V1–V10 y las que vienen de 005) y el mantenimiento de CLAUDE.md y del mapa de specs (fase 9 del plan).

### Controles automáticos y del agente

- [X] T062 [P] Controles del client ([quickstart.md](./quickstart.md#controles-automáticos)), en `client/`: `npm run lint`, `npm run type-check`, `npm run test:coverage` (70 % o más) y `npm run build`. Anotar el peso con gzip del chunk inicial y del de la libreta, que tiene que seguir fuera del inicial.
- [X] T063 [P] Controles del server, en `server/`: `npm run lint`, `npm run type-check`, `npm run test:coverage` (70 % o más) y `npm run build`.
- [X] T064 [P] Ningún valor suelto en los estilos (CLAUDE.md, [004]): `grep -rnE "#[0-9a-fA-F]{3,8}\b|rgb\(" client/src --include=*.css` solo encuentra `client/src/styles/global.css`; `Avatar.tsx` no tiene colores; `AccountMenu.css`, `Avatar.css`, `ProfileSkeleton.css` y los `.css` de las pantallas nuevas usan solo variables; ningún `.css` tiene comentarios; el paso "Sin comentarios" de `.github/workflows/ci.yml`, corrido en local, pasa.
- [X] T065 Imagen de producción, con un nombre de proyecto aparte para no tocar la de desarrollo: levantar `prod.docker-compose.yml` con `--build` y el `.env` de desarrollo; a través del nginx del client, `GET /api/me/profile` y `PUT /api/me/password` responden; el registro de nginx muestra las rutas sin los cuerpos (contraseñas); la CSP y los encabezados siguen como en v5. Al terminar, borrar el proyecto con sus volúmenes e imágenes.
- [X] T066 `nplus1 scan` otra vez (T069 de 003, T076 de 005; research R17). Si sigue sin ver las rutas con `prefix: "/api"` o sin capturar las consultas de los tests, se anota como en 005, y el N+1 lo siguen controlando ESLint y los tests que cuentan sentencias (T011, T014, T017 y T019).
- [X] T067 Recorrido de un agente en Chrome de escritorio con lo que se puede probar ahí (fase 9.1 del plan):
  - con `dev.docker-compose.yml`, Mailpit y los datos de prueba de [quickstart.md](./quickstart.md#datos-de-prueba) (Ana, Beto, Carla, la cuenta de 60 caracteres y `sinconfirmar@mail.com`);
  - el menú y "Mi perfil" a 320, 375, 800 y 1.280 px (con `<iframe>` del mismo origen si la ventana está maximizada, como en 005) y a 320 px con la letra al 200 % (`font-size: 200%` en la raíz del marco): el encabezado en dos filas con el botón abajo a la derecha (CL21), el menú dentro de la pantalla (CL9), el email de "Mi perfil" debajo de la foto y partido (CL22), las ventanas y las tres pantallas del enlace, sin desplazamiento de costado;
  - la sombra del menú, el anillo blanco de la foto con el menú abierto, el fondo al pasar el mouse y la transición, también con "reducir movimiento" emulado;
  - "Slow 4G" y "Offline" de DevTools si el agente puede usarlos; si no, `docker pause` y `fetch` rechazado en la página, como en 005; el SMTP caído con `docker compose -f dev.docker-compose.yml stop mailpit`;
  - se recorren V1–V7 y V10 de quickstart.md en la computadora y a 320 px, con los emails en Mailpit, y axe-core con el menú abierto y cerrado, "Mi perfil" en sus tres estados, las tres ventanas y la pantalla del enlace en sus cinco estados;
  - lo que se verificó se anota al final de esta lista, como en el cierre de 005; lo que falle se corrige con un test que falle antes, o, si es de disposición (que jsdom no calcula), midiéndolo en Chrome antes y después ([005]).
  - _Recorrido hecho el 2026-12-06 (sección "Recorrido en Chrome de escritorio (T067)", al final de esta lista). F1 y F2 se corrigieron en `ProfilePage.css`, medidos en Chrome antes y después._
- [X] T068 [P] `README.md`:
  - en "Prueba de carga": las acciones nuevas (`profile`, `emailChange` y `passwordChange`) con su umbral de 1 s; las dos contraseñas (`LOAD_PASSWORD` y la misma con `-2`), que se alternan en cada vuelta; que si la prueba se corta a mitad de una vuelta hay que volver a correr `npm run load:seed`; y que el server de la prueba manda a un SMTP de prueba (Mailpit), nunca a casillas reales;
  - en "Registro de actividad": los tres eventos nuevos y la columna `new_email`, que solo tienen "cambio de email pedido" y "email cambiado".

### Verificaciones manuales de V1–V10 (las hace el dueño)

_En el cierre (2026-12-06), un agente hizo en Chrome de escritorio lo que se puede probar ahí (sección "Recorrido de cierre en Chrome de escritorio", al final de esta lista). T078 quedó hecha; a las demás les falta lo del celular, los dispositivos reales o producción, y pasan a la próxima spec._

Cada una con el "Cómo" y el "Resultado esperado" de su fila en [quickstart.md](./quickstart.md#escenarios-de-validación), con los datos de prueba de quickstart.md.

- [ ] T069 V1 (US1): el menú en "Mis vehículos", en un vehículo y en "Mi perfil", en el celular y en la computadora, contando los Atrás, con "Offline" para CL27 y "reducir movimiento" para CL29.
- [ ] T070 V2 (US2): "Mi perfil" y "Eliminar cuenta", con "Slow 4G" para CA11, dos cuentas para CA13 y una ventana privada para CL26.
- [ ] T071 V3 (US3): cambiar la contraseña con Ana en dos dispositivos, con el bloqueo compartido, el enlace de recuperación y el cambio de email pedidos antes, y los dos "Guardar" casi a la vez (CL28).
- [ ] T072 V4 (US4): cambiar el email con Ana, mirando cada email en Mailpit, con Beto y Carla para CA19, `sinconfirmar@mail.com` para CL12 y la sesión de Beto para CL15.
- [ ] T073 V5 (US5): dos dispositivos, "Offline", "Slow 4G" y el SMTP caído (CL8, CL20, CL30).
- [ ] T074 V6: solo con el teclado en la computadora, y solo con TalkBack y con VoiceOver en los celulares (CA5, CA6, SC-007).
- [ ] T075 V7: el celular de 320 px con la letra al 200 % y Chrome de escritorio a 320, 375, 800 y 1.280 px, con el verificador de contraste (CL9, CL21, CL22, SC-008, SC-009).
- [ ] T076 V8: los tiempos en el celular de referencia con 4G (SC-001, SC-003) y, en producción, el email en Gmail y en Outlook (SC-004).
- [ ] T077 V9: la prueba de 1.000 dueños con `seed.ts` y `load-test.js` de esta rama (T026), contra producción o un servidor igual, con el SMTP apuntando a un correo de prueba (CA27, SC-002).
- [X] T078 V10: lo que se guarda, en `activity_log` y `email_changes` después de V3 y V4, el destinatario y el texto del email en Mailpit, y un pedido vencido que la limpieza borra (FR-015, FR-016, SC-010).

### Verificaciones que vienen de 005 (las hace el dueño)

_En el cierre (2026-12-06), un agente repitió en Chrome de escritorio la parte de la computadora de T079–T082, T084, T085, T088–T090, T092 y T119 (sección "Recorrido de cierre en Chrome de escritorio"). Todas pasan a la próxima spec con lo que les falta._

Cada una según su fila en [tasks.md de v5](../005-listas-paginadas/tasks.md#verificaciones-manuales-de-v1v12-las-hace-el-dueño) y la [guía de v5](../005-listas-paginadas/quickstart.md), leída en v6 con la tabla "Cómo leer los escenarios de v5 y v4 en v6" de [quickstart.md](./quickstart.md#cómo-leer-los-escenarios-de-v5-y-v4-en-v6): el email y "Cerrar sesión" están en el menú de la cuenta, y "Eliminar cuenta" en "Mi perfil". Las que repiten un V de arriba se pueden marcar juntas.

- [ ] T079 (T079 de 005) V1 de v5 (US1): en el celular de referencia y en la computadora, con "Slow 4G" para el escenario 5 y el PDF para el 12.
- [ ] T080 (T080 de 005) V2 de v5 (US2): en el celular y en la computadora, mirando la pestaña Red de DevTools al escribir rápido.
- [ ] T081 (T081 de 005) V3 de v5 (US3): con Beto (20 vehículos) y Carla (12).
- [ ] T082 (T082 de 005) V4 de v5 (US4): con AB 123 CD, volviendo a dejar 37 services antes de cada escenario, y "Slow 4G" para el 9.
- [ ] T083 (T083 de 005) V5 de v5 (US5): con dos dispositivos reales, "Offline" y "No throttling".
- [ ] T084 (T084 de 005) V6 de v5: el paginador a 320, 375, 800 y 1.280 px y con la letra al 200 % en el celular; AF 999 AA y A 123 BCD (10.000 services) para CL11 de v5.
- [ ] T085 (T085 de 005) V7 de v5: teclado, TalkBack y VoiceOver en las dos listas.
- [ ] T086 (T086 de 005) V8 de v5: los tiempos en el celular de referencia (SC-001 y SC-004 de v5).
- [ ] T087 (T087 de 005) V9 de v5: la prueba de 1.000 dueños, junto con T077.
- [ ] T088 (T088 de 005) V10 de v5: lo que se busca no queda en registros (Docker, `activity_log` y, en producción, el proxy del servidor), junto con T078.
- [ ] T089 (T089 de 005) V11 de v5: actualizar con la ventana de editar abierta (CL13 de v5), también sin conexión y con el service eliminado desde la computadora.
- [ ] T090 (T090 de 005) V12 de v5: el campo Email con los gestores de contraseñas de Chrome y Safari del iPhone, el teclado del celular, y axe DevTools y Lighthouse en las tres pantallas. Sumar "Email nuevo" de "Cambiar email" (`autocomplete="email"`): el gestor no tiene que completar el email actual.
- [ ] T091 (T091 de 005, T090 de 004) V1 de v4 en el celular de referencia y en el iPhone, con el teléfono en inglés (calendario, CL19, CL20 y "Slow 4G").
- [ ] T092 (T092 de 005, T091 de 004) V2 de v4 en el celular y en la computadora: Atrás de Android, el gesto de Atrás del iPhone, la confirmación como tarjeta centrada y todas las formas de cerrarla.
- [ ] T093 (T093 de 005, T092 de 004) V3 de v4 en el celular de referencia, con SC-001 de v4 en AD 100 AA.
- [ ] T094 (T094 de 005, T093 de 004) V4 de v4, con el PDF para CA28 de v4.
- [ ] T095 (T095 de 005, T094 de 004) V5 de v4.
- [ ] T096 (T096 de 005, T095 de 004) V6 de v4 en Chrome, Firefox y Safari de Mac, con la opción "Grande" real del navegador.
- [ ] T097 (T097 de 005, T096 de 004) V7 de v4 con el throttling real de DevTools ("Slow 4G" y "Offline"), "reducir el movimiento" del sistema y dos dispositivos reales.
- [ ] T098 (T098 de 005, T097 de 004) V8 de v4: las libretas con Acrobat Reader o `pdffonts`, en un celular y en una computadora sin las tipografías, y el tiempo en el celular de referencia (SC-009 de v4, con el chunk de la libreta que anota T062).
- [ ] T099 (T099 de 005, T098 de 004) V9 de v4 (a) con Lighthouse y (c) con el modo oscuro del dispositivo.
- [ ] T100 (T100 de 005, T099 de 004) V10 de v4 (b) TalkBack y VoiceOver, (c) el tamaño de texto real de Android y (d) los gestores de contraseñas (junto con T090).
- [ ] T101 (T101 de 005, T100 de 004) V11 de v4, el rendimiento en el celular de referencia (SC-002, SC-003, SC-008 y SC-010 de v4), junto con T086.
- [ ] T102 (T102 de 005, T101 de 004) V12 de v4, la prueba de 1.000 dueños, junto con T077.
- [ ] T103 (T103 de 005, T102 de 004) V13 de v4, las tipografías sin terceros, en el entorno de producción completo.
- [ ] T104 (T104 de 005, T103 de 004) V14 de v4, los criterios de v1–v3 que siguen vigentes, con la tabla de v4, la de v5 y la de v6.
- [ ] T105 (T105 de 005, T104 de 004, T077 de 003) V1–V8 de v3 y V1–V7 de v4, en el celular de referencia y en la computadora, con dos dispositivos reales y con "Slow 4G" y "Offline" reales.
- [ ] T106 (T106 de 005, T105 de 004, T078 de 003) las libretas de 0, 1, 3 y 100 services (T167 de v2 y T096 de v1), más V8 de v4.
- [ ] T107 (T107 de 005, T106 de 004, T079 de 003) V9 de v2 en producción (T168 de v2), con los encabezados de `/api/vehicles/<id>`, más V13 de v4.
- [ ] T108 (T108 de 005, T107 de 004, T080 de 003) V10 de v2 con el SMTP real, en Gmail y en Outlook (T169 de v2). Un enlace usado muestra "Este enlace ya no sirve". Junto con SC-004 de T076.
- [ ] T109 (T109 de 005, T108 de 004, T081 de 003) V11 de v2 con la tabla de v3 (T170 de v2 y T098 de v1), más V11 de v4.
- [ ] T110 (T110 de 005, T109 de 004, T082 de 003) la prueba de 1.000 dueños mide "Mis vehículos" con el último service, junto con T077.
- [ ] T111 (T111 de 005, T110 de 004, T083 de 003) V13 de v2 en producción con `BACKUP_ENABLED=true`, y V12 de v3 (T172 de v2). La copia incluye `email_changes`.
- [ ] T112 (T112 de 005, T111 de 004, T084 de 003) V14 de v2 con Uptime Kuma (T173 de v2).
- [ ] T113 (T113 de 005, T112 de 004, T085 de 003) V15 de v2 después de V1–V5 (T174 de v2). El registro de actividad sigue sin patentes, services, búsquedas, contraseñas ni enlaces, junto con T088 y T078.
- [ ] T114 (T114 de 005, T113 de 004, T086 de 003) V16 de v2 sobre las pantallas de v6 (T175 de v2 y T099 de v1), más V9 y V10 de v4, con la comprobación de T178 de v2 en el celular, Safari y Firefox.
- [ ] T115 (T115 de 005, T114 de 004, T087 de 003) V17 de v2, con una libreta de cada vehículo (T176 de v2 y T100 de v1), más V8 de v4.
- [ ] T116 (T116 de 005, T115 de 004, T088 de 003) la revisión de la línea de FR-011 de v2 por alguien que sepa de la ley 25.326, antes de publicar (T177 de v2). Si cambia el texto, se cambia primero en la spec.
- [ ] T117 (T117 de 005, T116 de 004, T089 de 003) la comprobación de T004 de v2 al commitear. Un archivo mal formateado en `client/` y otro en `server/` se corrigen en el pre-commit.
- [ ] T118 (T118 de 005) Los 48 px de alto con pantalla táctil en el celular real (Fase 17 de v4): medir "Anterior" y "Siguiente", el botón de la cuenta y las opciones del menú junto con los botones de v4 (CA18 de v4, RN2 y RN3).
- [ ] T119 (T136 de 005) Escenarios 4 y 9 de V1 de v5 (con F5 y con la dirección copiada en otra pestaña, también con 2019 elegido y con "aceite" escrito), el 9 de V3 de v5 y V11 de v5, en el celular y en la computadora.
- [ ] T120 La letra grande en el celular real, Android y iPhone (recorrido de T077 de 005): el encabezado con el botón de la cuenta en la segunda fila, el menú, "Mi perfil" y sus ventanas, y las tarjetas, los botones y los campos de T138 de 005; que Safari parta con guion (`-webkit-hyphens`) aunque no tenga `hyphenate-limit-chars`.
- [ ] T121 El subrayado de "Editar" al cerrar su ventana en el celular real (T139 de 005): después de cerrarla, "Editar" no queda subrayado. Si el navegador deja puesto el estado de mouse encima, se anota y se decide con el dueño.

### Mantenimiento

- [X] T122 Actualizar CLAUDE.md con las decisiones de diseño y convenciones nuevas de esta feature, una línea por decisión, con referencia a la spec (p. ej. '[003] …'). No agregar entradas por agregar: solo información transversal y relevante para futuras features. Candidatas (del plan):
  - `[006]` El cambio de email pendiente vive en `email_changes` (uno por cuenta, en cascada). Se borra al confirmarse, con cualquier contraseña nueva, si falla el envío y en la limpieza al vencer; confirmar el email anula el enlace de recuperación.
  - `[006]` El contador de RN3 de v2 lo comparten el inicio de sesión y las tres ventanas de "Mi perfil" (`LoginGuardDAO.reserveForAccount`), y la contraseña actual correcta lo vuelve a 0 aunque el pedido falle después.
  - `[006]` Cambiar la contraseña escribe solo si el hash sigue siendo el verificado (gana el primero), cierra las otras sesiones y anula los enlaces, en una sentencia.
  - `[006]` `activity_log.new_email` solo en `email_change_requested` y `email_changed` (`CHECK`).
  - `[006]` Un menú que flota sobre la pantalla agrega un paso al historial con `useConfirmHistory`; un toque afuera se frena, quita el paso y se repite sobre el mismo control (`useAccountMenu`).
  - `[006]` "Mi perfil" en `#/perfil`, con sus ventanas `email`, `contrasena` y `eliminar-cuenta`; `pendingEmail` en `GuanteraProvider`. El enlace del email nuevo es `#/confirmar-nuevo-email/:token`.
  - `[006]` La regla del límite de emails es `EMAIL_SEND_LIMIT_SQL`, compartida por todos los tipos.
  - La línea `[004]` de íconos pasa a decir que la foto genérica (`Avatar`) es un SVG propio, la única excepción a `lucide-react`.
  - La línea `[004]` de avisos deja de nombrar "← Mis vehículos" junto a "Cerrar sesión", si hace falta, y la de `[005]` del subrayado saca el encabezado de los casos con `:hover`.
  - La línea `[002]` de N+1 dice el resultado de T066.

  En ese mismo paso, actualizar `specs/README.md`:
  - la fila de 006 (número, nombre, qué aporta, estado y rama);
  - las filas de 002, 004 y 005 si cambia su estado;
  - las notas `002 -> 006`, `004 -> 006` y `005 -> 006`, con lo que haya cambiado al implementar;
  - el fuera de alcance acumulado.

## Fase 10: El fondo de la opción con el foco (pedido del dueño, 2026-12-06)

- [X] T123 Al abrir el menú con un clic, "Mi perfil" aparecía con el fondo #EDEEF1 antes de pasar el mouse. El menú le pasa el foco (RN3, patrón de APG), y `AccountMenu.css` pintaba el fondo con `:focus`, que también vale para el foco que no viene del teclado. El dueño lo marcó como error.
  - Primero la spec (aclaración del 2026-12-06 y RN3) y contracts/ui.md ("Menú de la cuenta"). En specs/README.md, la fila de 006.
  - Después, en `AccountMenu.css`, `.account-menu__item:hover, .account-menu__item:focus-visible` en lugar de `:focus`. El foco sigue yendo a "Mi perfil", y `useAccountMenu` no cambia.
  - Es estilo, que jsdom no calcula (Jest no carga los `.css`), así que no tiene un test de Jest. Se midió en Chrome de escritorio, en "Mis vehículos" recién cargada:
    - antes: abierto con un clic y el mouse afuera, foco en "Mi perfil" sin `:focus-visible` y con fondo `rgb(237, 238, 241)`;
    - después, con un clic: el mismo foco, sin fondo ni anillo; con el mouse encima de "Mi perfil" o de "Cerrar sesión", fondo solo en esa;
    - después, con el teclado: con Enter, "Mi perfil" con fondo y anillo azul; la flecha arriba da la vuelta a "Cerrar sesión", que toma el fondo y "Mi perfil" lo pierde; abierto con un clic, la flecha abajo pinta "Cerrar sesión" con fondo y anillo.
  - Si el foco ya estaba en el botón por el teclado (por ejemplo, después de cerrar con Escape), un clic no lo mueve, y Chrome muestra fondo y anillo al abrir, como lo haría con Enter.
  - Lint y Prettier del client.

## Fase 11: El tamaño de la foto del encabezado (pedido del dueño, 2026-12-06)

- [X] T124 Al pasar el mouse por el botón de la cuenta, el fondo #082C6E quedaba pegado a la foto: con mouse el botón mide 44 px de alto y la foto 40, así que quedaban 2 px arriba y abajo y 4 a los costados. El dueño propuso achicar la foto.
  - Primero la spec (aclaración del 2026-12-06, RN1 y RN2) y contracts/ui.md (las variables y "Botón de la cuenta"); en plan.md, la lista de variables. En specs/README.md, la fila de 006.
  - Después, en `global.css`: `--avatar-size-header` de `2.5rem` a `2rem`, `--account-button-padding` de `--space-1` a `--space-2`, y `--account-button-gap` nueva con `--space-1` para la distancia de la foto a la flecha, que `AccountMenu.css` usa como `gap`. El botón sigue en 72 px de ancho, así que el encabezado no se mueve.
  - Es estilo, que jsdom no calcula, así que no tiene un test de Jest. Se midió en Chrome de escritorio, en "Mis vehículos":
    - antes: botón de 72 × 44 px y foto de 40, con 2 px arriba y abajo y 4 a los costados; con el menú abierto, el anillo blanco de 2 px llegaba al borde del fondo;
    - después: el mismo botón y foto de 32, con 6 px arriba y abajo (8 con pantalla táctil, de 48 px), 8 a los costados y la flecha a 4; el anillo deja 4 px hasta el borde. El encabezado sigue de 64 px;
    - en `<iframe>` del mismo origen: a 320 y 375 px, nada se desplaza de costado; a 320 px con la letra al 200 %, el botón queda donde estaba (en la segunda fila, de 144 × 88 px, a 32 px del borde) y no hay desplazamiento; en "Mi perfil", la foto grande sigue de 96 px (192 con la letra al 200 %).
  - Prettier de `global.css` y `AccountMenu.css`.

## Fase 12: El foco después de una opción del menú (recorrido de cierre, 2026-12-06)

- [X] T125 Sin conexión, "Cerrar sesión" cerraba el menú y la sesión seguía (CL27), pero el foco quedaba en `<body>`: la opción enfocada desaparecía con el menú. Con el teclado, el Tab siguiente saltaba a "Agregar vehículo". Pasaba lo mismo al elegir "Mi perfil" estando en "Mi perfil" (CL25). En v5, sin conexión, el foco se quedaba en "Cerrar sesión" del encabezado.
  - Primero tres tests en `AccountMenu.test.tsx`: después de "Cerrar sesión" con un clic y con Enter, y después de "Mi perfil" en `#/perfil`, el menú cerrado deja el foco en el botón. Fallaron los tres porque el foco seguía en la opción escondida.
  - Después `useAccountMenu`: `handleLogoutClick` y `handleProfileClick` (en `#/perfil`) llevan el foco al botón al cerrar, como Escape. Con la sesión cerrada, "Iniciá sesión" pone el foco en su título, como antes.
  - En contracts/ui.md, las filas de "Mi perfil" en `#/perfil` y de "Cerrar sesión".
  - Medido en Chrome: con el teclado, el foco queda en el botón con el anillo; con el mouse, en el botón sin anillo (`:focus-visible`).

---

## Dependencies & Execution Order

### Dependencias entre fases

- **Fase 1 (Setup)**: sin dependencias. Si T001 o T002 fallan, se para y se avisa al dueño.
- **Fase 2 (Foundational)**: depende de la Fase 1. Bloquea todo lo demás.
  - Server: T005 depende de T002 y T004; T009 de T006 y T008; T010 de T006; T013 de T005, T007, T011 y T012; T016 de T007, T010, T012, T014 y T015; T018 de T006, T007, T009, T010, T012, T013 y T017; T019 de T017 (mismo archivo); T020 de T015 (mismo archivo); T021 de T018, T019 y T020; T024 de T016 para pasar (usa `PUT /api/me/password`); T025 de T005, T022 y T023; T026 de T013, T016 y T018 para probarse.
  - Client: T027, T028 y T029 no dependen entre sí ni del server (T029 usa las variables de T028 en el navegador, no en los tests).
- **Fase 3 (Client base)**: depende de T027. T030 a T035 en paralelo; T036 depende de T030 y T035.
- **Fase 4 (US1)**: depende de las fases 2 y 3. T040 depende de T034; T041 de T029 y T040; T042 de T041; T043 de T036.
- **Fase 5 (US2)**: depende de la Fase 4 (`ProfilePage` y la ruta de T043). T048 depende de T027, T029, T032, T036 y T043; T049 de T048; T050 de T049.
- **Fase 6 (US3)** y **Fase 7 (US4)**: dependen de la Fase 5 (la ruta `/perfil` con hijas, T049). No comparten archivos de implementación, salvo `GuanteraRouter.tsx` y sus tests: pueden ir en paralelo si se coordina ese archivo, pero conviene en orden.
- **Fase 8 (US5)**: depende de las fases 6 y 7 (T061 cambia `ChangeEmailPage` de T057).
- **Fase 9 (Polish y cierre)**: depende de todas. T122 es la última tarea de la lista.

### Dependencias entre historias

- **US1 (P1)**: después de las fases 2 y 3. No depende de otras historias.
- **US2 (P1)**: usa la ruta `#/perfil` y `ProfilePage` mínima de US1.
- **US3 (P2)**: se abre desde "Mi perfil" (US2). No depende de US4.
- **US4 (P2)**: se abre desde "Mi perfil" (US2). La pantalla del enlace no depende de "Mi perfil" para mostrarse, solo para "Continuar".
- **US5 (P3)**: usa las ventanas de US3 y US4.

### Dentro de cada fase

- Los tests primero, y tienen que fallar antes de implementar (salvo los de verificación de "Decisiones de esta lista").
- Server: esquema → ruta → controlador → service → DAO, en la misma tarea de cada endpoint.
- Client: servicio → tipos del contexto → provider → hooks → componentes → pantallas → rutas.
- Al final de cada fase: lint, type-check y tests de los dos paquetes, y la app se puede usar en el navegador.

### Parallel Opportunities

- Fase 1: T002 y T003 en paralelo con T001.
- Fase 2: T004, T006, T007, T008, T011, T012, T014, T015, T017, T022, T023, T024 y T026 marcan [P]; en el client, T027, T028 y T029 en paralelo entre sí y con todo el server.
- Fase 3: T030 a T035 en paralelo.
- Fase 4: los tests T037, T038 y T039 en paralelo.
- Fase 5: los tests T044 a T047 en paralelo.
- Fase 6: T051 y T052 en paralelo. Fase 7: T054, T055 y T056 en paralelo.
- Fase 8: T059 y T060 en paralelo.
- Fase 9: T062, T063, T064 y T068 en paralelo; las verificaciones manuales, en el orden que le sirva al dueño.

---

## Parallel Example: Foundational

```bash
# Server y client a la vez:
Task: "T004 Test de la migración en server/__tests__/migrations/migrate.test.ts"
Task: "T008 Test de sendEmailChangeEmail en server/__tests__/services/mail.service.test.ts"
Task: "T011 Tests de GET /api/me/profile en server/__tests__/routes/profile.route.test.ts"
Task: "T014 Tests de PUT /api/me/password en server/__tests__/routes/password_change.route.test.ts"
Task: "T017 Tests de pedir el cambio en server/__tests__/routes/email_change.route.test.ts"
Task: "T027 Textos y tipos en client/src/constants/texts.ts y client/src/types/"
Task: "T028 Variables de la cuenta en client/src/styles/global.css"
Task: "T029 Avatar en client/src/components/Avatar/"
```

## Parallel Example: Client base

```bash
Task: "T030 AccountService en client/src/services/accountService.ts"
Task: "T031 validateEmailChange y validatePasswordChange en client/src/helpers/"
Task: "T032 ProfileSkeleton en client/src/components/ProfileSkeleton/"
Task: "T033 AuthCard sin título en client/src/components/AuthCard/AuthCard.tsx"
Task: "T034 Paso que llega tarde en client/src/hooks/useConfirmHistory.tsx"
Task: "T035 Tests del provider (profile) en client/__tests__/contexts/GuanteraProvider.test.tsx"
```

## Parallel Example: User Story 1

```bash
Task: "T037 Tests de AccountMenu en client/__tests__/components/AccountMenu.test.tsx"
Task: "T038 Tests de AppHeader en client/__tests__/components/AppHeader.test.tsx"
Task: "T039 Tests del menú y el historial en client/__tests__/router/GuanteraRouter.test.tsx"
```

## Parallel Example: User Story 2

```bash
Task: "T044 Tests de ProfilePage en client/__tests__/pages/ProfilePage.test.tsx"
Task: "T045 Tests de Mi perfil en client/__tests__/router/GuanteraRouter.test.tsx"
Task: "T046 Tests de MyVehiclesPage sin Eliminar cuenta"
Task: "T047 Tests de DeleteAccountPage y AccountRoute"
```

## Parallel Example: User Stories 3 y 4

```bash
# Dentro de cada fase, los tests a la vez:
Task: "T051 Tests de ChangePasswordPage en client/__tests__/pages/ChangePasswordPage.test.tsx"
Task: "T054 Tests de ChangeEmailPage en client/__tests__/pages/ChangeEmailPage.test.tsx"
Task: "T055 Tests de EmailChangeLinkPage en client/__tests__/pages/EmailChangeLinkPage.test.tsx"
```

---

## Implementation Strategy

### MVP primero (US1 + US2)

1. Fase 1: Setup.
2. Fase 2: Foundational (la API y la base del client).
3. Fase 3: Client base.
4. Fase 4: US1 (el menú).
5. Fase 5: US2 ("Mi perfil" y "Eliminar cuenta").
6. **Parar y validar**: V1 y V2 de quickstart.md en el navegador.

### Entrega incremental

1. Setup + Foundational + Client base → la API nueva y las piezas del client, sin cambios visibles.
2. US1 → el botón y el menú de la cuenta en el encabezado.
3. US2 → "Mi perfil", con "Eliminar cuenta" (MVP).
4. US3 → "Cambiar contraseña".
5. US4 → "Cambiar email" y la pantalla del enlace.
6. US5 → los casos de dos dispositivos y de mala conexión en las pantallas.
7. Polish y cierre → controles, recorrido del agente, README, verificaciones del dueño y mantenimiento.

### Con más de una persona

1. Juntas: Setup y Foundational (una en el server, otra en el client).
2. Después: una con la Fase 3 y la Fase 4; la otra termina la API (T017–T026).
3. Las fases 5 a 8, en orden, porque comparten `GuanteraRouter.tsx`, "Mi perfil" y sus tests.

---

## Notes

- [P] = otros archivos y sin dependencias pendientes.
- [Story] relaciona cada tarea con su user story de spec.md.
- Cada historia se puede completar y probar por separado.
- Los tests fallan antes de implementar; cada bug lleva su test que falla antes de corregirlo.
- El dueño commitea a mano; ninguna tarea commitea.
- Parar en cualquier checkpoint para validar la historia por separado.

---

## Implementación (2026-12-06)

T001–T068 y T122 hechas por un agente en la rama `006-mi-perfil`, sin commitear; T123 y T124, a pedido del dueño después de probarla. T069–T121 quedan para el dueño.

- **T061**: `void enterProfile()` después de "No se pudo guardar…" entró con T057, porque lo pedía el contrato. Para respetar el orden de los tests, se comprobó que los cuatro de T059 fallan sin esa línea y pasan con ella.
- **Fuera de la lista**: `EmailResponse` y `PendingEmailResponse` pasaron de `accountService.ts` a `client/src/types/api.ts`, porque los tests los usan y los tipos exportados van solo en `src/types/`. `PROFILE_PATH` (`client/src/constants/vars.ts`) lo comparten el menú, `AccountRoute`, las tres ventanas y la pantalla del enlace.
- **T062**: en `client/`, lint, type-check, 1.561 tests con cobertura (sentencias / ramas / funciones / líneas) 98,08 / 91,11 / 99,31 / 99,07 % y build. Peso con gzip: chunk inicial `index-*.js` 108,96 kB (105,13 kB en v5) y CSS 5,3 kB (4,32 kB en v5). La libreta, `logbookPdfService-*.js`, sigue afuera del inicial: 573,01 kB.
- **T063**: en `server/`, lint, type-check, 598 tests con cobertura 96,16 / 89,49 / 96,98 / 96,75 % y build.
- **T064**: los colores están solo en `global.css` y ningún `.css` tiene comentarios; el paso "Sin comentarios" de CI pasa en local. Los tamaños fijos de `AccountMenu.css` (la flecha de 1,25 rem, los bordes de 0,0625 rem y el desplazamiento del anillo) siguen el criterio de `Action.css` y `ServiceRecordFilters.css`.
- **T065**: con `-p guantera-prod-check` y el `.env` de desarrollo, a través del nginx del client: `GET /api/me/profile` y `PUT /api/me/password` responden `401 noSession` sin sesión, y `POST /api/email-changes/confirmations` con un enlace desconocido, `410 linkExpired` (la migración 0005 se aplicó al arrancar). El registro de nginx muestra solo la fecha, el método, la ruta, el estado y el tiempo; las contraseñas de prueba del cuerpo no aparecen ni en nginx ni en el server. La CSP, HSTS, `X-Frame-Options`, `X-Content-Type-Options` y `Referrer-Policy` siguen como en v5. El proyecto se borró con sus volúmenes y sus imágenes.
- **T066**: `nplus1 scan` en modo `tests` no capturó tráfico, como en 005: para capturarlo pide un hook con comentarios en el arranque del server, que las convenciones no permiten. El modo `exercise` no se corrió porque escribe en la base de desarrollo. El N+1 lo siguen controlando ESLint y los tests que cuentan sentencias (T011, T014, T017 y T019).
- **T068**: "Prueba de carga" y "Registro de actividad" del README.

## Recorrido en Chrome de escritorio (T067, 2026-12-06)

Un agente probó en Chrome de escritorio lo que se puede probar ahí, con `dev.docker-compose.yml` en `localhost`, Mailpit y la migración 0005 aplicada en la base de desarrollo. Lo manual (celular, TalkBack y VoiceOver, throttling real, dos dispositivos reales, producción, SMTP real, k6) queda en T069–T121.

- **Datos de prueba**: para no tocar las contraseñas de las cuentas del dueño, se crearon por la API y se confirmaron con Mailpit `v6-ana@guantera.test` (AB 123 CD y AC 456 EF, con 3 services cada uno), `v6-beto@guantera.test`, `v6-carla@guantera.test` y la cuenta de 60 caracteres de quickstart.md, con contraseñas al azar que no se anotan. Al terminar se eliminaron las cuatro con `POST /api/me/deletion`, así la de 60 caracteres queda libre para el dueño.
- **La sesión de este Chrome**: la de `diego@gmail.com` se reemplazó por la de prueba sin cerrarla (su fila sigue en la base, pero la cookie ya no está), y al final se cerró la de prueba: hay que volver a iniciar sesión en desarrollo.
- **Cómo se probó**, como en 005:
  - otro dispositivo: una sesión de `curl`;
  - red lenta: `docker compose pause server`;
  - sin conexión: `fetch` rechazado en la página;
  - anchos: `<iframe>` del mismo origen de 320, 375, 800 y 1.280 px, con la cuenta de 60 caracteres;
  - letra al 200 %: `font-size: 200%` en la raíz del marco;
  - axe-core: el 3.5.6 de `node_modules`, servido por Vite.
- **Ya verificado**:
  - **V1**:
    - La foto y la flecha a la derecha, sin email ni "Cerrar sesión". El menú, de 240 px, con opciones de 44 px y su sombra, sale debajo del botón con el foco en "Mi perfil".
    - Escape cierra con el foco en el botón, y Atrás cierra sin salir de la pantalla. Con el menú abierto, un toque en una tarjeta abre el vehículo, y un Atrás vuelve a "Mis vehículos".
    - En un vehículo, después de cerrar el menú con Escape o con Atrás, el Atrás siguiente vuelve a "Mis vehículos", como si no se hubiera abierto.
    - Con el email de 60 caracteres, "…" y los mismos 240 px (CA8). Con el menú abierto, el anillo blanco de 2 px en la foto. "Reducir movimiento" lleva `--duration` a 0 ms, y la transición del menú la usa.
  - **V2**:
    - El orden de CA9, con el foco en el título. "Mis vehículos" termina en la lista, sin "Eliminar cuenta".
    - Con el server pausado, al actualizar `#/perfil`: el encabezado, "← Mis vehículos", el título, los bloques grises y "Cargando…" (CA11).
    - "← Mis vehículos" lleva a la página 1 con un toque (CA12). `#/eliminar-cuenta` muestra "Mis vehículos" (CL24).
    - Las tres ventanas, centradas en la computadora. Cancelar, Escape y Atrás cierran "Eliminar tu cuenta" con el foco en "Eliminar cuenta" (CA28).
    - Sin conexión, elegir "Mi perfil" en el menú muestra "No se pudo cargar." con Reintentar, sin el pie; con la conexión de vuelta, Reintentar trae la pantalla (escenario 10).
  - **V3**:
    - Sin enviar nada, "moto567" y la misma contraseña muestran su mensaje en "Contraseña nueva", con el foco ahí (CA21, CA22).
    - Al guardar, "Contraseña actualizada.", la ventana se cierra con el foco en "Cambiar contraseña" y la sesión sigue. La sesión de `curl` recibe `401 sessionClosed`, y se entra solo con la contraseña nueva.
    - Abrir `#/perfil/contrasena` muestra la ventana con los campos vacíos (CL19).
  - **V4**:
    - " V6-ANA@guantera.test " muestra "Ese ya es tu email." sin enviar nada (CL1).
    - El pedido a "V6-Ana.Nueva@Guantera.test": la ventana se cierra con el foco en "Cambiar email" y aparece "Te enviamos un enlace a v6-ana.nueva@guantera.test para confirmar el cambio." (CA14).
    - En Mailpit, un solo email y solo al email nuevo, con el asunto y el texto de la spec, en UTF-8 y con el enlace solo en su renglón, entre dos renglones vacíos.
    - El enlace con la sesión de la cuenta: "Email actualizado", con el foco en el título. "Continuar" lleva a "Mi perfil" con el email nuevo en la pantalla y en el menú, sin aviso (CA15, escenario 9). Con el email viejo ya no se entra.
    - El mismo enlace otra vez, y uno anulado por otro pedido: "Este enlace ya no sirve" (CA18).
    - El enlace de Beto abierto con la sesión de Ana: "Continuar" muestra el "Mi perfil" de Ana (CL15).
    - Beto y Carla piden el mismo email y Carla confirma primero: el enlace de Beto muestra "No se pudo cambiar el email" (CA19). Pedir un email que ya confirmó otra cuenta da `409 emailTaken`.
    - Un segundo pedido al mismo email antes del minuto da `429 emailRateLimited`, aunque sea de otra cuenta: el límite es por email y por tipo (RN4).
  - **V5**:
    - Con Mailpit detenido, "Enviar enlace" muestra "Enviando…" unos 10 s (el `connectionTimeout` del SMTP, como al crear la cuenta en v2) y después "No se pudo guardar…", con lo escrito y sin aviso (escenario 7). Con Mailpit de vuelta, el pedido sale enseguida: el intento no contó.
    - Con un cambio pendiente y Mailpit detenido, el aviso desaparece con la ventana abierta, y el enlace anterior ya no sirve (CL30).
    - Sin conexión, "Guardar" de la contraseña muestra "No se pudo guardar…" con lo escrito (CL8).
  - **V6, solo con el teclado**: Tab llega al botón, con el anillo blanco; Espacio abre con el foco en "Mi perfil"; la flecha abajo va a "Cerrar sesión" y vuelve a "Mi perfil", con el anillo azul y el fondo gris; Tab cierra y sigue al elemento siguiente de la pantalla.
  - **V7**:
    - Nada se desplaza de costado en "Mi perfil" a 320, 375, 800 y 1.280 px, ni a 320 px con la letra al 200 % (después de F2) en "Mi perfil", las tres ventanas, la pantalla del enlace y "Mis vehículos" con el menú abierto.
    - A 320 y 375 px, el email de 60 caracteres pasa debajo de la foto, partido; desde 800 px va al lado.
    - A 320 px con la letra al 200 %, el encabezado en dos filas, con el botón a la derecha (a 32 px del borde) y el menú dentro de la pantalla (CL9, CL21); el email de "Mi perfil", debajo de la foto en 4 renglones (CL22).
  - **V10**: `email_change_requested` y `email_changed` con el email anterior, el nuevo y la IP; `email_failed` con el SMTP caído; `email_changes` vacío después de confirmar.
  - **axe-core**: sin errores en "Mi perfil", con el menú abierto, en las tres ventanas y en la pantalla del enlace con "Este enlace ya no sirve", "No se pudo cambiar el email" y sin conexión. Los demás estados (la espera, "Email actualizado" y el error de "Mi perfil") los cubre jest-axe.
- **Lo que se encontró y se corrigió** (de disposición, que jsdom no calcula: se midieron en Chrome antes y después, [005]):
  - **F1**: en "Mi perfil", "← Mis vehículos" ocupaba todo el ancho de la columna (960 px), con el texto centrado, y se subrayaba al pasar el mouse por cualquier parte de esa franja. La grilla de la pantalla lo estiraba; en la pantalla del vehículo está en una grilla con `justify-items: start`. Se corrigió con `justify-self: start` en `ProfilePage.css`: mide 131 px y queda alineado con el título, también en la espera de `AccountRoute`.
  - **F2**: a 320 px con la letra al 200 %, "Mi perfil" se desplazaba de costado (`scrollWidth` 324 contra 303). El `<h2>` "Contraseña", de 40 px, no se podía partir y pedía 224 px en una tarjeta de 173. Se corrigió con el criterio de [005] para los títulos (`hyphens: auto` con `hyphenate-limit-chars: 8 3 3`, y `overflow-wrap: anywhere` como último recurso) en los `<h2>` de las tarjetas: "Contra-seña" en dos renglones, como el botón. Con la letra normal, los títulos siguen en un renglón en los cuatro anchos.
- **No se probó en el navegador** (lo cubren los tests, y queda en T069–T121): eliminar la cuenta desde la ventana, "Continuar" sin sesión (CL3), el escenario 4 de V5 (dos toques rápidos con la red lenta) y el bloqueo compartido con el inicio de sesión.

## Recorrido de cierre en Chrome de escritorio (2026-12-06)

A pedido del dueño ("comprobá todo lo que puedas comprobar de forma automática con Claude Chrome"), un agente repitió en Chrome de escritorio lo de T069–T121 que se puede probar ahí. Usó `dev.docker-compose.yml`, después de T123 y T124.

- **Datos de prueba**: cuentas nuevas, creadas por la API y confirmadas con Mailpit, con contraseñas al azar que no se anotan:
  - `v6c-ana@guantera.test`, con AB 123 CD (37 services de 2019 a 2026, 8 con "aceite") y AC 456 EF (3);
  - `v6c-beto@guantera.test`, con 20 vehículos;
  - `v6c-carla@guantera.test`, con 12;
  - `v6c-dora@guantera.test`;
  - `v6c-sinconfirmar@guantera.test`, sin confirmar.

  Al terminar se eliminaron todas. Las cuentas del dueño no se tocaron.
- **Cómo se probó**, como en T067:
  - otro dispositivo: sesiones de `curl`;
  - red lenta: `docker compose pause server`;
  - sin conexión: `fetch` rechazado en la página;
  - anchos: `<iframe>` del mismo origen;
  - accesibilidad: axe-core 3.5.6 de `node_modules`.
- **V1 (T069)**:
  - El menú se cierra con otro toque en la foto y con un clic en un lugar vacío, sin pasos de más.
  - Con el menú abierto, hacen lo suyo con un solo toque:
    - "Guantera" desde un vehículo;
    - el buscador de un vehículo, que recibe el foco y se escribe;
    - "Siguiente" en la página 1 de Beto, que pasa a `#/?pagina=2`.
  - En cada caso, el Atrás siguiente hace lo mismo que sin el menú.
  - CL25: "Mi perfil" estando en "Mi perfil" no agrega un paso, y un Atrás vuelve a "Mis vehículos". Atrás desde "Mi perfil" vuelve a la pantalla donde se abrió el menú.
  - CL27: sin conexión, "Cerrar sesión" muestra "No se pudo guardar…" debajo de la franja y la sesión sigue. Acá se encontró T125.
  - Escenario 8: "Cerrar sesión" lleva a "Iniciá sesión" con el foco en el título, y la otra sesión sigue abierta.
- **V2 (T070)**:
  - CL26: `#/perfil` y `#/perfil/email` sin sesión llevan a "Iniciá sesión", y después de entrar se ve "Mis vehículos".
  - CL19: al actualizar con "Cambiar email" abierta y algo escrito, la ventana vuelve vacía, sobre "Mi perfil".
  - CA13: la foto del encabezado y la de "Mi perfil" son iguales en dos cuentas, y "Mi perfil" no tiene ninguna opción para cambiarla.
  - Escenario 6: eliminar la cuenta desde la ventana lleva a "Iniciá sesión" con "Tu cuenta fue eliminada.". No quedan la cuenta ni su cambio de email pendiente.
  - La confirmación se cierra con Escape, Atrás y Cancelar, con el foco de vuelta en el botón que la abrió.
- **V3 (T071)**:
  - Escenario 1: con un cambio de email y un enlace de recuperación pedidos antes, la contraseña se cambia desde la ventana. La ventana se cierra con el foco en "Cambiar contraseña" y el aviso del cambio desaparece (CL5).
  - Las dos sesiones de `curl` reciben `401 sessionClosed`, la de Chrome sigue, y se entra solo con la contraseña nueva.
  - Los dos enlaces muestran "Este enlace ya no sirve" (CA24, CL5).
  - Escenario 8: con el server pausado, tres clics en "Guardar" muestran "Guardando…" y dejan un solo `password_changed`.
  - Escenario 5 (CA23): 3 fallos al iniciar sesión por `curl` y 2 en la ventana. Después, la contraseña correcta da "Demasiados intentos. Probá de nuevo en 15 minutos." en la ventana y `429 tooManyAttempts` al iniciar sesión.
  - CL28: dos sesiones guardan a la vez. Una recibe 204 y la otra `401 sessionClosed`, y solo entra la contraseña de la primera.
  - La misma contraseña en los dos campos, con el teclado, da "La contraseña nueva tiene que ser distinta de la actual.".
- **V4 (T072)**:
  - Escenario 3 (CA16, CL1): el email de otra cuenta da "Ya existe una cuenta con ese email."; " V6C-ANA@guantera.test " da "Ese ya es tu email.".
  - Escenario 4 (CA17): con la contraseña incorrecta, "La contraseña es incorrecta." y ningún email.
  - " V6C-Ana.Perez@Guantera.test " se pide como `v6c-ana.perez@guantera.test`, con un solo email.
  - Escenario 11: la otra sesión ve el pedido en `GET /api/me/profile`.
  - Escenario 2: después de abrir el enlace, el email anterior ya no entra y el nuevo entra con los mismos 2 vehículos y 37 services. La otra sesión sigue abierta y ve el email nuevo (escenario 2 de V5). Con el email anterior se crea una cuenta nueva, vacía.
  - CL14: el enlace de recuperación pedido antes muestra "Este enlace ya no sirve".
  - CL6: el enlace de una cuenta eliminada muestra "Este enlace ya no sirve".
  - CL12: Beto pide el email de la cuenta sin confirmar y abre el enlace sin sesión. Ve "Email actualizado", la cuenta sin confirmar deja de existir y su enlace de confirmación muestra "Este enlace ya no sirve".
  - CL3: "Continuar" sin sesión lleva a "Iniciá sesión".
- **V5 (T073)**:
  - Escenario 3 (CL8): sin conexión, "Enviar enlace" muestra "No se pudo guardar…" y lo escrito sigue ahí. "Mi perfil" sigue bien después de pedirse sin conexión.
  - Escenario 4: con el server pausado, tres clics en "Enviar enlace" muestran "Enviando…" y llega un solo email.
  - Escenario 1: después de cambiar la contraseña desde `curl`, la próxima acción en Chrome lleva a "Iniciá sesión" con "Tu sesión se cerró. Iniciá sesión de nuevo.".
  - CL20: lo mismo al tocar "Enviar enlace" con la ventana abierta.
- **V6 (T074), solo con el teclado**:
  - Mayúsculas+Tab llega a la foto, Espacio abre con el foco en "Mi perfil", y Enter lleva a "Mi perfil" con el foco en el título.
  - Tab recorre "Cambiar email", "Cambiar contraseña" y "Eliminar cuenta". Enter abre cada ventana con el foco en su primer campo, y Escape o Cancelar la cierran con el foco en el botón que la abrió.
- **V7 (T075)**:
  - Contraste con el CSS calculado:
    - texto: 5,88 a 1 o más ("Eliminar cuenta" sobre el fondo; el email del menú da 6,05);
    - flecha: 10,45 sobre la franja y 13,16 sobre #082C6E;
    - silueta sobre el círculo: 4,45;
    - círculo sobre la franja: 7,7;
    - anillos de foco: 9,01 o más.
  - Los anchos y la letra al 200 % se midieron en T067 y, con la foto nueva, en T124.
- **V10 (T078, hecha)**:
  - `email_change_requested` y `email_changed` con los dos emails; `password_changed`, `login_locked` y `account_deleted`, todos con IP.
  - `new_email` está vacío en los demás eventos.
  - Ninguna fila tiene una contraseña de prueba o un enlace, y el registro del server tampoco.
  - El email del cambio va solo al email nuevo.
  - Un pedido vencido a propósito (`expires_at` en el pasado) ya no estaba en `email_changes` 13 minutos después, por la limpieza.
- **Lo que viene de 005, en la computadora**:
  - T079 y T119: en AB 123 CD, dos clics en "Siguiente" abajo de todo avanzan una sola página y llevan la pantalla arriba (`?pagina=2`). Al elegir 2019, la dirección pasa a `?anio=2019`, con "Mostrando 4 de 37 services". Al actualizar se sigue en 2019, y "aceite" nunca está en la dirección. `…?pagina=2&anio=2025`, abierta en otra pestaña, muestra "Página 2 de 2" con 2025 elegido y "Mostrando 12 de 36 services".
  - Ida y vuelta entre "Mi perfil" y un vehículo: desde la página 3, "Mi perfil" en el menú y Atrás vuelven a la página 3 con sus 10 services, sin bloques grises.
  - T080: escribir "aceite" rápido hace un solo `services/search`, y el foco queda en la búsqueda.
  - T081, con Beto (20 vehículos):
    - "Agregar vehículo" muestra "Llegaste al máximo de 20 vehículos." sin abrir la ventana;
    - `#/?pagina=2` sigue al actualizar y con Atrás desde un vehículo, con 8 tarjetas;
    - Carla, con 12, no tiene paginador; al agregar el 13 se abre su pantalla con "Vehículo agregado.", y al volver se ve "Página 1 de 2".
  - T082: eliminar un service en la página 4 sigue en la página 4, con "Service eliminado." y 6 services.
  - T084: el paginador de AB 123 CD:
    - a 320 y 375 px, en dos filas;
    - a 800 y 1.280 px, en una;
    - a 320 px con la letra al 200 %, "Anterior" y "Siguiente" enteros, cada uno en su fila;
    - sin desplazamiento de costado en ningún ancho.
  - T085: Enter en "Anterior" deja "Página 3 de 4" en el estado, y el Tab siguiente va al primer service.
  - T088: "zzprivado" no aparece en los registros de `client`, `server`, `db` y `mailpit` ni en `activity_log`.
  - T089:
    - al actualizar con "Editar service" abierto en `?pagina=3`, se vuelve a abrir con sus datos y la página 3 debajo;
    - `?pagina=99` se corrige a `?pagina=4`;
    - un service que no existe y el vehículo de otra cuenta muestran "No encontramos lo que buscás.".
  - T090: el Email de iniciar sesión, crear cuenta y recuperar la contraseña es `type="text"`, `inputmode="email"` y `autocomplete="username"`, sin mayúscula ni corrector. "Email nuevo" lleva `autocomplete="email"`.
  - T092: la confirmación de eliminar un service sale centrada (480 px), con el foco en Cancelar, y se cierra con Escape, Atrás y Cancelar.
- **axe-core**, sin errores:
  - "Mis vehículos", con el menú abierto y cerrado;
  - "Mi perfil" y las tres ventanas;
  - "Email actualizado", que faltaba en T067;
  - iniciar sesión, crear cuenta y recuperar la contraseña.
- **Lo que se encontró**:
  - **F3, corregida en T125**: el foco quedaba en `<body>` después de "Cerrar sesión" sin conexión y de "Mi perfil" en "Mi perfil".
  - **Una libreta descargada sin querer**: en el recorrido con el teclado, un Enter cayó en "Descargar libreta" de AB 123 CD y Chrome guardó `guantera-AB123CD (1).pdf` en Descargas. Son datos de prueba. Se aprovechó para revisarla con Python, descomprimiendo sus streams (la máquina no tiene `pdffonts` ni `pypdf`): 38 páginas, la portada y las 37 de los services que había, con Inter Regular, SemiBold y Bold y Barlow Semi Condensed Bold incluidas como subconjuntos (`/FontFile2`). Verla en Acrobat Reader, en el celular y en una computadora sin las tipografías sigue en T098 y T106.
- **Observaciones**:
  - Esto no contradice la spec: en "Mi perfil", el círculo gris de la foto sobre el fondo da 1,22 a 1. RN1 pide 3 a 1 solo para el círculo sobre la franja azul, y la foto es decorativa.
  - Comportamiento de v4, sin cambios:
    - en las ventanas, el botón principal va antes que Cancelar en el orden del foco y se ve a la derecha (`row-reverse` desde la tablet);
    - con Tab después del último botón, el foco sale a la barra del navegador, como en todo `<dialog>` modal.
- **Pasa a la próxima spec** (sin marcar en esta lista):
  - De T069–T077:
    - el celular real (Android e iPhone), con Atrás y el gesto de Atrás;
    - TalkBack y VoiceOver;
    - el throttling real y "reducir movimiento" del sistema, que Chrome con la extensión no emula;
    - dos dispositivos reales;
    - los tiempos en el celular de referencia;
    - el email en Gmail y en Outlook en producción;
    - la prueba de 1.000 dueños con k6.
  - T079–T121, con lo que les falta:
    - el celular real y el iPhone;
    - los gestores de contraseñas y el teclado del celular;
    - Lighthouse y el modo oscuro;
    - Firefox y Safari;
    - las libretas con Acrobat Reader o `pdffonts`;
    - producción: los encabezados, el proxy, las copias, Uptime Kuma y el SMTP real;
    - la revisión de FR-011 de v2;
    - el pre-commit;
    - los 48 px con pantalla táctil;
    - la letra grande en el celular;
    - el subrayado de "Editar" en el celular;
    - T069 de 003 (`nplus1`).

## Cierre (2026-12-06)

**Cierre**: el dueño dio por terminada esta spec, sin commitear todavía (el commit lo hace el dueño). Están hechas T001–T068, T078 y T122–T125. T069–T077 y T079–T121 quedan sin marcar porque pasan a la próxima spec, con lo que les falta según "Pasa a la próxima spec" del recorrido de cierre.

- **Controles al cerrar**, en `client/` después de T125: lint, type-check, Prettier, los 1.564 tests con cobertura (sentencias, ramas, funciones y líneas) de 98,08, 91,19, 99,31 y 99,07 %, y el build, con el chunk inicial de 108,96 kB con gzip, el CSS de 5,27 kB y la libreta afuera, de 573,01 kB. El server no cambió desde T063.
- **El entorno de desarrollo**: las cuentas `v6c-*` se eliminaron por la API. Las del dueño no se tocaron. En Chrome quedó abierta la sesión de `prueba-v6@guantera.test`, como antes del recorrido.
