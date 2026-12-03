# Quickstart: validar Guantera v5

**Spec**: [spec.md](./spec.md) · **Plan**: [plan.md](./plan.md) · **Contratos**: [ui](./contracts/ui.md), [api](./contracts/api.md) · **Base**: quickstart de [v4](../004-diseno-busqueda/quickstart.md), [v3](../003-varios-vehiculos/quickstart.md), [v2](../002-cuentas-sincronizacion/quickstart.md) y [v1](../001-libreta-services/quickstart.md)

Esta guía comprueba que la feature funciona usando la app, como lo haría el dueño (principio 4). No repite los escenarios de la spec: los nombra por su código (CA, CL, SC, RN). También dice cómo hacer, sobre v5, las verificaciones que quedaron pendientes de 004.

## Requisitos y puesta en marcha

Los de [v4](../004-diseno-busqueda/quickstart.md#requisitos-y-puesta-en-marcha): el celular de referencia, un iPhone, una computadora con Chrome y Safari, Lighthouse y axe DevTools, TalkBack y VoiceOver. Además, un gestor de contraseñas: el de Chrome y el Llavero de iCloud alcanzan (V12).

```bash
cp .env.example .env
docker compose -f dev.docker-compose.yml up --build
```

Guantera queda en `http://localhost:3000` y los emails en `http://localhost:8025`. El server aplica la migración `0004_listas_paginadas.sql` al arrancar ([data-model.md](./data-model.md#migración-0004)). Para comprobarlo, `\d services` en `psql` muestra `services_vehicle_id_list_order_idx`.

## Controles automáticos

Los de [v4](../004-diseno-busqueda/quickstart.md#controles-automáticos), con estos cambios:

| Comando                                      | Resultado esperado                                                                                                                                                                                                                                                       |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run test:coverage` en `server/`         | Todo pasa con 70 % o más. Incluye las páginas, RN6, el año sin services, la paridad de la normalización con los 219 caracteres admitidos, el registro sin el texto buscado y una sola sentencia por lectura con 0 a 20 vehículos y 0 a 1.000 services ([research R15](./research.md#r15-pruebas)) |
| `npm run test:coverage` en `client/`         | Todo pasa con 70 % o más, con jest-axe en `Paginator`, `PagedList`, las dos pantallas, la ventana de editar en sus cinco estados y las tres pantallas del Email sin excepciones                                                                                             |
| `npm run lint` en los dos                    | Sin errores: sin comentarios, nadie fuera de `apiService.ts` usa `fetch`, ninguna consulta en un bucle                                                                                                                                                                    |
| `nplus1 scan`                                | Se corre otra vez (T069). Si sigue sin ver las rutas de `/api`, el N+1 lo controlan ESLint y los tests que cuentan sentencias, y se anota                                                                                                                                 |
| El resto (type-check, build, compose de producción, CI) | Igual que en v4                                                                                                                                                                                                                                               |

## Datos de prueba

- **Cuenta de v4**: `v4-agente@guantera.test` sigue en la base de desarrollo, con AD 100 AA (100 services) y AF 999 AA (1.000 services). Sirve para CA20 y la mitad de los escenarios.
- **Cuentas nuevas**: creá desde Guantera y confirmá con Mailpit `ana@mail.com`, `beto@mail.com` y `carla@mail.com`.
- **Vehículos**, en una sentencia por cuenta que también sube el contador (nunca insertes en `vehicles` sin subirlo):

  ```sql
  WITH a AS (SELECT id FROM accounts WHERE email = :'email'),
  ins AS (
    INSERT INTO vehicles (account_id, plate, request_id)
    SELECT a.id, 'AA ' || lpad(n::text, 3, '0') || ' BB', gen_random_uuid()
    FROM a, generate_series(1, :cantidad) AS n
    RETURNING account_id
  )
  UPDATE accounts SET vehicle_count = vehicle_count + (SELECT count(*) FROM ins)
  WHERE id = (SELECT id FROM a);
  ```

  Con `psql -v email=… -v cantidad=…`: Beto con 20 vehículos (CA1, CA2, CA14) y Carla con 12 (CA3, CA4). Ana, con 3 desde Guantera: AB 123 CD, AC 456 EF y A 123 BCD.

- **37 services de AB 123 CD**, armados para la spec: los 7 más antiguos son de 2019 y quedan en la página 4; el más antiguo es el cambio de correa; 15 dicen "aceite", y uno de esos está en la página 4; el cambio de batería también está en la página 4.

  ```sql
  WITH v AS (
    SELECT v.id FROM vehicles v JOIN accounts a ON a.id = v.account_id
    WHERE a.email = 'ana@mail.com' AND v.plate = 'AB 123 CD'
  )
  INSERT INTO services (vehicle_id, request_id, date, km, work_done, cost_cents)
  SELECT v.id, gen_random_uuid(),
    CASE WHEN k <= 7 THEN DATE '2019-01-15' + (k - 1) * 45 ELSE DATE '2020-02-01' + (k - 8) * 70 END,
    10000 * k,
    CASE WHEN k = 1 THEN 'Cambio de correa de distribución'
         WHEN k = 2 THEN 'Cambio de batería'
         WHEN k = 4 OR (k >= 10 AND k % 2 = 0) THEN 'Cambio de aceite y filtro'
         ELSE 'Rotación de neumáticos' END,
    NULL
  FROM v, generate_series(1, 37) AS k;
  ```

- **10 services de AC 456 EF** (CL1): el mismo `INSERT` con `generate_series(1, 10)` y la patente cambiada. El 11 se carga desde Guantera durante V1.
- **10.000 services de A 123 BCD** (CL11, "Página 1 de 1.000"), con fechas y kilómetros dentro de los límites de v1:

  ```sql
  INSERT INTO services (vehicle_id, request_id, date, km, work_done, cost_cents)
  SELECT v.id, gen_random_uuid(), DATE '2000-01-01' + k / 2, 100 * k, 'Service de prueba ' || k, NULL
  FROM vehicles v JOIN accounts a ON a.id = v.account_id, generate_series(1, 10000) AS k
  WHERE a.email = 'ana@mail.com' AND v.plate = 'A 123 BCD';
  ```

## Escenarios de validación

Cada escenario se hace en el celular y en la computadora, salvo que diga otra cosa. "Dos dispositivos" son el celular y la computadora con la misma cuenta; en desarrollo también sirven dos navegadores.

| #   | Qué se comprueba                                                                                   | Cómo                                                                                                                                                                                                                                                                                       | Resultado esperado                                                                                                                                                                                                                                                                   |
| --- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| V1  | User Story 1: ver los services de a páginas (CA5, CA6, CA11–CA13, CA15, CA17, CL1, CL8)             | Con AB 123 CD, hacé los escenarios 1, 2, 4, 5 y 8 a 12. Para el 9, actualizá con F5 y también copiá la dirección y abrila en otra pestaña; repetí con 2019 elegido y con "aceite" escrito. Para el 3, AC 456 EF con 10 services y después con 11. Para el 5, tocá "Siguiente" dos veces lo más rápido que puedas, con "Slow 4G". Para el 12, abrí el PDF y contá las hojas                                                    | Los resultados de los escenarios. Al tocar "Siguiente" abajo de todo, la pantalla vuelve arriba de todo. Dos toques avanzan una sola página. La libreta tiene portada + 37 hojas en cualquier página. La dirección muestra `?pagina=3` (y `&anio=2019` con el año), nunca "aceite", y Atrás sale de la pantalla. Al actualizar o con la dirección copiada, la misma página y el mismo año; con "aceite" escrito, la página 1 con el año y sin búsqueda |
| V2  | User Story 2: buscar en todas las páginas (CA7, CA8, CL2, CL15, SC-003)                            | Con AB 123 CD, hacé los escenarios 1 a 6. Escribí "correa" letra por letra, rápido, y mirá la pestaña Red de DevTools. Probá también "ACEITE", "aceite   filtro" y solo espacios                                                                                                         | "Mostrando 15 de 37 services" y "Página 1 de 2"; el de 2019 aparece. "correa" trae el más antiguo en la página 1 de resultados sin tocar "Siguiente" (SC-003). Escribir rápido hace un pedido al dejar de escribir, no uno por letra, y el foco no sale de la búsqueda               |
| V3  | User Story 3: ver los vehículos de a páginas (CA1–CA4, RN5)                                        | Con Beto (20) hacé los escenarios 1, 2 y 5 a 9. Con Carla (12), el 3 y el 4                                                                                                                                                                                                                | "Página 1 de 2" con 12 y "Página 2 de 2" con 8. Carla con 12, sin paginador; al agregar el 13 se abre su pantalla con "Vehículo agregado." y al volver se ve "Página 1 de 2". Con 20 en la página 1, "Llegaste al máximo de 20 vehículos." sin abrir la ventana. En la página 2, la dirección es `#/?pagina=2`, y se sigue en ella al actualizar y con Atrás desde un vehículo |
| V4  | User Story 4: agregar, editar y eliminar sin perder la página (CA9, CA10, CL3, CL7, CL17)          | Con AB 123 CD, hacé los escenarios 1 a 9. Antes de cada uno, volvé a dejar 37 services. Para el 9, "Slow 4G"                                                                                                                                                                                | Se sigue en la página de cada escenario, con el aviso que corresponde. Con "Slow 4G", el botón dice "Guardando…" o "Eliminando…" hasta que se cierra, la lista llega ya al día y nunca se ven tarjetas grises después de guardar                                                     |
| V5  | User Story 5: mala conexión y dos dispositivos (CA16, CL4–CL6, CL9, CL14, CL16)                    | Hacé los escenarios 1 a 6 con los dos dispositivos. Para el 2, "Offline" en DevTools y después "No throttling". Para CL14, dejá a la vista "Este service fue eliminado desde otro dispositivo." y cambiá de página. Para CL16, eliminá desde la computadora los services de 2019 con 2019 elegido | En la espera, tarjetas grises solo en la lista. Sin conexión, "No se pudo cargar." con Reintentar, y el paginador sigue mostrando la última página; Reintentar trae la página pedida. "Página 3 de 3" junto con "27 services". El mensaje fijo desaparece al cambiar de página      |
| V6  | El paginador se ve igual en todos lados (CA14, CA18, CL11, CL12, SC-005)                           | En la página 2 de Beto y la de AB 123 CD: 320 px, 375 px, 800 px y 1280 px de ancho, y la letra al 200 % en el celular. Para CL11, AF 999 AA ("Página 1 de 100") y A 123 BCD de Ana (10.000 services)                                                                                  | En el celular, dos filas: el texto centrado arriba y, a 8 px, "Anterior" a la izquierda y "Siguiente" a la derecha. Desde la tablet, una fila. En la página 1 "Siguiente" sigue a la derecha. A 24 px de la lista. Sin desplazamiento de costado. Con la letra al 200 %, "Siguiente" en una fila más, a la derecha, y "Anterior" y "Siguiente" enteros. "Página 1 de 1.000" con punto      |
| V7  | Teclado y lector de pantalla (CA19, SC-006)                                                        | Solo con el teclado en la computadora, y solo con TalkBack y con VoiceOver en los celulares, pasá de página en las dos listas y buscá                                                                                                                                                      | Tab llega a "Anterior" y "Siguiente". Al activar uno, se anuncia "Cargando…" y después "Página 2 de 4", y el siguiente Tab va a la primera tarjeta de la página nueva. Al buscar se anuncia el contador                                                                              |
| V8  | Tiempos en el celular (CA20, SC-001, SC-004)                                                       | En el celular de referencia, con datos móviles 4G y Guantera ya abierta antes, con cronómetro o grabando la pantalla: tocá AF 999 AA en "Mis vehículos", pasá de página, buscá "aceite" y elegí un año. Para SC-004, Beto: abrí Guantera, pasá a la página 2, entrá al último vehículo y cargá un service | Cada paso, menos de 1 s (la búsqueda, desde la última letra). SC-004, menos de 1 minuto hasta "Service guardado."                                                                                                                                                                  |
| V9  | Prueba de 1.000 dueños (CA21, SC-002)                                                              | Como en v3, con el perfil nuevo: `LOAD_PASSWORD=<contraseña> npm run load:seed` en `server/` y después k6 con `server/load/load-test.js` contra producción o un servidor igual (README)                                                                                                                             | k6 informa todos los umbrales en verde (95 % por debajo de su tiempo), `http_req_failed` en 0 y `checks` en 100 %: ninguna página con datos de otra cuenta ni services de otro vehículo                                                                                          |
| V10 | Lo que se busca no queda en registros (FR-015)                                                     | Buscá "zzprivado" en AB 123 CD. Después: `docker compose -f dev.docker-compose.yml logs client server db`, `SELECT * FROM activity_log ORDER BY at DESC LIMIT 5` y, en producción, el registro del proxy del servidor                                                                      | "zzprivado" no aparece en ningún lado. El registro de nginx muestra `POST /api/vehicles/…/services/search` sin el texto                                                                                                                                                             |
| V11 | Actualizar con una ventana abierta (CL13, CA11)                                                    | En la página 3 de AB 123 CD, abrí "Editar" de un service, mirá que la dirección termine en `?pagina=3` y actualizá. Escribí a mano `?pagina=99` en la dirección y mirá que se corrija a `?pagina=4`. Repetí con "Offline" antes de actualizar y con un service eliminado desde la computadora                                                                                                                             | Se abre "Editar service" con los datos de ese service y, debajo, la página 3. Con `?pagina=99`, "Página 4 de 4" y la dirección corregida. Sin conexión, la ventana con "No se pudo cargar." y Reintentar. Eliminado, "Página no encontrada"                                                                                                   |
| V12 | Campo Email (research R14)                                                                         | En Chrome y en Safari del iPhone: iniciá sesión y guardá la contraseña; cerrá sesión y volvé a entrar. En el celular, tocá el Email. En la computadora, axe DevTools y Lighthouse en las tres pantallas                                                                                     | El gestor guarda y completa el email y la contraseña juntos. El teclado del celular es el de email, sin mayúscula al empezar ni corrector. axe y Lighthouse sin `autocomplete-valid`                                                                                             |

## Verificaciones que vienen de 004

T090–T116 de [tasks.md de v4](../004-diseno-busqueda/tasks.md) se hacen sobre v5 con la [guía de v4](../004-diseno-busqueda/quickstart.md), que incluye las de 003 (T077–T089) y las pendientes de 002. Además:

- **Los 48 px con pantalla táctil** en el celular real: medí los botones del paginador junto con los de v4 (Fase 17 de v4, CA18).
- **T069**: el resultado de `nplus1 scan` de los controles automáticos.

### Cómo leer los escenarios de v4 en v5

| En v4                                                         | En v5                                                                                                                                             |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| La lista muestra todos los services (V1, V3, V4 de v4)        | Muestra 10 por página. Lo que el escenario busca "en la lista" puede estar en otra página: buscalo o pasá de página                                |
| La búsqueda y el filtro filtran mientras se escribe (V3, V4)  | Los resultados llegan al dejar de escribir un momento, con tarjetas grises en la lista. Lo que encuentran es lo mismo                              |
| "Mis vehículos" muestra todos los vehículos                    | Hasta 12; con más, el paginador                                                                                                                   |
| Tiempos de la búsqueda con 100 services (RN17 de v4)           | Se miden con 1.000 en V8, que cubre también los de v4                                                                                             |
| El Email de las pantallas sin sesión es un campo de email      | Es un campo de texto con teclado de email (V12). Lo que se acepta y los mensajes no cambian                                                       |
