# Contrato: operación (configuración, publicación, copias y registro)

**Implementa**: FR-019, FR-020, FR-023, FR-024 · RN11, RN13 · SC-006, SC-010, SC-011 · **Decisiones**: [research R14–R18, R20–R22, R27](../research.md)

## Variables de entorno

Se leen del archivo `.env` de la raíz del repo en el servidor, que está ignorado por Git. `.env.example` se versiona con los mismos nombres y sin valores. `server/src/configs/env.config.ts` valida todo al arrancar: si falta una variable obligatoria o tiene un valor inválido, el server no arranca y dice cuál es.

| Variable                                            | Obligatoria              | Por defecto  | Uso                                                                                                                                                                |
| --------------------------------------------------- | ------------------------ | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `NODE_ENV`                                          | No                       | `production` | `development` en el compose de desarrollo                                                                                                                          |
| `PORT`                                              | No                       | `4000`       | Puerto del server dentro de la red de Docker                                                                                                                       |
| `DATABASE_URL`                                      | Sí                       | —            | `postgres://usuario:clave@db:5432/guantera`                                                                                                                        |
| `DB_POOL_MAX`                                       | No                       | `10`         | Conexiones máximas del pool (research R4)                                                                                                                          |
| `APP_URL`                                           | Sí                       | —            | Origen público, por ejemplo `https://guantera.tu-dominio`. Arma los enlaces de los emails y es el `Origin` permitido                                               |
| `COOKIE_SECURE`                                     | No                       | `true`       | `false` solo en desarrollo: la cookie pasa a llamarse `guantera` y va sin `Secure` (research R9)                                                                   |
| `TRUST_PROXY_HOPS`                                  | No                       | `2`          | Proxies delante del server: el proxy inverso con TLS y el nginx del client (research R15)                                                                          |
| `EMAIL_KEY_SECRET`                                  | Sí                       | —            | 32 bytes aleatorios o más, en base64. Es la clave del HMAC de `login_guards` y `email_sends` (research R11)                                                        |
| `SMTP_HOST`                                         | Sí                       | —            | Servidor SMTP (research R14)                                                                                                                                       |
| `SMTP_PORT`                                         | No                       | `587`        |                                                                                                                                                                    |
| `SMTP_SECURE`                                       | No                       | `false`      | `true` para TLS directo (puerto 465). Con `false` y `NODE_ENV=production` se exige STARTTLS. En desarrollo no, porque Mailpit no lo ofrece                         |
| `SMTP_USER`                                         | No                       | —            |                                                                                                                                                                    |
| `SMTP_PASSWORD`                                     | No                       | —            |                                                                                                                                                                    |
| `MAIL_FROM`                                         | Sí                       | —            | `Guantera <no-responder@tu-dominio>`                                                                                                                               |
| `BACKUP_ENABLED`                                    | No                       | `false`      | `true` activa las copias del contenedor `backup` y los tombstones del server. **En producción tiene que valer `true`** (RN11, research R17)                        |
| `BACKUP_DIR`                                        | No                       | `/backups`   | Dentro de los contenedores `server` y `backup`                                                                                                                     |
| `BACKUP_HOST_DIR`                                   | Si `BACKUP_ENABLED=true` | —            | Directorio del host montado en `BACKUP_DIR`. Tiene que estar en otro disco o en otro servidor (NFS o SSHFS), y tiene que poder escribirlo el usuario 1000 (`node`) |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | Sí                       | —            | Los usa la imagen de PostgreSQL al crear la base                                                                                                                   |

El client no tiene variables de entorno en tiempo de ejecución. `API_PROXY_TARGET` la lee solo `client/vite.config.ts`, en desarrollo, para el proxy de `/api` (por defecto, `http://localhost:4000`).

## Servicios

### Producción (`prod.docker-compose.yml`, en la raíz)

