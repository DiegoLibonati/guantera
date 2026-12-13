---
description: "Lista de tareas para implementar Guantera v11 — Inglés de Estados Unidos y moneda de cada service"
---

# Tasks: Guantera v11 — Inglés de Estados Unidos y moneda de cada service

**Input**: documentos de diseño en `specs/011-idiomas-monedas/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/api.md](./contracts/api.md), [contracts/ui.md](./contracts/ui.md) y [quickstart.md](./quickstart.md). Base: [tasks.md de v10](../010-acciones-vehiculo/tasks.md).

**Tests**: se incluyen. El plan los pide (Technical Context y research R20):

- **server**: Jest con `app.inject()` contra PostgreSQL real, con `countQueries` de `server/__tests__/__mocks__/db.mock.ts` para el conteo de sentencias. Son nuevos `language.route.test.ts` y los casos de la migración 0007, y cambian los de las rutas de cuentas, "Mi perfil", services, búsqueda, vehículos, emails y `GET /api/me`;
- **client**: Jest, Testing Library y jest-axe, con `renderAppStrict` para montar la app en una dirección y `setBrowserLanguages` para montarla en inglés. Son nuevos los de `LanguageProvider`, `useLanguage`, `LanguageStorageService`, `LanguageToggle`, `LanguageCard`, `CostField`, los helpers nuevos y la app en inglés, y cambian los de los helpers de formato, `texts`, las pantallas y el provider de la cuenta;
- una cobertura de 70 % o más en los dos paquetes.

En cada fase, los tests van primero y tienen que fallar antes de implementar, salvo los de verificación que marca la sección siguiente. Cada bug que aparezca lleva su test, que falla antes de corregirlo (CLAUDE.md).

**Organización**: las tareas están agrupadas por user story, así cada historia se puede implementar y probar por separado.

## Formato: `[ID] [P?] [Story] Descripción`

- **[P]**: se puede hacer en paralelo, porque toca otros archivos y no depende de tareas sin terminar. Dentro de una fase, vale después de las tareas de las que depende (Dependencies & Execution Order).
- **[Story]**: la user story de la tarea (US1 a US6, como en spec.md).
- Cada tarea dice la ruta exacta de sus archivos, desde la raíz del repo.

## Decisiones de esta lista

- **Las fases son las del plan.**
  - La Fase 1 (Setup) comprueba el punto de partida, deja en los documentos lo que decidió esta lista y prepara los datos de v10 (fase 0 del plan). v11 no suma dependencias.
  - La fase 1 del plan (Base) es la Fase 2 (Foundational).
  - Después va una fase por historia, en el orden de prioridad de la spec: US1, US2 y US3 (P1), US4 y US5 (P2), y US6 (P3).
  - La Fase 9 es el cierre (fase 8 del plan).
- **La moneda en los datos va en la base, no en US3** (cambio sobre el plan, T002). Desde la migración 0007, `services_currency_pair_check` rechaza un costo sin moneda: si las escrituras del server no la mandaran desde la misma fase, guardar un service con costo daría un error 500 hasta terminar US3, y los tests de las rutas fallarían. Además, la moneda la usan US3 y US4. Por eso la Fase 2 suma `currency` en el server (esquemas, DAOs y el par en `isNormalizedData`) y en el client (tipos, mocks y lo que manda el formulario). El formulario la manda desde su estado, que arranca con la del service o con `DEFAULT_CURRENCY[language]`. US3 suma el selector, `lastCurrency` y las pruebas de punta a punta.
- **El idioma de la cuenta no tiene ese problema**: `accounts.language` tiene `DEFAULT 'es-AR'`, así que la migración no rompe ningún `INSERT`. Todo lo del idioma en el server va en US2, y los emails en US5.
- **El "$" del campo de costo se va en la base**, con `costPrefix`, que el diccionario ya no tiene. Entre la Fase 2 y US3 el campo es solo el monto, y lo guardado queda en ARS.
- **Los títulos de los datos de la libreta pasan al contenido en la base.** `logbookPdfService` importa `texts` para "Fecha", "Kilometraje", "Qué se hizo" y "Costo", y con `texts` por idioma ya no puede hacerlo sin un idioma. Así que `buildLogbookContent(data, todayIso, language)` los arma desde la Fase 2 (R16), y US4 son las pruebas de la libreta en inglés (tests de verificación).
- **`LanguageProvider` crece por historia**:
  - Fase 2: siempre en `DEFAULT_LANGUAGE` (`"es-AR"`), con `setLanguage`;
  - US1: el idioma del navegador (`detectLanguage`) y `<html lang>`;
  - US2: lo recordado, con `LanguageStorageService`, primero que el navegador (R7).
- **Qué se ve en el navegador al final de cada fase** (plan: la app se puede usar al final de cada una):
  - Fase 2: lo mismo que en v10, en español, salvo los dos textos del costo y el campo de costo sin "$". Un service con USD (cargado por la API) ya se ve "US$ …".
  - Fase 3 (US1): con el navegador en inglés, todo en inglés, con millas y fechas de Estados Unidos, también con la sesión iniciada (todavía no hay idioma de la cuenta).
  - Fase 4 (US2): el botón al pie de las pantallas sin sesión, el idioma de la cuenta y la tarjeta "Idioma".
  - Fase 5 (US3): el selector de moneda y la moneda que viene elegida.
  - Fases 6 a 8 (US4 a US6): la libreta en inglés probada, los emails en el idioma de la cuenta, y nada nuevo a la vista en US6.
- **`useLanguage()` falla fuera de `LanguageProvider`**, como `useGuanteraContext()`, y `LanguageContext` se crea con `null`. En los tests:
  - `client/__tests__/__mocks__/render.mock.tsx` suma `LanguageProvider` en `renderWithProvider`, `renderApp` y `renderAppStrict`, en el orden de `App.tsx` (dentro de `MemoryRouter`, por fuera de `GuanteraProvider`);
  - suma `renderWithLanguage(ui)`, que monta un componente suelto dentro de `LanguageProvider`. Lo usan los tests que hoy llaman a `render(` directo y dibujan algo que usa `useLanguage()`.
- **jsdom dice que el navegador está en inglés** (`navigator.language` es `"en-US"` y `navigator.languages`, `["en-US", "en"]`). Con la detección de US1, todos los tests pasarían a inglés. Por eso T021 crea `client/__tests__/__mocks__/language.mock.ts` con `setBrowserLanguages(languages)`, y `client/__tests__/jest.setup.ts`, antes de cada test, deja `["es-AR"]`, vacía `localStorage` y vuelve `document.documentElement.lang` a `"es-AR"`. Un test en inglés llama a `setBrowserLanguages(["en-US"])` antes de montar; con la sesión iniciada, desde US2, además el mock de `GET /api/me` responde `language: "en-US"`.
- **`localStorage` va en un service** (cambio sobre el plan, T002). Leerlo y escribirlo es E/S, así que va en `client/src/services/languageStorageService.ts` (`LanguageStorageService.read()` y `write(language)`, cada uno dentro de un `try`), y el idioma del navegador lo interpreta el helper puro `client/src/helpers/detectLanguage.ts`.
- **Los errores se guardan como claves.** `UpdateMileagePage` y `EditPlatePage` guardan en su estado el texto del error (`setError(texts[result.error])`, `setError(texts.plateTaken)`), no su clave. Al pasar a `useLanguage()` (T020) guardan la clave y arman el texto al dibujar, como las pantallas sin sesión, así el mensaje sale en el idioma que se ve (R6).
- **Tests de verificación.** Algunos comprueban algo que ya hace otra tarea, y pueden pasar de entrada:
  - los de la app en inglés (T024): la base ya dibuja todo con `useLanguage()` y los helpers con el idioma;
  - los de la moneda que se muestra (en T039), que ya hacen `formatCost` y la base;
  - los de la libreta en inglés (T043);
  - los de jest-axe, `lang` y el título de la pestaña (T048).

  Si alguno falla, es un bug: se corrige con ese test, que falló antes (CLAUDE.md).
- **Lo que jsdom no dibuja** no tiene test de Jest: la fila de moneda y monto, los textos en inglés a 320 px con la letra al 200 % y `--cost-amount-min-width`. Se mide en Chrome (T050), como T032 de 010.
- **Comprobado al armar las tareas**, con el código de la rama:
  - importan `texts` 48 archivos de `client/src`:
    - 20 componentes: `AccountMenu`, `AppHeader`, `AuthCard`, `BackLink`, `ConfirmDialog`, `DateField`, `MileageCard`, `Paginator`, `PasswordField`, `ProfileSkeleton`, `ScreenAlert`, `ServiceRecordFilters`, `ServiceRecordItem`, `SkeletonList`, `Toast`, `VehicleActions`, `VehicleCard`, `VehicleMenu`, `Window` y `WorkDoneField`;
    - 18 páginas: todas las de `client/src/pages/`;
    - 3 rutas: `AccountRoute`, `GuestRoute` y `VehicleRoute`;
    - 6 helpers: `buildLogbookContent`, `formatCost`, `formatDeleteVehicleText`, `formatFilterCount`, `formatLastRecord` y `formatRecordCount`;
    - `services/logbookPdfService.ts`;
  - de los tests, solo `client/__tests__/constants/texts.test.ts` y `client/__tests__/assets/fonts.test.ts` importan `texts`, y `fonts.test.ts` usa solo `texts.appName`. 33 archivos de `client/__tests__/components/` y `client/__tests__/pages/` montan con `render(` directo;
  - `texts.test.ts` tiene un `describe` por versión con los textos exactos en español, uno de textos que ya no existen ("removed texts") y el control de [007] de caracteres usados como ícono (`describe("without characters used as icons …")`);
  - `formatKm` y `parseKm` no importan `texts`: escriben " km" y devuelven claves de error. `ServiceRecordFormPage` completa el kilometraje con `groupThousands(record.km)` y el costo con `formatCost(record.costCents)`, con `suffix={texts.kmSuffix}` y `prefix={texts.costPrefix}`. `UpdateMileagePage` usa `groupThousands` y `parseKm`;
  - `client/index.html` tiene `lang="es-AR"` y `<title>Guantera</title>`, y `client/__tests__/styles/global.test.ts` ya lee `index.html`;
  - no hay un test que liste todos los íconos de la app (contracts/ui.md, "Íconos", corregido en T002);
  - en el server, cada ruta serializa con su esquema de respuesta, que descarta las propiedades que no tiene: `language`, `currency` y `lastCurrency` tienen que estar en `MeSchema`, `ServiceRecordSchema` (que también usa `vehicle.schema.ts` para la libreta) y `VehicleRecordsPageSchema`, o no llegan al client;
  - `isNormalizedData` (`server/src/services/service_record.service.ts`) mira solo la fecha y "Qué se hizo";
  - insertan services con costo por SQL: las dos sentencias con `i * 100` de `server/__tests__/__mocks__/session.mock.ts`, la de `server/__tests__/routes/service_record.route.test.ts` (con `100`), el helper de `server/__tests__/routes/vehicle.route.test.ts` (con el costo en `$5`) y `server/load/seed.ts`. La de `concurrency.route.test.ts` inserta `NULL` y no cambia. Mandan `costCents` en el cuerpo `concurrency`, `devices`, `service_record`, `service_search` y `vehicle` (`server/__tests__/routes/`), y `server/load/load-test.js`;
  - `MailService.sendConfirmationEmail(to, token)`, `sendPasswordResetEmail(to, token)` y `sendEmailChangeEmail(to, token)`. Los llaman `deliverConfirmation` (`account.service.ts`, para el alta y el reenvío), `PasswordResetService.deliver` (con `PendingReset { email, emailKey, token, reservedAt, ip }`) y `profile.service.ts`. `AccountDAO.renewConfirmLink` y `setResetLink` devuelven `Promise<string | null>` con `RETURNING id`, y `SessionAccount` es `{ id, email }`;
  - `server/src/routes/profile.route.ts` tiene `GET /me/profile`, los dos `POST` del cambio de email y `PUT /me/password`. El alta (`account.route.ts`) usa `CredentialsBody`, el mismo esquema que iniciar sesión;
  - v10 cerró con el chunk inicial en 114,07 kB con gzip, el CSS en 5,83 kB, 2.130 tests en 106 suites en `client/` y 668 tests en 42 suites en `server/`.
- **Datos de prueba del agente**: los crea la primera tarea en Chrome (T050), y T055 usa los mismos y los elimina al terminar. Si T050 se hace en otra sesión, T055 los crea otra vez. Son dos cuentas propias, creadas por la API con su idioma y confirmadas con Mailpit, con contraseñas al azar que no se anotan:
  - `ana.v11@guantera.test`, en `es-AR`, con AB 123 CD (37 services de varios años, con costos en ARS y en USD y algunos sin costo), A 123 BCD sin services, y un vehículo con un service de 45.001 km, otro de 12.573 km y el kilometraje actual en 52.300 km al 08/12/2026;
  - `ann.v11@guantera.test`, en `en-US`, con un vehículo sin services.

  No se tocan las cuentas del dueño.
- **El server de desarrollo con v11**: al arrancar aplica la migración 0007 a la base del dueño. Antes de eso, el dueño tiene que haber hecho T003. Si no está marcada cuando el agente llega a T050 o T055, el agente usa la imagen de producción con `-p guantera-prod-check` y su propia base, o deja esas tareas para otra sesión.
- **Quién hace cada tarea**:
  - el agente de `/speckit-implement` hace T001, T002 y T004–T055, y T146;
  - T050 y T055 necesitan Chrome de escritorio, con Claude in Chrome o sin ventana por CDP ([010]), y Mailpit;
  - T003, T056–T145 las hace el dueño.

## Reglas que valen para todas las tareas

Siguen todas las [reglas de la lista de v10](../010-acciones-vehiculo/tasks.md#reglas-que-valen-para-todas-las-tareas), que incluyen las de v9 a v4:

- Node 22 en `client/` y Node 24 en `server/`, con Docker corriendo para sus tests;
- fin de línea LF;
- sin comentarios y sin secretos;
- convenciones del client y del server, y CSS con variables, medidas solo en `rem`;
- tests del client en inglés, con los servicios mockeados con `apiOk`, `apiHttpError`, `apiNetworkError` y `deferred()`;
- direcciones en inglés, sin `/` como destino;
- commits del dueño.

Lo que suma v11:

- **Textos**: los de "Textos de la interfaz" de la spec, tal cual, en los dos diccionarios, con las claves de [contracts/ui.md](./contracts/ui.md#textos). Ningún componente ni página importa `texts`: lo toma de `useLanguage()`.
- **Formatos**: con los helpers propios y el idioma, nunca con `Intl`, `toLocaleString` ni `toFixed` para mostrar.
- **Distancias**: el server recibe y guarda kilómetros. Las millas existen solo en el client.
- **Server**: ningún código nuevo en `codes.constant.ts`: lo nuevo usa `invalidPayload`, `noSession` y `sessionClosed`. Los códigos y los mensajes salen de sus constantes, nunca literales en `src/`.
- **Sistema visual**: una sola variable nueva, `--cost-amount-min-width`, en `client/src/styles/global.css`. Sin colores nuevos ([004], [008]).
- **Íconos**: con `Icon` y `lucide-react` ([007]): `Languages` en `LanguageToggle` y `ChevronDown` en el selector de moneda.
- **Direcciones**: ninguna nueva. `GuanteraRouter.addresses.test.tsx` no cambia.
- **Formato**: antes de dar por terminada una tarea, `npm run lint` tiene que pasar en el paquete que tocó, y los `.css` cambiados, `npx prettier --check`.
- **Commits**: el dueño commitea a mano. Ninguna tarea commitea.

---

## Fase 1: Setup (infraestructura compartida)

**Propósito**: confirmar que la rama parte de un estado sano, dejar en los documentos de diseño lo que decidió esta lista y guardar los datos de v10 que piden V7 y V8.

- [ ] T001 Comprobar el punto de partida en la rama `011-idiomas-monedas`, antes de cambiar nada:
  - `npm run lint`, `npm run type-check` y `npm test` en `client/` (Node 22) y en `server/` (Node 24, con Docker corriendo);
  - `npm run build` en `client/`: anotar el peso con gzip del chunk inicial (`index-*.js`) y del CSS. Es la base para comparar en T051; v10 cerró con 114,07 kB y 5,83 kB;
  - `sh .husky/pre-commit` desde la raíz, sin nada en el área de preparación (`git diff --cached --quiet`): pasa.

  Si algo falla antes de empezar, se avisa al dueño y no se arregla dentro de esta lista sin que lo decida.
- [X] T002 [P] Pasar a los documentos de diseño lo que se comprobó y se decidió al armar esta lista (ver "Decisiones de esta lista"):
  - [plan.md](./plan.md), "Fases de implementación": la moneda en las escrituras y lecturas va en la base; `LanguageProvider` siempre en español en la base y lo recordado en US2; el "$" del campo se va con `costPrefix`; los títulos de la libreta pasan al contenido en la base; US3 en el server es solo `lastCurrency`, y US4 son las pruebas;
  - [research.md](./research.md): R3, por qué la moneda va con la migración; R9, que no hay un test que liste los íconos; R20, las utilidades de test del idioma;
  - [contracts/ui.md](./contracts/ui.md): `useLanguage()` falla fuera del provider; `LanguageStorageService` y `detectLanguage`; el espacio de la fila de moneda y monto es `var(--space-2)`, porque no existe `--field-gap`; y "Íconos".

  Hecha el 2026-12-13, al armar esta lista.
- [ ] T003 (lo hace el dueño, con v10 corriendo y antes de que el server de desarrollo arranque con v11) Los datos de "Antes de publicar v11" de [quickstart.md](./quickstart.md#datos-de-prueba): en la cuenta de Ana, anotar dos services de AB 123 CD, uno con costo y otro sin costo, y descargar con v10 la libreta de AB 123 CD y guardarla. Son para V7 y V8 (T062 y T063).

---

## Fase 2: Foundational (requisitos que bloquean todo)

**Propósito**: la base (fase 1 del plan):

- la migración 0007, y la moneda en las escrituras y lecturas de services, en el server y en el client;
- los dos diccionarios y su tipo;
- `LanguageProvider` y `useLanguage()`, siempre en español por ahora;
- los helpers de formato con el idioma y la moneda;
- el paso de los 48 archivos a `useLanguage()` y a los helpers nuevos.

**⚠️ CRITICAL**: ninguna historia puede empezar hasta terminar esta fase.

### Server

- [ ] T004 [P] Primero, en `server/__tests__/migrations/migrate.test.ts`, la migración 0007 sobre una base de v10 (research R20). Falla porque el archivo no existe. Con una base migrada hasta 0006, una cuenta y dos services, uno con costo y otro sin costo:
  - al aplicar las pendientes, la cuenta queda con `language = 'es-AR'` (CA6), el service con costo con `currency = 'ARS'` (CA22) y el sin costo con `currency` en `NULL`;
  - los `CHECK` rechazan `language = 'pt-BR'`, `currency = 'EUR'`, un costo sin moneda y una moneda sin costo (`services_currency_pair_check`);
  - una cuenta nueva sin `language` queda en `'es-AR'`;
  - `schema_migrations` tiene `0007_idiomas_monedas.sql` una sola vez, y aplicar otra vez no hace nada.
- [ ] T005 `server/migrations/0007_idiomas_monedas.sql`, tal cual [data-model.md](./data-model.md#migración-0007), en este orden:

  ```sql
  ALTER TABLE accounts
    ADD COLUMN language text NOT NULL DEFAULT 'es-AR'
      CHECK (language IN ('es-AR', 'en-US'));

  ALTER TABLE services
    ADD COLUMN currency text CHECK (currency IN ('ARS', 'USD'));

  UPDATE services SET currency = 'ARS' WHERE cost_cents IS NOT NULL;

  ALTER TABLE services
    ADD CONSTRAINT services_currency_pair_check
      CHECK ((cost_cents IS NULL) = (currency IS NULL));
  ```

  En la misma tarea, todo lo que inserta services con costo por SQL suma `currency` (research R3):
  - las dos sentencias con `i * 100` de `server/__tests__/__mocks__/session.mock.ts`: `currency` `'ARS'`;
  - la de `server/__tests__/routes/service_record.route.test.ts` con costo `100`: `'ARS'`;
  - el helper de `server/__tests__/routes/vehicle.route.test.ts`: la moneda como parámetro, `'ARS'` con costo y `NULL` sin costo;
  - `server/load/seed.ts`: `'ARS'` en los que tienen costo (T049 los alterna con USD).

  Pasa T004.
- [ ] T006 [P] Tipos, constantes y esquemas del server ([data-model.md](./data-model.md#constantes-y-tipos), [contracts/api.md](./contracts/api.md#capas-del-server)):
  - `server/src/types/app.ts`: `Language = "es-AR" | "en-US"`, `Currency = "ARS" | "USD"`, y `currency: Currency | null` en `ServiceRecord` y `ServiceRecordData`;
  - `server/src/constants/vars.constant.ts`: `LANGUAGES` (`["es-AR", "en-US"]`) y `CURRENCIES` (`["ARS", "USD"]`);
  - `server/src/schemas/account.schema.ts`: `LanguageString`, la unión de los dos literales de `LANGUAGES` (la usan US2 y US5);
  - `server/src/schemas/service_record.schema.ts`: `CurrencyString`, la unión de `CURRENCIES`; `currency: Type.Union([CurrencyString, Type.Null()])`, obligatoria, en el cuerpo del alta y de la edición (`recordFields`) y en `ServiceRecordSchema`, que usan también la búsqueda y `vehicle.schema.ts`.
- [ ] T007 [P] Primero, los tests de las rutas de services con la moneda ([contracts/api.md](./contracts/api.md#alta-y-edición-de-un-service--cambian)). Fallan hasta T008:
  - `server/__tests__/routes/service_record.route.test.ts`:
    - el alta con `costCents: 12000, currency: "USD"` responde el service con `"USD"`, y en la base queda `'USD'`;
    - el alta sin costo con `currency: null` queda en `NULL`;
    - la edición que cambia solo la moneda deja el mismo `costCents` y `'USD'` (CL5);
    - el alta repetida con el mismo `requestId` y otra moneda devuelve la guardada;
    - `GET .../services/:serviceId` trae `currency`;
    - `400 invalidPayload` sin `currency`, con `"EUR"`, con costo y `currency: null`, y sin costo y `currency: "ARS"` (CL6), sin llegar a la base;
  - `server/__tests__/routes/service_search.route.test.ts`: cada service de `records` trae su `currency`;
  - `server/__tests__/routes/vehicle.route.test.ts`: `GET /api/vehicles/:vehicleId` trae `currency` en cada service;
  - los cuerpos de `concurrency.route.test.ts` y `devices.route.test.ts` (`server/__tests__/routes/`) suman `currency`;
  - el conteo de sentencias de cada uno, igual que en v10.
- [ ] T008 La moneda en las escrituras y lecturas de services ([data-model.md](./data-model.md#moneda-de-cada-service)):
  - `server/src/daos/service_record.dao.ts`: `create` suma `currency` al `INSERT`, al `RETURNING`, al `SELECT` del reintento con el mismo `requestId` y a `findByRequestId`; `update` suma `currency = $8` y la devuelve; `findById` y los services de `search` (`'currency', s.currency` en los `json_build_object`). Las subidas del kilometraje de v9 y los bloqueos no cambian;
  - `server/src/daos/vehicle.dao.ts`: `findById` (libreta) suma `currency` a cada service;
  - `server/src/services/service_record.service.ts`: `isNormalizedData` exige además `(data.costCents === null) === (data.currency === null)`;
  - `server/src/controllers/service_record.controller.ts`: pasa `currency` del cuerpo.

  Pasan T004 y T007, y `npm test` en `server/` está en verde.

### Client

- [ ] T009 [P] Primero, `client/__tests__/constants/texts.test.ts` con los dos diccionarios ([contracts/ui.md](./contracts/ui.md#textos), research R18). Falla hasta T010:
  - cada `it.each` de cada versión pasa a mirar `texts["es-AR"][key]` y suma el inglés de esa fila de la tabla "Textos de la interfaz" de la spec, tal cual, en `texts["en-US"][key]`; las funciones, con los mismos datos de ejemplo en los dos idiomas;
  - `describe("v11 texts")`: los ocho que se agregan, en los dos idiomas, y los que cambian: `costInvalid`, `costTooHigh("US$ 999.999.999,99")` ("El costo no puede superar US$ 999.999.999,99.") y `costTooHigh("$999,999,999.99")` ("Cost can't be more than $999,999,999.99."), `kmSuffix`, `kmTooHigh`, `mileageHint` y `dateHint`;
  - "removed texts": `costPrefix` no está en ninguno de los dos;
  - los dos diccionarios tienen las mismas claves, y cada función recibe la misma cantidad de datos (`length`);
  - ningún texto vacío, y ninguna función devuelve un texto vacío con datos de ejemplo;
  - el control de caracteres usados como ícono y de emojis de [007], en los dos diccionarios;
  - `client/__tests__/assets/fonts.test.ts`: `texts["es-AR"].appName`, que es igual en los dos.
- [ ] T010 Los tipos y los dos diccionarios:
  - `client/src/types/app.ts`: `Language`, `Currency` y `Texts`. `Texts` sale del tipo del diccionario en español, con los textos como `string` y cada función con sus mismos parámetros; `currency: Currency | null` en `ServiceRecord` y `ServiceRecordData`, y `currency: Currency` en `ServiceRecordFormValues`;
  - `client/src/constants/texts.ts`: exporta `texts: Record<Language, Texts>`. El español es el de v10 con los cambios de [contracts/ui.md](./contracts/ui.md#textos) (los ocho nuevos, los seis que cambian y sin `costPrefix`), y el inglés se copia tal cual de la tabla de la spec, con `satisfies Texts`: si le falta un texto, no compila (CL10).

  Pasa T009. Hasta T019 y T020, `npm run type-check` falla en los archivos que importan `texts`.
- [ ] T011 [P] Primero, `client/__tests__/contexts/LanguageProvider.test.tsx` y `client/__tests__/hooks/useLanguage.test.tsx`, nuevos. Fallan porque no existen:
  - sin nada más, `language` es `"es-AR"` y `texts` es `texts["es-AR"]`;
  - `setLanguage("en-US")` cambia `language` y `texts` en el mismo dibujo, sin volver a montar los hijos: un campo con texto escrito y el foco sigue igual (RN3, CL25);
  - `useLanguage()` fuera de `LanguageProvider` lanza un error, como `useGuanteraContext()`.
- [ ] T012 El provider del idioma ([contracts/ui.md](./contracts/ui.md#languageprovider-y-uselanguage-nuevos)):
  - `client/src/constants/vars.ts`: `LANGUAGE_STORAGE_KEY = "guantera-language"`, `DEFAULT_LANGUAGE = "es-AR"`, `LANGUAGES`, `CURRENCIES` (`["ARS", "USD"]`), `DEFAULT_CURRENCY = { "es-AR": "ARS", "en-US": "USD" }` y `KM_PER_MILE_MILLIONTHS = 1_609_344`. `KM_MAX` y `COST_MAX_CENTS` no cambian;
  - `client/src/types/contexts.ts`: `LanguageContextValue { language; texts; setLanguage }`;
  - `client/src/contexts/LanguageContext/LanguageContext.tsx` (`createContext<LanguageContextValue | null>(null)`) y `LanguageProvider.tsx`, con `useState(DEFAULT_LANGUAGE)` por ahora (US1 y US2 suman el resto);
  - `client/src/hooks/useLanguage.tsx`, que falla fuera del provider;
  - `client/src/App.tsx`: `HashRouter > LanguageProvider > GuanteraProvider > NoticeProvider > GuanteraRouter`;
  - `client/__tests__/__mocks__/render.mock.tsx`: `LanguageProvider` en `renderWithProvider`, `renderApp` y `renderAppStrict`, dentro de `MemoryRouter` y por fuera de `GuanteraProvider`, y `renderWithLanguage(ui)`.

  Pasa T011.
- [ ] T013 [P] Primero, los helpers de números y fechas con el idioma ([contracts/ui.md](./contracts/ui.md#formatos), research R11). Fallan hasta T017:
  - `client/__tests__/helpers/groupThousands.test.ts`: 45000 da "45.000" y "45,000"; 1000, "1.000" y "1,000"; 999, "999" en los dos;
  - `client/__tests__/helpers/formatDate.test.ts`: `"2026-03-15"` da "15/03/2026" y "03/15/2026";
  - `client/__tests__/helpers/parseDate.test.ts`: en inglés, "03/15/2026" es el 15 de marzo y "15/03/2026" es `dateInvalid` (CL4); vacío, `dateRequired`; posterior a hoy, `dateFuture`. El español, como en v10.
- [ ] T014 [P] Primero, los helpers de distancias ([contracts/ui.md](./contracts/ui.md#formatos), research R12). Fallan hasta T017:
  - `client/__tests__/helpers/kmToMiles.test.ts` y `milesToKm.test.ts`, nuevos: 45.000 km son 27,962 mi; 52.300, 32,498; 72.420, 45,000; 12.573, 7,813, con el medio hacia arriba (CL22); 2.000.000 km, 1,242,742 mi; 30,000 mi son 48.280 km; 1,242,742 mi, 1.999.999 km; 1,242,743 mi, 2.000.001 km. Ida y vuelta: para varios números de millas, `kmToMiles(milesToKm(mi)) === mi` (SC-003);
  - `client/__tests__/helpers/formatKm.test.ts` pasa a `formatDistance.test.ts`: 45000 da "45.000 km" y "27,962 mi";
  - `client/__tests__/helpers/toDisplayDistance.test.ts`, nuevo: 45000 da "45.000" y "27,962";
  - `client/__tests__/helpers/parseKm.test.ts` pasa a `parseDistance.test.ts`, que devuelve kilómetros:
    - en español, "45000" y "45.000" son 45000, y "45,000" es `kmInvalid` (CL21);
    - en inglés, "45000" y "45,000" son 72.420 km, "30,000" son 48.280 km, y "45.000" y "45.5" son `kmInvalid` (CL21, CA13);
    - "1,242,742" son 1.999.999 km y "1,242,743" es `kmTooHigh` (CA12); en español, "2.000.001" es `kmTooHigh`;
    - vacío, `kmRequired`.
- [ ] T015 [P] Primero, los helpers de montos ([contracts/ui.md](./contracts/ui.md#formatos), research R15). Fallan hasta T017:
  - `client/__tests__/helpers/formatAmount.test.ts`, nuevo: 8500050 da "85.000,50" y "85,000.50"; 12000, "120,00" y "120.00";
  - `client/__tests__/helpers/formatCost.test.ts`: con la tabla de RN7, ARS "$ 85.000,50" y "ARS 85,000.50", USD "US$ 120,00" y "$120.00" (CA18, CA19); sin costo, "—" en los dos (CA24); el máximo, "$ 999.999.999,99", "US$ 999.999.999,99", "ARS 999,999,999.99" y "$999,999,999.99" (CL16);
  - `client/__tests__/helpers/parseCost.test.ts`: el español como en v10; en inglés, "85,000.50", "85000.50" y "85000,50" son 8500050, y "85.000,50" es `costInvalid` (Assumptions); más del máximo, `costTooHigh`; vacío, `null` sin error.
- [ ] T016 [P] Primero, los helpers que arman textos, la validación del formulario y el contenido de la libreta, en los dos idiomas, con los textos de la tabla de la spec. Fallan hasta T017:
  - `client/__tests__/helpers/formatLastRecord.test.ts`, `formatRecordCount.test.ts`, `formatFilterCount.test.ts` y `formatDeleteVehicleText.test.ts`: reciben `language`, con fechas, distancias y números del idioma;
  - `client/__tests__/helpers/validateServiceRecordForm.test.ts`: recibe `language`; en inglés lee la fecha, el kilometraje en millas (devuelve kilómetros) y el costo del inglés; el resultado trae `currency`, la elegida si hay monto y `null` si el monto está vacío (CL6);
  - `client/__tests__/helpers/buildLogbookContent.test.ts`: recibe `language`. En español, el contenido es el de v10, más los títulos de los datos de cada hoja ("Fecha", "Kilometraje", "Qué se hizo" y "Costo"), y un costo en USD dice "US$ …" (CA27).
- [ ] T017 Los helpers ([contracts/ui.md](./contracts/ui.md#formatos), research R11, R12, R15, R16), hasta que pasen T013–T016:
  - cambian y reciben `language`: `groupThousands`, `formatDate`, `parseDate`, `parseCost`, `formatCost(costCents, currency, language)`, `formatLastRecord`, `formatRecordCount`, `formatFilterCount`, `formatDeleteVehicleText`, `validateServiceRecordForm(values, todayIso, language)` y `buildLogbookContent(data, todayIso, language)`. Los que arman textos toman `texts[language]`;
  - nuevos: `kmToMiles` (`Math.floor((km * 2_000_000 + KM_PER_MILE_MILLIONTHS) / (2 * KM_PER_MILE_MILLIONTHS))`), `milesToKm` (`Math.floor((mi * 2 * KM_PER_MILE_MILLIONTHS + 1_000_000) / 2_000_000)`), `formatDistance`, `toDisplayDistance`, `parseDistance` (convierte y después aplica `KM_MAX`) y `formatAmount`, en `client/src/helpers/`, uno por archivo;
  - se van `formatKm` y `parseKm`, con sus tests (reemplazados en T014);
  - `LogbookContent` (`client/src/types/app.ts`) suma los títulos de los datos de cada hoja, y `buildLogbookContent` los arma.
- [ ] T018 La moneda en los datos de prueba del client:
  - `client/__tests__/__mocks__/vehicle.mock.ts` y `vehicleServer.mock.ts`: cada service con costo, `currency: "ARS"`, y sin costo, `null`;
  - los tests que arman services con `costCents` a mano (diez archivos de `client/__tests__/`) suman `currency`;
  - `client/__tests__/services/vehicleService.test.ts`: el alta y la edición mandan `currency` en el cuerpo.

  `client/src/services/vehicleService.ts` no cambia: manda el `ServiceRecordData` que recibe.
- [ ] T019 [P] Los 20 componentes que importan `texts` pasan a `const { texts, language } = useLanguage()` (los que no usan `language`, solo `texts`), en `client/src/components/`, y llaman a los helpers con `language`:
  - `DateField`: la pista y la lectura con el formato del idioma; en el celular, el texto encima del calendario con `formatDate(…, language)` (R11);
  - `ServiceRecordItem`: fecha, distancia y `formatCost(record.costCents, record.currency, language)`; los nombres de "Editar" y "Eliminar" con la fecha y la distancia del idioma (CA17);
  - `VehicleCard`, `MileageCard`, `Paginator` y `ServiceRecordFilters`: fechas, distancias y contadores con el idioma;
  - el resto, solo `texts`.

  Sus tests en `client/__tests__/components/` montan con `renderWithLanguage` (o las utilidades de la app) y pasan sin cambiar lo que comprueban, salvo el costo de `ServiceRecordItem.test.tsx`, que suma la moneda.
- [ ] T020 [P] Las 18 páginas, las 3 rutas y la libreta, con `useLanguage()` y los helpers con `language`:
  - `client/src/pages/*/` y `client/src/router/AccountRoute.tsx`, `GuestRoute.tsx` y `VehicleRoute.tsx`;
  - `ServiceRecordFormPage`:
    - el kilometraje se completa con `toDisplayDistance(record.km, language)` (US1 suma `resolveKm`);
    - el costo, con `formatAmount(record.costCents, language)`, y el `TextField` del costo pierde `prefix` (se fue `costPrefix`);
    - `currency` en el estado, que arranca con `record?.currency ?? DEFAULT_CURRENCY[language]`, y se guarda la que devuelve `validateServiceRecordForm`;
    - el error `costTooHigh` se arma con `texts.costTooHigh(formatCost(COST_MAX_CENTS, values.currency, language))`;
  - `UpdateMileagePage`: completa con `toDisplayDistance` y lee con `parseDistance`, con el sufijo `texts.kmSuffix`;
  - `UpdateMileagePage` y `EditPlatePage`: el estado del error guarda la clave, no el texto (ver "Decisiones de esta lista");
  - `VehiclePage`: `buildLogbookContent(data, todayIso, language)`;
  - `client/src/services/logbookPdfService.ts`: no importa `texts` y dibuja los títulos que trae el contenido (R16).

  Sus tests en `client/__tests__/pages/` y `client/__tests__/router/`, y `client/__tests__/services/logbookPdfService.test.ts`, pasan sin cambiar lo que comprueban, salvo:
  - los dos textos del costo;
  - el campo de costo sin "$";
  - el cuerpo del alta y de la edición, que suma `currency`.

**Checkpoint**: `npm run lint`, `npm run type-check` y `npm test` en `client/` y en `server/` en verde, y `grep -rln "constants/texts\"" client/src/components client/src/pages client/src/router client/src/services` no encuentra nada. La app se ve como v10, salvo el campo de costo sin "$" y los dos textos del costo.

---

## Fase 3: User Story 1 — Usar Guantera en inglés, con millas y fechas de Estados Unidos (Priority: P1) 🎯 MVP

**Goal**: con el navegador en inglés, Guantera se ve entera en inglés, con fechas MM/DD/YYYY, coma de miles y millas, al leer y al escribir; un número de millas que no cambió conserva los kilómetros guardados (fase 2 del plan; FR-001–FR-004, FR-014; CA1, CA8–CA14, CA17; CL1–CL4, CL12, CL13, CL17, CL21, CL22).

**Independent Test**: con el navegador en inglés, abrir Guantera por primera vez, crear una cuenta, agregar un vehículo, cargar y editar services en millas, actualizar el kilometraje y recorrer todas las pantallas, ventanas, confirmaciones, avisos y globos.

### Tests para User Story 1

- [ ] T021 [P] [US1] Las utilidades del idioma del navegador y la detección (research R7, R20). Fallan hasta T025:
  - `client/__tests__/__mocks__/language.mock.ts`, nuevo: `setBrowserLanguages(languages: readonly string[] | undefined, language?: string)`, que redefine `navigator.languages` y `navigator.language` (`configurable`);
  - `client/__tests__/jest.setup.ts`: antes de cada test, `setBrowserLanguages(["es-AR"])`, `localStorage.clear()` y `document.documentElement.lang = "es-AR"`;
  - `client/__tests__/helpers/detectLanguage.test.ts`, nuevo: `["en-US"]`, `["en-GB"]`, `["en"]` y `["EN-us"]` dan `"en-US"` (CL1); `["es-AR"]`, `["pt-BR"]` y `["pt-BR", "en-US"]` dan `"es-AR"` (CL2, CL17); sin lista, usa `navigator.language`; sin nada, `"es-AR"`;
  - `client/__tests__/contexts/LanguageProvider.test.tsx`: con `["en-GB"]`, el primer dibujo ya está en inglés (nunca se ve el español antes); `document.documentElement.lang` sigue al idioma, también después de `setLanguage`.
- [ ] T022 [P] [US1] Primero, `client/__tests__/helpers/resolveKm.test.ts`, nuevo (research R12, FR-014). Falla hasta T026:
  - en inglés, con 45.001 km guardados, "27,962" y "27962" (lo que se ve: `kmToMiles(45001)` es 27.962) devuelven 45.001, aunque `milesToKm(27962)` da 45.000 (CL12, CL13); "27,963" devuelve `milesToKm(27963)`, 45.002;
  - sin kilómetros guardados, lo mismo que `parseDistance`;
  - en español, devuelve lo que lee, y los errores son los de `parseDistance`.
- [ ] T023 [P] [US1] Primero, las ventanas en inglés, con `setBrowserLanguages(["en-US"])`. Fallan hasta T027:
  - `client/__tests__/pages/ServiceRecordFormPage.test.tsx`, `describe("in English")`:
    - el kilometraje con el sufijo "mi", la fecha con "MM/DD/YYYY";
    - "03/15/2026" y "30,000" mandan `date: "2026-03-15"` y `km: 48280` (CA10);
    - "1,242,743" muestra "Mileage can't be more than 1,242,742 mi." y no manda nada; "1,242,742" manda 1.999.999 (CA12);
    - "45.5" muestra "Mileage must be a whole number, with no decimals." (CA13), y "15/03/2026", "That date isn't valid. Use the MM/DD/YYYY format." (CL4);
    - al editar un service de 45.001 km, el campo dice "27,962", y cambiar solo "Work done" manda `km: 45001`, no 45.000 (CL12);
  - `client/__tests__/pages/UpdateMileagePage.test.tsx`, `describe("in English")`: la pista "What your dashboard shows today, in miles." (CL3); con 45.001 km, el campo dice "27,962", y "Save" sin tocarlo manda `km: 45001` con la fecha de hoy (CL13); el límite, como en el formulario.
- [ ] T024 [P] [US1] `client/__tests__/router/GuanteraRouter.english.test.tsx`, nuevo: la app montada en inglés con `renderAppStrict` y `setBrowserLanguages(["en-US"])` (CA1, CA8, CA9, CA11, CA14, CA17). Es de verificación (ver "Decisiones de esta lista"):
  - **CA1**: sin sesión, la primera pantalla dice "Log in"; con `["pt-BR"]`, "Iniciá sesión";
  - **CA8**: en cada pantalla y ventana, armar la lista de los textos en español que no son iguales en inglés (los de tipo `string` de `texts["es-AR"]`, de 4 caracteres o más) y comprobar que ninguno aparece en `document.body.textContent` ni en los atributos `aria-label`, `title` y `placeholder`:
    - iniciar sesión, crear cuenta, recuperar la contraseña, "Confirmá tu email", los tres enlaces de los emails y "No encontramos lo que buscás.";
    - "My vehicles" con y sin vehículos, un vehículo con services y sin services, con el menú "More actions" abierto;
    - "Add service" y "Edit service" con errores, la confirmación de eliminar un service y un vehículo, "Update mileage", "Edit plate" y "Add vehicle";
    - "My profile" con sus tres ventanas, y el menú de la cuenta abierto;
  - **CA9 y CA17**: un service del 2026-03-15 a 45.000 km muestra "03/15/2026" y "27,962 mi", y su botón se llama "Edit service from 03/15/2026 at 27,962 mi";
  - **CA11**: el kilometraje actual, el último service y las tarjetas de "My vehicles", en millas;
  - **CA14**: con 35 services, "Page 1 of 4" y "All years", y al buscar, "Showing 10 of 35 services".

### Implementación de User Story 1

- [ ] T025 [US1] La detección ([contracts/ui.md](./contracts/ui.md#languageprovider-y-uselanguage-nuevos), research R7):
  - `client/src/helpers/detectLanguage.ts`: `detectLanguage(languages, language)` con `/^en(-|$)/i` sobre el primero de la lista (o `language` si no hay lista);
  - `client/src/contexts/LanguageContext/LanguageProvider.tsx`: el estado inicial sale de `detectLanguage(navigator.languages, navigator.language)`, calculado una sola vez, antes del primer dibujo, y un `useLayoutEffect` pone `document.documentElement.lang = language`.

  Pasa T021, y el resto de los tests del client sigue en español por `jest.setup.ts`.
- [ ] T026 [US1] `client/src/helpers/resolveKm.ts`: `resolveKm(raw, language, storedKm)` lee con `parseDistance` y, si hay kilómetros guardados y el número leído es el de `toDisplayDistance(storedKm, language)` (comparando números, no textos), devuelve `storedKm`. Pasa T022.
- [ ] T027 [US1] Las millas en las ventanas ([data-model.md](./data-model.md#ventana-del-service-servicerecordformpage)):
  - `client/src/helpers/validateServiceRecordForm.ts`: recibe `storedKm: number | null` y lee el kilometraje con `resolveKm`;
  - `client/src/pages/ServiceRecordFormPage/ServiceRecordFormPage.tsx`: le pasa `record?.km ?? null`;
  - `client/src/pages/UpdateMileagePage/UpdateMileagePage.tsx`: guarda `resolveKm(valor, language, vehicle.currentMileage?.km ?? null)`.

  Pasan T023 y el test de `validateServiceRecordForm` con `storedKm`.

**Checkpoint**: lint, type-check y tests del client en verde, también T024. En el navegador con el idioma en inglés, V1 (los dos primeros idiomas) y V5 de quickstart.md, salvo pasar a español, que llega con US2.

---

## Fase 4: User Story 2 — Elegir el idioma y que se recuerde en todos los dispositivos (Priority: P1)

**Goal**: el botón al pie de las pantallas sin sesión, lo recordado en ese navegador, el idioma de cada cuenta (al crearla, al abrir la sesión y en "Mi perfil") y el endpoint que lo cambia (fase 3 del plan; FR-004–FR-009; CA2–CA7, CA28; CL8, CL9, CL11, CL18–CL20, CL25, CL26).

**Independent Test**: cambiar de idioma con el botón de iniciar sesión, crear una cuenta, entrar desde otro navegador en el otro idioma, cambiar el idioma en "Mi perfil", actualizar la pantalla en el otro dispositivo y cerrar sesión.

### Tests para User Story 2

- [ ] T028 [P] [US2] Primero, `server/__tests__/routes/language.route.test.ts`, nuevo ([contracts/api.md](./contracts/api.md#put-apimelanguage--cambiar-el-idioma-de-la-cuenta-fr-006-fr-007-rn3-cl9--nuevo)). Falla porque la ruta no existe:
  - `PUT /api/me/language` con `{ "language": "en-US" }` responde `204` sin cuerpo, y la cuenta queda en `'en-US'`; con el mismo idioma, `204` y nada cambia;
  - dos pedidos seguidos dejan el último (CL9);
  - `400 invalidPayload` sin `language`, con `"pt-BR"` y con una propiedad de más;
  - `401 noSession` sin cookie, y `sessionClosed` con la cuenta eliminada;
  - `403 forbiddenOrigin` desde otro origen, y `415` sin `Content-Type: application/json`;
  - no escribe en `activity_log`, no toca las sesiones ni el cambio de email pendiente (CL8);
  - el conteo: la sesión más una sentencia; con el cuerpo inválido, solo la sesión.
- [ ] T029 [P] [US2] Primero, el idioma en el alta, en la sesión y en `GET /api/me`. Fallan hasta T033:
  - `server/__tests__/routes/account.route.test.ts`: el alta con `"en-US"` y con `"es-AR"` guarda ese idioma; sin `language` o con `"pt-BR"`, `400 invalidPayload`; el alta que reemplaza una cuenta sin confirmar reemplaza también el idioma;
  - `server/__tests__/routes/me.route.test.ts`: `GET /api/me` trae `language`, `"es-AR"` en una cuenta sembrada sin idioma (CA6) y `"en-US"` en una en inglés, con el mismo conteo de sentencias de v10;
  - `server/__tests__/daos/session.dao.test.ts`: `touch` devuelve `language`;
  - iniciar sesión sigue con `CredentialsBody`: un `language` en el cuerpo es `400`.
- [ ] T030 [P] [US2] Primero, lo recordado y el idioma de la cuenta en el client. Fallan hasta T034:
  - `client/__tests__/services/languageStorageService.test.ts`, nuevo: `read()` devuelve el guardado si es `"es-AR"` o `"en-US"`, y `null` si no hay, si es otro valor o si `localStorage` lanza un error; `write()` guarda, y no falla si `localStorage` lanza un error;
  - `client/__tests__/contexts/LanguageProvider.test.tsx`: lo guardado gana al navegador (con `["es-AR"]` y `"en-US"` guardado, inglés); un valor inválido se ignora; `setLanguage` lo guarda; con `localStorage` bloqueado, se usa el del navegador y nada falla; el detectado no se guarda (R7);
  - `client/__tests__/services/accountService.test.ts`: `createAccount(email, password, language)` manda `language`, y `updateLanguage(language)` hace `PUT /api/me/language`;
  - `client/__tests__/contexts/GuanteraProvider.test.tsx`:
    - `reload()` con `GET /api/me` en `"en-US"` deja `language` en inglés en el mismo dibujo que `signedIn`: ningún dibujo con la sesión y el español (CA3, CA5, CL19);
    - una cuenta en `"es-AR"` con el navegador en inglés pasa a español (CA6);
    - `endSession` (cerrar sesión, cuenta eliminada, sesión cerrada) no cambia el idioma (CL11);
    - `applyList` con otro `language` no lo cambia;
    - `updateLanguage`: con `204`, `setLanguage` y `{ ok: true }`; sin conexión, `{ ok: false }` sin cambiar el idioma; con `sessionClosed`, como las demás acciones.
- [ ] T031 [P] [US2] Primero, el botón sin sesión ([contracts/ui.md](./contracts/ui.md#languagetoggle-nuevo)). Fallan hasta T035:
  - `client/__tests__/components/LanguageToggle.test.tsx`, nuevo: en español dice "English" con `lang="en-US"`, y en inglés "Español" con `lang="es-AR"`; el ícono con la clase `lucide-languages` y `aria-hidden`; al tocarlo, el idioma cambia y queda guardado, sin pedidos a la API y sin otro paso en el historial; el foco queda en el botón; jest-axe sin excepciones en los dos idiomas;
  - `client/__tests__/components/AuthCard.test.tsx`: el pie con el botón sin sesión, y sin el botón con la sesión iniciada (RN3);
  - `client/__tests__/pages/LoginPage.test.tsx` (CA2, CL25): con un email escrito y "Entrar" con la contraseña vacía, tocar "English" deja el email, y el error pasa a "Enter your password."; con "Email o contraseña incorrectos." a la vista, el aviso pasa al inglés;
  - `client/__tests__/pages/SignupPage.test.tsx`: el alta manda `language: "es-AR"`, y después de tocar "English", `"en-US"` (FR-009, CA3);
  - `client/__tests__/pages/ConfirmEmailPage.test.tsx` (CL26): después de tocar "English", "Resend the link" hace el mismo pedido de v10, sin idioma;
  - `client/__tests__/router/GuanteraRouter.test.tsx`: los tres enlaces de los emails, sin sesión, muestran el botón (CL20); con una cuenta en inglés, cerrar sesión deja "Log in" en inglés, y al montar otra vez, sigue en inglés (CL11).
- [ ] T032 [P] [US2] Primero, la tarjeta "Idioma" ([contracts/ui.md](./contracts/ui.md#languagecard-nuevo), research R10). Fallan hasta T036:
  - `client/__tests__/components/LanguageCard.test.tsx`, nuevo:
    - el `<h2>` "Idioma" nombra el `radiogroup`;
    - dos radios nativos en el orden de RN1, con sus `label` y `lang` de su idioma ("Español (Argentina)" con `es-AR`, "English (United States)" con `en-US`), sin íconos ni imágenes (CA7);
    - `chosen` marcado; elegir el otro llama a `onChoose`;
    - con `pending`, el grupo tiene `aria-disabled="true"` y elegir no hace nada;
    - con `failed`, `AlertMessage` con "No se pudo guardar. Revisá tu conexión e intentá de nuevo.";
    - jest-axe sin excepciones, con y sin error, en los dos idiomas;
  - `client/__tests__/pages/ProfilePage.test.tsx`:
    - la tarjeta va después de "Contraseña" y antes de "Eliminar cuenta", sin "Guardar" (escenario 4 de US2);
    - elegir "English (United States)" hace `PUT /api/me/language`; mientras tanto la opción ya está marcada y el grupo con `aria-disabled`; al responder, toda la pantalla en inglés y el aviso "Language updated." (CA4);
    - sin conexión, el error en la tarjeta en español, la opción de antes marcada y nada en inglés (CL18);
    - con `sessionClosed`, como las demás acciones de "Mi perfil";
    - con un cambio de email pendiente, el aviso pasa al inglés (CL8);
    - el foco queda en el radio elegido, también si falla.

### Implementación de User Story 2

- [ ] T033 [US2] El idioma en el server ([contracts/api.md](./contracts/api.md), [data-model.md](./data-model.md#idioma-de-la-cuenta)):
  - `server/src/types/app.ts`: `SessionAccount { id, email, language }` y `Me.language`;
  - `server/src/schemas/account.schema.ts`: `SignupBody` (email, contraseña y `language: LanguageString`); `CredentialsBody` sigue para iniciar sesión. `server/src/schemas/profile.schema.ts`: `LanguageBody` (`{ language }`, `additionalProperties: false`). `server/src/schemas/me.schema.ts`: `MeSchema` con `language`;
  - `server/src/daos/account.dao.ts`: `createOrReplaceUnconfirmed` inserta `language` y, en el `ON CONFLICT ... DO UPDATE SET`, `language = EXCLUDED.language`; `updateLanguage(accountId, language)` con `UPDATE accounts SET language = $2 WHERE id = $1`, que devuelve si actualizó una fila;
  - `server/src/daos/session.dao.ts`: `touch` con `a.language`. `server/src/plugins/session.plugin.ts`: `request.account` lo lleva;
  - `server/src/daos/vehicle.dao.ts`: `findMe` suma `a.language`;
  - `server/src/routes/account.route.ts` usa `SignupBody` en el alta, y `server/src/controllers/account.controller.ts` y `server/src/services/account.service.ts` pasan `language` a `createOrReplaceUnconfirmed`;
  - `server/src/routes/profile.route.ts`: `PUT /me/language` con `onRequest: [app.requireSession]` y `LanguageBody`; `server/src/controllers/profile.controller.ts` responde `204`; `server/src/services/profile.service.ts`: `updateLanguage`, con `sessionClosed` si no actualizó ninguna fila.

  Pasan T028 y T029.
- [ ] T034 [US2] Lo recordado y el idioma de la cuenta en el client ([data-model.md](./data-model.md#estado-del-client)):
  - `client/src/services/languageStorageService.ts`, nuevo: `LanguageStorageService.read()` y `write(language)` con `LANGUAGE_STORAGE_KEY`, cada uno dentro de un `try`;
  - `client/src/contexts/LanguageContext/LanguageProvider.tsx`: el estado inicial es `LanguageStorageService.read() ?? detectLanguage(…)`, y `setLanguage` guarda;
  - `client/src/types/app.ts`: `Me.language`; `client/src/types/contexts.ts`: `updateLanguage: (language: Language) => Promise<ActionResult>`;
  - `client/src/services/accountService.ts`: `createAccount(email, password, language)` y `updateLanguage(language)`;
  - `client/src/contexts/GuanteraContext/GuanteraProvider.tsx`: `reload()` llama a `setLanguage(result.data.language)` antes de `update(() => ({ status: "signedIn", … }))`; `applyList` y `endSession` no lo tocan; `updateLanguage` nueva;
  - los mocks de `Me` en `client/__tests__/__mocks__/vehicle.mock.ts` y `vehicleServer.mock.ts` suman `language: "es-AR"`, y `GuanteraRouter.english.test.tsx` (T024) lo pide en `"en-US"`.

  Pasa T030.
- [ ] T035 [US2] El botón sin sesión:
  - `client/src/components/LanguageToggle/LanguageToggle.tsx` y `.css`, nuevos: un `Action` `variant="text"` con `Icon` de `Languages`, el texto `texts.languageToggle` y `lang` del otro idioma, que llama a `setLanguage(otro)`; el subrayado de los botones de texto entre los textos de un formulario, siempre ([005]);
  - `client/src/components/AuthCard/AuthCard.tsx` y `.css`: el pie `.auth-card__footer`, debajo de todo, solo si `status !== "signedIn"`;
  - `client/src/types/props.ts`: las props de `LanguageToggle`, si las tiene;
  - `client/src/pages/SignupPage/SignupPage.tsx`: manda el `language` que se ve.

  Pasa T031.
- [ ] T036 [US2] La tarjeta "Idioma":
  - `client/src/components/LanguageCard/LanguageCard.tsx` y `.css`, nuevos, con `LanguageCardProps { chosen, pending, failed, onChoose }` en `client/src/types/props.ts`. Usa los estilos de las tarjetas de "Mi perfil", con el mismo `hyphens` en el `<h2>` ([006]), y cada opción mide al menos `--control-height`, con toda la fila tocable;
  - `client/src/types/app.ts`: `ToastKey` suma `"languageUpdated"`;
  - `client/src/pages/ProfilePage/ProfilePage.tsx`: dibuja `LanguageCard` entre "Contraseña" y el pie, con el estado `chosen`, `pending` y `failed` ([data-model.md](./data-model.md#tarjeta-idioma-languagecard-en-profilepage)); al elegir, `updateLanguage`; si sale bien, el aviso `languageUpdated`; si falla, `failed` y `chosen` vuelve al idioma que se ve.

  Pasa T032.

**Checkpoint**: lint, type-check y tests de los dos paquetes en verde. En el navegador, V1–V4 de quickstart.md.

---

## Fase 5: User Story 3 — La moneda de cada service (Priority: P1)

**Goal**: el selector de moneda junto al monto, la moneda que viene elegida (la del último service con costo, o la del idioma) y cada costo en su moneda (fase 4 del plan; FR-010, FR-011, FR-013; CA18–CA24; CL5, CL6, CL14–CL16, CL24).

**Independent Test**: en un vehículo, cargar un service en USD y otro en ARS, otro sin costo, editar la moneda de uno, mirarlos en los dos idiomas y descargar la libreta.

### Tests para User Story 3

- [ ] T037 [P] [US3] Primero, `lastCurrency` en `server/__tests__/routes/service_search.route.test.ts` ([contracts/api.md](./contracts/api.md#vehiclerecordspage-post-apivehiclesvehicleidservicessearch), research R14). Falla hasta T040:
  - con el último service en USD, `"USD"`;
  - con el último sin costo y el anterior en USD, `"USD"` (CL14);
  - en el orden de "Último": con dos services de la misma fecha, el de más kilómetros; con la misma fecha y los mismos kilómetros, el de `id` mayor;
  - sin services, o sin ninguno con costo, `null`;
  - igual con la búsqueda y el año puestos, aunque la página no tenga ese service;
  - el mismo conteo de sentencias de v10.
- [ ] T038 [P] [US3] Primero, `client/__tests__/components/CostField.test.tsx`, nuevo ([contracts/ui.md](./contracts/ui.md#costfield-nuevo), research R13). Falla porque no existe:
  - el `<label>` "Costo (opcional)" nombra el campo del monto, sin "$";
  - el `<select>` se llama "Moneda" ("Currency" en inglés) y tiene las opciones "ARS — Peso argentino" y "USD — Dólar estadounidense" ("ARS — Argentine peso" y "USD — US dollar"), con los valores `ARS` y `USD`;
  - el `span` con `aria-hidden` muestra el código de la elegida y el ícono `lucide-chevron-down`;
  - cambiar la moneda llama a `onCurrencyChange` y no toca el monto (CL5); escribir llama a `onAmountChange`;
  - con `error`, el campo del monto tiene `aria-invalid` y el error en su `aria-describedby`;
  - jest-axe sin excepciones, con y sin error, en los dos idiomas.
- [ ] T039 [P] [US3] Primero, la moneda en la ventana del service y en la lista. Fallan hasta T042, salvo los de la lista, que son de verificación:
  - `client/__tests__/pages/ServiceRecordFormPage.test.tsx`:
    - agregar, con `lastCurrency: "USD"`: viene USD (CA20); con `lastCurrency: null`, ARS en español y USD en inglés (CA21); con el último sin costo y `lastCurrency: "USD"`, USD (CL14);
    - editar un service con costo trae su moneda; uno sin costo, la de agregar (CL15);
    - cambiar solo la moneda de uno de ARS 50.000 manda el mismo `costCents` y `"USD"` (CL5); vaciar el monto manda `costCents: null` y `currency: null` (CL6);
    - 1.000.000.000 con USD en español muestra "El costo no puede superar US$ 999.999.999,99.", y con ARS en inglés, "Cost can't be more than ARS 999,999,999.99." (CL16), con el foco en el monto;
  - `client/__tests__/components/ServiceRecordItem.test.tsx`: USD 120 se ve "US$ 120,00" y "$120.00"; ARS 85000,50, "$ 85.000,50" y "ARS 85,000.50"; sin costo, "—" (CA18, CA19, CA24); en un mismo vehículo, uno en ARS y otro en USD, cada uno en su moneda (CA23);
  - `client/__tests__/contexts/GuanteraProvider.test.tsx`: la página del vehículo guarda `lastCurrency`, y `emptyRecordsPage` la arranca en `null`.

### Implementación de User Story 3

- [ ] T040 [US3] `lastCurrency` en el server ([data-model.md](./data-model.md#lastcurrency-en-la-búsqueda)):
  - `server/src/daos/service_record.dao.ts`: `search` suma, en su misma sentencia:

    ```sql
    (
      SELECT s.currency FROM services s
      WHERE s.vehicle_id = v.id AND s.currency IS NOT NULL
      ORDER BY s.date DESC, s.km DESC, s.id DESC
      LIMIT 1
    ) AS "lastCurrency"
    ```

  - `server/src/types/app.ts`: `VehicleRecordsPage.lastCurrency: Currency | null`; `server/src/schemas/service_record.schema.ts`: `lastCurrency` en `VehicleRecordsPageSchema`.

  Pasa T037.
- [ ] T041 [US3] El selector de moneda:
  - `client/src/components/CostField/CostField.tsx` y `.css`, nuevos, con `CostFieldProps { amount, currency, onAmountChange, onCurrencyChange, error, inputRef }` en `client/src/types/props.ts`, y el marcado de [contracts/ui.md](./contracts/ui.md#costfield-nuevo):
    - el `<select>` nativo, transparente, ocupa todo `.cost-field__currency`, con los colores, el borde, las esquinas y el foco de los campos;
    - el `span` con el código y `ChevronDown`, que gira con `:open`, como la del año ([007]);
    - la fila con `display: flex; flex-wrap: wrap; gap: var(--space-2)`, el selector con `flex: none` y el monto con `flex: 1 1 var(--cost-amount-min-width)`;
    - los códigos salen de `CURRENCIES` y los nombres, de `texts.currencyNameArs` y `texts.currencyNameUsd`;
  - `client/src/styles/global.css`: `--cost-amount-min-width` con un valor en `rem`, provisorio hasta medirlo en T050.

  Pasa T038.
- [ ] T042 [US3] La moneda en la ventana ([data-model.md](./data-model.md#ventana-del-service-servicerecordformpage)):
  - `client/src/types/app.ts`: `VehicleRecordsPage.lastCurrency: Currency | null`;
  - `client/src/contexts/GuanteraContext/GuanteraProvider.tsx`: `emptyRecordsPage` con `lastCurrency: null`;
  - `client/__tests__/__mocks__/vehicleServer.mock.ts`: calcula `lastCurrency` como el server, y `vehicle.mock.ts` lo suma a sus páginas;
  - `client/src/pages/ServiceRecordFormPage/ServiceRecordFormPage.tsx`: `CostField` en lugar del `TextField` del costo, y la moneda arranca con `record?.currency ?? vehicle.lastCurrency ?? DEFAULT_CURRENCY[language]`. El error del costo sigue llevando el foco al monto.

  Pasan T039 y el resto de los tests del client.

**Checkpoint**: lint, type-check y tests de los dos paquetes en verde. En el navegador, V6 de quickstart.md, salvo la libreta.

---

## Fase 6: User Story 4 — Descargar la libreta en inglés (Priority: P2)

**Goal**: la libreta en el idioma que se ve, con sus formatos, sus millas y cada costo en su moneda, y lo escrito por el dueño tal cual (fase 5 del plan; FR-012; CA26, CA27; CL7). El contenido por idioma viene de la base (T017, T020): esta fase lo prueba.

**Independent Test**: con Guantera en inglés, descargar la libreta de un vehículo con kilometraje actual y services en las dos monedas, y abrirla en otro dispositivo. Repetir en español.

### Tests para User Story 4

- [ ] T043 [P] [US4] La libreta en inglés, con el [contrato de 001](../001-libreta-services/contracts/libreta-pdf.md) (tests de verificación):
  - `client/__tests__/helpers/buildLogbookContent.test.ts`, en inglés, con un vehículo de 3 services, uno en ARS, uno en USD y uno sin costo, "Qué se hizo" escrito en español y el kilometraje actual de 52.300 km al 2026-12-08:
    - la portada: "Service log", "Current mileage: 32,498 mi as of 12/08/2026", "Downloaded on" con MM/DD/YYYY y "3 services recorded" (CA26);
    - cada hoja: "Service #1"…, "Page 1 of 4"…, los títulos "Date", "Mileage", "Work done" y "Cost", la fecha MM/DD/YYYY, la distancia en millas y cada costo en su moneda ("ARS …", "$…" y "—") (CA23);
    - "Qué se hizo" tal cual (CL7);
  - `client/__tests__/services/logbookPdfService.test.ts`: el PDF en inglés se arma sin errores y sigue con caracteres de WinAnsi solamente, como el de v4; la línea "Current mileage: 1,242,742 mi as of 12/31/2026" entra en el ancho útil de la portada (`widthOfTextAtSize`, como la de 009 en español);
  - `client/__tests__/pages/VehiclePage.test.tsx`: con la app en inglés, "Download service log" arma el contenido con `"en-US"`, y el archivo se llama `guantera-AB123CD.pdf`, como siempre.

### Implementación de User Story 4

- [ ] T044 [US4] Si algo de T043 falla, se corrige en `client/src/helpers/buildLogbookContent.ts` o `client/src/services/logbookPdfService.ts`, con ese test fallando antes. Después, comprobar que el [contrato de la libreta](../001-libreta-services/contracts/libreta-pdf.md) dice lo mismo que el código (los textos en inglés, los títulos en el contenido y los costos), y corregir lo que no coincida en el contrato.

**Checkpoint**: tests del client en verde. En el navegador, V8 de quickstart.md.

---

## Fase 7: User Story 5 — Los emails en el idioma de la cuenta (Priority: P2)

**Goal**: los tres emails en el idioma de la cuenta, aunque se pidan desde una pantalla en el otro idioma (fase 6 del plan; FR-012; CA25; CL8, CL26).

**Independent Test**: con una cuenta en inglés, pedir la recuperación de la contraseña desde una pantalla en español, crear una cuenta en inglés y pedir un cambio de email, y leer cada email que llega.

### Tests para User Story 5

- [ ] T045 [P] [US5] Primero, `server/__tests__/services/mail.service.test.ts`: los tres envíos reciben `language`, y en cada idioma mandan el asunto y el texto de la tabla "Emails" de la spec, tal cual, con el enlace solo en su renglón, un renglón vacío antes y después, y la misma dirección del enlace en los dos idiomas (RN4). Falla hasta T047.
- [ ] T046 [P] [US5] Primero, el idioma de cada envío en las rutas, con `jest.spyOn` sobre `MailService` como hoy. Fallan hasta T047:
  - `server/__tests__/routes/account.route.test.ts`: el alta con `"en-US"` manda el email de confirmación en inglés (escenario 2 de US5); el reenvío de una cuenta creada en español manda en español, sin importar el idioma de la pantalla (CL26);
  - `server/__tests__/routes/password_reset.route.test.ts`: la recuperación de una cuenta en `'en-US'` manda en inglés (CA25), y la de una en `'es-AR'`, en español; una cuenta inexistente sigue sin email, con la misma respuesta;
  - `server/__tests__/routes/email_change.route.test.ts`: el cambio de email de una cuenta en inglés manda en inglés; después de `PUT /api/me/language`, el siguiente pedido va en el idioma nuevo (CL8);
  - el conteo de sentencias de cada uno, igual que en v10.

### Implementación de User Story 5

- [ ] T047 [US5] Los emails por idioma ([contracts/api.md](./contracts/api.md#emails-rn10-fr-012--cambian), research R5):
  - `server/src/constants/emails.constant.ts`: `CONFIRMATION_EMAIL`, `PASSWORD_RESET_EMAIL` y `EMAIL_CHANGE_EMAIL` pasan a `Record<Language, EmailTemplate>` (`EmailTemplate` en `server/src/types/app.ts`), con los textos de la spec tal cual. Las direcciones de los enlaces y `[enlace]` no cambian;
  - `server/src/services/mail.service.ts`: cada envío recibe `(to, token, language)` y elige la plantilla;
  - `server/src/services/account.service.ts`: `deliverConfirmation` recibe el idioma; el alta pasa el del cuerpo y el reenvío el que devuelve `renewConfirmLink`;
  - `server/src/daos/account.dao.ts`: `renewConfirmLink` y `setResetLink` pasan a `RETURNING id, language` y devuelven `{ id, language } | null`;
  - `server/src/types/app.ts` y `server/src/services/password_reset.service.ts`: `PendingReset` suma `language`, y `deliver` lo pasa;
  - `server/src/services/profile.service.ts`: el cambio de email usa `account.language`, de la sesión.

  Pasan T045 y T046.

**Checkpoint**: tests del server en verde. En el navegador, V9 de quickstart.md, con Mailpit.

---

## Fase 8: User Story 6 — Con lector de pantalla, pantallas chicas, letra grande y dos dispositivos (Priority: P3)

**Goal**: los casos menos frecuentes, en los dos idiomas: la pronunciación, 320 px con la letra al 200 %, la pestaña, dos dispositivos y la prueba de carga (fase 7 del plan; FR-015; CA15–CA17, CA29; CL9, CL24; RN12, RN13; SC-008, SC-009).

**Independent Test**: recorrer Guantera en inglés con TalkBack o VoiceOver, mirar todas las pantallas en los dos idiomas en un celular de 320 px con la letra al 200 %, y cambiar el idioma desde dos dispositivos a la vez.

### Tests para User Story 6

- [ ] T048 [P] [US6] Accesibilidad e idioma de la página (research R19, tests de verificación):
  - jest-axe sin excepciones en inglés en `client/__tests__/pages/LoginPage.test.tsx`, `SignupPage.test.tsx`, `ProfilePage.test.tsx` (con la tarjeta, con y sin error), `ServiceRecordFormPage.test.tsx` (con errores en todos los campos), `MyVehiclesPage.test.tsx` y `VehiclePage.test.tsx`;
  - `client/__tests__/router/GuanteraRouter.english.test.tsx`: con la app en inglés, `document.documentElement.lang` es `"en-US"`, y al pasar a español, `"es-AR"` (RN12);
  - `client/__tests__/styles/global.test.ts` (o uno nuevo junto a él): `client/index.html` sigue con `<title>Guantera</title>`, y ningún archivo de `client/src` cambia `document.title` (CA16).

### Implementación de User Story 6

- [ ] T049 [P] [US6] La prueba de 1.000 dueños ([contracts/api.md](./contracts/api.md#prueba-de-1000-dueños), research R17):
  - `server/load/seed.ts`: la mitad de las cuentas con `language = 'en-US'`, y los services con costo alternando `'ARS'` y `'USD'`;
  - `server/load/load-test.js`: cada alta y edición manda `currency`, la mitad `"USD"`; la acción nueva `language`, una vez por dueño después de abrir "Mi perfil": `PUT /api/me/language` al otro idioma, con el chequeo de `204` y del `GET /api/me` siguiente con el idioma nuevo, y el umbral de las acciones de "Mi perfil";
  - `README.md` (raíz): la prueba de carga con idiomas y monedas.
- [ ] T050 [US6] La disposición en Chrome, en los dos idiomas (CA15, CL24, SC-008; [005], [010]). Con la letra normal y con la letra al 200 %, a 320 px, y con la letra normal también a 768 y 1.280 px, en marcos `<iframe>` del mismo origen o con Chrome sin ventana por CDP, con la CSP de producción:
  - las pantallas sin sesión con el botón, "Mi perfil" con "Idioma" (con y sin error), la ventana del service con un error del costo, las tarjetas con "1,242,742 mi" y las confirmaciones;
  - **la fila de moneda y monto**: fijar `--cost-amount-min-width` para que, con la letra normal, el selector y el monto entren en una fila desde 320 px (en los dos idiomas, también "Cost (optional)"), y que con la letra al 200 %, si no entran, el monto pase abajo a todo el ancho y el selector siga del ancho de su código;
  - nada se desplaza de costado ni se corta; los textos en inglés pasan de renglón entre palabras;
  - las pantallas de v10 que no cambian se comparan con el CSS del último commit, renglón por renglón ([005]);
  - **datos y entorno**: los de "Decisiones de esta lista".

  Lo que falle se corrige midiendo antes y después. Los resultados se anotan al final de esta lista.

**Checkpoint**: tests del client en verde y la medición anotada.

---

## Fase 9: Polish y cierre

**Propósito** (fase 8 del plan):

- los controles de los dos paquetes y las búsquedas de quickstart.md;
- `nplus1`;
- el recorrido de un agente en Chrome;
- las verificaciones del dueño: V1–V14, las que vienen de 010 y sus dos decisiones;
- el mantenimiento de CLAUDE.md y del mapa de specs.

### Controles automáticos y del agente

- [ ] T051 [P] Controles del client ([quickstart.md](./quickstart.md#controles-automáticos)), en `client/`:
  - `npm run lint`, `npm run type-check`, `npx tsc -p tsconfig.test.json --noEmit`, `npm run test:coverage` (70 % o más) y `npm run build`;
  - anotar el peso con gzip del chunk inicial y del CSS, contra el de T001. Los dos diccionarios van en el chunk inicial;
  - la libreta (`logbookPdfService-*.js`) sigue fuera del chunk inicial;
  - `npx jest __tests__/router/GuanteraRouter.addresses.test.tsx` pasa sin cambios.
- [ ] T052 [P] Controles del server, en `server/` (Node 24, con Docker): `npm run lint`, `npm run type-check`, `npm run test:coverage` (70 % o más) y `npm run build`. La imagen de producción (`prod.docker-compose.yml` con `-p guantera-prod-check`) se construye y arranca, y aplica 0007 sobre una base vacía.
- [ ] T053 [P] Búsquedas de [quickstart.md](./quickstart.md#controles-automáticos) y de esta lista, sin `node_modules`:
  - `sh .husky/pre-commit` desde la raíz, sin nada en el área de preparación: pasa (medidas, direcciones y el test de las rutas);
  - `grep -rn "from \"@/constants/texts\"" client/src`: solo `LanguageProvider` y los helpers que arman textos;
  - `grep -rn "Intl\.\|toLocaleString\|toLocaleDateString" client/src server/src`: nada;
  - `grep -rn "costPrefix\|formatKm\|parseKm" client/src client/__tests__`: nada;
  - `git diff HEAD -- client/src/constants/legacyAddresses.ts client/src/router/GuanteraRouter.tsx`: vacío;
  - ningún archivo nuevo o cambiado tiene comentarios, y el paso "Sin comentarios" de `.github/workflows/ci.yml`, corrido en local, pasa.
- [ ] T054 `nplus1 scan` otra vez (T069 de 003; quickstart.md). Si sigue sin ver las rutas con `prefix: "/api"` o sin capturar las consultas de los tests, se anota como en T036 de 010.
- [ ] T055 Recorrido de un agente en Chrome de escritorio, con lo que se puede probar ahí (plan, 8.2), con Mailpit. En la consola, ningún error de CSP:
  - **Datos y entorno**: los de "Decisiones de esta lista" y T050, más una segunda sesión de cada cuenta en una ventana privada. El idioma del navegador se cambia por CDP o en la configuración de Chrome.
  - **V1** (CA1, CL1, CL2, CL17) con `en-US`, `en-GB`, `es-AR`, `pt-BR` y `pt-BR` con `en-US` segundo.
  - **V2** (CA2, CA7, CL11, CL25, CL26), también el reenvío en Mailpit.
  - **V3** (CA3, CA5, CA6, CL9, CL19, CL20) con las dos cuentas del agente y dos sesiones.
  - **V4** (CA4, CA28, CL8, CL9, CL18), con "Offline" para CL18.
  - **V5** (CA9–CA14, CL3, CL4, CL12, CL13, CL21, CL22).
  - **V6** (CA18–CA24, CL5, CL6, CL14–CL16), con `psql` para lo guardado.
  - **V8**: las libretas en inglés y en español, con `pdftotext` y `pdffonts`.
  - **V9**: los tres emails en Mailpit, en cada idioma.
  - **V10**: el recorrido en inglés, sin lector de pantalla, con "Slow 4G" para los estados de carga.
  - **V11**: si T050 ya se hizo, solo lo que cambió después; el contraste del selector y de las opciones con el verificador de las DevTools.
  - **Al terminar**: se eliminan las dos cuentas por la API, y si se usó la imagen de producción, se baja con `down -v` y se borran sus imágenes, como en 009. No se tocan las cuentas del dueño.
  - **Resultados**: lo que se verificó se anota al final de esta lista. Lo que falle se corrige con un test que falle antes o, si es de disposición, midiéndolo en Chrome antes y después ([005]).

### Verificaciones manuales de V1–V14 (las hace el dueño)

Cada una con el "Cómo" y el "Resultado esperado" de su fila en [quickstart.md](./quickstart.md#escenarios-de-validación), con sus datos de prueba, en el celular y en la computadora salvo que la fila diga otra cosa. Lo que T055 ya probó en Chrome de escritorio no se repite ahí: falta el celular real, los lectores de pantalla, los dos idiomas del sistema y los tiempos.

- [ ] T056 V1 (US1): el idioma de la primera visita, con los idiomas del navegador de la fila, en el celular y en la computadora (CA1, CL1, CL2, CL17, SC-001).
- [ ] T057 V2 (US2): el botón sin sesión en las cuatro pantallas, lo recordado al volver a abrir, y CL26 con Mailpit (CA2, CA7, RN3, CL11, CL25, CL26).
- [ ] T058 V3 (US2): Ann en dos dispositivos reales, Ana de v10 en un navegador en inglés, y el enlace en un navegador en español (CA3, CA5, CA6, RN2, CL9, CL19, CL20).
- [ ] T059 V4 (US2): la tarjeta "Idioma" con el cronómetro, con un cambio de email pendiente, con el modo avión y desde dos dispositivos a la vez (CA4, CA28, RN3, CL8, CL9, CL18, SC-004).
- [ ] T060 V5 (US1): millas, fechas y números en inglés, con los números de la fila y `carga-0001` para CA14 (CA9–CA14, CL3, CL4, CL12, CL13, CL21, CL22).
- [ ] T061 V6 (US3): la moneda, en un vehículo sin services y con los services de la fila, en los dos idiomas, y un service de v10 con costo (CA18–CA24, RN7, CL5, CL6, CL14–CL16).
- [ ] T062 V7: el arranque desde v10 en la base de desarrollo, con los datos de T003 y el SQL de la guía (CA6, CA22, FR-009, FR-013). También al publicar v11 en producción.
- [ ] T063 V8 (US4): las libretas de Ann en inglés y de Ana en español, la de Ana comparada con la que se guardó en T003, abiertas en otro dispositivo (CA26, CA27, CL7, RN11, SC-007).
- [ ] T064 V9 (US5): los emails en Mailpit y, en producción, en Gmail y en Outlook (CA25, RN10, CL8, CL26, SC-006).
- [ ] T065 V10 (US1, US6): todo en inglés, con TalkBack y VoiceOver con la voz en inglés, y la pestaña (CA8, CA16, CA17, RN4, RN12, SC-002).
- [ ] T066 V11 (US6): el celular de 320 px con la letra al 200 % en los dos idiomas, el verificador de contraste y el modo de alto contraste de Windows (CA15, CL24, FR-015, SC-008).
- [ ] T067 V12 (US6): los tiempos en el celular de referencia con 4G: el botón sin sesión, la tarjeta "Idioma", guardar un service en inglés, "My vehicles" con `carga-0001` y su libreta de 100 services en inglés (CA28, RN13, SC-004, SC-009).
- [ ] T068 V13 (US6): la prueba de 1.000 dueños con `npm run load:seed` y k6, contra producción o un servidor igual (RN13, SC-009).
- [ ] T069 V14: Ana en español, con los escenarios de la [guía de v10](../010-acciones-vehiculo/quickstart.md) leídos con la tabla "Cómo leer los escenarios de v10 a v2 en v11" (CA29, SC-009).

### Verificaciones que vienen de 010 (las hace el dueño)

Cada una según su fila en [tasks.md de 010](../010-acciones-vehiculo/tasks.md#verificaciones-manuales-de-v1v8-las-hace-el-dueño) y la [guía de 010](../010-acciones-vehiculo/quickstart.md), que incluye las de 009 a 002. Se leen en v11 con la tabla [Cómo leer los escenarios de v10 a v2 en v11](./quickstart.md#cómo-leer-los-escenarios-de-v10-a-v2-en-v11): el botón de idioma al pie de las pantallas sin sesión, la tarjeta "Idioma" en "Mi perfil", el selector de moneda junto al monto y los dos textos del costo. Las que tienen textos se hacen en los dos idiomas: por ejemplo, la barra de acciones y "Más acciones" a 320 px con la letra al 200 % también en inglés, junto con T066. Las que repiten un V de arriba se pueden marcar juntas: TalkBack y VoiceOver con T065, la letra "Grande" real con T066 y los tiempos con T067.

Lo que el recorrido de 010 ya probó (la sección "Comprobaciones del agente con Chrome y Edge sin ventana (2026-12-13)" de ese `tasks.md`) no se repite. A cada una le falta lo de su "Cierre (2026-12-13)" (Assumptions de la spec):

- T070–T076 (T039–T045 de 010, V2–V8 de v10): el celular y la tablet reales, con el dedo; TalkBack y VoiceOver; dos dispositivos reales, con el modo avión; el modo de alto contraste de Windows; y los tiempos en el celular de referencia;
- T077–T143 (T046–T112 de 010): lo que dice el comienzo de "Verificaciones que vienen de 009" en ese archivo, menos lo que se probó el 2026-12-13. De T143 (T112 de 010) faltan Firefox, Safari y los celulares.

- [ ] T070 (T039 de 010) V2 de v10 (US1 de v10): la barra en el celular de referencia y en una tablet, "Preparando…" con "Slow 4G", y TalkBack o VoiceOver en la fila 2 (CA4, CA5, CL12 y SC-003 de v10).
- [ ] T071 (T040 de 010) V3 de v10 (US2 de v10): el menú con el dedo y con el mouse, cada opción, cada forma de cerrar lo que abre y el foco al volver, en la página 3 (CA6–CA9, CL5, CL6, CL9, SC-001 y SC-004 de v10).
- [ ] T072 (T041 de 010) V4 de v10 (US4 de v10): solo con el teclado, a 1.280 y a 390 px, y con TalkBack y VoiceOver en los celulares (CA10, CL7, RN3 y SC-005 de v10).
- [ ] T073 (T042 de 010) V5 de v10 (US3 de v10): un vehículo sin services en los tres anchos, y su primer service (CA12, CL13 y RN5 de v10). La decisión de CL13 es T144.
- [ ] T074 (T043 de 010) V6 de v10: el menú cerca del borde de abajo, en una pantalla muy baja y al desplazar, el celular de 320 px con la letra al 200 % y la letra "Grande" real a 1.024 px (CL1, CL3, CL10, CL11, CL14 y CA14 de v10). La decisión de CL13 es T144.
- [ ] T075 (T044 de 010) V7 de v10: los dos menús, dos dispositivos reales con el vehículo eliminado desde el otro, y "Eliminar vehículo" con el modo avión (CL2, CL4 y CL8 de v10).
- [ ] T076 (T045 de 010) V8 de v10: el verificador de contraste, el modo de alto contraste de Windows y los tiempos en el celular de referencia (FR-008 y SC-006 de v10).
- [ ] T077 (T046 de 010, T046 de 009) V1 de v9 (US1 de v9): cargar el kilometraje a mano, escenarios 1 a 10, CL14, CL15 y CL16, con el modo avión en el celular para el 8 y dos dispositivos reales para el 9 (CA1–CA7, CL1, CL5, CL7, RN7 y FR-009 de v9). En v10, "Actualizar kilometraje" está en la barra ("Kilometraje" en el celular).
- [ ] T078 (T047 de 010, T047 de 009) V2 de v9 (US2 de v9): la subida con un service, escenarios 1 a 5, CL2, CL4, CL12 y CL17 (CA8–CA11, CL3, CL9 y SC-002 de v9).
- [ ] T079 (T048 de 010, T048 de 009) V3 de v9: el arranque desde v8 en producción, al publicar v9: el SQL de "Mirar lo que se guarda" de la [guía de 009](../009-kilometraje-actual/quickstart.md#datos-de-prueba) con v8, antes de publicar, y otra vez con v9. Cada vehículo con services muestra el service de más kilómetros, con la fecha más reciente si empatan, y los que no tienen services, "Sin cargar" (CA12, FR-008, CL10 y SC-003 de v9).
- [ ] T080 (T049 de 010, T049 de 009) V4 de v9 (US3 de v9): "Mis vehículos" en el celular, la tablet y la computadora, con TalkBack y VoiceOver, y con `carga-0001@guantera.test` para SC-004 (CA13, CA16 y RN5 de v9).
- [ ] T081 (T050 de 010, T050 de 009) V5 de v9 (US4 de v9): las libretas de A 123 BCD y AB 123 CD, las dos con la línea (la de AB 123 CD, comparada con la que se descargó con v8 antes de publicar), y la descargada sin actualizar la pantalla, en un celular (CA14, CA15, RN6 y SC-005 de v9).
- [ ] T082 (T051 de 010, T051 de 009) V6 de v9 (US5 de v9): dos dispositivos reales, CL6 y los dos órdenes de CL13 (RN7 de v9).
- [ ] T083 (T052 de 010, T052 de 009) V7 de v9: solo con el teclado en la computadora, y solo con TalkBack y con VoiceOver en los celulares (FR-010 y SC-007 de v9). Junto con T072.
- [ ] T084 (T053 de 010, T053 de 009) V8 de v9: el celular de 320 px con la letra al 200 %, el verificador de contraste y el modo de alto contraste de Windows (CL11, FR-010 y SC-007 de v9). Junto con T074 y T076.
- [ ] T085 (T054 de 010, T054 de 009) V9 de v9: los tiempos en el celular de referencia con 4G: guardar el kilometraje y un service que lo sube, "Mis vehículos" con `carga-0001` y su libreta de 100 services (SC-001, SC-004, SC-005 y RN8 de v9). Junto con T076.
- [ ] T086 (T055 de 010, T056 de 009, T046 de 008) V1 de v8 (US1 de v8): las direcciones nuevas, con y sin sesión, actualizando cada pantalla y con Atrás y Adelante (CA6, CA12–CA16, SC-004 y SC-007 de v8). En v9, también `#/vehicles/{vehículo}/mileage`.
- [ ] T087 (T056 de 010, T057 de 009, T047 de 008) V2 de v8 (US2 de v8): las direcciones viejas en una pestaña nueva, con y sin sesión. En el celular, CL12 de v8 con el Atrás de Android y el gesto de Atrás del iPhone. Las ventanas abiertas desde afuera se cierran con "Cancelar", la X y Escape (R9 de v8).
- [ ] T088 (T057 de 010, T058 de 009, T048 de 008) V3 de v8: los enlaces de los emails, con los tres pedidos hechos con v11 y comparados en Mailpit con los de v7, más uno pedido con v7 y abierto con v11, según el reemplazo de [quickstart.md de 008](../008-mantenimiento-tecnico/quickstart.md#datos-de-prueba) (CA5, CA10, CA11, CL2, CL9, CL13 y SC-006 de v8).
- [ ] T089 (T058 de 010, T059 de 009, T049 de 008) V5 de v8: la letra "Grande" real de Chrome, con "Mis vehículos" de Beto entre 700 y 1.400 px: 2 columnas desde 800 y 3 desde 1.280 (SC-002 de v8). También:
  - la letra normal desde 500 px;
  - el celular de 320 px con la letra al 200 %;
  - "Muy pequeña";
  - el zoom de 50 % a 200 % (CA3, CA4, CL4, CL5 y SC-003 de v8).
- [ ] T090 (T059 de 010, T061 de 009, T052 de 008) V8 de v8, al hacer el primer commit de la rama de v11: el hook corre las tres búsquedas y el test de las rutas, y pasa. Junto con T139.
- [ ] T091 (T060 de 010, T062 de 009, T053 de 008, T059 de 007) V1 de v7 (US1 de v7): la tarjeta de service en AB 123 CD y en AC 456 EF, en el celular y en la computadora; TalkBack y VoiceOver para el escenario 5; CL10 de v7 con el teclado y con el mouse.
- [ ] T092 (T061 de 010, T063 de 009, T054 de 008, T060 de 007) V2 de v7 (US2 de v7): cada ícono en su lugar, en todas las pantallas, con los estados de la guía de v7 provocados (CL9, CL14 y CL16 de v7).
- [ ] T093 (T062 de 010, T064 de 009, T055 de 008, T061 de 007) V3 de v7 (US3 de v7): el ojo, la X, el paginador y el botón de la cuenta, con "Slow 4G" para CL2, la tablet con mouse para CL3 y la letra al 200 % para CL11 de v7.
- [ ] T094 (T063 de 010, T065 de 009, T056 de 008, T062 de 007) V4 de v7: solo con el teclado en la computadora, y solo con TalkBack y con VoiceOver (FR-004, FR-007 y SC-002 de v7).
- [ ] T095 (T064 de 010, T066 de 009, T057 de 008, T063 de 007) V5 de v7: el modo de alto contraste real de Windows y el verificador de contraste (CA23, CL17 y SC-005 de v7).
- [ ] T096 (T065 de 010, T067 de 009, T058 de 008, T064 de 007) V6 de v7: la letra en "Grande" y al 200 % en el celular de 320 px, y Chrome de escritorio a 320, 375, 800 y 1.280 px (CA4, CL5, CL11, CL15 y SC-006 de v7), junto con T089.
- [ ] T097 (T066 de 010, T068 de 009, T059 de 008, T065 de 007) V7 de v7: "Slow 4G" real, la opción de reducir el movimiento del sistema y los tiempos de v2 a v6 en el celular de referencia (CA24, CL4 y SC-007 de v7).
- [ ] T098 (T067 de 010, T069 de 009, T060 de 008, T066 de 007) V8 de v7: la libreta de AB 123 CD, igual que en v6 (CA5, FR-006 y SC-009 de v7), salvo la línea del kilometraje en la portada, que suma v9 (V5).
- [ ] T099 (T068 de 010, T070 de 009, T061 de 008, T067 de 007, T069 de 006) V1 de v6 (US1): el menú en "Mis vehículos", en un vehículo y en "Mi perfil", en el celular y en la computadora, contando los Atrás, con "Offline" para CL27 y "reducir movimiento" para CL29 de v6.
- [ ] T100 (T069 de 010, T071 de 009, T062 de 008, T068 de 007, T070 de 006) V2 de v6 (US2): "Mi perfil" y "Eliminar cuenta", con "Slow 4G" para CA11, dos cuentas para CA13 y una ventana privada para CL26 de v6.
- [ ] T101 (T070 de 010, T072 de 009, T063 de 008, T069 de 007, T071 de 006) V3 de v6 (US3): cambiar la contraseña con Ana en dos dispositivos, con el bloqueo compartido, el enlace de recuperación y el cambio de email pedidos antes, y los dos "Guardar" casi a la vez (CL28 de v6).
- [ ] T102 (T071 de 010, T073 de 009, T064 de 008, T070 de 007, T072 de 006) V4 de v6 (US4): cambiar el email con Ana, mirando cada email en Mailpit, con Beto y Carla para CA19, `sinconfirmar@mail.com` para CL12 y la sesión de Beto para CL15 de v6.
- [ ] T103 (T072 de 010, T074 de 009, T066 de 008, T072 de 007, T074 de 006) V6 de v6: solo con el teclado en la computadora, y solo con TalkBack y con VoiceOver en los celulares (CA5, CA6 y SC-007 de v6), junto con T094.
- [ ] T104 (T073 de 010, T075 de 009, T067 de 008, T073 de 007, T075 de 006) V7 de v6: el celular de 320 px con la letra al 200 % y Chrome de escritorio a 320, 375, 800 y 1.280 px, con el verificador de contraste (CL9, CL21, CL22, SC-008 y SC-009 de v6), junto con T096.
- [ ] T105 (T074 de 010, T076 de 009, T068 de 008, T074 de 007, T076 de 006) V8 de v6: los tiempos en el celular de referencia con 4G (SC-001 y SC-003 de v6) y, en producción, el email en Gmail y en Outlook (SC-004 de v6), junto con T097.
- [ ] T106 (T075 de 010, T077 de 009, T070 de 008, T076 de 007, T079 de 006, T079 de 005) V1 de v5 (US1): en el celular de referencia y en la computadora, con "Slow 4G" para el escenario 5 y el PDF para el 12.
- [ ] T107 (T076 de 010, T078 de 009, T071 de 008, T077 de 007, T080 de 006, T080 de 005) V2 de v5 (US2): en el celular y en la computadora, mirando la pestaña Red de DevTools al escribir rápido.
- [ ] T108 (T077 de 010, T079 de 009, T072 de 008, T078 de 007, T081 de 006, T081 de 005) V3 de v5 (US3): con Beto (20 vehículos) y Carla (12).
- [ ] T109 (T078 de 010, T080 de 009, T073 de 008, T079 de 007, T082 de 006, T082 de 005) V4 de v5 (US4): con AB 123 CD, volviendo a dejar 37 services antes de cada escenario, y "Slow 4G" para el 9.
- [ ] T110 (T079 de 010, T081 de 009, T074 de 008, T080 de 007, T083 de 006, T083 de 005) V5 de v5 (US5): con dos dispositivos reales, "Offline" y "No throttling".
- [ ] T111 (T080 de 010, T082 de 009, T075 de 008, T081 de 007, T084 de 006, T084 de 005) V6 de v5: el paginador a 320, 375, 800 y 1.280 px y con la letra al 200 % en el celular, en una fila o con "Página X de Y" arriba de las flechas cuando no entra (F1 de v7), junto con T096; AF 999 AA y A 123 BCD (10.000 services) para CL11 de v5.
- [ ] T112 (T081 de 010, T083 de 009, T076 de 008, T082 de 007, T085 de 006, T085 de 005) V7 de v5: teclado, TalkBack y VoiceOver en las dos listas, con las flechas "Página anterior" y "Página siguiente" en el celular.
- [ ] T113 (T082 de 010, T084 de 009, T077 de 008, T083 de 007, T086 de 006, T086 de 005) V8 de v5: los tiempos en el celular de referencia (SC-001 y SC-004 de v5).
- [ ] T114 (T083 de 010, T085 de 009, T079 de 008, T085 de 007, T088 de 006, T088 de 005) V10 de v5: lo que se busca no queda en registros (Docker, `activity_log` y, en producción, el proxy del servidor).
- [ ] T115 (T084 de 010, T086 de 009, T080 de 008, T086 de 007, T089 de 006, T089 de 005) V11 de v5: actualizar con la ventana de editar abierta (CL13 de v5), también sin conexión y con el service eliminado desde la computadora.
- [ ] T116 (T085 de 010, T087 de 009, T081 de 008, T087 de 007, T090 de 006, T090 de 005) V12 de v5: el campo Email con los gestores de contraseñas de Chrome y Safari del iPhone, el teclado del celular, y axe DevTools y Lighthouse en las tres pantallas. También "Email nuevo" de "Cambiar email" (`autocomplete="email"`): el gestor no completa el email actual.
- [ ] T117 (T086 de 010, T088 de 009, T082 de 008, T088 de 007, T091 de 006, T091 de 005, T090 de 004) V1 de v4 en el celular de referencia y en el iPhone, con el teléfono en inglés (calendario, CL19, CL20 y "Slow 4G"). Desde v7, tocar el calendario del campo "Fecha" también abre el del dispositivo.
- [ ] T118 (T087 de 010, T089 de 009, T083 de 008, T089 de 007, T092 de 006, T092 de 005, T091 de 004) V2 de v4 en el celular y en la computadora: Atrás de Android, el gesto de Atrás del iPhone, la confirmación como tarjeta centrada y todas las formas de cerrarla, también la X de las ventanas.
- [ ] T119 (T088 de 010, T090 de 009, T084 de 008, T090 de 007, T093 de 006, T093 de 005, T092 de 004) V3 de v4 en el celular de referencia, con SC-001 de v4 en AD 100 AA.
- [ ] T120 (T089 de 010, T091 de 009, T085 de 008, T091 de 007, T094 de 006, T094 de 005, T093 de 004) V4 de v4, con el PDF para CA28 de v4.
- [ ] T121 (T090 de 010, T092 de 009, T086 de 008, T092 de 007, T095 de 006, T095 de 005, T094 de 004) V5 de v4.
- [ ] T122 (T091 de 010, T093 de 009, T087 de 008, T093 de 007, T096 de 006, T096 de 005, T095 de 004) V6 de v4 en Chrome, Firefox y Safari de Mac, con la opción "Grande" real del navegador (también CA4 de v7). Desde v8, también los cortes de V5 de v8 en Safari, por el error viejo con `rem` en las consultas de medios ([research R2 de 008](../008-mantenimiento-tecnico/research.md#r2-cortes-de-pantalla-y-de-contenedor-en-rem-fr-001-fr-002-rn1-rn2)).
- [ ] T123 (T092 de 010, T094 de 009, T088 de 008, T094 de 007, T097 de 006, T097 de 005, T096 de 004) V7 de v4 con el throttling real de DevTools ("Slow 4G" y "Offline"), "reducir el movimiento" del sistema y dos dispositivos reales.
- [ ] T124 (T093 de 010, T095 de 009, T089 de 008, T095 de 007, T098 de 006, T098 de 005, T097 de 004) V8 de v4: las libretas con Acrobat Reader o `pdffonts`, en un celular y en una computadora sin las tipografías, y el tiempo en el celular de referencia (SC-009 de v4, con el chunk de la libreta que anota T051).
- [ ] T125 (T094 de 010, T096 de 009, T090 de 008, T096 de 007, T099 de 006, T099 de 005, T098 de 004) V9 de v4 (a) con Lighthouse y (c) con el modo oscuro del dispositivo.
- [ ] T126 (T095 de 010, T097 de 009, T091 de 008, T097 de 007, T100 de 006, T100 de 005, T099 de 004) V10 de v4 (b) TalkBack y VoiceOver, (c) el tamaño de texto real de Android y (d) los gestores de contraseñas (junto con T116).
- [ ] T127 (T096 de 010, T098 de 009, T092 de 008, T098 de 007, T101 de 006, T101 de 005, T100 de 004) V11 de v4, el rendimiento en el celular de referencia (SC-002, SC-003, SC-008 y SC-010 de v4), junto con T113.
- [ ] T128 (T097 de 010, T100 de 009, T095 de 008, T101 de 007, T104 de 006, T104 de 005, T103 de 004) V14 de v4, los criterios de v1–v3 que siguen vigentes, con las tablas de cambios de v4, v5, v6, v7, v8, v9, v10 y v11.
- [ ] T129 (T098 de 010, T101 de 009, T096 de 008, T102 de 007, T105 de 006, T105 de 005, T104 de 004, T077 de 003) V1–V8 de v3 y V1–V7 de v4, en el celular de referencia y en la computadora, con dos dispositivos reales y con "Slow 4G" y "Offline" reales.
- [ ] T130 (T099 de 010, T102 de 009, T097 de 008, T103 de 007, T106 de 006, T106 de 005, T105 de 004, T078 de 003) las libretas de 0, 1, 3 y 100 services (T167 de v2 y T096 de v1), más V8 de v4.
- [ ] T131 (T100 de 010, T103 de 009, T098 de 008, T104 de 007, T107 de 006, T107 de 005, T106 de 004, T079 de 003) V9 de v2 en producción (T168 de v2), con los encabezados de `/api/vehicles/<id>`, más V13 de v4. En v9, también los de `PUT /api/vehicles/<id>/mileage`. En v11, también los de `PUT /api/me/language`.
- [ ] T132 (T101 de 010, T104 de 009, T099 de 008, T105 de 007, T108 de 006, T108 de 005, T107 de 004, T080 de 003) V10 de v2 con el SMTP real, en Gmail y en Outlook (T169 de v2). Un enlace usado muestra "Este enlace ya no sirve", con el eslabón cortado. Junto con SC-004 de v6 de T105. Desde v8, también un enlace enviado antes de publicar v8 y abierto después (RN5 de v8). Desde v11, también los emails en inglés, junto con T064.
- [ ] T133 (T102 de 010, T105 de 009, T100 de 008, T106 de 007, T109 de 006, T109 de 005, T108 de 004, T081 de 003) V11 de v2 con la tabla de v3 (T170 de v2 y T098 de v1), más V11 de v4.
- [ ] T134 (T103 de 010, T106 de 009, T102 de 008, T108 de 007, T111 de 006, T111 de 005, T110 de 004, T083 de 003) V13 de v2 en producción con `BACKUP_ENABLED=true`, y V12 de v3 (T172 de v2). La copia incluye `email_changes` y, desde v9, el kilometraje de cada vehículo. Desde v11, también el idioma de cada cuenta y la moneda de cada service.
- [ ] T135 (T104 de 010, T107 de 009, T103 de 008, T109 de 007, T112 de 006, T112 de 005, T111 de 004, T084 de 003) V14 de v2 con Uptime Kuma (T173 de v2).
- [ ] T136 (T105 de 010, T109 de 009, T105 de 008, T111 de 007, T114 de 006, T114 de 005, T113 de 004, T086 de 003) V16 de v2 sobre las pantallas de v11 (T175 de v2 y T099 de v1), más V9 y V10 de v4, con la comprobación de T178 de v2 en el celular, Safari y Firefox.
- [ ] T137 (T106 de 010, T110 de 009, T106 de 008, T112 de 007, T115 de 006, T115 de 005, T114 de 004, T087 de 003) V17 de v2, con una libreta de cada vehículo (T176 de v2 y T100 de v1), más V8 de v4.
- [ ] T138 (T107 de 010, T111 de 009, T107 de 008, T113 de 007, T116 de 006, T116 de 005, T115 de 004, T088 de 003) la revisión de la línea de FR-011 de v2 por alguien que sepa de la ley 25.326, antes de publicar (T177 de v2). Si cambia el texto, se cambia primero en la spec.
- [ ] T139 (T108 de 010, T112 de 009, T108 de 008, T114 de 007, T117 de 006, T117 de 005, T116 de 004, T089 de 003) la comprobación de T004 de v2 al commitear. Un archivo mal formateado en `client/` y otro en `server/` se corrigen en el pre-commit. Junto con T090.
- [ ] T140 (T109 de 010, T113 de 009, T109 de 008, T115 de 007, T118 de 006, T118 de 005) Los 48 px de alto con pantalla táctil en el celular real (Fase 17 de v4):
  - "Anterior" y "Siguiente" desde 640 px;
  - el botón de la cuenta y las opciones del menú, junto con los botones de v4 (CA18 de v4, RN2 y RN3 de v6);
  - los 48 × 48 px del lápiz, el tacho, el ojo, la X y las flechas del paginador (RN3 de v7);
  - desde v9, "Actualizar kilometraje" y los botones de su ventana;
  - desde v10, "Más acciones" y las dos opciones de su menú (RN1 y RN3 de v10);
  - desde v11, el botón de idioma, las dos opciones de la tarjeta "Idioma" y el selector de moneda (RN3 y RN7 de v11).
- [ ] T141 (T110 de 010, T114 de 009, T110 de 008, T116 de 007, T119 de 006, T136 de 005) Escenarios 4 y 9 de V1 de v5 (con F5 y con la dirección copiada en otra pestaña, también con 2019 elegido y con "aceite" escrito), el 9 de V3 de v5 y V11 de v5, en el celular y en la computadora. Desde v8, la dirección copiada lleva `?page` y `?year`.
- [ ] T142 (T111 de 010, T115 de 009, T111 de 008, T117 de 007, T120 de 006) La letra grande en el celular real, Android y iPhone (recorrido de T077 de 005):
  - el encabezado con el botón de la cuenta en la segunda fila, el menú, "Mi perfil" y sus ventanas, y las tarjetas, los botones y los campos de T138 de 005;
  - que Safari parta con guion (`-webkit-hyphens`) aunque no tenga `hyphenate-limit-chars`;
  - desde v7, que los íconos crezcan con el texto y que el ojo pase debajo del campo angosto (CL5 y CL15 de v7). El paginador sigue en una fila, o con "Página X de Y" arriba al 200 % (F1 de v7);
  - desde v9, la tarjeta del kilometraje y su ventana (CL11);
  - desde v10, la barra y el menú "Más acciones" (CL3 y CL13 de v10);
  - desde v11, en los dos idiomas: el botón de idioma, la tarjeta "Idioma" y la fila de moneda y monto (CA15 y CL24 de v11), junto con T066.
- [ ] T143 (T112 de 010, T116 de 009, T112 de 008, T121 de 007) La flecha del filtro por año con la lista abierta ([research R20 de 007](../007-iconos/research.md)):
  - en Chrome y Edge, que reconocen `:open`, apunta hacia arriba;
  - en Firefox y Safari, sin `:open`, queda hacia abajo;
  - también en el celular real, Android y iPhone;
  - desde v11, la flecha del selector de moneda, con la misma regla (R13 de v11).

### Decisiones del dueño que vienen de 010

- [ ] T144 Decidir CL13 de v10 a 320 px con la letra al 200 % ("Actualizar kilometraje" y "Agregar service" no entran en dos renglones), con las tres opciones de "Pendiente del dueño" de [tasks.md de 010](../010-acciones-vehiculo/tasks.md#pendiente-del-dueño). Ahora se mira también en inglés ("Update mileage" y "Add service"), junto con T066. Si se cambia algo, va en una spec nueva o en una tarea agregada a esta lista con su test.
- [ ] T145 Decidir qué hacer con la patente en el registro de PostgreSQL al agregar una patente repetida (de v3), que sigue igual en v11.

### Mantenimiento

- [ ] T146 Actualizar CLAUDE.md con las decisiones de diseño y convenciones nuevas de esta feature, una línea por decisión, con referencia a la spec (p. ej. '[011] …'). No agregar entradas por agregar: solo información transversal y relevante para futuras features. Candidatas (del plan, con lo que decidió esta lista):
  - `[011]` Dos idiomas, `es-AR` (original y predeterminado) y `en-US`: `LanguageProvider` por fuera de `GuanteraProvider` y `useLanguage()` (`language`, `texts`, `setLanguage`), que falla fuera del provider; ningún componente importa `texts`. `texts.ts` tiene los dos diccionarios, y el inglés cumple el tipo del español (`satisfies`): un texto nuevo sin su inglés no compila.
  - `[011]` El idioma inicial es el de `localStorage["guantera-language"]` (`LanguageStorageService`) o, si no hay, el primero de `navigator.languages` (`detectLanguage`: `en…` es inglés). Se guarda solo el elegido a mano o el de la cuenta; `reload()` aplica el de la cuenta en el mismo dibujo que la sesión y salir no lo cambia. `<html lang>` lo sigue.
  - `[011]` jsdom dice que el navegador está en inglés: `jest.setup.ts` deja `["es-AR"]` y `localStorage` vacío antes de cada test, y un test en inglés llama a `setBrowserLanguages(["en-US"])` (y, con sesión, el mock de `GET /api/me` responde `language: "en-US"`). Los componentes sueltos se montan con `renderWithLanguage`.
  - `[011]` `accounts.language` (`DEFAULT 'es-AR'`) se cambia con `PUT /api/me/language`, viaja en `GET /api/me` y en la sesión (`SessionAccount.language`), y elige la plantilla de cada email (`emails.constant.ts` por idioma). Los emails nunca usan el idioma de la pantalla que los pidió.
  - `[011]` `services.currency` (`'ARS'` o `'USD'`) existe solo con un costo (`CHECK` del par); un sembrado o un test que inserta services con costo por SQL manda `currency`. La búsqueda trae `lastCurrency`, la moneda que viene elegida al agregar.
  - `[011]` Los helpers de formato reciben `language`: `groupThousands`, `formatDate`, `parseDate`, `formatDistance`, `parseDistance`, `formatAmount`, `formatCost(cents, currency, language)`. Las millas se convierten con enteros (`kmToMiles`, `milesToKm`, medio hacia arriba) y el server solo conoce kilómetros; `resolveKm` conserva los kilómetros guardados si el número del campo no cambió. Los errores se guardan como claves y el texto se arma al dibujar.
  - Cambiar la convención "Textos en español de Argentina con voseo, copiados tal cual de la spec…" por los dos idiomas, y la línea `[001]` de la libreta (desde [011], en el idioma que se ve, con los títulos de los datos en el contenido y cada costo en su moneda).
  - La línea `[004]` de las tipografías no cambia: el inglés entra en WinAnsi.
  - La línea `[002]` de N+1: el resultado de T054.

  En ese mismo paso, actualizar `specs/README.md`:
  - la fila de 011 (número, nombre, qué aporta, estado y rama), con lo que pase a la próxima spec;
  - las filas de 001, 002, 004, 006, 007, 009 y 010 si cambia su estado;
  - las notas `001 -> 011`, `002 -> 011`, `004 -> 011`, `006 -> 011`, `007 -> 011`, `009 -> 011` y `010 -> 011`, con lo que haya cambiado al implementar (por ejemplo, la moneda en la base, `LanguageStorageService` y los títulos de la libreta en el contenido);
  - el fuera de alcance acumulado.

---

## Dependencies & Execution Order

### Dependencias entre fases

- **Setup (Fase 1)**: T001 primero. T002 ya está hecha. T003 la hace el dueño antes de que el server de desarrollo arranque con v11; no bloquea las tareas de Jest.
- **Foundational (Fase 2)**: después de T001. Bloquea todas las historias.
  - El server (T004–T008) y el client (T009–T020) van en paralelo.
  - En el client: T010 después de T009; T012 después de T011 y T010; T017 después de T013–T016 y T012; T018 después de T010; T019 y T020 después de T012, T017 y T018.
- **US1 (Fase 3)**: después de la Fase 2.
- **US2 (Fase 4)**: después de la Fase 2. El server (T028, T029 y T033) no depende de US1. El client usa `setBrowserLanguages` y la detección: T030–T032 y T034–T036 van después de T021 y T025.
- **US3 (Fase 5)**: después de la Fase 2. Sus tests en inglés usan T021 y T025.
- **US4 (Fase 6)**: después de la Fase 2, y de T021 y T025 para montar en inglés.
- **US5 (Fase 7)**: después de T033 (US2), que pone `language` en el alta y en `SessionAccount`.
- **US6 (Fase 8)**: T048 después de US1–US3; T049 después de T033 y T008; T050 después de US2 y US3.
- **Polish (Fase 9)**: T051–T055 después de todas las historias. T056–T145 las hace el dueño, cuando estén las historias que prueban. T146 es la última.

### Dependencias entre historias

- **US1**: solo la base. Es el producto mínimo.
- **US2**: la base, y T021 y T025 para sus tests en inglés.
- **US3**: la base. Sin US2, la moneda que viene elegida en inglés se prueba con el idioma del navegador.
- **US4**: la base. Sin US1 o US2, la app no llega al inglés, pero el contenido se prueba igual.
- **US5**: la parte del server de US2.
- **US6**: US1–US3 para lo que mide.

### Dentro de cada fase

- Los tests primero, y tienen que fallar (salvo los de verificación).
- En el server: migración, tipos y esquemas, DAOs, services, controladores y rutas.
- En el client: tipos y constantes, helpers, services, contextos, componentes y páginas.
- Cada fase termina con su checkpoint.

### Parallel Opportunities

- En la Fase 2, el server y el client son dos líneas independientes. Dentro del client, T013–T016 son cuatro archivos de tests distintos, y T019 (componentes) y T020 (páginas) tocan carpetas distintas.
- En US2, el server (T028, T029 y T033) va en paralelo con el client, y T030, T031 y T032 son tests de archivos distintos.
- En US3, T037 y T040 (server) van en paralelo con T038, T039, T041 y T042 (client).
- US4 (client) y US5 (server) se pueden hacer a la vez.
- T049 (carga) y T048 (tests) van en paralelo.

---

## Parallel Example: Foundational

```text
Server:  T004 migrate.test.ts   T006 tipos y esquemas   T007 tests de services con moneda
Client:  T009 texts.test.ts     T011 LanguageProvider.test.tsx
Client:  T013 números y fechas  T014 distancias   T015 montos   T016 textos, validación y libreta
Client:  T019 componentes       T020 páginas, rutas y libreta
```

## Parallel Example: User Story 1

```text
T021 language.mock.ts, jest.setup.ts y detectLanguage.test.ts
T022 resolveKm.test.ts
T023 ServiceRecordFormPage.test.tsx y UpdateMileagePage.test.tsx en inglés
T024 GuanteraRouter.english.test.tsx
```

## Parallel Example: User Story 2

```text
Server: T028 language.route.test.ts    T029 account, me y session
Client: T030 storage, provider y accountService   T031 LanguageToggle y pantallas sin sesión   T032 LanguageCard y ProfilePage
```

## Parallel Example: User Story 3, User Story 4 y User Story 5

```text
T037 lastCurrency (server)   T038 CostField.test.tsx   T039 ventana y lista con moneda
T043 libreta en inglés (client)
T045 mail.service.test.ts    T046 emails en las rutas (server)
```

---

## Implementation Strategy

### MVP primero (US1)

1. Fase 1: Setup (T001; T003 la hace el dueño).
2. Fase 2: Foundational, con el server y el client en paralelo.
3. Fase 3: US1.
4. **Parar y validar**: V1 y V5 de quickstart.md con el navegador en inglés. Guantera se usa entera en inglés, con millas y fechas de Estados Unidos; la moneda se guarda en ARS y se ve en su formato.

### Entrega incremental

1. Base → la app como v10, con la moneda guardada.
2. US1 → inglés con el navegador, millas (MVP).
3. US2 → elegir el idioma y que lo recuerde la cuenta.
4. US3 → elegir la moneda.
5. US4 y US5 → la libreta y los emails en el idioma.
6. US6 → accesibilidad, disposición y carga.
7. Cierre → controles, el recorrido del agente, las verificaciones del dueño y el mantenimiento.

### Con más de una persona

- Una persona en el server: T004–T008, T028, T029, T033, T037, T040, T045–T047 y T049.
- Otra en el client: T009–T027, T030–T032, T034–T036, T038, T039, T041–T044 y T048.
- T050 y T055, al final, con la app entera.

---

## Notes

- [P] = otros archivos, sin dependencias pendientes.
- [USn] = la historia de la tarea, para seguirla de punta a punta.
- Los tests fallan antes de implementar, salvo los de verificación de "Decisiones de esta lista".
- Al terminar cada fase, su checkpoint. Ninguna tarea commitea: lo hace el dueño.
- Los textos se copian de la spec tal cual. Si el dueño corrige uno, cambian juntos la tabla de la spec, `texts.ts` y su test.
- Lo que se compruebe en Chrome y no tenga test de Jest se anota al final de esta lista, con cómo se midió.
