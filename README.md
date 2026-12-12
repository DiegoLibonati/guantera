# Guantera

Guantera es una herramienta web para llevar el registro de los services de tu vehículo y descargarlo como una libreta en PDF. Desde v2, cada dueño tiene una cuenta con email y contraseña, y ve los mismos datos desde cualquier dispositivo. Desde v3, una cuenta tiene hasta 20 vehículos, cada uno con sus services y su libreta.

## Estructura

| Carpeta   | Qué tiene                                                                                                              |
| --------- | ---------------------------------------------------------------------------------------------------------------------- |
| `client/` | La SPA: React 19, Vite 7, React Router 7 y pdf-lib. Arma la libreta en el dispositivo. Node.js 22                      |
| `server/` | La API: Fastify 5 sobre Node.js 24, en TypeScript, con PostgreSQL 18 (`pg` y SQL escrito a mano) y emails por SMTP      |
| `specs/`  | Specs, planes y tareas de cada versión                                                                                 |

En la raíz están los dos compose que levantan todo (`dev.docker-compose.yml` y `prod.docker-compose.yml`), `.env.example`, el CI y Husky. Cada carpeta tiene su propio `package.json`: los comandos `npm` se corren adentro de `client/` o de `server/`.

## Desarrollo

1. Copiá las variables y completalas:

   ```bash
   cp .env.example .env
   ```

   Valores de desarrollo:

   | Variable            | Valor                                                    |
   | ------------------- | -------------------------------------------------------- |
   | `DATABASE_URL`      | `postgres://guantera:guantera@db:5432/guantera`          |
   | `APP_URL`           | `http://localhost:3000`                                  |
   | `EMAIL_KEY_SECRET`  | 32 bytes aleatorios en base64: `openssl rand -base64 32` |
   | `SMTP_HOST`         | `mailpit`                                                |
   | `MAIL_FROM`         | `Guantera <no-responder@guantera.local>`                 |
   | `POSTGRES_USER`     | `guantera`                                               |
   | `POSTGRES_PASSWORD` | una contraseña cualquiera, la misma de `DATABASE_URL`    |
   | `POSTGRES_DB`       | `guantera`                                               |

   El compose de desarrollo ya fija `NODE_ENV`, `COOKIE_SECURE=false`, `TRUST_PROXY_HOPS=1`, el SMTP de Mailpit y `BACKUP_ENABLED=false`. Las demás variables pueden quedar vacías.

2. Levantá todo:

   ```bash
   docker compose -f dev.docker-compose.yml up --build
   ```

   - Guantera queda en `http://localhost:3000`.
   - Los emails de confirmación y de recuperación llegan a Mailpit, en `http://localhost:8025`.
   - El server aplica las migraciones al arrancar.

3. **Desde el celular**: poné `APP_URL=http://<IP-de-la-PC>:3000` en `.env`, reiniciá el compose y entrá por esa misma dirección también desde la computadora. El server rechaza las escrituras cuyo `Origin` no sea `APP_URL`.

## Tests

```bash
cd client
npm test
```

```bash
cd server
npm test
```

Los tests del server levantan su propio PostgreSQL con Docker (`server/test.docker-compose.yml`, en el puerto 5433) y lo bajan al terminar, así que Docker tiene que estar corriendo. `npm run test:coverage` exige 70 % o más en los dos paquetes. Antes de commitear, Husky corre `lint-staged` en cada carpeta.

## Producción

### Publicar una versión

1. En el servidor: `git pull` y revisar que `.env` tenga todas las variables de `.env.example`, con valores de producción: `COOKIE_SECURE=true` (o vacía), `TRUST_PROXY_HOPS=2` (o vacía), el SMTP real con `SMTP_USER` y `SMTP_PASSWORD`, `APP_URL` con el dominio en HTTPS y `BACKUP_ENABLED=true`.
2. `docker compose -f prod.docker-compose.yml up -d --build`.
3. Si hay migraciones nuevas, el server las aplica al arrancar. Si alguna falla, el server no arranca y el healthcheck falla.
4. Comprobar `https://<dominio>/api/health`, que responde `{"status":"ok"}`.

El HTTPS lo pone el proxy inverso del servidor, delante de `client:3000`, y tiene que redirigir `http://` a `https://`.

Ese proxy no tiene que anotar los cuerpos de los pedidos en su registro: `POST /api/vehicles/:vehicleId/services/search` lleva en el cuerpo lo que el dueño escribe para buscar, y eso no puede quedar guardado en ningún registro. El nginx del client anota el método y la ruta, nunca el cuerpo.

### Copias de seguridad

- Con `BACKUP_ENABLED=true`, el contenedor `backup` hace una copia al arrancar y después una cada 24 horas, y borra las que tienen más de 30 días.
- `BACKUP_HOST_DIR` es el directorio del host donde quedan las copias y los tombstones de las cuentas eliminadas. Tiene que estar en **otro disco u otro servidor** (por ejemplo, por NFS o SSHFS) y tiene que poder escribirlo el usuario 1000, que es el usuario de los contenedores `server` y `backup`:

  ```bash
  sudo chown 1000:1000 /ruta/de/las/copias
  ```

