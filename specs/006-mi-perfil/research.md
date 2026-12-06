# Research: Guantera v6 — Mi perfil

**Fecha**: 2026-12-05 · **Spec**: [spec.md](./spec.md) · **Plan**: [plan.md](./plan.md) · **Base**: research de [v5](../005-listas-paginadas/research.md), [v4](../004-diseno-busqueda/research.md), [v3](../003-varios-vehiculos/research.md), [v2](../002-cuentas-sincronizacion/research.md) y [v1](../001-libreta-services/research.md)

Siguen vigentes todas las decisiones de v1 a v5 salvo lo que este documento cambia. Las referencias a otras versiones dicen "R9 de v2"; sin esa aclaración, el número es de este documento.

La spec llegó al plan con once aclaraciones del dueño: siete antes de redactarla y cuatro con `/speckit-clarify`. Lo que la spec no decide es técnico (tablas, endpoints, direcciones de los enlaces, cómo se arma el menú) y lo decide este documento. No queda nada sin aclarar.

## Resumen

| #   | Tema                                                       | Decisión en una línea                                                                                                                                                                    |
| --- | ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R1  | Dónde vive el cambio de email pendiente (Key Entities)     | Tabla nueva `email_changes`, una fila por cuenta como máximo, que se borra en cascada con la cuenta (migración `0005`)                                                                   |
| R2  | API (FR-004–FR-016)                                        | `GET /api/me/profile`, `POST /api/me/email-changes`, `POST /api/email-changes/confirmations` y `PUT /api/me/password`. Cambian por dentro la recuperación, la limpieza y el registro    |
| R3  | Pedir el cambio de email (RN4, CL1, CL11, CL17, CL30)      | Validar, reservar el intento de RN3, verificar, y en una sentencia: contador a 0, email ocupado, límite, cambio pendiente y registro. El envío se espera; si falla, se anula todo       |
| R4  | Confirmar el cambio de email (RN4, RN6, CL12, CL14, CA19)  | Una sentencia: consume el enlace, borra la cuenta sin confirmar, cambia el email, anula la recuperación y registra. Si otra cuenta gana en el mismo momento, el `23505` anula el pedido  |
| R5  | Cambiar la contraseña (RN5, CL5, CL28)                     | En una sentencia, solo si el hash sigue siendo el que se verificó: contraseña, otras sesiones, enlaces, contador y registro. Gana el primero                                              |
| R6  | La recuperación y el cambio de email (CL13, CL14)          | Crear una contraseña con el enlace de recuperación borra el cambio pendiente; confirmar el email borra el enlace de recuperación                                                         |
| R7  | Registro de actividad (FR-015, RN13 de v2)                 | Columna nueva `new_email`, que solo pueden tener `email_change_requested` y `email_changed` (`CHECK`). Tres eventos nuevos                                                               |
| R8  | Datos que se guardan (FR-015, principio 5)                 | El email pedido vive solo en `email_changes`; la limpieza de cada 10 minutos borra los vencidos. Nada guarda el email con el que se creó la cuenta                                        |
| R9  | Estado del client y "Mi perfil" (FR-004, FR-005, FR-013)    | `GuanteraProvider` suma `pendingEmail`, `enterProfile` y `setPendingEmail`. "Mi perfil" pide su respuesta al entrar, con bloques grises, y cierra el vehículo abierto                   |
| R10 | Botón y menú de la cuenta (RN2, RN3)                       | Patrón de botón de menú de ARIA: `aria-haspopup`, `aria-expanded`, `role="menu"` con dos `menuitem` y foco que se mueve con las flechas. El panel queda montado, con `hidden` e `inert` |
| R11 | Historial y toques afuera del menú (RN3, CA4, CL7, CL10)   | Abrir el menú agrega un paso con `useConfirmHistory`. Un toque afuera se frena, se quita el paso y se repite sobre el mismo control: el historial queda como si el menú no se hubiera abierto |
| R12 | Foto genérica (RN1)                                        | Componente `Avatar` con un SVG propio en línea, colores de RN1 de v4 y tamaño en `rem`                                                                                                   |
| R13 | Ventanas "Cambiar email" y "Cambiar contraseña" (RN4, RN5) | Rutas hijas de "Mi perfil" con `Window`. Validación repetida en client y server, con dos códigos de campo nuevos. Errores en el orden de la spec                                          |
| R14 | Pantalla del enlace de cambio (FR-011, RN4, RN6)           | `#/confirmar-nuevo-email/:token`, fuera de las rutas con o sin sesión, con el formato de `AuthCard`. "Continuar" va a `#/perfil`, y la sesión decide si se ve "Mi perfil" o "Iniciá sesión" |
| R15 | Rendimiento y prueba de carga (RN8, CA27)                  | Sentencias fijas por endpoint; tres acciones nuevas en `load-test.js`, con dos contraseñas que se alternan y un buzón de prueba por dueño                                                  |
| R16 | Pruebas                                                    | Rutas contra PostgreSQL real con conteo de sentencias y carreras; menú, historial y ventanas con Testing Library y jest-axe; disposición medida en Chrome                                   |
| R17 | Lo que viene de 005                                        | T079–T118 y T136 sobre v6, los 48 px y la letra al 200 % en el celular real, el subrayado de "Editar" y T069 otra vez                                                                     |

