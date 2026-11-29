# Research: Guantera v2 — Cuentas y datos en todos los dispositivos

**Fecha**: 2026-11-28 · **Spec**: [spec.md](./spec.md) · **Plan**: [plan.md](./plan.md) · **Base**: [research de v1](../001-libreta-services/research.md)

Cada decisión tiene el formato **Decisión / Motivo / Alternativas**. No queda ningún NEEDS CLARIFICATION abierto. Las decisiones de v1 siguen vigentes salvo las que esta research reemplaza explícitamente. Para no confundirlas, se citan como "R6 de v1".

Pedidos del dueño al lanzar `/speckit-plan`:

- Dos carpetas en la raíz, `/client` y `/server`. El código de v1 pasa a `/client`.
- El client mantiene el stack de v1, y la libreta en PDF se sigue armando en el client con los datos que devuelve el server.
- Sin N+1: ninguna consulta dentro de un bucle.
- Buen rendimiento, y que la concurrencia de usuarios no rompa el server.

Decisiones que tomó el dueño durante este plan:

- **Framework**: Fastify 5, para probar algo nuevo y porque es más rápido que Express (R2).
- **Base**: PostgreSQL con `pg` y SQL escrito a mano (R4).
- **Emails**: SMTP genérico, con el proveedor que se configure (R14).
- **Infraestructura**: todo en sus servidores. Las copias de seguridad se activan con una variable de entorno (R17).
- **Descarga sin conexión**: un texto nuevo, que ya se agregó a la spec (FR-018, CL33 y "Textos de la interfaz").

---

## R1. Estructura del repo: `/client` y `/server`

- **Decisión**: dos paquetes npm independientes, cada uno con su `package.json`, su lockfile, su `tsconfig`, su ESLint, su Jest y sus Dockerfiles. No hay npm workspaces ni código compartido.
  - `/client`: todo el código de v1, movido con `git mv` para conservar el historial (`src/`, `__tests__/`, `public/`, `index.html`, los archivos de configuración, los Dockerfiles, `nginx.conf`, `.nvmrc`, `.npmrc`, `.prettierrc` y `.prettierignore`).
  - `/server`: el server nuevo.
  - En la raíz quedan los archivos del repo: `.github/`, `.husky/`, `.editorconfig`, `.gitignore`, `LICENSE`, `README.md`, `.vscode/`, `specs/` y `.specify/`, más los dos compose que levantan todo el sistema (`dev.docker-compose.yml` y `prod.docker-compose.yml`).
  - Husky sigue en la raíz, porque Git está ahí. El `prepare` del client pasa a `cd .. && husky`. `.husky/pre-commit` corre `lint-staged` dentro de `client/` y dentro de `server/`.
  - Se borran los artefactos de la raíz que ya no corresponden: `node_modules/`, `dist/` y `coverage/`, todos ignorados por Git.
- **Motivo**: es lo que pidió el dueño. Con paquetes separados, cada Dockerfile usa su carpeta como contexto de build, y ningún cambio en uno toca el lockfile del otro.
- **Alternativas**:
  - npm workspaces con un `package.json` en la raíz: un solo lockfile, pero cada Dockerfile tendría que copiar la raíz, y sería un tercer paquete.
  - Una carpeta `/shared` para las validaciones comunes: el dueño pidió dos carpetas. Cómo se evita que las validaciones se desfasen está en R19.

## R2. Stack del server: Node.js 24 + Fastify 5 + TypeScript

- **Decisión**: Fastify 5 sobre Node.js 24 LTS, en TypeScript strict y con módulos ES. La organización sigue las capas del dueño: `routes` (esquemas y registro), `controllers` (request → reply), `services` (reglas de negocio), `daos` (SQL), `helpers`, `configs`, `constants` y `types`, más `plugins` (hooks de Fastify) y `jobs`.
  - Los services y los DAOs son objetos PascalCase exportados por defecto, como en el client (`AccountService`, `AccountDAO`).
  - Los archivos llevan sufijo: `account.service.ts`, `account.dao.ts`, `email.helper.ts`.
  - Cada ruta declara su esquema de entrada y de salida con TypeBox, a través de `@fastify/type-provider-typebox`. Fastify valida la entrada con Ajv, y serializa la salida con `fast-json-stringify`, que es más rápido que `JSON.stringify`. Además, la respuesta solo incluye los campos que declara el esquema, así que ningún dato de más llega al dueño (FR-016).
  - **Desarrollo**: `tsx watch`. **Build**: `esbuild`, que resuelve el alias `@/` y deja las dependencias afuera (`--packages=external`). **Tipos**: `tsc --noEmit`.
- **Motivo**:
  - Lo eligió el dueño. En los benchmarks de Fastify, un "hola mundo" atiende varias veces más pedidos por segundo que Express. Con base de datos la diferencia se achica, porque el tiempo se va en las consultas.
  - Para la carga de la spec (unas 33 acciones por segundo, R21), cualquiera de los dos alcanza con un solo proceso. Lo que define el rendimiento es el diseño de las consultas (R6) y el hash de contraseñas (R10). Igual, la serialización por esquema baja el costo de cada respuesta.
  - Node 24 tiene soporte hasta abril de 2028. Node 22, el del client, termina en abril de 2027, cinco meses después de publicar v2.
- **Alternativas**:
  - Express 5, la convención del dueño. Lo descartó él mismo.
  - Node 26: es LTS desde octubre de 2026 y tiene soporte hasta abril de 2029. Es una buena opción para la próxima actualización, pero hoy tiene menos tiempo en producción.
  - Node 22, igual que el client: termina en abril de 2027.
  - Correr TypeScript directo con el type stripping de Node: no soporta el alias `@/` de las convenciones del dueño.

## R3. Versiones

