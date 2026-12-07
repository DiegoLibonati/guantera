# Guantera

App web para que el dueño de uno o más vehículos registre los services de cada uno en su cuenta, los vea desde cualquier dispositivo y los descargue como libreta en PDF.

## Stack y decisiones vigentes

- [002] Dos paquetes independientes, `client/` y `server/`, cada uno con su `package.json`; los `npm` se corren adentro. En la raíz: compose, `.env.example`, CI y Husky.
- [001] Client: SPA con React 19, TypeScript 5.9 strict, Vite 7, React Router 7 (`HashRouter`) y Context para el estado. Node 22.
- [002] Server: Fastify 5 + TypeBox, TypeScript strict con ESM, Node 24. PostgreSQL 18 con `pg` y SQL a mano, sin ORM. Migraciones `.sql` en `server/migrations/` con runner propio, aplicadas al arrancar.
- [001] Libreta: pdf-lib en el dispositivo; desde [004] con Inter y Barlow Semi Condensed incluidas (`@pdf-lib/fontkit`, TTF con `?inline`), y siguen solo los caracteres WinAnsi (RN4 de 001). Portada + una hoja por service; la letra se achica hasta que entra. Desde [002] se carga con `import()` al descargar. Contrato: `specs/001-libreta-services/contracts/libreta-pdf.md`.
- [002] Sin N+1: cada endpoint hace una cantidad fija de sentencias (1–3), ninguna en un bucle. Lo controlan ESLint (`no-await-in-loop` + regla de DAOs) y tests que cuentan consultas. [003] `nplus1 scan` todavía no ve las rutas con `prefix: "/api"` (T069 de 003), y en modo `tests` no captura las consultas (T076 de 005, igual en T066 de 006 y T057 de 007).
- [002] Cada regla de concurrencia es una sola sentencia SQL atómica. El alta de services y, desde [003], la de vehículos son idempotentes con `requestId`.
- [003] Una cuenta tiene de 0 a 20 vehículos. El máximo es `accounts.vehicle_count` con `CHECK`: agregar o eliminar un vehículo lo mueve en la misma sentencia, y nunca se inserta en `vehicles` sin subirlo (tampoco en tests ni sembrados).
- [003] La patente no se repite en la cuenta (`UNIQUE (account_id, plate)`). Los errores de restricción de PostgreSQL se traducen a códigos con `dbErrorHelper`, por código y nombre de la restricción.
- [003] `GET /api/me` trae la lista resumida (`id`, `plate`, `recordCount`); desde [005], de a una página. `GET /api/vehicles/:vehicleId`, con todos los services, queda para la libreta.
- [003] Cada vehículo tiene su dirección `#/vehiculos/:vehicleId`, por `id` y no por patente, con sus pantallas hijas debajo. Después de entrar siempre se va a "Mis vehículos" (`#/`).
- [004] Sistema visual: los colores de RN1, los espacios de RN4, los tamaños de letra de RN2 y la duración de RN11 son variables de `client/src/styles/global.css`, por uso (`--font-size-title`, `--section-gap`, `--card-gap`…), y cambian de valor en los cortes `40em` y `64em`; ningún `.css` escribe un valor suelto. Los controles miden 48 px con `any-pointer: coarse` y 44 con mouse (`--control-height`).
- [004] Tipografías servidas por Guantera: Inter para todo, recortada a WinAnsi + "←", y Barlow Semi Condensed Bold (`--font-plate`) solo para "Guantera" y la chapa, recortada a mayúsculas, dígitos, espacio y las letras de "Guantera". WOFF2 en la web y TTF en la libreta, en `client/src/assets/fonts/` con sus licencias OFL. CSP `font-src 'self'`: Vite nunca incrusta un `.woff2` como `data:` (`assetsInlineLimit`).
- [004] Botones con `Action` y su `variant` (los cinco tipos de RN5); lo que navega es un `<Link>` con las clases de `Action`. Íconos solo de `lucide-react`; desde [007], siempre con `Icon`, y la foto genérica es `UserRound`.
- [004] Las ventanas tienen dirección propia y son rutas hijas de su pantalla, dentro de `Window` (`<dialog>`); se cierran con `goBack`. La pantalla dibuja `<Outlet key={pathname} />`, así cada dirección monta su ventana de cero. Las confirmaciones agregan una entrada al historial (`useConfirmHistory`).
- [004] Avisos y mensajes fijos en `NoticeContext`, nunca en el estado de la dirección. "Mis vehículos" (desde [007], con `ArrowLeft`) es un enlace a `#/`.
- [004] `GET /api/me` trae `lastRecord` de cada vehículo en la misma sentencia. Desde [005], la búsqueda y el filtro por año corren en el server.
- [005] Listas paginadas en el server: `GET /api/me?page=N` (12 vehículos) y `POST /api/vehicles/:vehicleId/services/search` (10 services, con búsqueda y año) traen la página, los totales, `page` y `pageCount` en una sentencia. El server corrige la página que ya no existe y el año sin services, y el client no conoce los tamaños.
- [005] Lo que el dueño escribe para buscar va en el cuerpo de un `POST`, nunca en la dirección ni en un registro. La normalización de "Qué se hizo" en SQL (`WORK_DONE_SEARCH_SQL`: `normalize` NFD, sin U+0300–U+036F, `lower` con `pg_c_utf8`) es igual a `searchHelper` y `searchTerms`, y la cuida un test de paridad.
- [005] Toda lista paginada usa `PagedList` y `Paginator`, que al cambiar de página lleva la pantalla arriba de todo. La página (y el año del vehículo) va en la dirección, `?pagina=N&anio=AAAA` con `listAddress` y `useListAddress`: se escribe con `replace`, sin pasos en el historial; al montarse la vista sale de la dirección, y la respuesta la corrige. Las ventanas heredan el `search` de su pantalla, también en `goBack`. Lo que se busca nunca va en la dirección. Los tests de montar la app en una dirección usan `renderAppStrict` (`StrictMode`, como `src/index.tsx`).
- [005] En `GuanteraProvider`, solo la respuesta más nueva de cada lista cambia la pantalla (un número de pedido por lista). Después de guardar o eliminar un service, la ventana espera la vista que se ve, pedida otra vez.
- [005] Los campos de email son `type="text"` con `inputMode="email"` y `autoComplete="username"`; desde [006], "Email nuevo" lleva `autoComplete="email"`.
- [005] Con la letra grande, las palabras no se parten en cualquier letra: `h1`, `.action` y, desde [006], los `<h2>` de las tarjetas de "Mi perfil" llevan `hyphens: auto` con `hyphenate-limit-chars: 8 3 3`, las fechas `overflow-wrap: normal` en filas que pasan de renglón, y `overflow-wrap: anywhere` queda como último recurso. Los botones de todo el ancho del celular toman `--full-width-action-padding-inline` de su contenedor.
- [005] Los campos (`.text-field__control`, `.password-field__control`, `.work-done-field`, `.service-record-filters__fields`) y `StateCard` son contenedores con `@container (max-width: 10em)`, el corte en la letra del elemento (desde [007], el paginador tiene el suyo): menos relleno, "Mostrar" debajo del campo y `text-overflow: ellipsis`. Con la letra normal no se cumple en ningún ancho.
- [005] Un bug de disposición, que jsdom no calcula, se mide en Chrome con `<iframe>` del mismo origen: a 320 px con la letra al 200 %, y con la letra normal comparando renglones y bordes contra el CSS del último commit (T137 y T138 de 005).
- [005] Subrayado de los botones y enlaces azules de texto: solo con `:hover` en el encabezado, "Mis vehículos" y una fila de acciones junto a otro botón (lo pone el `.css` del contenedor); siempre entre los textos y los campos de un formulario. `.action--dangerText`, nunca. Desde [007], solo debajo del texto, y nunca en los botones con solo un ícono.
- [006] El encabezado con sesión muestra solo `AccountMenu`: la foto genérica (`Avatar`) y la flecha, un botón de menú de APG con el email, "Mi perfil" y "Cerrar sesión", con la lógica en `useAccountMenu`. Abrirlo agrega un paso al historial (`useConfirmHistory`); un toque afuera se intercepta en la fase de captura, se quita el paso y se repite sobre lo tocado, así un toque y un Atrás hacen lo mismo que con el menú cerrado.
- [006] "Mi perfil" (`#/perfil`, `PROFILE_PATH`) junta lo de la cuenta, con sus ventanas `email`, `contrasena` y `eliminar-cuenta` (que deja "Mis vehículos"). `GET /api/me/profile` trae `email` y `pendingEmail`; el provider lo pide con `enterProfile` cada vez que se entra, y `setPendingEmail` gana a una respuesta vieja.
- [006] Eliminar la cuenta, cambiar el email y cambiar la contraseña verifican la contraseña actual con `AccountService.verifyPassword`, que suma al contador de intentos del inicio de sesión (`LoginGuardDAO.reserveForAccount`). Cambiar la contraseña cierra las otras sesiones, no la del dispositivo que se usó.
- [006] El cambio de email pendiente vive en `email_changes`: una fila por cuenta, con el hash del enlace y 24 horas, que se borra con la cuenta. Toda contraseña nueva lo anula, y confirmarlo anula la recuperación. Si el SMTP falla, no queda nada pendiente ni cuenta para el límite. El enlace `#/confirmar-nuevo-email/:token` va fuera de `GuestRoute` y `AccountRoute`, y no cambia la sesión del client.
- [006] El límite de emails es por email y por tipo (uno por minuto y cinco por hora), con `EMAIL_SEND_LIMIT_SQL`, que comparten los DAOs que mandan emails. `activity_log.new_email` lo llevan solo `email_change_requested` y `email_changed` (`CHECK`). La prueba de carga alterna dos contraseñas en cada vuelta (`LOAD_PASSWORD` y la misma con `-2`).
- [007] Todo ícono se dibuja con `Icon`: `aria-hidden`, el tamaño de `--icon-size-*` y el trazo de 1,75 px, que `Icon` calcula porque `absoluteStrokeWidth` está deprecado. Nunca un carácter ni un emoji como ícono (lo cuida un test de `texts`).
- [007] Solo los seis botones de RN3 de 007 muestran únicamente un ícono: `IconButton` (el de la cuenta, con `Tooltip`), con el nombre en `aria-label` y el mismo texto en un globo (`popover="manual"`), que aparece solo con `any-hover: hover`, a los 500 ms con el mouse o enseguida con `:focus-visible`. Ningún botón con texto lleva globo.
- [007] Los mensajes en rojo son `AlertMessage` y la línea de los campos es `FieldHint`, los dos con `CircleAlert`.
- [007] `Window` dibuja la X y recibe `pending`: mientras se guarda, la X, Escape y "Cancelar" (`ariaDisabled`) no hacen nada en todas las ventanas.
- [007] `useMediaQuery` con las consultas de `vars.ts` (reemplaza a `useCoarsePointer`); el paginador elige `IconButton` o `Action` con `WIDE_SCREEN_QUERY`. En los tests todas las consultas valen `false`, salvo que el test las fije con `setMediaQuery`.
- [007] `.paginator` es contenedor y su grilla es `.paginator__bar`: con `@container (max-width: 12.75em)`, que solo se cumple con la letra grande, "Página X de Y" pasa arriba de las flechas, como en v5 (F1, research R6 de 007).
- [007] Un desplegable abierto muestra la flecha hacia arriba: el menú de la cuenta cambia a `ChevronUp` con `open`, y el `<select>` del año gira su `ChevronDown` con `:open` (sin `:open`, queda hacia abajo). Research R20 de 007.
- [002] API REST JSON en el mismo origen (el nginx del client hace proxy de `/api`). Errores como `{ code }`: el texto lo elige el client. Solo `client/src/services/apiService.ts` usa `fetch`.
- [002] Sesión: token opaco en la cookie HttpOnly `__Host-guantera`, guardada en la base. Contraseñas con argon2id. Emails de texto plano por SMTP (nodemailer). CSP `connect-src 'self'` + HSTS.
- [002] Validación repetida en client y server, sin paquete compartido; el server rechaza lo que no esté normalizado.
- [002] Producción: Docker Compose con `db`, `server`, `client` (nginx) y `backup` (copias diarias con `BACKUP_ENABLED`, tombstones de cuentas eliminadas).

