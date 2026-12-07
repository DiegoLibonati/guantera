# Data Model: Guantera v8 — Mantenimiento técnico (iteración 1)

**Spec**: [spec.md](./spec.md) · **Plan**: [plan.md](./plan.md) · **Research**: [research.md](./research.md)

La iteración 1 no pide ni guarda ningún dato nuevo (Assumptions, principio 5):

- **Base de datos**: sin migración. Las tablas, los `CHECK` y los índices de [006](../006-mi-perfil/data-model.md) siguen iguales. Los códigos de los enlaces, sus hashes y su vencimiento no cambian.
- **API**: sin endpoints nuevos ni cambios en los que hay. Siguen vigentes [contracts/api.md de 006](../006-mi-perfil/contracts/api.md) y los anteriores.
- **Server**: cambian solo los tres caminos de los enlaces de los emails ([R11](./research.md#r11-enlaces-de-los-emails-fr-006-rn5)).
- **Navegador**: cambian las direcciones, la página y el año pasan a `?page` y `?year`, y la primera entrada redirigida lleva una marca en el `state` del historial ([R9](./research.md#r9-primera-entrada-y-goback-us2-escenario-3-ca9-ca13)). Nada se guarda en el almacenamiento.

Lo que sigue es el vocabulario y lo que cambia en el client.

## Glosario: spec → código

| Spec | Código |
| --- | --- |
| Dirección de una pantalla o ventana (RN3) | El `path` de su `<Route>` en `GuanteraRouter`, con las hijas relativas a su pantalla |
| Dirección vieja (RN4) | Una fila `{ from, to }` de `LEGACY_ADDRESSES` (`constants/legacyAddresses.ts`) |
| Llevar a la dirección nueva (RN4) | `LegacyRoute` (`router/LegacyRoute.tsx`) con `toCurrentAddress` (`helpers/toCurrentAddress.ts`) |
| Página y año de las listas (RN3) | `PAGE_PARAM` (`"page"`) y `YEAR_PARAM` (`"year"`), con `listAddress` y `useListAddress` |
| Nombres viejos de la página y el año (RN4) | `LEGACY_PARAMS` (`pagina` → `page`, `anio` → `year`) |
| "Mis vehículos" | `/vehicles` (antes `/`) |
| Inicio, `#/` (RN3) | La fila `/` → `/vehicles` de `LEGACY_ADDRESSES`; sin sesión, `AccountRoute` lleva a `/login` |
| Cualquier otra dirección (FR-009) | `<Route path="*">` dentro de `AccountRoute`, con `<Navigate to="/vehicles" replace />` |
| Primera entrada de la app | `location.key === "default"`, o la marca `entry` que deja `LegacyRoute` (R9) |
| Enlaces de los emails (RN5) | `CONFIRM_LINK_PATH`, `RESET_LINK_PATH` y `EMAIL_CHANGE_LINK_PATH` (`server/src/constants/emails.constant.ts`) |
| Medida en rem (RN1) | Cualquier longitud de los `.css`, con `rem` |
| Corte de pantalla (RN2) | `@media (min-width: 40rem)` y `@media (min-width: 64rem)` en CSS; `WIDE_SCREEN_QUERY` en JS |
| Corte de un campo, un estado o el filtro (RN1, v5) | `@container (max-width: 10rem)` |
| Corte del paginador (RN1, F1 de v7) | `@container (max-width: 12.75rem)` |
| Distancia del globo al borde de la ventana (FR-003) | `TOOLTIP_VIEWPORT_MARGIN_REM` por la letra de la raíz, en `Tooltip` |

## Direcciones

La tabla completa de RN3 y RN4, con la ruta de cada una, la pantalla que la dibuja y su guardia, está en [contracts/addresses.md](./contracts/addresses.md).

### Partes variables

Quedan como en v7, en el mismo lugar (RN3):

| Parte | En la ruta | Se lee con | Reglas |
| --- | --- | --- | --- |
| Número del vehículo | `:vehicleId` | `parseRouteId` | Las de v3: un número entero positivo; si no, "No encontramos lo que buscás." |
| Número del service | `:id` | `parseRouteId` | Las de v4 |
| Código del enlace | `:token` | `useParams` | El que mandó el server, sin cambios. base64url, así que `generatePath` no lo modifica |
| Página | `?page=N` | `listAddress.readListView` | Las de v5: de 1 a `MAX_PAGE`; la página 1 no se escribe |
| Año | `?year=AAAA` | `listAddress.readListView` | Las de v5: de `MIN_SEARCH_YEAR` a `MAX_SEARCH_YEAR`; sin año no se escribe |

### Cómo llega una dirección a su pantalla

```text
dirección que abre el dueño (favorito, enlace, barra del navegador o Atrás)
  │
  ▼
LegacyRoute ── toCurrentAddress(pathname, search)
  │              1. fila de LEGACY_ADDRESSES (la primera que coincide)
  │              2. sin barra al final
  │              3. pagina → page, anio → year
  │
  ├── devuelve una dirección ──► <Navigate replace> (mismo state; entry si era la primera entrada)
  │                                └─► vuelve a empezar con la dirección nueva
  │
  └── null (ya es nueva) ──► <Outlet />
                                ├── GuestRoute: /login, /signup, /verify-email, /forgot-password
                                │     con sesión ──► /vehicles (replace)
                                ├── pantallas de los enlaces: /verify-email/confirm/:token,
                                │     /reset-password/:token, /verify-email-change/:token
                                └── AccountRoute: /vehicles…, /profile…, *
                                      sin sesión ──► /login (replace)
                                      * con sesión ──► /vehicles (replace)
```

`toCurrentAddress` es idempotente: con lo que devuelve, devuelve `null`. Así, cada dirección vieja hace un solo paso por `LegacyRoute`.

### `state` del historial

| Valor | Quién lo pone | Quién lo lee |
| --- | --- | --- |
| `notice` de `RouteState` | `AccountRoute` (sesión cerrada) y `NewPasswordPage` (contraseña guardada) | `LoginPage`, como en v2 |
| `email` y `confirm` de `RouteState` | `LoginPage` y `SignupPage` | `ConfirmEmailPage`, como en v2 |
| `CONFIRM_STATE` (`{ confirm: true }`) | `useConfirmHistory` | `useConfirmHistory` y `useListAddress`, como en v4 y v5 |
| `entry` de `RouteState` (nuevo, `true`) | `LegacyRoute`, al llevar a la nueva desde la primera entrada | `useRouter.goBack`, que la trata como `key === "default"` (R9) |

`LegacyRoute` conserva el `state` que trae la dirección y, si corresponde, le suma `entry`.

## Constantes

**`client/src/constants/vars.ts`** (cambian de valor):

| Constante | v7 | v8 | Uso |
| --- | --- | --- | --- |
| `PROFILE_PATH` | `"/perfil"` | `"/profile"` | "Mi perfil" y sus ventanas (`goBack`, `AccountRoute`, `useAccountMenu`, `EmailChangeLinkPage`) |
| `PAGE_PARAM` | `"pagina"` | `"page"` | Página de las dos listas |
| `YEAR_PARAM` | `"anio"` | `"year"` | Año de la pantalla del vehículo |
| `WIDE_SCREEN_QUERY` | `"(min-width: 40em)"` | `"(min-width: 40rem)"` | El paginador elige `IconButton` o `Action` |

**`client/src/constants/vars.ts`** (cambia de nombre y de unidad, R4):

| v7 | v8 |
| --- | --- |
| `TOOLTIP_VIEWPORT_MARGIN_PX = 8` | `TOOLTIP_VIEWPORT_MARGIN_REM = 0.5` |

**`client/src/constants/legacyAddresses.ts`** (nuevo, solo datos):

| Constante | Contenido |
| --- | --- |
| `LEGACY_ADDRESSES` | Las 17 filas de RN4 como `{ from, to }`, en el orden de [contracts/addresses.md](./contracts/addresses.md#direcciones-viejas-rn4): `/` primero y `/vehiculos/nuevo` antes que `/vehiculos/:vehicleId` |
| `LEGACY_PARAMS` | `{ from: "pagina", to: "page" }` y `{ from: "anio", to: "year" }`. `to` usa `PAGE_PARAM` y `YEAR_PARAM` |

**`server/src/constants/emails.constant.ts`** (cambian de valor): `CONFIRM_LINK_PATH`, `RESET_LINK_PATH` y `EMAIL_CHANGE_LINK_PATH`, con los valores de [R11](./research.md#r11-enlaces-de-los-emails-fr-006-rn5).

## Tipos

En `client/src/types/app.ts` (los tipos exportados van solo en `src/types/`):

| Tipo | Forma | Uso |
| --- | --- | --- |
| `LegacyAddress` (nuevo) | `{ from: string; to: string }` | Las filas de `LEGACY_ADDRESSES` y de `LEGACY_PARAMS` |
| `Address` (nuevo) | `{ pathname: string; search: string }` | Lo que recibe y devuelve `toCurrentAddress` |
| `RouteState` (cambia) | Suma `entry?: true \| undefined` a `notice`, `email` y `confirm` | La marca de la primera entrada (R9) |

## Variables de `global.css`

Cambia una, de unidad y no de valor:

| Variable | v7 | v8 |
| --- | --- | --- |
| `--measure` | `32em` | `32rem` |

Las demás medidas de [contracts/units.md](./contracts/units.md#qué-cambia) cambian en los `.css` de cada componente, con el mismo número. No se agregan variables (R3).
