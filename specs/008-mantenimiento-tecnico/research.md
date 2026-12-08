# Research: Guantera v8 — Mantenimiento técnico (iteración 1)

**Spec**: [spec.md](./spec.md) · **Plan**: [plan.md](./plan.md)

Decisiones técnicas de la iteración 1. Cada una dice qué se eligió, por qué y qué se descartó. Las referencias sin "de vN" son de la spec 008.

La iteración 1 no tiene migración, endpoints ni datos nuevos (principio 5, Assumptions). Del server cambian solo los tres enlaces de los emails.

## Resumen

| #   | Tema                                         | Decisión                                                                                                                                                                       |
| --- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| R1  | Qué medidas no están en rem                  | 22 cortes de pantalla y 7 de contenedor en `em`, `--measure: 32em`, tres `1lh` y el `1px` de `.visually-hidden`. En JS, `WIDE_SCREEN_QUERY` y el margen del globo              |
| R2  | Cortes de pantalla y de contenedor           | El mismo número en `rem`: `40rem`, `64rem`, `10rem` y `12.75rem`. En las consultas de medios `em` y `rem` valen lo mismo, y los contenedores tienen la letra de 1 rem           |
| R3  | `1lh`, `--measure` y `1px`                   | `1lh` pasa a `alto de renglón × tamaño de letra` en rem, como ya hace `Window.css`. `--measure: 32rem`. `.visually-hidden` con `0.0625rem`                                     |
| R4  | Margen del globo (FR-003)                    | `TOOLTIP_VIEWPORT_MARGIN_REM = 0.5`, multiplicado por la letra de la raíz al ubicar el globo. Coincide con el `var(--space-2)` que ya usa `Tooltip.css`                        |
| R5  | Lo que sigue en px                           | Las posiciones y altos que el navegador mide mientras se usa, los números de `ICON_SIZES` (proporción del trazo, no medidas de CSS) y la libreta                                |
| R6  | Cómo se llevan las direcciones viejas        | `LegacyRoute`, una ruta sin dirección que envuelve a todas, con `toCurrentAddress` (función pura) y la tabla `LEGACY_ADDRESSES`. `matchPath` y `generatePath` de React Router |
| R7  | `#/`, "Mis vehículos" y direcciones desconocidas | `/` está en la tabla y lleva a `/vehicles` con la página y el año. Ningún enlace de la app lleva a `/`. Lo desconocido, como en v7: `*` → `/vehicles` dentro de `AccountRoute` |
| R8  | Barra al final                               | `LegacyRoute` la saca con `replace`. "Mis vehículos" en `/vehicles` es el comienzo de las direcciones de los vehículos, y la app compara direcciones exactas                    |
| R9  | Primera entrada y `goBack`                   | Al llevar a la nueva desde la primera entrada, `LegacyRoute` marca el `state` con `entry`, y `goBack` la trata como `key === "default"`. Sin esto, cerrar la ventana sale de Guantera |
| R10 | Direcciones nuevas en el código              | Se cambian los textos donde están. `PROFILE_PATH`, `PAGE_PARAM` y `YEAR_PARAM` cambian de valor, no de nombre. Sin constantes nuevas de direcciones                          |
| R11 | Enlaces de los emails                        | Cambian solo `CONFIRM_LINK_PATH`, `RESET_LINK_PATH` y `EMAIL_CHANGE_LINK_PATH`. Los enlaces viejos funcionan en el client, sin llamar a la API al llevar a la nueva           |
| R12 | Controles automáticos (FR-011)               | Un `grep` de unidades en los `.css`, un test de Jest que compara las rutas con RN3 y dos `grep` de direcciones. Corren en `.husky/pre-commit` y en un trabajo nuevo de CI        |
| R13 | "Se ve igual" al píxel (SC-001)              | Chrome de escritorio, marcos del mismo origen, el CSS del último commit contra el nuevo, a 390, 768 y 1.440 px, con la letra normal y con "Grande" ([005], T137 y T138 de 005)   |
| R14 | Pruebas                                      | `toCurrentAddress` con cada fila de RN4; montar la app en cada dirección de RN3 y RN4; el test de las rutas; el globo con 20 px de letra; los 36 archivos de tests con direcciones |
| R15 | Lo que viene de 007                          | T059–T117 de 007, la flecha del filtro con la lista abierta y T069 de 003 pasan a esta iteración, sobre v8                                                                     |

