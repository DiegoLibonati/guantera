# Contrato: libreta en PDF

**Implementa**: FR-011, FR-012, FR-015 · RN6, RN7 · CA6, CA13–CA16, CA21 · CL10, CL20 · SC-002, SC-006, SC-007 · **Decisiones**: [research R6, R7, R14 y R15](../research.md#r6-biblioteca-para-armar-la-libreta-pdf)

## Cómo se arma

1. Al tocar Descargar libreta se lee lo último guardado con `StorageService.readStoredData()`. Si no hay services, aparece `emptyList` en `role="status"` y no se arma nada (FR-012, CA16).
2. `buildLogbookContent(data, today)` arma el contenido en texto: es puro y se prueba con textos exactos.
3. `LogbookPdfService.renderLogbookPdf(content)` lo dibuja con pdf-lib y devuelve `Uint8Array`.
4. `DownloadService.downloadFile(bytes, content.fileName, "application/pdf")` lo descarga (research R14).

Todo pasa en el dispositivo y Guantera no guarda la libreta.

## Archivo

| Propiedad | Valor                                                                                                                             |
| --------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Nombre    | `guantera-${patente sin espacios}.pdf`. Ejemplos: `guantera-AB123CD.pdf`, `guantera-123ABC.pdf` (CA15, CA17)                      |
| Tipo      | `application/pdf`                                                                                                                 |
| Hojas     | Cantidad de services + 1 (SC-006, CL10)                                                                                           |
| Metadatos | Ninguno: `PDFDocument.create({ updateMetadata: false })`, sin título, autor, productor, creador ni fechas (RN7: ningún otro dato) |
| Fuentes   | Helvetica y Helvetica-Bold, estándar y sin incrustar, con codificación WinAnsi                                                    |
| Color     | Solo texto negro, sin imágenes, líneas ni fondos                                                                                  |

## Geometría (valores de referencia)

Si se ajusta algún valor, los tests de casos adversos de R15 tienen que seguir pasando.

| Elemento                      | Valor                                                    |
| ----------------------------- | -------------------------------------------------------- |
| Hoja                          | A5 vertical, 419,53 × 595,28 pt (`PageSizes.A5`)         |
| Márgenes laterales            | 40 pt, así que el ancho útil es de 339,53 pt             |
| Margen superior               | 48 pt, así que el contenido arranca en y = 547,28        |
| Límite inferior del contenido | y = 56 pt                                                |
| Pie                           | Helvetica 9 pt, centrado, con la línea base en y = 28 pt |

## Portada (hoja 1, CA14)

Todo va centrado en horizontal, en este orden:

| Texto                        | Fuente            | Ejemplo                                       |
| ---------------------------- | ----------------- | --------------------------------------------- |
| `Guantera`                   | Helvetica-Bold 28 | Guantera                                      |
| `Libreta de services`        | Helvetica 16      | Libreta de services                           |
| Patente en el formato de RN1 | Helvetica-Bold 24 | AB 123 CD                                     |
| `downloadedOn(hoy)`          | Helvetica 12      | Descargada el 28/11/2026                      |
| `recordCount(n)`             | Helvetica 12      | 3 services registrados / 1 service registrado |
| Pie                          | Helvetica 9       | Página 1 de 4                                 |

"Hoy" es la fecha local del dispositivo al tocar Descargar libreta.

## Hoja de cada service

Hay una por service, en el orden de la libreta: el más antiguo primero (RN6). La numeración se calcula en cada descarga (CL9).

| Orden | Contenido                       | Fuente                                                                  | Disposición                         |
| ----- | ------------------------------- | ----------------------------------------------------------------------- | ----------------------------------- |
| 1     | `Service N.º ${n}`              | Helvetica-Bold 18                                                       | Renglón propio                      |
| 2     | `Fecha` · `15/03/2026`          | Título en Helvetica-Bold 10 en x = 40; valor en Helvetica 12 en x = 130 | Mismo renglón, 24 pt de alto        |
| 3     | `Kilometraje` · `45.000 km`     | Igual que Fecha                                                         | Igual que Fecha                     |
| 4     | `Qué se hizo`                   | Helvetica-Bold 10                                                       | Renglón propio, con el texto debajo |
| 5     | Texto completo de "Qué se hizo" | Helvetica, de 11 pt hacia abajo, con interlineado de 1,25 × el tamaño   | Ancho útil completo                 |
| 6     | `Costo` · `$ 85.000,00` o `—`   | Igual que Fecha                                                         | Justo debajo del texto              |
| —     | `Página ${p} de ${total}`       | Helvetica 9                                                             | Pie                                 |

## Cómo entra "Qué se hizo" en su hoja (RN7, CL20)

1. El espacio para el texto es el que queda entre "Qué se hizo" y el renglón de Costo, dentro del límite inferior del contenido.
2. El texto se separa por `\n` en renglones lógicos. Un renglón lógico vacío ocupa un renglón en blanco.
3. Cada renglón lógico se corta por palabras: se agregan palabras mientras el ancho medido con `font.widthOfTextAtSize` entre en el ancho útil. Una palabra más ancha que el renglón se corta por caracteres.
4. Se prueba con 11 pt y, mientras no entre, se baja de a 0,5 pt.
5. Con esta geometría, cualquier texto válido según RN4 entra con 7 pt o más. Los tests usan los textos adversos de research R15 y comprueban que el tamaño final sea de 7 pt o más y que haya una sola hoja por service.

## Ejemplo (CA13): los tres services de RN6, con hoy = 28/11/2026

| Hoja | Contenido                                                                                                          |
| ---- | ------------------------------------------------------------------------------------------------------------------ |
| 1    | Guantera · Libreta de services · AB 123 CD · Descargada el 28/11/2026 · 3 services registrados · Página 1 de 4     |
| 2    | Service N.º 1 · Fecha 10/01/2026 · Kilometraje 30.000 km · Qué se hizo (texto) · Costo (monto o —) · Página 2 de 4 |
| 3    | Service N.º 2 · Fecha 15/03/2026 · Kilometraje 45.000 km · … · Página 3 de 4                                       |
| 4    | Service N.º 3 · Fecha 15/03/2026 · Kilometraje 45.200 km · … · Página 4 de 4                                       |

## Garantías

- **Mismo contenido en todos lados (CA21)**: los mismos datos y la misma fecha dan el mismo contenido en cualquier dispositivo. Los formatos son propios, no dependen de `Intl` (research R8), y el PDF no tiene metadatos que cambien.
- **Nada sale del dispositivo (FR-015)**: la libreta se arma sin ningún pedido de red.
- **Tiempo (SC-002)**: una libreta de 100 services se descarga en menos de 10 s en el celular de referencia. Se mide según [quickstart.md](../quickstart.md), V11.
