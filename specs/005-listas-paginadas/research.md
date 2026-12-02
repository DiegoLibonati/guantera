# Research: Guantera v5 — Listas paginadas

**Fecha**: 2026-12-01 · **Spec**: [spec.md](./spec.md) · **Plan**: [plan.md](./plan.md) · **Base**: research de [v4](../004-diseno-busqueda/research.md), [v3](../003-varios-vehiculos/research.md), [v2](../002-cuentas-sincronizacion/research.md) y [v1](../001-libreta-services/research.md)

Siguen vigentes todas las decisiones de v1 a v4 salvo lo que este documento cambia. Las referencias a otras versiones dicen "R14 de v4"; sin esa aclaración, el número es de este documento.

La spec llegó al plan con seis aclaraciones del dueño. Al planificar quedaba abierta una sola decisión, que la spec le pasaba a esta versión: cómo se marca el campo Email. El dueño la tomó el 2026-12-01 y quedó en Clarifications y Assumptions de la spec (R14). No queda nada sin aclarar.

## Resumen

| #   | Tema                                                | Decisión en una línea                                                                                                                                                 |
| --- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R1  | Dónde se pagina (FR-005, RN7)                       | En el server, con `LIMIT`/`OFFSET` y los totales en la misma sentencia. Cada página se pide al mostrarla, también en "Mis vehículos"                                  |
| R2  | API (FR-001, FR-002, FR-006, FR-015)                | `GET /api/me?page=N`, `POST /api/vehicles/:vehicleId/services/search` y `GET /api/vehicles/:vehicleId/services/:serviceId`. `GET /api/vehicles/:vehicleId`, solo para la libreta |
| R3  | Búsqueda en el server (FR-006, RN13 de v4)          | Las palabras se normalizan en el server con el mismo algoritmo del client, y "Qué se hizo" se normaliza en SQL; un test comprueba que dan lo mismo                     |
| R4  | Página que ya no existe y año sin services (RN4, RN6) | El server corrige la página y el año en la misma sentencia y devuelve los que aplicó                                                                                 |
| R5  | Orden e índice (RN3, RN8)                           | El server ordena como RN6 de v1, con un índice nuevo en ese orden (migración `0004`)                                                                                  |
| R6  | Estado del client (FR-007, FR-009, RN4, RN7)        | `GuanteraProvider` guarda la página que se ve y la última vista pedida; solo la respuesta más nueva cambia la pantalla. La página (y el año del vehículo) va en la dirección, con `replace` |
| R7  | Después de guardar o eliminar (RN5, CL17)           | Primero el cambio, después la misma vista otra vez, sin tarjetas grises. La ventana espera las dos respuestas                                                        |
| R8  | Paginador (RN1, FR-003, FR-004)                     | Un solo componente `Paginator`, con grilla de dos filas en el celular y una desde 40em                                                                                |
| R9  | Desplazamiento, foco y anuncios (RN7)               | `PagedList`, común a las dos listas: su contenedor fijo recibe el foco y la pantalla vuelve arriba de todo; "Página X de Y" se anuncia con una región `polite`          |
| R10 | Búsqueda mientras se escribe (RN7, CL15)            | Pausa de 300 ms; el año y "Limpiar filtros" piden enseguida                                                                                                           |
| R11 | "Editar service" fuera de la página (CL13)          | La ventana pide ese service si no está en la página que se ve                                                                                                         |
| R12 | Privacidad de la búsqueda (FR-015)                  | Lo que se escribe va en el cuerpo del pedido, nunca en la dirección, y ningún registro lo guarda                                                                     |
| R13 | Rendimiento y prueba de carga (RN8)                 | Una sentencia por lectura, el perfil nuevo en `seed.ts` y las acciones nuevas en `load-test.js`, con la página al día dentro del tiempo de guardar                     |
| R14 | Campo Email (decisión del dueño)                    | `type="text"` con `inputMode="email"` y `autoComplete="username"`                                                                                                     |
| R15 | Pruebas                                             | Rutas contra PostgreSQL real con conteo de sentencias, paridad de la normalización, carreras en el client y los huecos de jsdom                                     |
| R16 | Lo que viene de v4                                  | T090–T116 sobre v5, los 48 px en el celular real y T069 otra vez                                                                                                     |

