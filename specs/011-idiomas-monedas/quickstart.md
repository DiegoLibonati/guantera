# Quickstart: validar Guantera v11

**Spec**: [spec.md](./spec.md) · **Plan**: [plan.md](./plan.md) · **Contratos**: [ui](./contracts/ui.md), [api](./contracts/api.md) y [libreta](../001-libreta-services/contracts/libreta-pdf.md) · **Base**: quickstart de [v10](../010-acciones-vehiculo/quickstart.md), [v9](../009-kilometraje-actual/quickstart.md), [v8](../008-mantenimiento-tecnico/quickstart.md), [v7](../007-iconos/quickstart.md), [v6](../006-mi-perfil/quickstart.md), [v5](../005-listas-paginadas/quickstart.md), [v4](../004-diseno-busqueda/quickstart.md), [v3](../003-varios-vehiculos/quickstart.md) y [v2](../002-cuentas-sincronizacion/quickstart.md)

Esta guía comprueba que la feature funciona usando la app, como lo haría el dueño (principio 4). No repite los escenarios de la spec: los nombra por su código (CA, CL, SC, RN). También dice cómo hacer, sobre v11, las verificaciones que quedaron pendientes de 010.

## Requisitos y puesta en marcha

Los de [v10](../010-acciones-vehiculo/quickstart.md): el celular de referencia, un iPhone, una computadora con Chrome y Safari, axe DevTools, un verificador de contraste, TalkBack, VoiceOver, k6 y `psql`. Además:

- un navegador con el idioma en inglés y otro en español. En Chrome, el idioma se cambia en "Configuración > Idiomas" (el primero de la lista es el que cuenta, CL17), o en DevTools, "Sensors > Location > Locale", que cambia `navigator.language` solo en esa pestaña;
- TalkBack y VoiceOver con voces en español y en inglés instaladas.

```bash
cp .env.example .env
docker compose -f dev.docker-compose.yml up --build
```

