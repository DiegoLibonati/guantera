# Research: Guantera v1 — Libreta de services

**Fecha**: 2026-11-28 · **Spec**: [spec.md](./spec.md) · **Plan**: [plan.md](./plan.md)

Cada decisión tiene el formato **Decisión / Motivo / Alternativas**. No queda ningún NEEDS CLARIFICATION abierto.

Tres decisiones las tomó el dueño durante `/speckit-plan`:

- Emojis en "Qué se hizo": se rechazan al guardar. Se agregó a la spec (RN4, CL27, escenario 12 de la User Story 2 y "Textos de la interfaz").
- Stack: React + Vite, siguiendo su boilerplate `DiegoLibonati/react-vite-boilerplate`.
- Publicación: en su servidor.

---

## R1. Stack base

- **Decisión**: React 19 + TypeScript (strict) + Vite, partiendo del boilerplate `DiegoLibonati/react-vite-boilerplate` v2.0.1, fijado en el commit `5f53a3efbab1a88a261fc9654e293392ca590ea6` porque el repo no tiene tags. Del boilerplate se toman:
  - la estructura de carpetas;
  - el patrón Context + Provider + hook;
  - React Router 7 con `HashRouter`;
  - Jest con ts-jest y Testing Library;
  - ESLint, Prettier, Husky y lint-staged;
  - la imagen Docker multi-stage con nginx.
- **Motivo**: lo eligió el dueño para reutilizar convenciones y herramientas que ya usa y mantiene.
- **Alternativas**:
  - TypeScript sin framework + Vite: menos dependencias. Era la recomendación por el principio 1 (ver Complexity Tracking en el plan).
  - Vue 3 + Vite + Vitest.

## R2. Versiones

- **Decisión**: se mantienen los majors del boilerplate. Estas son las versiones que resuelven hoy sus rangos:

  | Paquete                                                | Versión                   |
  | ------------------------------------------------------ | ------------------------- |
  | Node.js (`.nvmrc`)                                     | 22 LTS                    |
  | TypeScript                                             | 5.9                       |
  | Vite / @vitejs/plugin-react                            | 7.3 / 5.2                 |
  | React / React DOM                                      | 19.3                      |
  | React Router                                           | 7.18                      |
  | Jest / jest-environment-jsdom / ts-jest                | 30.5 / 30.5 / 29.4        |
  | @testing-library/react / user-event / jest-dom / dom   | 16.3 / 14.6 / 6.10 / 10.4 |
  | ESLint / typescript-eslint / eslint-plugin-react-hooks | 9 / 8 / 5                 |
  | Prettier / Husky / lint-staged                         | 3 / 9 / 15                |

  Se agregan **pdf-lib 1.17.1** (dependencia de runtime) y **jest-axe 11** con `@types/jest-axe` (desarrollo).

- **Motivo**: es la combinación que el boilerplate ya prueba en su CI. ts-jest 29 exige `typescript <7`, así que TypeScript 7 queda afuera mientras se use ts-jest. Pasar a Vite 8 (Rolldown) cambia `rollupOptions` y `minify`, y ninguna spec lo pide.
- **Alternativas**: los últimos majors (Vite 8.4, TypeScript 7.0, jest-dom 8, ESLint 10, React Router 8). Suman trabajo de adaptación sin ningún beneficio para la spec.

## R3. Qué se conserva y qué se saca del boilerplate