## R1. Qué medidas no están en rem (FR-001, RN1)

**Decisión**: este es el inventario completo, sacado con `grep` sobre `client/src` el 2026-12-07. Todo lo demás de los `.css` ya está en `rem`, sin unidad, en `%`, en unidades de la ventana (`vw`, `vh`, `dvh`) o en `ms`.

| Dónde | Hoy | Cuántos |
| --- | --- | --- |
| Cortes de pantalla (`@media (min-width: …)`) | `40em` y `64em` | 22, en `global.css` (4), `AppHeader` (2), `Toast` (2), `MyVehiclesPage` (2), `AuthCard`, `ConfirmDialog`, `Paginator`, `ProfileSkeleton`, `ServiceRecordFilters`, `ServiceRecordItem`, `StateCard`, `VehicleCard`, `Window`, `ProfilePage`, `ServiceRecordFormPage` y `VehiclePage` |
| Cortes de los campos y los estados (`@container`) | `10em` | 6: `TextField`, `PasswordField`, `WorkDoneField`, `DateField`, `ServiceRecordFilters` y `StateCard` |
| Corte del paginador (`@container`) | `12.75em` | 1: `Paginator` |
| Largo máximo de "Qué se hizo" | `--measure: 32em` | 1: `global.css`, usado en `ServiceRecordItem` |
| Ícono centrado con el primer renglón | `1lh` | 3: `AlertMessage`, `FieldHint` y `Toast` |
| Texto oculto para lectores de pantalla | `1px` y `-1px` | 3 declaraciones en `.visually-hidden` (`global.css`) |
| `WIDE_SCREEN_QUERY` (`vars.ts`) | `(min-width: 40em)` | 1, el paginador con `useMediaQuery` |
| `TOOLTIP_VIEWPORT_MARGIN_PX` (`vars.ts`) | `8` | 1, `Tooltip` |

**Por qué un inventario**: la aclaración del 2026-12-07 dice que nada cambia a la vista. Con la lista cerrada, cada cambio se puede justificar uno por uno (R2 a R4), y el control de R12 confirma que no quedó ninguno.

**Alternativas descartadas**: pasar los cortes a px fijos (lo pedía la descripción; lo reemplazó la última aclaración del 2026-12-07) y dejar los `em` que dan lo mismo (el dueño quiere una sola unidad).

## R2. Cortes de pantalla y de contenedor en rem (FR-001, FR-002, RN1, RN2)

**Decisión**: el mismo número, con `rem`: `@media (min-width: 40rem)`, `@media (min-width: 64rem)`, `@container (max-width: 10rem)` y `@container (max-width: 12.75rem)`. `WIDE_SCREEN_QUERY` pasa a `(min-width: 40rem)`.

**Por qué da lo mismo**:

- **Consultas de medios**: en una consulta de medios, `em` y `rem` se calculan con el tamaño de letra inicial, el que el dueño elige en el navegador, y no con el de `html` (Media Queries Level 4, "relative units"). Con la letra normal, `40rem` son 640 px; con "Grande" (20 px), 800 px. Es lo de hoy con `40em`, así que los cortes siguen creciendo con la letra (RN2, SC-002). `matchMedia` en JS se calcula igual.
- **Consultas de contenedor**: en una consulta de contenedor, `em` se calcula con la letra del contenedor (CSS Containment Level 3). Los seis contenedores de las siete consultas (`.text-field__control`, que también usa `DateField`, `.password-field__control`, `.work-done-field`, `.service-record-filters__fields`, `.state-card` y `.paginator`) no fijan su tamaño de letra: heredan los `1rem` del `body`. Las etiquetas y los textos chicos están en sus hijos. Así, `10em` y `10rem` son el mismo ancho con cualquier letra, y la letra al 200 % sigue armando los campos y el paginador como en v5 y v7 (SC-003).
- **Navegadores**: hubo un error de Safari, en 2016, con `rem` en las consultas de medios y el zoom, que hace años está corregido. Los navegadores de los últimos 2 años de v1 calculan `em` y `rem` igual. Se comprueba con Safari real en las verificaciones que vienen de 007 (R15).

