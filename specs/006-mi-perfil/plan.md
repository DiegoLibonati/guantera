# Implementation Plan: Guantera v6 — Mi perfil

**Branch**: `006-mi-perfil` | **Date**: 2026-12-05 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/006-mi-perfil/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

v6 junta lo de la cuenta en un solo lugar. El encabezado cambia el email y "Cerrar sesión" por un botón con una foto genérica que abre el menú de la cuenta: el email, "Mi perfil" y "Cerrar sesión". "Mi perfil" (`#/perfil`) muestra el email y tiene tres ventanas: "Cambiar email", "Cambiar contraseña" y "Eliminar cuenta", que deja "Mis vehículos". El email se cambia con la contraseña actual y un enlace al email nuevo; la contraseña, con la actual, y cierra las otras sesiones.

**Enfoque técnico**:

- **Datos**: una tabla nueva, `email_changes`, con el cambio pendiente de cada cuenta (uno como máximo, en cascada con la cuenta). El registro de actividad suma la columna `new_email` y tres eventos, y el límite de emails un tipo. Es la migración `0005` ([data-model.md](./data-model.md#migración-0005), research R1, R7).
- **API** ([contracts/api.md](./contracts/api.md)):
  - `GET /api/me/profile` trae el email y el cambio pendiente.
  - `POST /api/me/email-changes` pide el cambio: valida, reserva el intento de RN3 de v2, verifica y, en una sentencia, pone el contador en 0, mira si el email está ocupado, reserva el límite, guarda el pedido y registra. Espera al SMTP, y si falla lo anula todo (R3).
  - `POST /api/email-changes/confirmations` abre el enlace, sin sesión: en una sentencia cambia el email, borra la cuenta sin confirmar que lo tenía y anula la recuperación. Si otra cuenta gana en el mismo momento, el `23505` anula el pedido (R4).
  - `PUT /api/me/password` cambia la contraseña en una sentencia que solo escribe si el hash sigue siendo el verificado: gana el primero, se cierran las otras sesiones y se anulan los enlaces (R5).
  - La recuperación anula el cambio pendiente, y la limpieza borra los vencidos (R6, R8).
- **Client**:
  - `AccountMenu` y `Avatar` en el encabezado, con el patrón de botón de menú de ARIA (R10, R12).
  - El menú agrega un paso al historial con `useConfirmHistory`. Un toque afuera se frena, quita el paso y se repite sobre el mismo control, así el historial queda como si el menú no se hubiera abierto (R11).
  - `ProfilePage`, `ChangeEmailPage`, `ChangePasswordPage` y `EmailChangeLinkPage`. `DeleteAccountPage` pasa a `#/perfil/eliminar-cuenta` (R13, R14).
  - `GuanteraProvider` suma `pendingEmail`, `enterProfile` y `setPendingEmail` (R9).
- **Lo que viene de 005**: T079–T118 y T136, los 48 px y la letra al 200 % en el celular real, el subrayado de "Editar" y T069 se hacen sobre v6 ([quickstart.md](./quickstart.md#verificaciones-que-vienen-de-005)).

## Technical Context

**Language/Version**: sin cambios. Client: TypeScript 5.9 y React 19 sobre Node.js 22. Server: TypeScript 5.9 strict con ESM sobre Node.js 24.

**Primary Dependencies**: sin dependencias nuevas en ningún paquete. Client: `react`, `react-dom`, `react-router`, `pdf-lib`, `@pdf-lib/fontkit` y `lucide-react` (`ChevronDown`, que ya usa el filtro por año). Server: Fastify 5, TypeBox, `pg`, `@node-rs/argon2` y `nodemailer`.

**Storage**: PostgreSQL 18. La migración `0005_mi_perfil.sql` crea `email_changes` con su índice por vencimiento, suma `email_change` al `CHECK` de `email_sends.kind`, y suma `activity_log.new_email` con los tres eventos y el `CHECK` que la limita a dos de ellos ([data-model.md](./data-model.md#migración-0005)). No toca `accounts`, `vehicles` ni `services`.

**Testing**:

- **Server**: Jest con `app.inject()` contra PostgreSQL real. Prueba cada respuesta de los cuatro endpoints, el orden de errores, el contador compartido, el límite, el SMTP que falla, las dos carreras, la anulación cruzada con la recuperación, la limpieza, el registro y el conteo de sentencias ([research R16](./research.md#r16-pruebas)).
- **Client**: Jest + Testing Library + jest-axe, con `renderAppStrict` para montar la app en una dirección: el menú y el historial, las pantallas, las ventanas, el provider y los dos helpers de validación.
- **Carga**: k6 con las tres acciones nuevas (R15).
- **Cobertura**: 70 % o más en los dos paquetes.
- **Disposición**: Chrome de escritorio con `<iframe>` del mismo origen, a 320 px con la letra al 200 % ([005]).
- **Manual**: [quickstart.md](./quickstart.md), V1–V10 y las verificaciones que vienen de 005.

**Target Platform**: sin cambios. Los navegadores de los últimos 2 años de v1, en celular y computadora, y Linux con Docker Compose en los servidores del dueño.

**Project Type**: aplicación web con una SPA (client) y una API REST JSON (server) en el mismo origen.

**Performance Goals** (RN8, SC-001, SC-002):

- "Mi perfil" aparece en menos de 1 s desde que se elige en el menú, en el celular de referencia con 4G.
- Enviar el cambio de email y guardar la contraseña tardan menos de 1 s, desde el toque hasta que la ventana se cierra.
- El menú se abre al instante: no pide nada.
- Con 1.000 dueños, el 95 % de cada acción nueva y de las de v2 a v5 por debajo de su tiempo, sin errores.

**Constraints**:

- Sin N+1 y una cantidad fija de sentencias por endpoint ([contracts/api.md](./contracts/api.md#consultas-por-endpoint)), ninguna en un bucle (CLAUDE.md).
- Cada regla de concurrencia, una sola sentencia atómica: el email que se queda la primera cuenta (CA19) y la contraseña que gana (CL28).
- El contador de RN3 de v2 lo comparten el inicio de sesión y las tres ventanas, y la contraseña correcta lo vuelve a 0.
- Se guarda solo lo que pide FR-015: el email pedido mientras está pendiente y los eventos del registro.
- Textos exactos de la spec, en español de Argentina.
- WCAG 2.2 AA, 320 px y letra al 200 % (FR-017).
- Solo colores de RN1 de v4, más la sombra del menú, y ningún valor suelto en los `.css`: las medidas nuevas son variables por uso.
- Sin comentarios ni secretos (CLAUDE.md).

**Scale/Scope**:

- **Client**:
  - Componentes: 3 nuevos (`AccountMenu`, `Avatar`, `ProfileSkeleton`) y 2 que cambian (`AppHeader`, `AuthCard`).
  - Pantallas: 4 nuevas (`ProfilePage`, `ChangeEmailPage`, `ChangePasswordPage`, `EmailChangeLinkPage`) y 2 que cambian (`MyVehiclesPage`, `DeleteAccountPage`).
  - Hooks: 1 nuevo (`useAccountMenu`) y 1 que cambia (`useConfirmHistory`).
  - Helpers: 2 nuevos (`validateEmailChange`, `validatePasswordChange`).
  - Además: `GuanteraRouter`, `AccountRoute`, `GuanteraProvider`, `accountService`, tipos, textos y `global.css`.
- **Server**:
  - 1 migración.
  - 4 endpoints nuevos en un archivo de rutas nuevo, con su controlador, service, esquemas y un DAO nuevo (`email_change.dao.ts`).
  - Cambian `AccountDAO`, `LoginGuardDAO`, `EmailSendDAO`, `CleanupDAO`, `MailService`, `AccountService`, constantes y tipos.
  - `load-test.js` y el README.

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principio (constitución 2.0.0)           | Cómo lo cumple el plan | Antes de Phase 0 | Después de Phase 1 |
| ---------------------------------------- | ---------------------- | ---------------- | ------------------ |
| **1. Lo más simple que cumpla la spec**  | Sin dependencias nuevas. Una sola tabla para el único dato nuevo, que se borra en cascada, en lugar de columnas con un `CHECK` de "las tres o ninguna" (R1). Cada regla en una sentencia, sin transacciones de varios pasos donde no hacen falta (R3–R5). El estado sigue en el `GuanteraProvider` de siempre; el historial del menú reusa `useConfirmHistory`. Lo que no es lo más corto se explica por la spec: repetir el toque de afuera, por la aclaración del 2026-12-05 de "un solo toque" junto con CA4 y CL10 (R11); esperar al SMTP, por CL30 (R3); comparar el hash al cambiar la contraseña, por CL28 (R5) | ✅ | ✅ |
| **2. Español de Argentina**              | Los textos nuevos copiados tal cual de la spec en `texts.ts` y `emails.constant.ts` ([contracts/ui.md](./contracts/ui.md#textos), [contracts/api.md](./contracts/api.md#emails)), con voseo. No hay fechas, montos ni números nuevos en pantalla | ✅ | ✅ |
| **3. Cero alcance fantasma**             | Solo lo de la spec y sus aclaraciones. Lo que el plan decide por su cuenta es técnico y sale de requisitos que sí están: los endpoints y la dirección del enlace (R2, R14), `autoComplete="email"` en "Email nuevo" (R13), el anillo de foco de las opciones, que pide WCAG 1.4.11 además del fondo de la spec (R10), y el título de `StateCard` en el enlace sin conexión, porque la spec no da otro ([contracts/ui.md](./contracts/ui.md#pantalla-del-enlace-de-cambio-emailchangelinkpage-fr-011-rn4-rn6)). No se suman Home, End ni otras teclas del APG que la spec no pide | ✅ | ✅ |
| **4. Verificable sin leer código**       | [quickstart.md](./quickstart.md) relaciona cada CA, CL y SC con una comprobación en la app (V1–V10): Mailpit para los emails, "Offline" y "Slow 4G" de DevTools, Mailpit detenido para el SMTP caído, dos navegadores para dos dispositivos, el lector de pantalla, el verificador de contraste, el cronómetro, k6 y una consulta a `activity_log` y `email_changes` para FR-015 (V10, como V10 de v5) | ✅ | ✅ |
| **5. Respeto por los datos del usuario** | No se pide ningún dato nuevo. El email pedido vive solo mientras el cambio está pendiente y la limpieza borra los vencidos (R8). Nada guarda el email con el que se creó la cuenta. El registro une los dos emails solo en dos eventos (`CHECK`) y se borra a los 30 días (R7). El SMTP recibe solo el email nuevo y el enlace. Cada sentencia filtra por la cuenta de la sesión o por el hash del enlace; la prueba de carga comprueba que nadie recibe datos de otra cuenta | ✅ | ✅ |

**Convenciones de CLAUDE.md**:

- Se mantienen las capas: `pages/` orquesta, `components/` presenta, `helpers/` reglas puras, `services/` E/S, `contexts/` estado y `hooks/` la lógica reusable en el client; `routes/` → `controllers/` → `services/` → `daos/` en el server.
- Se mantienen también:
  - un `.tsx` + `.css` por componente o página en su carpeta PascalCase, y archivos en snake_case con sufijo en el server (`profile.route.ts`, `email_change.dao.ts`);
  - los objetos exportados por defecto (`EmailChangeDAO`, `ProfileService`) y los tipos solo en `src/types/`;
  - los códigos en `codes.constant.ts` y las constantes en `vars.constant.ts`, sin literales sueltos en `src/`;
  - la validación repetida en client y server, sin paquete compartido;
  - lo que navega es un `<Link>` con las clases de `Action`, y las ventanas son rutas hijas dentro de `Window`;
  - los tests espejo en `__tests__/`, sin comentarios y sin secretos.
- La foto genérica es la única excepción a "íconos solo de `lucide-react`": la spec la define como un dibujo propio (R12).
- La migración no inserta en `vehicles`, así que no toca el contador.

**Resultado**: pasa en los dos momentos. No hay violaciones que justificar.

## Project Structure

### Documentation (this feature)

```text
specs/006-mi-perfil/
├── spec.md              # Spec (con las aclaraciones del 2026-12-05)
├── plan.md              # Este archivo
├── research.md          # Phase 0: decisiones R1–R17
├── data-model.md        # Phase 1: migración 0005, email_changes, registro, SQL de cada endpoint y estado del client
├── quickstart.md        # Phase 1: controles, datos de prueba, escenarios V1–V10 y verificaciones que vienen de 005
├── contracts/
│   ├── api.md           # Cambios sobre la API de v5: me/profile, me/email-changes, email-changes/confirmations, me/password
│   └── ui.md            # Avatar, AccountMenu, Mi perfil, ventanas, pantalla del enlace, rutas, textos, foco y accesibilidad
├── checklists/
│   └── requirements.md  # Checklist de la spec
└── tasks.md             # Phase 2 (/speckit-tasks; no lo crea /speckit-plan)
```

Este plan también actualizó [specs/README.md](../README.md): la fila de 006. Siguen vigentes [contracts/libreta-pdf.md de v1](../001-libreta-services/contracts/libreta-pdf.md) y [contracts/operations.md de v2](../002-cuentas-sincronizacion/contracts/operations.md).

### Source Code (repository root)

Solo lo que cambia. El resto queda como en el [plan de v5](../005-listas-paginadas/plan.md#source-code-repository-root).

```text
.
├── CLAUDE.md                                   # Paso de mantenimiento al final (ver Fases)
├── README.md                                   # Perfil nuevo de la prueba de carga y el SMTP de prueba
├── specs/README.md                             # Mapa de specs (actualizado al planificar y otra vez al cerrar)
├── client/
│   ├── src/
│   │   ├── styles/global.css                   # --avatar-size-*, --account-button-padding, --account-button-gap, --account-menu-*, --profile-identity-gap
│   │   ├── components/
│   │   │   ├── AccountMenu/  Avatar/  ProfileSkeleton/   # Nuevos
│   │   │   ├── AppHeader/                      # AccountMenu en lugar del email y "Cerrar sesión"
│   │   │   └── AuthCard/                       # title opcional
│   │   ├── pages/
│   │   │   ├── ProfilePage/  ChangeEmailPage/  ChangePasswordPage/  EmailChangeLinkPage/   # Nuevas
│   │   │   ├── DeleteAccountPage/              # Sobre "Mi perfil": goBack("/perfil")
│   │   │   └── MyVehiclesPage/                 # Sin "Eliminar cuenta" ni la línea del final
│   │   ├── router/GuanteraRouter.tsx  AccountRoute.tsx   # #/perfil y sus ventanas, el enlace, el esqueleto de "Mi perfil"
│   │   ├── contexts/GuanteraContext/GuanteraProvider.tsx  # pendingEmail, enterProfile, setPendingEmail
│   │   ├── hooks/useAccountMenu.tsx            # Nuevo: abrir, cerrar, teclado y toques afuera
│   │   ├── hooks/useConfirmHistory.tsx         # El paso que llega tarde
│   │   ├── services/accountService.ts          # getProfile, requestEmailChange, confirmEmailChange, changePassword
│   │   ├── helpers/validateEmailChange.ts  validatePasswordChange.ts   # Nuevos
│   │   ├── constants/texts.ts                  # Los textos de contracts/ui.md
│   │   └── types/                              # Profile, FieldErrorKey, ToastKey, ApiErrorBody, props, hooks y contexto
│   └── __tests__/                              # Espejo de lo de arriba
└── server/
    ├── migrations/0005_mi_perfil.sql           # email_changes, email_sends.kind, activity_log.new_email y eventos
    ├── src/routes/profile.route.ts             # Nuevo
    ├── src/controllers/profile.controller.ts   # Nuevo
    ├── src/services/profile.service.ts         # Nuevo; mail.service.ts y account.service.ts cambian
    ├── src/daos/email_change.dao.ts            # Nuevo; account, login_guard, email_send y cleanup cambian
    ├── src/schemas/profile.schema.ts           # Nuevo
    ├── src/constants/vars.constant.ts  codes.constant.ts  emails.constant.ts
    ├── src/types/app.ts                        # Profile, EmailKind, ActivityEvent, FieldErrors
    ├── src/app.ts                              # Registra profileRoutes
    ├── __tests__/routes/                       # profile, email_change, password_change (nuevos); password_reset, account_deletion, concurrency
    └── load/load-test.js                       # Perfil de research R15
```

**Structure Decision**: los dos paquetes de v5, `client/` y `server/`, con sus capas. v6 no agrega carpetas de primer nivel. Los endpoints de la cuenta van en un archivo de rutas propio (`profile.route.ts`), porque son una pantalla nueva con su controlador y su service; la confirmación del enlace va con ellos aunque no necesite sesión. "Mi perfil" y sus ventanas son pantallas en `pages/`; el menú es un componente de `components/` con su lógica en `hooks/`.

## Fases de implementación

El detalle va en `tasks.md` (`/speckit-tasks`). Cada fase termina con los tests de los dos paquetes en verde, y la app se puede usar en el navegador al final de cada una.

1. **Base**:
   - la migración `0005` con su test sobre una base con datos de v5;
   - las constantes, los códigos de campo, los tipos y los textos de [contracts/ui.md](./contracts/ui.md#textos) y [contracts/api.md](./contracts/api.md#emails), en los dos paquetes;
   - las variables nuevas de `global.css`;
   - `Avatar`, con jest-axe.
2. **API**, con sus tests y el conteo de sentencias ([contracts/api.md](./contracts/api.md)):
   - `LoginGuardDAO.reserveForAccount` (renombre) y la regla del límite compartida en `EmailSendDAO`;
   - `GET /api/me/profile`;
   - `PUT /api/me/password` con la carrera de CL28;
   - `POST /api/me/email-changes` con el SMTP que falla (CL30) y el límite (CL17);
   - `POST /api/email-changes/confirmations` con la cuenta sin confirmar (CL12), la recuperación anulada (CL14) y la carrera de CA19;
   - `applyPasswordReset` (CL13) y la limpieza;
   - `load-test.js` con el perfil de R15.
3. **Client base**: `accountService`, `GuanteraProvider` (`pendingEmail`, `enterProfile`, `setPendingEmail`), los dos helpers con los mismos casos que el server, `ProfileSkeleton`, `AuthCard` con `title` opcional y `useConfirmHistory` con el paso que llega tarde.
4. **User Story 1 (P1)**: `useAccountMenu` y `AccountMenu` en `AppHeader`: abrir y cerrar de todas las formas, teclado, ARIA, el historial y el toque afuera (R10, R11). `AppHeader.css` sin las reglas de "Cerrar sesión". Para que "Mi perfil" del menú lleve a algún lado, la ruta `#/perfil` entra en esta fase con `ProfilePage` mínima (título y "← Mis vehículos").
5. **User Story 2 (P1)**: `ProfilePage` completa con sus tres estados, la identidad, las dos tarjetas y "Eliminar cuenta"; `AccountRoute` con su esqueleto y `discardFreshList`; `DeleteAccountPage` en `#/perfil/eliminar-cuenta`; `MyVehiclesPage` sin "Eliminar cuenta"; `#/eliminar-cuenta` a "Mis vehículos". Con la fase 4, es el producto mínimo de v6.
6. **User Story 3 (P2)**: `ChangePasswordPage` con sus errores, el aviso "Contraseña actualizada." y `setPendingEmail(null)`.
7. **User Story 4 (P2)**: `ChangeEmailPage` con sus errores y el aviso del cambio pendiente; `EmailChangeLinkPage` en sus cinco estados con "Continuar".
8. **User Story 5 (P3)**: los casos de dos dispositivos, sin conexión y con el SMTP caído en las pantallas (CL8, CL20, CL28, CL30), con los tests del provider y de las ventanas.
9. **Polish y cierre**:
   1. Lint, type-check, cobertura de 70 % o más y build en los dos paquetes, y la imagen de producción. `nplus1 scan` otra vez (T069). Un recorrido de un agente en Chrome de escritorio con lo que se pueda probar ahí: el menú y "Mi perfil" a 320, 375, 800 y 1280 px, la letra al 200 % medida con `<iframe>` del mismo origen ([005]), "Slow 4G" y "Offline", y los emails en Mailpit.
   2. README: el perfil nuevo de la prueba de carga (las dos contraseñas y el SMTP de prueba).
   3. Verificaciones manuales de [quickstart.md](./quickstart.md): V1–V10, las de 005 (T079–T118 y T136, con las de 004, 003 y 002), los 48 px y la letra al 200 % en el celular real y el subrayado de "Editar". Las hace el dueño.
   4. **Mantenimiento**: Actualizar CLAUDE.md con las decisiones de diseño y convenciones nuevas de esta feature, una línea por decisión, con referencia a la spec (p. ej. '[003] …'). No agregar entradas por agregar: solo información transversal y relevante para futuras features. Candidatas:
      - `[006]` El cambio de email pendiente vive en `email_changes` (uno por cuenta, en cascada). Se borra al confirmarse, con cualquier contraseña nueva, si falla el envío y en la limpieza al vencer; confirmar el email anula el enlace de recuperación.
      - `[006]` El contador de RN3 de v2 lo comparten el inicio de sesión y las tres ventanas de "Mi perfil" (`LoginGuardDAO.reserveForAccount`), y la contraseña actual correcta lo vuelve a 0 aunque el pedido falle después.
      - `[006]` Cambiar la contraseña escribe solo si el hash sigue siendo el verificado (gana el primero), cierra las otras sesiones y anula los enlaces, en una sentencia.
      - `[006]` `activity_log.new_email` solo en `email_change_requested` y `email_changed` (`CHECK`).
      - `[006]` Un menú que flota sobre la pantalla agrega un paso al historial con `useConfirmHistory`; un toque afuera se frena, quita el paso y se repite sobre el mismo control (`useAccountMenu`).
      - `[006]` "Mi perfil" en `#/perfil`, con sus ventanas `email`, `contrasena` y `eliminar-cuenta`; `pendingEmail` en `GuanteraProvider`. El enlace del email nuevo es `#/confirmar-nuevo-email/:token`.
      - La línea `[004]` de íconos pasa a decir que la foto genérica (`Avatar`) es un SVG propio, la única excepción a `lucide-react`.
      - La línea `[004]` de avisos deja de nombrar "← Mis vehículos" junto a "Cerrar sesión", si hace falta, y la de `[005]` del subrayado saca el encabezado de los casos con `:hover`.

      En ese mismo paso, actualizar `specs/README.md`:
      - la fila de 006 (número, nombre, qué aporta, estado y rama);
      - las filas de 002, 004 y 005 si cambia su estado;
      - las notas `002 -> 006`, `004 -> 006` y `005 -> 006`, con lo que haya cambiado al implementar;
      - el fuera de alcance acumulado.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

Siguen vigentes las justificaciones de v1 a v5 (ver el [plan de v4](../004-diseno-busqueda/plan.md#complexity-tracking)). v6 no agrega violaciones: no suma dependencias, capas ni paquetes. Las tres decisiones que no son las más cortas salen de la spec y están en research: repetir el toque de afuera del menú (R11, aclaración del 2026-12-05 con CA4 y CL10), esperar al SMTP antes de responder (R3, CL30) y comparar el hash al cambiar la contraseña (R5, CL28).