| Elemento del boilerplate                                                                                                               | Decisión                                                                                                                                                                                                                                                                                  | Motivo                                                                                               |
| -------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Estructura `src/{components,constants,contexts,helpers,hooks,pages,router,services,styles,types}` y `__tests__/` como espejo de `src/` | Se conserva                                                                                                                                                                                                                                                                               | Convenciones del dueño                                                                               |
| `HashRouter` y una ruta de layout como guarda                                                                                          | Se conserva. `PublicRoute` pasa a ser `VehicleRoute`, que exige un vehículo                                                                                                                                                                                                               | FR-001                                                                                               |
| Ruta comodín que redirige según una variable de entorno                                                                                | Siempre redirige a `#/`                                                                                                                                                                                                                                                                   | La spec no tiene textos para una página 404                                                          |
| `.env`, `.env.example`, `src/constants/envs.ts`, `src/types/envs.ts`                                                                   | Se sacan                                                                                                                                                                                                                                                                                  | Guantera no necesita variables de entorno ni secretos (principio 6)                                  |
| MSW, undici, `mswHandlers`, `userService`                                                                                              | Se sacan                                                                                                                                                                                                                                                                                  | Guantera no usa la red (FR-015)                                                                      |
| `__tests__/jest.polyfills.ts`                                                                                                          | Se reduce a `TextEncoder` y `TextDecoder`                                                                                                                                                                                                                                                 | React Router 7 los usa y jsdom no los trae                                                           |
| `ErrorBoundary`                                                                                                                        | Se saca                                                                                                                                                                                                                                                                                   | Sus textos están en inglés y la spec no define un texto para errores inesperados (principios 2 y 3)  |
| Páginas y componentes de ejemplo (About, Users, Product, Context, NotFound, UserCard, Link, CounterContext)                            | Se sacan                                                                                                                                                                                                                                                                                  | Alcance fantasma                                                                                     |
| Componente `Action`                                                                                                                    | Se conserva adaptado: `ariaLabel` pasa a ser opcional (el nombre accesible es el texto visible, WCAG 2.5.3) y se suman `type="submit"`, `aria-disabled` y `aria-describedby`                                                                                                              | Accesibilidad                                                                                        |
| Google Fonts (Rajdhani), metas OG y Twitter, `manifest.json`, íconos PWA, `robots.txt`, `<noscript>` en inglés                         | Se sacan. Quedan `favicon.ico` y la fuente del sistema                                                                                                                                                                                                                                    | Pedidos a terceros (FR-015), textos en inglés (principio 2) y una app instalable que la spec no pide |
| `manualChunks: { vendor }` en Vite                                                                                                     | Se saca                                                                                                                                                                                                                                                                                   | Un solo bundle alcanza y la configuración queda más corta                                            |
| `location /users` (proxy) en nginx                                                                                                     | Se saca                                                                                                                                                                                                                                                                                   | No hay API                                                                                           |
| Comentarios en `eslint.config.js`, `nginx.conf`, `global.css`, `src/assets/index.ts` y el JSDoc de `jest.config.js`                    | Se sacan                                                                                                                                                                                                                                                                                  | Principio 6                                                                                          |
| Dockerfiles, archivos de compose, CI, Husky, Prettier, `.editorconfig`                                                                 | Se conservan con los nombres de Guantera                                                                                                                                                                                                                                                  | Convenciones del dueño                                                                               |
| Headers de seguridad en `nginx.conf`                                                                                                   | Se corrige un error. En nginx, una `location` que define su propio `add_header` no hereda los del bloque `server`. Por eso, en el boilerplate, `X-Frame-Options` y los demás headers no salen en ninguna respuesta. En Guantera, los headers (CSP incluida) se repiten en cada `location` | FR-015 se verifica con la CSP (R16), así que el header tiene que llegar de verdad                    |

## R4. Persistencia

- **Decisión**: `localStorage`, con una sola clave `guantera` que guarda un JSON `{ plate, records, nextId }`. Si la clave no existe, no hay vehículo. El detalle está en [contracts/storage.md](./contracts/storage.md).
  - Cada cambio hace tres pasos en el mismo paso síncrono: lee la clave, aplica el cambio y la escribe. Nunca escribe una copia vieja que estuviera en memoria.
  - Las demás pestañas se enteran por el evento `storage` y vuelven a leer.
  - Si `localStorage` no está disponible o `setItem`/`removeItem` lanzan un error (`SecurityError`, `QuotaExceededError`), aparece el texto de FR-016 y la pantalla no muestra el cambio como hecho.
- **Motivo**: es síncrono y no necesita dependencias. Con 100 services ocupa unos 70 KB, muy por debajo del límite de unos 5 MB por origen. Como cada pestaña lee lo último antes de escribir, guardar en una no borra lo guardado antes en la otra (FR-017, CL22). La única forma de que dos pestañas se pisen es guardar en las dos dentro del mismo milisegundo.
- **Alternativas**:
  - IndexedDB: asíncrono y transaccional, pero necesita más código y no hace falta para este volumen.
  - `navigator.storage.persist()` para atenuar CL25: la spec acepta esa limitación, así que sería alcance fantasma.
  - BroadcastChannel: el evento `storage` ya alcanza.

