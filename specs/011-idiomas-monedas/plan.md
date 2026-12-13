# Implementation Plan: Guantera v11 — Inglés de Estados Unidos y moneda de cada service

**Branch**: `011-idiomas-monedas` | **Date**: 2026-12-13 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/011-idiomas-monedas/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

v11 suma el inglés de Estados Unidos como segundo idioma, con fechas MM/DD/YYYY, coma de miles y millas, y la moneda de cada costo: peso argentino (ARS) o dólar estadounidense (USD). El idioma se toma del navegador en la primera visita, se cambia con un botón al pie de las pantallas sin sesión y con la tarjeta "Idioma" de "Mi perfil", y queda guardado en la cuenta para todos los dispositivos. Los emails van en el idioma de la cuenta y la libreta en el que se ve. Las distancias se siguen guardando en kilómetros, y las direcciones no cambian.

**Enfoque técnico**:

- **Datos**: `accounts.language` (`'es-AR'` o `'en-US'`, en español por omisión) y `services.currency` (`'ARS'` o `'USD'`, solo junto con un costo, con un `CHECK` del par). La migración `0007` deja en pesos los costos que ya existen ([data-model.md](./data-model.md#migración-0007), research R1–R3).
- **API** ([contracts/api.md](./contracts/api.md)):
  - `GET /api/me` suma `language`; `POST /api/accounts` lo pide; `PUT /api/me/language` lo cambia con un `UPDATE` (gana el último). La sesión lo trae de la fila que ya lee (R4).
  - Los services suman `currency` en todas sus lecturas y escrituras, y la búsqueda suma `lastCurrency`, la moneda que viene elegida, en su misma sentencia (R2, R14).
  - Los emails salen de plantillas por idioma, con el idioma tomado de sentencias que ya existen (R5).
- **Client** ([contracts/ui.md](./contracts/ui.md)):
  - `LanguageProvider` y `useLanguage()`, con los dos diccionarios en `texts.ts`; el inglés tiene que tener la forma del español o no compila (R6, R18).
  - El idioma inicial sale de lo recordado o del navegador; `reload()` aplica el de la cuenta al abrir la sesión; `<html lang>` lo sigue (R7, R8).
  - `LanguageToggle` al pie de `AuthCard`, `LanguageCard` en "Mi perfil" y `CostField` en la ventana del service (R9, R10, R13).
  - Los helpers de formato reciben el idioma; las millas se convierten con enteros, y un número de millas que no cambió conserva los kilómetros guardados (R11, R12, R15).
  - La libreta recibe el idioma, y su contrato, que vive en 001, ya está actualizado (R16).
- **Carga**: `seed.ts` con cuentas en inglés y costos en USD, y `load-test.js` con `currency` y la acción `language` (R17).
- **Lo que viene de 010**: T039–T112 y las dos decisiones del dueño se hacen sobre v11, en los dos idiomas donde corresponda ([quickstart.md](./quickstart.md#verificaciones-que-vienen-de-010), R21).

## Technical Context

**Language/Version**: sin cambios. Client: TypeScript 5.9 y React 19 sobre Node.js 22. Server: TypeScript 5.9 strict con ESM sobre Node.js 24.

**Primary Dependencies**: sin dependencias nuevas en ningún paquete. Client: `react`, `react-dom`, `react-router`, `pdf-lib`, `@pdf-lib/fontkit` y `lucide-react` (suma el ícono `Languages`, que ya trae). Server: Fastify 5, TypeBox, `pg`, `@node-rs/argon2` y `nodemailer`. Sin biblioteca de traducción ni `Intl` (R6).

**Storage**: PostgreSQL 18. La migración `0007_idiomas_monedas.sql` suma `accounts.language` y `services.currency` con sus `CHECK`, y pasa a `'ARS'` los services con costo ([data-model.md](./data-model.md#migración-0007)). No inserta filas ni toca `vehicles`. En el navegador, `localStorage["guantera-language"]` guarda solo el idioma elegido a mano o el de la cuenta (R7).

**Testing**:

- **Server**: Jest con `app.inject()` contra PostgreSQL real. La migración sobre una base de v10, el alta con el idioma, `PUT /api/me/language` con cada error, los tres emails en cada idioma, los services con moneda y el par que no coincide, `lastCurrency` y el conteo de sentencias ([research R20](./research.md#r20-pruebas)).
- **Client**: Jest + Testing Library + jest-axe, con `renderAppStrict` para montar la app en una dirección y en un idioma: los helpers con los ejemplos de la spec, el provider del idioma, el botón, la tarjeta, el selector de moneda, la ventana del service, "Actualizar kilometraje", la libreta y la app en inglés.
- **Carga**: k6 con cuentas en inglés, services en USD y la acción `language` (R17).
- **Cobertura**: 70 % o más en los dos paquetes.
- **Disposición**: Chrome de escritorio con `<iframe>` del mismo origen o sin ventana por CDP, a 320 px con la letra al 200 % y con la letra normal, en los dos idiomas ([005], [010]).
- **Manual**: [quickstart.md](./quickstart.md), V1–V14 y las verificaciones que vienen de 010.

**Target Platform**: sin cambios. Los navegadores de los últimos 2 años de v1, en celular y computadora, y Linux con Docker Compose en los servidores del dueño.

**Project Type**: aplicación web con una SPA (client) y una API REST JSON (server) en el mismo origen.

**Performance Goals** (RN13, SC-004, SC-009):

- Cambiar de idioma: al instante sin sesión, y menos de 1 s en "Mi perfil", desde que se elige hasta el aviso, en el celular de referencia con 4G.
- Los tiempos de v2 a v10 no cambian en ninguno de los dos idiomas: las lecturas no suman consultas.
- Con 1.000 dueños, la mitad en inglés, el 95 % de cada acción por debajo de su tiempo, también `language`, sin errores.

**Constraints**:

- Sin N+1 y una cantidad fija de sentencias por endpoint ([contracts/api.md](./contracts/api.md#consultas-por-endpoint)), ninguna en un bucle (CLAUDE.md).
- Cada regla de concurrencia, una sola sentencia atómica: cambiar el idioma (CL9) y guardar un service con su moneda.
- Las distancias se guardan siempre en kilómetros; la comparación de RN3 de v9 no cambia (principio 2).
- Textos exactos de la spec en los dos idiomas, con formatos propios sin `Intl`. Las direcciones, las mismas.
- WCAG 2.2 AA, 320 px y letra al 200 % en los dos idiomas (FR-015).
- Solo colores de RN1 de v4 y medidas en `rem`, sin valores sueltos en los `.css` ([004], [008]).
- Sin comentarios ni secretos (CLAUDE.md).

**Scale/Scope**:

- **Client**:
  - **Nuevos**: `contexts/LanguageContext/` (`LanguageContext.tsx`, `LanguageProvider.tsx`), `hooks/useLanguage.tsx`, `components/LanguageToggle/`, `components/LanguageCard/` y `components/CostField/` (cada uno con `.tsx` y `.css`), y los helpers `formatAmount`, `formatDistance`, `parseDistance`, `toDisplayDistance`, `resolveKm`, `kmToMiles`, `milesToKm` y `detectLanguage`.
  - **Cambian**:
    - los 48 archivos que importan `texts` pasan a `useLanguage()`;
    - helpers: `groupThousands`, `formatDate`, `parseDate`, `formatCost`, `parseCost`, `formatKm` (lo reemplaza `formatDistance`), `parseKm` (lo reemplaza `parseDistance`), `formatLastRecord`, `formatRecordCount`, `formatFilterCount`, `formatDeleteVehicleText`, `validateServiceRecordForm` y `buildLogbookContent`;
    - pantallas y componentes: `AuthCard`, `DateField`, `ServiceRecordFormPage`, `UpdateMileagePage`, `ProfilePage`, `ServiceRecordItem`, `VehicleCard`, `MileageCard` y los que muestran fechas o números;
    - estado y E/S: `App.tsx`, `GuanteraProvider`, `accountService`, `vehicleService`, `logbookPdfService`;
    - además: `texts.ts` (los dos diccionarios), `vars.ts`, `global.css` (`--cost-amount-min-width`) y `types/` (`app.ts`, `contexts.ts`, `props.ts`).
  - **Tests**: los nuevos de cada componente, hook y helper nuevo, y los que cambian por los textos y los formatos. Los mocks de `Me`, `ServiceRecord` y `VehicleRecordsPage` suman `language`, `currency` y `lastCurrency`. Una utilidad de test monta la app en un idioma.
- **Server**:
  - 1 migración.
  - 1 endpoint nuevo en `profile.route.ts`, con su controlador, service, DAO y esquema.
  - Cambian `AccountDAO`, `SessionDAO`, `VehicleDAO`, `ServiceRecordDAO`, `AccountService`, `PasswordResetService`, `ProfileService`, `ServiceRecordService`, `MailService`, el plugin de sesión, los esquemas `account`, `profile`, `me` y `service_record`, `emails.constant.ts`, `vars.constant.ts` y `types/app.ts`.
  - `load-test.js`, `seed.ts` y el README.
  - **Tests**: `language.route.test.ts` (nuevo), y cambian `migrate`, `account.route`, `password_reset.route`, `profile.route`, `service_record.route`, `service_search.route`, `vehicle.route`, `me.route`, `session.mock` y los de `mail.service`.

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principio (constitución 3.0.0) | Cómo lo cumple el plan | Antes de Phase 0 | Después de Phase 1 |
| --- | --- | --- | --- |
| **1. Lo más simple que cumpla la spec** | Sin dependencias nuevas: un contexto y dos diccionarios tipados en lugar de una biblioteca de traducción (R6). Dos columnas en tablas que ya existen, con `CHECK`, en lugar de tablas o tipos nuevos (R1, R2). Un endpoint de una sentencia (R4). El idioma de cada email y `lastCurrency` salen de sentencias que ya existen (R5, R14). El selector de moneda es un `<select>` nativo con el arreglo de `DateField` (R13), y la tarjeta usa radios nativos (R10). Lo que no es lo más corto sale de la spec y está en research: la conversión con enteros, para que las millas vuelvan exactas (R12, CL22), y conservar los kilómetros si el número no cambió (FR-014) | ✅ | ✅ |
| **2. Idiomas y mercado** | Español rioplatense con voseo, original y predeterminado (`DEFAULT 'es-AR'`, R1, R7), e inglés de Estados Unidos. Cada idioma con sus formatos y su unidad, con helpers propios (R11, R12). Las distancias se guardan en kilómetros y el server no conoce las millas (R12). Cada costo con su moneda, sin conversiones ni totales (R2, R15). Las direcciones no cambian (contracts/ui.md, "Rutas"). Todo texto nuevo, en los dos idiomas: el tipo de los diccionarios no compila si falta uno (R6, R18, CL10) | ✅ | ✅ |
| **3. Cero alcance fantasma** | Solo lo de la spec y sus aclaraciones. Lo que el plan decide por su cuenta es técnico y sale de requisitos que sí están: el endpoint del idioma (R4), dónde se recuerda el idioma en el navegador (R7, FR-008), `lastCurrency` en la búsqueda (R14, RN7) y los títulos de los datos en el contenido de la libreta (R16). No suma idiomas, monedas, conversiones, totales, un selector de idioma en el menú de la cuenta, títulos de pestaña por pantalla ni direcciones por idioma (Fuera de alcance) | ✅ | ✅ |
| **4. Verificable sin leer código** | [quickstart.md](./quickstart.md) relaciona cada CA, CL y SC con una comprobación en la app (V1–V14): el idioma del navegador con DevTools o la configuración, dos dispositivos, Mailpit para los emails, `psql` para lo guardado, la libreta, el lector de pantalla en inglés, DevTools para la letra y "Offline", el cronómetro y k6. CL10 se comprueba con `npm run type-check` y la tabla de textos | ✅ | ✅ |
| **5. Respeto por los datos del usuario** | Se suman solo el idioma de la cuenta y la moneda de cada costo (Assumptions). El idioma recordado queda en ese navegador, en `localStorage`, y no viaja al server (R7: se descartó una cookie). El idioma se borra con la cuenta y va en las copias como el resto. Cada sentencia filtra por la cuenta de la sesión; la prueba de carga comprueba que nadie recibe datos de otra cuenta | ✅ | ✅ |

**Convenciones de CLAUDE.md**:

- Se mantienen las capas: `pages/` orquesta (`ProfilePage`, `ServiceRecordFormPage`, `UpdateMileagePage`), `components/` presenta (`LanguageToggle`, `LanguageCard`, `CostField`), `helpers/` reglas puras (los de formato con `language`), `services/` E/S y `contexts/` estado (`LanguageContext`) en el client; `routes/` → `controllers/` → `services/` → `daos/` en el server.
- Se mantienen también:
  - un `.tsx` + `.css` por componente en su carpeta PascalCase, y archivos en snake_case con sufijo en el server;
  - los objetos exportados por defecto, los helpers con varias funciones como un solo objeto, `constants/` solo con datos (`texts.ts` y `emails.constant.ts` son diccionarios) y los tipos solo en `src/types/`;
  - los códigos en `codes.constant.ts` (ninguno nuevo) y ningún literal suelto en `src/`;
  - la validación repetida en client y server, sin paquete compartido;
  - formatos con helpers propios, sin `Intl`, ahora en los dos idiomas;
  - las variables por uso en `global.css` y las medidas en `rem` ([004], [008]);
  - los íconos con `Icon` y `lucide-react` ([007]);
  - los tests espejo en `__tests__/`, sin comentarios y sin secretos.
- Cambia una: "Textos en español de Argentina con voseo, copiados tal cual de la spec" pasa a nombrar los dos idiomas (paso de mantenimiento). La constitución ya está enmendada (3.0.0).
- "Cada bug lleva un test que falla antes de la corrección", como siempre.

**Resultado**: pasa en los dos momentos. No hay violaciones que justificar.

## Project Structure

### Documentation (this feature)

```text
specs/011-idiomas-monedas/
├── spec.md              # Spec (con las aclaraciones del 2026-12-13, antes de redactarla y de /speckit-clarify)
├── plan.md              # Este archivo
├── research.md          # Phase 0: decisiones R1–R21
├── data-model.md        # Phase 1: migración 0007, sentencias que cambian, validación y estado del client
├── quickstart.md        # Phase 1: controles, datos de prueba, escenarios V1–V14 y verificaciones que vienen de 010
├── contracts/
│   ├── api.md           # Cambios sobre la API de v10: language, PUT /api/me/language, currency, lastCurrency y emails
│   └── ui.md            # LanguageProvider, LanguageToggle, LanguageCard, CostField, formatos, textos, foco y accesibilidad
├── checklists/
│   └── requirements.md  # Checklist de la spec
└── tasks.md             # Phase 2 (/speckit-tasks; no lo crea /speckit-plan)
```

Este plan también actualizó el [contrato de la libreta](../001-libreta-services/contracts/libreta-pdf.md), que sigue viviendo en 001, con la nota "Modificado por 011" y la tabla de textos en inglés (research R16), y la fila de 011 de [specs/README.md](../README.md). Siguen vigentes [contracts/api.md de 009](../009-kilometraje-actual/contracts/api.md), [contracts/addresses.md de 008](../008-mantenimiento-tecnico/contracts/addresses.md) y [contracts/operations.md de v2](../002-cuentas-sincronizacion/contracts/operations.md).

### Source Code (repository root)

Solo lo que cambia. El resto queda como en el [plan de v10](../010-acciones-vehiculo/plan.md#source-code-repository-root).

```text
.
├── CLAUDE.md                                   # Paso de mantenimiento al final (ver Fases)
├── README.md                                   # La prueba de carga con idiomas y monedas
├── specs/README.md                             # Mapa de specs (al planificar y otra vez al cerrar)
├── specs/001-libreta-services/contracts/libreta-pdf.md   # Idioma, formatos y moneda (ya actualizado)
├── client/
│   ├── src/
│   │   ├── App.tsx                             # LanguageProvider por fuera de GuanteraProvider
│   │   ├── contexts/LanguageContext/           # Nuevo: LanguageContext y LanguageProvider
│   │   ├── hooks/useLanguage.tsx               # Nuevo
│   │   ├── components/
│   │   │   ├── LanguageToggle/                 # Nuevo: el botón sin sesión
│   │   │   ├── LanguageCard/                   # Nuevo: la tarjeta "Idioma"
│   │   │   ├── CostField/                      # Nuevo: selector de moneda y monto
│   │   │   ├── AuthCard/                       # El pie con LanguageToggle
│   │   │   ├── DateField/                      # Formato de la fecha del idioma
│   │   │   └── …                               # Los que muestran textos, fechas o números: useLanguage()
│   │   ├── pages/
│   │   │   ├── ProfilePage/                    # LanguageCard y updateLanguage
│   │   │   ├── ServiceRecordFormPage/          # CostField, millas y moneda que viene elegida
│   │   │   ├── UpdateMileagePage/              # Millas y resolveKm
│   │   │   └── …                               # useLanguage()
│   │   ├── contexts/GuanteraContext/GuanteraProvider.tsx   # reload aplica el idioma; updateLanguage; currency
│   │   ├── services/accountService.ts  vehicleService.ts   # createAccount con language, updateLanguage; currency
│   │   ├── services/logbookPdfService.ts       # Dibuja los títulos que trae el contenido
│   │   ├── helpers/                            # Formatos por idioma, millas, moneda y libreta
│   │   ├── constants/texts.ts  vars.ts         # Los dos diccionarios; idiomas, monedas y conversión
│   │   ├── styles/global.css                   # --cost-amount-min-width
│   │   └── types/                              # Language, Currency, Texts, currency, lastCurrency, contexto y props
│   └── __tests__/                              # Espejo de lo de arriba; utilidad para montar en un idioma
└── server/
    ├── migrations/0007_idiomas_monedas.sql     # accounts.language, services.currency y el par
    ├── src/routes/profile.route.ts  account.route.ts       # PUT /me/language; SignupBody
    ├── src/controllers/profile.controller.ts  account.controller.ts
    ├── src/services/                           # account, password_reset, profile, service_record y mail
    ├── src/daos/                               # account, session, vehicle y service_record
    ├── src/plugins/session.plugin.ts           # request.account con language
    ├── src/schemas/                            # account, profile, me y service_record
    ├── src/constants/emails.constant.ts  vars.constant.ts  # Plantillas por idioma; LANGUAGES y CURRENCIES
    ├── src/types/app.ts                        # Language, Currency y los campos nuevos
    ├── __tests__/                              # language (nuevo) y los que cambian; session.mock con currency
    └── load/load-test.js  seed.ts              # Cuentas en inglés, USD y la acción language
```

**Structure Decision**: los dos paquetes de v10, `client/` y `server/`, con sus capas. v11 no agrega carpetas de primer nivel. El idioma es un contexto propio, no parte de `GuanteraProvider`, porque vale también sin sesión y lo usan todas las pantallas. El endpoint del idioma va en `profile.route.ts`, con los demás cambios de "Mi perfil". `CostField` es un componente porque junta dos controles con su disposición; `LanguageCard` y `LanguageToggle`, porque tienen su marcado y sus estilos.

## Fases de implementación

El detalle va en `tasks.md` (`/speckit-tasks`). Cada fase termina con los tests de los dos paquetes en verde, y la app se puede usar en el navegador al final de cada una.

0. **Antes de tocar el código**: con v10 corriendo, prepará los datos de "Antes de publicar v11" de [quickstart.md](./quickstart.md#datos-de-prueba) (dos services de AB 123 CD, con y sin costo, y su libreta de v10), para V7 y V8.
1. **Base**:
   - la migración `0007` con su test sobre una base de v10 (CA6, CA22, los `CHECK`, una sola vez), y `currency` en `seed.ts` y en los tests que insertan services con costo;
   - en el server, los tipos, `LanguageString`, `CurrencyString`, `LANGUAGES` y `CURRENCIES`;
   - `currency` en las escrituras y lecturas de services, con el par en `isNormalizedData` (CL6), y en los tipos y las llamadas del client: desde la migración, un costo sin moneda no se guarda, así que no puede esperar a US3 (agregado al armar las tareas, research R3). El formulario la manda desde su estado, que arranca con la del service o con `DEFAULT_CURRENCY[language]`;
   - en el client, `LanguageProvider` (por ahora siempre en español), `useLanguage()`, `texts.ts` con los dos diccionarios copiados de la spec y su tipo, y el paso de los 48 archivos a `useLanguage()`, con los tests en español en verde. En español cambian solo los dos textos del costo, y el campo de costo pierde el "$" junto con `costPrefix`. Los títulos de los datos de la libreta pasan al contenido (R16), porque `logbookPdfService` ya no puede importar `texts`;
   - los helpers de formato con `language`, en los dos idiomas, con sus tests (tablas de RN5, RN6 y RN7, CL4, CL21, CL22).
2. **User Story 1 (P1)**:
   - detección del idioma del navegador y `<html lang>` (CA1, CL1, CL2, CL17);
   - millas en todas las pantallas, la ventana del service y "Actualizar kilometraje", con `resolveKm` (CA9–CA13, CL3, CL12, CL13);
   - la app montada en inglés sin textos en español (CA8, CA14, CA17).
   Es el producto mínimo de v11: Guantera se usa entera en inglés, con millas.
3. **User Story 2 (P1)**:
   - server: `language` en el alta, en la sesión y en `GET /api/me`, y `PUT /api/me/language` con `language.route.test.ts`;
   - client: lo recordado en `localStorage` (R7), `LanguageToggle` en `AuthCard` (CA2, CA7, CL25, CL26), `reload()` con el idioma (CA3, CA5, CA6, CL11, CL19, CL20) y `LanguageCard` en "Mi perfil" (CA4, CA28, CL18).
4. **User Story 3 (P1)**:
   - server: `lastCurrency` en la búsqueda, con sus tests (CL14). La moneda en las escrituras y lecturas ya viene de la base;
   - client: `CostField`, la moneda que viene elegida, y las pruebas de la moneda guardada y mostrada y de los mensajes del costo (CA18–CA24, CL5, CL6, CL15, CL16, CL24).
5. **User Story 4 (P2)**: las pruebas de la libreta en inglés, porque `buildLogbookContent` con el idioma y los títulos de los datos, y `logbookPdfService` sin `texts`, ya vienen de la base; y el test del ancho de la portada en inglés (CA26, CA27, CL7).
6. **User Story 5 (P2)**: las plantillas por idioma en `emails.constant.ts`, `MailService` con `language` y el idioma de cada envío, con los tests de los tres emails (CA25, CL8, CL26).
7. **User Story 6 (P3)**:
   - jest-axe en los componentes nuevos y en las pantallas en inglés (CA17, RN12);
   - `load-test.js` con `currency` y `language`, `seed.ts` con cuentas en inglés y el README (SC-009);
   - la disposición a 320 px con la letra al 200 % y con la letra normal, en los dos idiomas, en Chrome (CA15, CL24), y `--cost-amount-min-width` fijada con esa medida.
8. **Polish y cierre**:
   1. Lint, type-check, cobertura de 70 % o más y build en los dos paquetes, y la imagen de producción. Los controles de [quickstart.md](./quickstart.md#controles-automáticos), con `sh .husky/pre-commit`. `nplus1 scan` otra vez (T069 de 003).
   2. Un recorrido de un agente en Chrome de escritorio con lo que se pueda probar ahí: V1–V9 con dos sesiones y dos idiomas de navegador, Mailpit, "Offline" y "Slow 4G", V10 en inglés, V11 en marcos de 320, 768 y 1.280 px con la letra normal y al 200 %, y las libretas de V8.
   3. Verificaciones manuales de [quickstart.md](./quickstart.md): V1–V14 en el celular y en la computadora, y las que vienen de 010 (T039–T112, salvo las hechas, y las dos decisiones del dueño). Las hace el dueño.
   4. **Mantenimiento**: Actualizar CLAUDE.md con las decisiones de diseño y convenciones nuevas de esta feature, una línea por decisión, con referencia a la spec (p. ej. '[011] …'). No agregar entradas por agregar: solo información transversal y relevante para futuras features. Candidatas:
      - `[011]` Dos idiomas, `es-AR` (original y predeterminado) y `en-US`: `LanguageProvider` por fuera de `GuanteraProvider` y `useLanguage()` (`language`, `texts`, `setLanguage`); ningún componente importa `texts`. `texts.ts` tiene los dos diccionarios, y el inglés cumple el tipo del español (`satisfies`): un texto nuevo sin su inglés no compila.
      - `[011]` El idioma inicial es el de `localStorage["guantera-language"]` o, si no hay, el primero de `navigator.languages` (`en…` es inglés). Se guarda solo el elegido a mano o el de la cuenta; `reload()` aplica el de la cuenta en el mismo dibujo que la sesión y salir no lo cambia. `<html lang>` lo sigue.
      - `[011]` `accounts.language` (`DEFAULT 'es-AR'`) se cambia con `PUT /api/me/language`, viaja en `GET /api/me` y en la sesión (`SessionAccount.language`), y elige la plantilla de cada email (`emails.constant.ts` por idioma). Los emails nunca usan el idioma de la pantalla que los pidió.
      - `[011]` `services.currency` (`'ARS'` o `'USD'`) existe solo con un costo (`CHECK` del par); un sembrado o un test que inserta services con costo por SQL manda `currency`. La búsqueda trae `lastCurrency`, la moneda que viene elegida al agregar.
      - `[011]` Los helpers de formato reciben `language`: `groupThousands`, `formatDate`, `parseDate`, `formatDistance`, `parseDistance`, `formatAmount`, `formatCost(cents, currency, language)`. Las millas se convierten con enteros (`kmToMiles`, `milesToKm`, medio hacia arriba) y el server solo conoce kilómetros; `resolveKm` conserva los kilómetros guardados si el número del campo no cambió.
      - Cambiar la convención "Textos en español de Argentina con voseo, copiados tal cual de la spec…" por los dos idiomas, y la línea `[001]` de la libreta (desde [011], en el idioma que se ve y con cada costo en su moneda).
      - La línea `[004]` de las tipografías no cambia: el inglés entra en WinAnsi.

      En ese mismo paso, actualizar `specs/README.md`:
      - la fila de 011 (número, nombre, qué aporta, estado y rama);
      - las filas de 001, 002, 004, 006, 007, 009 y 010 si cambia su estado;
      - las notas `001 -> 011`, `002 -> 011`, `004 -> 011`, `006 -> 011`, `007 -> 011`, `009 -> 011` y `010 -> 011`, con lo que haya cambiado al implementar;
      - el fuera de alcance acumulado.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

Siguen vigentes las justificaciones de v1 a v10 (ver el [plan de v4](../004-diseno-busqueda/plan.md#complexity-tracking)). v11 no agrega violaciones: no suma dependencias, capas ni paquetes. Las decisiones que no son las más cortas salen de la spec y están en research: la conversión de millas con enteros, para que un número escrito vuelva exacto y el medio redondee hacia arriba (R12, SC-003, CL22), y conservar los kilómetros guardados cuando el número de millas no cambió (R12, FR-014, CL12, CL13).
