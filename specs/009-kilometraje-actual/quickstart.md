# Quickstart: validar Guantera v9

**Spec**: [spec.md](./spec.md) · **Plan**: [plan.md](./plan.md) · **Contratos**: [ui](./contracts/ui.md), [api](./contracts/api.md) y [libreta](../001-libreta-services/contracts/libreta-pdf.md) · **Base**: quickstart de [v8](../008-mantenimiento-tecnico/quickstart.md), [v7](../007-iconos/quickstart.md), [v6](../006-mi-perfil/quickstart.md), [v5](../005-listas-paginadas/quickstart.md), [v4](../004-diseno-busqueda/quickstart.md), [v3](../003-varios-vehiculos/quickstart.md) y [v2](../002-cuentas-sincronizacion/quickstart.md)

Esta guía comprueba que la feature funciona usando la app, como lo haría el dueño (principio 4). No repite los escenarios de la spec: los nombra por su código (CA, CL, SC, RN). También dice cómo hacer, sobre v9, las verificaciones que quedaron pendientes de 008.

## Requisitos y puesta en marcha

Los de [v8](../008-mantenimiento-tecnico/quickstart.md#requisitos-y-puesta-en-marcha): el celular de referencia, un iPhone, una computadora con Chrome y Safari, axe DevTools, un verificador de contraste, TalkBack, VoiceOver, k6 y `psql`.

```bash
cp .env.example .env
docker compose -f dev.docker-compose.yml up --build
```

Guantera queda en `http://localhost:3000` y los emails en `http://localhost:8025` (Mailpit). El server aplica la migración `0006_kilometraje_actual.sql` al arrancar ([data-model.md](./data-model.md#migración-0006)). Para comprobarlo, en `psql`: `\d vehicles` muestra `current_km`, `current_km_date` y `vehicles_current_km_pair_check`.

## Controles automáticos

Los de [v8](../008-mantenimiento-tecnico/quickstart.md#controles-automáticos), con estos cambios:

| Comando o búsqueda | Resultado esperado |
| --- | --- |
| `npm run test:coverage` en `server/` | Todo pasa con 70 % o más. Incluye la migración sobre una base de v8, `PUT .../mileage` con cada error, la subida al agregar y al editar, el reintento que no vuelve a subir, eliminar que no baja, las dos carreras y el conteo de sentencias ([research R15](./research.md#r15-pruebas)) |
| `npm run test:coverage` en `client/` | Todo pasa con 70 % o más, con `MileageCard`, `VehicleCard`, `UpdateMileagePage`, `VehiclePage`, el provider, `buildLogbookContent` y la portada, con jest-axe sin excepciones |
| `npx jest __tests__/router/GuanteraRouter.addresses.test.tsx` en `client/` | Pasa: las rutas son las 18 de RN3 de v8 y v9 más `*` |
| `sh .husky/pre-commit` desde la raíz, sin nada en el área de preparación | Pasa: ninguna medida fuera de rem ni dirección vieja |
| `git diff HEAD -- client/src/constants/texts.ts` | Solo los ocho textos de [contracts/ui.md](./contracts/ui.md#se-agregan) |
| `nplus1 scan` | Se corre otra vez (T069 de 003). Si sigue sin ver las rutas de `/api`, se anota como en 008 |
| El resto (lint, type-check, build, compose de producción, CI) | Igual que en v8 |

## Datos de prueba

- **Antes de publicar v9** (CA12, CL10, SC-003): con v8 corriendo, en la cuenta de Ana, agregá AD 789 GH con tres services: 30.000 km el 10/01/2026, 45.000 km el 15/03/2026 y 45.000 km el 20/04/2026. Dejá A 123 BCD sin services (o agregá uno nuevo sin services). Anotá, con el SQL de abajo, el service de más kilómetros de AB 123 CD y AC 456 EF. Descargá con v8 la libreta de AB 123 CD y guardala, para compararla en V5.
- **Cuentas y vehículos**: los de [v8](../008-mantenimiento-tecnico/quickstart.md#datos-de-prueba). Ana tiene AB 123 CD con 37 services, AC 456 EF, A 123 BCD y AD 789 GH. Beto tiene 20 vehículos.
- **20 vehículos de 100 services** (CA18, SC-004): `LOAD_PASSWORD=<contraseña> npm run load:seed` en `server/` y entrá con `carga-0001@guantera.test`.
- **Mirar lo que se guarda**:

  ```sql
  SELECT v.plate, v.current_km, v.current_km_date
  FROM vehicles v JOIN accounts a ON a.id = v.account_id
  WHERE a.email = 'ana@mail.com' ORDER BY v.id;

  SELECT DISTINCT ON (s.vehicle_id) v.plate, s.km, s.date
  FROM services s JOIN vehicles v ON v.id = s.vehicle_id
  JOIN accounts a ON a.id = v.account_id
  WHERE a.email = 'ana@mail.com'
  ORDER BY s.vehicle_id, s.km DESC, s.date DESC;
  ```

- **Fechas de los ejemplos** (Assumptions): si se verifica antes del 10/12/2026, los services de los escenarios se cargan con una fecha que no sea posterior a hoy.
- **Dos dispositivos**: el celular y la computadora con la misma cuenta; en desarrollo también sirven dos navegadores, o una ventana normal y una privada.

## Escenarios de validación

Cada escenario se hace en el celular y en la computadora, salvo que diga otra cosa.

| # | Qué se comprueba | Cómo | Resultado esperado |
| --- | --- | --- | --- |
| V1 | User Story 1: cargarlo a mano (CA1–CA7, CL1, CL5, CL7, CL14–CL16, RN7, FR-009) | En A 123 BCD (sin services ni kilometraje), hacé los escenarios 1 a 10. Para el 7, guardá 52.300, cambiá la fecha del dispositivo (o la fila con `UPDATE vehicles SET current_km_date = '2026-12-08'`) y guardá otra vez 52.300. Para el 8, "Offline" de DevTools en la computadora y el modo avión en el celular. Para el 9, eliminá A 123 BCD desde el otro dispositivo con la ventana abierta. Para el 10, "Slow 4G" y tocá la X, "Cancelar" y Escape mientras dice "Guardando…". Además: abrí `#/vehicles/999999/mileage` (CL14), actualizá con la ventana abierta en AB 123 CD con `?page=2&year=2024` (CL15) y cerrá con un número escrito con "Cancelar", la X, Escape y Atrás (CL16) | La tarjeta debajo de la patente con "Kilometraje actual", "Sin cargar" y el botón subrayado con el lápiz. La ventana a pantalla completa en el celular y centrada en la computadora, en `#/vehicles/{vehículo}/mileage`, con el foco en el campo vacío, "km" adentro y la pista. "52.300 km", "Actualizado el" con hoy, el aviso y el foco en el botón. Al volver a abrir, "52.300". Los tres mensajes de RN3 de v1. 40.000 se guarda sin aviso extra. El mismo número cambia solo la fecha. Sin conexión, el mensaje y el número sigue escrito. Con el vehículo eliminado, "Mis vehículos" con el aviso de RN5 de v3. Mientras guarda, nada cierra la ventana. CL14: "No encontramos lo que buscás.". CL15: la ventana sobre la página 2 de 2024, con el campo completo, y al cerrarla la dirección conserva `?page=2&year=2024`. CL16: se cierra sin guardar ni preguntar |
| V2 | User Story 2: sube solo con un service (CA8–CA11, CL2–CL4, CL9, CL12, CL17, SC-002) | En A 123 BCD, con 52.300 km, hacé los escenarios 1 a 5 de la User Story 2. Para el 5, guardá 40.000 a mano y editá el service de 55.000: primero solo "Qué se hizo", después la fecha, después el costo, y al final los kilómetros a 55.100. Además: un service con los mismos kilómetros que el actual (CL12); un service viejo, con fecha anterior a la del actual y más kilómetros (CL2); bajarle los kilómetros al service que lo hizo subir (CL4). Para CL17 y CA11, agregá un vehículo nuevo y cargale un service a 0 km | Después de cada guardado, el aviso de siempre ("Service guardado." o "Service actualizado."), sin textos nuevos, y la tarjeta con los valores de RN3 y de la tabla de [data-model.md](./data-model.md#agregar-un-service--servicerecorddaocreate): 55.000 con 10/12/2026; sigue en 52.300 con 45.000; sigue en 55.000 al eliminar; 30.000 con 05/11/2026 en el primero; sigue en 40.000 al editar el texto, la fecha y el costo, y pasa a 55.100 con la fecha del service al cambiar los kilómetros. CL12 no cambia la fecha. CL2 toma la fecha del service. CL4 no baja. CL17: 0 km con la fecha del service |
| V3 | Arranque desde v8 (CA12, FR-008, CL10, SC-003) | Con los datos de "Antes de publicar v9", reconstruí con v9 y abrí AD 789 GH, A 123 BCD, AB 123 CD y AC 456 EF. Corré el SQL de arriba | AD 789 GH: "45.000 km" y "Actualizado el 20/04/2026". A 123 BCD: "Sin cargar". AB 123 CD y AC 456 EF: el service de más kilómetros que anotaste, con su fecha. En `psql`, cada vehículo con services tiene `current_km` y `current_km_date`, y los que no tienen services, `NULL` en los dos |
| V4 | User Story 3: "Mis vehículos" (CA13, CA16, RN5, SC-004) | Con Ana, mirá "Mis vehículos" en el celular, en una tablet (o 768 px) y en la computadora de 1.280 px o más. Medí con DevTools la letra de "52.300 km" y de la fecha de una tarjeta de service. Con TalkBack y VoiceOver, llegá a la tarjeta de A 123 BCD. Actualizá el kilometraje en el celular y actualizá "Mis vehículos" y la pantalla del vehículo en la computadora. Para SC-004, entrá con `carga-0001@guantera.test` | Debajo de la chapa, "52.300 km" en semibold, sin fecha, y debajo la cantidad y el último service. Sin kilometraje, la cantidad justo debajo de la chapa. 16 px en el celular y la tablet y 18 desde 1.024 px, como la fecha del service. El lector anuncia "Kilometraje actual: 52.300 km" entre la patente y la cantidad. Al actualizar, el valor nuevo. Con 20 vehículos, cada tarjeta con su kilometraje |
| V5 | User Story 4: la libreta (CA14, CA15, RN6, SC-005) | Descargá la libreta de A 123 BCD con un service y 52.300 km actualizados el 08/12/2026, y la de AB 123 CD, que tiene kilometraje desde la migración. Compará la de AB 123 CD con la que descargaste con v8. Después actualizá el kilometraje en el otro dispositivo y, sin actualizar la pantalla, descargá otra vez. Para el tiempo, la libreta de 100 services de `carga-0001` | La portada dice "Kilometraje actual: 52.300 km, al 08/12/2026" debajo de la patente, centrada y con la letra de "Descargada el", que queda debajo. La de AB 123 CD también lleva la línea, con el kilometraje de V3 (CA15), y fuera de esa línea es igual a la de v8. Las hojas, la cantidad, el tamaño, el nombre y las propiedades del PDF, como en v8. La tercera trae el kilometraje del otro dispositivo. Menos de 3 s |
| V6 | User Story 5: dos dispositivos (CL6, CL13, RN7) | Con A 123 BCD abierto en los dos: guardá 52.300 en uno y enseguida 52.400 en el otro, y actualizá los dos. Después, con 52.400, guardá 40.000 a mano en uno y, al mismo tiempo, un service de 55.000 km en el otro; actualizá. Repetí en el orden contrario | Queda 52.400, el último. En la carrera, queda una de las dos situaciones de CL13: 40.000 con la fecha de hoy si el service llegó primero, o 55.000 con la fecha del service si la carga a mano llegó primero. Nunca otro valor |
| V7 | Teclado y lector de pantalla (FR-010, SC-007) | Solo con el teclado en la computadora: llegá a "Actualizar kilometraje" con Tab, abrí con Enter, escribí, guardá con Enter, y abrí y cerrá con Escape. Después, solo con TalkBack y con VoiceOver en los celulares: la tarjeta del vehículo, la ventana y "Mis vehículos" | La ventana se usa entera sin mouse y el foco vuelve al botón. El lector lee "Kilometraje actual", el valor y "Actualizado el …", y después el botón; en la ventana, la etiqueta, "km" no se lee dos veces, y la pista o el error. En "Mis vehículos", "Kilometraje actual: 52.300 km" |
| V8 | 320 px, letra al 200 %, contraste y alto contraste (CL11, FR-010, SC-007) | En el celular de 320 px con la letra al 200 % y en Chrome de escritorio con un marco de 320 px al 200 % ([005]): la tarjeta con "2.000.000 km" y con "Sin cargar", la ventana con un error, y "Mis vehículos". Con la letra normal, a 320, 768 y 1.280 px. Medí con el verificador de contraste la tarjeta y el botón. Con el modo de alto contraste de Windows, la tarjeta y la ventana | Nada se desplaza de costado ni se tapa. "2.000.000 km" y "Actualizado el 08/12/2026" pasan de renglón solo entre palabras, nunca dentro del número o la fecha. La ventana se ve como las demás. Texto 4,5 a 1 o más y borde de la tarjeta visible. En alto contraste se ven el borde de la tarjeta, el texto y el botón |
| V9 | Tiempos (SC-001, SC-004, SC-005, RN8) | En el celular de referencia, con datos móviles 4G y Guantera ya abierta, con cronómetro o grabando la pantalla: desde "Guardar" en la ventana hasta el aviso; guardar un service que sube el kilometraje; abrir "Mis vehículos" con `carga-0001`; descargar su libreta de 100 services | Guardar el kilometraje y el service, menos de 1 s. "Mis vehículos", menos de 1 s. La libreta, menos de 3 s |
| V10 | Prueba de 1.000 dueños (CA17, SC-006) | Como en v8: `npm run load:seed` en `server/` y k6 con `server/load/load-test.js` contra producción o un servidor igual (README) | k6 informa todos los umbrales en verde, también `mileage`; `http_req_failed` en 0 y `checks` en 100 %: ningún dueño recibió datos de otra cuenta, y cada `mileage` devolvió el número mandado |

SC-008 se cumple con V1–V10, en el celular y en la computadora, y con las verificaciones de abajo.

## Verificaciones que vienen de 008

T046–T050 y T052–T112 de [tasks.md de 008](../008-mantenimiento-tecnico/tasks.md), salvo T065, T069, T078, T093 y T101, que ya están hechas, se hacen sobre v9 con la [guía de 008](../008-mantenimiento-tecnico/quickstart.md), que incluye las de 007, 006, 005, 004, 003 y 002. Les falta lo de "Pasa a la próxima spec" de ese `tasks.md` (Assumptions de la spec):

- el celular real (Android e iPhone) y la tablet táctil, con Atrás de Android y el gesto de Atrás;
- abrir los enlaces de los emails en el celular;
- la letra "Grande" real de los navegadores, el zoom de 50 % a 200 % y el celular de 320 px con su letra al 200 %;
- el globo con la letra "Grande" real;
- el pre-commit, al hacer el primer commit (lo hace el dueño);
- TalkBack y VoiceOver;
- el modo de alto contraste de Windows;
- el modo oscuro en el celular, también con el tema oscuro para sitios del navegador;
- la opción de reducir el movimiento del propio sistema;
- los tiempos en el celular de referencia;
- dos dispositivos reales;
- los 48 px con pantalla táctil y la letra grande del celular;
- Firefox, Safari y Edge, también los cortes en rem en Safari;
- los gestores de contraseñas y el teclado del celular;
- las libretas en otro celular;
- producción real: HTTPS, la cookie, el proxy, las copias, el monitoreo y el servicio de emails real en Gmail y en Outlook;
- la revisión de FR-011 de v2;
- T069 de 003: el resultado de `nplus1 scan`;
- la flecha del filtro por año con la lista abierta (T112 de 008).

Donde se pueda, se hacen junto con V1–V10: por ejemplo, TalkBack y VoiceOver con V7, la letra "Grande" real con V8 y los tiempos con V9.

### Cómo leer los escenarios de v8 a v2 en v9

Las guías anteriores siguen sirviendo. Cambia esto:

| En v8 a v2 | En v9 |
| --- | --- |
| La pantalla del vehículo: la patente con la cantidad y el último service, y debajo los botones o "Sin services" | Entre los dos, la tarjeta del kilometraje actual |
| La tarjeta de "Mis vehículos": la chapa, la cantidad y el último service | Con kilometraje, su valor entre la chapa y la cantidad. Todos los vehículos con services lo tienen desde que se publicó v9 |
| La portada de la libreta "igual que en v1" | Con kilometraje, suma su línea debajo de la patente, y "Descargada el" y la cantidad bajan un renglón. El resto, igual |
| Siete ventanas con la X | Ocho, con "Actualizar kilometraje" |
| Las 17 direcciones de RN3 de v8 | 18, con `#/vehicles/{vehículo}/mileage` |
| La prueba de 1.000 dueños de v8 | Suma la acción `mileage` |