## R5. Identificador y orden de carga

- **Decisión**: cada service tiene un `id` entero que sale de `nextId`. Arranca en 1 y nunca se reutiliza. Hace de identificador y de orden de carga para desempatar RN6. Editar un service no le cambia el `id`.
- **Motivo**: un solo campo resuelve las dos necesidades. `crypto.randomUUID()` solo existe en contextos seguros, así que fallaría al probar desde el celular por la red local con `http://192.168.x.x`. Un timestamp depende del reloj del dispositivo.
- **Alternativas**: UUID, `Date.now()`.

## R6. Biblioteca para armar la libreta PDF

- **Decisión**: pdf-lib 1.17.1 con las fuentes estándar Helvetica y Helvetica-Bold, que usan codificación WinAnsi y no se incrustan. Se importa de forma estática.
- **Motivo**:
  - Arma el PDF en el dispositivo (FR-015).
  - Da control total de la página: tamaño A5 exacto y medición del ancho del texto (`widthOfTextAtSize`) para cortar renglones y achicar la letra hasta que el texto entre (RN7, R15).
  - El pie "Página X de Y" es fácil porque la cantidad de hojas se sabe de antemano: los services más 1.
  - Las fuentes estándar no agregan bytes al PDF ni al bundle, y WinAnsi cubre todo el español, incluidos "—", "º" y "€".
  - Con `PDFDocument.create({ updateMetadata: false })` el PDF no lleva productor ni fechas. Así la libreta no incluye ningún otro dato (RN7), y dos dispositivos con los mismos datos generan el mismo archivo el mismo día (CA21).
  - La importación estática evita un error de red al tocar Descargar libreta, para el que la spec no tiene texto.
  - pdf-lib no recibe cambios desde 2021, pero tiene unos 32 millones de descargas por semana y su API es estable. Si hiciera falta, `@cantoo/pdf-lib` es un fork mantenido con la misma API.
- **Alternativas**:
  - jsPDF 4: con las fuentes estándar no es confiable fuera de Latin-1 (por ejemplo, con "—"), así que habría que incrustar un TTF.
  - pdfmake: arma la página por su cuenta y pasaría el texto largo a otra hoja, lo que rompe "una hoja por service". Además incrusta Roboto, de alrededor de 1 MB.
  - `window.print()` con `@page A5`: no descarga un archivo con nombre, y el diálogo de impresión cambia en cada celular.
  - Dibujar cada hoja en un canvas e incrustarla como imagen: el texto no se puede seleccionar, el PDF pesa más y pone en riesgo SC-002.

## R7. Caracteres que admite "Qué se hizo" (decidido con el dueño)

- **Decisión**: se aceptan el salto de línea y los caracteres imprimibles de Windows-1252 (WinAnsi):
  - U+0020–U+007E (ASCII);
  - U+00A0–U+00FF (Latin-1);
  - los 27 extra de CP1252: € ‚ ƒ „ … † ‡ ˆ ‰ Š ‹ Œ Ž ‘ ’ “ ” • – — ˜ ™ š › œ ž Ÿ.

  Antes de contar o validar, el texto se normaliza a NFC y cada tabulación pasa a ser un espacio. Si queda cualquier otro carácter, al tocar Guardar aparece el texto de CL27.

- **Motivo**: es exactamente lo que Helvetica puede dibujar en pdf-lib, así que lo guardado siempre sale completo en la libreta (RN7). NFC evita rechazar una "é" pegada en forma descompuesta (una "e" seguida de una tilde combinada), que en pantalla se ve igual. La tabulación solo llega pegando texto (Tab mueve el foco) y no tiene forma en la libreta. Pasarla a espacio la muestra como el espacio que es. Un test intenta codificar con Helvetica y Helvetica-Bold cada carácter admitido, y comprueba que los emojis de muestra fallen. Así la lista y la libreta no se desfasan nunca.
- **Alternativas** (el dueño las descartó):
  - Incrustar Noto Sans y Noto Emoji y elegir la fuente carácter por carácter: suma 2–3 MB y otros alfabetos igual quedan afuera.
  - Reemplazar por "?" lo que no se puede dibujar: contradice RN7.

