# Contrato: interfaz (cambios sobre v1)

**Implementa**: FR-001–FR-012, FR-014–FR-018, FR-022, FR-025 · User Stories 1–6 · CL1–CL33 · **Decisiones**: [research R9, R18, R23–R25](../research.md) · **Base**: [contracts/ui.md de v1](../../001-libreta-services/contracts/ui.md)

Todo lo del contrato de v1 sigue vigente: P1–P4, la confirmación, la lista, la libreta y la tabla de accesibilidad. Este documento dice solo qué cambia y qué se agrega. Las llamadas a la API están en [contracts/api.md](./api.md).

## Textos

Todos están en `client/src/constants/texts.ts`, copiados tal cual de la spec (FR-022). El test de textos de v1 se amplía con esta tabla.

### Se sacan

`storageNotice` (FR-014 de v1) y `storageError` (FR-016 de v1).

### Se agregan: mensajes

| Clave                     | Texto                                                                                                                                            | Origen            |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------- |
| `emailRequired`           | Ingresá tu email.                                                                                                                                | RN1               |
| `emailInvalid`            | El email no es válido.                                                                                                                           | RN1               |
| `emailTaken`              | Ya existe una cuenta con ese email.                                                                                                              | RN1, CA4          |
| `passwordRequired`        | Ingresá tu contraseña.                                                                                                                           | RN2, RN9          |
| `passwordTooShort`        | La contraseña tiene que tener al menos 8 caracteres.                                                                                             | RN2, CA3          |
| `passwordTooLong`         | La contraseña puede tener hasta 64 caracteres.                                                                                                   | RN2               |
| `invalidCredentials`      | Email o contraseña incorrectos.                                                                                                                  | RN3, CA7          |
| `tooManyAttempts`         | Demasiados intentos. Probá de nuevo en 15 minutos.                                                                                               | RN3, CA8, CL30    |
| `resetRequested`          | Si existe una cuenta con ese email, te enviamos un enlace para crear una contraseña nueva.                                                       | RN4, CA9          |
| `linkExpired`             | El enlace venció. Pedí uno nuevo.                                                                                                                | RN4, RN10         |
| `passwordReset`           | Listo. Ya podés entrar con tu contraseña nueva.                                                                                                  | RN4, CA9          |
| `sessionClosed`           | Tu sesión se cerró. Iniciá sesión de nuevo.                                                                                                      | FR-010, RN5       |
| `wrongPassword`           | La contraseña es incorrecta.                                                                                                                     | RN9               |
| `accountDeleted`          | Tu cuenta fue eliminada.                                                                                                                         | RN9, CA13         |
| `serviceDeletedElsewhere` | Este service fue eliminado desde otro dispositivo.                                                                                               | RN7, CL5          |
| `vehicleDeletedElsewhere` | Este vehículo fue eliminado desde otro dispositivo.                                                                                              | RN7               |
| `saveError`               | No se pudo guardar. Revisá tu conexión e intentá de nuevo.                                                                                       | FR-018, CA18, CL6 |
| `loadError`               | No se pudo cargar. Revisá tu conexión e intentá de nuevo.                                                                                        | FR-018, CL27      |
| `downloadError`           | No se pudo descargar la libreta. Revisá tu conexión e intentá de nuevo.                                                                          | FR-018, CL33      |
| `notFound`                | No encontramos lo que buscás.                                                                                                                    | FR-016, CL7       |
| `confirmSent(email)`      | Te enviamos un enlace a [email]. Tocalo para entrar a Guantera. Si no lo ves, revisá el correo no deseado.                                       | RN10, CA2         |
| `confirmPending(email)`   | Todavía no confirmaste tu email. Revisá el enlace que te mandamos a [email] o pedí uno nuevo.                                                    | RN10              |
| `confirmResent(email)`    | Te enviamos un enlace nuevo a [email].                                                                                                           | RN10              |
| `emailRateLimited`        | Esperá unos minutos para pedir otro enlace.                                                                                                      | RN12              |
| `signedInAs(email)`       | Entraste como [email]                                                                                                                            | FR-012            |
| `privacyNotice`           | Usamos tu email solo para tu cuenta y para mandarte los enlaces de Guantera. Podés eliminar tu cuenta cuando quieras.                            | FR-011            |
| `deleteAccountQuestion`   | ¿Eliminar tu cuenta? Se borran tu email, el vehículo y todos sus services. No se puede deshacer. Si querés una copia, descargá la libreta antes. | RN9, CA13         |

