# Research: Guantera v11 — Inglés de Estados Unidos y moneda de cada service

**Fecha**: 2026-12-13 · **Spec**: [spec.md](./spec.md) · **Plan**: [plan.md](./plan.md) · **Base**: research de [v10](../010-acciones-vehiculo/research.md), [v9](../009-kilometraje-actual/research.md), [v8](../008-mantenimiento-tecnico/research.md), [v7](../007-iconos/research.md), [v6](../006-mi-perfil/research.md), [v5](../005-listas-paginadas/research.md), [v4](../004-diseno-busqueda/research.md), [v3](../003-varios-vehiculos/research.md), [v2](../002-cuentas-sincronizacion/research.md) y [v1](../001-libreta-services/research.md)

Siguen vigentes todas las decisiones de v1 a v10 salvo lo que este documento cambia. Las referencias a otras versiones dicen "R8 de v1"; sin esa aclaración, el número es de este documento.

La spec llegó al plan con doce aclaraciones del dueño: siete antes de redactarla y cinco con `/speckit-clarify`, todas con la opción recomendada. El dueño pasó al plan sin corregir la tabla de "Textos de la interfaz", así que sus textos en inglés se copian tal cual (R18). Lo que la spec no decide es técnico (dónde se guardan el idioma y la moneda, cómo llega el idioma a cada pantalla, cómo se convierten las millas sin errores de redondeo, cómo se arma el selector de moneda) y lo decide este documento. No queda nada sin aclarar.

## Resumen

| #   | Tema | Decisión en una línea |
| --- | --- | --- |
| R1  | Idioma de la cuenta (Key Entities, FR-007, FR-009, CA6) | `accounts.language text NOT NULL DEFAULT 'es-AR'`, con `CHECK` de `'es-AR'` o `'en-US'`. Las cuentas que ya existen quedan en español sin reescribir filas |
| R2  | Moneda de cada service (Key Entities, FR-013, CA22) | `services.currency text`, `'ARS'` o `'USD'`, con `CHECK ((cost_cents IS NULL) = (currency IS NULL))`. Los services con costo pasan a `'ARS'` |
| R3  | Migración `0007` | Un archivo con las dos columnas, el `UPDATE` de los costos y la restricción del par, en la transacción del runner. Lo que inserta services con costo por SQL suma `currency` |
| R4  | API del idioma (RN2, FR-007, FR-009, CL9) | `GET /api/me` suma `language`; `POST /api/accounts` lo pide; `PUT /api/me/language` lo cambia con un `UPDATE` (gana el último). La sesión lo trae de la fila que ya lee |
| R5  | Emails en el idioma de la cuenta (RN10, FR-012, CA25, CL8, CL26) | Plantillas por idioma en `emails.constant.ts`. Cada envío toma el idioma de la fila que ya escribe o lee, sin sentencias nuevas |
| R6  | El idioma en el client (FR-001, FR-002, CL10) | `LanguageProvider` arriba de todo y `useLanguage()`, que da `language` y `texts`. `texts.ts` tiene los dos diccionarios, y el inglés tiene que tener la forma del español o no compila. Sin bibliotecas |
| R7  | Idioma inicial y recordado (RN2, FR-004, FR-008, CL1, CL2, CL17) | Al arrancar, el guardado en `localStorage` o, si no hay, el primero de `navigator.languages`. Se guarda solo el elegido a mano o el de la cuenta. `<html lang>` lo sigue |
| R8  | Con la sesión iniciada (RN2, CL11, CL19, CL20) | `reload()` aplica el idioma de la cuenta en el mismo cambio de estado que abre la sesión. Salir no lo cambia |
| R9  | Botón de idioma sin sesión (RN3, FR-005, CL25, CL26) | `LanguageToggle` al pie de `AuthCard`: `Action` de texto con `Languages` y el nombre del otro idioma en su idioma. Solo cambia la pantalla y lo recordado |
| R10 | Tarjeta "Idioma" de "Mi perfil" (RN3, FR-006, CL18) | `LanguageCard`, con dos radios nativos en un `radiogroup`. Elegir guarda con `PUT /api/me/language`; si falla, vuelve la opción de antes y aparece `saveError` |
| R11 | Fechas y números por idioma (RN5, FR-003, CL4, CL21) | Los helpers de formato y lectura reciben `language`. Mismas reglas, separadores y orden de la fecha según el idioma, sin `Intl` |
| R12 | Kilómetros y millas (RN6, FR-014, CL12, CL13, CL22) | Conversión con enteros, exacta y con el medio hacia arriba. Un campo cuyo número de millas no cambió conserva los kilómetros guardados |
| R13 | Selector de moneda y monto (RN7, FR-010, CL5, CL6, CL15, CL16, CL24) | `CostField`: un `<select>` nativo con el código encima (como `DateField`) y el monto, en una fila que pasa de renglón sola si no entra |
| R14 | Moneda que viene elegida (RN7, CA20, CA21, CL14) | `lastCurrency` en la respuesta de la búsqueda de services, calculada en la misma sentencia. Sin ella, ARS en español y USD en inglés |
| R15 | Cómo se muestra el costo (RN7, FR-011, CA18, CA19, CA24) | `formatCost(costCents, currency, language)` con la tabla de RN7, y `formatAmount` para el número solo |
| R16 | Libreta (RN11, FR-012, CA26, CA27) | `buildLogbookContent` recibe el idioma y arma también los títulos de los datos. Todo lo nuevo está en WinAnsi. El contrato de 001 suma la nota de 011 |
| R17 | Rendimiento y prueba de carga (RN13, SC-004, SC-009) | Ninguna sentencia nueva en las lecturas, una para cambiar el idioma. La prueba de 1.000 dueños suma cuentas en inglés, services en USD y la acción `language` |
| R18 | Textos (FR-001, FR-015, CL10) | Los de la spec, tal cual, en los dos diccionarios. El tipo obliga a que estén los dos; un test recorre los dos |
| R19 | Accesibilidad (RN12, FR-015, CA15, CA17) | `<html lang>` con el idioma, `lang` en cada nombre de idioma, radios nativos y el selector con su nombre. La disposición se mide en Chrome en los dos idiomas |
| R20 | Pruebas | Migración sobre una base de v10, rutas contra PostgreSQL real con conteo de sentencias, emails capturados, helpers con los ejemplos de la spec y la app montada en cada idioma |
| R21 | Lo que viene de 010 | T039–T112 de 010, salvo las hechas, y las dos decisiones del dueño, sobre v11 |