## R8. Formato de números y fechas

- **Decisión**: helpers propios: "." para los miles, "," para los decimales, "$ " con espacio común, " km" y fechas DD/MM/AAAA. No se usan `Intl.NumberFormat` ni `toLocaleString`. "Hoy" se arma con `getFullYear`, `getMonth` y `getDate` de la fecha local, nunca con `toISOString()`, que devuelve UTC: en Argentina, después de las 21:00 daría el día siguiente.
- **Motivo**: CA21 pide la misma libreta en el celular y en la computadora, y `Intl` cambia según el motor y su versión de ICU: es-AR puede no agrupar los números de 4 cifras, pone un espacio duro (U+00A0) después del "$", etc. Un helper de pocas líneas da el mismo resultado en todos lados y se prueba comparando textos exactos.
- **Alternativas**: `Intl.NumberFormat("es-AR")`.

## R9. Campos del formulario

- **Decisión**: todos los campos son `<input type="text">` o `<textarea>`. El `<form>` lleva `noValidate` y la validación es propia, al tocar Guardar.

  | Campo            | Configuración                                                                                  | Por qué                                               |
  | ---------------- | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
  | Fecha            | Ayuda visible "DD/MM/AAAA", teclado común (sin `inputmode`)                                    | Los teclados numéricos de Android e iOS no tienen "/" |
  | Kilometraje      | `inputmode="numeric"`                                                                          | Los puntos son opcionales                             |
  | Costo (opcional) | `inputmode="decimal"`                                                                          | Ofrece coma o punto decimal; el "$" es opcional       |
  | Patente          | `autocapitalize="characters"`, `autocorrect="off"`, `spellcheck={false}`, `autocomplete="off"` | Evita que el teclado cambie lo escrito                |

- **Motivo**:
  - `type="date"` muestra la fecha en el formato del idioma del sistema (MM/DD/AAAA en un celular en inglés), lo que choca con el principio 2. No deja escribir 31/02/2026 ni mostrar los mensajes de RN2, y deja el valor vacío con una fecha incompleta: mostraría "Ingresá la fecha del service." en vez de "La fecha no es válida.".
  - `type="number"` rechaza "45.000" y "$ 85.000,50", que RN3 y RN5 aceptan, y cambia el valor con la rueda del mouse.
  - La validación nativa muestra textos del navegador, no los de la spec (FR-019).
- **Alternativas**: `type="date"` con `max`. Una máscara que pone las "/" sola: más código y problemas con el cursor y con los lectores de pantalla.

## R10. Límites de "Qué se hizo" mientras se escribe

