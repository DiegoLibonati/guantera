# Guantera

App web para que el dueño de un vehículo registre los services por patente en su cuenta, los vea desde cualquier dispositivo y los descargue como libreta en PDF.

## Stack y decisiones vigentes

- [002] Dos paquetes independientes, `client/` y `server/`, cada uno con su `package.json`; los `npm` se corren adentro. En la raíz: compose, `.env.example`, CI y Husky.
- [001] Client: SPA con React 19, TypeScript 5.9 strict, Vite 7, React Router 7 (`HashRouter`) y Context para el estado. Node 22.
- [002] Server: Fastify 5 + TypeBox, TypeScript strict con ESM, Node 24. PostgreSQL 18 con `pg` y SQL a mano, sin ORM. Migraciones `.sql` en `server/migrations/` con runner propio, aplicadas al arrancar.
- [001] Libreta: pdf-lib en el dispositivo con Helvetica estándar, así que solo entran caracteres WinAnsi (RN4 de 001). Portada + una hoja por service; la letra se achica hasta que entra. Desde [002] se carga con `import()` al descargar. Contrato: `specs/001-libreta-services/contracts/libreta-pdf.md`.
- [002] Sin N+1: cada endpoint hace una cantidad fija de sentencias (1–3), ninguna en un bucle. Lo controlan ESLint (`no-await-in-loop` + regla de DAOs), tests que cuentan consultas y `nplus1`.
- [002] Cada regla de concurrencia es una sola sentencia SQL atómica. El alta de services es idempotente con `requestId`.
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
- Services y DAOs: objeto PascalCase con `export default`. Helper con varias funciones: un solo objeto con el nombre del archivo. `constants/` solo datos. Tipos exportados solo en `src/types/`.
- CSS en `rem` (raíz de 16 px), controles de 2,75 rem o más, WCAG 2.2 AA.
- Tests con Jest en `__tests__/`, espejo de `src/`. Cada bug lleva un test que falla antes de la corrección.
- Git: el dueño hace todos los commits y pushes. Nunca commitear ni pushear.

## Spec-kit

- Al ejecutar `/speckit-plan`, SIEMPRE incluir en `plan.md`, como último paso de la fase final, un paso de mantenimiento (y `/speckit-tasks` lo copia como última tarea): "Actualizar CLAUDE.md con las decisiones de diseño y convenciones nuevas de esta feature, una línea por decisión, con referencia a la spec (p. ej. '[003] …')". No agregar entradas por agregar: solo información transversal y relevante para futuras features.
- Mapa de specs: en ese mismo paso, y cada vez que una spec cambie de estado (creada, aprobada, cerrada, reabierta), actualizar `specs/README.md`: la fila de la spec (número, nombre, qué aporta, estado, rama); si sustituye o modifica algo de una spec anterior, la nota `NNN -> MMM` en "Notas de relación entre specs" y el cambio en el estado de LAS DOS; y el fuera de alcance acumulado.

Las reglas de producto viven en .specify/memory/constitution.md y el estado del producto en specs/README.md