### Se agregan: esperas (FR-025)

| Clave             | Texto              | Dónde                                                                    |
| ----------------- | ------------------ | ------------------------------------------------------------------------ |
| `saving`          | Guardando…         | Guardar en P1, P3, P4 y en Creá una contraseña nueva                     |
| `signingIn`       | Entrando…          | Entrar                                                                   |
| `creatingAccount` | Creando la cuenta… | Crear cuenta                                                             |
| `sending`         | Enviando…          | Enviar enlace y Reenviar el enlace                                       |
| `deleting`        | Eliminando…        | Eliminar, en la confirmación de v1, y Eliminar cuenta                    |
| `loading`         | Cargando…          | Mientras se carga la lista y mientras se procesan los enlaces de L4 y L6 |

`building` ("Armando la libreta…") de v1 sigue igual. Cerrar sesión no tiene texto de espera en la spec: mientras espera, el botón lleva `aria-disabled="true"` e ignora los toques, sin cambiar el texto.

### Se agregan: títulos, campos, botones y enlaces

| Clave                                  | Texto                                                  |
| -------------------------------------- | ------------------------------------------------------ |
| `loginTitle`                           | Iniciá sesión                                          |
| `signupTitle`                          | Creá tu cuenta                                         |
| `confirmTitle`                         | Confirmá tu email                                      |
| `recoverTitle`                         | Recuperá tu contraseña                                 |
| `newPasswordTitle`                     | Creá una contraseña nueva                              |
| `deleteAccountTitle` / `deleteAccount` | Eliminar cuenta (título, botón de P1/P2 y botón de L7) |
| `emailLabel` / `passwordLabel`         | Email / Contraseña                                     |
| `newPasswordLabel`                     | Contraseña nueva                                       |
| `passwordHint`                         | Entre 8 y 64 caracteres.                               |
| `login`                                | Entrar                                                 |
| `createAccount`                        | Crear cuenta                                           |
| `sendLink`                             | Enviar enlace                                          |
| `resendLink`                           | Reenviar el enlace                                     |
| `requestAnotherLink`                   | Pedir otro enlace                                      |
| `signIn`                               | Iniciar sesión                                         |
| `retry`                                | Reintentar                                             |
| `goHome`                               | Ir al inicio                                           |
| `logout`                               | Cerrar sesión                                          |
| `show` / `hide`                        | Mostrar / Ocultar                                      |
| `createAccountLink`                    | Crear una cuenta                                       |
| `forgotPasswordLink`                   | Me olvidé la contraseña                                |
| `haveAccountLink`                      | Ya tengo cuenta                                        |
| `backToLogin`                          | Volver a iniciar sesión                                |

## Rutas

Siguen con `HashRouter` y en español (R12 de v1).

| Ruta                        | Acceso                      | Pantalla                                                                                     |
| --------------------------- | --------------------------- | -------------------------------------------------------------------------------------------- |
| `#/iniciar-sesion`          | Sin sesión (`GuestRoute`)   | L1 Iniciá sesión                                                                             |
| `#/crear-cuenta`            | Sin sesión                  | L2 Creá tu cuenta                                                                            |
| `#/confirma-tu-email`       | Sin sesión                  | L3 Confirmá tu email. Necesita el email en `location.state`; sin él, va a `#/iniciar-sesion` |
| `#/recuperar-contrasena`    | Sin sesión                  | L5 Recuperá tu contraseña                                                                    |
| `#/confirmar-email/:token`  | Con o sin sesión            | L4 Enlace de confirmación                                                                    |
| `#/contrasena-nueva/:token` | Con o sin sesión            | L6 Creá una contraseña nueva                                                                 |
| `#/`                        | Con sesión (`AccountRoute`) | P1 Patente o P2 Principal, según haya vehículo (como en v1)                                  |
| `#/services/nuevo`          | Con sesión y vehículo       | P3, para cargar                                                                              |
| `#/services/:id/editar`     | Con sesión y vehículo       | P3, para editar. Si el service no está en la cuenta → L8                                     |
| `#/patente/corregir`        | Con sesión y vehículo       | P4                                                                                           |
| `#/eliminar-cuenta`         | Con sesión                  | L7 Eliminar cuenta                                                                           |
| cualquier otra              | —                           | Con sesión, a `#/`. Sin sesión, a `#/iniciar-sesion`                                         |