**Alternativas descartadas**: variables de CSS para los cortes (`var()` no funciona dentro de `@media` ni de `@container`); un `@custom-media` con PostCSS (suma una dependencia para dos valores).

## R3. `1lh`, `--measure` y `1px` (FR-001, FR-003, RN1)

**Decisión**:

- **`1lh`** (el ícono centrado con el primer renglón): pasa a `alto de renglón × tamaño de letra` del propio elemento, ya en rem, como hace `Window.css` desde v7 con `calc((var(--font-size-heading) * 1.25 - var(--control-height)) / 2)`:
  - `AlertMessage`: `calc((1.5 * var(--font-size-sm) - var(--icon-size-control)) / 2)`. El mensaje tiene la letra chica y el renglón de 1,5 del `body`; ningún contenedor de los mensajes cambia el renglón;
  - `Toast`: `calc((1.5 * var(--font-size-md) - var(--icon-size-control)) / 2)`. El aviso hereda la letra de 1 rem y el renglón de 1,5;
  - `FieldHint`: su renglón ya está fijo en `1.25rem`, así que `calc((1.25rem - var(--icon-size-error)) / 2)`.
- **`--measure`**: `32rem`. La usa `.service-record-item__work-done`, que hereda la letra de 1 rem (la cambian solo la fecha, el costo y el kilometraje, que son hermanos).
- **`.visually-hidden`**: `width` y `height` de `0.0625rem` y `margin` de `-0.0625rem`, como pide RN1 ("todo en rem, sin ningún px"). El elemento está recortado (`clip: rect(0 0 0 0)`) y no pinta nada, así que no se ve con ningún tamaño de letra. Con "Grande" su caja mide 1,25 px en lugar de 1, y por eso la comparación de R13 deja afuera los elementos que no se pintan.

**Por qué**: RN1 dice que ninguna medida depende "de la letra o del renglón del propio elemento". `lh` depende del renglón. La cuenta da exactamente lo mismo: Chrome calcula `1lh` como `line-height × font-size`, y con letra de 14 px y renglón de 1,5 son 21 px, igual que `1.5 * 0.875rem`; con "Grande", 26,25 px en los dos casos.

**Alternativas descartadas**: una variable nueva por cada renglón (`--alert-line-height`…): son tres usos, y el patrón de `Window.css` ya está aceptado. Dejar `1lh`: no cumple RN1.

## R4. Margen del globo (FR-003, RN6)

**Decisión**: `TOOLTIP_VIEWPORT_MARGIN_PX = 8` pasa a `TOOLTIP_VIEWPORT_MARGIN_REM = 0.5`. En `Tooltip`, al ubicar el globo, el margen es ese número por la letra de la raíz que calcula el navegador (`parseFloat(getComputedStyle(document.documentElement).fontSize)`), y `placeTooltip` lo sigue recibiendo en px, sin cambios. Con la letra normal son 8 px; con "Grande", 10 px.

**Por qué**: es la única diferencia que la spec permite (FR-003 y RN6). El ancho máximo del globo ya usa `100vw - 2 * var(--space-2)` en `Tooltip.css`, que es `0.5rem`: el margen de JS y el de CSS pasan a ser el mismo. Es el único nombre que cambia en la iteración, porque lleva la unidad: dejar `_PX` con un valor en rem diría lo contrario de lo que hace. Fuera de alcance lo suma como única excepción (aclaración del 2026-12-07).

**En los tests**: jsdom no calcula la letra de la raíz. `jest.setup.ts` fija `document.documentElement.style.fontSize = "16px"` en su `beforeEach`, antes de cada test, como el navegador: así un test que la cambia no afecta a los demás. Un test de `Tooltip` la pasa a 20 px y espera 10 px de margen.

**Alternativas descartadas**: leer `--space-2` desde el CSS (jsdom no lo calcula y habría que convertir `rem` a px igual); ubicar el globo solo con CSS (`anchor-position` todavía no está en todos los navegadores de v1).

## R5. Lo que sigue en px (RN1 "No cambian", Assumptions)

**Decisión**: quedan como están, y el control de R12 no los mira porque no son estilos:

