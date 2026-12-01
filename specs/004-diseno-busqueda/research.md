# Research: Guantera v4 — Diseño, búsqueda y último service

**Fecha**: 2026-11-30 · **Spec**: [spec.md](./spec.md) · **Plan**: [plan.md](./plan.md) · **Base**: research de [v3](../003-varios-vehiculos/research.md), [v2](../002-cuentas-sincronizacion/research.md) y [v1](../001-libreta-services/research.md)

Siguen vigentes todas las decisiones de v1, v2 y v3 salvo lo que este documento cambia. Las referencias a otras versiones dicen "R9 de v3"; sin esa aclaración, el número es de este documento.

Al planificar aparecieron tres puntos que la spec no resolvía: si "Guantera" del encabezado va subrayado, qué hacer con la flecha del filtro y la cruz de la búsqueda que dibuja el navegador, y la letra raíz fija en 16 px de v1, que impedía cumplir RN2 y CA9. El dueño los respondió el 2026-11-30 y quedaron en Clarifications de la spec, en RN1, RN2 y RN6. No queda nada sin aclarar.

## Resumen

| #   | Tema                                        | Decisión en una línea                                                                                                                                                 |
| --- | ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R1  | Base visual (RN1–RN4)                       | Variables CSS por uso en `global.css`, raíz `100%`, cortes en `em` y `color-scheme: light`                                                                            |
| R2  | Tipografías propias (FR-021, RN2)           | Inter recortada a WinAnsi + "←" y Barlow Semi Condensed Bold a lo que lleva una patente y "Guantera": WOFF2 en la web, servidas por Guantera, y CSP `font-src 'self'` |
| R3  | Libreta (RN16)                              | `@pdf-lib/fontkit` y las TTF importadas con `?inline` en el chunk de la libreta, sin pedidos de red                                                                   |
| R4  | Botones, enlaces e íconos (RN5)             | `Action` con `variant`, enlaces de React Router para navegar e íconos de `lucide-react`                                                                               |
| R5  | Campos (RN6)                                | Línea de pista o error debajo, fija si hay pista y solo con error si no, adornos "$" y "km", "Mostrar" adentro, "Qué se hizo" que crece solo                          |
| R6  | Fecha (RN6, FR-009)                         | En pantallas táctiles, un `<input type="date">` transparente sobre el texto DD/MM/AAAA; con mouse, se escribe como en v1                                              |
| R7  | Ventanas (FR-005)                           | Siguen con dirección propia, anidadas bajo su pantalla, dentro de un `<dialog>` modal                                                                                 |
| R8  | Confirmaciones (RN8, CL28)                  | Agregan una entrada al historial con la misma dirección, así Atrás las cierra                                                                                         |
| R9  | "← Mis vehículos" en un toque (FR-018)      | Es un enlace a `#/`. Las ventanas se cierran sacando su entrada del historial, nunca con `replace` a la misma pantalla                                                |
| R10 | Avisos y mensajes fijos (FR-014, FR-016)    | `NoticeContext` nuevo, con un aviso a la vez de 3 s y el mensaje fijo de la pantalla, fuera del estado de la dirección                                                |
| R11 | Encabezado y marcos (FR-002–FR-004, FR-006) | `AppHeader` en la ruta con sesión (reemplaza `SessionBar`) y `AuthCard` para las pantallas sin sesión                                                                 |
| R12 | Carga (FR-015)                              | Tres tarjetas grises con la forma del contenido, sin animación, con "Cargando…" para el lector de pantalla                                                            |
| R13 | Estados (RN9)                               | `StateCard` para los cinco estados. Sin services no hay Descargar libreta                                                                                             |
| R14 | Búsqueda y filtro (RN13–RN15)               | En el client, sobre los services que ya están en pantalla, con un helper puro                                                                                         |
| R15 | Último service (RN12)                       | `GET /api/me` suma `lastRecord` en la misma sentencia. La pantalla del vehículo lo calcula con sus services                                                           |
| R16 | Movimiento (RN11)                           | 150 ms con `@keyframes` y transiciones de color, y 0 ms con "reducir el movimiento"                                                                                   |
| R17 | Textos (FR-019)                             | Los de la spec, en `texts.ts`. Los emails no cambian                                                                                                                  |
| R18 | Accesibilidad (FR-019, SC-005–SC-007)       | Anillo azul separado (blanco en el encabezado), `<dialog>` modal, regiones `role="status"` y `role="alert"`, contraste calculado                                      |
| R19 | Rendimiento (RN17)                          | Sin cambios en la cantidad de sentencias, tipografías sin bloquear y la libreta fuera del bundle inicial                                                              |
| R20 | Pruebas                                     | Los huecos de jsdom, la libreta con las tipografías reales, `lastRecord` con empates y el test del bug de T076                                                        |
| R21 | Lo que viene de v3                          | T077–T089 sobre v4, T069 como estaba y el bug de T076 corregido por R9                                                                                                |

## R1. Base visual: variables, medidas y modo claro (RN1–RN4, CL26)