- **`AccountRoute`**: sin sesión, va a `#/iniciar-sesion` con `replace` (FR-007). Mientras se resuelve la sesión al abrir, se ve `loading`.
- **`GuestRoute`**: con sesión, va a `#/` (FR-007).
- **`VehicleRoute`** de v1 sigue igual, adentro de `AccountRoute`.
- **Después de entrar**, ya sea por L1 o por L4, siempre se va a `#/`, que muestra P1 o P2 (FR-007).
- **Al cerrar la sesión**, por Cerrar sesión, `sessionClosed`, L7 o L6, se limpia el estado y se navega con `replace`. Atrás nunca muestra datos (FR-004, US4 escenario 2).

## Al abrir Guantera

1. `GuanteraProvider` llama a `GET /api/me`. Mientras espera, `AccountRoute` muestra `loading` en `role="status"`.
2. Según la respuesta:
   - `200`: se guarda `{ email, vehicle }` y se ve la ruta pedida.
   - `401 noSession`: se va a L1 sin mensaje.
   - `401 sessionClosed`: se va a L1 con `sessionClosed` (CL8).
   - Sin conexión o `5xx`: se ve `loadError` con el botón `retry`, que repite el paso 1 (CL27).

## Pantallas nuevas

Todas tienen un `<h1>` con `tabIndex={-1}` que recibe el foco al llegar (R18 de v1). Usan `<form noValidate>`, validan al tocar el botón y muestran cada error al lado de su campo, con `aria-invalid` y `aria-describedby`. El foco va al primer campo con error (FR-001). Los mensajes que no son de un campo van en `role="alert"` (errores) o `role="status"` (confirmaciones).

### Campos de email y contraseña

- **Email**: `TextField` con `type="email"`, `autocomplete="username"`, `autocapitalize="none"`, `autocorrect="off"` y `spellcheck={false}`. Antes de validar y de mandar, se le sacan los espacios y se pasa a minúsculas (RN1, CL1).
- **Contraseña** (`PasswordField`): un `<input>` con `type="password"`, más el botón `show` / `hide` con `aria-controls`. Su nombre cambia entre Mostrar y Ocultar, por eso no lleva `aria-pressed`. El botón cambia el `type` a `text` y vuelve, sin mover el foco ni borrar lo escrito. Se puede pegar y autocompletar (FR-009, CL20). `autocomplete` vale `current-password` en L1 y L7, y `new-password` en L2 y L6. No se recorta ni se corta lo escrito (RN2).

### L1 Iniciá sesión (User Story 2, CA1, CA7, CA8)

- `<h1>` `loginTitle`. Campos `emailLabel` y `passwordLabel`. Botón `login` (submit, pendiente `signingIn`). Enlaces `createAccountLink` → L2 y `forgotPasswordLink` → L5.
- Arriba del formulario, un `role="status"` o `role="alert"` muestra el mensaje con el que se llegó: `sessionClosed`, `passwordReset` o `accountDeleted`.
- **Antes de mandar** se valida `emailRequired`, `emailInvalid` y `passwordRequired`. El largo de la contraseña no se controla al iniciar sesión.
- **Resultados**:
  - `200`: se va a `#/`.
  - `invalidCredentials` o `tooManyAttempts`: el texto en `role="alert"`, y la contraseña queda escrita.
  - `emailNotConfirmed`: se va a L3 con `confirmPending(email)`.
  - Sin conexión: `saveError`.

### L2 Creá tu cuenta (User Story 1, CA2–CA4)

- `<h1>` `signupTitle`. Campo `emailLabel`. Campo `passwordLabel` con la ayuda visible `passwordHint` (`aria-describedby`). Botón `createAccount` (pendiente `creatingAccount`). Debajo del botón, `<p>` `privacyNotice` (FR-011). Enlace `haveAccountLink` → L1.
- **Antes de mandar** se validan los dos campos a la vez (FR-001): `emailRequired` o `emailInvalid`, y `passwordRequired`, `passwordTooShort` o `passwordTooLong`, contando grafemas (research R10).
- **Resultados**:
  - `201`: se va a L3 con `confirmSent(email)`.
  - `emailTaken`: al lado del campo email.
  - `emailRateLimited`: en `role="alert"`.
  - Sin conexión o `emailUnavailable`: `saveError`.