## Local

- `cp .env.example .env` (valores de desarrollo en `README.md`) y `docker compose -f dev.docker-compose.yml up --build`: app en `http://localhost:3000`, emails en Mailpit (`http://localhost:8025`).
- En `client/` y en `server/`: `npm run lint`, `npm run type-check`, `npm test`, `npm run test:coverage` (70 % o más) y `npm run build`.
- Los tests del server levantan PostgreSQL con Docker (puerto 5433): Docker tiene que estar corriendo. El server exige Node 24 (`server/.nvmrc`).

## Convenciones

- Sin comentarios en el código de Guantera: fuente, tests, estilos, configuración y archivos de publicación (`guantera/no-comments` de ESLint + grep en CI). Las herramientas de terceros del repo (`.specify/`, `.claude/`) quedan afuera.
- Nunca se escriben claves, contraseñas ni tokens en el código: van en variables de entorno, el `.env` no se versiona y el server no arranca si falta alguna.
- Textos en español de Argentina con voseo, copiados tal cual de la spec a `client/src/constants/texts.ts` y `server/src/constants/emails.constant.ts`. Formatos con helpers propios, sin `Intl`: `$ 1.234,56`, `45.000 km`, `DD/MM/AAAA`.
- Client: `pages/` orquesta, `components/` presenta, `helpers/` reglas puras, `services/` E/S, `contexts/` estado. Carpeta PascalCase por página o componente con `.tsx` + `.css`; helpers y services en camelCase.
- Server: `routes/` → `controllers/` → `services/` → `daos/`, más `helpers/`, `schemas/`, `plugins/` y `configs/`. Archivos en snake_case con sufijo (`account.service.ts`).
- Server: los códigos (`code` y `fields` de la API, estados HTTP, de PostgreSQL y de Fastify) salen de `constants/codes.constant.ts` y los mensajes de `constants/messages.constant.ts`, nunca literales sueltos en `src/`. Los tests los escriben literales porque prueban el contrato.
- Services y DAOs: objeto PascalCase con `export default`. Helper con varias funciones: un solo objeto con el nombre del archivo. `constants/` solo datos. Tipos exportados solo en `src/types/`.
- Medidas solo en `rem` (raíz `100%`, 16 px con la letra normal del navegador), nunca `px` ni `em`: también los cortes de pantalla (`40rem` y `64rem`), los bordes, el anillo de foco, las sombras y las consultas de contenedor (desde [008]; los `em` que quedan se pasan en su iteración 1). Controles de 2,75 rem o más, WCAG 2.2 AA.
- Tests con Jest en `__tests__/`, espejo de `src/`. Cada bug lleva un test que falla antes de la corrección.
- Git: el dueño hace todos los commits y pushes. Nunca commitear ni pushear.

## Spec-kit

- Al ejecutar `/speckit-plan`, SIEMPRE incluir en `plan.md`, como último paso de la fase final, un paso de mantenimiento (y `/speckit-tasks` lo copia como última tarea): "Actualizar CLAUDE.md con las decisiones de diseño y convenciones nuevas de esta feature, una línea por decisión, con referencia a la spec (p. ej. '[003] …')". No agregar entradas por agregar: solo información transversal y relevante para futuras features.
- Mapa de specs: en ese mismo paso, y cada vez que una spec cambie de estado (creada, aprobada, cerrada, reabierta), actualizar `specs/README.md`: la fila de la spec (número, nombre, qué aporta, estado, rama); si sustituye o modifica algo de una spec anterior, la nota `NNN -> MMM` en "Notas de relación entre specs" y el cambio en el estado de LAS DOS; y el fuera de alcance acumulado.

Las reglas de producto viven en .specify/memory/constitution.md y el estado del producto en specs/README.md