- **Decisión**:

  | Paquete                                                  | Versión                                                             | Dónde               |
  | -------------------------------------------------------- | ------------------------------------------------------------------- | ------------------- |
  | Node.js (`server/.nvmrc`, imagen `node:24-alpine`)       | 24 LTS                                                              | server              |
  | Node.js (`client/.nvmrc`)                                | 22 LTS (sin cambios)                                                | client              |
  | TypeScript                                               | 5.9                                                                 | los dos             |
  | Fastify                                                  | 5.12                                                                | server              |
  | `@fastify/cookie`, `@fastify/under-pressure`             | las majors compatibles con Fastify 5                                | server              |
  | `@fastify/type-provider-typebox` + `typebox`             | 6 + 1                                                               | server              |
  | `pg` (node-postgres)                                     | 8 (≥ 8.16)                                                          | server              |
  | `@node-rs/argon2`                                        | 2                                                                   | server              |
  | `nodemailer`                                             | la última major estable (9 hoy)                                     | server              |
  | `tsx` / `esbuild`                                        | 4 / la última                                                       | server (desarrollo) |
  | Jest / ts-jest                                           | 30 / 29                                                             | los dos             |
  | ESLint / typescript-eslint / Prettier / lint-staged      | 9 / 8 / 3 / 15                                                      | los dos             |
  | PostgreSQL (imagen `postgres:18-alpine`)                 | 18.7                                                                | infraestructura     |
  | k6 (imagen `grafana/k6`)                                 | 1.x                                                                 | prueba de carga     |
  | Mailpit (imagen `axllent/mailpit`)                       | 1.x                                                                 | solo desarrollo     |
  | React, React Router, Vite, pdf-lib y el resto del client | las de [R2 de v1](../001-libreta-services/research.md#r2-versiones) | client              |

  Al implementar, cada versión se fija con `npm view <paquete> version`. Las que dicen "major compatible" se eligen con la tabla de compatibilidad de cada plugin.

- **Motivo**:
  - Se usan las mismas herramientas de calidad en los dos paquetes, así lint, tests y CI se manejan igual.
  - ts-jest 29 exige TypeScript menor a 7 (R2 de v1).
  - `@node-rs/argon2` trae binarios para Alpine (musl). `argon2` (node-argon2) no los documenta, y compilarlo pediría node-gyp en la imagen.
  - PostgreSQL 18 trae `uuidv7()`, que genera identificadores ordenados por tiempo sin extensiones.
- **Alternativas**: las de cada decisión. Para el hash, `argon2` con una imagen Debian (`node:24-slim`), que pesa más.

## R4. Base de datos: PostgreSQL 18 con `pg` y SQL a mano

- **Decisión**: PostgreSQL 18 en Docker, en el servidor del dueño. El server usa `pg` con un `Pool` y consultas parametrizadas (`$1`, `$2`…) escritas a mano en los DAOs. No hay ORM ni query builder.
  - El pool tiene como máximo `DB_POOL_MAX` conexiones (10 por defecto) y espera una conexión libre hasta 3 s. Cada conexión tiene `statement_timeout` de 5 s, `idle_in_transaction_session_timeout` de 10 s y `application_name = guantera-server`.
  - Parsers de tipos: `int8` (los identificadores y `cost_cents`) se convierte a `number`, porque nunca pasa de 2^53. `date` vuelve como el texto `AAAA-MM-DD`, sin pasar por `Date`, por el mismo problema de zona horaria de R8 de v1.
  - La transacción se usa solo cuando una operación necesita más de una sentencia (R7, R12 y R13). Lo demás es una sola sentencia, con CTEs que modifican datos si hace falta.
- **Motivo**:
  - Lo eligió el dueño.
  - Los datos son relacionales: cuenta → vehículo → services, más sesiones. Con claves foráneas y `ON DELETE CASCADE`, eliminar la cuenta borra todo en una sola sentencia (RN9).
  - Las reglas difíciles son, cada una, una sola sentencia atómica de SQL: el bloqueo de RN3 (R11), el límite de RN12 (R13), el reemplazo de la cuenta sin confirmar (R12) y las ediciones concurrentes de RN7 (R7). Un ORM las resolvería igual con SQL crudo.
  - Sin capa intermedia, cada consulta se ve tal cual, y eso facilita controlar el N+1 (R6).
- **Alternativas**:
  - Prisma 7: migraciones automáticas, pero generan SQL con comentarios (principio 6), y estas sentencias igual irían con `$queryRaw`.
  - Drizzle o Kysely: tipado en las consultas, a cambio de otra dependencia y de un DSL.
  - MongoDB: sin transacciones simples entre documentos para la cascada y con unicidad parcial más difícil.

## R5. Migraciones: archivos `.sql` planos y un runner propio

- **Decisión**: las migraciones son archivos `server/migrations/NNNN_nombre.sql`, sin comentarios, que solo avanzan (no hay "down"). El runner (`server/src/migrations/migrate.ts`) corre al arrancar el server, antes de `listen`:
  1. Abre una transacción y toma `pg_advisory_xact_lock`, así dos instancias nunca migran a la vez.
  2. Crea `schema_migrations` si no existe y lee los nombres ya aplicados, en una consulta.
  3. Arma **un solo texto** con todas las migraciones pendientes, en orden, y lo ejecuta en una sola llamada (el protocolo simple de PostgreSQL acepta varias sentencias). Después registra sus nombres con un `INSERT … SELECT unnest($1::text[])` con parámetros, porque ese texto no los admite.
  4. Confirma la transacción. Si algo falla, no queda ninguna migración a medias y el server no arranca.
- **Motivo**: son unas 40 líneas, no suman dependencias y cumplen el principio 6: node-pg-migrate, dbmate, Prisma y drizzle-kit marcan sus archivos con comentarios de SQL. Con una cantidad fija de llamadas, sin importar cuántas migraciones haya, se cumple "ninguna consulta dentro de un bucle".
- **Alternativas**: node-pg-migrate con migraciones en TypeScript (otra dependencia y otro DSL); migrar a mano con `psql` (se puede olvidar).

## R6. Sin N+1: una cantidad fija de consultas por endpoint, y cómo se verifica

- **Decisión**: cada endpoint ejecuta una cantidad de sentencias SQL que no depende de cuántos services haya. La tabla completa está en [contracts/api.md](./contracts/api.md#consultas-por-endpoint). Por ejemplo:
  - `GET /api/me` hace 2 sentencias: valida la sesión y trae el email, el vehículo y todos sus services. Los services llegan agregados con `json_agg(... ORDER BY id)` en una subconsulta.
  - Guardar, editar o eliminar un service también hace 2: la sesión y una sentencia con CTE que comprueba el vehículo y hace el cambio.

  Se verifica en tres capas:
  1. **Lint**: `no-await-in-loop` como error en `server/`. Una regla local de ESLint, igual que la de comentarios, prohíbe llamar a un DAO dentro de `map`, `forEach`, `for…of`, `reduce` y similares. Los DAOs nunca reciben listas para recorrerlas: para varias filas usan `= ANY($1)` o `unnest`.
  2. **Tests de presupuesto**: los tests de rutas cuentan las sentencias que pasan por `Db.query` con un espía. Comprueban, por ejemplo, que `GET /api/me` hace 2 sentencias con 1 service y también con 100.
  3. **nplus1**: el scanner de N+1 del dueño (`nplus1 scan`, en modo `tests` y en modo `exercise` contra la base de desarrollo) tiene que dar 0 hallazgos ([quickstart.md](./quickstart.md#controles-automáticos)).

- **Motivo**: es el pedido del dueño. Con una cantidad fija de consultas, el tiempo de la lista es casi el mismo con 1 o con 100 services (RN8). Las tres capas atacan el problema desde lados distintos: el lint ve el código, los tests miden y nplus1 observa el tráfico real.
- **Alternativas**: solo revisarlo en code review, que depende de la memoria de quien revisa.

## R7. Cambios desde dos dispositivos (RN7): una sentencia atómica por cambio

- **Decisión**: cada cambio es **una** sentencia que comprueba y modifica a la vez, con las filas que bloquea PostgreSQL. Nunca se lee primero en una consulta y se escribe después en otra. El vehículo tiene un `id` propio, y el client lo manda en la dirección de cada cambio. Así, un vehículo eliminado y vuelto a registrar en otro dispositivo nunca se confunde con el anterior.

  | Caso de RN7                                                         | Cómo se resuelve                                                                                                                                               |
  | ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | Dos services cargados a la vez (CA15)                               | Dos `INSERT` independientes: se guardan los dos. El `id` (`GENERATED ALWAYS AS IDENTITY`) es el orden en que llegaron a la cuenta y desempata RN6 de v1        |
  | El mismo service editado desde dos dispositivos (CL4)               | `UPDATE` de todas las columnas a la vez: queda completo el último que se guardó, sin mezclar datos                                                             |
  | Se guarda un service que se eliminó desde otro dispositivo (CL5)    | El `UPDATE` no encuentra la fila → `404 serviceNotFound` → "Este service fue eliminado desde otro dispositivo."                                                |
  | El vehículo se eliminó desde otro dispositivo                       | La CTE no encuentra el vehículo con ese `id` en la cuenta → `404 vehicleNotFound` → "Este vehículo fue eliminado desde otro dispositivo." y se pide la patente |
  | Dos registros de patente a la vez en una cuenta sin vehículo (CL22) | `INSERT … ON CONFLICT (account_id) DO UPDATE SET plate`: queda la última y la cuenta sigue con un solo vehículo                                                |
  | Se elimina algo que ya se eliminó (CL23)                            | `DELETE` de 0 filas → `204`, sin error. Si el vehículo ya no existe, eliminar uno de sus services responde `vehicleNotFound`, como pide RN7                    |
  | Descargar la libreta sin actualizar (US6, escenario 6)              | La descarga pide `GET /api/me` en ese momento (R24)                                                                                                            |
  | Dos pestañas del mismo navegador (CL24, FR-017 de v1)               | Cada cambio toca una sola fila en el server, así que guardar en una pestaña nunca pisa lo guardado en la otra. No hace falta el evento `storage` de v1         |

  Las sentencias exactas están en [data-model.md](./data-model.md#operaciones).

- **Motivo**: en el nivel de aislamiento por defecto de PostgreSQL (READ COMMITTED), un `UPDATE` o `DELETE` que espera una fila bloqueada vuelve a evaluar su `WHERE` sobre la versión ya confirmada. Por eso una sola sentencia no deja huecos entre "comprobar" y "escribir", y no hacen falta `SERIALIZABLE`, reintentos ni números de versión. RN7 pide "queda el último", no detectar conflictos, así que el control optimista con versiones sería alcance fantasma.
- **Alternativas**:
  - Control optimista con una columna `version` y un error al editar sobre algo viejo: contradice CL4.
  - `SELECT … FOR UPDATE` seguido del cambio: son dos sentencias y una transacción, sin ninguna ventaja.

## R8. Alta de services idempotente

- **Decisión**: al abrir el formulario Cargar service, el client genera un `requestId` (UUID v4 armado con `crypto.getRandomValues`). Lo manda en `POST /api/vehicles/:vehicleId/services`. La tabla tiene `UNIQUE (vehicle_id, request_id)`, y el alta usa `ON CONFLICT DO NOTHING`. Si el mismo pedido llega dos veces, se guarda un solo service y el segundo pedido recibe el mismo service. Un formulario nuevo genera un `requestId` nuevo, así que cargar a propósito el mismo service dos veces sigue guardando los dos (CL32).
- **Motivo**: FR-025 y CL32 piden que un doble toque guarde un solo service, y el botón deshabilitado lo cubre. Pero en 4G pasa algo más: el pedido llega al server, se pierde la respuesta, el dueño ve "No se pudo guardar…" (FR-018), toca Guardar de nuevo y se guardarían dos services aunque le dijeron que el primero no se guardó. El `requestId` lo evita con una columna y un índice. `crypto.randomUUID()` solo funciona en contextos seguros y fallaría al probar desde el celular por la red local, por eso se usa `getRandomValues` (R5 de v1).
- **Alternativas**:
  - Solo el botón deshabilitado: deja el caso del 4G.
  - Una tabla de claves de idempotencia genérica para todos los endpoints: editar, eliminar y registrar la patente ya son idempotentes por cómo están hechos (R7).

## R9. Sesiones: token opaco en una cookie HttpOnly

- **Decisión**: al iniciar sesión o confirmar el email, el server crea un token aleatorio de 32 bytes (`crypto.randomBytes`, en base64url). Guarda en `sessions` solo su SHA-256 y lo manda en una cookie.
  - **Cookie**: `__Host-guantera` con `HttpOnly; Secure; SameSite=Lax; Path=/` en producción. En desarrollo es `guantera` sin `Secure`, controlado por `COOKIE_SECURE`, porque el celular entra por `http://192.168.x.x`. El `Max-Age` es de 400 días, el máximo que aceptan los navegadores, y se renueva en cada `GET /api/me`.
  - **Vencimiento (RN5)**: lo decide el server, no la cookie. Cada pedido con sesión corre `UPDATE sessions SET last_seen_at = now() WHERE token_hash = $1 AND last_seen_at > now() - interval '30 days' RETURNING account_id`. Esa sola sentencia valida la sesión y reinicia los 30 días. Ejemplo de RN5: última entrada el 01/12/2026 a las 10:00 → vale hasta el 31/12/2026 a las 10:00.
  - **Dos respuestas 401**: si no llega la cookie, `noSession` (nunca se inició sesión, o se cerró en este dispositivo). Si llega pero no sirve, `sessionClosed`: venció, se creó una contraseña nueva o se eliminó la cuenta. Solo `sessionClosed` muestra "Tu sesión se cerró. Iniciá sesión de nuevo." (FR-010). Por eso la cookie dura más que la sesión: así el server sabe que hubo una sesión que venció.
  - **Cerrar sesión (RN5)**: borra la fila de ese token y la cookie. Las demás sesiones siguen.
  - **Cerrar todas (RN4, RN9)**: `DELETE FROM sessions WHERE account_id = $1`, en la misma sentencia que el cambio de contraseña. Al eliminar la cuenta, las borra la cascada.
- **Motivo**:
  - Con la sesión en la base, se pueden cerrar todas las sesiones en el acto, como piden RN4 y RN9. Un JWT necesitaría igual una lista de revocados.
  - Como la cookie es HttpOnly, el JavaScript de la página no puede leer el token.
  - Como se guarda solo el hash, una copia de la base no sirve para entrar.
  - Safari limita a 7 días las cookies que crea el JavaScript, y las de servidores con otra IP. Esta cookie la crea el server del mismo origen (R18), así que no entra en esos límites. Igual, si el navegador borra todo, solo se cierra la sesión en ese dispositivo (CL25).
- **Alternativas**:
  - JWT sin estado: no se puede revocar sin una tabla.
  - Token en `localStorage`: lo puede leer cualquier script.
  - `SameSite=Strict`: no suma nada, porque la API solo recibe pedidos del mismo origen. Puede traer problemas en Safari al llegar desde el email.

## R10. Contraseñas: argon2id

- **Decisión**: `@node-rs/argon2` con argon2id, `memoryCost` de 19.456 KiB, `timeCost` 2 y `parallelism` 1, el mínimo que recomienda OWASP. Se guarda el string PHC, que ya incluye la sal y los parámetros.
  - El cálculo es asíncrono y corre en el threadpool de libuv, así que no frena el event loop.
  - Antes de contar y de calcular el hash, la contraseña se normaliza a NFC. Las reglas de RN2 se cuentan en grafemas, con `Intl.Segmenter`: "ñ" y "€" cuentan uno aunque la "ñ" llegue como dos códigos. No se recortan espacios y se distinguen mayúsculas (CL19).
  - El esquema de entrada acepta hasta 1.024 códigos, para no calcular el hash de textos gigantes. Las reglas de RN2 las aplica un helper, con los mismos mensajes del client.
  - Si el email no tiene cuenta, el inicio de sesión igual verifica contra un hash falso calculado al arrancar. Así tarda lo mismo y la demora no revela si la cuenta existe (RN3).
- **Motivo**: FR-009 pide que nadie pueda leer la contraseña, tampoco quien administra Guantera. argon2id es el algoritmo recomendado hoy. Con 19 MiB por hash y 4 hilos, el pico es de unos 76 MiB, y en la prueba de carga hay unos 5,6 inicios de sesión por segundo (R21), muy por debajo de lo que dan 4 hilos. Normalizar a NFC sigue lo que recomienda NIST SP 800-63B: el iPhone y la computadora pueden mandar la misma "ñ" con códigos distintos, y sin normalizar el dueño no podría entrar.
- **Alternativas**:
  - `crypto.argon2` de Node: es experimental en Node 24.
  - `crypto.scrypt`: viene con Node, pero con los parámetros de OWASP usa 64–128 MiB por hash.
  - bcrypt: corta la contraseña en 72 bytes, y 64 grafemas con tildes pueden pasar ese límite.

## R11. Bloqueo por intentos fallidos (RN3)

- **Decisión**: la tabla `login_guards` guarda una fila por email, identificado con `email_key = HMAC-SHA256(EMAIL_KEY_SECRET, email normalizado)`. Tiene `failed_count` y `locked_until`. El intento se **reserva antes** de verificar la contraseña, en una sola sentencia atómica:
  1. **Reservar**: un `INSERT … ON CONFLICT DO UPDATE` suma 1 al contador, o lo vuelve a 1 si el bloqueo ya terminó. Si el contador llega a 5, pone `locked_until = now() + 15 minutos`. El `WHERE` de la actualización excluye las filas bloqueadas: si no devuelve fila, la cuenta está bloqueada → `429 tooManyAttempts`, y el intento no suma ni alarga el bloqueo.
  2. **Verificar** la contraseña con argon2.
  3. **Contraseña correcta**: se borra la fila, lo que pone el contador en 0 y levanta el bloqueo. Esto vale también para el quinto intento.
  4. **Contraseña incorrecta**: la fila queda como la dejó la reserva. Si era el quinto intento, la respuesta todavía es "Email o contraseña incorrectos.". Desde el sexto, la reserva ya encuentra el bloqueo.

  Con el ejemplo de RN3: 5 intentos fallidos a las 10:00 bloquean hasta las 10:15. A las 10:05, con la contraseña correcta, aparece el bloqueo (CA8). A las 10:16, la reserva encuentra el bloqueo vencido, vuelve el contador a 1, la contraseña es correcta y se entra.

  Los mismos pasos valen para la contraseña al eliminar la cuenta (RN9, CL30). Crear una contraseña nueva (RN4) borra la fila. Los emails sin cuenta usan la misma tabla (CL18).

- **Motivo**:
  - Si se verificara primero y se contara después, 100 intentos en paralelo pasarían todos antes de que el contador llegue a 5. Reservando primero, el sexto ya choca con el bloqueo.
  - Con el HMAC, la tabla no guarda emails de personas sin cuenta (principio 5), y sin la clave no se pueden adivinar comparando con una lista de emails.
  - RN3 no pone un plazo a los "intentos seguidos", así que el contador no vence solo. Solo se vacía según RN3: al entrar bien, al terminar el bloqueo y al crear una contraseña nueva. Las filas con un bloqueo ya vencido se borran en la limpieza (R16), lo que equivale a volver a 0.
- **Alternativas**:
  - Contar en memoria: se pierde al reiniciar y no funciona con más de una instancia.
  - Guardar el email tal cual: guarda datos de personas que no tienen cuenta.
  - Límite por IP: no lo pide la spec, y bloquearía la prueba de 1.000 dueños, que sale de pocas IP (ver R20).

## R12. Enlaces de confirmación y de recuperación (RN4, RN10)

- **Decisión**: cada cuenta tiene **un solo** enlace vigente, guardado en la misma fila: `link_purpose` (`confirm` o `reset`), `link_token_hash` (SHA-256 de 32 bytes aleatorios, con índice único) y `link_expires_at`.
  - Crear un enlace nuevo reemplaza el anterior, así que "solo funciona el último" sale solo (CL3, RN10).
  - Usar el enlace lo borra en la misma sentencia que lo acepta, así que sirve una sola vez.
  - Al eliminar la cuenta desaparecen la fila y su enlace (CL29).
  - Vencimiento: `link_expires_at >= now()`. La confirmación dura 24 horas: creada el 01/12/2026 a las 10:00, vale hasta el 02/12/2026 a las 10:00. La recuperación dura 1 hora: pedida a las 10:00, vale hasta las 11:00. Un minuto después, ya venció.
  - **Formato**: `{APP_URL}/#/confirmar-email/{token}` y `{APP_URL}/#/contrasena-nueva/{token}`. El token va después del `#`, que el navegador nunca manda al server, así que no queda en ningún log de nginx ni del server (RN13).
  - **Consumo**: el enlace no hace nada solo. La página lo manda por `POST`: `POST /api/accounts/confirmations`, y para la recuperación `POST /api/password-resets/checks` (comprobarlo al abrir) y `POST /api/password-resets` (guardar la contraseña nueva).
  - **Crear la cuenta (RN10)**: `INSERT … ON CONFLICT (email) DO UPDATE … WHERE accounts.confirmed_at IS NULL`. Si el email es de una cuenta sin confirmar, la nueva la reemplaza: otra contraseña, otro enlace y `created_at = now()`. Si no devuelve fila, el email es de una cuenta confirmada → `409 emailTaken`.
- **Motivo**: un enlace por cuenta, en la misma fila, cumple todas las reglas sin una tabla más. Como el token se consume con `POST`, los analizadores de enlaces de Gmail y Outlook (que abren el enlace por su cuenta) no lo gastan antes que el dueño. Guardar el hash hace que una copia de la base no sirva para usar los enlaces.
- **Alternativas**:
  - Una tabla `links` con varias filas por cuenta: hay que invalidar las anteriores a mano.
  - Token en la query o en la ruta (`/confirmar?token=`): queda en los logs.
  - JWT firmados: no se pueden invalidar.

## R13. Límite de emails (RN12)

- **Decisión**: la tabla `email_sends` guarda, por `email_key` (el HMAC de R11) y por tipo de email (`confirm` o `reset`, desde T180), los envíos de la última hora (`sent_at timestamptz[]`, como máximo 5). La reserva es una sola sentencia `INSERT … ON CONFLICT DO UPDATE … WHERE`:
  - deja solo los envíos de los últimos 60 minutos y agrega `now()`;
  - el `WHERE` exige que no haya ninguno en el último minuto y que haya menos de 5 en la última hora.

  Si no devuelve fila, se pasó el límite. Con el ejemplo de RN12: envíos a las 10:00, 10:01, 10:02, 10:03 y 10:04 → a las 10:05 no se manda; a las 11:00, el de las 10:00 queda afuera de los 60 minutos y se puede mandar.

  Qué pasa en cada caso:
  - **Crear la cuenta**: la reserva va en la misma transacción que el alta. Si se pasa el límite, se deshace todo, la cuenta no se crea y se responde `429 emailRateLimited`.
  - **Reenviar el enlace**: lo mismo, sin crear nada.
  - **Recuperación**: si se pasa el límite, se responde igual que siempre (RN4) y no se envía nada.
  - **Si el SMTP falla**: se devuelve la reserva (se saca ese envío del arreglo), porque el email nunca salió.

- **Motivo**: `ON CONFLICT DO UPDATE` bloquea la fila, y el `WHERE` se evalúa sobre la última versión confirmada. Por eso dos pedidos simultáneos nunca pasan juntos el límite. Una fila por email, con un arreglo de 5 elementos, es lo más chico que alcanza.
- **Alternativas**:
  - Una fila por envío, con `count(*)`: haría falta un `pg_advisory_xact_lock` para que dos pedidos no lean el mismo conteo.
  - Contar en memoria: se pierde al reiniciar.

## R14. Envío de emails: SMTP genérico con nodemailer

- **Decisión**: `nodemailer` con un transporte SMTP en pool (`pool: true`, 2 conexiones), configurado con `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD` y `MAIL_FROM` (`Guantera <no-responder@tu-dominio>`). Los emails son de texto plano, con los textos exactos de "Textos de la interfaz" en `server/src/constants/emails.constant.ts`. Los tiempos máximos son de 10 s para conectar y 20 s por envío.
  - **Crear la cuenta y reenviar el enlace**: el server confirma la transacción, manda el email y espera la respuesta del SMTP. Si el SMTP falla, devuelve la reserva de R13 y responde `503 emailUnavailable`. El client muestra el texto de FR-018 (FR-023). La cuenta sin confirmar queda con un enlace que nadie recibió, y se reemplaza si el dueño lo vuelve a intentar.
  - **Recuperación**: el server responde enseguida y manda el email después. Así tarda lo mismo exista o no la cuenta (RN4). Si el envío falla, se registra en el registro de actividad (R15), se devuelve la reserva y el dueño puede pedir otro enlace.
  - **Desarrollo**: Mailpit atrapa todos los emails y los muestra en `http://localhost:8025`.
  - **Tests**: `MailService` es un mock.
- **Motivo**: lo eligió el dueño. Con SMTP se puede cambiar de proveedor sin tocar el código. Nunca se arma la transacción alrededor del envío: esperar al SMTP con una conexión de la base tomada la dejaría ocupada hasta 20 s.
- **¿Los emails son ilimitados?** No. SMTP es solo el protocolo, y el límite lo pone el proveedor que esté detrás:
  - **Gmail personal**: unos 500 por día. **Google Workspace**: unos 2.000 por día.
  - **Brevo**: 300 por día gratis. **Amazon SES**: se paga por envío y tiene una cuota que va subiendo.
  - **Un servidor de correo propio** (Postfix): no tiene cuota, pero sin reputación de IP, PTR, SPF, DKIM y DMARC, Gmail y Outlook suelen mandar los emails al correo no deseado. Además, muchos VPS bloquean el puerto 25. Eso pone en riesgo SC-002.

  Para esta spec el volumen es chico: RN12 limita a 5 emails por hora por dirección, y solo se mandan al crear la cuenta, al reenviar y al recuperar. La prueba de carga usa cuentas ya confirmadas y no manda emails. **Recomendación**: un relay SMTP transaccional (Brevo, SES o el de tu hosting) con SPF, DKIM y DMARC en tu dominio. SC-002 se comprueba con una cuenta de Gmail y una de Outlook ([quickstart.md](./quickstart.md)).

- **Alternativas**: la API HTTP de Resend o de SES (más rápida y sin SMTP, pero ata el código a un proveedor); emails en HTML (la spec da solo el texto).

## R15. Registro de actividad (RN13) y logs sin datos personales

- **Decisión**:
  - **Tabla `activity_log`**: `id`, `at`, `event`, `email` e `ip` (`inet`), con un índice BRIN sobre `at`. Los eventos posibles son `login_succeeded`, `login_failed`, `login_locked`, `confirmation_link_requested`, `reset_link_requested`, `account_created`, `account_confirmed`, `account_deleted`, `password_reset`, `email_failed` y `error`. La entrada se escribe en la misma sentencia o transacción que la acción, con CTEs (R6).
  - **Nunca se guardan** contraseñas, tokens, enlaces, patentes ni services. Solo hay columnas para esos cinco datos, así que no hay dónde poner otra cosa.
  - **Logs del server (stdout)**: pino, el logger de Fastify, sin registrar cada pedido (`disableRequestLogging`). Solo se registran errores y avisos, con `reqId`, método, ruta y código de respuesta. `redact` borra `cookie` y `set-cookie`. No se registran IP, emails ni cuerpos.
  - **nginx**: un `log_format` sin `$remote_addr` y con `$uri` en lugar de `$request`, así no se registran IP ni parámetros. Igual, los tokens nunca llegan al server (R12).
  - **IP real**: Fastify usa `trustProxy` con `TRUST_PROXY_HOPS` saltos (2: el proxy inverso del dueño y el nginx del client).
  - **Solo lo ve quien administra Guantera**, con una consulta SQL ([contracts/operations.md](./contracts/operations.md#registro-de-actividad)). No hay pantalla.
- **Motivo**: así RN13 se cumple en un solo lugar, que se borra solo (R16). El resto de los logs no tiene datos personales, así que no necesita un plazo. BRIN sirve para una tabla que solo crece en orden de fecha, y ocupa muy poco.
- **Alternativas**:
  - Registrar en stdout y confiar en la rotación de Docker: rota por tamaño, no por días, y no garantiza los 30 días.
  - Una pantalla de administración: alcance fantasma.

## R16. Limpiezas periódicas

- **Decisión**: un job dentro del server (`server/src/jobs/cleanup.job.ts`) corre cada 10 minutos. En una transacción, toma `pg_try_advisory_xact_lock`: si no lo consigue, otra instancia ya está limpiando y no hace nada. Después ejecuta **una sola sentencia** con CTEs que borran:

  | Qué                                            | Cuándo se borra                                | Regla        |
  | ---------------------------------------------- | ---------------------------------------------- | ------------ |
  | Cuentas sin confirmar                          | `created_at` de hace más de 7 días             | RN10, CL12   |
  | Sesiones                                       | `last_seen_at` de hace más de 30 días          | RN5          |
  | Entradas del registro de actividad             | `at` anterior a `now() - 30 días + 10 minutos` | RN13, SC-011 |
  | Filas de `login_guards` con el bloqueo vencido | `locked_until < now()`                         | RN3          |
  | Filas de `email_sends`                         | sin envíos en los últimos 60 minutos           | RN12         |

- **Motivo**: borrar el registro 10 minutos antes de los 30 días hace que, al revisarlo, ninguna entrada tenga más de 30 días aunque la limpieza llegue tarde (SC-011). Una sola sentencia cumple "ninguna consulta dentro de un bucle". El lock deja escalar a más instancias sin borrar dos veces. Con este volumen, cada `DELETE` toca pocas filas, porque cada 10 minutos vence poco, y todos usan índices.
- **Alternativas**:
  - La extensión pg_cron: hace falta una imagen de PostgreSQL a medida.
  - Un contenedor con cron: otro proceso para cinco sentencias.

## R17. Copias de seguridad en los servidores del dueño, con `BACKUP_ENABLED`

- **Decisión**:
  - **Contenedor `backup`** en `prod.docker-compose.yml`, con la misma imagen `postgres:18-alpine` (mismo `pg_dump` que la base). Corre `server/scripts/backup.sh` con `sh`, sin shebang, así el archivo no tiene ninguna línea que empiece con `#` (principio 6).
  - **`BACKUP_ENABLED`**, la variable que pidió el dueño. Si no vale `true`, el script termina enseguida con código 0, y `restart: on-failure` lo deja apagado. Si vale `true`:
    1. Hace `pg_dump --format=custom` a `"$BACKUP_DIR"/guantera-AAAAMMDDTHHMMSSZ.dump`. Escribe primero un archivo temporal y lo renombra al terminar, así nunca queda una copia a medias.
    2. Borra las copias de más de 30 días menos 10 minutos (`find -mmin +43190`) y los tombstones con la misma antigüedad.
    3. Espera 24 horas y repite. La primera copia se hace al arrancar.
  - **`BACKUP_DIR`** es un directorio del host montado en el contenedor (`BACKUP_HOST_DIR` en el compose). El dueño lo apunta a **otro disco o a otro servidor suyo** (NFS o SSHFS), así la copia sobrevive si se pierde el disco de la base.
  - **Tombstones (RN11, CL28)**: cuando `BACKUP_ENABLED=true`, al eliminar una cuenta el server escribe **antes** el archivo vacío `"$BACKUP_DIR"/tombstones/<account_id>` (con `fsync`), y recién después borra la cuenta. Si no puede escribirlo, no borra nada y responde `503`.
  - **Restaurar**: `server/scripts/restore.sh <copia>` corre `pg_restore --clean --if-exists --single-transaction` y después **una** sentencia `DELETE FROM accounts WHERE id = ANY($ids)` con los ids de los tombstones. Recién entonces se levanta el server. El procedimiento está en [contracts/operations.md](./contracts/operations.md#restaurar-una-copia).
- **Motivo**:
  - RN11 pide una copia por día, guardada 30 días, y que se pierda como máximo lo de las últimas 24 horas.
  - Una cuenta eliminada no puede volver al restaurar. La copia de anoche la tiene, así que hace falta saber qué se eliminó después, y ese dato tiene que estar **fuera** de la base que se restaura. El tombstone guarda solo el id, que no es un dato personal, y se borra a los 30 días. Para entonces ya se borró toda copia que tenga esa cuenta.
  - Escribir el tombstone antes de borrar la cuenta garantiza "nunca vuelve". Si borrar falla después, el tombstone queda de más. En ese caso improbable, una restauración borraría una cuenta que el dueño quiso eliminar igual.
  - Con `BACKUP_ENABLED=false` no hay copias ni restauraciones, y por eso tampoco tombstones. **En producción tiene que valer `true` para cumplir RN11, FR-020 y SC-006.** `false` es para desarrollo y para servidores de prueba.
  - Las copias no se cifran, porque quedan en servidores del dueño y no se comparten con nadie (FR-019).
- **Alternativas**:
  - Archivar el WAL con WAL-G o pgBackRest para restaurar a cualquier momento: es más configuración, y los WAL que todavía no se archivaron igual se pierden si se cae la máquina, así que harían falta tombstones igual.
  - Borrar las cuentas de las copias viejas: hay que reescribir cada copia.
  - Cifrar cada cuenta con su propia clave: mucho más complejo.

## R18. Mismo origen: el nginx del client hace de proxy de `/api`

- **Decisión**: el client y la API están en el mismo origen. El nginx de la imagen del client sirve la SPA y pasa `/api/` al server (`upstream` con `keepalive 32`, `proxy_http_version 1.1`, `client_max_body_size 16k` y `proxy_read_timeout 15s`). En desarrollo hace lo mismo el `server.proxy` de Vite, con el destino en `API_PROXY_TARGET`, que lee solo `vite.config.ts` (el código del client no usa variables de entorno). El HTTPS lo sigue poniendo el proxy inverso del dueño (R17 de v1).
  - **CSP**: `connect-src 'self'` en lugar de `'none'`. Todo lo demás de R16 de v1 sigue igual.
  - **Headers de `/api/`**: `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`, y los de seguridad repetidos en esa `location`, por la trampa de herencia de `add_header` que encontró R3 de v1.
  - **HSTS**: `Strict-Transport-Security: max-age=31536000` en todas las respuestas, sin `includeSubDomains`, para no afectar otros subdominios del dueño.
  - **CSRF**: la cookie es `SameSite=Lax`. Las rutas con cuerpo aceptan solo `application/json`, y Fastify responde 415 a cualquier otro tipo. Un hook rechaza con `403` cualquier escritura cuyo header `Origin` no sea `APP_URL`. Como no hay CORS, un sitio ajeno no puede mandar JSON ni `DELETE`.
  - **ESLint del client**: `fetch` sigue prohibido en todo `src/` salvo en `src/services/apiService.ts`, el único lugar que habla con la red.
- **Motivo**:
  - FR-019 pide que los datos solo viajen entre el dispositivo y Guantera. Con la CSP, el navegador bloquea cualquier pedido a otro origen, aunque lo intente una dependencia. Con HTTPS y HSTS, nadie en la misma red puede leer ni cambiar el tráfico.
  - Con el mismo origen no hace falta CORS, la cookie es de primera parte (R9) y el celular por la red local funciona con el proxy de Vite.
  - Que todo pase por `apiService.ts` lo deja fácil de revisar.
- **Alternativas**:
  - API en un subdominio (`api.`) con CORS: más configuración, y la cookie sería de un "sitio" distinto en algunos navegadores.
  - Tokens anti-CSRF: con `SameSite`, JSON y el chequeo de `Origin` ya alcanza.

## R19. Validación en el server: valores ya normalizados

- **Decisión**: el client sigue interpretando lo que escribe el dueño con los helpers de v1 (`parsePlate`, `parseDate`, `parseKm`, `parseCost`, `normalizeWorkDone`) y manda valores ya normalizados. El server **no interpreta texto libre: rechaza lo que no esté normalizado** con `400 invalidPayload`, que el client nunca provoca:

  | Dato        | Qué exige el server                                                                                                                |
  | ----------- | ---------------------------------------------------------------------------------------------------------------------------------- |
  | `plate`     | Exactamente uno de los formatos de RN1 de v1, con espacios y en mayúsculas (`AB 123 CD`, `ABC 123`, `A 123 BCD`, `123 ABC`)        |
  | `date`      | `AAAA-MM-DD`, una fecha que exista, desde `1900-01-01` hasta el día UTC de hoy más 1                                               |
  | `km`        | Entero de 0 a 2.000.000                                                                                                            |
  | `workDone`  | Ya en NFC y sin espacios al principio ni al final. De 1 a 500 caracteres y hasta 20 renglones, solo con los caracteres de R7 de v1 |
  | `costCents` | `null` o un entero de 0 a 99.999.999.999                                                                                           |
  | `email`     | Se recortan los espacios y se pasa a minúsculas, y después se aplica RN1. Acá el server sí normaliza, porque es lo que pide RN1    |
  | `password`  | RN2, contada como en R10                                                                                                           |
  - **Tipos y rangos**: los controla el esquema TypeBox, con `additionalProperties: false` y sin conversión de tipos.
  - **Lo que no expresa JSON Schema** lo controlan helpers del server: la NFC, los renglones, que la fecha exista y los grafemas.
  - **Para que no se desfasen**, el client y el server prueban sus helpers con **las mismas tablas de ejemplos** de [data-model.md](./data-model.md#validación-en-el-server) y del [data-model de v1](../001-libreta-services/data-model.md#reglas-de-validación). El conjunto de caracteres de R7 de v1 se copia en `server/src/constants/supported_characters.constant.ts`, y un test de cada paquete compara la lista con la misma muestra.
  - **Por qué "hoy UTC más 1"**: "hoy" es la fecha del dispositivo (Assumptions de v1) y el server no la conoce. Ese límite es un control de cordura que acepta cualquier zona horaria. La regla de negocio sigue en el client.

- **Motivo**: el server es la fuente de verdad, y lo que guarda tiene que cumplir las mismas garantías que el `localStorage` de v1 ("lo que se guarda ya está validado y normalizado"). Si el server no controlara los caracteres, un pedido armado a mano podría guardar un emoji y romper la libreta de esa cuenta.
- **Alternativas**:
  - Que el server importe los helpers de `../client/src`: acopla los dos paquetes y obliga a meter el client en el contexto de build del server.
  - Una carpeta compartida: el dueño pidió dos.
  - Confiar en el client: cualquiera puede mandar pedidos a mano.

## R20. Rendimiento y protección ante sobrecarga (RN8, FR-023)

- **Decisión**:
  - **Consultas**: una cantidad fija por endpoint (R6), todas por índice: la PK o la única de `sessions`, `accounts.email`, `vehicles.account_id` y el índice `(vehicle_id, request_id)` de `services`, que también sirve para traer todos los services de un vehículo. Los services llegan en una sola fila con `json_agg`.
  - **Respuestas**: se serializan por esquema (R2). nginx comprime con gzip `application/json`: 100 services ocupan unos 25 KB sin comprimir y unos 5 KB con gzip.
  - **Nada bloquea el event loop**: argon2 es asíncrono (R10), no hay `*Sync` en el código del server, y los cuerpos tienen un máximo de 16 KB (`bodyLimit`).
  - **Tiempos máximos**: `requestTimeout` 15 s en Fastify; `statement_timeout` 5 s y 3 s de espera por una conexión en el pool (R4); `keepAliveTimeout` 65 s, más que los 60 s del `keepalive` de nginx, así nginx nunca reusa una conexión que Node ya cerró. El client corta cada pedido a los 15 s con `AbortSignal.timeout` y muestra el texto de FR-018.
  - **Sobrecarga**: `@fastify/under-pressure` responde `503` con `Retry-After` si la demora del event loop pasa de 1 s o si su uso pasa de 98 %. Si el pool no da una conexión en 3 s, el pedido también falla rápido con `503`, en lugar de quedar esperando. El client muestra el texto de FR-018, como pide FR-023 cuando Guantera no responde. Así, un pico se descarta rápido y la máquina no se queda sin memoria.
  - **Apagado**: con `SIGTERM`, `app.close()` deja de aceptar pedidos (responde 503 mientras cierra), espera los que están en curso y después cierra el pool.
  - **Escala**: el server no guarda estado en memoria. Las sesiones, los bloqueos y los límites están en la base, y la migración y la limpieza usan locks. Se publica **una** instancia, que alcanza con mucho margen. Si algún día hiciera falta, se agregan réplicas detrás del mismo nginx sin cambiar código.
- **Motivo**: RN8 pide menos de 1 s por acción con 1.000 dueños. Con estas medidas, cada acción toma unos milisegundos de base de datos, salvo el inicio de sesión, que suma unos 30 ms de argon2. El dueño pidió que la concurrencia "no rompa el server": los límites, los tiempos máximos y el descarte de carga hacen que un pico dé respuestas rápidas y recuperables, en lugar de una caída.
- **Alternativas**:
  - Cluster de Node o varias réplicas desde el arranque: no hace falta para 33 acciones por segundo (principio 1).
  - Límite de pedidos por IP: la spec no lo pide, bloquearía la prueba de carga, y RN3 y RN12 ya protegen las rutas de cuentas.
  - Caché de `GET /api/me` (Redis o en memoria): la consulta ya tarda milisegundos, y con caché habría que invalidar en cada cambio (RN7).

## R21. Prueba de 1.000 dueños (CA17, SC-004)

- **Decisión**: un script de k6 (`server/load/load-test.js`) y un sembrado (`server/load/seed.ts`).
  - **Sembrado**: crea 1.000 cuentas confirmadas, `carga-0000@guantera.test` a `carga-0999@guantera.test`, todas con la misma contraseña. El hash se calcula una sola vez. Cada cuenta tiene una patente única (`AA 000 AA` a `AA 999 AA`). La mitad tiene 1 service y la otra mitad 100. Son **tres sentencias** `INSERT … SELECT … FROM generate_series(…)` (cuentas, vehículos y services), sin bucles.
  - **Escenario**: 1.000 usuarios virtuales durante 10 minutos. Cada uno repite iniciar sesión, ver la lista, cargar un service, editarlo, eliminarlo y descargar la libreta (otro `GET /api/me`), con 30 s entre una acción y la siguiente: unas 33 acciones por segundo. Cada pedido lleva la etiqueta de su acción. Para no empezar con 1.000 inicios de sesión juntos, cada usuario virtual espera al azar entre 0 y 180 s antes de su primera acción. Así los inicios de sesión se reparten en el ciclo de 3 minutos, unos 5,6 por segundo.
  - **Aislamiento**: un `check` de cada respuesta comprueba que el email y la patente sean los de ese usuario virtual, y que cada service devuelto pertenezca al vehículo de su cuenta.
  - **Umbrales**: `http_req_duration{action:…}` con `p(95)<1000` para iniciar sesión, la lista, cargar, editar y eliminar; `p(95)<3000` para la libreta; `http_req_failed` igual a 0; `checks` igual a 1. Si alguno no se cumple, k6 termina con error. El reporte es la evidencia de SC-004.
  - **Dónde corre**: en una máquina de la misma red que el server, contra la URL HTTPS del entorno de prueba, armado igual que producción con `prod.docker-compose.yml`. Así no cuenta la red del dueño (RN8) y la cookie `Secure` funciona.
- **Motivo**: k6 corre miles de usuarios virtuales con pocos recursos, tiene un cookie jar por usuario virtual (cada uno con su sesión), etiquetas por acción y umbrales que deciden si la prueba pasa. El script es JavaScript, así que lo revisa la misma regla de ESLint sin comentarios.
- **Alternativas**:
  - Artillery: carga más pesada por usuario virtual.
  - autocannon: no maneja escenarios con sesión.
  - JMeter: XML y una interfaz gráfica.

## R22. Disponibilidad y control externo (FR-023, SC-010)

- **Decisión**:
  - **Salud**: `GET /api/health` corre `SELECT 1` y responde `200 {"status":"ok"}`, o `503` si la base no responde.
  - **Healthchecks del compose**: el de `db` usa `pg_isready`; el de `server` llama a `/api/health`; el de `client` usa su `wget` de v1. `server` arranca después de que `db` esté sano, y `client` después de `server`. `restart: always`.
  - **Control externo**: Uptime Kuma, en **otro** servidor del dueño (si está en el mismo, no ve las caídas de la máquina). Prueba `https://<dominio>/api/health` cada 60 s y muestra el porcentaje por mes.
- **Motivo**: SC-010 pide un control externo cada minuto. Probar `/api/health` a través del proxy y de nginx comprueba toda la cadena: TLS, nginx, server y base. 99,5 % deja unas 3,6 horas por mes. Un deploy con `docker compose up -d --build` corta unos segundos.
- **Alternativas**: UptimeRobot, Better Stack u otros servicios externos. El dueño eligió todo en sus servidores.

## R23. Client: qué cambia sobre v1

- **Decisión**: se mantienen el stack, las capas, los helpers, los componentes, las páginas de v1 y la libreta. Cambia lo siguiente:

  | Parte                         | Cambio                                                                                                                                                                                                                                                                                                        |
  | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | Datos                         | Se borra `storageService.ts` con el evento `storage`, y CL10 no lee la clave `guantera`. `GuanteraProvider` guarda `{ status, email, vehicle }` y sus acciones pasan a ser `async`: llaman a la API y devuelven un resultado tipado (`ok`, `network`, `sessionClosed`, `vehicleNotFound`, `serviceNotFound`…) |
  | Servicios                     | `apiService.ts` (el único `fetch`: JSON, `credentials: "same-origin"`, 15 s de tiempo máximo y errores tipados), `accountService.ts` (cuenta y sesión) y `vehicleService.ts` (vehículo y services). Siguen siendo objetos PascalCase exportados por defecto                                                   |
  | Estado después de cada cambio | Se actualiza con lo que devolvió el server, sin pedir todo de nuevo (más rápido, FR-007 de v1). Un cambio hecho en otro dispositivo se ve al actualizar la pantalla o al volver a abrir Guantera (FR-014)                                                                                                     |
  | Rutas                         | Nuevas pantallas y guardas de sesión ([contracts/ui.md](./contracts/ui.md#rutas)). La pantalla "No encontramos lo que buscás." reemplaza a la redirección de v1 cuando el service no existe (FR-016)                                                                                                          |
  | Botones                       | `Action` suma `pending` y `pendingLabel`. Mientras espera, muestra el texto de espera, tiene `aria-disabled="true"`, ignora los toques y anuncia el texto en una región `aria-live` (FR-025)                                                                                                                  |
  | Componentes nuevos            | `PasswordField` (Mostrar / Ocultar, con `autocomplete` `current-password` o `new-password`, FR-009) y `SessionBar` ("Entraste como [email]", Cerrar sesión y Eliminar cuenta, FR-012)                                                                                                                         |
  | Helpers nuevos                | `validateEmail`, `validatePassword` (grafemas, R10) y `createRequestId` (R8)                                                                                                                                                                                                                                  |
  | Textos                        | Se agregan los de la spec v2 y se sacan `storageNotice` y `storageError` ([contracts/ui.md](./contracts/ui.md#textos))                                                                                                                                                                                        |

- **Motivo**: el dueño pidió mantener el stack. Con un solo Provider para la sesión y los datos, cerrar la sesión limpia todo de una vez. Así, Atrás no puede mostrar nada (FR-004).
- **Alternativas**: TanStack Query o SWR para el estado del server. Es otra dependencia, y la app tiene una sola consulta de lectura.

## R24. Client: la libreta con datos del server y pdf-lib bajo demanda (RN7, SC-003)

- **Decisión**:
  - **Datos frescos**: al tocar Descargar libreta, el client pide `GET /api/me` y arma la libreta con esa respuesta. Usa el mismo `buildLogbookContent` y el mismo `LogbookPdfService` de v1, sin cambios en el PDF. No actualiza la lista con esa respuesta: el escenario 3 de la User Story 2 pide que lo cargado en otro dispositivo no aparezca solo en la lista.
  - **pdf-lib bajo demanda**: `LogbookPdfService` se carga con `import()`, así pdf-lib queda en un chunk aparte. La pantalla principal lo precarga cuando el navegador está libre (`requestIdleCallback`, con un `setTimeout` de respaldo). Esto reemplaza la importación estática de R6 de v1.
  - **Errores**:
    - sin conexión, o si el chunk no carga → `downloadError` (CL33);
    - sesión cerrada → FR-010;
    - el vehículo ya no existe o cambió su `id` → "Este vehículo fue eliminado desde otro dispositivo." y se pide la patente, como el resto de los casos de RN7.
- **Motivo**:
  - RN7 pide la libreta con lo guardado al descargarla.
  - SC-003 pide la lista en menos de 1 s en 4G. Sacar pdf-lib del bundle inicial baja unos 180 KB con gzip de lo que el celular baja y analiza antes de mostrar la lista.
  - R6 de v1 eligió la importación estática para no fallar sin red al descargar. En v2, descargar ya necesita la red, y CL33 tiene su texto.
  - Con la precarga, la descarga no espera ese chunk.
- **Alternativas**:
  - Armar el PDF en el server: el dueño pidió que siga en el client.
  - Dejar la importación estática: el bundle inicial es más pesado y frena la lista.

## R25. Client: errores de red, sesión cerrada y conflictos

- **Decisión**: `apiService` convierte cada respuesta en un resultado. Las páginas reaccionan así:

  | Resultado                                   | Qué hace la app                                                                                                                                  |
  | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
  | Sin conexión, tiempo máximo, `503` o `5xx`  | Al guardar, `saveError` (FR-018) y lo escrito queda. Al cargar la lista, `loadError` con Reintentar (CL27). Al descargar, `downloadError` (CL33) |
  | `401 sessionClosed`                         | Limpia el estado y va a Iniciá sesión con `sessionClosed`, también a mitad de un formulario (CL21)                                               |
  | `401 noSession`                             | Va a Iniciá sesión sin mensaje                                                                                                                   |
  | `404 serviceNotFound` al guardar            | `serviceDeletedElsewhere`, saca el service del estado y vuelve a la lista (CL5)                                                                  |
  | `404 vehicleNotFound`                       | `vehicleDeletedElsewhere`, deja el vehículo en `null` y muestra la pantalla de la patente con el mensaje                                         |
  | `404` en la edición, sin datos en el estado | Pantalla `notFound` con Ir al inicio (CL7)                                                                                                       |
  - **Cerrar sesión sin conexión**: muestra `saveError` y la sesión sigue. Si el client borrara solo su estado, la cookie seguiría viva y Guantera volvería a entrar sola al abrirse (FR-004). FR-023 pide los textos de FR-018 cuando Guantera no responde.
  - **Mensajes al cambiar de pantalla**: viajan en `location.state` y se leen en un `role="alert"` (o `role="status"` para los de éxito, como "Listo. Ya podés entrar con tu contraseña nueva."). `navigate(..., { replace: true })` evita que Atrás los repita.

- **Motivo**: cada código del server corresponde a un texto exacto de la spec, y nunca se muestra un error técnico.
- **Alternativas**: un ErrorBoundary genérico, que la spec no tiene cómo escribir (R3 de v1).

## R26. Pruebas

- **Decisión**:

  | Paquete | Qué                           | Cómo                                                                                                                                                                                                                                                                                                                                                         |
  | ------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
  | server  | Helpers                       | Tablas de casos con los ejemplos de RN1–RN13 y de la validación de R19                                                                                                                                                                                                                                                                                       |
  | server  | DAOs y rutas                  | Contra PostgreSQL real, con `server/test.docker-compose.yml`: un contenedor en el puerto 5433 con `tmpfs`, que se levanta en `globalSetup` y aplica las migraciones, como en la skill de tests del dueño. Antes de cada test, un solo `TRUNCATE … RESTART IDENTITY CASCADE`. Las rutas se prueban con `app.inject()`, el equivalente de Supertest en Fastify |
  | server  | Tiempo                        | Los vencimientos (RN3, RN4, RN5, RN10 y RN12) se prueban moviendo las fechas guardadas, por ejemplo `UPDATE … SET link_expires_at = now() - interval '1 minute'`, porque `now()` es de PostgreSQL                                                                                                                                                            |
  | server  | Concurrencia (RN7, RN3, RN12) | Pedidos en paralelo con `Promise.all` contra la base real: 2 altas a la vez, 10 intentos de contraseña a la vez (solo 5 se verifican), 3 envíos a la vez para el mismo email (solo 1 pasa)                                                                                                                                                                   |
  | server  | Consultas por endpoint        | Espía de `Db.query` en los tests de rutas (R6)                                                                                                                                                                                                                                                                                                               |
  | server  | Emails                        | `MailService` mockeado. Se comprueban el destinatario, el asunto, el texto exacto y el enlace                                                                                                                                                                                                                                                                |
  | client  | Todo lo de v1                 | Se adapta. Los services de red se mockean con `jest.mock` (sin MSW, como en v1). Se borran los tests de `storageService` y del evento `storage`                                                                                                                                                                                                              |
  | client  | Pantallas nuevas              | Los flujos de las 6 historias con user-event, y jest-axe                                                                                                                                                                                                                                                                                                     |
  | los dos | Cobertura                     | 70 % o más, como en v1                                                                                                                                                                                                                                                                                                                                       |

  Lo que no se puede probar con Jest va en [quickstart.md](./quickstart.md): la carga, los emails reales, el celular, los lectores de pantalla, la restauración y la disponibilidad.

- **Motivo**: las reglas de concurrencia y de límites solo se pueden probar en serio contra una base real, porque dependen de los bloqueos de PostgreSQL. Así se prueban sin simulaciones.
- **Alternativas**:
  - pg-mem o mocks del `Pool`: no reproducen los bloqueos ni `ON CONFLICT … WHERE`.
  - Testcontainers: otra dependencia, cuando el dueño ya usa compose.

## R27. Principio 6 en el server: sin comentarios ni secretos

- **Decisión**:
  - **JS y TS**: la misma regla local `no-comments` de ESLint del client, más `no-await-in-loop` y la regla de DAOs en bucles (R6). Revisa `server/src`, `server/__tests__`, `server/load` y los archivos de configuración.
  - **Paso de grep en CI**, ampliado:
    - `--` y `/*` en `server/migrations/*.sql` y en `server/load/*.sql`;
    - líneas que empiezan con `#` en `server/scripts/*.sh`, que se corren con `sh` y no llevan shebang;
    - en los Dockerfiles, compose, `nginx.conf`, YAML y `.env.example` de las dos carpetas y de la raíz.
  - **Secretos**: `DATABASE_URL`, `SMTP_PASSWORD`, `EMAIL_KEY_SECRET` y `POSTGRES_PASSWORD` se leen solo de variables de entorno, desde un `.env` en el servidor, ignorado por Git. Se versiona `.env.example` con los nombres y sin valores. `env.config.ts` valida al arrancar que estén todas las obligatorias y que `EMAIL_KEY_SECRET` tenga 32 bytes o más. Si falta alguna, el server no arranca.
- **Motivo**: el principio 6 se comprueba sin depender de la memoria de quien revisa (R20 de v1).
- **Alternativas**: un gestor de secretos (Vault, Docker secrets). Para un servidor propio con compose alcanza con el `.env` fuera de Git.

## R28. Verificaciones manuales que vienen de v1

- **Decisión**: T096, T098, T099 y T100 de [tasks.md de v1](../001-libreta-services/tasks.md) se hacen sobre v2, con los escenarios de [quickstart.md](./quickstart.md#verificaciones-que-vienen-de-v1). T097 (ningún pedido de red, FR-015 de v1) se reemplaza por la verificación de FR-019, que comprueba en el panel Red que solo hay pedidos al origen de Guantera. SC-002 de v1 (10 s) se reemplaza por SC-003 (3 s).
- **Motivo**: lo pide la spec (Assumptions y "Cambios sobre v1").
- **Alternativas**: ninguna.