### L3 Confirmá tu email (RN10)

- `<h1>` `confirmTitle`. Un `<p>` con `confirmSent(email)` (si se llegó desde L2) o `confirmPending(email)` (si se llegó desde L1). Botón `resendLink` (pendiente `sending`). Enlace `backToLogin` → L1.
- **Reenviar el enlace**:
  - `202`: `confirmResent(email)` en `role="status"`.
  - `emailRateLimited`: en `role="alert"` (RN12, User Story 1 escenario 14).
  - Sin conexión o `emailUnavailable`: `saveError`.

### L4 Enlace de confirmación (`#/confirmar-email/:token`)

- Al abrirse, llama a `POST /api/accounts/confirmations` una sola vez, también en `StrictMode`. Mientras espera, se ven el `<h1>` `confirmTitle` y `loading` en `role="status"`.
- **Resultados**:
  - `200`: se guarda la sesión, se carga `GET /api/me` y se va a `#/` con `replace`. Como la cuenta es nueva, se ve P1 con "Entraste como" (CA2).
  - `linkExpired`: `linkExpired` y el botón `signIn` → L1 (RN10, CL16, CL29).
  - Sin conexión: `loadError` con `retry`.
- Si ya había una sesión abierta en el dispositivo, la reemplaza la de la cuenta confirmada (CL15).

### L5 Recuperá tu contraseña (User Story 3)

- `<h1>` `recoverTitle`. Campo `emailLabel`. Botón `sendLink` (pendiente `sending`). Enlace `backToLogin`.
- Antes de mandar se valida `emailRequired` y `emailInvalid`.
- **Resultados**:
  - `202`: `resetRequested` en `role="status"`, siempre el mismo (CA9, CL2, CL14, CL31). El formulario queda, para poder pedir otro (CL3).
  - Sin conexión: `saveError`.

### L6 Creá una contraseña nueva (`#/contrasena-nueva/:token`)

- Al abrirse, llama a `POST /api/password-resets/checks`. Mientras espera, `loading`.
  - Si el enlace vale, se ven el `<h1>` `newPasswordTitle`, el campo `newPasswordLabel` con la ayuda `passwordHint` y el botón `save` (pendiente `saving`).
  - Si no vale, `linkExpired` y el botón `requestAnotherLink` → L5. No hay formulario (CA10).
- **Guardar**: valida RN2. Resultados:
  - `204`: se limpia el estado y se va a L1 con `passwordReset` (CA9, RN4).
  - `linkExpired`: el mismo estado de enlace vencido.
  - Sin conexión: `saveError`, y lo escrito queda.
- Funciona con o sin sesión (RN4).

### L7 Eliminar cuenta (User Story 5)

- Es una pantalla, no un diálogo. `<h1>` `deleteAccountTitle`, `<p>` `deleteAccountQuestion`, el campo `passwordLabel` (`current-password`) y los botones `deleteAccount` (pendiente `deleting`) y `cancel`.
- **Cancelar** vuelve como en P3 (R12 de v1) sin cambiar nada.
- **Eliminar cuenta**:
  - Con la contraseña vacía, `passwordRequired`.
  - `204`: se limpia el estado y se va a L1 con `accountDeleted` (CA13).
  - `wrongPassword`: al lado del campo.
  - `tooManyAttempts`: en `role="alert"` (CL30).
  - Sin conexión o `unavailable`: `saveError`.

### L8 No encontramos lo que buscás (FR-016, CL7)

- `<h1>` `notFound` y el botón `goHome` → `#/`. No muestra ningún dato.

## Cambios en las pantallas de v1

### P1 Patente y P2 Principal

- **`SessionBar`**, debajo del `<h1>`: `<p>` `signedInAs(email)` y los botones `logout` y `deleteAccount` → L7 (FR-004, FR-006, FR-012). En P2 reemplaza el `<p>` `storageNotice` de v1, en la misma posición del DOM. Esto adapta CA19 de v1.
- **Cerrar sesión** no pide confirmación (RF3). Resultados:
  - `204`: se limpia el estado y se va a L1 con `replace`.
  - Sin conexión: `saveError` en `role="alert"`, y la sesión sigue (research R25).