- **Decisión**: `client/src/styles/global.css` reemplaza sus variables de v1 por las de la spec, con nombres por uso:

  | Grupo      | Variables                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
  | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | Color      | `--color-paper` #F3F3F1, `--color-surface` #FFFFFF, `--color-ink` #111418, `--color-ink-muted` #5C6370, `--color-accent` #0B3A8E, `--color-accent-strong` #082C6E, `--color-danger` #B3261E, `--color-danger-strong` #8C1D18, `--color-line` #DCDDE1, `--color-line-strong` #7D838E, `--color-secondary-hover` #EDEEF1, `--color-skeleton` #E4E5E8, `--color-backdrop` #111418 al 40 % (paleta "Patente Mercosur", aclaración del 2026-12-01; reemplaza a la de papel y verde inglés, sin cambiar los nombres)                                                                    |
  | Espacio    | `--space-1` a `--space-6`: 0,25, 0,5, 1, 1,5, 2 y 3 rem (4, 8, 16, 24, 32 y 48 px, RN4)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
  | Tipografía | `--font-sans` (Inter), `--font-plate` (Barlow Semi Condensed, para "Guantera" y la chapa), los tamaños fijos de RN2 (0,875, 1, 1,125 y 1,5 rem) y, desde la aclaración del 2026-12-01, tamaños por uso que cambian en los cortes de RN3: `--font-size-title`, `--font-size-plate-title`, `--font-size-heading`, `--font-size-auth-title`, `--font-size-brand`, `--font-size-card-plate` y `--font-size-card-data`, más `--measure` (32em, unos 70 caracteres de Inter) para "Qué se hizo": `70ch` daría unos 96, porque el "0" de Inter es mucho más ancho que una letra promedio |
  | Forma      | `--radius-control` 0,5 rem (botones y campos), `--radius-card` 0,75 rem (tarjetas y ventanas), `--control-height` 2,75 rem con mouse y 3 rem con `any-pointer: coarse` (aclaración del 2026-12-01); y las distancias por uso que cambian en los cortes: `--screen-top`, `--section-gap`, `--footer-gap`, `--card-gap` y `--action-padding-inline`                                                                                                                                                                                                                                 |
  | Movimiento | `--duration` 150 ms, que pasa a 0 ms con `prefers-reduced-motion: reduce` (R16)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
  - **Raíz**: `html { font-size: 100% }` (aclaración del dueño). Con la letra normal sigue dando 16 px, como dice CLAUDE.md, y crece con la opción de tamaño de letra del navegador (RN2, CA9). Todo sigue en `rem`.
  - **Cortes de RN3** en `em`: `@media (min-width: 40em)` (640 px) y `@media (min-width: 64em)` (1.024 px). Con la letra grande, los cortes se corren en la misma proporción, así una pantalla angosta con letra grande usa la disposición de celular y nada se tapa (CL25). Las variables CSS no se pueden usar dentro de `@media`, así que esos dos valores se escriben literales.
  - **Modo claro** (CL26): `color-scheme: light` en `:root` y `<meta name="color-scheme" content="light">` en `index.html`. El navegador dibuja en claro sus propios controles (el calendario, la lista de años, las barras de desplazamiento), aunque el dispositivo esté en oscuro.
  - **Contraste** (SC-005), calculado con la fórmula de WCAG 2.2:

    | Combinación                                                            | Contraste   | Mínimo |
    | ---------------------------------------------------------------------- | ----------- | ------ |
    | Tinta sobre el fondo / sobre blanco                                    | 16,6 / 18,5 | 4,5    |
    | Gris sobre el fondo / sobre blanco                                     | 5,4 / 6,0   | 4,5    |
    | Gris sobre #EDEEF1 (secundario con mouse)                              | 5,2         | 4,5    |
    | Azul patente sobre el fondo / blanco sobre azul (botones y encabezado) | 9,4 / 10,4  | 4,5    |
    | Blanco sobre #082C6E                                                   | 13,2        | 4,5    |
    | Rojo sobre el fondo / blanco sobre rojo                                | 5,9 / 6,5   | 4,5    |
    | Blanco sobre #8C1D18                                                   | 9,1         | 4,5    |
    | Tinta sobre #EDEEF1                                                    | 15,9        | 4,5    |
    | Blanco sobre tinta (avisos)                                            | 18,5        | 4,5    |
    | Borde de campo #7D838E sobre el fondo / blanco                         | 3,43 / 3,81 | 3      |
    | Anillo de foco azul sobre el fondo / blanco sobre el encabezado        | 9,4 / 10,4  | 3      |

    El borde de campo se oscureció de #858B96 (3,08 sobre el fondo) a #7D838E, para no quedar al límite de 3 a 1. El borde #DCDDE1 de las tarjetas (1,36) y el gris de carga #E4E5E8 (1,13) son decorativos: la tarjeta de vehículo se reconoce por su texto y su flecha, y la carga se anuncia con "Cargando…" (WCAG 1.4.11 no los alcanza).

- **Motivo**: es la forma que ya usa el repo (un `.css` por componente con variables globales, CLAUDE.md), y deja todos los colores de RN1 en un solo lugar: ningún `.css` escribe un color suelto.
- **Alternativas**:
  - Tailwind o una biblioteca de componentes: otra dependencia y otra convención para un sistema que entra en una tabla.
  - CSS Modules o CSS-in-JS: cambian cómo se escribe cada componente sin ganar nada que pida la spec.
  - Mantener la raíz en 16 px fijos: la opción de tamaño de letra del navegador no tendría efecto (CA9). El zoom seguiría funcionando, pero la spec pide las dos cosas.

## R2. Tipografías servidas por Guantera (FR-021, RN2)

- **Decisión**:
  - **Cortes**: Inter Regular (400), SemiBold (600) y Bold (700), y Barlow Semi Condensed Bold (700), que son los pesos de la tabla de RN2. "No se puede deshacer." en negrita (RN8) usa Inter Bold.
  - **Origen y licencia**: Inter 4 (versión estática, de rsms/inter) y Barlow Semi Condensed (The Barlow Project Authors, versión estática del repositorio de Google Fonts). Las dos tienen licencia SIL OFL 1.1, que permite recortarlas, servirlas desde un sitio propio e incluirlas en un PDF (supuesto de la spec). Las licencias van al lado de los archivos: `OFL-Inter.txt` y `OFL-Barlow.txt`.
  - **Cambio del 2026-12-01** (aclaración del dueño): la primera implementación usaba Newsreader SemiBold y Bold para "Guantera" y los títulos. Con serifa, hacía que Guantera pareciera un diario. Los títulos pasan a Inter SemiBold, y "Guantera" y la chapa a Barlow Semi Condensed Bold.
  - **Recorte de Inter**: una sola vez, con `pyftsubset` de fontTools, para los mismos caracteres en todos los cortes: los de WinAnsi, que son los que acepta "Qué se hizo" (RN4 de v1, `supportedCharacters.ts`), más "←" (U+2190) para "← Mis vehículos". Se dejan solo las funciones `kern` y `tnum`:
    - `tnum` da los dígitos de ancho fijo de RN2 (`font-variant-numeric: tabular-nums`).
    - Sin `calt` ni `liga`, Inter no cambia lo que escribió el dueño: por ejemplo, "->" no se convierte en una flecha. Así la pantalla y la libreta muestran el mismo texto.

    ```bash
    pyftsubset Inter-Regular.ttf \
      --unicodes="U+0020-007E,U+00A0-00FF,U+0152-0153,U+0160-0161,U+0178,U+017D-017E,U+0192,U+02C6,U+02DC,U+2013-2014,U+2018-201A,U+201C-201E,U+2020-2022,U+2026,U+2030,U+2039-203A,U+20AC,U+2122,U+2190" \
      --layout-features="kern,tnum" --no-hinting --name-IDs="*" \
      --flavor=woff2 --output-file=inter-400.woff2
    ```

    El mismo comando sin `--flavor` da la TTF de la libreta (R3).

  - **Recorte de Barlow Semi Condensed**: solo escribe "Guantera" y patentes, que el client y el server guardan normalizadas en mayúsculas, dígitos y espacios (`parsePlate`, de v3). Se deja ese juego cerrado y solo `kern`:

    ```bash
    pyftsubset BarlowSemiCondensed-Bold.ttf \
      --unicodes="U+0020,U+0030-0039,U+0041-005A,U+0061,U+0065,U+006E,U+0072,U+0074-0075" \
      --layout-features="kern" --no-hinting --name-IDs="*" \
      --flavor=woff2 --output-file=barlow-semi-condensed-700.woff2
    ```

    Si al navegador le falta un carácter, lo toma de la letra siguiente de `--font-plate`; en la libreta no hay ese recurso, así que un test comprueba que cubre `appName` y todo lo que admite una patente (R3).

  - **En la web**: los cuatro WOFF2 en `client/src/assets/fonts/`, y `client/src/styles/fonts.css` con cuatro `@font-face` con `font-display: swap` que los apuntan con `url()` relativo. Vite los copia a `dist/assets/` con un hash en el nombre, así sirve la caché inmutable que nginx ya pone a `.woff2`. Vite incrusta como `data:` los archivos de menos de 4 kB, como el de Barlow, y la CSP los bloquearía: `build.assetsInlineLimit` de `vite.config.ts` deja siempre afuera los `.woff2`.
  - **Sin precarga**: con `swap`, el texto aparece enseguida con la letra del sistema y cambia cuando llega la tipografía. Ninguna espera frena la pantalla (RN17), y cada pantalla baja solo los cortes que usa.
  - **CSP**: `font-src 'none'` pasa a `font-src 'self'` en los tres bloques de `client/nginx.conf`. El resto de la CSP no cambia.
