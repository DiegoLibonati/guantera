# Contrato: libreta en PDF

**Implementa**: FR-011, FR-012, FR-015 · RN6, RN7 · CA6, CA13–CA16, CA21 · CL10, CL20 · SC-002, SC-006, SC-007 · **Decisiones**: [research R6, R7, R14 y R15](../research.md#r6-biblioteca-para-armar-la-libreta-pdf)

**Modificado por 004** (RN16, FR-017 y SC-009 de [004](../../004-diseno-busqueda/spec.md); [research R3 de 004](../../004-diseno-busqueda/research.md#r3-libreta-con-inter-y-barlow-semi-condensed-incluidas-rn16-fr-017-sc-009)): Inter y Barlow Semi Condensed incluidas en el PDF, títulos en azul patente, la patente de la portada como chapa con su franja azul, y sin services no hay botón. El contenido, el tamaño, el nombre del archivo y los metadatos no cambian. Los valores de abajo ya son los de 004.

**Modificado por 009** (RN6 y FR-006 de [009](../../009-kilometraje-actual/spec.md); [research R12 de 009](../../009-kilometraje-actual/research.md#r12-portada-de-la-libreta-rn6-fr-006-ca14-ca15)): si el vehículo tiene kilometraje actual, la portada suma "Kilometraje actual: 52.300 km, al 08/12/2026" debajo de la patente, y "Descargada el" y la cantidad de services bajan un renglón. Sin kilometraje, la portada es igual a la de v8. Las hojas de los services, la cantidad de hojas, el tamaño, el nombre del archivo y los metadatos no cambian. Los valores de abajo ya son los de 009.

## Cómo se arma

1. Al tocar Descargar libreta, el botón pasa a "Preparando libreta…" y se pide el vehículo con `GET /api/vehicles/:vehicleId` (desde v3), que trae los services y, desde 009, el kilometraje actual guardado en la cuenta (RN6 de 009). Sin services, el botón no aparece (RN9 de 004). Si la respuesta viene sin services porque se borraron desde otro dispositivo, la pantalla pasa al estado "Sin services" y no se arma nada.
2. `buildLogbookContent(data, today)` arma el contenido en texto: es puro y se prueba con textos exactos.
3. `LogbookPdfService.renderLogbookPdf(content)` lo dibuja con pdf-lib y devuelve `Uint8Array`.
4. `DownloadService.downloadFile(bytes, content.fileName, "application/pdf")` lo descarga (research R14).

Todo pasa en el dispositivo y Guantera no guarda la libreta.

## Archivo

| Propiedad | Valor                                                                                                                                                                                                                                                                                      |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Nombre    | `guantera-${patente sin espacios}.pdf`. Ejemplos: `guantera-AB123CD.pdf`, `guantera-123ABC.pdf` (CA15, CA17)                                                                                                                                                                               |
| Tipo      | `application/pdf`                                                                                                                                                                                                                                                                          |
| Hojas     | Cantidad de services + 1 (SC-006, CL10)                                                                                                                                                                                                                                                    |
| Metadatos | Ninguno: `PDFDocument.create({ updateMetadata: false })`, sin título, autor, productor, creador ni fechas (RN7: ningún otro dato)                                                                                                                                                          |
| Fuentes   | Inter Regular, SemiBold y Bold, recortadas a WinAnsi, y Barlow Semi Condensed Bold, recortada a lo que lleva una patente y "Guantera", incluidas en el PDF (`@pdf-lib/fontkit`, `embedFont(ttf, { subset: false })` con las TTF ya recortadas). En v1–v3: Helvetica estándar sin incrustar |
| Color     | Azul patente #0B3A8E para "Guantera", "Libreta de services", cada "Service N.º X" y la franja de la chapa; tinta #111418 para el resto y el borde de la chapa. Hojas blancas, sin imágenes ni fondos. En v1–v3: solo texto negro                                                           |

## Geometría (valores de referencia)

Si se ajusta algún valor, los tests de casos adversos de R15 tienen que seguir pasando.

| Elemento                      | Valor                                                        |
| ----------------------------- | ------------------------------------------------------------ |
| Hoja                          | A5 vertical, 419,53 × 595,28 pt (`PageSizes.A5`)             |
| Márgenes laterales            | 40 pt, así que el ancho útil es de 339,53 pt                 |
| Margen superior               | 48 pt, así que el contenido arranca en y = 547,28            |
| Límite inferior del contenido | y = 56 pt                                                    |
| Pie                           | Inter Regular 9 pt, centrado, con la línea base en y = 28 pt |

## Portada (hoja 1, CA14)

Todo va centrado en horizontal, en este orden:

| Texto                        | Fuente                                            | Ejemplo                                       |
| ---------------------------- | ------------------------------------------------- | --------------------------------------------- |
| `Guantera`                   | Barlow Semi Condensed Bold 28, azul patente       | Guantera                                      |
| `Libreta de services`        | Inter SemiBold 16, azul patente                   | Libreta de services                           |
| Patente en el formato de RN1 | Barlow Semi Condensed Bold 24, dentro de la chapa | AB 123 CD                                     |
| `coverMileage(km, fecha)`, solo si hay kilometraje actual (desde 009) | Inter Regular 12 | Kilometraje actual: 52.300 km, al 08/12/2026 |
| `downloadedOn(hoy)`          | Inter Regular 12                                  | Descargada el 28/11/2026                      |
| `recordCount(n)`             | Inter Regular 12                                  | 3 services registrados / 1 service registrado |
| Pie                          | Inter Regular 9                                   | Página 1 de 4                                 |

"Hoy" es la fecha local del dispositivo al tocar Descargar libreta.

**Renglones de texto debajo de la chapa** (desde 009): la patente tiene la línea base en y = 320. Las líneas de Inter Regular 12 arrancan en y = 280 y bajan de a 20 pt, en el orden de la tabla. Con kilometraje: 280, 260 y 240. Sin kilometraje: "Descargada el" en 280 y la cantidad en 260, como hasta v8. El texto más largo, "Kilometraje actual: 2.000.000 km, al 31/12/2026", entra en el ancho útil, y lo comprueba un test con `widthOfTextAtSize`. El kilometraje y su fecha son los que trajo `GET /api/vehicles/:vehicleId`, con los formatos `45.000 km` y `DD/MM/AAAA`.

**Chapa** (RN16 de 004): rectángulo sin relleno alrededor de la patente, con borde de tinta de 1,5 pt (2 px a 96 ppp) y esquinas de 3 pt, a 6 pt del texto arriba y abajo y a 10 pt a los costados. La altura del texto es la de las mayúsculas de Barlow Semi Condensed (700 de 1.000 unidades). Arriba, por dentro, lleva una franja azul patente de 3 pt, como la patente Mercosur: la chapa crece esos 3 pt hacia arriba y la patente no se mueve. Va centrado como la patente, y no cambia la posición de las otras líneas.

## Hoja de cada service

Hay una por service, en el orden de la libreta: el más antiguo primero (RN6). La numeración se calcula en cada descarga (CL9).

| Orden | Contenido                       | Fuente                                                                    | Disposición                         |
| ----- | ------------------------------- | ------------------------------------------------------------------------- | ----------------------------------- |
| 1     | `Service N.º ${n}`              | Inter SemiBold 18, azul patente                                           | Renglón propio                      |
| 2     | `Fecha` · `15/03/2026`          | Título en Inter Bold 10 en x = 40; valor en Inter Regular 12 en x = 130   | Mismo renglón, 24 pt de alto        |
| 3     | `Kilometraje` · `45.000 km`     | Igual que Fecha                                                           | Igual que Fecha                     |
| 4     | `Qué se hizo`                   | Inter Bold 10                                                             | Renglón propio, con el texto debajo |
| 5     | Texto completo de "Qué se hizo" | Inter Regular, de 11 pt hacia abajo, con interlineado de 1,25 × el tamaño | Ancho útil completo                 |
| 6     | `Costo` · `$ 85.000,00` o `—`   | Igual que Fecha                                                           | Justo debajo del texto              |
| —     | `Página ${p} de ${total}`       | Inter Regular 9                                                           | Pie                                 |

## Cómo entra "Qué se hizo" en su hoja (RN7, CL20)

1. El espacio para el texto es el que queda entre "Qué se hizo" y el renglón de Costo, dentro del límite inferior del contenido.
2. El texto se separa por `\n` en renglones lógicos. Un renglón lógico vacío ocupa un renglón en blanco.
3. Cada renglón lógico se corta por palabras: se agregan palabras mientras el ancho medido con `font.widthOfTextAtSize` entre en el ancho útil. Una palabra más ancha que el renglón se corta por caracteres.
4. Se prueba con 11 pt y, mientras no entre, se baja de a 0,5 pt.
5. Con esta geometría, cualquier texto válido según RN4 entra con 7 pt o más. Los tests usan los textos adversos de research R15 y comprueban que el tamaño final sea de 7 pt o más y que haya una sola hoja por service.
6. Desde 004, con Inter: los textos adversos se arman con el carácter de WinAnsi más ancho en Inter Regular, que busca el mismo test. Si con 7 pt no entran, se baja el mínimo (`LOGBOOK_WORK_DONE_MIN_SIZE`) de a 0,5 pt hasta que entren, y se anota acá el valor nuevo ([research R3 de 004](../../004-diseno-busqueda/research.md#r3-libreta-con-inter-y-barlow-semi-condensed-incluidas-rn16-fr-017-sc-009)). Comprobado al implementar 004: el carácter más ancho de Inter Regular es "‰" (U+2030), y los textos adversos armados con él entran con 7 pt o más, así que `LOGBOOK_WORK_DONE_MIN_SIZE` sigue en 7 pt.

## Ejemplo (CA13): los tres services de RN6, con hoy = 28/11/2026

| Hoja | Contenido                                                                                                          |
| ---- | ------------------------------------------------------------------------------------------------------------------ |
| 1    | Guantera · Libreta de services · AB 123 CD · Descargada el 28/11/2026 · 3 services registrados · Página 1 de 4     |
| 2    | Service N.º 1 · Fecha 10/01/2026 · Kilometraje 30.000 km · Qué se hizo (texto) · Costo (monto o —) · Página 2 de 4 |
| 3    | Service N.º 2 · Fecha 15/03/2026 · Kilometraje 45.000 km · … · Página 3 de 4                                       |
| 4    | Service N.º 3 · Fecha 15/03/2026 · Kilometraje 45.200 km · … · Página 4 de 4                                       |

## Garantías

- **Mismo contenido en todos lados (CA21)**: los mismos datos y la misma fecha dan el mismo contenido en cualquier dispositivo. Los formatos son propios, no dependen de `Intl` (research R8), y el PDF no tiene metadatos que cambien. Desde 004, también las mismas tipografías, porque van incluidas (CA36 de 004).
- **Nada sale del dispositivo (FR-015)**: la libreta se arma sin ningún pedido de red, aparte del `GET` del vehículo (desde v3). Las tipografías vienen en el mismo chunk que pdf-lib, importadas con `?inline` (004).
- **Tiempo**: una libreta de 100 services se descarga en menos de 3 s en el celular de referencia, con las tipografías incluidas (SC-003 de v2 y SC-009 de 004; en v1 eran 10 s, SC-002). Se mide según el [quickstart de 004](../../004-diseno-busqueda/quickstart.md).