| Servicio | Imagen                                   | Expone             | Depende de    | Healthcheck                                  |
| -------- | ---------------------------------------- | ------------------ | ------------- | -------------------------------------------- |
| `db`     | `postgres:18-alpine`                     | Nada (red interna) | —             | `pg_isready`                                 |
| `server` | `server/Dockerfile.production`           | Nada (red interna) | `db` sano     | `wget -qO- http://127.0.0.1:4000/api/health` |
| `client` | `client/Dockerfile.production` (nginx)   | `3000:8080`        | `server` sano | `wget -qO- http://127.0.0.1:8080` (v1)       |
| `backup` | `postgres:18-alpine` + `server/scripts/` | Nada               | `db` sano     | —                                            |

- **`db`**: volumen con nombre `guantera-db`, montado en `/var/lib/postgresql`, que es la ruta de la imagen de PostgreSQL 18. `restart: always`.
- **`server`**: dos etapas. `node:24-alpine` hace `npm ci` y `npm run build` (esbuild genera `dist/server.js`). Después, `node:24-alpine` con `npm ci --omit=dev`, `dist/` y `migrations/`, corriendo como el usuario `node`. Al arrancar, migra y después escucha (research R5). Monta `BACKUP_HOST_DIR` en `BACKUP_DIR`, solo para los tombstones. `restart: always`.
- **`client`**: la imagen de v1, con `nginx.conf` cambiado como se ve en [nginx](#nginx). `restart: always`.
- **`backup`**: corre `sh /scripts/backup.sh` como el usuario `1000:1000`, el mismo `node` del server, así los dos pueden escribir en `BACKUP_DIR/tombstones/`. Monta `server/scripts/` en `/scripts`, solo lectura, y `BACKUP_HOST_DIR` en `BACKUP_DIR`. `restart: on-failure`: con `BACKUP_ENABLED` distinto de `true`, termina con código 0 y queda apagado.
- El HTTPS lo pone el proxy inverso del servidor del dueño, delante de `client:3000` (R17 de v1). Ese proxy redirige `http://` a `https://`.

### Desarrollo (`dev.docker-compose.yml`, en la raíz)

| Servicio  | Qué corre                                                                         | Puertos        |
| --------- | --------------------------------------------------------------------------------- | -------------- |
| `db`      | `postgres:18-alpine`, volumen `guantera-db-dev`                                   | `5432`         |
| `mailpit` | `axllent/mailpit`: atrapa los emails                                              | `1025`, `8025` |
| `server`  | `server/Dockerfile.development`: `tsx watch src/server.ts`, con el código montado | `4000`         |
| `client`  | `client/Dockerfile.development`: Vite con `API_PROXY_TARGET=http://server:4000`   | `3000`         |

En desarrollo: `NODE_ENV=development`, `COOKIE_SECURE=false`, `APP_URL=http://localhost:3000`, `TRUST_PROXY_HOPS=1` (solo está el proxy de Vite), `SMTP_HOST=mailpit`, `SMTP_PORT=1025` y `BACKUP_ENABLED=false`. Para probar desde el celular, `APP_URL` pasa a ser `http://<IP-de-la-PC>:3000`, y la computadora también entra por esa dirección: el server rechaza las escrituras cuyo `Origin` no sea `APP_URL`.

### Tests (`server/test.docker-compose.yml`)

`postgres:18-alpine` en el puerto `5433`, con `tmpfs` en el directorio de datos. Lo levanta y lo baja el `globalSetup` de Jest (research R26).

## nginx

Cambios en `client/nginx.conf` sobre v1:

- **`upstream guantera_server`**: `server server:4000;` y `keepalive 32;`.
- **`location /api/`**: `proxy_pass http://guantera_server;`, `proxy_http_version 1.1;`, `proxy_set_header Connection "";`, `proxy_set_header Host $host;`, `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;`, `proxy_set_header X-Forwarded-Proto $http_x_forwarded_proto;`, `client_max_body_size 16k;`, `proxy_read_timeout 15s;`, y los mismos `add_header` de seguridad de las otras `location`, más `Cache-Control "no-store"`.
- **CSP**: `connect-src 'self'` en lugar de `'none'`, en todas las `location`.
- **HSTS**: `Strict-Transport-Security "max-age=31536000"` en todas las `location`.
- **`gzip_types`**: ya incluye `application/json`.
- **Log**: `log_format guantera '$time_iso8601 "$request_method $uri" $status $body_bytes_sent $request_time';` y `access_log /dev/stdout guantera;`, sin IP ni parámetros (research R15).

## Publicar una versión

1. En el servidor: `git pull` y revisar que `.env` tenga todas las variables de `.env.example`.
2. `docker compose -f prod.docker-compose.yml up -d --build`.
3. Si hay migraciones nuevas, el server las aplica al arrancar. Si alguna falla, el server no arranca, el healthcheck falla y el contenedor anterior ya se bajó: hay que corregir y volver a publicar. Una migración siempre se prueba antes en desarrollo y en CI.
4. Comprobar `https://<dominio>/api/health`.

El corte es de unos segundos, dentro de las 3,6 horas por mes que permite FR-023.

## Copias de seguridad

Solo con `BACKUP_ENABLED=true` (research R17).

| Qué            | Dónde                                                       | Cuándo                                    | Hasta cuándo                                        |
| -------------- | ----------------------------------------------------------- | ----------------------------------------- | --------------------------------------------------- |
| Copia completa | `BACKUP_DIR/guantera-AAAAMMDDTHHMMSSZ.dump` (`pg_dump -Fc`) | Al arrancar `backup` y cada 24 horas      | Se borra al cumplir 30 días menos 10 minutos (RN11) |
| Tombstone      | `BACKUP_DIR/tombstones/<account_id>`, un archivo vacío      | Al eliminar una cuenta, antes de borrarla | Se borra al cumplir 30 días menos 10 minutos        |

- La copia se escribe como `.dump.partial` y se renombra al terminar. Un `.partial` que quedó nunca se restaura.
- `BACKUP_HOST_DIR` tiene que estar fuera del disco de `guantera-db`. Si la máquina entera se pierde, la copia tiene que estar en otro servidor.

## Restaurar una copia

Para cuando falla la base (CL28, SC-006):

1. `docker compose -f prod.docker-compose.yml stop server backup`.
2. `docker compose -f prod.docker-compose.yml run --rm backup sh /scripts/restore.sh /backups/guantera-<fecha>.dump`. El script:
   1. corre `pg_restore --clean --if-exists --single-transaction --no-owner` de esa copia;
   2. lee los nombres de `BACKUP_DIR/tombstones/` y corre **una** sentencia `DELETE FROM accounts WHERE id = ANY($1::uuid[])` con todos esos ids. La cascada borra sus vehículos, services y sesiones;
   3. informa cuántas cuentas borró.
3. `docker compose -f prod.docker-compose.yml start server backup`.

Resultado: está todo lo guardado hasta la hora de la copia, y ninguna cuenta eliminada vuelve (RN11).

## Registro de actividad

Lo ve solo quien administra Guantera, desde el servidor (RN13):

```bash
docker compose -f prod.docker-compose.yml exec db psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
  -c "SELECT at, event, email, ip FROM activity_log WHERE email = 'ana@mail.com' ORDER BY at DESC LIMIT 50"
```

Comprobación de SC-011:

```sql
SELECT count(*) FILTER (WHERE at < now() - interval '30 days') AS mas_de_30_dias,
       min(at) AS la_mas_vieja
FROM activity_log
```

`mas_de_30_dias` tiene que ser 0. La tabla no tiene columnas para contraseñas, enlaces, patentes ni services ([data-model.md](../data-model.md#activity_log-rn13)).

## Control de disponibilidad

- **Uptime Kuma**, en otro servidor del dueño: monitor HTTP de `https://<dominio>/api/health` cada 60 s. Se considera caído si no recibe `200` en 10 s.
- **SC-010**: el porcentaje de cada mes que muestra Uptime Kuma tiene que ser 99,5 % o más.