- **Motivo**: FR-021 pide que ningún dato del dueño, ni su IP, llegue a terceros. RN2 pide dígitos de ancho fijo, y RN16, las mismas tipografías en el PDF. Recortar a WinAnsi deja cada archivo chico y cubre todo lo que se puede escribir en Guantera.
- **Alternativas**:
  - Google Fonts desde su servidor: manda la IP del dueño a otra empresa (FR-021).
  - `@fontsource/inter` y `@fontsource/barlow-semi-condensed`: otra dependencia, sin TTF para pdf-lib, y su recorte "latin" no trae "←".
  - Newsreader para los títulos: lo que se implementó primero; con serifa, Guantera parecía un diario.
  - Solo Inter, títulos en Barlow o todo en Barlow: el dueño las comparó lado a lado. Solo Inter no deja ningún rasgo propio; con Barlow en todos los títulos cada pantalla mezcla dos letras; y todo en Barlow se lee peor en "Qué se hizo" y en los textos de 14 px, y obliga a revisar de nuevo la cobertura y el peor caso de la libreta.
  - Barlow Semi Condensed recortada a WinAnsi: pesa más sin necesidad, porque solo escribe "Guantera" y patentes.
  - Tipografías variables: pesan más, y pdf-lib no sabe elegir un peso dentro de una variable.
  - TTF también en la web: pesa cerca del doble que WOFF2.

## R3. Libreta con Inter y Barlow Semi Condensed incluidas (RN16, FR-017, SC-009)

- **Decisión**:
  - **`@pdf-lib/fontkit`** 1.1.1 (MIT, de los autores de pdf-lib, depende solo de `pako`): pdf-lib incluye tipografías propias solo después de `doc.registerFontkit(fontkit)`. Es la única dependencia que la spec hace inevitable. Como no tiene Brotli, no lee WOFF2: la libreta usa TTF.
  - **Cuatro TTF** recortadas como en R2: Inter Regular, SemiBold y Bold, y Barlow Semi Condensed Bold. Se importan con `?inline` de Vite dentro de `logbookPdfService.ts`, así llegan como `data:` URL en el mismo chunk que pdf-lib, que se carga con `import()` (R24 de v2) y se precarga en la pantalla del vehículo. `embedFont` acepta ese texto tal cual. No hay pedidos de red nuevos: ESLint prohíbe `fetch` fuera de `apiService.ts` (R16 de v1).
  - **`embedFont(ttf, { subset: false })`**: los archivos ya vienen recortados, así que no hace falta el recorte de fontkit, que con algunas tipografías dibuja glifos equivocados.
  - **Cortes en la libreta**, como en RN2: "Guantera" y la patente de la portada en Barlow Semi Condensed Bold; "Libreta de services" y cada "Service N.º X" en Inter SemiBold; los títulos de los datos en Inter Bold (ya eran Helvetica-Bold); el resto en Inter Regular.
  - **Colores** con `rgb()` de pdf-lib: azul patente #0B3A8E para "Guantera", "Libreta de services", cada "Service N.º X" y la franja de la chapa, y tinta #111418 para todo lo demás. No se dibuja ningún fondo: la hoja queda blanca.
  - **Chapa**: un rectángulo sin relleno, con borde de tinta de 1,5 pt (2 px a 96 ppp) y esquinas de 3 pt (`drawSvgPath`), con 6 pt arriba y abajo y 10 pt a los costados de la patente, centrado como el texto. La patente se centra a lo alto con la altura de las mayúsculas de Barlow Semi Condensed (700 de 1.000 unidades). Desde el 2026-12-01, la chapa lleva arriba, por dentro, una franja de 3 pt (4 px a 96 ppp) en azul patente: un trazado relleno con las esquinas de arriba redondeadas, dibujado antes del borde; la chapa crece esos 3 pt hacia arriba y la patente no se mueve.
  - **"Qué se hizo"** (RN7 de v1): el algoritmo no cambia. Inter es más ancha que Helvetica en algunos signos, así que el peor caso se recalcula con sus medidas: un test busca el carácter de WinAnsi más ancho en Inter Regular y arma con él los textos adversos de R15 de v1 (todo ese carácter, 19 renglones vacíos y un renglón largo, y palabras del largo que deja un solo renglón por palabra). Si con 7 pt no entra, se baja `LOGBOOK_WORK_DONE_MIN_SIZE` de a 0,5 pt hasta que entre, y el contrato anota el valor nuevo. Un texto común sigue saliendo en 11 pt.
  - **Cobertura**: un test comprueba que Inter Regular, SemiBold y Bold tienen glifo para cada carácter de `supportedCharacters.ts`, y Barlow Semi Condensed Bold para `appName` y para todo lo que admite una patente (mayúsculas, dígitos y espacio).
  - No cambian el contenido, el tamaño de la hoja, el nombre del archivo ni la ausencia de metadatos. El detalle queda en el [contrato de la libreta](../001-libreta-services/contracts/libreta-pdf.md), que este plan actualiza.
- **Motivo**: RN16 pide las tipografías incluidas en el PDF, para que se vea igual en un dispositivo sin ellas (CA36). Importarlas con `?inline` las deja dentro del chunk que ya se carga aparte y se precarga, así la libreta sigue por debajo de 3 s (SC-009). El peso del chunk se mide en el build.
- **Alternativas**:
  - Seguir con Helvetica estándar: contra RN16.
  - Pedir las TTF con `fetch` al descargar: rompe la regla de ESLint y suma un pedido en el momento de la descarga.
  - `subset: true` sobre las tipografías completas: el PDF pesaría menos, pero queda expuesto al error de recorte de fontkit, y los archivos completos agrandan el chunk.
  - Otra biblioteca de PDF: cambiar lo que funciona desde v1 para lo mismo.

## R4. Botones, enlaces e íconos (RN5, RN1)