## R1. Dónde se pagina y cómo se piden las páginas (FR-005, RN7, CL5)

- **Decisión**: el server arma cada página. "Mis vehículos" pide 12 vehículos con `LIMIT 12 OFFSET (página − 1) × 12`, y la pantalla del vehículo pide 10 services con `LIMIT 10 OFFSET (página − 1) × 10`. Cada endpoint devuelve, en la misma sentencia, todo lo que la pantalla necesita para no contradecirse (RN7): la página aplicada, la cantidad de páginas y los totales. Cada cambio de página, búsqueda o filtro hace un pedido nuevo, también en "Mis vehículos" (aclaración del 2026-12-01).
- **Por qué**: FR-005 pide traer solo la página que se muestra. Con 1.000 services, traer todo para mostrar 10 es lo que v5 viene a sacar. `OFFSET` es lo único que da "Página X de Y" y RN6 (mostrar la última página que exista) sin estado extra: la página 3 es siempre "los services 21 a 30 como están ahora" (CL5).
- **Alternativas descartadas**:
  - **Paginación por cursor** (`WHERE (date, km, id) < (...)`): no sabe en qué número de página está ni salta a la última que existe (RN6), y "Anterior" necesita otro cursor. `OFFSET` sobre unos miles de filas de un vehículo cuesta lo mismo con el índice de R5.
  - **Traer todo y paginar en el client**: no cumple FR-005 ni la aclaración del dueño sobre "Mis vehículos".

## R2. API (FR-001, FR-002, FR-006, FR-007, FR-015, CL13)

- **Decisión**: tres endpoints nuevos o que cambian, y uno que queda igual ([contracts/api.md](./contracts/api.md)):
  - `GET /api/me?page=N`: la cuenta y la página N de "Mis vehículos", con `vehicleCount`, `page` y `pageCount`. Sin `page`, la 1.
  - `POST /api/vehicles/:vehicleId/services/search` (nuevo), con `{ page, query, year }` en el cuerpo: la cabecera de la pantalla (patente, cantidad de services, último service, años) y la página de services, con o sin búsqueda y filtro. Lo usa la pantalla del vehículo para todo: al entrar, al cambiar de página, al buscar, al filtrar, al reintentar y después de guardar o eliminar.
  - `GET /api/vehicles/:vehicleId/services/:serviceId` (nuevo): un service, para la ventana "Editar service" cuando no está en la página que se ve (R11).
  - `GET /api/vehicles/:vehicleId` no cambia y pasa a usarse solo para la libreta (FR-008), que sigue necesitando todos los services.
- **Por qué POST para leer**: la búsqueda lleva texto de los services, y FR-015 prohíbe que quede en cualquier registro. El nginx de Guantera ya anota `$uri` sin la consulta, pero delante está el proxy inverso del servidor del dueño (README), que no está en el repo y suele anotar la dirección completa. Algunos proxies también anotan los encabezados. El cuerpo es lo único que ninguno anota por defecto. Un solo endpoint para todas las lecturas de la pantalla evita dos caminos con la misma respuesta. El chequeo de `Origin` de v2 ya cubre los `POST`.
- **Por qué `GET` en "Mis vehículos"**: el número de página no es un dato del dueño, y `GET /api/me` ya era el pedido de esa pantalla.
- **Alternativas descartadas**:
  - **`GET` con `?q=` para la búsqueda**: deja el texto en los registros del proxy (FR-015).
  - **Paginar `GET /api/vehicles/:vehicleId` y sumar `/logbook`**: cambia dos endpoints en lugar de agregar uno, y la libreta funciona hoy sin tocarla.
  - **Método `QUERY`** (borrador de la IETF): no todos los proxies lo dejan pasar.