- **Lo que mide el navegador mientras se usa**: `top` y `left` del globo en `Tooltip.tsx` y el alto de "Qué se hizo" en `WorkDoneField.tsx`, que se escriben en px a partir de `getBoundingClientRect` y `scrollHeight` (Assumptions, "Lo que el navegador calcula mientras se usa").
- **`ICON_SIZES`** (`{ error: 16, control: 20, state: 32, avatar: 56 }`): son números del SVG, no medidas de CSS. Sirven para que el trazo mida 1,75 px con la letra normal (`1.75 × 24 / tamaño`) y crezca con el ícono. El tamaño en pantalla sale de `--icon-size-*`, en rem, de `Icon.css`. RN1 dice que el trazo no cambia.
- **La libreta**: sus medidas son puntos de PDF (`LOGBOOK_*`), no píxeles de pantalla.

**Alternativa descartada**: pasar `ICON_SIZES` a rem y calcular el trazo con la letra de la raíz: cambia `Icon` sin que cambie nada a la vista.

## R6. Cómo se llevan las direcciones viejas (FR-005, FR-006, RN4, CL1–CL3, CL6, CL7, CL11–CL13)

**Decisión**:

- **`constants/legacyAddresses.ts`**: la tabla de RN4 como datos. `LEGACY_ADDRESSES` es una lista de pares `{ from, to }` con patrones de React Router (`/vehiculos/:vehicleId/services/:id/editar` → `/vehicles/:vehicleId/services/:id/edit`), y `LEGACY_PARAMS`, los nombres viejos de la página y el año (`pagina` → `page`, `anio` → `year`). Es el único archivo de `src/` con las direcciones viejas (FR-011).
- **`helpers/toCurrentAddress.ts`**: función pura que recibe `{ pathname, search }` y devuelve la dirección nueva, o `null` si ya es nueva. Hace tres cosas, en orden:
  1. busca la primera fila de `LEGACY_ADDRESSES` con `matchPath` (que acepta la barra al final, como las rutas) y arma la nueva con `generatePath`, con las mismas partes variables;
  2. saca la barra del final (R8);
  3. cambia `pagina` por `page` y `anio` por `year`, con el mismo valor y en el mismo orden. Si la dirección ya trae el nombre nuevo, gana ese y el viejo se descarta.
- **`router/LegacyRoute.tsx`**: una ruta sin dirección que envuelve a todas las de `GuanteraRouter`. Si `toCurrentAddress` devuelve una dirección, dibuja `<Navigate replace>` hacia ella, con el mismo `state` (y la marca de R9); si no, `<Outlet />`. Como envuelve también a `*`, corre para cualquier dirección, antes que `GuestRoute`, `AccountRoute` y las pantallas de los enlaces.

**El orden de la tabla importa**: `/vehiculos/nuevo` va antes que `/vehiculos/:vehicleId`, porque las dos coinciden con `/vehiculos/nuevo`. Un test lo cuida.

**Qué garantiza**:

- la dirección vieja se reemplaza en el historial: Atrás no vuelve a ella (CL12);
- después de llevar a la nueva, la sesión la deciden `GuestRoute` y `AccountRoute`, como con cualquier dirección: una vieja sin sesión termina en `#/login` (CL6) y una vieja de las pantallas sin sesión, con sesión, en "Mis vehículos" (CL11);
- un vehículo que no existe muestra "No encontramos lo que buscás." en su dirección nueva (CL3);
- una dirección vieja que no está en la tabla, como `#/eliminar-cuenta` de v4, no coincide con ninguna fila y sigue como cualquier dirección desconocida (CL7);
- el enlace viejo de un email llega a la pantalla nueva del enlace, que es la única que llama a la API: llevar a la nueva no usa el enlace ni cambia cuándo vence (RN5, CL2, CL13).

**Alternativas descartadas**:

- **Una `<Route>` por cada dirección vieja**: mezcla las viejas con las nuevas en `GuanteraRouter`, no resuelve `?pagina` en las direcciones nuevas (CL8) y el test de R12 tendría que distinguirlas.
- **Reescribir `location.hash` en `index.tsx` antes de montar la app**: no ve una dirección vieja que se escribe en la barra con Guantera abierta, ni las de los tests, que usan `MemoryRouter`.
- **Leer `pagina` y `anio` como respaldo en `listAddress`**: solo arregla las pantallas con listas; una ventana abierta con `?pagina` seguiría con el nombre viejo (CL8).