- **Decisión**:
  - **`Action`** suma `variant`, con los cinco tipos de RN5 (`primary`, `secondary`, `text`, `dangerText` y `danger`), e `icon`. Cada tipo es una clase (`action--primary`, …). Todos miden 2,75 rem o más de alto, también los de texto, que ganan el alto con relleno.
  - **Mientras procesa**, como en v2: `aria-disabled`, el texto de espera de RN5 y la región `aria-live` del botón. No cambia de color (supuesto de la spec).
  - **Foco**: `:focus-visible { outline: 0.125rem solid var(--color-accent); outline-offset: 0.125rem }`. La separación deja ver el anillo también sobre el botón principal, que es azul. En el encabezado, que es azul, el anillo pasa a `--color-surface`.
  - **Navegar es un enlace, actuar es un botón**: "← Mis vehículos", "Crear una cuenta", "Ya tengo cuenta", "Me olvidé la contraseña", "Volver a iniciar sesión" y la tarjeta de cada vehículo son `<Link>` de React Router, con el aspecto del tipo "Texto" o de tarjeta. "Cerrar sesión", "Corregir patente", "Editar", "Mostrar" y "Ocultar" son botones de tipo "Texto". Así cada cosa se anuncia como lo que es.
  - **"Guantera"** del encabezado es un enlace sin subrayar, que se subraya al pasar el mouse (aclaración del dueño, RN1).
  - **Íconos** de `lucide-react` (ISC), importados por nombre, así el build incluye solo los que se usan. Todos con `aria-hidden`, trazo de 1,75 y el color del texto (`currentColor`): `Plus` en "Agregar vehículo" y "Agregar service", `ArrowDown` en "Descargar libreta", `Search` en la búsqueda, `ChevronRight` en la tarjeta de vehículo, y `Car`, `Wrench`, `SearchX`, `FileQuestion` y `WifiOff` en los estados de RN9.
- **Motivo**: RN5 pide íconos de línea del mismo estilo. Lucide es un juego de íconos de línea pensado así, y cada uno pesa unos cientos de bytes.
- **Alternativas**:
  - SVG dibujados a mano: más trabajo para que se vean del mismo estilo. Copiar los trazos de Lucide obliga a llevar su licencia en cada archivo, y el repo no admite comentarios.
  - Una tipografía de íconos: otra descarga, y un ícono que falla se ve como un cuadrado.

## R5. Campos (RN6)

- **Decisión**:
  - **`TextField`**: etiqueta, campo y debajo la línea de pista o error, en ese orden (en v3 la pista iba entre la etiqueta y el campo). Si el campo tiene pista, la línea está siempre y reserva el alto de un renglón de 14 px; si no, el `<p>` queda vacío y `:empty { display: none }` lo saca hasta que haya un error (aclaración del dueño del 2026-12-01). `WorkDoneField` siempre tiene pista. El error reemplaza a la pista, y `aria-describedby` apunta siempre a esa línea. Un mensaje largo, como `plateInvalid` a 320 px, pasa a dos renglones en lugar de cortarse: se tiene que leer completo.
  - **Borde con error**: el segundo píxel del borde rojo se dibuja con `box-shadow` interior, así el campo no cambia de tamaño y nada se corre (CA18).
  - **Adornos**: `prefix` ("$" en Costo) y `suffix` ("km" en Kilometraje), con `aria-hidden` porque la etiqueta ya lo dice, y el relleno del campo los deja libres. Los dos campos aceptan lo mismo que en v1: el adorno no es parte de lo escrito.
  - **`PasswordField`**: "Mostrar" y "Ocultar" adentro del campo, a la derecha, como botón de tipo "Texto" de 2,75 rem.
  - **`WorkDoneField`**: arranca con 3 renglones y crece solo hasta 8 (después se desplaza adentro), sin la esquina para agrandarlo (`resize: none`). El alto se ajusta con JavaScript al escribir (`scrollHeight`), entre el mínimo y el máximo del CSS, porque `field-sizing: content` todavía no anda en Safari ni en Firefox. Una sola línea debajo muestra, en este orden de prioridad, el error, "Máximo 500 caracteres." o "Máximo 20 renglones.", o la pista "Hasta 500 caracteres.".
  - **Búsqueda**: `<input type="search" enterKeyHint="search">` con el texto de ejemplo y `aria-label` "Buscar en los services", y la lupa a la izquierda con `aria-hidden`. Se oculta la cruz que dibujan Chrome y Safari (`::-webkit-search-cancel-button`), por la aclaración del dueño.
  - **Filtro por año**: `<select>` nativo con `aria-label` "Año". Desde el 2026-12-01 (aclaración del dueño) lleva `appearance: none` y su flecha es `ChevronDown` de `lucide-react`, con `aria-hidden`, a 16 px del borde derecho, porque Chrome dibuja la suya a una distancia fija del borde e ignora el relleno. El campo cerrado lleva el borde, el fondo y la letra de RN6. La lista abierta la dibuja el dispositivo (supuesto de la spec).
  - Los estilos inline que pone React (el alto de "Qué se hizo") no chocan con la CSP `style-src 'self'`: se aplican por CSSOM, no como atributo `style` en el HTML.
- **Motivo**: RN6 pide la línea fija y los adornos adentro. Los controles nativos de búsqueda y de año ya traen el teclado, la lista y la accesibilidad del dispositivo.
- **Alternativas**: un select hecho a mano (mucho código para lograr lo que el nativo ya hace con TalkBack y VoiceOver, y la spec pide la lista del dispositivo); `field-sizing: content` sin JavaScript (no crece en Safari ni en Firefox).

## R6. Campo Fecha: calendario del dispositivo o teclado (RN6, FR-009, CL19, CL20)

- **Decisión**: un componente nuevo, `DateField`, con dos formas según cómo se usa el dispositivo:
  - **Cómo se elige**: `matchMedia("(pointer: coarse)")`, el puntero principal, con un hook `useCoarsePointer` que escucha sus cambios. Un celular o una tablet dan `coarse`; una computadora con mouse o trackpad, `fine` (RN6: cuenta cómo se usa, no el ancho).
  - **Con mouse o trackpad**: el `TextField` de v3, que se escribe como DD/MM/AAAA, con la pista "DD/MM/AAAA" y sin calendario (escenario 13 de la User Story 6).
  - **Tocando la pantalla**: el recuadro muestra la fecha como DD/MM/AAAA (o vacío). Encima, del mismo tamaño y transparente, hay un `<input type="date">` nativo con el `id` y la etiqueta "Fecha": al tocarlo se abre el calendario del dispositivo, sin teclado. El valor que elige llega en ISO y se pasa a DD/MM/AAAA con `formatDate`. Como el texto visible lo dibuja Guantera, se ve igual en cualquier idioma del dispositivo (CL20).
  - **El valor del formulario** sigue siendo el texto DD/MM/AAAA, así `validateServiceRecordForm` y los mensajes de RN2 de v1 no cambian. El campo nativo no tiene `min` ni `max`: una fecha posterior a hoy o anterior al 01/01/1900 se puede elegir, y al tocar Guardar aparece su mensaje (CL19). Borrar la fecha en el calendario deja el campo vacío, y Guardar muestra `dateRequired`.
  - **Fecha inicial** (FR-009): al agregar, `formatDate(getToday())`; al editar, la del service.