## R3. Búsqueda en el server con la misma normalización (FR-006, RN13–RN15 de v4)

- **Decisión**:
  - El client manda lo que se escribió (`query`), sin tocarlo. El server lo convierte en palabras con `searchHelper.toSearchTerms` (`server/src/helpers/search.helper.ts`), copia de `normalizeSearchText` y `toSearchTerms` del client: NFD, sin marcas `\p{M}`, minúsculas y separado por espacios. Es la convención de validación repetida, sin paquete compartido.
  - "Qué se hizo" se normaliza en la misma sentencia con `lower(regexp_replace(normalize(work_done, NFD), '[̀-ͯ]', '', 'g') COLLATE "pg_c_utf8")`, y cada palabra tiene que aparecer con `strpos(…) > 0`. Las palabras viajan como `text[]` en un parámetro, nunca dentro del SQL. `strpos` no necesita escapar `%` ni `_`, como `LIKE`. La expresión está una sola vez, en `WORK_DONE_SEARCH_SQL` (`server/src/constants/vars.constant.ts`), así el DAO y el test de paridad usan la misma.
  - El año se filtra por rango de fechas (`date >= make_date(año, 1, 1) AND date < make_date(año + 1, 1, 1)`), que aprovecha el índice de R5.
  - `query` admite hasta 500 caracteres, los mismos de "Qué se hizo", y el campo de búsqueda los limita con `maxLength`. Una búsqueda más larga no puede encontrar nada distinto en textos de 500.
- **Por qué es igual a v4**: "Qué se hizo" solo admite los caracteres de RN4 de v1 (`supported_characters.constant.ts`). En ese juego, NFD solo produce marcas de U+0300 a U+036F, y `pg_c_utf8` (colación del proveedor `builtin` de PostgreSQL 17 y 18) pasa a minúsculas con las tablas de Unicode, como `toLowerCase` y sin depender del idioma con el que se creó la base. Un test del server pasa cada carácter admitido, y textos de ejemplo, por la sentencia y por `searchHelper.normalizeSearchText`, y exige el mismo resultado (R15).
- **Alternativas descartadas**:
  - **`unaccent`**: convierte "œ" en "oe", "æ" en "ae" y "ß" en "ss", así que encuentra más que v4, y suma una extensión.
  - **Columna con el texto ya normalizado**: el relleno de la migración necesita la normalización en SQL igual, y cada alta o edición escribe dos veces.
  - **Traer los services al server y filtrarlos en JavaScript**: con 1.000 services, cada letra mueve 1.000 filas de la base al server, y con 1.000 dueños el server se satura.
  - **`pg_trgm` o búsqueda de texto completo**: cambian lo que se encuentra (raíces, palabras enteras), y RN13 de v4 busca partes de palabras. Recorrer los services de un solo vehículo cuesta poco.

## R4. Página que ya no existe y año sin services (RN4, RN6, CL4, CL10, CL16)

- **Decisión**: el server corrige el pedido en la misma sentencia y devuelve lo que aplicó:
  - `pageCount = máx(1, ⌈total / tamaño⌉)`, donde el total es `vehicleCount` en "Mis vehículos" y `matchCount` en los services.
  - `page = mín(página pedida, pageCount)` (RN6).
  - El año pedido se aplica solo si el vehículo tiene services ese año. Si no tiene, la respuesta trae `year: null` y `page: 1` (RN4, CL10, CL16), y la búsqueda se sigue aplicando.
  - El client muestra `page` y `year` de la respuesta: el paginador dice la página que llegó, y el filtro vuelve solo a "Todos los años".
- **Por qué**: así una sola respuesta deja la pantalla coherente (RN7). Si el client lo detectara, haría un segundo pedido y mostraría "Sin resultados" un momento.

## R5. Orden e índice (RN3, RN8)