## R7. `#/`, "Mis vehículos" y direcciones desconocidas (FR-008, FR-009, RN3)

**Decisión**:

- **`#/`** es la primera fila de `LEGACY_ADDRESSES` (`/` → `/vehicles`), porque RN4 la lista y lleva a lo mismo que RN3. Así conserva la página y el año: `#/?pagina=2` lleva a `#/vehicles?page=2`. Sin sesión, `AccountRoute` lleva después a `#/login`. Las dos veces es `replace`, así que Atrás no vuelve a `#/` (escenario 6 de la User Story 1).
- **Ningún enlace ni `navigate` de la app lleva a `/`**: "Mis vehículos" es `/vehicles` en todos lados, incluidos `goBack`, `goHome`, `BackLink`, el nombre "Guantera" del encabezado, `NotFoundPage`, `GuestRoute` y los avisos de `NoticeContext`. Los avisos fijos están atados a una dirección (`showAlert(key, path)`) y se borran cuando cambia: un aviso puesto para `/` se borraría al llevar a `/vehicles`.
- **Lo desconocido**: `*` sigue dentro de `AccountRoute` y pasa a `<Navigate to="/vehicles" replace />`. Con sesión va a "Mis vehículos" y sin sesión `AccountRoute` lleva a `#/login`, como en v7 (FR-009, aclaración del 2026-12-07). "No encontramos lo que buscás." sigue solo en `VehicleRoute` y en "Editar service".

**Alternativa descartada**: una `<Route index>` con `<Navigate to="/vehicles">`: perdería la página y el año de `#/?pagina=2`, porque `LegacyRoute` cambia el nombre del parámetro antes y `/` llevaría a `/vehicles` sin `search`.

## R8. Barra al final (CL10, RN3)

**Decisión**: `toCurrentAddress` saca la barra del final de cualquier dirección que no sea `/`, y `LegacyRoute` lleva a la dirección sin ella, con `replace`. `#/login/` termina en `#/login` y `#/iniciar-sesion/` en `#/login`.

**Por qué**: en v7 la barra al final funcionaba porque React Router la acepta. En v8, "Mis vehículos" pasa de `/` a `/vehicles`, que es el comienzo de las direcciones de los vehículos, y la app compara direcciones exactas:

- `AccountRoute` elige el esqueleto con `startsWith("/vehicles/")`: con `#/vehicles/` dibujaría el de un vehículo en lugar del de "Mis vehículos";
- `useListAddress` solo escribe la página si la dirección es exactamente la de su pantalla;
- `NoticeContext` borra el aviso si la dirección no es exactamente la suya.

Sacar la barra deja una sola forma de cada dirección, como dice RN3 ("sin barra al final"), y CL10 se cumple también para las pantallas con listas. Para el dueño solo cambia la barra del navegador (RN6).

**Alternativa descartada**: tolerar la barra en cada comparación (`matchPath` en `AccountRoute`, `useListAddress` y `NoticeContext`): tres arreglos en lugar de uno, y la próxima comparación exacta volvería a fallar.

## R9. Primera entrada y `goBack` (US2, escenario 3; CA9, CA13)

**Decisión**: cuando `LegacyRoute` lleva a la nueva desde la primera entrada de la app (`location.key === "default"`), suma `entry: true` al `state`. `useRouter.goBack` trata como primera entrada la que tiene `key === "default"` o esa marca: en las dos, cierra la ventana yendo a la pantalla de abajo con `replace`, en lugar de `navigate(-1)`.

**Por qué**: `goBack` sabe que una ventana se abrió desde afuera porque su entrada tiene la `key` `"default"`. Pero `<Navigate replace>` crea una `key` nueva. Sin la marca, al abrir `#/vehiculos/42/services/nuevo` desde un favorito, "Cancelar", la X y Escape harían `navigate(-1)`: en una pestaña nueva no pasa nada y la ventana no se cierra, y en una pestaña con historia, se sale de Guantera. En v7 no pasaba, porque ninguna redirección al entrar terminaba en una ventana. Pasa con todas las direcciones viejas de ventanas, con `?pagina` en una ventana y con la barra al final (`#/vehicles/new/`).

La marca no molesta después: las ventanas se abren con `push`, sin `state`, y las pantallas no usan `goBack`. `useListAddress` la conserva al escribir la página, como conserva cualquier `state`.