- **Motivo**: es la única forma de abrir el calendario del dispositivo y, a la vez, mostrar siempre DD/MM/AAAA. Un `<input type="date">` visible muestra la fecha en el formato del idioma del dispositivo ("03/15/2026" en inglés), contra el principio 2 y CL20.
- **Alternativas**:
  - `showPicker()` sobre un campo escondido: no todos los navegadores de celular lo abren desde cualquier toque, y hay que manejar el gesto a mano.
  - Un calendario hecho por Guantera o de una biblioteca: la spec pide el del dispositivo.
  - Elegir la forma por el ancho de RN3: una tablet de 800 px con teclado escribiría, y RN6 dice lo contrario.

## R7. Ventanas (FR-005, RN8, CL21, CL22)

- **Decisión**:
  - **Siguen con su dirección** (CL22), pero anidadas bajo la pantalla que tapan: `MyVehiclesPage` es la ruta padre de `vehiculos/nuevo` y `eliminar-cuenta`, y `VehiclePage`, de `services/nuevo`, `services/:id/editar` y `patente/corregir`. Cada pantalla dibuja `<Outlet />`, así queda montada debajo: no se vuelve a pedir nada y la búsqueda y el filtro siguen como estaban (CL27). React Router elige `vehiculos/nuevo` antes que `vehiculos/:vehicleId` porque un segmento fijo gana a uno variable.
  - **Componente `Window`**: un `<dialog>` que se abre con `showModal()` al montarse, con su título en un `<h2>` (Inter 18 px Semibold) como `aria-labelledby`.
    - El foco va al primer campo (`initialFocusRef`).
    - Escape dispara `cancel`, y también Atrás en Android, que con un modal abierto lo convierte en `cancel`. `Window` lo cancela y llama a `onClose`, que vuelve como Cancelar.
    - Tocar el fondo no cierra nada: es lo que hace un `<dialog>` modal sin `closedby` (CL21).
    - Lo de afuera queda inerte, así el foco no sale de la ventana.
  - **Cerrar** (Cancelar, Escape, Guardar con éxito) es `goBack(rutaDeLaPantalla)` de v3: saca la entrada de la ventana del historial, o reemplaza por la pantalla si se entró directo a la dirección de la ventana. Atrás del navegador la saca él mismo.
  - **Devolver el foco** (FR-005): cada ventana sabe qué botón la abre, porque sale de su dirección, y al desmontarse le devuelve el foco. Si ese botón no está (se ocultó, quedó fuera del filtro o se entró directo), el foco va al `<h1>` de la pantalla.

    | Ventana            | Botón que la abre                                            |
    | ------------------ | ------------------------------------------------------------ |
    | Agregar vehículo   | "Agregar vehículo" de arriba o el del estado "Sin vehículos" |
    | Eliminar tu cuenta | "Eliminar cuenta"                                            |
    | Agregar service    | "Agregar service" de arriba o el del estado "Sin services"   |
    | Editar service     | "Editar" de ese service                                      |
    | Corregir patente   | "Corregir patente"                                           |

    Se busca por `id`, no por "el elemento que tenía el foco": Safari no le da el foco a un botón al tocarlo.

  - **La pantalla de abajo** enfoca su `<h1>` al montarse solo si no hay una ventana abierta (`useOutlet()` vacío). Si se abre la dirección de una ventana, el foco queda en su primer campo.
  - **Disposición**: en el celular, a pantalla completa (ancho y alto completos, sin esquinas, con desplazamiento adentro). Desde 640 px, centrada, de hasta 30 rem (480 px), con esquinas de 12 px. Los botones, abajo a la derecha con Cancelar a la izquierda; en el celular, apilados a todo el ancho con la acción arriba (RN5).
  - **El fondo no se desplaza** con una ventana abierta: `body:has(dialog[open]) { overflow: hidden }`.
  - **Animación**: aparece en 150 ms con `@keyframes`. Al cerrarse se desmonta sin animación: RN11 pone un máximo, no un mínimo.
- **Motivo**: FR-005 pide que cada ventana tenga su dirección (actualizar no la pierde, Atrás la cierra), y anidarlas es la forma de que la pantalla de abajo siga viva. `<dialog>` trae el fondo, el foco atrapado, Escape y la capa superior, sin una biblioteca.
- **Alternativas**:
  - Ventanas sin dirección, con estado en la pantalla: actualizar las pierde y Atrás saldría de la pantalla (contra CL22).
  - Un portal con su propio manejo del foco: más código para lo que `<dialog>` ya hace.

## R8. Confirmaciones para eliminar (RN8, CL18, CL28)

- **Decisión**:
  - **`ConfirmDialog`** se rehace con `title`, `text`, `confirmLabel` ("Eliminar" o "Eliminar vehículo"), `pending`, `onConfirm` y `onCancel`. La acción usa siempre el botón de peligro y el foco arranca en Cancelar. Es una tarjeta centrada también en el celular, a 16 px de los bordes, con los botones apilados a todo el ancho (la acción arriba); desde 640 px, de hasta 480 px, con los botones a la derecha.
  - **Atrás la cierra** (CL28) con un hook nuevo, `useConfirmHistory`:
    - Al abrirse agrega una entrada al historial con la misma dirección y `{ confirm: true }` en el estado. Atrás del navegador o el gesto de iPhone la saca, y la confirmación se cierra sin eliminar nada.
    - Cancelar y Escape la cierran con `navigate(-1)`, así tampoco queda una entrada de más. En Android, Atrás con la confirmación abierta llega como `cancel`, igual que Escape.
    - Al confirmar, primero se saca la entrada y después sigue lo de cada caso: el aviso "Service eliminado.", o ir a `#/` con `replace` y el aviso "Vehículo eliminado.". Si mientras se eliminaba se tocó Atrás y la entrada ya no está, no se vuelve a navegar hacia atrás. Para eso, `onConfirm` recibe `release()` del hook, que saca la entrada y se resuelve cuando ya salió; la pantalla lo espera antes de seguir.
    - Si se actualiza la pantalla, el navegador conserva la entrada, pero la confirmación no vuelve a abrirse: el service o el vehículo elegido vivían en la pantalla (CL28).
  - **Textos** de RN8: el del service con `formatDate` y `formatKm`; el del vehículo con un helper nuevo, `formatDeleteVehicleText(count)`, para 0, 1 y más, con `groupThousands` desde 1.000 (CL18).
- **Motivo**: sin la entrada propia, Atrás en la computadora o en el iPhone sacaría de la pantalla del vehículo con la confirmación abierta, contra el escenario 9 de la User Story 2. La confirmación no puede tener dirección propia porque al actualizar tiene que desaparecer.
- **Alternativas**: darle una dirección como a las ventanas (actualizar la volvería a abrir, contra CL28); escuchar `popstate` sin agregar una entrada (para cuando llega, el navegador ya salió de la pantalla).

