# Quickstart: validar Guantera v3

**Spec**: [spec.md](./spec.md) · **Plan**: [plan.md](./plan.md) · **Contratos**: [api](./contracts/api.md), [ui](./contracts/ui.md) · **Base**: [quickstart de v2](../002-cuentas-sincronizacion/quickstart.md) y [de v1](../001-libreta-services/quickstart.md)

Esta guía comprueba que la feature funciona usando la app, como lo haría el dueño (principio 4). No repite los escenarios de la spec: los nombra por su código (CA, CL, SC, RN). También dice cómo hacer, sobre v3, las verificaciones que quedaron pendientes de 002.

## Requisitos y puesta en marcha

Los mismos de [v2](../002-cuentas-sincronizacion/quickstart.md#requisitos): Node.js 22 para el client y 24 para el server, Docker con Compose, los navegadores, el celular de referencia, un iPhone y una Mac, Mailpit en desarrollo, y para V9–V12 el entorno armado como producción.

```bash
cp .env.example .env
docker compose -f dev.docker-compose.yml up --build
```

Guantera queda en `http://localhost:3000` y los emails en `http://localhost:8025`. La base: `docker compose -f dev.docker-compose.yml exec db psql -U guantera -d guantera`. Al arrancar, el server aplica `0003_varios_vehiculos.sql`.

## Controles automáticos

Los de [v2](../002-cuentas-sincronizacion/quickstart.md#controles-automáticos), con estos cambios:

| Comando                                     | Resultado esperado                                                                                                                                                                                                                                                       |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run test:coverage` en `server/`        | Todo pasa con 70 % o más. Incluye la cantidad de consultas con 0, 1 y 20 vehículos de 100 services, la concurrencia de RN5 (CA14, CL5, CL15, CL16, CL14) con el contador igual a la cantidad de vehículos, y la migración sobre datos de v2 ([research R15](./research.md#r15-pruebas)) |
| `npm run test:coverage` en `client/`        | Todo pasa con 70 % o más, con jest-axe en las pantallas nuevas                                                                                                                                                                                                           |
| `nplus1 scan` sobre `server/` (T159 de 002) | 0 hallazgos N+1. Ver [research R16](./research.md#r16-verificaciones-pendientes-de-002): si en modo `exercise` sigue sin encontrar las rutas de `/api`, se anota la limitación y quedan los tests que cuentan consultas                                                     |
| El resto (lint, type-check, build, compose de producción, paso "Sin comentarios…" de CI) | Igual que en v2. `0003_varios_vehiculos.sql` no tiene comentarios                                                                                                                                                          |

## Datos de prueba

- **Una cuenta**: creala desde Guantera y confirmala con el enlace de Mailpit. En estos ejemplos es `ana@mail.com`.
- **19 vehículos** (para CA11, CL3, CL5, CL10), en una cuenta **sin vehículos**. Una sola sentencia, que también sube el contador:

  ```sql
  WITH a AS (SELECT id FROM accounts WHERE email = 'ana@mail.com'),
  ins AS (
    INSERT INTO vehicles (account_id, plate, request_id)
    SELECT a.id, chr(65 + i) || 'Z ' || lpad(i::text, 3, '0') || ' ZZ', gen_random_uuid()
    FROM a, generate_series(0, 18) AS i
    RETURNING account_id
  )
  UPDATE accounts SET vehicle_count = vehicle_count + (SELECT count(*) FROM ins)
  WHERE id = (SELECT id FROM a);
  ```

  Agregá el vigésimo desde Guantera. Nunca agregues vehículos con un `INSERT` sin subir `vehicle_count`: el máximo se controla con ese contador.

- **100 services en cada vehículo** de la cuenta (para SC-001, SC-003 y CA16):

  ```sql
  INSERT INTO services (vehicle_id, request_id, date, km, work_done, cost_cents)
  SELECT v.id, gen_random_uuid(), date '2018-01-01' + i * 20, 5000 + i * 5000,
         'Cambio de aceite y filtro de aceite' || chr(10) || 'Revisión de frenos y luces',
         CASE WHEN i % 3 = 0 THEN NULL ELSE 8500000 + i * 100 END
  FROM vehicles v JOIN accounts a ON a.id = v.account_id, generate_series(0, 99) AS i
  WHERE a.email = 'ana@mail.com';
  ```

- **1.000 services en un vehículo** (CL11): la misma sentencia con `generate_series(0, 999)`, `date '2018-01-01' + i * 2` y `AND v.plate = 'AB 123 CD'`.
- **Una cuenta de v2** (para V8): antes de pasar a esta rama, con `main` levantado, creá una cuenta, registrá una patente y cargá 3 services.
- **Adelantar la sesión** (CL20): la sentencia de [v2](../002-cuentas-sincronizacion/quickstart.md#datos-de-prueba).

## Escenarios de validación

Cada escenario se hace en el celular y en la computadora (SC-008), salvo que diga otra cosa. "Dos dispositivos" es el celular y la computadora con la misma cuenta. En desarrollo también sirven dos navegadores distintos.

| #   | Qué se comprueba                                                                       | Cómo                                                                                                                                                                                                                                                                                                                                                     | Resultado esperado                                                                                                                                                                                                                                                                                                                                                               |
| --- | -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| V1  | User Story 1 (CA2, CA3, CA9, CA11, RN1, RN2, CL1, CL3, CL10, CL12)                     | Hacé los escenarios 1 a 11. Para los escenarios 7 y 8, cargá los 19 vehículos de Datos de prueba. Para CL10, con 19 en la pantalla, agregá el vigésimo desde el otro dispositivo y después tocá Guardar en el primero, también con una patente repetida                                                                                                 | Los resultados de los escenarios, con los textos exactos. "ab-123-cd" abre AB 123 CD. Con 20, Agregar vehículo no abre la pantalla. En CL10 aparece "Llegaste al máximo de 20 vehículos." al tocar Guardar, también con la patente repetida. Atrás desde el vehículo recién agregado lleva a "Mis vehículos", no al formulario                                               |
| V2  | User Story 2 (CA1, CA4, CA5, CA8, FR-001, FR-006, FR-009, CL8, CL11, CL17, CL20)       | Hacé los escenarios 1 a 10. Para CL8, abrí `#/vehiculos/999999`, `#/vehiculos/abc` y la dirección de un vehículo de otra cuenta (copiala desde otro navegador). Para CL11, cargá 1.000 services. Para CL20, adelantá la sesión con un vehículo abierto. Para CL17, DevTools → Red → "Offline" y entrá a "Mis vehículos"                                | El orden y los textos de RN3, incluido "AB 123 CD · 1.000 services". Actualizar la pantalla de un vehículo lo sigue mostrando. Las tres direcciones de CL8 muestran "No encontramos lo que buscás." con Volver a Mis vehículos y ningún dato. Después de iniciar sesión siempre se ve "Mis vehículos". "Entraste como…" está solo en "Mis vehículos"                         |
| V3  | User Story 3 (CA6, CA7, SC-002, FR-005, FR-014)                                        | Hacé los escenarios 1 a 5. Contá los toques para pasar de un vehículo a otro. Actualizá la pantalla en el formulario de un service y tocá Cancelar                                                                                                                                                                                                         | Dos toques entre vehículos. Cada service queda en su vehículo y las cantidades de "Mis vehículos" coinciden con cada lista (SC-005). Cancelar, después de actualizar, vuelve a la pantalla de ese vehículo, no a "Mis vehículos"                                                                                                                                             |
| V4  | User Story 4 (CA12, FR-012)                                                            | Hacé los escenarios 1 a 3 con dos vehículos con services distintos y abrí cada PDF                                                                                                                                                                                                                                                                       | `guantera-AB123CD.pdf` con 4 hojas y `guantera-A123BCD.pdf` con 3, cada uno con su patente y su cantidad en la portada, y ninguna hoja del otro vehículo. El contenido sigue [libreta-pdf.md de v1](../001-libreta-services/contracts/libreta-pdf.md)                                                                                                                       |
| V5  | User Story 5 (CA10, CA13, FR-007, FR-008, FR-010, CL2, CL7, CL9, CL12)                 | Hacé los escenarios 1 a 10. En el escenario 3, corregí el primero de la lista y actualizá su pantalla. En el 7, abrí también la dirección del vehículo eliminado                                                                                                                                                                                         | Los resultados de los escenarios. El vehículo corregido sigue primero y en la misma dirección. La dirección del vehículo eliminado da "No encontramos lo que buscás.", y el vehículo agregado otra vez tiene otra dirección. La cuenta nueva con el mismo email empieza sin vehículos                                                                                       |
| V6  | User Story 6 (CA14, CA15, CL4–CL6, CL13–CL16, CL21, CL22, SC-006)                      | Con dos dispositivos, hacé los escenarios 1 a 8. Para tocar "al mismo tiempo", dejá los dos formularios listos y tocá Guardar en los dos lo más juntos que puedas (o usá dos pestañas con "Slow 4G"). Para CL16, corregí un vehículo a AB 123 CD en uno mientras agregás AB 123 CD en el otro. Para CL22, abrí dos vehículos en dos pestañas del mismo navegador | Ninguna patente aparece dos veces y ninguna cuenta pasa de 20, también después de actualizar (SC-006). El vehículo eliminado da "Este vehículo fue eliminado desde otro dispositivo." en la acción siguiente y la lista ya no lo tiene. Eliminarlo otra vez no muestra error. La lista no cambia sola. Cada pestaña sigue en su vehículo al actualizar                       |
| V7  | Esperas y sin conexión (FR-015, CL17, CL18, FR-025 de v2)                              | DevTools → Red → "Slow 4G": entrá a "Mis vehículos" y tocá Guardar dos veces seguidas en Agregar vehículo. Después "Offline": agregá un vehículo, entrá a "Mis vehículos" y abrí un vehículo                                                                                                                                                              | "Cargando…" mientras carga la lista y el vehículo. Guardar dice "Guardando…", no responde a otro toque y se agrega un solo vehículo. Sin conexión: "No se pudo guardar…" con la patente escrita, y "No se pudo cargar…" con Reintentar, que funciona al volver la conexión                                                                                                   |
| V8  | Cuentas de v2 (FR-011, SC-007)                                                         | Con la cuenta de v2 de Datos de prueba, pasá a esta rama y levantá de nuevo (`docker compose -f dev.docker-compose.yml up --build`). Entrá con esa cuenta. Agregá otro vehículo y volvé a "Mis vehículos"                                                                                                                                                | "AB 123 CD · 3 services" (o la patente que registraste) primero, y adentro los 3 services. El vehículo nuevo queda segundo                                                                                                                                                                                                                                                  |
| V9  | SC-001 y SC-003 (CA16, RN4) en el celular de referencia                                | En el Galaxy A14 o el Moto G23 con Chrome y 4G, con la cuenta de 20 vehículos de 100 services y Guantera ya abierta antes: (a) cronometrá desde que tocás el ícono hasta que ves "Mis vehículos"; (b) desde que tocás un vehículo hasta que ves su lista; (c) desde que abrís Guantera hasta que ves en la lista del último vehículo un service recién cargado. Repetí (a) con una cuenta de 1 vehículo | (a) Menos de 1 s, con 1 y con 20 vehículos. (b) Menos de 1 s. (c) Menos de 1 minuto                                                                                                                                                                                                                                                                                         |
| V10 | SC-004 (CA17, RN4): prueba de 1.000 dueños (T171 de 002)                               | En el entorno armado como producción, desde una máquina de la misma red: `LOAD_PASSWORD=… npm run load:seed` en `server/`, con `DATABASE_URL` de esa base. Después `docker run --rm -i -e BASE_URL=https://<dominio> -e LOAD_PASSWORD=… grafana/k6 run - < server/load/load-test.js`. Al terminar, borrá las cuentas `carga-*@guantera.test`             | k6 termina sin errores. El resumen muestra p95 < 1.000 ms para `login`, `list`, `vehicle`, `create`, `edit`, `delete`, `addVehicle` y `deleteVehicle`, y p95 < 3.000 ms para `logbook`; `http_req_failed` = 0 % y `checks` = 100 %: ninguna respuesta trajo datos de otra cuenta ni services de otro vehículo. Guardá el resumen como evidencia                           |
| V11 | Accesibilidad de las pantallas nuevas (FR-017, SC-009)                                 | (a) Solo con el teclado: agregar vehículos, recorrer "Mis vehículos", abrir uno, Volver a Mis vehículos, el máximo de 20 y la patente repetida. (b) Lo mismo con TalkBack y con VoiceOver. (c) "Mis vehículos" con 20 vehículos, Agregar vehículo y la pantalla del vehículo a 320 px y con la letra al 200 %. (d) Lighthouse → Accesibilidad en las tres | (a) y (b) Todo se puede hacer, el foco se ve, cada vehículo se anuncia como enlace con su patente y su cantidad, y se anuncian "Cargando…" y los mensajes. (c) Nada se corta ni se tapa, sin scroll de costado. (d) Sin fallas de contraste ni de nombres accesibles                                                                                                         |
| V12 | CL19 (RN11 de v2): restauración con un vehículo eliminado                              | Dentro de V13 de v2 (T172): después de la copia, eliminá un vehículo de la cuenta A y restaurá                                                                                                                                                                                                                                                           | A vuelve a tener ese vehículo con sus services, y puede agregar y eliminar vehículos sin pasar de 20. La cuenta B, eliminada, no vuelve                                                                                                                                                                                                                                      |
| V13 | SC-008: criterios de v1 y v2 que siguen vigentes                                       | Hacé V1–V8 del [quickstart de v2](../002-cuentas-sincronizacion/quickstart.md#escenarios-de-validación) con los cambios de la tabla de abajo                                                                                                                                                                                                              | Todo da lo mismo que en v2, dentro de cada vehículo                                                                                                                                                                                                                                                                                                                         |

### Cómo leer los escenarios de v2 en v3

| En v2 dice                                                      | En v3 se hace                                                                                                                   |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| "se pide la patente", P1, "registrar la patente"                | Se ve "Mis vehículos" sin vehículos y se agrega uno con Agregar vehículo                                                        |
| P2, "la pantalla principal", "la lista"                         | La pantalla del vehículo, después de elegirlo en "Mis vehículos"                                                                |
| Cerrar sesión o Eliminar cuenta "desde P1 y desde P2"           | Desde "Mis vehículos", con y sin vehículos                                                                                      |
| "Ir al inicio"                                                  | Volver a Mis vehículos                                                                                                          |
| CL7 de v2 con `#/services/999999/editar`                        | `#/vehiculos/<id>/services/999999/editar`                                                                                        |
| V6 de v2: la patente registrada a la vez en una cuenta sin vehículo | Lo reemplaza V6 de esta guía (CA14): se agrega una sola vez                                                                 |
| "Este vehículo fue eliminado…" y se pide la patente             | El mensaje se ve en "Mis vehículos", que ya no tiene ese vehículo                                                                |
| V11 de v2 (a): crear la cuenta, confirmar y registrar la patente | Crear la cuenta, confirmar y agregar el primer vehículo, en menos de 3 minutos (SC-001 de v2)                                  |
| V11 de v2 (b): la lista desde el ícono                          | "Mis vehículos" desde el ícono, y la lista de services desde que se toca el vehículo (V9 de esta guía)                          |
| V12 de v2: el perfil de la prueba de carga                      | V10 de esta guía                                                                                                                |

## Verificaciones que vienen de 002

Las tareas manuales que quedaron pendientes al cerrar 002 ([tasks.md de v2](../002-cuentas-sincronizacion/tasks.md), Fases 10 y 11) se hacen sobre v3:

| Tarea de 002          | En v3                                                                                                                                                                        |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T159                  | `nplus1 scan` de Controles automáticos ([research R16](./research.md#r16-verificaciones-pendientes-de-002))                                                                  |
| T167                  | V13 (V1–V8 de v2 leídos con la tabla de arriba), en el celular de referencia y en la computadora, con las libretas de 0, 1, 3 y 100 services. Incluye T096 de v1              |
| T168                  | V9 de v2 en producción. Además de `/api/me`, revisá los headers de `/api/vehicles/<id>` (`Cache-Control: no-store`)                                                          |
| T169                  | V10 de v2 con el SMTP real en Gmail y Outlook. Tocá el enlace de los dos emails y comprobá que abre L4 y L6 sin nada pegado al token (comprobación de T179)                  |
| T170                  | V11 de v2 con los cambios de la tabla de arriba, más V9 de esta guía. Incluye T098 de v1                                                                                     |
| T171                  | V10 de esta guía                                                                                                                                                            |
| T172                  | V13 de v2 en producción con `BACKUP_ENABLED=true`, más V12 de esta guía                                                                                                     |
| T173                  | V14 de v2 con Uptime Kuma                                                                                                                                                   |
| T174                  | V15 de v2 después de V1–V5 de esta guía: siguen sin aparecer patentes ni services en el registro de actividad, y no hay eventos de vehículos                                  |
| T175                  | V16 de v2 sobre las pantallas de v3, más V11 de esta guía. En el celular, Safari y Firefox, el `<h1>` no muestra el contorno al llegar a cada pantalla y en los campos el contorno queda sobre el borde (comprobación de T178). Incluye T099 de v1 |
| T176                  | V17 de v2 con una libreta de cada vehículo, y la misma comprobación de T178 en Safari de iPhone y de Mac y en Firefox. Incluye T100 de v1                                     |
| T177                  | Revisión de la línea de FR-011 de v2 por alguien que sepa de la ley 25.326, antes de publicar. Si cambia el texto, se cambia primero en la spec                             |