**Test que falla antes de la corrección**: montar la app en `#/vehiculos/42/services/nuevo`, tocar "Cancelar" y esperar la pantalla del vehículo en `/vehicles/42`. Con `MemoryRouter`, `navigate(-1)` en la primera entrada no hace nada, así que sin la marca la ventana sigue abierta.

**Alternativas descartadas**: `window.history.state.idx` de `HashRouter` (no existe con `MemoryRouter` en los tests); `useNavigationType() === "REPLACE"` (también es `REPLACE` cuando una pantalla escribe su página).

## R10. Direcciones nuevas en el código (FR-004, Fuera de alcance)

**Decisión**: cada dirección se cambia donde está escrita, sin constantes nuevas:

- `GuanteraRouter`: las rutas de RN3, con las hijas relativas como hoy (`new`, `edit`, `services/new`, `services/:id/edit`, `email`, `password`, `delete-account`) dentro de `LegacyRoute`;
- `PROFILE_PATH = "/profile"`, `PAGE_PARAM = "page"` y `YEAR_PARAM = "year"` cambian de valor y conservan el nombre;
- `ADD_VEHICLE_PATH` de `AccountRoute` pasa a `"/vehicles/new"`, y `isVehiclePath`, a `startsWith("/vehicles/")`. `isVehiclePath` deja de comparar con `/vehiculos/nuevo/`, la dirección con la barra al final: `LegacyRoute` ya la saca antes de dibujar `AccountRoute` (R8), así que esa comparación no puede darse;
- los enlaces y `navigate` de 13 pantallas, 4 componentes, `GuestRoute`, `AccountRoute` y `useRouter`.

**Por qué**: Fuera de alcance dice que no se renombran archivos, componentes ni variables. Una tabla de constantes para todas las direcciones obligaría a reemplazar `PROFILE_PATH` y los textos de 20 archivos por nombres nuevos, sin que el dueño gane nada. El test de R12 compara las rutas con RN3, y el `grep` de R12 impide que vuelva una dirección vieja.

**Alternativa descartada**: `ROUTES` con todas las direcciones y `generatePath` en cada enlace. Es una reorganización del código que no pide la spec; si hace falta, va en otra iteración.

## R11. Enlaces de los emails (FR-006, RN5)

**Decisión**: en `server/src/constants/emails.constant.ts` cambian solo los tres caminos:

| Constante                | v7                          | v8                               |
| ------------------------ | --------------------------- | -------------------------------- |
| `CONFIRM_LINK_PATH`      | `/#/confirmar-email/`       | `/#/verify-email/confirm/`       |
| `RESET_LINK_PATH`        | `/#/contrasena-nueva/`      | `/#/reset-password/`             |
| `EMAIL_CHANGE_LINK_PATH` | `/#/confirmar-nuevo-email/` | `/#/verify-email-change/`        |

`MailService` sigue armando `${APP_URL}${camino}${código}`. El asunto, el texto y el formato no cambian (RN5). Los códigos, sus hashes, el vencimiento y el uso único tampoco: la base no se toca.

**Enlaces enviados antes**: llegan al client con la dirección vieja y `LegacyRoute` los lleva a la nueva (R6) antes de montar la pantalla del enlace. Esa pantalla es la que llama a la API, una sola vez, como en v2 y v6. Los códigos son base64url, así que `generatePath`, que codifica con `encodeURIComponent`, los deja iguales.

**Alternativa descartada**: que el server acepte o redirija las direcciones viejas. Las direcciones van después de `#`, que el navegador nunca manda al server.

## R12. Controles automáticos (FR-011)