## R9. "← Mis vehículos" siempre en un toque (FR-018, CL24)

- **Causa del bug de T076 de v3**: al recibir `serviceNotFound`, el formulario navegaba a la pantalla del vehículo con `replace` y el mensaje en el estado de la dirección. El historial quedaba `[#/, #/vehiculos/1, #/vehiculos/1]`, y Volver a Mis vehículos, que era Atrás del historial (`goBack`), caía en la primera copia de la misma pantalla. Hacía falta otro toque. Pasa lo mismo con cualquier `replace` hacia la misma pantalla, y al entrar directo a la dirección de una ventana, cerrarla y tocar Volver: `navigate(-1)` sale de Guantera.
- **Decisión**:
  1. **"← Mis vehículos" es un enlace a `#/`** (`<Link to="/">`). Llega en un toque desde cualquier estado del historial, también después de actualizar, de entrar directo o de un mensaje. Atrás del navegador, desde "Mis vehículos", vuelve al vehículo, como en cualquier sitio. Cambia R9 de v3, donde Volver era Atrás del historial.
  2. **Las ventanas se cierran sacando su entrada** (`goBack`, R7), nunca con `replace` hacia la pantalla de abajo, salvo que se haya entrado directo a la ventana.
  3. **Los mensajes fijos de FR-016 dejan de viajar en el estado de la dirección** y pasan a `NoticeContext` (R10). Así `serviceNotFound` cierra la ventana con `goBack` y el mensaje aparece igual.
  - **El test que falla antes de corregir** (CLAUDE.md): editar un service, que el server responda `serviceNotFound`, tocar "← Mis vehículos" una vez y ver "Mis vehículos".
- **Motivo**: FR-018 dice "siempre". Un enlace es lo único que no depende de qué hay en el historial, y además se anuncia como lo que es: un lugar al que se va.
- **Alternativas**:
  - Arreglar solo `serviceNotFound` y seguir con `goBack`: queda el caso de entrar directo a una ventana, cerrarla y tocar Volver.
  - Leer `history.state.idx` de React Router para saber si hay una entrada anterior: es un detalle interno de la biblioteca, y tampoco dice qué pantalla es.
  - Llevar una pila propia del historial: más código para lo mismo que hace el enlace.

## R10. Avisos y mensajes fijos (FR-014, FR-016, RN10, CL10)

- **Decisión**: un contexto nuevo, `NoticeContext` (`client/src/contexts/NoticeContext/`), aparte de `GuanteraContext`, que guarda los datos de la cuenta:
  - **Aviso**: `toast: { key, id } | null` y `showToast(key)`. Cada aviso nuevo reemplaza al anterior y cambia el `id`, que reinicia los 3 s (CL10). Las claves son las seis de FR-014.
  - **Mensaje fijo**: `alert: { key, path } | null`, `showAlert(key, path)` y `clearAlert()`. Se muestra arriba de las tarjetas de la pantalla de `path`, en rojo y con `role="alert"`. Se borra con la próxima acción (las pantallas llaman a `clearAlert()` al empezar cada una, como `clearNotice` en v3) o cuando la dirección pasa a ser otra que `path`, así un mensaje que se deja para la pantalla de abajo sobrevive al cierre de la ventana. Las claves son las tres de FR-016: `vehicleDeletedElsewhere` y `vehicleLimitReached` en `#/`, y `serviceDeletedElsewhere` en la pantalla del vehículo.
  - **Componente `Toast`**, uno solo, en el marco de las pantallas con sesión (`AccountRoute`):
    - región `role="status"` que está siempre, así el lector de pantalla anuncia cada aviso;
    - abajo al centro en el celular y abajo a la derecha desde 640 px, con fondo tinta y texto blanco;
    - aparece con una animación de 150 ms y se va solo a los 3.000 ms (`TOAST_DURATION_MS`);
    - si llega el mismo aviso dos veces seguidas, el texto se vacía y se vuelve a poner, para que se anuncie otra vez.
  - `useArrivalNotice` se borra: solo lo usaban "Mis vehículos" y la pantalla del vehículo. Los mensajes de las pantallas sin sesión ("Tu sesión se cerró…", "Listo. Ya podés entrar…", "Tu cuenta fue eliminada.") siguen viajando en el estado de la dirección hacia Iniciá sesión, que los lee directo desde v2.
- **Motivo**: los avisos tienen que sobrevivir a la navegación (agregar un vehículo lleva a su pantalla, eliminarlo lleva a "Mis vehículos"), y R9 necesita mensajes que no dependan del historial.
- **Alternativas**: guardarlos en `GuanteraProvider` (mezcla la interfaz con los datos, y ya tiene 277 líneas); seguir con el estado de la dirección (es la causa del bug de R9); una biblioteca de avisos (una dependencia para unas 40 líneas).

## R11. Encabezado y marcos de pantalla (FR-002–FR-004, FR-006, RN3, RN4)