- **Decisión**: el `<textarea>` es controlado. En cada cambio se calculan dos medidas, y el detalle está en [data-model.md](./data-model.md#qué-se-hizo-rn4):
  - **caracteres**: el largo del texto sin los espacios del principio ni del final;
  - **renglones**: la cantidad de saltos de línea más 1, contando desde el primer carácter que no es un espacio.

  Si el cambio se escribió (`inputType` empieza con `insert` y no es `insertFromPaste` ni `insertFromDrop`) y supera algún límite, no se aplica. Si se pegó o se arrastró y supera algún límite, quedan los primeros 20 renglones y, de ahí, los primeros 500 caracteres. "Máximo 500 caracteres." se ve mientras el texto tiene 500 caracteres, y "Máximo 20 renglones." mientras tiene 20 renglones. Los dos mensajes se anuncian con `aria-live="polite"`.

- **Motivo**: `maxlength` cuenta los espacios del principio y del final (RN4 dice que no cuentan) y no limita renglones. Los renglones se cuentan sobre lo que se ve en el campo, sin los espacios del principio, así Enter se bloquea justo en el renglón 20. `beforeinput` no se puede cancelar mientras el teclado de Android está componiendo una palabra, por eso el control se hace después del cambio. Que los mensajes dependan solo del texto actual hace que se vean y se oculten sin ninguna lógica extra.
- **Alternativas**: `maxlength` más un contador de renglones; cancelar en `beforeinput`.

## R11. Reglas de validación

- **Decisión**: las gramáticas exactas de RN1 a RN5, el orden en que se aplican y los mensajes están en [data-model.md](./data-model.md). Cada campo muestra un solo mensaje a la vez, y Guardar los calcula todos juntos (FR-006).
- **Motivo**: deja una sola fuente de verdad para los helpers y para sus tests.

## R12. Pantallas y navegación

- **Decisión**: `HashRouter` con rutas en español:

  | Ruta                    | Pantalla                                                                  |
  | ----------------------- | ------------------------------------------------------------------------- |
  | `#/`                    | Pide la patente si no hay vehículo; si hay, muestra la pantalla principal |
  | `#/services/nuevo`      | Cargar service                                                            |
  | `#/services/:id/editar` | Editar service                                                            |
  | `#/patente/corregir`    | Corregir patente                                                          |
  - La ruta de layout `VehicleRoute` manda a `#/` si no hay vehículo.
  - La edición manda a `#/` si el service no existe.
  - Cualquier otra ruta va a `#/`.
  - Guardar y Cancelar vuelven con `navigate(-1)` si se llegó desde la app, y con `navigate("/", { replace: true })` si la URL se abrió directamente.
  - El botón Atrás del navegador o del celular, en un formulario, hace lo mismo que Cancelar.

  Detalle en [contracts/ui.md](./contracts/ui.md).

- **Motivo**: es el router del boilerplate y las URLs con hash funcionan en nginx sin reglas extra. Atrás se comporta como espera el dueño y nunca guarda nada (FR-007, CL12). Las rutas van en español porque la URL se ve en la barra del navegador (principio 2).
- **Alternativas**: estado en memoria sin router (Atrás cerraría Guantera); `BrowserRouter` (necesita `try_files` y no suma nada).

## R13. Confirmaciones

- **Decisión**: un `<dialog>` nativo abierto con `showModal()`. Lleva el texto de la spec y los botones Eliminar y Cancelar. Esc equivale a Cancelar. Al cerrarse, el foco vuelve al botón que lo abrió. En los tests, `jest.setup.ts` simula `showModal` y `close`, que jsdom no implementa.
- **Motivo**: trae trampa de foco, fondo inerte y rol de diálogo modal, y funciona en todos los navegadores de las Assumptions. `window.confirm` no permite que los botones digan "Eliminar" y "Cancelar".
- **Alternativas**: un modal propio con `role="dialog"` y la trampa de foco hecha a mano.

## R14. Descarga de la libreta

- **Decisión**:
  1. Al tocar Descargar libreta, el estado pasa a "Armando la libreta…" y se cede un frame para que se pinte.
  2. El botón queda con `aria-disabled="true"` e ignora los toques hasta terminar. Se usa `aria-disabled` y no `disabled` para que el botón no pierda el foco.
  3. Se arma el PDF, se crea un `Blob` (`application/pdf`) y se descarga con `URL.createObjectURL` y un `<a download="guantera-AB123CD.pdf">` con clic programático.
  4. Se revoca la URL y, en un `finally`, el botón vuelve a quedar habilitado. Si armar o descargar la libreta falla por un error inesperado, el botón se rehabilita sin mostrar ningún mensaje, porque la spec no tiene un texto para eso (igual que con ErrorBoundary en R3).
- **Motivo**: funciona en Chrome, Edge y Firefox, y en Safari desde iOS 13, que abre la vista previa con Compartir y Guardar en Archivos. No sale nada del dispositivo.
- **Alternativas**: `window.open(blobUrl)` (lo frenan los bloqueadores de ventanas y no pone nombre al archivo); Web Share API (compartir desde la app está fuera de alcance).

## R15. Diseño de la libreta: que "Qué se hizo" entre en su hoja

- **Decisión**: la geometría es fija ([contracts/libreta-pdf.md](./contracts/libreta-pdf.md)). Los datos van en el orden de RN7 (Fecha, Kilometraje, Qué se hizo, Costo), y "Qué se hizo" ocupa el espacio que queda entre Kilometraje y Costo.
  - El texto se corta por palabras. Si una palabra no entra en un renglón, se corta por caracteres.
  - Arranca en 11 pt y baja de a 0,5 pt hasta que entra.
  - Con esa geometría, cualquier texto válido según RN4 entra con 7 pt o más. Un texto común sale en 11 pt.
- **Motivo**: RN7 pide una hoja por service con el texto completo. El peor caso posible según RN4 son 19 renglones vacíos más un renglón de 481 caracteres, armado con palabras de 24 "@" (el carácter más ancho de Helvetica). A 7 pt da unos 38 renglones de 8,75 pt, alrededor de 333 pt, y la hoja deja unos 350 pt. Los tests prueban estos casos adversos y comprueban que el tamaño final sea de 7 pt o más:
  - 500 "W";
  - 481 "@" y 19 saltos de línea;
  - palabras de 24 "@";
  - 500 caracteres sin espacios.
- **Alternativas**: un tamaño fijo y chico para todos los textos (se lee peor en el caso común); dejar que el texto siga en otra hoja (rompe RN7).

## R16. FR-015: que ningún dato salga del dispositivo, y cómo se verifica

- **Decisión**: tres capas:
  1. **Código**: ESLint prohíbe `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource` y `navigator.sendBeacon` (`no-restricted-globals` y `no-restricted-properties`) en `src/`.
  2. **Navegador**: nginx manda la CSP `default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'none'; font-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`. El navegador bloquea cualquier pedido que salga de la página, aunque lo intente una dependencia. Vite se configura con `build.modulePreload.polyfill: false`, porque ese polyfill usa `fetch`.
  3. **Comprobación observable** ([quickstart.md](./quickstart.md), V10): con la imagen Docker, el panel Red de DevTools muestra solo los archivos de Guantera al abrir y ningún pedido al guardar, editar, eliminar o descargar. La consola no muestra violaciones de la CSP.

  No hay fuentes, scripts ni analíticas de terceros.

- **Motivo**: el checklist de la spec pide que el plan defina cómo se verifica FR-015. La CSP lo hace cumplir y el panel Red lo hace visible sin leer código (principio 4).
- **Alternativas**: poner la CSP en un `<meta>`. No admite `frame-ancestors`, y como Guantera corre en un servidor propio, se puede mandar como header.

## R17. Publicación

- **Decisión**: se publica en el servidor del dueño con `Dockerfile.production` del boilerplate y `prod.docker-compose.yml`. La imagen se arma en dos etapas: node:22-alpine construye `dist/` y nginx:stable-alpine lo sirve en el puerto 8080 con un usuario sin privilegios. El HTTPS lo pone el proxy inverso del servidor. `index.html` va sin caché y `assets/` con caché inmutable, porque los nombres llevan hash.
- **Motivo**: el dueño eligió su servidor y el boilerplate ya trae la imagen.
- **Queda fuera del plan**: el dominio, el certificado y la configuración del proxy inverso del servidor.

## R18. Accesibilidad (FR-020, WCAG 2.2 AA)

- **Decisión**: los detalles por pantalla están en [contracts/ui.md](./contracts/ui.md#accesibilidad).
  - **Estructura**: HTML semántico (`<main>`, un `<h1>` por pantalla, `<form>`, `<label for>`, `<ul>` para la lista, `<dl>` para los datos de cada service) y `lang="es-AR"`.
  - **Foco**: al cambiar de pantalla va al `<h1>` (`tabIndex={-1}`). Si Guardar falla, va al primer campo con error.
  - **Errores y avisos**: cada campo con error lleva `aria-invalid` y `aria-describedby`. "Armando la libreta…" y "Todavía no cargaste ningún service." (al tocar Descargar libreta) van en `role="status"`. El texto de FR-016 va en `role="alert"`.
  - **Botones de cada service**: Editar y Eliminar llevan `aria-describedby` hacia la fecha y el kilometraje de su service.
  - **Tamaño y contraste**: botones de 44 × 44 px o más (2.5.8 pide 24); foco visible, con contraste de 3:1 o más y sin quedar tapado (2.4.7, 2.4.11); contraste de texto de 4,5:1 o más.
  - **Letra al 200 % y 320 px**: unidades `rem`, sin alturas fijas y `overflow-wrap: anywhere` en los textos largos, así no aparece scroll de costado (1.4.4, 1.4.10). La raíz va en `16px` fijos por decisión del dueño, así que el 200 % se logra con el zoom del navegador: la preferencia de tamaño de fuente del navegador no agranda la app.
- **Motivo**: FR-020 y SC-008.
- **Verificación**: jest-axe en cada página y componente; jsdom no calcula el contraste. El resto se revisa a mano según quickstart.md: teclado, TalkBack, VoiceOver, letra al 200 %, 320 px y contraste con DevTools o Lighthouse.
- **Alternativas**: ninguna razonable; son las técnicas estándar de WCAG.

## R19. Pruebas

- **Decisión**: Jest, ts-jest, jsdom y Testing Library, en `__tests__/` como espejo de `src/`. Se usa el patrón `renderComponent` / `renderPage` del boilerplate y su umbral de cobertura del 70 %.

  | Qué se prueba       | Cómo                                                                                                                                                                             |
  | ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | Helpers             | Tablas de casos con cada ejemplo de RN1–RN7 y de CL1–CL27                                                                                                                        |
  | `storageService`    | Con el `localStorage` de jsdom, incluido un `setItem` que lanza un error                                                                                                         |
  | `logbookPdfService` | Genera el PDF real, lo lee con `PDFDocument.load` y revisa la cantidad de hojas y el tamaño A5. También codifica la tabla de caracteres de R7 y prueba los casos adversos de R15 |
  | Páginas             | Los flujos de las 6 historias con user-event. La fecha del sistema se fija con `jest.useFakeTimers({ now })` y `advanceTimers`. CL22 se prueba disparando un `StorageEvent`      |
  | Accesibilidad       | jest-axe                                                                                                                                                                         |

  Los textos exactos de la libreta se prueban sobre `buildLogbookContent`, no extrayendo texto del PDF. Lo que jsdom no puede probar va en quickstart.md: el aspecto del PDF, los tiempos, TalkBack y VoiceOver, la letra al 200 %, los 320 px y Safari. No se usan pragmas como `@jest-environment`, porque son comentarios (principio 6): todo corre en jsdom.

- **Motivo**: los criterios de éxito se comprueban usando la app (principio 4). Los tests repiten esos mismos escenarios para que no se rompan.
- **Alternativas**: Playwright para pruebas de punta a punta. Es otra herramienta más, y los flujos ya quedan cubiertos con Testing Library y quickstart.md.

## R20. Principio 6: código sin comentarios ni secretos

- **Decisión**:
  - **JS y TS**: una regla local de ESLint, definida en `eslint.config.js` sin plugins nuevos, reporta cualquier comentario (`context.sourceCode.getAllComments()`). Cubre `src/`, `__tests__/` y los archivos de configuración JS y TS. lint-staged la corre en cada commit y CI en cada push. Como `// eslint-disable` también es un comentario, las excepciones se configuran por archivo en `eslint.config.js`.
  - **Resto de los archivos**: un paso de CI con `grep` falla si encuentra `/*` en algún CSS, `<!--` en `index.html` o una línea que empiece con `#` en `nginx.conf`, los Dockerfiles, los YAML, `.gitignore`, `.dockerignore`, `.editorconfig` o `.husky/pre-commit`.
  - **Secretos**: Guantera no tiene claves, tokens ni archivos `.env`.
- **Motivo**: el principio 6 se tiene que poder comprobar sin depender de la memoria de quien revisa.
- **Alternativas**: el plugin `eslint-plugin-no-comments` (una dependencia de terceros por una regla de 10 líneas); revisar a mano.

## R21. Dos pestañas: qué pasa si en otra se borra lo que se está editando

- **Decisión**: si en otra pestaña se eliminó el vehículo o el service que se está editando, la pestaña actual vuelve a `#/` al recibir el evento `storage`, porque la guarda de ruta ya no encuentra el dato. No lo vuelve a crear, y lo que se estaba escribiendo se pierde, igual que en CL12. Esto también vale para cargar un service o corregir la patente después de que otra pestaña eliminó el vehículo: no queda ningún service suelto.
- **Motivo**: sale de FR-017. Recrear lo que otra pestaña borró pisaría lo guardado en esa pestaña.
- **Alternativas**: recrearlo al guardar (contradice FR-017); avisar con un mensaje (la spec no tiene ese texto).