## R1. Idioma de la cuenta (Key Entities, FR-007, FR-009, CA6)

- **Decisión**: una columna nueva en `accounts` ([data-model.md](./data-model.md#migración-0007)):
  - `language text NOT NULL DEFAULT 'es-AR'`, con `CHECK (language IN ('es-AR', 'en-US'))`;
  - los valores son las etiquetas BCP 47 de los dos idiomas, las mismas que el client pone en `<html lang>` y en los nombres de los idiomas (R19), así hay una sola forma de nombrarlos en todo Guantera;
  - el valor predeterminado es el español, como dice el principio 2 ("el original y el predeterminado"), y deja en español las cuentas que ya existen (FR-009, CA6). En PostgreSQL 18, agregar una columna con un valor predeterminado constante no reescribe la tabla.
- **Quién lo escribe**: el alta de la cuenta (con el idioma que manda el client, R4) y `PUT /api/me/language`. Nada más lo cambia: iniciar sesión, cerrarla o tocar el botón sin sesión no tocan la cuenta (CL11, CL26).
- **Alternativas descartadas**:
  - **Un `boolean` o un `smallint`**: obligaría a traducir el valor en cada capa, y un tercer idioma futuro cambiaría el tipo de la columna.
  - **Un `CREATE TYPE ... AS ENUM`**: sumar un idioma pediría `ALTER TYPE`, que no corre dentro de cualquier transacción; un `CHECK` se cambia con dos sentencias en una migración.
  - **Una tabla de preferencias**: hoy hay una sola preferencia; sumaría un `JOIN` a la sesión y a `GET /api/me`.
  - **Sin valor predeterminado**: obligaría a reescribir todas las filas en la migración y a cambiar cada `INSERT INTO accounts` de los tests y del sembrado, sin ganar nada: el alta de la cuenta siempre lo manda.

## R2. Moneda de cada service (Key Entities, FR-013, CA22)

- **Decisión**: una columna nueva en `services`:
  - `currency text`, con `CHECK (currency IN ('ARS', 'USD'))`: los códigos ISO 4217, como pide RN7 ("cada moneda se identifica por su código internacional");
  - `services_currency_pair_check`: `(cost_cents IS NULL) = (currency IS NULL)`. La moneda existe solo junto con un costo (FR-013, CL6), igual que el par del kilometraje actual de v9.
- **API**: el service sigue con `costCents` y suma `currency: "ARS" | "USD" | null` al lado ([contracts/api.md](./contracts/api.md#objetos)). El server rechaza un par que no coincide con `invalidPayload`, antes de llegar a la base.
- **Alternativas descartadas**:
  - **`currency NOT NULL DEFAULT 'ARS'` en todas las filas**: guardaría una moneda sin costo, que FR-013 y la aclaración del 2026-12-13 descartan, y un service sin costo pasaría a "tener" pesos.
  - **Un objeto `cost: { cents, currency } | null` en la API**: hace imposible el par mal armado, pero cambia el nombre de un campo que usan el formulario, la lista, la libreta, la búsqueda, el alta idempotente y sus tests, sin cambiar lo que se guarda.
  - **La moneda en el vehículo o en la cuenta**: un mismo vehículo tiene services en las dos monedas (CA23).

## R3. Migración `0007`

- **Decisión**: `server/migrations/0007_idiomas_monedas.sql`, con este orden: la columna de `accounts`; la columna de `services`; `UPDATE services SET currency = 'ARS' WHERE cost_cents IS NOT NULL`; y recién después la restricción del par. El runner la aplica en su transacción, con el bloqueo de siempre, una sola vez (R1 de v2).
- **Por qué un archivo**: las dos columnas llegan juntas en v11 y no dependen una de otra; un solo archivo es una sola entrada en `schema_migrations` y un solo test sobre una base de v10.
- **Lo que deja de funcionar si no se cambia**: todo lo que inserta en `services` con `cost_cents` por SQL tiene que mandar `currency`, o la restricción lo rechaza. Son `server/load/seed.ts`, `__tests__/__mocks__/session.mock.ts` (las dos inserciones con `i * 100`), `vehicle.route.test.ts` y `service_record.route.test.ts`. Las inserciones sin costo no cambian. Va como regla en CLAUDE.md, como la de `vehicle_count` de [003]. Por lo mismo, el alta y la edición de services del server (y el client, que las llama) mandan `currency` en la misma fase que la migración, no en la de US3: si no, guardar un service con costo fallaría hasta terminar US3 (agregado al armar las tareas).
- **Datos de producción**: el `UPDATE` reescribe solo las filas con costo, una vez. Con el volumen de Guantera (decenas de miles de services como mucho) tarda menos de un segundo.

## R4. API del idioma (RN2, FR-007, FR-009, CL9)

- **Decisión** ([contracts/api.md](./contracts/api.md)):
  - **`GET /api/me`** suma `language`, de la fila de `accounts` que `VehicleDAO.findMe` ya lee. Es lo que usa el client al abrir o actualizar Guantera (R8).
  - **`POST /api/accounts`** pide `language` en el cuerpo, junto al email y la contraseña: es el idioma que se ve al tocar "Crear cuenta" (FR-009). `createOrReplaceUnconfirmed` lo inserta y, si reemplaza una cuenta sin confirmar, también lo reemplaza: vale el del último alta.
  - **`PUT /api/me/language`** con `{ language }`, nuevo, en `profile.route.ts`, junto a `PUT /api/me/password`. Es un `UPDATE accounts SET language = $2 WHERE id = $1`: una sentencia, gana el último (CL9, como RN7 de v2). Responde `204`. No registra actividad (Assumptions). Repetirlo da lo mismo, así que no lleva `requestId`.
  - **La sesión**: `SessionDAO.touch` ya hace `JOIN accounts` para traer el email; suma `a.language`, y `SessionAccount` pasa a ser `{ id, email, language }`. Así el cambio de email sabe el idioma sin otra consulta (R5).
- **Validación**: `LanguageString` en TypeBox, la unión de los dos literales. Cualquier otro valor, o el campo ausente, es `400 invalidPayload`, como todo cuerpo que no está normalizado ([002]).
- **Contrato estricto**: `language` en el alta y `currency` en los services son obligatorios. Una pestaña con el client de v10 abierta durante la publicación recibe `invalidPayload` al guardar, ve "No se pudo guardar…" y, al actualizar, ya tiene v11. Se descartó aceptar el pedido viejo con valores supuestos: sería una regla para siempre por un caso de minutos.
- **Alternativas descartadas**:
  - **`Accept-Language` o una cookie con el idioma**: el server sigue respondiendo códigos y el texto lo elige el client ([002], Assumptions). El único texto que arma el server son los emails, y van en el idioma de la cuenta, no en el del pedido (RN10).
  - **`PATCH /api/me/profile` con varios campos**: hoy hay un solo dato que cambiar, y cada cambio de "Mi perfil" tiene su endpoint (v6).
  - **El idioma en `GET /api/me/profile`**: con la sesión iniciada, el idioma que se ve es siempre el de la cuenta (RN2), así que la tarjeta ya lo conoce.

## R5. Emails en el idioma de la cuenta (RN10, FR-012, CA25, CL8, CL26)

- **Decisión**: `emails.constant.ts` pasa a tener cada plantilla por idioma, `{ "es-AR": { subject, text }, "en-US": { subject, text } }`, con los textos de la spec tal cual, y `MailService.send…(to, token, language)` elige la del idioma. Las direcciones de los enlaces y `[enlace]` no cambian (RN4).
- **De dónde sale el idioma, sin sentencias nuevas**:

| Email | Idioma | De dónde |
| --- | --- | --- |
| Confirmar la cuenta, al crearla | El del alta (FR-009) | El cuerpo del pedido, el mismo que se guarda |
| Confirmar la cuenta, reenvío | El de la cuenta (CL26) | `AccountDAO.renewConfirmLink` suma `language` a su `RETURNING` |
| Recuperar la contraseña | El de la cuenta (CA25) | `AccountDAO.setResetLink` suma `language` a su `RETURNING`, y `PendingReset` lo lleva a `deliver` |
| Cambiar el email | El de la cuenta | `account.language`, de la sesión (R4) |

- **Lo que no cambia**: el límite de emails, la liberación del cupo si el SMTP falla, la cola de entrega y los registros de actividad de v2 y v6. Un email ya enviado queda en su idioma (CL8).

## R6. El idioma en el client (FR-001, FR-002, CL10)

- **Decisión**:
  - **`contexts/LanguageContext/`** con `LanguageProvider`, que va en `App.tsx` arriba de `GuanteraProvider`, porque las pantallas sin sesión también lo usan y el provider de la cuenta lo cambia al abrir la sesión (R8). El hook `useLanguage()` da `{ language, texts, setLanguage }`.
  - **`constants/texts.ts`** pasa a exportar `texts`, con un diccionario por idioma: `texts["es-AR"]` y `texts["en-US"]`. El español define la forma (`Texts`, en `types/app.ts`, sacado de su tipo), y el inglés tiene que cumplirla con `satisfies`: si a un idioma le falta un texto, o una función recibe otros datos, el proyecto no compila (CL10).
  - **Componentes y páginas**: cambian `import { texts }` por `const { texts } = useLanguage()`. Son los 48 archivos que hoy importan `texts`. El resto del código no cambia: siguen escribiendo `texts.kmLabel`.
  - **Helpers**: siguen puros y reciben `language` como un dato más (`formatDate(iso, language)`). Los que arman textos (`formatLastRecord`, `formatRecordCount`, `formatFilterCount`, `formatDeleteVehicleText`) toman `texts[language]` ellos mismos.
  - **Mensajes que se ven**: los formularios y los avisos ya guardan claves (`"kmInvalid"`, `NoticeKey`, `ToastKey`) y arman el texto al dibujar. Al cambiar el idioma, el mismo estado se dibuja en el otro idioma, sin borrar lo escrito (RN3, CL25).
- **Alternativas descartadas**:
  - **react-i18next, FormatJS u otra biblioteca**: una dependencia, catálogos JSON que pierden el tipo de los textos con datos, y formatos con `Intl`, que CLAUDE.md descarta para que la libreta y la pantalla den lo mismo en cualquier dispositivo (R8 de v1).
  - **Volver a montar la app con `key={language}`**: borra lo escrito en los campos, que RN3 y CL25 piden conservar, y cierra las ventanas.
  - **Un `texts` del módulo que se reemplaza en el lugar**: los componentes que no se vuelven a dibujar quedarían en el idioma anterior, y los tests no podrían montar los dos idiomas a la vez.

## R7. Idioma inicial y recordado (RN2, FR-004, FR-008, CL1, CL2, CL17)

- **Decisión**: `LanguageProvider` calcula el idioma en su estado inicial, antes del primer dibujo, así nunca se ve un idioma y después el otro:
  1. si `localStorage["guantera-language"]` es `"es-AR"` o `"en-US"`, ese;
  2. si no, el primer idioma de `navigator.languages` (o `navigator.language` si la lista no está): `en` o `en-…`, sin importar mayúsculas, da inglés (CL1); cualquier otro, español (CL2, CL17).
- **Qué se guarda**: solo lo que FR-008 dice que se recuerda: el idioma elegido con el botón sin sesión (R9) y el de la cuenta, al abrir la sesión (R8) o al cambiarlo en "Mi perfil" (R10). El detectado no se guarda: si el navegador cambia de idioma antes de que se elija nada, Guantera lo sigue.
- **Sin `localStorage`**: si el navegador lo bloquea, leer y escribir van dentro de un `try` y Guantera sigue con el detectado y el de la cuenta. Nada falla.
- **`<html lang>`**: `index.html` sigue con `lang="es-AR"` para antes de que corra la app, y el provider lo cambia con `useLayoutEffect` cada vez que cambia el idioma, antes de que se pinte (RN12, R19).
- **Alternativas descartadas**:
  - **Una cookie**: viajaría al server en cada pedido sin que el server la use, y el principio 5 pide no mandar datos de más.
  - **`sessionStorage`**: se pierde al cerrar la pestaña, y RN2 habla de "la última vez en ese navegador".
  - **Guardar también el detectado**: congelaría el idioma de la primera visita aunque nadie lo eligiera, y FR-008 nombra solo dos fuentes.

## R8. Con la sesión iniciada (RN2, CL11, CL19, CL20)

- **Decisión**:
  - `reload()` de `GuanteraProvider`, que corre al abrir o actualizar Guantera, al iniciar sesión y al confirmar la cuenta, llama a `setLanguage(result.data.language)` antes de `update(() => signedIn…)`. React junta los dos cambios en un solo dibujo, así las pantallas de la cuenta se montan ya en el idioma de la cuenta, y el formulario de un service abierto por dirección arranca con sus millas o sus kilómetros (R12).
  - Mientras se comprueba la sesión, se ve el idioma recordado en ese navegador (CL19).
  - `applyList` (las otras páginas de "Mis vehículos") no lo aplica: un cambio hecho en otro dispositivo se ve al actualizar la pantalla (CA5, CL9), no en medio de la navegación.
  - `endSession` no lo toca: la pantalla sin sesión sigue en el idioma que se veía, que ya está guardado en ese navegador (CL11).
- **Enlaces de los emails** (CL20): la pantalla del enlace se ve en el idioma del navegador. El de confirmar la cuenta abre la sesión y pasa por `reload()`, así que Guantera pasa al idioma de la cuenta. Los otros dos no cambian la sesión ([006]).

## R9. Botón de idioma sin sesión (RN3, FR-005, CL25, CL26)

- **Decisión**: componente `LanguageToggle`, al pie de `AuthCard`, debajo de todo su contenido:
  - un `Action` `variant="text"` con `Icon` de `Languages` (lucide-react) y el nombre del otro idioma, "English" o "Español", con `lang` de ese idioma en el botón (RN12);
  - al tocarlo, `setLanguage(otro)`: cambia la pantalla y lo guardado en ese navegador. No consulta el server ni toca la cuenta (CL26), y no agrega un paso al historial;
  - el foco queda en el botón, que cambia de texto. El lector de pantalla anuncia el nombre nuevo;
  - `AuthCard` lo dibuja solo sin sesión (`status !== "signedIn"`): la pantalla del enlace para cambiar el email, que se puede abrir con la sesión iniciada, no lo muestra (RN3).
- **Ícono**: `Languages` se suma a la lista de íconos de RN4 de v7 en `contracts/ui.md`. No hay un test que liste los íconos de toda la app, así que lo comprueba `LanguageToggle.test.tsx`, con la clase `lucide-languages` (corregido al armar las tareas).
- **Alternativas descartadas**: un enlace (no lleva a otra dirección); un `<select>` con los dos idiomas (RN3 pide un botón con el otro idioma); ponerlo en el encabezado (RN3 lo pone al pie de la tarjeta).

## R10. Tarjeta "Idioma" de "Mi perfil" (RN3, FR-006, CL18)

- **Decisión**: componente `LanguageCard`, entre la tarjeta "Contraseña" y "Eliminar cuenta", con los estilos de las otras tarjetas de "Mi perfil":
  - el título es un `<h2>` "Idioma" o "Language", y las opciones van en un `<div role="radiogroup" aria-labelledby>` con ese título;
  - dos `<input type="radio" name="language">` nativos, en el orden de RN1, cada uno con su `<label>` con `lang` de su idioma ("Español (Argentina)" con `es-AR`, "English (United States)" con `en-US`). Cada fila mide al menos `--control-height`;
  - los radios son controlados: muestran la opción elegida desde que se toca. Mientras se guarda, el grupo lleva `aria-disabled` y los cambios se ignoran, sin `disabled`, así el foco no se pierde ([007], como "Cancelar" con `pending`);
  - `ProfilePage` orquesta: `updateLanguage(language)` del provider llama a `AccountService.updateLanguage`. Si sale bien, `setLanguage` (que lo guarda en el navegador) y el aviso `languageUpdated`, que ya se dibuja en el idioma nuevo. Si falla la red, `AlertMessage` con `saveError` dentro de la tarjeta, en el idioma que se veía, y vuelve la opción de antes (CL18). Si la sesión se cerró, como siempre ([002]);
  - el foco queda en el radio elegido.
- **Por qué radios**: es "una elección de una sola opción" (RN3). Los radios nativos dan las flechas del teclado, "1 de 2" en el lector de pantalla y el estado marcado sin código propio. Con dos opciones, una flecha cambia de opción y guarda una vez, igual que un toque.
- **Alternativas descartadas**: dos botones con `aria-pressed` (no se leen como grupo); un `<select>` (esconde las opciones que RN3 pide ver); una ventana con "Guardar" (descartada en la aclaración del 2026-12-13).

## R11. Fechas y números por idioma (RN5, FR-003, CL4, CL21)

- **Decisión**: los helpers de v1 reciben `language` y cambian solo el orden y los separadores. Siguen sin `Intl` (R8 de v1).

| Helper | Español (`es-AR`) | Inglés (`en-US`) |
| --- | --- | --- |
| `groupThousands(n, language)` | `45.000` | `45,000` |
| `formatDate(iso, language)` | `15/03/2026` | `03/15/2026` |
| `parseDate(raw, todayIso, language)` | `DD/MM/AAAA` | `MM/DD/YYYY`; `15/03/2026` es un mes que no existe: `dateInvalid` (CL4) |
| `formatAmount(cents, language)` (nuevo) | `85.000,50` | `85,000.50` |
| `parseCost(raw, language)` | `^\$?\s*(\d+\|\d{1,3}(\.\d{3})+)([.,]\d{1,2})?$`, como hoy | El mismo con `,` de miles: `85,000.50`, `85000.50` y `85000,50` valen (Assumptions) |
| `parseDistance(raw, language)` (R12) | `45000` o `45.000`; `45,000` es `kmInvalid` (CL21) | `45000` o `45,000`; `45.000` y `45.5` son `kmInvalid` (CL21, CA13) |

- **`DateField`**: en la computadora, la pista y el formato que se lee son los del idioma ("DD/MM/AAAA" o "MM/DD/YYYY"). En el celular, el calendario lo dibuja el dispositivo en su idioma, y el texto que tapa el `<input type="date">` sale de `formatDate(…, language)` (Assumptions).
- **Por qué los helpers reciben el idioma**: siguen siendo reglas puras, que se prueban con los ejemplos de la spec en los dos idiomas sin montar nada.

## R12. Kilómetros y millas (RN6, FR-014, CL12, CL13, CL22)

- **Decisión**: helpers nuevos, con aritmética de enteros para que el redondeo sea exacto:
  - `kmToMiles(km)`: `Math.floor((km * 2_000_000 + 1_609_344) / 3_218_688)`, que es `km / 1,609344` redondeado al entero más cercano, con el medio hacia arriba (CL22: 12.573 km son 7.812,5 mi exactas y dan 7,813 mi);
  - `milesToKm(mi)`: `Math.floor((mi * 3_218_688 + 1_000_000) / 2_000_000)`, que es `mi × 1,609344` redondeado igual;
  - dentro de los límites, todos los productos quedan por debajo de 2^53 (el mayor, 1.242.743 × 3.218.688, ronda 4 × 10^12), así que son enteros exactos en JavaScript. Un número escrito mucho más grande puede perder exactitud, pero igual da más que `KM_MAX` y el mismo mensaje. Con `km / 1.609344` en coma flotante, 12.573 km podría dar 7.812,4999… y redondear para abajo.
- **Ida y vuelta**: una milla son más de 1,6 km, así que redondear los kilómetros mueve el valor menos de 0,32 mi, y la vuelta da el mismo número de millas que se escribió (SC-003, CA10). La ida al revés, km → mi → km, puede correrse 1 km: por eso la regla de abajo.
- **Helpers por idioma**:
  - `formatDistance(km, language)`: `45.000 km` o `27,962 mi`;
  - `toDisplayDistance(km, language)`: el número de la unidad del idioma, para completar un campo (`groupThousands` de los kilómetros o de las millas);
  - `parseDistance(raw, language)`: lee el número con el formato del idioma y devuelve kilómetros. En inglés convierte y después aplica el mismo límite de siempre, `KM_MAX`: 1,242,742 mi son 1.999.999 km y pasan; 1,242,743 mi son 2.000.001 km y dan `kmTooHigh`, con el texto de cada idioma (CA12).
- **Un campo que no cambió** (FR-014, CL12, CL13): `resolveKm(raw, language, storedKm)` lee el campo y, si hay kilómetros guardados y el número leído es igual a `kmToMiles(storedKm)` (o a los mismos kilómetros, en español), devuelve `storedKm`. Compara números, no textos: "27962" y "27,962" son el mismo. Lo usan la edición de un service y "Actualizar kilometraje". En español no cambia nada.
- **El server no sabe de millas**: recibe y guarda kilómetros, como manda el principio 2, y RN3 de v9 compara kilómetros guardados, en los dos idiomas.

## R13. Selector de moneda y monto (RN7, FR-010, CL5, CL6, CL15, CL16, CL24)

- **Decisión**: componente `CostField` en la ventana del service, en el lugar del `TextField` de costo con el "$":
  - la etiqueta "Costo (opcional)" arriba, que sigue siendo el `<label>` del monto;
  - debajo, una fila con el selector y el monto. El selector es un `<select>` nativo con `aria-label` "Moneda" o "Currency" y las opciones "ARS — Peso argentino" y "USD — Dólar estadounidense" (o las del inglés). Para que cerrado muestre solo el código, el `<select>` va transparente encima de un `span` con `aria-hidden` que dice "ARS" o "USD" y la flecha `ChevronDown`, que gira con `:open` como la del año ([007]). Es el mismo arreglo que `DateField` usa en el celular. El ancho lo da el `span`, así que el selector mide lo que su código;
  - el monto es el `TextField` de siempre, sin `prefix`;
  - la fila es `flex` con `flex-wrap: wrap`: el selector no se estira y el monto toma `flex: 1 1 var(--cost-amount-min-width)`. Si no entran, el monto pasa abajo, a todo el ancho, y el selector sigue del ancho de su código (CL24). La variable se elige para que con la letra normal entren en una fila desde 320 px, y se comprueba en Chrome (R19).
- **Qué se guarda**: `currency` es la elegida si el monto tiene valor y `null` si está vacío (CL6). Cambiar la moneda no toca el monto (CL5).
- **Mensajes**: `costInvalid` es un texto fijo en cada idioma; `costTooHigh(max)` recibe `formatCost(COST_MAX_CENTS, moneda elegida, language)`, así el máximo sale en la moneda y el formato del momento (CL16).
- **Alternativas descartadas**:
  - **`appearance: base-select` con `<selectedcontent>`**: hoy solo lo dibuja Chromium; Firefox y Safari mostrarían el texto largo.
  - **Una lista propia con el patrón de APG**: más código y más riesgo con TalkBack y VoiceOver que un `<select>` nativo, cuya lista abierta dibuja el dispositivo.
  - **Dos radios "ARS" y "USD"**: RN7 pide un selector, y con más monedas en el futuro no entrarían en la fila.
  - **Una consulta de contenedor para pasar de renglón**: `flex-wrap` lo hace solo cuando no entra, que es lo que pide CL24.

## R14. Moneda que viene elegida (RN7, CA20, CA21, CL14)

- **Decisión**: `POST /api/vehicles/:vehicleId/services/search` suma `lastCurrency: "ARS" | "USD" | null`, calculada en su misma sentencia: la moneda del service más reciente del vehículo, en el orden de "Último" (`date DESC, km DESC, id DESC`), entre los que tienen costo. Usa el índice `services_vehicle_id_list_order_idx` de [005].
- **En el client**: al agregar, `vehicle.lastCurrency ?? DEFAULT_CURRENCY[language]`, que es ARS en español y USD en inglés (CA21). Al editar uno con costo, la suya; sin costo, la misma de agregar (CL15).
- **Por qué en el server**: el client tiene una página de 10 services, quizás filtrada por búsqueda o por año. El más reciente con costo puede no estar en ella. Después de guardar o eliminar, la ventana ya espera la vista pedida otra vez ([005]), así que `lastCurrency` está al día para el service siguiente.
- **Alternativas descartadas**: calcularla con la página que se ve (falla con filtros y páginas); un endpoint aparte (otro pedido al abrir la ventana); una columna `vehicles.last_currency` (un dato repetido que habría que mantener al editar y al eliminar).

## R15. Cómo se muestra el costo (RN7, FR-011, CA18, CA19, CA24)

- **Decisión**: `formatCost(costCents, currency, language)`, con la tabla de RN7:

| | Español | Inglés |
| --- | --- | --- |
| ARS | `$ 85.000,50` | `ARS 85,000.50` |
| USD | `US$ 120,00` | `$120.00` |
| Sin costo | `—` | `—` |

- `formatAmount(costCents, language)` da el número solo, con los separadores del idioma. Lo usan `formatCost` y el formulario, para completar el monto al editar sin el símbolo (el símbolo ahora es el selector).
- Lo usan la tarjeta de cada service, la libreta y el mensaje del máximo. Nunca se suman ni se convierten montos.

## R16. Libreta (RN11, FR-012, CA26, CA27)

- **Decisión**:
  - `buildLogbookContent(data, todayIso, language)` toma `texts[language]` y los helpers con el idioma: fechas, distancias, cada costo en su moneda y los textos de la portada y del pie;
  - el contenido suma los títulos de los datos de cada hoja ("Fecha", "Kilometraje", "Qué se hizo", "Costo" o "Date", "Mileage", "Work done", "Cost"), así `logbookPdfService` deja de importar `texts` y solo dibuja;
  - la descarga usa el idioma que se ve en ese momento (RN11).
- **Tipografías**: todos los caracteres nuevos ("#", "$", "US$", las letras del inglés) están en WinAnsi, así que Inter alcanza tal como está recortada ([004]). Barlow sigue con la patente y "Guantera".
- **Anchos**: la columna de los valores sigue en x = 130. "Date", "Mileage", "Work done" y "Cost" son más cortos que los títulos en español. Un test con `widthOfTextAtSize` comprueba que la línea más larga de la portada en inglés, "Current mileage: 1,242,742 mi as of 12/31/2026", entra en el ancho útil, como la de 009 en español.
- **Contrato**: este plan suma la nota "Modificado por 011" al [contrato de la libreta](../001-libreta-services/contracts/libreta-pdf.md), con los textos en inglés y los formatos.

## R17. Rendimiento y prueba de carga (RN13, SC-004, SC-009)

- **Decisión**:
  - las lecturas no suman sentencias: `language` y `currency` son columnas de filas que ya se leen, y `lastCurrency` es una subconsulta de la misma sentencia de la búsqueda. `PUT /api/me/language` es una sentencia, más la de la sesión;
  - cambiar de idioma sin sesión no consulta nada. Con sesión, el tiempo es el de un pedido de una sentencia y un dibujo, por debajo de 1 s en el celular de referencia (RN13);
  - **k6** ([contracts/api.md](./contracts/api.md#prueba-de-1000-dueños)): `seed.ts` deja la mitad de las cuentas con `language = 'en-US'` y los services con costo en ARS o USD; `load-test.js` manda `currency` en cada alta y edición (la mitad en USD) y suma la acción `language`, un `PUT /api/me/language` por dueño, al otro idioma. Los umbrales de v9 no cambian, y `language` toma el de las acciones de "Mi perfil".

## R18. Textos (FR-001, FR-015, CL10)

- **Decisión**:
  - `texts.ts` copia tal cual los textos de "Textos de la interfaz" de la spec: los de v1 a v10 en español, con los dos de costo que cambian, y los de v11 y el inglés de todos. Los nombres de los idiomas son iguales en los dos diccionarios;
  - el tipo `Texts` hace que el inglés no compile si le falta un texto (R6), y un test recorre los dos diccionarios: ningún texto vacío, ninguna función que devuelva vacío, y el control de [007] (ningún carácter ni emoji como ícono) en los dos;
  - el dueño no corrigió la tabla antes del plan, así que vale como está. Una corrección posterior cambia la tabla de la spec y `texts.ts` juntos.
- **CLAUDE.md**: la convención "Textos en español de Argentina con voseo, copiados tal cual de la spec…" pasa a nombrar los dos idiomas (paso de mantenimiento del plan).

## R19. Accesibilidad (RN12, FR-015, CA15, CA17)

- **Decisión**:
  - `<html lang>` es siempre el idioma que se ve (R7), así TalkBack y VoiceOver leen con la pronunciación del idioma (RN12);
  - los nombres de los idiomas llevan `lang` de su propio idioma: el botón sin sesión y cada opción de la tarjeta (RN12, CA7);
  - el grupo de radios se anuncia "Idioma" o "Language", y el selector de moneda "Moneda" o "Currency", con su opción completa;
  - los nombres de los botones de solo un ícono se arman con las fechas y las distancias del idioma (CA17: "Edit service from 03/15/2026 at 27,962 mi");
  - jest-axe en `LanguageToggle`, `LanguageCard`, `CostField` y en "Mi perfil" y la ventana del service montadas en cada idioma;
  - la disposición, a 320 px con la letra al 200 % y con la letra normal, se mide en Chrome en los dos idiomas ([005], [010]): los textos en inglés tienen otros largos, y la fila de moneda y monto es nueva (CA15, CL24).

## R20. Pruebas

- **Server** (Jest con `app.inject()` contra PostgreSQL real):
  - **Migración**: `0007` sobre una base de v10: las cuentas quedan en `'es-AR'`, los services con costo en `'ARS'` y los sin costo en `NULL`; los dos `CHECK` rechazan un idioma o una moneda desconocidos y un par que no coincide; se aplica una sola vez.
  - **Idioma**: el alta con cada idioma y con uno inválido o ausente (`400`); `PUT /api/me/language` (`204`, `400`, `401` sin sesión, gana el último); `GET /api/me` con `language`; el conteo de sentencias igual al de v10 en las lecturas y de una en `PUT`.
  - **Emails**: con el mailer de los tests, el asunto y el texto de cada email en cada idioma: el alta en inglés (escenario 2 de la User Story 5), el reenvío que sigue en español después de tocar "English" (CL26), la recuperación de una cuenta en inglés (CA25) y el cambio de email.
  - **Services**: alta, edición, alta repetida con el mismo `requestId` y lectura con `currency`; par que no coincide (`400`); `lastCurrency` con el último service sin costo (CL14), sin services y con la búsqueda y el año puestos (sale igual).
- **Client** (Jest + Testing Library + jest-axe, `renderAppStrict` para montar la app):
  - **Utilidades** (agregado al armar las tareas): jsdom dice que el navegador está en inglés (`navigator.languages` es `["en-US", "en"]`), así que `jest.setup.ts` deja `["es-AR"]` y `localStorage` vacío antes de cada test, con `setBrowserLanguages` de `__tests__/__mocks__/language.mock.ts`. Un test en inglés llama a `setBrowserLanguages(["en-US"])` antes de montar. Las utilidades de `render.mock.tsx` suman `LanguageProvider`, y `renderWithLanguage` monta un componente suelto, porque `useLanguage()` falla fuera del provider;
  - **Helpers** con los ejemplos de la spec: las tablas de RN5, RN6 (con 2.000.000 km y 30,000 mi) y RN7, CL4, CL12, CL21, CL22, CA12 y CA13;
  - **`LanguageProvider`**: el idioma del navegador (`en-GB` da inglés, `pt-BR` y `["pt-BR", "en-US"]` dan español), lo guardado, `localStorage` bloqueado y `<html lang>`;
  - **`GuanteraProvider`**: `reload()` aplica el idioma de la cuenta en el mismo dibujo que la sesión, `endSession` no lo cambia;
  - **Pantallas**: el botón de idioma con lo escrito y un error a la vista (CA2, CL25), el alta que manda el idioma, la tarjeta "Idioma" con éxito, sin conexión (CL18) y con la sesión cerrada, la ventana del service con cada moneda, las monedas que vienen elegidas (CA20, CA21, CL14, CL15) y el máximo en cada moneda (CL16), "Actualizar kilometraje" sin tocar el número en inglés (CL13), y la app montada en inglés (CA1, CA8 con los textos de cada pantalla);
  - **Libreta**: `buildLogbookContent` en los dos idiomas (CA26, CA27) y el ancho de la portada en inglés.
- **Cada bug lleva un test que falla antes de la corrección**, como siempre.

## R21. Lo que viene de 010

- **Decisión**: las verificaciones pendientes de v10 pasan a v11 (Assumptions de la spec) y van en [quickstart.md](./quickstart.md#verificaciones-que-vienen-de-010): T039–T045 (V2–V8 de v10 con el celular y la tablet reales, TalkBack y VoiceOver, dos dispositivos con el modo avión, el alto contraste de Windows y los tiempos en el celular de referencia), T046–T112 con lo que dice "Cierre (2026-12-13)" de su [tasks.md](../010-acciones-vehiculo/tasks.md), y las dos decisiones del dueño: CL13 de v10 a 320 px con la letra al 200 %, y la patente en el registro de la base al agregar una repetida (de v3). Las que tienen textos se comprueban en los dos idiomas.