## R1. Dónde vive el cambio de email pendiente (Key Entities, RN4)

- **Decisión**: una tabla nueva, `email_changes`, con una fila por cuenta como máximo ([data-model.md](./data-model.md#migración-0005)):
  - `account_id` es la clave y referencia a `accounts` con `ON DELETE CASCADE`: eliminar la cuenta borra el pedido (CL6).
  - `email` es el email pedido, `token_hash` el SHA-256 del enlace (`UNIQUE`, como `link_token_hash`) y `expires_at` el vencimiento de 24 horas.
  - Pedir otro cambio reemplaza la fila (`ON CONFLICT (account_id) DO UPDATE`): cambian el email, el enlace y el vencimiento, y el enlace anterior deja de servir (CL2).
  - Termina con un `DELETE`: al confirmarse, con una contraseña nueva, cuando otra cuenta se quedó con el email (RN6), si falla el envío (CL30) y en la limpieza cuando vence (R8).
- **Por qué no las columnas `link_*` de `accounts`**: esas columnas guardan un solo enlace, de confirmación o de recuperación. El cambio de email y la recuperación pueden estar pendientes a la vez, y se anulan entre sí solo cuando uno se usa (CL13, CL14). Si compartieran las columnas, pedir un enlace de recuperación anularía el cambio de email, y RN4 no lo incluye entre las formas de anularlo.
- **Por qué no tres columnas nuevas en `accounts`**: necesitarían un `CHECK` de "las tres o ninguna", como las de `link_*`, y la cascada, el reemplazo y el borrado de los vencidos son más simples sobre una fila propia. La tabla también deja claro qué se guarda solo mientras el cambio está pendiente (FR-015).
- **El email pedido no es `UNIQUE`**: dos cuentas pueden pedir el mismo email nuevo (CA19). Gana la primera que confirma, y la restricción `UNIQUE` de `accounts.email` lo garantiza (R4).

## R2. API (FR-004–FR-016)

- **Decisión**: cuatro endpoints nuevos ([contracts/api.md](./contracts/api.md)):
  - `GET /api/me/profile` 🔒: `{ email, pendingEmail }`. Lo pide "Mi perfil" al entrar y en Reintentar.
  - `POST /api/me/email-changes` 🔒: `{ email, password }` (el email nuevo y la contraseña actual). Responde `202 { pendingEmail }` después de mandar el email.
  - `POST /api/email-changes/confirmations`: `{ token }`, sin sesión. Responde `200 { email }` con el email nuevo.
  - `PUT /api/me/password` 🔒: `{ password, newPassword }`. Responde `204`.
- **Cambian por dentro, sin cambiar su contrato**: `POST /api/password-resets` (borra el cambio pendiente, R6), `POST /api/me/deletion` (la cascada borra el cambio pendiente) y la limpieza periódica (R8).
- **Códigos**: no hay códigos de error nuevos. Se reusan `emailTaken` (`409`, al pedir y al confirmar), `wrongPassword`, `tooManyAttempts`, `emailRateLimited`, `emailUnavailable` y `linkExpired`. Hay dos códigos de campo nuevos: `emailUnchanged` ("Ese ya es tu email.") y `passwordUnchanged` ("La contraseña nueva tiene que ser distinta de la actual."), y un campo nuevo en `fields`, `newPassword`.
- **Por qué un endpoint propio para "Mi perfil"**: `GET /api/me` trae una página de vehículos, que "Mi perfil" no muestra, y no trae el cambio pendiente. Sumar `pendingEmail` a `GET /api/me` haría que "Mis vehículos" lo pida sin usarlo, y que "Mi perfil" pida 12 vehículos para mostrar un email.
- **Por qué `202` al pedir el cambio**: es lo mismo que responde el reenvío de la confirmación de v2. El cambio queda pendiente hasta abrir el enlace.
- **Por qué `PUT /api/me/password`**: reemplaza la contraseña de la cuenta de la sesión. `/me/deletion` es `POST` porque no hay un recurso que se reemplace.
- **Alternativas descartadas**:
  - **Cambiar la contraseña y el email con `PATCH /api/me`**: mezcla dos acciones con reglas, errores y registros distintos en un endpoint.
  - **Confirmar el cambio con `GET` y el token en la dirección**: el token quedaría en los registros del proxy. Los enlaces de v2 ya lo mandan en el cuerpo de un `POST`.

## R3. Pedir el cambio de email (RN4, FR-014, CL1, CL11, CL17, CL30)

- **Decisión**: el server sigue el orden de errores de RN4.
  1. **Campos**, sin tocar la base: "Email nuevo" con `emailHelper.validateEmail` (RN1 de v2, también normaliza mayúsculas y espacios, CL1), y si es igual al email de la sesión, `emailUnchanged`. "Contraseña actual" vacía, `passwordRequired`. Los errores de los dos campos vuelven juntos en `400 invalidFields`, como al crear la cuenta.
  2. **Intento de RN3**: `LoginGuardDAO.reserveForAccount` (hoy `reserveForDeletion`, que pasa a usarse en las tres ventanas). Con la cuenta bloqueada no hay reserva y responde `429 tooManyAttempts` aunque la contraseña sea correcta (CL11).
  3. **Contraseña**: `PasswordService.verify` contra el hash de la reserva. Incorrecta: registra `login_failed` o `login_locked` con el email de la cuenta, como "Eliminar tu cuenta", y responde `403 wrongPassword`. Con la contraseña incorrecta no se mira si el email nuevo tiene una cuenta (RN4).
  4. **Una sentencia** (`EmailChangeDAO.request`, [data-model.md](./data-model.md#pedir-el-cambio--post-apimeemail-changes)) que:
     - borra el contador de RN3 del email de la cuenta: la contraseña correcta lo vuelve a 0, pase lo que pase después;
     - mira si el email nuevo es de una cuenta confirmada (`409 emailTaken`). Una cuenta sin confirmar no lo ocupa (CL12);
     - reserva el envío en `email_sends` con el tipo nuevo `email_change`, contado sobre el email nuevo (1 por minuto y 5 por hora, RN12 de v2). Si se pasa: `429 emailRateLimited`, y el pedido anterior sigue igual (CL17);
     - guarda o reemplaza el cambio pendiente y registra `email_change_requested` con los dos emails, solo si hubo reserva.
  5. **Envío**: `MailService.sendEmailChangeEmail` al email nuevo, con el texto de la spec. El server espera al SMTP antes de responder, como al crear la cuenta en v2. Si falla: una sentencia borra el cambio pendiente (si el enlace sigue siendo el de este pedido), devuelve la reserva y registra `email_failed`; responde `503 emailUnavailable`, que el client muestra como "No se pudo guardar." (CL30). El pedido anterior ya se había reemplazado, así que no queda ninguno.
- **Por qué una sola sentencia en el paso 4**: el contador tiene que quedar en 0 aunque el email esté ocupado o se pase el límite. Si el contador, el pedido y la reserva fueran sentencias de una transacción, el límite haría `ROLLBACK` y se llevaría también el contador a 0. En una sentencia, el pedido y el registro dependen de la reserva (`FROM r`) y el contador no depende de nada.
- **La regla del límite, escrita una vez**: `EMAIL_SEND_LIMIT_SQL` en `server/src/constants/vars.constant.ts` (como `WORK_DONE_SEARCH_SQL`) es el `ON CONFLICT (email_key, kind) DO UPDATE SET … WHERE …` de RN12 de v2, sobre el alias `e` de `email_sends`. La usan `EmailSendDAO.reserve` y `EmailChangeDAO.request`, y es un dato fijo que se interpola en el SQL, nunca un valor del dueño. El `unnest` usa el alias `x`, porque `EmailChangeDAO.request` ya tiene un CTE `t`. El tipo de envío (`EMAIL_CHANGE_KIND`) llega como parámetro, como `kind` en `EmailSendDAO.reserve`, y no escrito en el SQL.
- **Por qué se espera al SMTP**: CL30 pide que la ventana diga que no se pudo, y que "Mi perfil" nunca muestre "Te enviamos un enlace a…" si no salió nada. La recuperación de v2 manda después de responder porque no puede decir si la cuenta existe; acá la sesión ya lo dice.
- **Tocar dos veces "Enviar enlace"** (RN7): el client no manda un segundo pedido mientras espera (`pendingRef`, como en todas las ventanas). Si igual llegaran dos, el segundo dentro del minuto choca con el límite y no manda otro email. No hace falta `requestId`: repetir el pedido no crea nada nuevo, reemplaza la misma fila.
- **Alternativas descartadas**:
  - **Mandar después de responder**: no cumple CL30.
  - **Mirar el email ocupado antes de la contraseña**: diría si un email tiene cuenta a quien no sabe la contraseña (RN4).

## R4. Confirmar el cambio de email (RN4, RN6, CL3, CL12, CL14–CL16, CA19)

- **Decisión**: una sentencia (`EmailChangeDAO.confirm`, [data-model.md](./data-model.md#confirmar-el-cambio--post-apiemail-changesconfirmations)) que:
  - consume el pedido: `DELETE … WHERE token_hash = $1 AND expires_at >= now() RETURNING`. Sin fila, el enlace no sirve: `410 linkExpired` (usado, vencido, reemplazado, anulado o de una cuenta eliminada; CL6, CL16, RN6);
  - si el email nuevo es de otra cuenta confirmada, no cambia nada más: el pedido ya quedó borrado (RN6 lo anula) y responde `409 emailTaken`, que el client muestra como "No se pudo cambiar el email";
  - si no, borra la cuenta sin confirmar que tenga ese email, con sus enlaces (CL12), y después cambia el email de la cuenta. La actualización lee el resultado del borrado, así PostgreSQL la ejecuta cuando la otra fila ya no tiene el email;
  - en la misma actualización vacía `link_*`, que en una cuenta confirmada solo puede ser el enlace de recuperación: el que se mandó al email anterior deja de servir (CL14);
  - registra `email_changed` con el email anterior y el nuevo.
- **No toca las sesiones**: las sesiones abiertas siguen abiertas en todos los dispositivos (RN4, RN7). El endpoint no necesita sesión ni abre una (CL3): el enlace funciona igual en cualquier dispositivo.
- **Dos cuentas que confirman el mismo email a la vez** (CA19): las dos sentencias ven el email libre, pero la segunda que escribe `accounts.email` espera a la primera y recibe `23505` sobre `accounts_email_key`. `dbErrorHelper.isUniqueViolation` lo traduce: una segunda sentencia borra el pedido de la segunda cuenta y responde `409 emailTaken`. La primera se queda con el email (RN7).
- **El contador de RN3**: queda como está. Lo lleva cada email, y el email anterior queda libre (RN10 de v2).
- **Alternativas descartadas**:
  - **Borrar la cuenta sin confirmar y actualizar en dos sentencias de una transacción**: hace lo mismo con una sentencia más y con un estado intermedio sin necesidad.
  - **Abrir la sesión al confirmar, como en v2**: la spec lo descarta (Assumptions).

## R5. Cambiar la contraseña (RN5, RN7, CA20–CA24, CL5, CL11, CL18, CL28)

- **Decisión**:
  1. **Campos**, sin tocar la base: la actual, `passwordRequired` si está vacía. La nueva: si las dos tienen valor y, normalizadas en NFC, son iguales, `passwordUnchanged` en `newPassword`, también si la nueva es corta o larga (aclaración del 2026-12-05); si no, las reglas de RN2 de v2 (`passwordHelper.validateNewPassword`). No suma un intento ni dice si la actual es correcta (CL18).
  2. **Intento de RN3** con `reserveForAccount` y **verificación**, como en R3. Incorrecta: `403 wrongPassword`.
  3. **Hash nuevo** con argon2id y **una sentencia** (`AccountDAO.changePassword`) que solo escribe si el hash de la cuenta sigue siendo el que se verificó, y en ese caso:
     - guarda el hash nuevo y vacía `link_*` (el enlace de recuperación deja de servir, CA24);
     - borra las sesiones de la cuenta salvo la de este pedido (RN5);
     - borra el cambio de email pendiente (CL5);
     - borra el contador de RN3 y registra `password_changed`.
  4. Si la sentencia no escribió, otra contraseña nueva ganó en el mismo momento y la sesión de este pedido ya se cerró: `401 sessionClosed`, y el client va a "Iniciá sesión" con "Tu sesión se cerró…" (CL28).
- **Por qué comparar el hash en el `WHERE`**: en `READ COMMITTED`, la segunda sentencia espera el bloqueo de la fila y vuelve a evaluar su `WHERE` contra la fila nueva: el hash ya no es el verificado y no escribe. Mirar que la sesión todavía exista no alcanza, porque una subconsulta usa la foto del comienzo de la sentencia y seguiría viéndola. Es una sola sentencia atómica, como pide CLAUDE.md.
- **Sin email**: cambiar la contraseña no manda nada (RN5).
- **La sesión de este dispositivo**: sigue abierta, con la misma cookie. No hace falta renovarla. La sentencia la reconoce por `tokenHelper.hashToken(request.sessionToken)`, el token que ya guarda el plugin de sesión: `SessionAccount` no cambia.

## R6. La recuperación y el cambio de email se anulan entre sí (CL13, CL14)

- **Decisión**:
  - `AccountDAO.applyPasswordReset` suma un `DELETE FROM email_changes` a su sentencia: crear una contraseña con el enlace de recuperación anula el cambio pendiente (CL13).
  - La confirmación del cambio vacía `link_*` (R4): el enlace de recuperación que se mandó al email anterior deja de servir (CL14).
- **Lo que no anula nada**: pedir un enlace de recuperación no toca el cambio pendiente, y pedir un cambio de email no toca el enlace de recuperación. Solo se anulan cuando uno de los dos se usa (aclaración del 2026-12-05).

## R7. Registro de actividad (FR-015, SC-010, RN13 de v2)

- **Decisión**:
  - Columna nueva `activity_log.new_email text`. Un `CHECK` exige que la tengan `email_change_requested` y `email_changed`, y que ningún otro evento la tenga: los demás siguen con un email como máximo (Key Entities).
  - Eventos nuevos en el `CHECK` de `event`: `email_change_requested` (`email` de la cuenta y `new_email` pedido), `email_changed` (`email` anterior y `new_email` nuevo) y `password_changed` (`email` de la cuenta). Todos con la dirección IP.
  - Un envío fallido registra `email_failed` con el email al que no se pudo mandar, como en v2.
  - Las contraseñas incorrectas en las ventanas registran `login_failed` o `login_locked`, como "Eliminar tu cuenta".
  - Ninguno guarda contraseñas, hashes ni enlaces. La limpieza los borra a los 30 días, como a todos.
- **Por qué una columna y no dos filas**: "email cambiado" tiene que unir el email anterior con el nuevo (aclaración del 2026-12-05). En dos filas, unirlas dependería del momento y de la IP.

## R8. Datos que se guardan (FR-015, FR-016, principio 5)

- **Decisión**:
  - El email pedido vive solo en `email_changes`, y la fila se borra al terminar el cambio (R1). Los vencidos los borra la limpieza que corre cada 10 minutos (`CleanupDAO.deleteExpired` suma `DELETE FROM email_changes WHERE expires_at < now()`), así que desaparecen antes de la hora siguiente (Key Entities).
  - "Mi perfil" ya no muestra un pedido vencido aunque la limpieza no haya pasado: `GET /api/me/profile` filtra por `expires_at >= now()` (CL4, CL23).
  - La cuenta guarda solo su email actual. Nada guarda el email con el que se creó ni los anteriores; solo el registro los une, durante 30 días (aclaración del 2026-12-05).
  - El servicio de envío de emails recibe solo el email nuevo y el enlace (FR-016).
  - Copias de seguridad: `email_changes` va en el volcado diario como el resto de la base. El email anterior y los pedidos desaparecen de las copias cuando estas rotan, en 30 días como máximo (Assumptions, RN11 de v2). Si se restaura una copia, la limpieza borra los pedidos vencidos en 10 minutos.

## R9. Estado del client y "Mi perfil" (FR-004, FR-005, FR-013, CL4, CL19, CL20, CL23)

- **Decisión**:
  - `GuanteraProvider` suma a su estado `pendingEmail: string | null` y tres funciones ([data-model.md](./data-model.md#estado-del-client)):
    - `enterProfile()`: cierra el vehículo abierto (como `enterMyVehicles`), pide `GET /api/me/profile` con su propio número de pedido y, con la respuesta más nueva, guarda `email` y `pendingEmail`. Devuelve `ok`, `network` o `sessionClosed`.
    - `setPendingEmail(email | null)`: la usan las ventanas al terminar. Sube el número de pedido, así una respuesta de "Mi perfil" pedida antes no borra el aviso.
    - `endSession` y `reload` vuelven `pendingEmail` a `null`.
  - `ProfilePage` tiene su estado de carga, como "Mis vehículos": `loading` (encabezado, "← Mis vehículos", el título y `ProfileSkeleton` con "Cargando…"), `error` ("No se pudo cargar." con Reintentar, que llama otra vez a `enterProfile`) y `ready`.
  - `AccountRoute`, mientras carga la sesión en `#/perfil`, dibuja lo mismo que la pantalla cargando. Además descarta la lista recién pedida en "Mi perfil", como ya hace en la pantalla de un vehículo, así "Mis vehículos" se pide otra vez al volver.
- **Por qué en el provider**: `email` ya vive ahí y el menú lo usa; "Mi perfil" lo actualiza (CL15, escenario 9 de la User Story 4). Las ventanas son rutas hijas que cambian el aviso de la pantalla de abajo, como las ventanas de services cambian la lista del vehículo.
- **Por qué cerrar el vehículo abierto**: desde la pantalla de un vehículo se llega a "Mi perfil" por el menú, y Atrás vuelve a esa pantalla. Si el vehículo siguiera en el provider, se vería con la búsqueda anterior, que no está en la dirección. Cerrado, la pantalla se arma otra vez con la dirección, como manda [005].
- **Lo que no se guarda**: nada se guarda en el navegador. El aviso del cambio pendiente sale siempre del server, así se ve igual en todos los dispositivos (escenario 11 de la User Story 4).

## R10. Botón y menú de la cuenta (RN2, RN3, CA2, CA3, CA5, CA6, CA8, CA26, CL29)

- **Decisión**: el patrón "botón de menú" de las prácticas de ARIA (APG), con lo que pide la spec y nada más:
  - **Botón** (`id="account-menu-button"`): `aria-label="Menú de la cuenta"`, `aria-haspopup="menu"`, `aria-expanded` y `aria-controls`. Adentro, `Avatar` y `ChevronDown` de `lucide-react` (la flecha del filtro por año), los dos con `aria-hidden`. El lector anuncia "Menú de la cuenta, botón de menú, contraído" o "expandido" (CA6).
  - **Panel**: el email en un `<p>` y, después de la línea, una lista `role="menu"` con `aria-labelledby` apuntando al email. "Mi perfil" es un `<Link role="menuitem">` (lo que navega es un enlace, CLAUDE.md) y "Cerrar sesión" un `<button role="menuitem">`. Al abrirse, el lector anuncia el email y las dos opciones (RN3). El email se corta con "…" solo a la vista: el lector lo lee entero (CA8).
  - **Foco**: al abrirse, también con el mouse, el foco va a "Mi perfil". Las opciones tienen `tabIndex={-1}` y las flechas arriba y abajo pasan de una a otra, dando la vuelta. Escape cierra y devuelve el foco al botón.
  - **Tab** (CA5): el menú se cierra en el mismo evento (`flushSync`) y el foco pasa al botón sin cancelar el Tab del navegador, que sigue desde el botón hasta el próximo elemento de la pantalla.
  - **Panel siempre montado**: cerrado lleva `hidden` e `inert`. `inert` lo saca del orden del foco en el mismo momento, aunque la transición de salida todavía se vea.
  - **Transición** (RN11 de v4, CL29): opacidad con `--duration`, `@starting-style` para la entrada y `transition-behavior: allow-discrete` sobre `display` para la salida. Con `prefers-reduced-motion`, `--duration` ya es 0. Los navegadores de los últimos 2 años lo soportan (Assumptions de v1).
  - **Al instante** (CA26): el email viene del provider; el menú no pide nada.
- **Foco visible en las opciones**: además del fondo #EDEEF1 de la spec, las opciones muestran con `:focus-visible` el anillo azul de foco de Guantera (RN5 de v4), por dentro. El fondo solo da 1,2 a 1 contra el blanco, y WCAG 1.4.11 pide 3 a 1 para mostrar el foco. Dentro del encabezado el anillo es blanco, así que el panel lo vuelve azul.
- **Lo que no se suma**: Home, End, abrir con la flecha abajo y buscar por letra, que el APG propone, no están en la spec (principio 3).

## R11. Historial y toques afuera del menú (RN3, CA3, CA4, CL7, CL10, CL25, escenario 4 de la User Story 1)

- **Decisión**:
  - **Abrir** agrega un paso con `useConfirmHistory(open, close)`: la misma dirección con el estado `{ confirm: true }`, como las confirmaciones de v4. Atrás vuelve al paso anterior y cierra el menú sin salir de la pantalla (CA4). `useListAddress` ya no reescribe la dirección en un paso de confirmación.
  - **Cerrar** de cualquier otra forma (Escape, el botón otra vez, Tab, un lugar vacío, "Cerrar sesión") llama a `release()`, que quita el paso con `navigate(-1)`. Atrás nunca vuelve a abrir el menú (CL10).
  - **"Mi perfil"** es un `<Link replace>`: reemplaza el paso del menú por `#/perfil`, así Atrás desde "Mi perfil" vuelve a la pantalla donde se abrió el menú. El cambio de dirección cierra el menú. En "Mi perfil" mismo, la opción no navega: cierra y quita el paso (CL25).
  - **"Cerrar sesión"**: cierra, quita el paso y después cierra la sesión, como hoy. Sin conexión, el mensaje del encabezado (CL27).
  - **Toque afuera** (CL7, aclaración del 2026-12-05): mientras el menú está abierto, un oyente de `click` en `document`, en la fase de captura, ve los toques fuera del panel y del botón. Frena el toque (`preventDefault` y `stopPropagation`), cierra, espera a que `release()` quite el paso y después repite el toque sobre el mismo control con `element.click()`: el enlace, el botón o la etiqueta más cercana (`closest`), si sigue en la pantalla. Un campo ya recibió el foco con el toque. En un lugar vacío, solo cierra.
  - **`useConfirmHistory`**, más firme: si el paso llega a la dirección cuando el menú ya se cerró (abrir y cerrar enseguida), lo quita en ese momento, y `release()` espera a que llegue el paso que está en camino. Así ningún paso queda de más.
- **Por qué repetir el toque en lugar de dejarlo pasar**: quitar el paso con `navigate(-1)` es asincrónico. Si el toque siguiera de largo, un enlace agregaría su dirección encima del paso del menú (Atrás tendría que tocarse dos veces, como el error de "Volver" de v3), y un botón del paginador reescribiría con `replace` el paso que se está quitando. Primero quitar el paso y después hacer lo que se tocó deja el historial igual que si el menú no se hubiera abierto, con un solo toque para el dueño.
- **Alternativas descartadas**:
  - **Una capa transparente que tape la pantalla**: el toque solo cerraría el menú y habría que tocar otra vez (contradice la aclaración del 2026-12-05).
  - **`popover="auto"`**: cierra solo al tocar afuera y con Escape, pero no maneja el historial (CA4), y Atrás en la computadora o en el iPhone saldría de la pantalla.
  - **`CloseWatcher`**: cubre el Atrás de Android, no el del navegador ni el gesto del iPhone.
  - **Reemplazar en lugar de quitar** (navegar con `replace` desde el paso del menú): sirve para "Mi perfil", pero un enlace cualquiera de la pantalla no sabe que tiene que reemplazar.

## R12. Foto genérica (RN1, CA13, SC-009)

- **Decisión**: componente `Avatar` (`components/Avatar/`) con un SVG en línea, dibujado para Guantera: un círculo `--color-line` (#DCDDE1) y la silueta de cabeza y hombros en `--color-ink-muted` (#5C6370), recortada por el círculo. Lleva `aria-hidden="true"` y no tiene texto (RN1). Prop `size`: `"header"` (40 px, `--avatar-size-header: 2.5rem`) o `"profile"` (96 px, `--avatar-size-profile: 6rem`). En `rem`, crece con la letra (RN2 de v4).
- **El `id` del recorte**: el `clipPath` del SVG toma su `id` de `useId()`. Con "Mi perfil" abierta hay dos fotos en la pantalla (el encabezado y el perfil), y dos `id` iguales son un error de axe (`duplicate-id`).
- **Por qué no un ícono de `lucide-react`**: la spec la define como un dibujo propio, no como un ícono de la colección (Assumptions), y los íconos de línea no tienen el círculo relleno. Es la única excepción a "íconos solo de `lucide-react`".
- **Contraste**: los de RN1 de la spec, con los colores de RN1 de v4. SC-009 lo mide con el verificador de contraste.

## R13. Ventanas "Cambiar email" y "Cambiar contraseña" (RN4, RN5, FR-006, FR-007, FR-010, CA16–CA18, CA21–CA23, CL8, CL11, CL18, CL19)

- **Decisión**:
  - **Rutas**: `#/perfil/email` (`ChangeEmailPage`), `#/perfil/contrasena` (`ChangePasswordPage`) y `#/perfil/eliminar-cuenta` (`DeleteAccountPage`, que solo cambia de lugar), hijas de `ProfilePage` y dentro de `Window`. "Mi perfil" las abre con `<Link>` con las clases de `Action`, y al cerrarse con `goBack("/perfil")` el foco vuelve al botón que las abrió (`returnFocusIds`). Actualizar con una abierta la vuelve a abrir con los campos vacíos (CL19).
  - **Campos**:
    - "Email nuevo": `TextField` de texto con `inputMode="email"`, como los emails de v5, sin mayúscula ni corrector, y `autoComplete="email"`. No es `username` porque el gestor de contraseñas completaría el email actual, que da "Ese ya es tu email.".
    - "Contraseña actual": `PasswordField` con `autoComplete="current-password"`.
    - "Contraseña nueva": `PasswordField` con `autoComplete="new-password"` y la pista "Entre 8 y 64 caracteres.".
  - **Validación repetida** en el client con dos helpers puros: `validateEmailChange(email, password, currentEmail)` y `validatePasswordChange(password, newPassword)`, que devuelven los errores de cada campo con las mismas reglas que el server (R3, R5). Lo que se puede decir sin la base se dice sin enviar nada (RN4, CL18).
  - **Mensajes**: los de campo, en la línea del campo, con el foco en el primero que tiene error. `tooManyAttempts`, `emailRateLimited` y `saveError` al lado de los botones, como en "Eliminar tu cuenta". `sessionClosed` lleva a "Iniciá sesión" con su mensaje (CL20).
  - **Al terminar**: "Cambiar email" llama a `setPendingEmail` con el email de la respuesta y se cierra; el aviso de la tarjeta está en una región `role="status"`, que el lector anuncia (RN4). "Cambiar contraseña" llama a `setPendingEmail(null)`, muestra el aviso "Contraseña actualizada." y se cierra (FR-012).
- **Sin conexión o con el SMTP caído** (CL8, CL30): `apiService` ya trata `5xx` como falta de conexión, así que `emailUnavailable` da "No se pudo guardar. Revisá tu conexión e intentá de nuevo." sin código nuevo en el client. Lo escrito no se borra.
- **El aviso anterior con el SMTP caído** (CL30, aclaración del 2026-12-05): si había un cambio pendiente, el server ya lo borró al fallar el envío, y el aviso de "Mi perfil" tiene que desaparecer en ese momento. El client no distingue el SMTP caído de la falta de conexión, así que después de "No se pudo guardar…" "Cambiar email" pide otra vez "Mi perfil" (`enterProfile()`, sin esperarlo y sin tocar lo escrito ni el mensaje): con el SMTP caído la respuesta trae `pendingEmail` `null` y el aviso se va; sin conexión el pedido también falla y el aviso queda como estaba.

## R14. Pantalla del enlace de cambio de email (FR-011, RN4, RN6, CL3, CL15, CL16)

- **Decisión**:
  - **Dirección**: `#/confirmar-nuevo-email/:token` (`EMAIL_CHANGE_LINK_PATH` en el server), fuera de `GuestRoute` y de `AccountRoute`, como los enlaces de v2: se ve igual con sesión y sin ella.
  - **`EmailChangeLinkPage`**: al abrirse pide la confirmación una sola vez por token (`StrictMode` monta dos veces). Mientras espera, `AuthCard` con su bloque gris; después:
    - `200`: "Email actualizado" con "Desde ahora entrás con [email].", el email de la respuesta;
    - `410 linkExpired` o `400 invalidPayload`: "Este enlace ya no sirve" con su texto (RN6);
    - `409 emailTaken`: "No se pudo cambiar el email" con "Ese email ya lo usa otra cuenta.";
    - sin conexión: "No se pudo cargar." con Reintentar, como los otros enlaces.
  - **"Continuar"**: un `<Link to="/perfil" replace>` con las clases de `Action variant="primary"`. Con sesión, `AccountRoute` muestra "Mi perfil", que pide la cuenta otra vez y muestra el email nuevo, también en el menú. Sin sesión, `AccountRoute` lleva a "Iniciá sesión" (CL3). Con la sesión de otra cuenta, se ve el "Mi perfil" de esa sesión (CL15).
- **Por qué la pantalla no cambia el email del provider**: la sesión del dispositivo puede ser de otra cuenta (CL15). "Mi perfil" lo trae del server.

## R15. Rendimiento y prueba de carga (RN8, CA27, SC-001, SC-002)

- **Decisión**:
  - **Sentencias fijas** por endpoint ([contracts/api.md](./contracts/api.md#consultas-por-endpoint)): S + 1 para "Mi perfil", S + 2 (+1 si falla el SMTP) para pedir el cambio, 1 (+1 en una carrera) para confirmarlo y S + 2 para la contraseña. Ninguna depende de los vehículos ni de los services.
  - **Costo**: "Mi perfil" es una lectura por la clave. Pedir el cambio hace un argon2id y espera al SMTP, como crear la cuenta en v2. Cambiar la contraseña hace dos argon2id (verificar y el hash nuevo), con los parámetros de v2.
  - **`load-test.js`**: al final de cada vuelta, tres acciones con su umbral del 95 % por debajo de 1 s y sus chequeos:
    - `profile`: `GET /api/me/profile`; el email es el del dueño y `pendingEmail` es `null` o su buzón;
    - `emailChange`: `POST /api/me/email-changes` a `cambio-NNNN@guantera.test`, propio de cada dueño, sin abrir el enlace; `202` con ese email;
    - `passwordChange`: `PUT /api/me/password` de la contraseña de la vuelta a la otra; `204`. La vuelta siguiente inicia sesión con la nueva.
  - **Dos contraseñas**: `LOAD_PASSWORD` y la misma con `-2` al final, así no hace falta otra variable. `seed.ts` vuelve a crear las cuentas con `LOAD_PASSWORD`.
  - **Límite de emails**: cada vuelta dura más de 5 minutos (las pausas de 30 s), y la prueba dura 10 minutos: cada buzón recibe 3 emails como máximo, por debajo de 1 por minuto y 5 por hora (Assumptions).
  - **Correo de prueba**: el server de la prueba manda a un SMTP de prueba (Mailpit), nunca a casillas reales. El README lo dice junto al perfil de la prueba.

## R16. Pruebas

- **Server** (Jest con `app.inject()` contra PostgreSQL real):
  - **Rutas nuevas**: cada respuesta y cada error de [contracts/api.md](./contracts/api.md), con el orden de errores de RN4 (la contraseña incorrecta no dice si el email tiene cuenta), "Ese ya es tu email." con mayúsculas y espacios (CL1), el límite de 1 por minuto con el pedido anterior intacto (CL17), el envío fallido con el `Mailer` de prueba (CL30) y el bloqueo compartido: 3 inicios de sesión fallidos y 2 en las ventanas bloquean (CA23).
  - **Confirmación**: enlace usado, vencido (con `expires_at` en el pasado), reemplazado, anulado por una contraseña nueva y de una cuenta eliminada; la cuenta sin confirmar que se borra (CL12); el enlace de recuperación que deja de servir (CL14); las sesiones que siguen abiertas.
  - **Carreras**: dos cuentas que confirman el mismo email en paralelo (CA19) y dos cambios de contraseña de la misma cuenta en paralelo (CL28), con dos conexiones del pool.
  - **Sesiones y enlaces**: después de cambiar la contraseña, la sesión que la cambió sigue y la otra da `401 sessionClosed`; la recuperación y el cambio de email pedidos antes dan `410`.
  - **Registro**: los tres eventos, `new_email` solo donde corresponde, sin contraseñas ni enlaces.
  - **Conteo de sentencias** de cada endpoint, con `countQueries`. La limpieza borra los pedidos vencidos. La migración `0005` corre sobre una base con datos de v5.
- **Client** (Jest, Testing Library, jest-axe, `renderAppStrict` para montar la app en una dirección):
  - **`AccountMenu`**: abrir y cerrar de todas las formas de RN3, el foco, las flechas, Tab, los atributos de ARIA, `hidden` e `inert`; la cantidad de pasos del historial después de cada forma de cerrar (Atrás una vez sale de la pantalla); el toque sobre una tarjeta, "Guantera" y un botón del paginador con el menú abierto (un solo toque, sin pasos de más); "Mi perfil" desde "Mi perfil" (CL25); abrir y cerrar enseguida.
  - **Pantallas y ventanas**: `ProfilePage` en sus tres estados y con un pedido pendiente; las dos ventanas con cada error y cada respuesta; `EmailChangeLinkPage` en sus cinco estados; `#/eliminar-cuenta` lleva a "Mis vehículos" (CL24) y "Mis vehículos" ya no tiene "Eliminar cuenta" (CA10). jest-axe en todas.
  - **Provider**: `enterProfile` con la respuesta más nueva, `setPendingEmail` que gana a una respuesta vieja, y `endSession`.
  - **Helpers**: `validateEmailChange` y `validatePasswordChange` con los mismos casos que el server.
- **Lo que jsdom no ve**: la disposición a 320 px con la letra al 200 %, la transición del menú, la sombra y el anillo blanco se miden en Chrome de escritorio con `<iframe>` del mismo origen, como en [005] (T137 y T138 de 005).

## R17. Lo que viene de 005

- **Decisión**: se hacen sobre v6 ([quickstart.md](./quickstart.md#verificaciones-que-vienen-de-005)):
  - T079–T118 y T136 de [tasks.md de v5](../005-listas-paginadas/tasks.md), que incluyen las de v4, v3 y v2;
  - los 48 px de alto con pantalla táctil y la letra al 200 % en el celular real, sumando el botón de la cuenta y las opciones del menú;
  - el subrayado de "Editar" al cerrar su ventana en el celular;
  - T069: `nplus1 scan` otra vez. Si todavía no ve las rutas con `prefix: "/api"`, el N+1 lo siguen controlando ESLint y los tests que cuentan sentencias.
- **Cómo leer los escenarios viejos en v6**: el email y "Cerrar sesión" están en el menú de la cuenta, y "Eliminar cuenta" en "Mi perfil" (`#/perfil/eliminar-cuenta`). El quickstart tiene la tabla.
