# Contrato: interfaz del client (cambios sobre v5)

**Implementa**: FR-001–FR-013, FR-017 · RN1–RN7, RN9 · CA1–CA26, CA28 · CL1–CL3, CL5, CL7–CL11, CL15, CL17–CL27, CL29, CL30 · **Decisiones**: [research R9–R14](../research.md) · **Datos**: [data-model.md](../data-model.md#estado-del-client) · **Base**: [contracts/ui.md de v5](../../005-listas-paginadas/contracts/ui.md) y [de v4](../../004-diseno-busqueda/contracts/ui.md)

Sigue vigente todo el contrato de v4 y v5: sistema visual, ventanas, confirmaciones, avisos, estados, foco, accesibilidad, la letra al 200 % y el criterio de subrayado. Este documento dice solo qué cambia y qué se agrega.

## Sistema visual

Variables nuevas por uso en `client/src/styles/global.css`. No cambian en los cortes: crecen con la letra porque están en `rem` (RN1, RN2 de v4).

| Variable                      | Valor                                       | Uso                                                                    |
| ----------------------------- | ------------------------------------------- | ---------------------------------------------------------------------- |
| `--avatar-size-header`        | `2rem`                                      | Foto del botón de la cuenta: 32 px (RN1, aclaración del 2026-12-06)    |
| `--avatar-size-profile`       | `6rem`                                      | Foto de "Mi perfil": 96 px (RN1)                                       |
| `--account-button-padding`    | `var(--space-2)`                            | Relleno a los costados del botón: 8 px (RN2, aclaración del 2026-12-06) |
| `--account-button-gap`        | `var(--space-1)`                            | Distancia de la foto a la flecha: 4 px (RN2)                           |
| `--account-menu-width`        | `15rem`                                     | Ancho del menú: 240 px (RN3)                                           |
| `--account-menu-offset`       | `var(--space-1)`                            | Distancia del botón al menú: 4 px (RN3)                                |
| `--account-menu-shadow`       | `0 0.5rem 1.5rem rgb(17 20 24 / 12%)`       | La sombra del menú, #111418 al 12 %. Es la única sombra de Guantera (RN3) |
| `--profile-identity-gap`      | `var(--space-3)`                            | De la foto al email en "Mi perfil", al lado o debajo: 16 px (RN9)      |

Los colores son los de RN1 de v4, sin ninguno nuevo:

| Elemento                                    | Variable                                                          |
| ------------------------------------------- | ----------------------------------------------------------------- |
| Círculo de la foto                          | `--color-line` (#DCDDE1)                                          |
| Silueta de la foto                          | `--color-ink-muted` (#5C6370)                                     |
| Flecha del botón y anillo con el menú abierto | `--color-surface` (blanco)                                      |
| Fondo del botón al pasar el mouse o presionar | `--color-accent-strong` (#082C6E)                               |
| Fondo, borde y línea del menú               | `--color-surface`, `--color-line`                                 |
| Email del menú                              | `--color-ink-muted`, 14 px (`--font-size-sm`)                     |
| Opciones del menú                           | `--color-ink`, 16 px; al pasar el mouse o con el foco del teclado, fondo `--color-secondary-hover` (#EDEEF1) |

**Subrayado** (criterio de v5, con el cambio de la spec): el botón de la cuenta y las opciones del menú no se subrayan nunca; al pasar el mouse cambian de fondo. "Cerrar sesión" deja de estar en el encabezado, así que sus reglas de `AppHeader.css` se borran. "← Mis vehículos" de "Mi perfil" sigue con `BackLink`. "Eliminar cuenta" sigue como `.action--dangerText`, sin subrayado.

## Componentes

### `Avatar` (nuevo)

`components/Avatar/`. Prop: `size` (`"header"` o `"profile"`). Dibuja un `<svg aria-hidden="true" focusable="false">` en línea, propio de Guantera: un círculo relleno con `--color-line` y la silueta de cabeza y hombros con `--color-ink-muted`, recortada por el círculo (RN1). Mide `--avatar-size-header` o `--avatar-size-profile`. No tiene texto ni `title`: es decorativa. El `id` del `clipPath` sale de `useId()`, porque con "Mi perfil" abierta hay dos fotos en la pantalla y no pueden repetir un `id` (research R12).

### `AccountMenu` (nuevo)

`components/AccountMenu/`, con su lógica en `hooks/useAccountMenu.tsx`. Props: `email` y `onLogout`. Lo dibuja `AppHeader` en lugar del email y "Cerrar sesión", solo con la sesión iniciada (FR-001).

```html
<div class="account-menu">                                   <!-- position: relative -->
  <button id="account-menu-button" type="button" class="account-menu__button"
          aria-label="Menú de la cuenta" aria-haspopup="menu"
          aria-expanded="false" aria-controls="account-menu-list">
    <Avatar size="header" />
    <ChevronDown aria-hidden="true" strokeWidth="1.75" />    <!-- la flecha del filtro por año -->
  </button>
  <div class="account-menu__panel" hidden inert>             <!-- abierto: sin hidden ni inert -->
    <p id="account-menu-email" class="account-menu__email">ana@mail.com</p>
    <ul id="account-menu-list" role="menu" aria-labelledby="account-menu-email" class="account-menu__list">
      <li role="none"><a role="menuitem" tabindex="-1" href="#/perfil">Mi perfil</a></li>
      <li role="none"><button role="menuitem" tabindex="-1" type="button">Cerrar sesión</button></li>
    </ul>
  </div>
</div>
```

**Botón** (RN2):

- `min-height: var(--control-height)` (48 px con pantalla táctil, 44 con mouse), relleno `--account-button-padding` a los costados, foto centrada a lo alto y la flecha a `--account-button-gap` de la foto, en blanco. La flecha es `ChevronDown` de `lucide-react` con el tamaño de la del filtro por año.
- Esquinas `--radius-control`, sin fondo. `:hover` y `:active`: fondo `--color-accent-strong`, con la transición de `--duration`. Nunca subrayado.
- Con el menú abierto (`aria-expanded="true"`), la foto lleva un anillo blanco de 2 px (`box-shadow: 0 0 0 0.125rem var(--color-surface)`).
- El foco usa el anillo blanco del encabezado (`.app-header :focus-visible`).

**Panel** (RN3):

- `position: absolute`, `top: calc(100% + var(--account-menu-offset))`, `right: 0` (alineado al borde derecho del botón), con un `z-index` que lo deja sobre el contenido sin correrlo.
- `width: min(var(--account-menu-width), calc(100vw - 2 * var(--space-3)))`: nunca más ancho que la pantalla menos 16 px de cada lado, también con la letra al 200 % (CL9, CL21).
- Fondo `--color-surface`, borde de 1 px `--color-line`, `--radius-card` (12 px), `--account-menu-shadow` y `overflow: hidden`.
- **Email**: `--font-size-sm`, `--color-ink-muted`, relleno `--space-3`, en un renglón con `text-overflow: ellipsis` (`white-space: nowrap`, `overflow: hidden`, `overflow-wrap: normal`). El lector lo lee entero (CA8). No se puede tocar.
- **Línea**: `border-top` de 1 px `--color-line` en la lista.
- **Opciones**: a todo el ancho, `min-height: var(--control-height)`, relleno `--space-3` a los costados, texto a la izquierda, `--color-ink`, 16 px, sin subrayado y sin íconos. `:hover` y `:focus-visible`: fondo `--color-secondary-hover`. No `:focus`: abierto con un clic o un toque, el foco va a "Mi perfil" sin pintarla (aclaración del 2026-12-06). `:focus-visible`: además, el anillo azul de Guantera por dentro (`outline-offset` negativo, `outline-color: var(--color-accent)`), porque el encabezado lo pone blanco (research R10).
- **Transición** (RN11 de v4, CL29): `opacity` con `--duration`; entrada con `@starting-style { opacity: 0 }` y salida con `transition-behavior: allow-discrete` sobre `display`. Con `prefers-reduced-motion`, `--duration` es 0.

**Comportamiento** (`useAccountMenu`, research R10 y R11):

| Acción                                                       | Qué pasa                                                                                                                                                                                |
| ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tocar el botón, o Enter o Espacio sobre él (menú cerrado)    | Se abre, agrega un paso al historial (`useConfirmHistory`) y el foco va a "Mi perfil". Pasar el mouse no lo abre                                                                        |
| Tocar el botón (menú abierto)                                | Se cierra y quita el paso. El foco queda en el botón                                                                                                                                    |
| Flecha abajo / arriba en una opción                          | Pasa a la otra opción, dando la vuelta desde la última y desde la primera                                                                                                              |
| Escape                                                       | Se cierra, quita el paso y el foco vuelve al botón                                                                                                                                     |
| Tab o Mayúsculas+Tab                                         | Se cierra en el mismo evento (`flushSync`), quita el paso y el foco pasa al botón sin cancelar la tecla: el navegador sigue al elemento siguiente (o al anterior) de la pantalla          |
| "Mi perfil" fuera de "Mi perfil"                             | `<Link to="/perfil" replace>`: reemplaza el paso del menú por `#/perfil`; el cambio de dirección cierra el menú. Atrás vuelve a la pantalla donde se abrió el menú                       |
| "Mi perfil" estando en `#/perfil`                            | No navega: se cierra, quita el paso y el foco vuelve al botón (CL25; T125)                                                                                                             |
| "Cerrar sesión"                                              | Se cierra, quita el paso, el foco vuelve al botón y llama a `onLogout` (FR-003). Sin conexión, `AppHeader` muestra `saveError`, la sesión sigue y el foco queda en el botón (CL27; T125) |
| Atrás del navegador o del celular                            | Vuelve al paso anterior y se cierra, en la misma pantalla (CA4). Otro Atrás hace lo de siempre                                                                                          |
| Cambia la dirección por otra razón                           | Se cierra                                                                                                                                                                               |
| Toque o clic fuera del panel y del botón, en un lugar vacío  | Se cierra y quita el paso                                                                                                                                                               |
| Toque o clic fuera, sobre un enlace, botón, tarjeta, etiqueta o campo | El toque se frena; el menú se cierra, quita el paso y, cuando el paso ya no está, el mismo control recibe `click()`: pasa lo que se tocó, con ese mismo toque y sin pasos de más (CL7) |

El oyente de los toques de afuera vive en `document`, en la fase de captura, solo mientras el menú está abierto. El control se busca con `closest("a[href], button, label, input, select, textarea")` desde lo que se tocó, y si ya no está en la pantalla no se toca nada.

### `ProfileSkeleton` (nuevo)

`components/ProfileSkeleton/`. Los bloques grises de "Mi perfil" (FR-013, FR-015 de v4): un círculo de 96 px con una barra al lado (la foto y el email) y dos tarjetas grises con la altura de "Email" y "Contraseña". `role="status"` con "Cargando…" escondido, como `SkeletonList`. Lo usan `ProfilePage` y `AccountRoute`.

### Cambian

| Componente          | Cambio                                                                                                                                                                                   |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AuthCard`          | `title` pasa a ser opcional: sin título no dibuja su `<h1>` y lo pone lo de adentro (la pantalla del enlace de cambio sin conexión)                                                       |
| `AppHeader`         | Dibuja `AccountMenu` con `email` del provider y su `handleLogout` de siempre, en lugar de `.app-header__email` y la `Action` "Cerrar sesión". El mensaje `saveError` del encabezado sigue (CL27) |
| `AppHeader.css`     | Se borran `.app-header__email` y las reglas de `.app-header__session > .action`. `.app-header__session` queda como contenedor del botón, a la derecha (`margin-inline-start: auto`): con la letra al 200 % el botón baja a una segunda fila, a la derecha (CL21) |
| `useConfirmHistory` | Si el paso llega cuando ya se cerró (abrir y cerrar enseguida), lo quita; `release()` espera al paso que está en camino (research R11). Las confirmaciones de v4 se benefician igual      |

## Rutas

```text
#/perfil                          ProfilePage                 (nuevo, FR-004)
#/perfil/email                    ChangeEmailPage             (nuevo, ventana)
#/perfil/contrasena               ChangePasswordPage          (nuevo, ventana)
#/perfil/eliminar-cuenta          DeleteAccountPage           (pasa de #/eliminar-cuenta)
#/confirmar-nuevo-email/:token    EmailChangeLinkPage         (nuevo, sin GuestRoute ni AccountRoute)
```

- `#/perfil` y sus ventanas van dentro de `AccountRoute`. `ProfilePage` dibuja `<Outlet key={pathname} />`, como las otras pantallas (CLAUDE.md [004]).
- `#/eliminar-cuenta` se borra de las rutas hijas de `/`: cae en `*` y lleva a "Mis vehículos" (CL24).
- `#/confirmar-nuevo-email/:token` va junto a `#/confirmar-email/:token` y `#/contrasena-nueva/:token`.
- **`AccountRoute`**:
  - mientras carga la sesión en `#/perfil` o una de sus ventanas: `AppHeader`, `<main class="screen profile-page">` con `BackLink`, el `<h1>` "Mi perfil" y `ProfileSkeleton` (CA11);
  - `discardFreshList` también en `#/perfil` y sus ventanas (research R9);
  - sin sesión, en cualquier dirección, "Iniciá sesión", y después de entrar, "Mis vehículos" (CL26).

## Estado

- **`GuanteraProvider`**: suma `pendingEmail`, `enterProfile` y `setPendingEmail` ([data-model.md](../data-model.md#guanteraprovider)).
- **`NoticeProvider`**: sin cambios. `ToastKey` suma `passwordChanged`.

## Pantallas

### "Mi perfil" (`ProfilePage`, FR-004, FR-005, RN9)

`<main class="screen profile-page">`, en la columna de contenido de RN3 de v4, con `--section-gap` entre los bloques. De arriba abajo:

1. `BackLink` ("← Mis vehículos" a `#/`, la página 1, con un toque; CA12).
2. `<h1 tabindex="-1">` "Mi perfil". Recibe el foco al montarse, salvo que se haya entrado con una ventana abierta (como "Mis vehículos").
3. Según el estado ([data-model.md](../data-model.md#mi-perfil-qué-pasa-con-cada-evento)):
   - `loading`: `ProfileSkeleton`;
   - `error`: `StateCard` con `WifiOff`, "No se pudo cargar.", "Revisá tu conexión." y Reintentar (`profile-retry`), que pasa a `loading` y llama otra vez a `enterProfile` (FR-013);
   - `ready`: lo de abajo.
4. **Identidad**: `Avatar size="profile"` y el email en un `<p>` de 16 px (`--color-ink`). `display: flex`, `flex-wrap: wrap`, `align-items: center` y `gap: var(--profile-identity-gap)`. El email ocupa su ancho entero (`flex: 0 1 max-content`, `min-width: 0`): si no entra al lado de la foto pasa debajo, y si tampoco entra ahí se parte donde haga falta (`overflow-wrap: anywhere`, como todos los `<p>`; CL22).
5. **Tarjeta "Email"** (`<section aria-labelledby>`), como las tarjetas de RN7 de v4 (fondo `--color-surface`, borde de 1 px `--color-line`, `--radius-card`, el relleno de `VehicleCard`):
   - `<h2>` "Email", con el tamaño de los títulos de las ventanas (`--font-size-heading`);
   - a `--space-2`, el email actual (`<p>`, se parte donde haga falta);
   - a `--space-2`, `<p role="status" class="profile-page__pending live-region">`, en 14 px con `--color-ink-muted`: `texts.emailChangePending(pendingEmail)` o vacío. Siempre está, así el lector anuncia el aviso cuando aparece (RN4);
   - a `--space-3`, `<Link id="change-email" to="/perfil/email" class="action action--secondary">` "Cambiar email".
6. **Tarjeta "Contraseña"**, igual: `<h2>` "Contraseña" y, a `--space-3`, `<Link id="change-password" to="/perfil/contrasena" class="action action--secondary">` "Cambiar contraseña".
7. **Al final**: `<div class="profile-page__footer">` con la línea y las distancias de `.my-vehicles-page__footer` de v5 (`--footer-gap`), y `<Link id="delete-account" to="/perfil/eliminar-cuenta" class="action action--dangerText">` "Eliminar cuenta" (FR-005, FR-008).
8. `<Outlet key={pathname} />`.

- **Botones de las tarjetas** (RN9): en el celular a todo el ancho de la tarjeta, con `--action-padding-inline: var(--full-width-action-padding-inline)` en la tarjeta (CLAUDE.md [005]); desde 40em, con el ancho de su texto (`width: auto`, a la izquierda).
- **Sin botón principal**: las acciones están en sus ventanas (RN9).
- **Al entrar**, `enterProfile()` una vez al montarse (`StrictMode` monta dos veces: un `active` en el efecto, como "Mis vehículos").

### "Mis vehículos" (`MyVehiclesPage`, FR-009, CA10)

Se borran "Eliminar cuenta", la línea del final (`.my-vehicles-page__footer`) y `handleDeleteAccount`. La pantalla termina en `PagedList`, con el paginador como lo último. La ruta hija `eliminar-cuenta` se va con ellos.

### Pantalla del enlace de cambio (`EmailChangeLinkPage`, FR-011, RN4, RN6)

Formato de `AuthCard` (FR-006 de v4): "Guantera", el lema y lo de abajo. Pide `AccountService.confirmEmailChange(token)` una sola vez por token (una ref, como `EmailConfirmationLinkPage`). Al llegar la respuesta, el foco va al `<h1>`.

| Estado            | Título (`<h1>`)                    | Texto                                                          | Botón                                                                                   |
| ----------------- | ---------------------------------- | -------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Esperando         | — (`AuthCard loading`: bloque gris y "Cargando…" escondido) | —                                       | —                                                                                       |
| `200`             | Email actualizado                  | `texts.emailChangedText(email)`: "Desde ahora entrás con ana.perez@mail.com." | "Continuar": `<Link to="/perfil" replace class="action action--primary">` |
| `410` o `400`     | Este enlace ya no sirve            | Venció o ya se usó. Pedí el cambio de nuevo desde Mi perfil.  | "Continuar", igual                                                                      |
| `409 emailTaken`  | No se pudo cambiar el email        | Ese email ya lo usa otra cuenta.                               | "Continuar", igual                                                                      |
| Sin conexión      | No se pudo cargar. (el de `StateCard`, con `headingLevel={1}`) | Revisá tu conexión.                                | Reintentar (`email-change-retry`, `variant="secondary"`): vuelve a esperar y pide otra vez |

- **Sin conexión**: la spec no le da un título propio a la pantalla que espera, así que `AuthCard` no dibuja el suyo (`title` pasa a ser opcional) y el `<h1>` es el de `StateCard`. Las pantallas de los otros enlaces no cambian.
- "Continuar" lleva a `#/perfil`: con sesión, `AccountRoute` muestra "Mi perfil" (que pide el email nuevo); sin sesión, "Iniciá sesión" (CL3); con la sesión de otra cuenta, el "Mi perfil" de esa sesión (CL15).

## Ventanas

Todas son `Window` (FR-005 de v4): a pantalla completa en el celular y centradas desde 40em; "Cancelar", Escape y Atrás las cierran con `goBack("/perfil")`, y el foco vuelve al botón que las abrió (`returnFocusIds`, CA28). Mientras envían, "Cancelar" lleva `ariaDisabled` y cerrar no hace nada, como en v4.

### "Cambiar email" (`ChangeEmailPage`, FR-006, RN4)

- Título "Cambiar email". `initialFocusRef` en "Email nuevo". `returnFocusIds={["change-email"]}`.
- **Campos**:
  - `TextField id="change-email-email"`, label "Email nuevo", sin pista, `type="text"`, `inputMode="email"`, `autoCapitalize="none"`, `autoCorrect="off"`, `spellCheck={false}`, `autoComplete="email"` (research R13).
  - `PasswordField id="change-email-password"`, label "Contraseña actual", sin pista, `autoComplete="current-password"`.
- **Botones** (`window__actions`): `Action id="change-email-submit" variant="primary" type="submit"` "Enviar enlace", con `pendingLabel` "Enviando…"; `Action id="change-email-cancel" variant="secondary"` "Cancelar".
- **Al enviar**:
  1. `validateEmailChange(email, password, email de la cuenta)`. Con errores, cada uno en la línea de su campo y el foco en el primero; no se manda nada (RN4).
  2. `AccountService.requestEmailChange(email, password)`:

     | Respuesta                                   | Qué se ve                                                                                       |
     | ------------------------------------------- | ----------------------------------------------------------------------------------------------- |
     | `202 { pendingEmail }`                      | `setPendingEmail(pendingEmail)` y la ventana se cierra; el aviso aparece en la tarjeta "Email"  |
     | `400 invalidFields`                         | El error de cada campo que vino (`email`: `emailRequired`, `emailInvalid`, `emailUnchanged`; `password`: `passwordRequired`) |
     | `403 wrongPassword`                         | `wrongPassword` en "Contraseña actual", con el foco ahí                                         |
     | `409 emailTaken`                            | `emailTaken` en "Email nuevo", con el foco ahí                                                  |
     | `429 tooManyAttempts` / `emailRateLimited`  | El texto al lado de los botones (`window__alert`, `role="alert"`)                               |
     | `401`                                       | `endSession`: "Iniciá sesión", con "Tu sesión se cerró…" si fue `sessionClosed` (CL20)          |
     | Sin conexión o `5xx` (`emailUnavailable`)   | `saveError` al lado de los botones (CL8, CL30). Además, `enterProfile()` sin esperarlo: con el SMTP caído el server ya borró el pedido anterior y el aviso de la tarjeta desaparece; sin conexión queda como estaba (research R13) |

  Lo escrito no se borra con ningún error.

### "Cambiar contraseña" (`ChangePasswordPage`, FR-007, FR-012, RN5)

- Título "Cambiar contraseña". `initialFocusRef` en "Contraseña actual". `returnFocusIds={["change-password"]}`.
- **Campos**: `PasswordField id="change-password-current"`, "Contraseña actual", sin pista, `autoComplete="current-password"`; `PasswordField id="change-password-new"`, "Contraseña nueva", pista "Entre 8 y 64 caracteres.", `autoComplete="new-password"`.
- **Botones**: `Action id="change-password-submit" variant="primary" type="submit"` "Guardar", con `pendingLabel` "Guardando…"; `Action id="change-password-cancel"` "Cancelar".
- **Al enviar**: `validatePasswordChange(actual, nueva)` (sin enviar nada: vacía, corta, larga o igual a la actual, CL18); después `AccountService.changePassword(actual, nueva)`:

  | Respuesta                   | Qué se ve                                                                                              |
  | --------------------------- | ------------------------------------------------------------------------------------------------------ |
  | `204`                       | `setPendingEmail(null)`, `showToast("passwordChanged")` y la ventana se cierra (FR-012)                |
  | `400 invalidFields`         | El error de cada campo que vino (`password`, `newPassword`)                                            |
  | `403 wrongPassword`         | `wrongPassword` en "Contraseña actual"                                                                 |
  | `429 tooManyAttempts`       | Al lado de los botones (CL11)                                                                          |
  | `401`                       | `endSession`, como arriba (CL20, CL28)                                                                 |
  | Sin conexión o `5xx`        | `saveError` al lado de los botones (CL8)                                                               |

### "Eliminar tu cuenta" (`DeleteAccountPage`, FR-008)

Sin cambios en textos, campo, botones, mensajes ni lo que borra. Solo cambia de lugar: se abre sobre "Mi perfil" en `#/perfil/eliminar-cuenta`, cierra con `goBack("/perfil")`, y el foco vuelve a "Eliminar cuenta" de "Mi perfil" (`returnFocusIds={["delete-account"]}`, el mismo id).

## Textos

### Se agregan

En `client/src/constants/texts.ts`, copiados tal cual de la spec:

| Clave                    | Texto                                                                    |
| ------------------------ | ------------------------------------------------------------------------ |
| `accountMenu`            | Menú de la cuenta                                                        |
| `myProfile`              | Mi perfil                                                                |
| `profileTitle`           | Mi perfil                                                                |
| `emailCardTitle`         | Email                                                                    |
| `passwordCardTitle`      | Contraseña                                                               |
| `changeEmail`            | Cambiar email                                                            |
| `changePassword`         | Cambiar contraseña                                                       |
| `newEmailLabel`          | Email nuevo                                                              |
| `currentPasswordLabel`   | Contraseña actual                                                        |
| `emailUnchanged`         | Ese ya es tu email.                                                      |
| `passwordUnchanged`      | La contraseña nueva tiene que ser distinta de la actual.                 |
| `passwordChanged`        | Contraseña actualizada.                                                  |
| `emailChangedTitle`      | Email actualizado                                                        |
| `emailChangeLinkExpired` | Venció o ya se usó. Pedí el cambio de nuevo desde Mi perfil.            |
| `emailChangeFailedTitle` | No se pudo cambiar el email                                              |
| `emailChangeFailedText`  | Ese email ya lo usa otra cuenta.                                         |
| `continue`               | Continuar                                                                |
| `emailChangePending(email)` | Te enviamos un enlace a [email] para confirmar el cambio.             |
| `emailChangedText(email)`   | Desde ahora entrás con [email].                                       |

Una clave por uso, como `myVehiclesTitle` y `backToMyVehicles`: por eso "Mi perfil", "Email" y "Contraseña" tienen claves propias aunque el texto ya exista. Se reusan `newPasswordLabel` ("Contraseña nueva"), `passwordHint`, `sendLink` ("Enviar enlace"), `sending`, `save`, `saving`, `cancel`, `logout`, `deleteAccount`, `deleteAccountTitle`, `linkExpiredTitle` ("Este enlace ya no sirve"), `wrongPassword`, `emailTaken`, `emailRequired`, `emailInvalid`, `passwordRequired`, `passwordTooShort`, `passwordTooLong`, `tooManyAttempts`, `emailRateLimited`, `saveError`, `loadErrorTitle`, `loadErrorText`, `retry`, `loading` y `backToMyVehicles`.

### Se sacan

Ninguno. `logout` pasa del encabezado al menú.

## Foco

| Momento                                         | El foco va a                                                                 |
| ----------------------------------------------- | ---------------------------------------------------------------------------- |
| Se abre el menú (mouse, toque o teclado)        | "Mi perfil" del menú                                                         |
| Escape en el menú                               | El botón de la cuenta                                                        |
| Tab en el menú                                  | El elemento que sigue al botón (o el anterior, con Mayúsculas)               |
| Toque afuera con el menú abierto                | Donde lo deja ese toque                                                      |
| Se entra a "Mi perfil"                          | El `<h1>` "Mi perfil" (salvo con una ventana abierta)                         |
| Se abre "Cambiar email" / "Cambiar contraseña"  | "Email nuevo" / "Contraseña actual"                                          |
| Error de campo en una ventana                   | El primer campo con error                                                    |
| Se cierra una ventana de "Mi perfil"            | El botón que la abrió (`change-email`, `change-password`, `delete-account`)  |
| Llega la respuesta del enlace de cambio         | El `<h1>` de la tarjeta                                                      |

## Accesibilidad

- **Botón**: el lector anuncia "Menú de la cuenta", que es un botón de menú y si está expandido o contraído (CA6). La foto y la flecha llevan `aria-hidden`.
- **Menú**: al entrar el foco, el lector anuncia el nombre del menú (el email, por `aria-labelledby`) y "Mi perfil, 1 de 2" (RN3). El email cortado con "…" se lee entero (CA8).
- **Cerrado**: `hidden` e `inert` lo sacan del árbol de accesibilidad y del orden del foco.
- **"Mi perfil"**: la foto es decorativa; el lector lee el email que va al lado (RN1). Las tarjetas son `<section>` con su `<h2>`. El aviso del cambio pendiente está en una región `role="status"` (RN4).
- **Contraste** (SC-009): todo el texto 4,5 a 1 o más; la flecha, la silueta, el círculo y los anillos de foco, 3 a 1 o más.
- **jest-axe** sin excepciones en `AccountMenu` (abierto y cerrado), `Avatar`, `ProfileSkeleton`, `ProfilePage` en sus tres estados, las dos ventanas nuevas con y sin errores y `EmailChangeLinkPage` en sus cinco estados.
- **Lo que jsdom no ve** (research R16): a 320 px y con la letra al 200 %, el encabezado en dos filas con el botón abajo a la derecha (CL21), el menú dentro de la pantalla (CL9), el email de "Mi perfil" debajo de la foto y partido (CL22) y nada que se desplace de costado. Se mide en Chrome con `<iframe>` del mismo origen.