**Decisión**: tres búsquedas con `grep` y un test de Jest. Corren antes de cada commit, en `.husky/pre-commit`, y en cada cambio, en un trabajo nuevo de CI, "Convenciones". El detalle de cada búsqueda está en [contracts/units.md](./contracts/units.md#control-automático) y [contracts/addresses.md](./contracts/addresses.md#controles-automáticos).

| Control | Qué hace | Dónde |
| --- | --- | --- |
| Medidas | Falla si un `.css` de `client/src` tiene un número seguido de `px` u otra unidad absoluta, o de `em`, `ex`, `ch`, `lh`, `cap` o `ic` (RN1). `rem`, `%`, `vw`, `vh`, `dvh`, `ms`, `fr` y los valores sin unidad pasan | `grep` |
| Rutas de la app | Recorre el árbol de `GuanteraRouter` (`createRoutesFromChildren`), junta las direcciones de las rutas anidadas y las compara con las 17 de RN3 más `*`. Falla si sobra o falta una | Test de Jest, `client/__tests__/router/GuanteraRouter.addresses.test.tsx` |
| Direcciones viejas en el client | Falla si `client/src` tiene una dirección o un parámetro de RN4 fuera de `constants/legacyAddresses.ts` | `grep` |
| Enlaces del server | Falla si `server/src` tiene una dirección de pantalla (`#/…`) que no sea uno de los tres enlaces de RN3 | `grep` |

**Por qué así**:

- Las medidas se buscan como los comentarios de los `.css`, que hoy rechaza un `grep` de CI ("como la que hoy rechaza los comentarios", aclaración del 2026-12-07). ESLint no lee CSS sin sumar `@eslint/css`.
- Las rutas se comparan con un test porque la aclaración lo pide, y porque las rutas anidadas se arman juntando sus partes, cosa que un `grep` no puede. El test no dibuja nada: llama a `GuanteraRouter`, que no usa hooks, y lee sus `<Route>`. Tarda unos segundos, así que entra en el commit.
- El test mira las rutas, no los enlaces: un `<Link>` o un `navigate` a una dirección fuera de RN3 no lo hace fallar. Esos los cuidan los tests de cada pantalla y componente, que comprueban el `href` o la dirección a la que llevan, y la búsqueda de direcciones viejas.
- Los tests del server levantan PostgreSQL con Docker, así que no pueden correr antes de cada commit. Por eso los enlaces del server se controlan con un `grep`, y además los tests de `MailService` comparan el texto completo de cada email en CI.
- **Trabajo nuevo de CI**: se suma `conventions` ("Convenciones") con las tres búsquedas, y `build-docker` pasa a necesitarlo. No se renombra "Sin comentarios", porque una regla de protección de la rama puede pedirlo por su nombre. El test de Jest corre en el trabajo del client, con `npm run test:coverage`.
- **`.husky/pre-commit`**: primero las tres búsquedas, después el test de Jest en `client/` y después `lint-staged` en los dos paquetes, como hoy. Husky corre el archivo con `sh -e`, también en Windows (el `sh` de Git), así que `grep` está.

**Alternativas descartadas**:

- **Stylelint** con `unit-disallowed-list`: suma una dependencia y su configuración para una sola regla.
- **Una regla de ESLint para las direcciones**: no puede juntar las rutas anidadas, y el server tendría la tabla de RN3 en su configuración.
- **Un archivo de comandos en la raíz** para no repetir las búsquedas en `ci.yml` y en `.husky/pre-commit`: CLAUDE.md lista lo que va en la raíz, y las búsquedas de "Sin comentarios" ya están escritas en `ci.yml`. Son tres renglones; quickstart comprueba que las dos copias fallan igual.

## R13. "Se ve igual" al píxel (FR-003, SC-001, SC-002, SC-003, CL4, CL5)

**Decisión**: el procedimiento de T137 y T138 de 005 ([005] de CLAUDE.md), sin herramientas nuevas:

- Chrome de escritorio, con Guantera en `http://localhost:3000` y un marco (`<iframe>`) del mismo origen por cada ancho: 390, 768 y 1.440 px.
- En cada marco, con el código nuevo, se mide la caja (`getBoundingClientRect`) de cada elemento que se pinta y de cada renglón de texto (`Range.getClientRects`). Después se cambia el contenido de cada `<style>` de Vite por el `.css` del último commit (`git show HEAD:…`) y se mide otra vez. El JS de las dos mediciones es el mismo, así que las diferencias solo pueden venir del CSS.
- Se comparan al píxel todas las pantallas, ventanas, confirmaciones, estados y pantallas sin sesión, con los datos de prueba de quickstart.
- **Letra "Grande"**: en Chrome, Configuración → Aspecto → Tamaño de fuente → Grande (20 px). Si quien mide no puede cambiar la configuración, `html { font-size: 125% }` en el marco da lo mismo para todo salvo los cortes de pantalla, que siguen en 640 y 1.024 px; por eso SC-002 se mide aparte, con la configuración real.
- **Se dejan afuera**: los elementos que no se pintan (`.visually-hidden`, R3) y la posición del globo con otro tamaño de letra (FR-003, R4).
- **La letra al 200 % en 320 px** (SC-003) y la letra "Muy pequeña" (CL4) se recorren como en V6 de v7, y el zoom (CL5) con Ctrl + y Ctrl −.

**Por qué**: es la medición que acordó el dueño (aclaración del 2026-12-07) y la que ya se usó en 005. jsdom no calcula la disposición, así que no hay un test de Jest para esto.

## R14. Pruebas (SC-001–SC-009)

**Decisión**: Jest + Testing Library, con `renderAppStrict` para montar la app en una dirección ([005]). Cobertura de 70 % o más en los dos paquetes.

- **`toCurrentAddress`** (función pura, `__tests__/helpers/toCurrentAddress.test.ts`): cada fila de RN4, con y sin página y año; `/vehiculos/nuevo` antes que `/vehiculos/:vehicleId`; la barra al final en una vieja y en una nueva; `?pagina` en una dirección nueva (CL8); el nombre nuevo gana al viejo; una dirección nueva devuelve `null`; una vieja que no está en la tabla devuelve `null` (CL7); un código de enlace con `-` y `_` queda igual.
- **`LegacyRoute`** (`__tests__/router/LegacyRoute.test.tsx`), con un router de prueba: dibuja la ruta hija con una dirección nueva; con una vieja, termina en la nueva con `replace` y el mismo `state`; con la primera entrada suma `entry`, y si no, no.
- **`GuanteraRouter`**, montando la app, en `__tests__/router/GuanteraRouter.test.tsx`, en dos `describe` nuevos, "new addresses (RN3 of 008)" y "old addresses (RN4 of 008)":
  - cada dirección de RN3, con y sin sesión: la pantalla o ventana que corresponde y la dirección sin cambiar (SC-004);
  - cada dirección de RN4: la pantalla o ventana nueva, la dirección nueva y "volver" sin pasar por la vieja (SC-005, CL12); sin sesión, "Iniciá sesión" (CL6); con sesión, las pantallas sin sesión llevan a "Mis vehículos" (CL11);
  - `#/` con y sin sesión, `#/?pagina=2` y una dirección desconocida (SC-007);
  - el test de R9 (primera entrada): falla antes de la corrección;
  - los tres enlaces viejos de los emails, con `StrictMode`: la API se llama una vez con el código (SC-006, CL2, CL13).
- **`GuanteraRouter.addresses.test.tsx`**: el control de R12.
- **`Tooltip`**: el margen de 10 px con la letra de la raíz en 20 px (R4).
- **Los 36 archivos de tests con direcciones**: los 30 que hoy usan direcciones viejas (396 renglones) y 6 que solo usan `"/"` (`__mocks__/render.mock.tsx` y los tests de `AppHeader`, `BackLink`, `StateCard`, `VehicleScreenSkeleton` y `NotFoundPage`). Pasan a las direcciones nuevas. Los que prueban `/` pasan a `/vehicles`, salvo los que prueban que `/` lleva a `/vehicles`. Los `href` esperados también (`/vehicles/80`).
- **Server**: `mail.service.test.ts` con los tres enlaces nuevos y el resto del texto igual.
- **Textos** (SC-008): `git diff` de `texts.ts` y de `emails.constant.ts` contra el último commit; solo cambian los tres caminos del server.
- **Disposición**: R13, en Chrome. La convención de medidas la cuida el control de R12.

## R15. Lo que viene de 007 (Assumptions)

**Decisión**: T059–T117 de [tasks.md de 007](../007-iconos/tasks.md), con lo que les falta según su lista "Pasa a la próxima spec", la flecha del filtro por año con la lista abierta y T069 de 003 pasan a las tareas de esta iteración. Se hacen sobre v8 con las guías de 007 a 002; [quickstart.md](./quickstart.md#verificaciones-que-vienen-de-007) dice cómo leer las direcciones viejas de esas guías.

**Por qué**: lo pide Assumptions. Son verificaciones manuales que necesitan dispositivos, cuentas o producción reales; ninguna cambia código.
