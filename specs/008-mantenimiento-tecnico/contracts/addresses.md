# Contrato: direcciones de las pantallas y enlaces de los emails (iteración 1)

**Spec**: [spec.md](../spec.md) · **Plan**: [plan.md](../plan.md) · **Research**: [R6–R12](../research.md#r6-cómo-se-llevan-las-direcciones-viejas-fr-005-fr-006-rn4-cl1cl3-cl6-cl7-cl11cl13)

Las direcciones van después del `#` de la barra del navegador (FR-010), con `HashRouter`. La API del server no cambia: sigue en `/api` ([contracts/api.md de 006](../../006-mi-perfil/contracts/api.md)).

## Direcciones nuevas (RN3)

En inglés, en minúsculas, con guiones, en plural para las listas y sin barra al final. Las 17 de esta tabla son las únicas rutas de `GuanteraRouter`, más `*`. Las ventanas son rutas hijas de su pantalla ([004]) y se escriben relativas a ella.

| Pantalla o ventana | Dirección | Ruta (`path`) | Dibuja | Guardia |
| --- | --- | --- | --- | --- |
| "Mis vehículos" | `#/vehicles` | `/vehicles` | `MyVehiclesPage` | `AccountRoute` |
| "Agregar vehículo" | `#/vehicles/new` | `new`, hija de `/vehicles` | `AddVehiclePage` | `AccountRoute` |
| Pantalla de un vehículo | `#/vehicles/{vehículo}` | `/vehicles/:vehicleId` | `VehicleRoute` | `AccountRoute` |
| "Corregir patente" | `#/vehicles/{vehículo}/edit` | `edit`, hija de `/vehicles/:vehicleId` | `EditPlatePage` | `AccountRoute` |
| "Agregar service" | `#/vehicles/{vehículo}/services/new` | `services/new`, hija de `/vehicles/:vehicleId` | `ServiceRecordFormPage` (`mode="new"`) | `AccountRoute` |
| "Editar service" | `#/vehicles/{vehículo}/services/{service}/edit` | `services/:id/edit`, hija de `/vehicles/:vehicleId` | `ServiceRecordFormPage` (`mode="edit"`) | `AccountRoute` |
| "Mi perfil" | `#/profile` | `/profile` (`PROFILE_PATH`) | `ProfilePage` | `AccountRoute` |
| "Cambiar email" | `#/profile/email` | `email`, hija de `/profile` | `ChangeEmailPage` | `AccountRoute` |
| "Cambiar contraseña" | `#/profile/password` | `password`, hija de `/profile` | `ChangePasswordPage` | `AccountRoute` |
| "Eliminar tu cuenta" | `#/profile/delete-account` | `delete-account`, hija de `/profile` | `DeleteAccountPage` | `AccountRoute` |
| "Iniciá sesión" | `#/login` | `/login` | `LoginPage` | `GuestRoute` |
| "Creá tu cuenta" | `#/signup` | `/signup` | `SignupPage` | `GuestRoute` |
| "Confirmá tu email" | `#/verify-email` | `/verify-email` | `ConfirmEmailPage` | `GuestRoute` |
| "Recuperá tu contraseña" | `#/forgot-password` | `/forgot-password` | `RecoverPasswordPage` | `GuestRoute` |
| Enlace de confirmación de email | `#/verify-email/confirm/{código}` | `/verify-email/confirm/:token` | `EmailConfirmationLinkPage` | Ninguna, como en v2 |
| "Creá una contraseña nueva" | `#/reset-password/{código}` | `/reset-password/:token` | `NewPasswordPage` | Ninguna, como en v2 |
| Enlace de cambio de email | `#/verify-email-change/{código}` | `/verify-email-change/:token` | `EmailChangeLinkPage` | Ninguna, como en v6 |
| Cualquier otra dirección | — | `*`, dentro de `AccountRoute` | `<Navigate to="/vehicles" replace />` | `AccountRoute`: sin sesión, `#/login` |

Todas las rutas están dentro de `LegacyRoute`, una ruta sin dirección que corre primero ([R6](../research.md#r6-cómo-se-llevan-las-direcciones-viejas-fr-005-fr-006-rn4-cl1cl3-cl6-cl7-cl11cl13)).

**Orden de las rutas**: React Router elige la más específica, así que `/vehicles/new` gana a `/vehicles/:vehicleId`, como en v7 `/vehiculos/nuevo`. Un número de vehículo que no es un entero positivo, como `new` en `/vehicles/new/edit`, muestra "No encontramos lo que buscás.", como en v7.

### Página y año

| Parámetro | Constante | Valores | Dónde |
| --- | --- | --- | --- |
| `page` | `PAGE_PARAM` | 2 a `MAX_PAGE`; la página 1 no se escribe | `#/vehicles` y `#/vehicles/{vehículo}` |
| `year` | `YEAR_PARAM` | `MIN_SEARCH_YEAR` a `MAX_SEARCH_YEAR`; sin año no se escribe | `#/vehicles/{vehículo}` |

Siguen las reglas de v5: `listAddress` y `useListAddress` los escriben con `replace`, y las ventanas heredan el `search` de su pantalla, también al cerrarse. Ejemplo: la página 2 de un vehículo con el año 2024 es `#/vehicles/42?page=2&year=2024`.

### `#/` y "Mis vehículos"

- `#/` no es una ruta: es la primera fila de la tabla de abajo y lleva a `#/vehicles`, con la página y el año si los trae. Sin sesión, `AccountRoute` lleva después a `#/login`. Atrás no vuelve a `#/` (FR-008).
- Ningún enlace, `navigate`, `goBack`, `goHome` ni aviso de la app usa `/`: "Mis vehículos" es siempre `/vehicles` ([R7](../research.md#r7--mis-vehículos-y-direcciones-desconocidas-fr-008-fr-009-rn3)).

## Direcciones viejas (RN4)

`LEGACY_ADDRESSES`, en `client/src/constants/legacyAddresses.ts`, en este orden. Se usa la primera fila que coincide con `matchPath` (que acepta la barra al final y no distingue mayúsculas, como las rutas), y la nueva se arma con `generatePath` con las mismas partes variables.

| # | `from` | `to` |
| --- | --- | --- |
| 1 | `/` | `/vehicles` |
| 2 | `/vehiculos/nuevo` | `/vehicles/new` |
| 3 | `/vehiculos/:vehicleId` | `/vehicles/:vehicleId` |
| 4 | `/vehiculos/:vehicleId/patente/corregir` | `/vehicles/:vehicleId/edit` |
| 5 | `/vehiculos/:vehicleId/services/nuevo` | `/vehicles/:vehicleId/services/new` |
| 6 | `/vehiculos/:vehicleId/services/:id/editar` | `/vehicles/:vehicleId/services/:id/edit` |
| 7 | `/perfil` | `/profile` |
| 8 | `/perfil/email` | `/profile/email` |
| 9 | `/perfil/contrasena` | `/profile/password` |
| 10 | `/perfil/eliminar-cuenta` | `/profile/delete-account` |
| 11 | `/iniciar-sesion` | `/login` |
| 12 | `/crear-cuenta` | `/signup` |
| 13 | `/confirma-tu-email` | `/verify-email` |
| 14 | `/recuperar-contrasena` | `/forgot-password` |
| 15 | `/confirmar-email/:token` | `/verify-email/confirm/:token` |
| 16 | `/contrasena-nueva/:token` | `/reset-password/:token` |
| 17 | `/confirmar-nuevo-email/:token` | `/verify-email-change/:token` |

La fila 2 va antes que la 3: las dos coinciden con `/vehiculos/nuevo`.

`LEGACY_PARAMS`, en cualquier dirección, vieja o nueva:

| `from` | `to` |
| --- | --- |
| `pagina` | `page` |
| `anio` | `year` |

## `toCurrentAddress` y `LegacyRoute`

`toCurrentAddress({ pathname, search })` devuelve `{ pathname, search }` o `null`:

1. **Dirección**: la primera fila de `LEGACY_ADDRESSES` que coincide; si ninguna coincide, la misma.
2. **Barra al final**: se saca de cualquier dirección que no sea `/` ([R8](../research.md#r8-barra-al-final-cl10-rn3)).
3. **Parámetros**: `pagina` pasa a `page` y `anio` a `year`, con el mismo valor y en el mismo orden. Si ya está el nombre nuevo, gana y el viejo se descarta. Los demás parámetros quedan como están.
4. Si nada cambió, `null`.

Es idempotente: con lo que devuelve, devuelve `null`.

| Abre | Lleva a |
| --- | --- |
| `#/vehiculos/42?pagina=3&anio=2019` | `#/vehicles/42?page=3&year=2019` |
| `#/iniciar-sesion/` | `#/login` |
| `#/vehicles?pagina=2` | `#/vehicles?page=2` (CL8) |
| `#/?pagina=2` | `#/vehicles?page=2` |
| `#/vehicles?page=2&pagina=5` | `#/vehicles?page=2` |
| `#/vehicles/new/` | `#/vehicles/new` |
| `#/contrasena-nueva/9MM9_hU-g1JC` | `#/reset-password/9MM9_hU-g1JC` |
| `#/eliminar-cuenta` (v4, no está en la tabla) | Nada: sigue como dirección desconocida, `#/vehicles` o `#/login` (CL7) |
| `#/vehiculos/42/cualquier-cosa` | Nada: dirección desconocida |

`LegacyRoute`:

- con `null`, dibuja `<Outlet />`;
- con una dirección, dibuja `<Navigate to={dirección} replace state={…} />`, con el `state` que traía la dirección. Si la dirección era la primera entrada (`location.key === "default"`), le suma `entry: true` ([R9](../research.md#r9-primera-entrada-y-goback-us2-escenario-3-ca9-ca13)).

Después, todo sigue como con la dirección nueva: `GuestRoute`, `AccountRoute`, `VehicleRoute` y las pantallas de los enlaces deciden igual que en v7 (CL3, CL6, CL9, CL11, CL13).

## Historial

| Caso | Historial |
| --- | --- |
| Se abre una dirección vieja, `#/`, una con `?pagina` o una con barra al final | La nueva reemplaza a la vieja: Atrás vuelve a lo de antes, nunca a la vieja (CL12) |
| Una ventana abierta desde afuera, con dirección vieja o nueva | "Cancelar", la X, Escape y "Guardar" la cierran yendo a la pantalla de abajo con `replace`, sin salir de Guantera, como en v4 |
| Una ventana abierta desde su pantalla | Atrás la cierra y Adelante la vuelve a abrir (CA13), como en v4 |
| Una dirección desconocida | `#/vehicles` o `#/login`, con `replace`, como en v7 |

`useRouter.goBack(fallback)` trata como primera entrada la que tiene `key === "default"` o `entry` en el `state`.

## Enlaces de los emails (RN5)

Los arma `MailService` como `${APP_URL}${camino}${código}`:

| Email | Camino (`server/src/constants/emails.constant.ts`) | Ejemplo con `APP_URL=http://localhost:3000` |
| --- | --- | --- |
| Confirmación de email | `CONFIRM_LINK_PATH = "/#/verify-email/confirm/"` | `http://localhost:3000/#/verify-email/confirm/{código}` |
| Recuperación de contraseña | `RESET_LINK_PATH = "/#/reset-password/"` | `http://localhost:3000/#/reset-password/{código}` |
| Cambio de email | `EMAIL_CHANGE_LINK_PATH = "/#/verify-email-change/"` | `http://localhost:3000/#/verify-email-change/{código}` |

El asunto, el texto y el formato de texto plano no cambian (v2 y v6). Los enlaces enviados antes (`#/confirmar-email/…`, `#/contrasena-nueva/…` y `#/confirmar-nuevo-email/…`) llegan a la misma pantalla por las filas 15 a 17. La pantalla del enlace es la única que llama a la API: llevar a la nueva no usa el enlace ni cambia cuándo vence.

## Lo que no cambia

- Ningún texto de pantalla, título, mensaje, aviso ni botón (RN6, FR-007).
- La API del server y sus direcciones (`/api/…`).
- El `#` en la dirección (FR-010) y `HashRouter`.
- Lo que el dueño escribe para buscar, que nunca va en la dirección ([005]).

## Controles automáticos

Parte de FR-011 ([R12](../research.md#r12-controles-automáticos-fr-011)). Corren en `.husky/pre-commit` y en el trabajo "Convenciones" de CI.

**Rutas de la app** (test de Jest, `client/__tests__/router/GuanteraRouter.addresses.test.tsx`): llama a `GuanteraRouter`, pasa sus hijos por `createRoutesFromChildren`, junta la dirección de cada ruta con la de sus padres y compara la lista con las 17 direcciones de RN3 más `*`, escritas en el test. Falla si sobra o falta una.

**Direcciones viejas en el client** (falla si encuentra algo):

```sh
grep -rnE --exclude=legacyAddresses.ts '/(vehiculos|perfil|iniciar-sesion|crear-cuenta|confirma-tu-email|recuperar-contrasena|confirmar-email|contrasena-nueva|confirmar-nuevo-email|nuevo|editar|corregir)\b|"(contrasena|eliminar-cuenta)"|\b(pagina|anio)\b' client/src
```

Probado el 2026-12-07 sobre v7: encuentra las 46 direcciones y nombres viejos de `client/src`, y nada más (ni "paginator", ni "de nuevo", ni "Mi perfil").

**Enlaces del server** (falla si encuentra algo):

```sh
grep -rn '#/' server/src | grep -vE '#/(verify-email/confirm|reset-password|verify-email-change)/'
```

Probado el 2026-12-07 sobre v7: encuentra los tres caminos viejos de `emails.constant.ts`.

## Pruebas

Ver [R14](../research.md#r14-pruebas-sc-001sc-009). Cada fila de las tablas de este contrato tiene al menos un test: las de RN3 montando la app (`renderAppStrict`), las de RN4 en `toCurrentAddress` y montando la app, y los enlaces en `mail.service.test.ts`.