### Restaurar una copia

```bash
docker compose -f prod.docker-compose.yml stop server backup
docker compose -f prod.docker-compose.yml run --rm backup sh /scripts/restore.sh /backups/guantera-AAAAMMDDTHHMMSSZ.dump
docker compose -f prod.docker-compose.yml start server backup
```

El script restaura la copia y después borra, en una sola sentencia, todas las cuentas eliminadas desde entonces. `psql` informa cuántas borró (`DELETE n`). Un archivo `.dump.partial` nunca se restaura.

### Registro de actividad

Lo ve solo quien administra Guantera, desde el servidor:

```bash
docker compose -f prod.docker-compose.yml exec db psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
  -c "SELECT at, event, email, new_email, ip FROM activity_log WHERE email = 'ana@mail.com' ORDER BY at DESC LIMIT 50"
```

Desde v6 se registran también `email_change_requested` (cambio de email pedido), `email_changed` (email cambiado) y `password_changed` (contraseña cambiada). La columna `new_email` tiene el email pedido, y solo la llevan "cambio de email pedido" y "email cambiado"; en los otros eventos está vacía. Para ver todo lo de una cuenta que cambió de email, buscá también `new_email = 'ana@mail.com'`.

Las entradas se borran solas a los 30 días.

### Control de disponibilidad

En Uptime Kuma, en otro servidor: un monitor HTTP de `https://<dominio>/api/health` cada 60 segundos, que se considera caído si no recibe `200` en 10 segundos. El porcentaje de cada mes tiene que ser 99,5 % o más.

### Prueba de carga

En el entorno de prueba, armado igual que producción:

El server de la prueba tiene que mandar los emails a un SMTP de prueba, como Mailpit, y nunca a casillas reales: cada dueño pide un cambio de email en cada vuelta, a `cambio-NNNN@guantera.test`.

1. Crear las 1.000 cuentas de prueba, desde `server/` y con las variables de entorno de esa base:

   ```bash
   LOAD_PASSWORD=<contraseña> npm run load:seed
   ```

   Primero borra las cuentas `carga-*` que hayan quedado de otra corrida, así se puede volver a correr. Después crea las cuentas con el perfil de v5: la mitad tiene 1 vehículo con 1 service, y la otra mitad, 20 vehículos, 19 con 100 services y uno con 1.000, en total 1.450.500 services.

2. Correr k6 desde una máquina de la misma red:

   ```bash
   docker run --rm -i -e BASE_URL=https://<dominio> -e LOAD_PASSWORD=<contraseña> grafana/k6 run - < server/load/load-test.js
   ```

   Son 1.000 dueños durante 10 minutos, con 30 segundos entre acciones. Al final de cada vuelta, cada dueño entra a "Mi perfil" (`profile`), pide un cambio de email (`emailChange`) y cambia la contraseña (`passwordChange`). Por eso usa dos contraseñas, `LOAD_PASSWORD` y la misma con `-2` al final, que se alternan en cada vuelta. Si la prueba se corta a mitad de una vuelta, alguna cuenta puede quedar con la otra contraseña: antes de volver a correrla, corré otra vez `npm run load:seed`.

   Los umbrales:

   - p95 menor a 1 segundo para iniciar sesión, ver "Mis vehículos" y su página 2 (`listPage`), abrir un vehículo, ver la página 1 del vehículo de 1.000 services (`vehiclePage`), pasar a la página siguiente (`nextPage`), buscar (`search`), filtrar por año (`year`), actualizar el kilometraje (`mileage`), y agregar y eliminar un vehículo;
   - p95 menor a 1 segundo para cargar, editar y eliminar un service, tanto el pedido solo como el pedido más la página al día que se pide después (`write_with_page`);
   - p95 menor a 1 segundo para ver "Mi perfil" (`profile`), pedir el cambio de email (`emailChange`) y cambiar la contraseña (`passwordChange`);
   - p95 menor a 3 segundos para la libreta;
   - ningún pedido fallido y todos los chequeos bien, incluido que nadie reciba datos de otra cuenta, que ninguna página traiga services de otro vehículo y que "Mi perfil" traiga el email del dueño.

   Si algún umbral no se cumple, k6 termina con error. Guardá el resumen como evidencia.

3. Borrar las cuentas de prueba:

   ```bash
   docker compose -f prod.docker-compose.yml exec db psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
     -c "DELETE FROM accounts WHERE email LIKE 'carga-%@guantera.test'"
   ```

## Licencia

[MIT](./LICENSE)

Guantera incluye recursos de terceros, cada uno con su licencia: las tipografías Inter y Barlow Semi Condensed, con la SIL Open Font License 1.1 ([`client/src/assets/fonts/`](./client/src/assets/fonts/)), y los íconos de [Lucide](https://lucide.dev), con la licencia ISC y la MIT de Feather, de la que salen algunos de sus íconos ([`client/src/assets/icons/LICENSE-Lucide.txt`](./client/src/assets/icons/LICENSE-Lucide.txt)).