- **Decisión**:
  - **`AppHeader`** (nuevo, reemplaza a `SessionBar`) se dibuja en `AccountRoute`, así está en todas las pantallas con sesión y no se va mientras carga (FR-015):
    - a la izquierda, "Guantera" como enlace a `#/`;
    - a la derecha, "Cerrar sesión" (con la lógica de `SessionBar`) y, desde 640 px, el email a su izquierda, cortado con "…" si no entra (`min-width: 0` y `text-overflow: ellipsis`, CL9);
    - 4 rem de alto, fondo azul patente (desde el 2026-12-01) con "Guantera", el email y "Cerrar sesión" en blanco y el anillo de foco blanco; se desplaza con la pantalla;
    - si cerrar sesión falla sin conexión, "No se pudo guardar. Revisá tu conexión e intentá de nuevo." (como en v2) en un `role="alert"` debajo de la barra, sobre una franja blanca, porque el rojo no se lee sobre el azul;
    - mientras se resuelve la sesión al abrir Guantera, muestra solo "Guantera": el email y "Cerrar sesión" aparecen cuando se conocen.
  - **Contenido**: una columna con márgenes de 16 px en el celular y de 24 px desde 640 px, y desde 1.024 px como máximo 60 rem (960 px), centrada.
  - **`AuthCard`** (nuevo) para las seis pantallas sin sesión (FR-006): una tarjeta centrada a lo alto y a lo ancho (grilla sobre `min-height: 100dvh`), de hasta 25 rem (400 px), con "Guantera" (Barlow Semi Condensed 24 px Bold, azul patente, en un `<p>`), el lema, el título de la pantalla en el `<h1>` (Inter 18 px Semibold) y el contenido de v2.
  - **"Mis vehículos"** y la **pantalla del vehículo** siguen el orden de FR-003 y FR-004 ([contracts/ui.md](./contracts/ui.md#pantallas)). "Eliminar cuenta" va al final de "Mis vehículos", separado por una línea.
- **Motivo**: el encabezado es el mismo en todas las pantallas con sesión, así que vive en la ruta que las agrupa. El `<h1>` sigue siendo el título de cada pantalla, como en v1–v3.
- **Alternativas**: un encabezado dentro de cada pantalla (se repite y se desmonta en cada cambio de pantalla, contra FR-015).

## R12. Carga con tarjetas grises (FR-015, RN9, CL23)

- **Decisión**: un componente `SkeletonList` con 3 tarjetas grises con la forma del contenido (`variant` "vehicle" o "service"), dentro de un `role="status"` con "Cargando…" escondido a la vista; los bloques grises llevan `aria-hidden`. Sin brillo ni animación: serían decorativos (RN11).

  | Dónde                                                   | Qué se ve                                                                                                                                                               |
  | ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | Al abrir Guantera con sesión (`AccountRoute` cargando)  | Encabezado con "Guantera" y lo que corresponde a la dirección: "Mis vehículos" con 3 tarjetas de vehículo, o "← Mis vehículos", la patente gris y 3 tarjetas de service |
  | "Mis vehículos" mientras pide la lista                  | Título y 3 tarjetas de vehículo. "Agregar vehículo" aparece al terminar                                                                                                 |
  | Pantalla del vehículo mientras lo pide (`VehicleRoute`) | "← Mis vehículos", la patente si ya se conocía por la lista de "Mis vehículos" (si no, gris, CL23), y 3 tarjetas de service                                             |
  | Pantallas sin sesión que esperan (sesión o enlace)      | La tarjeta con "Guantera", el lema y un bloque gris                                                                                                                     |

- **Motivo**: es lo que piden FR-015 y SC-008, con los datos que ya hay en el estado.
- **Alternativas**: un indicador que gira (la spec pide tarjetas grises); `Suspense` (no hay una biblioteca de datos que lo use).

## R13. Estados vacíos, de error y no encontrado (RN9)

- **Decisión**:
  - **`StateCard`**: tarjeta centrada con el ícono de 32 px, el título en un `<h2>` de 18 px, el texto secundario y, si corresponde, el botón. Los cinco estados de RN9, cada uno con su ícono de R4.
  - **Botones que se ocultan**: con "Sin vehículos", el "Agregar vehículo" de arriba. Con "Sin services", "Agregar service", "Descargar libreta", la búsqueda y el filtro (deja de aplicar FR-012 de v1). Con "Sin resultados", el contador.
  - **No encontrado**: `NotFoundPage` es un `StateCard` dentro del marco con encabezado, con "Ir a Mis vehículos" (enlace con aspecto de botón principal).
  - **No se pudo cargar**: el mismo estado en `AccountRoute`, "Mis vehículos", la pantalla del vehículo y las dos pantallas de enlaces, con Reintentar.
  - **Libreta sin services en el server**: si al descargar, `GET /api/vehicles/:vehicleId` trae el vehículo sin services (se borraron desde otro dispositivo), el Provider reemplaza el vehículo abierto por esa respuesta y la pantalla pasa al estado "Sin services", sin armar el PDF. `DownloadStatus` queda en `idle`, `building` y `error`.
- **Motivo**: un solo componente para los cinco estados, y un solo botón principal por pantalla (RN5).

## R14. Búsqueda y filtro por año (RN13–RN15, FR-010–FR-013, CL1, CL3–CL5, CL13–CL17, CL27)

- **Decisión**:
  - **Dónde**: en el client, sobre los services del vehículo que ya están en el estado. No hay endpoint nuevo.
  - **Helper `filterServiceRecords`** (un objeto, CLAUDE.md):
    - `normalizeSearchText(text)`: `text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()`. Saca las tildes, la diéresis y la tilde de la ñ (CL14). Es ECMAScript, no `Intl`.
    - `toSearchTerms(query)`: normaliza y separa por espacios, sin vacíos. Varios espacios cuentan como uno, y una búsqueda de solo espacios da cero términos (CL1).
    - `matchesTerms(text, terms)`: todos los términos tienen que estar en el texto normalizado, en cualquier orden y como parte de una palabra (CL13).
    - `getRecordYears(records)`: los años con services, del más reciente al más antiguo (RN14).
    - `filterRecords(records, terms, year)`: los que cumplen las dos condiciones, sobre la lista ya ordenada por RN6 de v1 (RN15).
  - **Estado**: `query` y `year` viven en `VehiclePage` con `useState`. `VehicleRoute` monta `VehiclePage` con `key={vehicleId}`, así cada vehículo empieza con la búsqueda y el filtro vacíos. Como las ventanas están anidadas (R7), abrirlas y cerrarlas no los limpia (CL27). Actualizar la pantalla, sí (RN15).
  - **Los textos normalizados** se calculan una vez por lista de services (`useMemo`), no en cada tecla.
  - **CL3**: si el año elegido ya no está entre los años, vuelve a "Todos los años". Se ajusta durante el render, cuando cambian los services.
  - **Contador** (RN15): se ve si hay términos o un año elegido y quedan resultados. `formatFilterCount(shown, total)` da "Mostrando X de Y services" con `groupThousands`, y "Mostrando 1 de 1 service" con Y igual a 1 (CL15). Va en `role="status"`, así el lector de pantalla anuncia la cantidad (WCAG 4.1.3). Sin resultados, el estado "Sin resultados" en su lugar (CL16).
  - **"Limpiar filtros"** vacía la búsqueda, vuelve a "Todos los años" y pone el foco en la búsqueda.
  - **La libreta** sigue pidiendo el vehículo completo con `fetchLatest`, así que no ve los filtros (CA28).
- **Motivo**: con 100 services, normalizar y comparar en cada tecla toma microsegundos (RN17, SC-002), y no hay que esperar a la red. La búsqueda y el filtro no se guardan en ningún lado (Key Entities).
- **Alternativas**:
  - Buscar en el server: un pedido por tecla y un endpoint nuevo para lo mismo.
  - `Intl.Collator`: CLAUDE.md pide no usar `Intl`, y comparar no es buscar una parte de una palabra.
  - Esperar a que se deje de escribir (debounce): la spec pide los resultados mientras se escribe, y no hace falta.

## R15. Último service (RN12, FR-008, CA21, CA22, CL6, CL7, CL17)

- **Decisión**:
  - **Server**: `GET /api/me` suma `lastRecord: { date, km } | null` a cada vehículo, en la **misma** sentencia ([data-model.md](./data-model.md#último-service)). Una subconsulta por vehículo ordena sus services por `date DESC, km DESC, id DESC` y toma el primero; sin services, `null`. Sigue siendo S + 1 por pedido, y los tests que cuentan consultas no cambian de número.
  - **Sin índice nuevo**: cada vehículo tiene a lo sumo unos cientos de services, y la cantidad ya los lee por el índice `(vehicle_id, request_id)` (R7 de v3). La prueba de 1.000 dueños lo mide con 20 vehículos de 100 services (RN17).
  - **Esquema**: `MeSchema` suma `lastRecord` (`Type.Union([Type.Object({ date, km }), Type.Null()])`). Sin eso, la serialización de Fastify lo descartaría.
  - **"Mis vehículos"** lo toma de `lastRecord`. La **pantalla del vehículo** lo calcula con el primero de `sortServiceRecordsForList(vehicle.records)`, que usa el mismo desempate: así cambia apenas se agrega, se edita o se elimina un service (CA22, CL6), y no lo tocan los filtros (CL17).
  - **Helpers**: `formatRecordCount(count)` ("5 services", "1 service", "Sin services", con punto de miles; reemplaza a `formatVehicleItem`) y `formatLastRecord(record)` ("Último: 15/03/2026 · 45.000 km").
- **Motivo**: es el dato que ya existe (principio 5), en el pedido que "Mis vehículos" ya hace.
- **Alternativas**:
  - Mandar todos los services en `GET /api/me` para calcularlo en el client: R6 de v3 lo descartó por peso.
  - Columnas `last_service_*` en `vehicles`: un dato derivado más para mantener en cada cambio, con dos dispositivos a la vez.
  - Una segunda sentencia: también es una cantidad fija, pero una sola es más simple.

## R16. Movimiento (RN11)

- **Decisión**: `--duration` de 150 ms para las transiciones de color y borde (botones y tarjetas al pasar el mouse) y para los `@keyframes` de aparición de ventanas, confirmaciones y avisos. Con `prefers-reduced-motion: reduce`, `--duration` pasa a 0 ms y no hay transiciones (CA8). Nada se anima al cerrarse ni al cargar.
- **Motivo**: RN11 pone un máximo de 200 ms y prohíbe animaciones decorativas. Una sola variable deja todo el movimiento en un lugar.

## R17. Textos (FR-019)

- **Decisión**: los textos nuevos y los que cambian se copian tal cual de la spec a `client/src/constants/texts.ts`. La lista de claves que se agregan, cambian y se sacan está en [contracts/ui.md](./contracts/ui.md#textos). "←" se dibuja aparte, con `aria-hidden`, así el lector de pantalla dice "Mis vehículos" y el nombre visible contiene el accesible (WCAG 2.5.3). Los emails del server no cambian.
- **Motivo**: CLAUDE.md: los textos van tal cual de la spec, y el test de textos los compara.

## R18. Accesibilidad (FR-019, SC-005–SC-007)

- **Decisión**: se mantienen los criterios de v1–v3, y se suman:
  - el anillo de foco de R4, también en las tarjetas de vehículo, la búsqueda y el filtro;
  - ventanas y confirmaciones como `<dialog>` modales, con título, foco inicial y foco devuelto (R7, R8);
  - avisos y contador en `role="status"`, mensajes fijos y errores en `role="alert"`, y "Cargando…" en las tarjetas grises;
  - búsqueda y filtro con nombre accesible sin etiqueta visible (RN6);
  - contraste calculado en R1, y comprobado con un verificador sobre la app (SC-005), porque jest-axe no puede medir colores en jsdom.

  La tabla de criterios está en [contracts/ui.md](./contracts/ui.md#accesibilidad).

## R19. Rendimiento (RN17, SC-002, SC-003, SC-009)

- **Decisión**:
  - **"Mis vehículos"**: `GET /api/me` sigue siendo una sentencia (R15). Las tipografías no frenan la primera pantalla (R2), y el bundle inicial suma solo el CSS y unos pocos íconos.
  - **Búsqueda y filtro**: en memoria (R14).
  - **Libreta**: pdf-lib, fontkit y las TTF siguen fuera del bundle inicial, en el chunk que se precarga en la pantalla del vehículo (R3).
  - **Control**: el build anota el peso con gzip del chunk inicial y del de la libreta, y el de la libreta tiene que seguir fuera del inicial (como T073 de v3). Los tiempos se miden en el celular de referencia y con la prueba de 1.000 dueños ([quickstart.md](./quickstart.md)).

## R20. Pruebas

- **Client** (Jest + Testing Library + jest-axe, como en v3):
  - **Huecos de jsdom**: `jest.setup.ts` suma un `matchMedia` que se puede cambiar en cada test (para `DateField`); `showModal` y `close` ya están. Un transform de Jest convierte las `.ttf?inline` en el `data:` URL del archivo real, así los tests de la libreta incluyen las tipografías de verdad.
  - **Helpers**: `filterServiceRecords` (los ejemplos de RN13, CL1, CL13, CL14, ñ, ü y años), `formatRecordCount`, `formatLastRecord`, `formatFilterCount` y `formatDeleteVehicleText`, con 0, 1, 5 y 1.000.
  - **Componentes**: cada `variant` de `Action`, `DateField` en sus dos formas (ISO a DD/MM/AAAA, sin `min` ni `max`, vacío), `Window` (foco inicial, Escape, fondo, foco devuelto), `ConfirmDialog` con `useConfirmHistory` (Atrás, Cancelar, Escape, confirmar), `Toast` (3 s, reemplazo, repetido), `StateCard`, `SkeletonList`, `AppHeader`, `AuthCard`, `TextField` con adornos y error, `WorkDoneField`.
  - **Pantallas**: el orden de FR-003 y FR-004, los estados de RN9, la búsqueda y el filtro (contador, sin resultados, CL3, CL4, CL5, CL27), el último service, las ventanas por dirección, los avisos de FR-014 y los mensajes de FR-016. **El bug de T076** (R9) con su test, que falla antes de corregirlo.
  - **Libreta**: tipografías incluidas (el PDF las nombra como Inter y BarlowSemiCondensed), colores, chapa, cobertura de glifos y el peor caso de "Qué se hizo" con las medidas de Inter (R3).
  - jest-axe en las pantallas, las ventanas y los estados.
- **Server** (Jest contra PostgreSQL real): `GET /api/me` con `lastRecord` en `null`, con un service, con dos del mismo día (gana el de más km, CL7) y con el mismo día y km (gana el de mayor `id`). Las consultas por pedido siguen iguales con 0, 1 y 20 vehículos de 100 services.
- **Carga**: el script de k6 suma un chequeo: cada vehículo de `GET /api/me` trae `lastRecord`, y con services tiene `date` y `km`.
- **Manual**: [quickstart.md](./quickstart.md).

## R21. Lo que viene de v3

- **Decisión**: las verificaciones manuales T077–T089 de [tasks.md de v3](../003-varios-vehiculos/tasks.md) (con las de v2 y v1 que incluyen) se hacen sobre v4, con la guía de [quickstart.md](./quickstart.md#verificaciones-que-vienen-de-003). La prueba de carga (T082 de v3) mide "Mis vehículos" con el último service (RN17). T069 (`nplus1 scan` no ve las rutas con `prefix: "/api"`) sigue como estaba: el N+1 lo controlan ESLint y los tests que cuentan consultas. El bug de T076 se corrige con R9.
- **Motivo**: es lo que pide Assumptions de la spec. Probar sobre v4 evita repetir pantallas que cambian de aspecto.