Guantera queda en `http://localhost:3000` y los emails en `http://localhost:8025` (Mailpit). El server aplica la migración `0007_idiomas_monedas.sql` al arrancar ([data-model.md](./data-model.md#migración-0007)). Para comprobarlo, en `psql`: `\d accounts` muestra `language`, y `\d services` muestra `currency` y `services_currency_pair_check`.

**Olvidar el idioma recordado**: DevTools > "Application" > "Local storage" > borrar `guantera-language`, o una ventana privada nueva. En el celular, una pestaña privada.

## Controles automáticos

Los de [v10](../010-acciones-vehiculo/quickstart.md), con estos cambios:

| Comando o búsqueda | Resultado esperado |
| --- | --- |
| `npm run test:coverage` en `server/` | Todo pasa con 70 % o más. Incluye la migración sobre una base de v10, el alta con el idioma, `PUT /api/me/language`, los emails en cada idioma, los services con moneda, `lastCurrency` y el conteo de sentencias ([research R20](./research.md#r20-pruebas)) |
| `npm run test:coverage` en `client/` | Todo pasa con 70 % o más, con los helpers en los dos idiomas, `LanguageProvider`, `LanguageToggle`, `LanguageCard`, `CostField`, la ventana del service, "Actualizar kilometraje", la libreta y la app montada en inglés, con jest-axe sin excepciones |
| `npm run type-check` en `client/` | Pasa: el diccionario en inglés tiene todas las claves del español, con los mismos datos (CL10) |
| `npx jest __tests__/router/GuanteraRouter.addresses.test.tsx` en `client/` | Pasa sin cambios: v11 no suma direcciones |
| `sh .husky/pre-commit` desde la raíz, sin nada en el área de preparación | Pasa: ninguna medida fuera de rem ni dirección vieja |
| `grep -rn "from \"@/constants/texts\"" client/src` | Solo `LanguageProvider` y los helpers que arman textos: los componentes toman los textos de `useLanguage()` |
| `nplus1 scan` | Se corre otra vez (T069 de 003). Si sigue sin ver las rutas de `/api`, se anota como en 010 |
| El resto (lint, type-check, build, compose de producción, CI) | Igual que en v10 |

## Datos de prueba

- **Antes de publicar v11** (CA6, CA22, CA27): con v10 corriendo, en la cuenta de Ana, anotá dos services de AB 123 CD, uno con costo y otro sin costo, y descargá con v10 la libreta de AB 123 CD y guardala, para compararla en V6.
- **Cuentas y vehículos**: los de [v10](../010-acciones-vehiculo/quickstart.md#datos-de-prueba). Ana tiene AB 123 CD con 37 services, AC 456 EF, A 123 BCD y AD 789 GH. Beto tiene 20 vehículos.
- **Una cuenta en inglés**: Ann (`ann@mail.com`), creada en V3 con el navegador en inglés.
- **20 vehículos de 100 services**: `LOAD_PASSWORD=<contraseña> npm run load:seed` en `server/`. Desde v11, la mitad de las cuentas sembradas están en inglés y los costos alternan ARS y USD.
- **Mirar lo que se guarda**:

  ```sql
  SELECT email, language FROM accounts WHERE email IN ('ana@mail.com', 'ann@mail.com');

  SELECT v.plate, s.date, s.km, s.cost_cents, s.currency
  FROM services s JOIN vehicles v ON v.id = s.vehicle_id
  JOIN accounts a ON a.id = v.account_id
  WHERE a.email = 'ana@mail.com'
  ORDER BY v.id, s.date DESC, s.km DESC, s.id DESC;
  ```

- **Fechas de los ejemplos**: los services de los escenarios se cargan con fechas que no sean posteriores a hoy.
- **Dos dispositivos**: el celular y la computadora con la misma cuenta; en desarrollo también sirven dos navegadores, o una ventana normal y una privada.

## Escenarios de validación

Cada escenario se hace en el celular y en la computadora, salvo que diga otra cosa.

| # | Qué se comprueba | Cómo | Resultado esperado |
| --- | --- | --- | --- |
| V1 | Idioma de la primera visita (CA1, CL1, CL2, CL17, SC-001) | Sin nada recordado, abrí Guantera con el navegador en `en-US`, en `en-GB`, en `es-AR`, en `pt-BR` y con `pt-BR` primero y `en-US` segundo | Con `en-US` y `en-GB`, "Log in" y todo en inglés, con el botón "Español". Con los otros tres, "Iniciá sesión" en español, con el botón "English" |
| V2 | Botón sin sesión (CA2, CA7, RN3, CL11, CL25, CL26) | En "Iniciá sesión", escribí un email, tocá "Entrar" con la contraseña vacía y después "English". Volvé a abrir Guantera con el navegador en español. Hacé lo mismo en crear cuenta, recuperar la contraseña y "Confirmá tu email". Para CL26, creá una cuenta en español, tocá "English" en "Confirm your email" y "Resend the link", y confirmá desde Mailpit | La pantalla pasa al instante a inglés, el email sigue escrito y el error dice "Enter your password.". El botón dice "Español", con el ícono, sin bandera. Al volver, sigue en inglés. CL26: el email reenviado llega en español y, al confirmar, Guantera pasa a español |
| V3 | Idioma de la cuenta en dos dispositivos (CA3, CA5, CA6, RN2, CL9, CL19, CL20) | En la computadora con el navegador en inglés, creá la cuenta de Ann y confirmala. En el celular con el navegador en español y nada recordado, iniciá sesión con Ann. Cerrá sesión. Entrá con Ana (cuenta de v10) desde un navegador en inglés. Abrí el enlace de recuperar la contraseña de Ann en un navegador en español | Ann queda con `en-US` en `psql`. En el celular, "Iniciá sesión" en español y, al entrar, todo en inglés. Al cerrar sesión, "Log in" en inglés (CL11). Ana, en español (CA6). El enlace se ve en español, con el botón "English" (CL20) |
| V4 | Tarjeta "Idioma" (CA4, CA28, RN3, CL8, CL9, CL18, SC-004) | Con Ana, en "Mi perfil", mirá el orden de las tarjetas y elegí "English (United States)" con el cronómetro. Recorré toda la app. Volvé a español. Con un cambio de email pendiente, cambiá el idioma. Con "Offline" de DevTools o el modo avión, elegí el otro idioma. Desde dos dispositivos a la vez, elegí idiomas distintos y actualizá los dos | "Idioma" entre "Contraseña" y "Eliminar cuenta", con las dos opciones una debajo de la otra, la actual marcada y sin "Guardar". En menos de 1 s, toda la app en inglés y "Language updated.", sin cerrar la sesión. El aviso del cambio pendiente pasa al inglés (CL8). Sin conexión, "No se pudo guardar…" en la tarjeta, en el idioma de antes, y la opción vuelve. En los dos dispositivos queda el último (CL9) |
| V5 | Millas, fechas y números en inglés (CA9–CA14, CL3, CL4, CL12, CL13, CL21, CL22) | Con Ann, en un vehículo nuevo: cargá un service con "03/15/2026" y "30,000"; pasá a español y volvé. Probá "1,242,743", "1,242,742", "45.5", "45.000" y "15/03/2026". Cargá un service con fecha en español "15/03/2026" y "45000" desde otra cuenta en español, y miralo en inglés. Editá solo "Work done" de un service de 45.001 km. Tocá "Save" en "Update mileage" sin cambiar el número. Para CL22, un service de 12.573 km. Para CA14, `carga-0001` en inglés | "48.280 km" en español y "30,000 mi" otra vez en inglés (CA10). Los mensajes de límite, decimales y fecha de la spec; "1,242,742" se guarda. "03/15/2026" y "27,962 mi" (CA9). Después de editar "Work done", sigue en "45.001 km" en español y el kilometraje actual no cambia (CL12). "Update mileage" conserva los kilómetros y toma la fecha de hoy (CL13). "7,813 mi" (CL22). "Page 1 of 4", "All years" y "Showing 10 of 35 services". La pista "What your dashboard shows today, in miles." (CL3) |
| V6 | Moneda (CA18–CA24, RN7, CL5, CL6, CL14–CL16) | En un vehículo sin services, abrí "Agregar service" en español y en inglés. Cargá un service en USD por 120 y otro en ARS por 85000,50, y miralos en los dos idiomas. Cargá uno sin costo con USD elegido. Abrí "Agregar service" otra vez. Cambiá solo la moneda de uno de ARS 50.000. Cargá 1.000.000.000 con USD. Borrá el monto de uno con costo y volvé a editarlo. Mirá un service de v10 con costo | Sin services, ARS en español y USD en inglés (CA21). "US$ 120,00" y "$120.00"; "$ 85.000,50" y "ARS 85,000.50". El sin costo muestra "—", sin moneda (CA24, CL6), y en `psql` tiene `currency` en `NULL`. La moneda que viene elegida es la del último con costo (CA20, CL14). "US$ 50.000,00" (CL5). "El costo no puede superar US$ 999.999.999,99." (CL16). Sin costo, la de agregar (CL15). El de v10, en pesos (CA22) |
| V7 | Arranque desde v10 (CA6, CA22, FR-009, FR-013) | Con los datos de "Antes de publicar v11", reconstruí con v11 y mirá los dos services anotados y la cuenta de Ana. Corré el SQL de arriba | Ana en `es-AR`. El service con costo en `ARS`, y se ve "$ …" como antes; el sin costo con `currency` en `NULL` y "—" |
| V8 | La libreta (CA26, CA27, CL7, RN11, SC-007) | Con Ann en inglés, descargá la libreta de un vehículo con kilometraje actual de 52.300 km al 08/12/2026, tres services, uno en ARS, uno en USD, y "Qué se hizo" escrito en español. Con Ana en español, descargá la de AB 123 CD y comparala con la de v10. Abrilas en otro dispositivo | La de Ann dice "Service log", "Current mileage: 32,498 mi as of 12/08/2026", "Downloaded on" con MM/DD/YYYY, "3 services recorded", "Service #1", "Date", "Mileage", "Work done", "Cost", cada costo en su moneda, "Page 1 of 4", y "Qué se hizo" tal cual (CL7). El archivo, `guantera-…pdf` como siempre. La de Ana, igual a la de v10, salvo los costos en dólares con "US$" |
| V9 | Emails (CA25, RN10, CL8, CL26, SC-006) | Con Ann (inglés), pedí la recuperación de la contraseña desde "Recuperá tu contraseña" en español, y un cambio de email desde "My profile". Creá una cuenta en inglés. Mirá cada email en Mailpit | Llegan en inglés: "Reset your Guantera password", "Confirm your new Guantera email" y "Confirm your Guantera email", con los textos de la spec y el enlace solo en su renglón. El reenvío de CL26 (V2), en español |
| V10 | Todo en inglés (CA8, CA16, CA17, RN4, RN12, SC-002) | Con Ann, recorré todas las pantallas, ventanas, confirmaciones, avisos, globos, estados vacíos, la pantalla de "No encontramos lo que buscás.", los menús "Más acciones" y de la cuenta, y la carga de cada lista (con "Slow 4G"). Con TalkBack y VoiceOver en inglés, recorré "My vehicles", un vehículo, la ventana del service con la moneda y "My profile". Mirá la pestaña | Ningún texto en español, salvo "Guantera", las patentes, lo que escribió el dueño y el nombre "Español". El lector lee con la pronunciación del inglés, "Español" y "Español (Argentina)" con la del español, "Edit service from 03/15/2026 at 27,962 mi", "Currency" y la opción completa. La pestaña dice "Guantera" |
| V11 | 320 px, letra al 200 %, contraste y alto contraste (CA15, CL24, FR-015, SC-008) | En el celular de 320 px con la letra al 200 % y en Chrome de escritorio con un marco de 320 px al 200 % ([005]), en los dos idiomas: las pantallas sin sesión con el botón, "Mi perfil" con "Idioma", la ventana del service con un error de costo, las tarjetas con "1,242,742 mi" y las confirmaciones. Con la letra normal, a 320, 768 y 1.280 px. El contraste del selector y de las opciones. El alto contraste de Windows | Nada se desplaza de costado ni se corta. Con la letra normal, el selector y el monto en una fila desde 320 px; con la letra al 200 %, si no entran, el monto debajo a todo el ancho y el selector del ancho de su código. Los textos en inglés pasan de renglón entre palabras. Contraste de 4,5 a 1 o más. En alto contraste se ven el selector, su flecha y los radios |
| V12 | Tiempos (CA28, RN13, SC-004, SC-009) | En el celular de referencia, con datos móviles 4G y Guantera ya abierta, con cronómetro o grabando la pantalla: el botón sin sesión; elegir un idioma en "Mi perfil" hasta el aviso; guardar un service en inglés; abrir "My vehicles" con `carga-0001`; descargar su libreta de 100 services en inglés | El botón, al instante. "Mi perfil", menos de 1 s. Guardar y abrir, los tiempos de v10. La libreta, menos de 3 s |
| V13 | Prueba de 1.000 dueños (RN13, SC-009) | Como en v10: `npm run load:seed` en `server/` y k6 con `server/load/load-test.js` contra producción o un servidor igual (README) | k6 informa todos los umbrales en verde, también `language`; `http_req_failed` en 0 y `checks` en 100 %: ningún dueño recibió datos de otra cuenta |
| V14 | Español como en v10 (CA29, SC-009) | Con Ana en español, los escenarios de la [guía de v10](../010-acciones-vehiculo/quickstart.md), leídos con la tabla de abajo | Se cumplen igual |

SC-010 se cumple con V1–V14, en el celular y en la computadora, y con las verificaciones de abajo.

## Verificaciones que vienen de 010

T039–T112 de [tasks.md de 010](../010-acciones-vehiculo/tasks.md) se hacen sobre v11 con la [guía de 010](../010-acciones-vehiculo/quickstart.md), que incluye las que venían de 009 a 002. Les falta lo que dice "Cierre (2026-12-13)" de ese `tasks.md` (Assumptions de la spec):

- **T039–T045 (V2–V8 de v10)**: el celular y la tablet reales, con el dedo; TalkBack y VoiceOver; dos dispositivos reales, con el modo avión; el modo de alto contraste de Windows; y los tiempos en el celular de referencia;
- **T046–T112**: lo que dice el comienzo de "Verificaciones que vienen de 009" en ese archivo, menos lo que ya se probó en el recorrido del 2026-12-13. De T112 faltan Firefox, Safari y los celulares;
- **dos decisiones del dueño**: CL13 de v10 a 320 px con la letra al 200 %, con las tres opciones de "Pendiente del dueño" de ese `tasks.md`, y la patente en el registro de PostgreSQL al agregar una repetida (de v3).

Las que tienen textos se hacen en los dos idiomas: por ejemplo, la barra de acciones y "Más acciones" a 320 px con la letra al 200 % en inglés, junto con V11. Donde se pueda, se hacen junto con V1–V14: TalkBack y VoiceOver con V10, la letra "Grande" real con V11 y los tiempos con V12.

### Cómo leer los escenarios de v10 a v2 en v11

Las guías anteriores siguen sirviendo, en español. Cambia esto:

| En v10 a v2 | En v11 |
| --- | --- |
| La tarjeta de las pantallas sin sesión termina en su contenido | Suma al pie el botón "English" (o "Español") |
| "Mi perfil" con "Email", "Contraseña" y "Eliminar cuenta" | Suma "Idioma" antes de "Eliminar cuenta" |
| "Costo (opcional)" con "$" adentro del campo | El selector de moneda a la izquierda del monto, con "ARS" o "USD" |
| "El costo tiene que ser un monto en pesos, con hasta 2 decimales." y "El costo no puede superar $ 999.999.999,99." | "El costo tiene que ser un monto con hasta 2 decimales." y "El costo no puede superar $ 999.999.999,99." con ARS, o "US$ 999.999.999,99." con USD |
| Los costos como "$ 85.000,00" | Igual con ARS; "US$ 85.000,00" con USD |
| La libreta en español, con los costos en pesos | Igual, salvo los costos en dólares |
| La prueba de 1.000 dueños de v9 | Suma cuentas en inglés, services en USD y la acción `language` |