- **P1 Guardar** (pendiente `saving`): `POST /api/vehicles`. Sin conexión: `saveError`, y la patente queda escrita.
- **P2 lista**:
  - Se arma con el estado del Provider, sin pedidos de red. El orden y el formato son los de v1.
  - Si P2 llega con un mensaje (`serviceDeletedElsewhere`), se muestra en `role="alert"`.
  - P1 puede llegar con `vehicleDeletedElsewhere`.
- **P2 Descargar libreta**:
  - Mientras pide `GET /api/me` y arma el PDF, se ve `building`, como en v1 (FR-011 de v1).
  - Sin conexión: `downloadError` en la misma región `role="status"` de `building`, y el botón vuelve a estar habilitado (CL33).
  - Si ya no hay vehículo, o tiene otro `id`: `vehicleDeletedElsewhere` y P1.
  - La lista no se actualiza con esa respuesta (research R24).
- **P2 Eliminar** un service o el vehículo: en la confirmación de v1, el botón Eliminar muestra `deleting` mientras espera. Sin conexión: el diálogo se cierra y `saveError` aparece en el `role="alert"` de P2.

### P3 Formulario de service y P4 Corregir patente

- **Guardar** (pendiente `saving`), según el resultado:
  - `ok`: vuelve como en v1. El estado ya tiene el service o la patente que devolvió el server.
  - Sin conexión: `saveError` en `role="alert"`, y lo escrito queda (CA18, CL6).
  - `serviceNotFound`: vuelve a P2 con `serviceDeletedElsewhere`, ya sin ese service (CL5).
  - `vehicleNotFound`: vuelve a P1 con `vehicleDeletedElsewhere` (RN7).
  - `sessionClosed`: va a L1 con `sessionClosed`, y lo escrito se pierde (CL21).
- **P3 para cargar**: al montarse genera un `requestId` (research R8) y lo usa en todos los intentos de Guardar de ese formulario.
- **P3 para editar**: si el `:id` no está en el estado, se ve L8.

## Botones con espera (FR-025)

`Action` suma `pending: boolean` y `pendingLabel: string`. Con `pending`:

- el texto visible pasa a ser `pendingLabel`;
- el botón lleva `aria-disabled="true"` e ignora los clics y Enter (no se usa `disabled`, para no perder el foco, como en R14 de v1);
- `pendingLabel` se anuncia en una región `aria-live="polite"` de la página.

El estado `pending` se activa en el mismo evento del toque, antes del primer `await`. Así un segundo toque nunca llega a mandar otro pedido (CL32).

## Accesibilidad

Siguen todos los criterios de la [tabla de v1](../../001-libreta-services/contracts/ui.md#accesibilidad). Se suman:

| Criterio     | Cómo se cumple en las pantallas nuevas                                                                                                                                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1.3.5        | `autocomplete` en email (`username`) y contraseña (`current-password` / `new-password`)                                                                                                                                                                |
| 2.4.4        | Los enlaces (Crear una cuenta, Me olvidé la contraseña, Ya tengo cuenta, Volver a iniciar sesión) son `<a>` con su texto como nombre accesible                                                                                                         |
| 2.4.7        | El contorno de `:focus-visible` de v1 vale para los controles. El `<h1>` con `tabIndex={-1}` no lo muestra, porque no es un control. En `input` y `textarea` va sobre el borde del campo (T178)                                                        |
| 3.3.7, 3.3.8 | No se pide repetir la contraseña ni el email. Se puede pegar y usar el gestor de contraseñas. No hay captcha                                                                                                                                           |
| 4.1.2        | Mostrar / Ocultar con `aria-controls`, y su nombre dice el estado. Los botones con espera, con `aria-disabled`                                                                                                                                         |
| 4.1.3        | Esperas en `aria-live="polite"`. `sessionClosed`, `tooManyAttempts`, `saveError`, `loadError`, `downloadError` y los de RN7 en `role="alert"`. `confirmSent`, `confirmResent`, `resetRequested`, `passwordReset` y `accountDeleted` en `role="status"` |