- **Decisión**:
  - **Services**: `ORDER BY date DESC, km DESC, id DESC`, el mismo de `sortServiceRecordsForList` (RN6 de v1); los resultados de la búsqueda, también (RN15 de v4).
  - **Vehículos**: `ORDER BY id`, el orden en que se agregaron (RN3 de v3).
  - **Índice nuevo**: `services (vehicle_id, date DESC, km DESC, id DESC)`, en la migración `0004_listas_paginadas.sql` ([data-model.md](./data-model.md#migración-0004)). Con él, la página sin búsqueda lee solo las filas hasta la que se muestra; el total, los años y el último service salen del índice sin leer la tabla, y el filtro por año lee solo ese tramo. También lo usa `lastRecord` de `GET /api/me`.
- **Por qué**: antes ordenaba el client. Ahora el server ordena en cada pedido, y la prueba de carga tiene 1.450.500 services. La restricción `UNIQUE (vehicle_id, request_id)` ya encuentra las filas del vehículo, pero en cualquier orden: sin el índice, cada página ordena los 1.000 services.
- **Alternativa descartada**: no agregar el índice. Cumple con 100 services, pero RN8 pide 1.000 por vehículo con 1.000 dueños, y el índice cuesta una línea de migración en una tabla que se escribe poco.

## R6. Estado del client (FR-007, FR-009, RN4, RN7, CL5, CL14)

- **Decisión**:
  - **`GuanteraProvider`** guarda la lista de "Mis vehículos" (`vehicleList`: página, cantidad de páginas, total y vehículos), la pantalla del vehículo (`vehicle`: la respuesta de `services/search`), la búsqueda que produjo esa respuesta (`recordsQuery`) y el estado de la lista de services (`recordsStatus`: `ready`, `loading` o `error`). La última vista pedida (`{ page, query, year }`) queda en una ref, para reintentar. Después de guardar o eliminar se pide la vista que se ve (R7).
  - **Carreras**: cada pedido de services lleva un número, y cada pedido de "Mis vehículos", el suyo. Cuando llega, si ya se pidió otro, se descarta. Así, escribir rápido, elegir un año mientras carga o guardar mientras se busca nunca muestran una respuesta vieja.
  - **Dónde vive cada cosa**: el número de página que se ve sale de la respuesta (`vehicle.page`, `vehicleList.page`). El texto de la búsqueda y el año elegido están en `VehiclePage`, como en v4. La página y el año también van en la dirección (cambio del 2026-12-02, abajo); el texto nunca (FR-015).
  - **La dirección** (cambio del 2026-12-02, RN4, CL8): `?pagina=N` desde la página 2 y, en la pantalla del vehículo, `?anio=AAAA`. `listAddress` (helper) la lee y la escribe: una página fuera de 1..999.999 o que no sea un número entero sin ceros adelante, y un año fuera de 1900..9999, se leen como la página 1 sin año, los límites del server (contracts/api.md). Cada pantalla usa `useListAddress` con su dirección y la vista que se ve:
    - **Al montarse**, la vista sale de la dirección: `VehicleRoute` llama a `openVehicle(vehicleId, { page, year })` y `MyVehiclesPage` a `enterMyVehicles(page)`. Es un solo pedido; con `StrictMode`, en desarrollo, el segundo efecto pide la misma vista y gana el número de pedido más nuevo. La primera lista de `reload` solo se usa si la dirección es la página 1.
    - **Al pedir una vista** (página, año o búsqueda), la pantalla llama a `ask`, que reemplaza la dirección (`navigate(…, { replace: true })`) sin agregar pasos al historial: Atrás sigue saliendo de la pantalla (CL8). Mientras hay algo escrito en la búsqueda, la dirección lleva la página 1 y el año.
    - **Cuando llega la vista**, si el server corrigió la página (RN6) o el año se quedó sin services (CL10), la dirección se corrige con `replace`. Espera a que se cierre la ventana o la confirmación (la dirección de la pantalla sin `state.confirm`), así `useConfirmHistory` no confunde el cambio con Atrás.
    - **Si la dirección cambia mientras se ve la pantalla** (Atrás o Adelante entre direcciones de la misma pantalla, o el dueño la edita), se pide esa vista sin búsqueda (`showRecords` o `showVehiclesPage`).
    - **Ventanas**: las direcciones de las ventanas suman el `search` de la pantalla de abajo, y `goBack(fallback)` también, así al cerrarlas se sigue en la misma página aunque se haya entrado directo a la ventana.
  - **"Mis vehículos"**: `MyVehiclesPage` sigue con su estado de carga propio. Ninguna ventana de esa pantalla cambia la lista sin salir de ella, así que no hace falta más.
  - **Ventanas**: son rutas hijas, así que la pantalla de abajo no se vuelve a montar al abrirlas o cerrarlas, y la página no cambia (RN4).
- **Alternativas descartadas**:
  - **La pestaña recuerda la página** (`sessionStorage`, primer intento del 2026-12-02): no sirve para un enlace copiado, que el dueño pidió, y en el navegador volvía a la página 1, porque el segundo efecto de `StrictMode` borraba la vista recordada antes de usarla. Los tests no usaban `StrictMode`; desde este cambio, los de montar la app con una dirección lo usan.
  - **La página en la dirección con `push`**: cada página quedaría en el historial y Atrás pasaría por todas, contra CL8.
  - **La búsqueda en la dirección**: FR-015 prohíbe que lo que se busca quede en la dirección o en un registro. Con algo escrito, la dirección lleva la página 1, así nunca abre una página de unos resultados que no se pueden reproducir.
  - **`localStorage`**: la página quedaría para otras pestañas y para otro día, que el dueño no pidió.
  - **Una biblioteca de datos** (TanStack Query o SWR): resuelve las carreras, pero suma una dependencia para dos listas, y la regla de R7 (la ventana espera la página) igual hay que escribirla.

## R7. Después de guardar o eliminar (RN5, CL7, CL17)

- **Decisión**: `addRecord`, `updateRecord` y `deleteRecord` hacen el cambio y, si sale bien, vuelven a pedir la vista que se ve (`vehicle.page`, `recordsQuery` y `vehicle.year`) con `services/search`, sin pasar a tarjetas grises. Recién cuando llega la página, actualizan la pantalla y devuelven `ok`. Mientras tanto, la ventana o la confirmación sigue con "Guardando…" o "Eliminando…". Después se cierra y aparece el aviso.
  - **La que se ve, no la última pedida**: cuando el server corrigió la página (RN6) o el año (CL10), la última vista pedida ya no es la que se ve. Pedirla otra vez movería la pantalla: con 31 services, después de eliminar el único de la página 4 se ve la 3, y al agregar uno se volvería a la 4 (RN5).
  - **Sin conexión**, en el cambio o en la página: "No se pudo guardar. Revisá tu conexión e intentá de nuevo." y ningún aviso, como en v4 (RN5). Reintentar no duplica nada: el alta repite su `requestId` (v2), y editar y eliminar dan lo mismo dos veces.
  - **`serviceNotFound` al editar**: vuelve a pedir la página antes de cerrar con "Este service fue eliminado desde otro dispositivo.", así la lista ya no lo muestra.
  - **Corregir la patente** cambia solo la patente en pantalla, como en v4: RN5 no pide volver a traer la página.
- **Alternativas descartadas**:
  - **Que el `POST`, el `PUT` y el `DELETE` devuelvan la página**: mezcla escritura y vista en tres respuestas. Además, una sentencia que escribe no ve su propio cambio en las lecturas de la misma sentencia, así que serían dos sentencias igual.
  - **Actualizar la lista en el client sin pedirla**: no sabe qué service sube desde la página siguiente ni ve los cambios de otro dispositivo (RN5).

## R8. Paginador (RN1, FR-003, FR-004, CL11, CL12)

- **Decisión**: un componente `Paginator` para las dos listas ([contracts/ui.md](./contracts/ui.md#paginator)):
  - "Anterior" y "Siguiente" son `Action variant="secondary"`, sin ícono. Mientras la lista espera, llevan `ariaDisabled`: no responden y solo cambia el cursor, como los botones de RN5 de v4 mientras se procesa una acción (RN7).
  - "Página X de Y" usa `groupThousands` (CL11) y `font-variant-numeric: tabular-nums`. El recorte de Inter conserva `tnum` (R2 de v4).
  - **Disposición**: grilla con áreas. En el celular, `"status status" "previous next"`; desde 40em, `"previous status next"` con columnas `1fr auto 1fr`. "Anterior" se alinea a la izquierda y "Siguiente" a la derecha. Si un botón no está, su celda queda vacía, así el otro no cambia de lado y el texto sigue en el centro.
  - **Distancias**: dos variables nuevas por uso en `global.css`: `--paginator-gap` (24 px en todos los anchos, de la lista al paginador) y `--paginator-row-gap` (8 px, entre las dos filas del celular). `--section-gap` no sirve, porque pasa a 32 px desde 64em.
  - **Letra al 200 %**: las celdas tienen `min-width: 0` y el texto de los botones puede pasar a dos renglones (RN5 de v4), así nada se corta ni se desplaza de costado (CL12).
  - Con una sola página, o sin nada, `Paginator` no dibuja nada (FR-003).
- **Alternativa descartada**: `<nav>` con nombre. Necesitaría un texto para el lector de pantalla que la spec no da, y no es una navegación entre direcciones.

## R9. Cambio de página: desplazamiento, foco y anuncios (RN7, CA15, CA19, CL14)

- **Decisión**:
  - **`PagedList`**: un componente común a las dos listas (FR-004) que envuelve la zona de la lista (lista, tarjetas grises, "No se pudo cargar." o "Sin resultados") en un `<div tabIndex={-1}>` que no se desmonta, y dibuja el `Paginator` debajo. Hace los dos pasos que siguen antes de avisarle a la pantalla qué página pedir ([contracts/ui.md](./contracts/ui.md#pagedlist)).
  - **Al tocar "Anterior" o "Siguiente"**: `window.scrollTo({ top: 0, left: 0, behavior: "instant" })` lleva la pantalla arriba de todo, sin animación (cambio del 2026-12-02: antes subía solo el principio del contenedor, con `scrollIntoView`, y al probar quedaba en el medio de la pantalla). Después, `focus({ preventScroll: true })`. Con Tab se sigue por la primera tarjeta de la página nueva, también si el botón tocado desaparece.
  - **Anuncios**: "Página X de Y" está en una región `aria-live="polite"` del paginador. Cambia cuando llega la página, y el lector la anuncia. "Cargando…" lo anuncia el `role="status"` de `SkeletonList` (R12 de v4), y el contador, su `role="status"` de v4.
  - **Mensajes fijos**: cambiar de página llama a `clearAlert` (CL14).
- **Por qué**: si el foco quedara en un botón que desaparece (por ejemplo, "Siguiente" al llegar a la última página), se iría al `<body>`. Un solo componente para las dos listas asegura el mismo comportamiento que pide FR-004, sin repetir el código en cada pantalla.

## R10. Búsqueda mientras se escribe (RN7, CL15)

- **Decisión**: el campo se actualiza con cada letra. El pedido sale 300 ms después de la última letra (`SEARCH_DEBOUNCE_MS`), y solo si cambiaron las palabras respecto de la última búsqueda que pidió la pantalla, que se actualiza con la pausa, al elegir un año y al tocar "Limpiar filtros": un espacio de más no pide nada. Elegir un año o tocar "Limpiar filtros" cancela la pausa pendiente y pide enseguida. Todos piden la página 1 (RN4). Buscar no mueve el foco ni la pantalla. Las respuestas viejas se descartan (R6).
- **Alternativa descartada**: cancelar los pedidos en curso con `AbortController`. Obliga a cambiar `apiService` y no ahorra casi nada: con la pausa, los pedidos son pocos y cortos.

## R11. "Editar service" fuera de la página que se ve (CL13, CL22 de v4)

- **Decisión**: si el service de `#/vehiculos/:vehicleId/services/:id/editar` está en la página que se ve, la ventana lo toma de ahí, como en v4. Si no está, porque se actualizó la pantalla o se entró por la dirección, lo pide con `GET /api/vehicles/:vehicleId/services/:serviceId`:
  - Mientras llega, la ventana no se abre. Debajo ya se ve la pantalla del vehículo, en la página 1 (RN4).
  - Si llega, se abre con los datos del service (CL13).
  - `serviceNotFound`: "Página no encontrada", como en v4.
  - `vehicleNotFound`: "Mis vehículos" con "Este vehículo fue eliminado desde otro dispositivo.".
  - Sin conexión: la ventana se abre con "No se pudo cargar.", "Revisá tu conexión." y Reintentar (RN9 de v4). Reintentar deja la ventana abierta, con el botón en "Cargando…", hasta que llega el service.
- **Alternativa descartada**: pedir el vehículo completo para encontrar un service: con 1.000 services, trae 1.000 para mostrar uno.

## R12. Privacidad de la búsqueda (FR-015)

- **Decisión**: lo que se escribe va solo en el cuerpo de `services/search` (R2) y en el parámetro de la sentencia. Lo que ya está alcanza para que ningún registro lo guarde:
  - **Fastify**: no registra los pedidos (`disableRequestLogging`). Ante un error interno, el registro lleva el patrón de la ruta (`routeOptions.url`), sin cuerpo ni consulta.
  - **nginx**: anota `$uri`, sin la consulta.
  - **`activity_log`**: no tiene evento de búsqueda.
  - **PostgreSQL**: recibe las palabras como parámetro. Por defecto no anota sentencias (`log_statement = none`) ni parámetros con los errores (`log_parameter_max_length_on_error = 0`).
  - **Proxy del servidor**: no anota cuerpos por defecto. El README lo deja dicho para quien lo configure.
- **Prueba**: un test fuerza un error interno en `services/search` y comprueba que lo que se registró no tiene el texto buscado.

## R13. Rendimiento y prueba de carga (RN8, CA20, CA21, SC-001, SC-002)

- **Decisión**:
  - **Sentencias**: cada lectura hace una sola, además de la sesión, con 0, 10, 11 o 1.000 services y con 0, 12, 13 o 20 vehículos (CLAUDE.md, sin N+1).
  - **`seed.ts`**: en las 500 cuentas de 20 vehículos, el vehículo número 20 (el último que se agregó, en la página 2 de "Mis vehículos") tiene 1.000 services y los otros 19, 100. En total, 1.450.500 services. Para los 1.000 services, las fechas van de a 3 días desde el 01/01/2018 y los kilómetros de a 150, así no hay fechas futuras y se respeta el `CHECK` de 2.000.000 km. Algunos "Qué se hizo" dicen "Cambio de aceite", para que la búsqueda encuentre una parte. Todos siguen terminando con la patente.
  - **`load-test.js`**: en cada vuelta, las cuentas de 20 vehículos también piden la página 2 de "Mis vehículos", abren el vehículo de 1.000 services (página 1), pasan dos páginas, buscan "aceite" y eligen un año. Cada acción tiene su etiqueta y su umbral del 95 % por debajo de 1 s. Guardar, editar y eliminar suman la página al día que pide el client después (RN5): un `Trend` propio mide la suma de los dos pedidos, con el mismo umbral. La libreta se sigue pidiendo de un vehículo de 100 services.
  - **Chequeos**: cada respuesta es del dueño; cada página trae 12 vehículos o 10 services como máximo, en el orden de R5; todo service de una página termina con la patente de su vehículo (ningún service de otro vehículo); y el vehículo de 1.000 services dice `pageCount` 100.
- **En el celular** (CA20): AF 999 AA de la base de desarrollo, con 1.000 services ([quickstart.md](./quickstart.md#datos-de-prueba)).

## R14. Campo Email (decisión del dueño del 2026-12-01)

- **Decisión**: en iniciar sesión, crear cuenta y recuperar la contraseña, el Email pasa a ser `type="text"` con `inputMode="email"`, `autoComplete="username"`, `autoCapitalize="none"`, `autoCorrect="off"` y `spellCheck={false}`. `TextField` suma `"email"` a los valores de `inputMode`. La validación ya era propia (`noValidate`), así que lo que se acepta y los mensajes no cambian. jest-axe corre en esas tres pantallas sin excepciones.
- **Por qué**: HTML asocia `username` a los campos de texto, y axe marcaba `autocomplete-valid` en `type="email"`. Así los gestores de contraseñas siguen guardando el email junto con la contraseña (lo que buscaba v2), el celular sigue mostrando el teclado de email y el HTML es válido.
- **Alternativas que no eligió el dueño**: dejarlo como en v2 y apagar la regla en esos tres campos, o `autocomplete="email"`, con el que los gestores pueden dejar de tomar el email como usuario.

## R15. Pruebas

- **Server** (Jest con `app.inject()` contra PostgreSQL real):
  - las páginas de 12 y 10, el orden y sus desempates;
  - RN6 (página de más, también con búsqueda) y el año sin services (`year: null`, `page: 1`);
  - la búsqueda con mayúsculas, tildes, varios espacios y palabras en cualquier orden;
  - la paridad de la normalización: los 219 caracteres admitidos (`supported_characters.constant.ts`) y textos de ejemplo, en una sola sentencia;
  - los errores `invalidPayload` (`page` 0, texto, `year` fuera de rango, `query` de 501 caracteres, campos de más), `vehicleNotFound`, `serviceNotFound` y `forbiddenOrigin`;
  - el aislamiento entre cuentas y entre vehículos;
  - la cantidad de sentencias de R13;
  - el registro sin el texto buscado (R12).
- **Client** (Jest + Testing Library + jest-axe):
  - `Paginator` (qué botones hay, textos con punto de miles, `ariaDisabled`, región `polite`, nada con una página);
  - `PagedList` (vuelve arriba de todo, foco sin desplazar, `aria-busy`);
  - `GuanteraProvider` (respuesta vieja descartada, la ventana espera la página, error después del cambio, `serviceNotFound`);
  - `VehiclePage` (pausa de 300 ms con temporizadores falsos, año enseguida, página 1 al buscar, el filtro que vuelve a "Todos los años", contador y paginador con lo que mostraban mientras carga, error en la lista con Reintentar, CL9, CL14);
  - `MyVehiclesPage` (página 2, total para el máximo de 20, botón que no desaparece al cambiar de página);
  - `ServiceRecordFormPage` (CL13 y sus tres finales).
- **Huecos de jsdom**: no implementa `scrollIntoView` y `getBoundingClientRect` devuelve todo en 0. `jest.setup.ts` suma un `scrollIntoView` de prueba, y los tests de `PagedList` fijan el rectángulo. Desde el 2026-12-02 también suma un `window.scrollTo` de prueba.
- **`StrictMode`** (2026-12-02): `renderAppStrict` monta la app como `src/index.tsx`, con los efectos dos veces. Los tests de abrir la app en una dirección con página lo usan, porque el primer intento de recordar la página pasaba los tests sin `StrictMode` y fallaba en el navegador.
- **Cada bug lleva su test que falla antes de corregirlo** (CLAUDE.md).

## R16. Lo que viene de v4

- **T090–T116** (V1–V14 de v4, con T077–T089 de 003 y las pendientes de 002) se hacen sobre v5. [quickstart.md](./quickstart.md#verificaciones-que-vienen-de-004) dice cómo leer en v5 los escenarios que suponían una lista entera.
- **Los 48 px con pantalla táctil** se comprueban en el celular real, junto con el paginador (CA18).
- **T069**: se vuelve a correr `nplus1 scan`. Si sigue sin ver las rutas con `prefix: "/api"`, el N+1 lo siguen controlando ESLint y los tests que cuentan sentencias, y queda anotado otra vez.
- **El campo Email**: resuelto en R14.
