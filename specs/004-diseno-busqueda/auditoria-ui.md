# Auditoría de espaciados, tipografía y botones: Guantera v4

**Fecha**: 2026-12-01 · **Spec**: [spec.md](./spec.md) (reabierta) · **Estado**: aplicada el 2026-12-01 con la autorización del dueño, en la Fase 17 de [tasks.md](./tasks.md), primero en la spec (RN2 a RN6). Diferencias con este análisis: la medida de renglón quedó en 32em (unos 70 caracteres de Inter), y no se sumó un tercer corte para los márgenes de 32 px en tablets grandes.

Medido en Chrome de escritorio con la app en marcos de 375 px (celular), 820 px (tablet), 1.280 px y 1.440 px (computadora). Se midieron "Mis vehículos", la pantalla de un vehículo con 13 services y la de uno sin services, las ventanas "Agregar service" y "Eliminar tu cuenta", la confirmación para eliminar un vehículo, "Iniciá sesión" y "Creá tu cuenta". Los cortes de Guantera están en 640 px y 1.024 px, así que la tablet del pedido (768 a 1.024 px) cae dentro del tramo de 640 a 1.023 px. Ese corte coincide con el de Material Design 3, que pasa de "compacto" a "mediano" en 600 dp.

## Diagnóstico

La base está sana:

- Todas las distancias salen de la escala 4/8 (4, 8, 16, 24, 32 y 48 px).
- El texto base es de 16 px con interlineado 1,5, y ningún texto baja de 14 px.
- Todos los controles miden al menos 44 px de alto.
- Las pantallas hermanas usan la misma cadencia.

Los problemas son de proporción, no de valores sueltos:

1. Dos botones del celular se parten en dos renglones.
2. La escala de títulos no crece con la pantalla, y en las pantallas sin sesión la jerarquía está invertida.
3. En la computadora, el encabezado no se alinea con la columna de contenido.
4. El área táctil de 44 px queda por debajo de los 48 dp de Material, y el celular de referencia de Guantera es Android.

## Cómo se aplicó el benchmark

- **Se adopta tal cual**: la grilla de 4/8 px, el texto base de 16 px con interlineado 1,5, los textos auxiliares de 12 px o más, los márgenes de 16 a 20 px en celular y de 24 a 32 px en tablet, el área táctil de 44 a 48 px y el texto de los botones de 14 a 16 px en una sola línea.
- **Se adapta**: los títulos de 48 a 64 px en computadora, las separaciones de 80 a 120 px entre secciones y el contenedor de 1.200 a 1.440 px.
  - Son valores de portadas y páginas de marketing: en Material Design 3 corresponden a la escala "Display".
  - Guantera es una herramienta de formularios y listas. Material ubica el título de una pantalla en la escala "Headline" (24 a 32 px) y Apple en "Large Title" y "Title 1" (34 y 28 pt).
  - Además, la spec pide que la patente sea lo más grande de la pantalla del vehículo (CA7). Con títulos de 48 a 64 px la chapa deja de ser protagonista y la lista queda debajo del primer pantallazo. Por eso se usan los rangos oficiales para aplicaciones.

## Hallazgos por sección

Ordenados por prioridad: P1 se nota o rompe una regla; P2 es proporción; P3 es refinamiento.

### 1. "Agregar service" y "Descargar libreta" en el celular (P1)

- **Elemento**: los dos botones de la pantalla del vehículo, uno al lado del otro.
- **Valor actual vs. estándar**:
  - A 375 px cada uno mide 160 px de ancho: la mitad de los 328 px útiles, menos 8 px de separación.
  - Para que entre el texto, su relleno lateral baja de 16 a 8 px. Aun así el texto se parte en dos renglones y el botón pasa de 44 a 58 px de alto. A 320 px es peor.
  - Rompe la regla de una sola línea y la proporción de relleno: Material pide 24 dp a los costados, o 16 del lado del ícono.
  - También es asimétrico con el resto de los botones de la app, que tienen 16 px.
- **Corrección conceptual**:
  - En celular, los dos a todo el ancho, uno debajo del otro, con el principal arriba, como ya hacen las ventanas. Cada uno en una línea y con su relleno normal.
  - Desde tablet, como hoy: uno al lado del otro, con el ancho de su texto.
  - Cambia una decisión del dueño anotada en contracts/ui.md ("en el celular, la mitad del ancho cada uno").

### 2. Altura táctil de botones, campos y enlaces (P1)

- **Elemento**: todos los botones, campos, el filtro de año y los enlaces de texto.
- **Valor actual vs. estándar**:
  - Miden 44 px de alto en los tres tamaños.
  - Los botones de texto no tienen relleno lateral, así que su área táctil mide lo que mide la palabra: "Editar" ocupa 47 × 44 px.
  - Cumplen las Human Interface Guidelines (44 × 44 pt) y WCAG 2.5.5 (nivel AAA, 44 px).
  - No cumplen Material Design 3, que pide 48 × 48 dp. Es la guía que importa para el celular de referencia (Galaxy A14 o Moto G23, Android).
- **Corrección conceptual**:
  - Con pantalla táctil, 48 px de alto para botones, campos, filtro y enlaces de texto. El texto sigue en 16 px.
  - Para llegar a 48 px dentro de la grilla de 4: el renglón del botón pasa a 24 px de interlineado, con 12 px arriba y 12 abajo.
  - Con mouse, 44 px (el pedido acepta de 40 a 48 en computadora).
  - Conviene decidirlo por el tipo de puntero y no por el ancho, como ya hace el campo Fecha (una notebook táctil necesita 48).
  - Los botones de texto conservan su aspecto, pero su área táctil se extiende de forma invisible hasta 48 × 48 px.

### 3. Relleno lateral de los botones con fondo (P2)

- **Elemento**: botones principal, secundario y de peligro.
- **Valor actual vs. estándar**:
  - 16 px a los costados y 8 arriba y abajo en todos los tamaños, también con ícono a la izquierda.
  - Material pide 24 dp sin ícono, y con ícono 16 del lado del ícono y 24 del otro.
  - El pedido: de 16 a 24 en celular y de 24 a 32 en computadora.
- **Corrección conceptual**:
  - Celular: 16 px del lado del ícono y 20 del otro, o 20 a cada lado sin ícono.
  - Tablet y computadora: 24 px, o 16 del lado del ícono.
  - Se mantienen los 8 px entre ícono y texto.

### 4. Botón principal de las pantallas sin sesión (P2)

- **Elemento**: "Entrar", "Crear cuenta", "Enviar enlace" y "Guardar contraseña".
- **Valor actual vs. estándar**:
  - En celular, la acción de las ventanas y confirmaciones ocupa todo el ancho (343 y 311 px).
  - En cambio, "Entrar" mide 81 px y "Crear cuenta" 134 px, alineados a la izquierda.
  - Es el mismo componente con dos comportamientos. Material y Apple piden un patrón constante: en pantallas compactas, la acción principal de un formulario va a todo el ancho.
- **Corrección conceptual**: en celular, a todo el ancho también en las pantallas sin sesión. Desde tablet, con el ancho de su texto, como hoy.

### 5. Título de pantalla (H1) (P2)

- **Elemento**: "Mis vehículos" y la chapa que hace de título en la pantalla del vehículo.
- **Valor actual vs. estándar**:
  - "Mis vehículos" mide 24 px con interlineado de 30 px (1,25) en 375, 820, 1.280 y 1.440 px.
  - La chapa del vehículo también mide 24 px, en Barlow condensada, que a igual tamaño se ve más chica que Inter.
  - El pedido: de 28 a 36 en celular. Apple: "Title 1" de 28 pt. Material: "Headline Medium" de 28 y "Large" de 32.
  - En computadora, un título de 24 px sobre una columna de 960 px queda débil.
- **Corrección conceptual**:
  - Título: 28 px en celular, 28 a 32 en tablet y 32 en computadora, con interlineado de 1,2 a 1,25.
  - La chapa grande crece un paso por encima del título para seguir siendo lo más grande de la pantalla (CA7): 28 px en celular, 32 en tablet y 36 en computadora.
  - No 48 a 64 px: es la escala de portadas.

### 6. Títulos de ventanas, confirmaciones y estados (H2) (P2)

- **Elemento**: "Agregar service", "¿Eliminar AC 456 EF?", "Todavía no cargaste ningún service." y "No se pudo cargar.".
- **Valor actual vs. estándar**:
  - 18 px con interlineado de 22,5 px en todos los tamaños.
  - Es el mismo tamaño que la chapa de las tarjetas (18) y apenas 2 px más que el texto (16): la jerarquía se apoya solo en el peso.
  - El pedido: de 22 a 28 en celular. Material usa 24 ("Headline Small") para el título de un diálogo. Apple: "Title 3" de 20 pt y "Title 2" de 22.
- **Corrección conceptual**: 20 px en celular y 22 en tablet y computadora, con interlineado de 1,25. Los títulos de los estados pueden quedar en 20 px en todos los tamaños.

### 7. Jerarquía invertida en las pantallas sin sesión (P1)

- **Elemento**: la tarjeta de "Iniciá sesión", "Creá tu cuenta" y las otras pantallas sin sesión.
- **Valor actual vs. estándar**:
  - "Guantera" mide 24 px en Barlow Bold, y el título de la pantalla (el H1) mide 18 px.
  - La marca pesa más que el título. Lo que el lector de pantalla anuncia como título es lo más chico de la tarjeta.
  - Rompe el principio de jerarquía tipográfica de las dos guías: una sola idea dominante por pantalla, y es su título.
- **Corrección conceptual**:
  - El H1 de la tarjeta pasa a 22 px en celular y 24 en tablet y computadora.
  - "Guantera" baja a 20 px: sigue identificando sin competir.
  - Cadencia interna:
    - la marca y el lema como un solo bloque, con 4 a 8 px entre ellos (hoy se logra con un margen negativo, conviene agruparlos);
    - 24 px hasta el título;
    - 16 px hasta el formulario;
    - 16 px hasta los enlaces.

### 8. Títulos de las tarjetas y medida de línea (P3)

- **Elemento**: la chapa de las tarjetas de vehículo, la fecha de las tarjetas de service y el texto de "Qué se hizo".
- **Valor actual vs. estándar**:
  - La chapa de las tarjetas mide 18 px: cumple el rango de H3 del pedido (18 a 20).
  - La fecha mide 16 px en seminegrita: funciona como título de la tarjeta, pero mide lo mismo que el texto.
  - En computadora, la tarjeta de service ocupa los 960 px de la columna, así que "Qué se hizo" llega a unos 100 caracteres por renglón. WCAG 1.4.8 (AAA) pide 80 como máximo, y la práctica tipográfica, de 45 a 75.
- **Corrección conceptual**:
  - Chapa de las tarjetas: 18 px en celular y tablet, 20 en computadora.
  - Fecha: 16 px en celular y 18 en computadora.
  - En computadora, limitar el texto largo a unos 70 caracteres por renglón dentro de la tarjeta, o pasar a dos columnas de tarjetas desde 1.024 px.

### 9. Márgenes de pantalla y encabezado (P2)

- **Elemento**: márgenes laterales, columna de contenido y encabezado.
- **Valor actual vs. estándar**:
  - El contenido va a 16 px del borde en celular y a 24 en tablet: cumple Material (16 y 24 dp), Apple (16 a 20 pt) y el pedido.
  - En computadora es una columna centrada de 960 px: deja 160 px de margen a 1.280 y 240 a 1.440, y cumple el "contenedor centrado" del pedido.
  - El encabezado ocupa todo el ancho con 16 o 24 px de relleno. En computadora, "Guantera" queda a 24 px del borde mientras el título arranca a 160 o 240 px: las dos líneas verticales no coinciden.
- **Corrección conceptual**:
  - Los márgenes se mantienen; en tablet pueden pasar a 32 px desde 840 px de ancho.
  - En computadora, la franja azul del encabezado sigue a todo el ancho, pero su contenido se alinea con la columna: "Guantera" sobre el borde izquierdo del título y "Cerrar sesión" sobre el borde derecho del contenido.
  - El ancho máximo se queda en unos 960 px. El contenedor de 1.200 a 1.440 px del pedido sirve para grillas de portada, y acá alargaría todavía más los renglones de texto (ver 8).

### 10. Ritmo vertical entre secciones (P3)

- **Elemento**: la distancia del encabezado al título, entre bloques (título, botones, filtros, lista) y alrededor del pie ("Eliminar cuenta", "Corregir patente", "Eliminar vehículo").
- **Valor actual vs. estándar**:
  - 32 px del encabezado al título, 24 entre bloques y 32 antes y después de la línea del pie, en todos los tamaños.
  - Es constante entre pantallas hermanas, como pide el pedido, pero no crece con la pantalla.
  - Los 48 a 120 px del pedido son de portadas. Material usa 24 dp entre grupos y paneles.
- **Corrección conceptual**:
  - Celular: 24 px del encabezado al título (hoy 32, que en un celular aleja el título de su barra) y 24 entre bloques.
  - Tablet: 32 y 24.
  - Computadora: 40 y 32.
  - El pie: 32 px a cada lado de la línea en celular y tablet, 48 en computadora.
  - No separar más: el filtro tiene que quedar pegado a la lista que filtra.

### 11. Separación entre tarjetas (P2)

- **Elemento**: listas y grillas de tarjetas de vehículo y de service.
- **Valor actual vs. estándar**:
  - 16 px entre tarjetas y entre columnas en los tres tamaños.
  - El relleno interno es de 16 px en celular y de 24 desde tablet: desde tablet, el espacio de adentro supera al de afuera y las tarjetas se ven apretadas entre sí.
  - Material usa una canaleta de 16 dp en compacto y de 24 desde mediano.
- **Corrección conceptual**: 16 px en celular y 24 en tablet y computadora. Así la separación entre tarjetas nunca es menor que su relleno.

### 12. Ventanas y confirmaciones (P3)

- **Elemento**: las ventanas de formulario, "Eliminar tu cuenta" y las confirmaciones.
- **Valor actual vs. estándar**:
  - En celular, la ventana ocupa la pantalla completa con 16 px de relleno, y la confirmación es una tarjeta de 343 px con 16 px.
  - En computadora, las dos miden 480 px de ancho con 24 px de relleno y los botones a la derecha. La estructura cumple Material (diálogo a pantalla completa en compacto).
  - En "Agregar service", las dos columnas de computadora dejan campos de unos 208 px.
- **Corrección conceptual**: solo el título (ver 6) y la altura de los botones (ver 2). La ventana del service puede pasar a unos 560 px en computadora, para que Fecha y Kilometraje tengan unos 250 px cada uno.

### 13. Tipografía de apoyo y campos (cumple)

- **Elemento**: texto base, secundarios, etiquetas, pistas, errores, campos, botones y avisos.
- **Valor actual vs. estándar**:
  - Texto base de 16 px con interlineado 1,5.
  - Secundarios, etiquetas, pistas y errores de 14 px: el mínimo del pedido es 12.
  - Los campos escriben con 16 px, lo que evita el zoom automático de Safari en iOS.
  - El texto de los botones es de 16 px, igual al texto base.
  - Los avisos usan 16 px con 16 de relleno.
- **Corrección conceptual**: sin cambios. Solo conviene que los avisos se alineen en computadora con el margen del contenido (hoy van a 16 px del borde de la ventana).

### 14. Escala de espaciado y de tamaños de letra (base para los cambios)

- **Elemento**: las escalas del sistema visual.
- **Valor actual vs. estándar**:
  - Todas las distancias salen de 4, 8, 16, 24, 32 y 48 px.
  - Lo único que no es múltiplo de 8 cae en la grilla de 4: el alto de control de 44 px y el relleno de la chapa (8 arriba y 4 abajo, a propósito, porque la franja azul ocupa 4 px adentro).
  - No hay ningún valor fuera de la grilla de 4.
  - La escala de letra tiene solo cuatro tamaños: 14, 16, 18 y 24 px.
- **Corrección conceptual**:
  - Sumar a la escala de distancias 12 (para los 48 px de alto, ver 2), 20 y 40.
  - Sumar a la escala de letra 20, 22, 28, 32 y 36. Así los títulos crecen por tramos sin valores sueltos.

## Tabla resumen de estandarización

| Elemento                                          | Celular (menos de 640 px)         | Tablet (640 a 1.023 px)       | Computadora (1.024 px o más)                         |
| ------------------------------------------------- | --------------------------------- | ----------------------------- | ---------------------------------------------------- |
| Márgenes laterales                                | 16                                | 24 (32 desde 840)             | Columna centrada de unos 960, con 32 o más de margen |
| Encabezado                                        | 64 de alto, 16 a los costados     | 64 de alto, 24 a los costados | 64 de alto, contenido alineado con la columna        |
| Del encabezado al título                          | 24                                | 32                            | 40                                                   |
| Entre bloques de una pantalla                     | 24                                | 24                            | 32                                                   |
| A cada lado de la línea del pie                   | 32                                | 32                            | 48                                                   |
| Relleno de tarjetas                               | 16                                | 24                            | 24                                                   |
| Separación entre tarjetas                         | 16                                | 24                            | 24                                                   |
| Relleno de ventanas                               | 16 (pantalla completa)            | 24 (480 de ancho)             | 24 (480 de ancho; 560 la del service)                |
| Título de pantalla (H1)                           | 28, interlineado 1,2              | 28 a 32                       | 32, interlineado 1,2                                 |
| Chapa como título del vehículo                    | 28                                | 32                            | 36                                                   |
| Título de ventanas, confirmaciones y estados (H2) | 20, interlineado 1,25             | 22                            | 22                                                   |
| Título de las pantallas sin sesión                | 22                                | 24                            | 24                                                   |
| "Guantera" en el encabezado y sin sesión          | 18 y 20                           | 18 y 20                       | 18 y 20                                              |
| Títulos de tarjeta (chapa y fecha)                | 18 y 16                           | 18 y 16                       | 20 y 18                                              |
| Texto base                                        | 16, interlineado 1,5              | 16, interlineado 1,5          | 16, interlineado 1,5                                 |
| Secundarios, etiquetas, pistas y errores          | 14                                | 14                            | 14                                                   |
| Alto de botones                                   | 48                                | 48                            | 44 con mouse, 48 con pantalla táctil                 |
| Relleno lateral de botones                        | 20 (16 del lado del ícono)        | 24 (16 del lado del ícono)    | 24 (16 del lado del ícono)                           |
| Texto de botones                                  | 16, una línea                     | 16, una línea                 | 16, una línea                                        |
| Alto de campos y tamaño de lo escrito             | 48 y 16                           | 48 y 16                       | 44 (48 con pantalla táctil) y 16                     |
| Medida de línea del texto largo                   | Sin límite (el ancho ya es corto) | 75 caracteres como máximo     | 75 caracteres como máximo                            |

Todos los valores en px. Las distancias son múltiplos de 4.

## Qué cambiaría en la spec si se autoriza

- **RN2**: la tabla de tipografía, por tamaño de pantalla (hallazgos 5 a 8).
- **RN3**:
  - los botones de la pantalla del vehículo en el celular (1);
  - el contenido del encabezado alineado con la columna en la computadora (9);
  - la medida de línea del texto largo (8).
- **RN4**: las distancias por tamaño de pantalla (10 y 11).
- **RN5**: el alto y el relleno de los botones, y el botón principal de las pantallas sin sesión (2 a 4).
- **RN6**: el alto de los campos (2).
- **contracts/ui.md**: la fila de los botones de la pantalla del vehículo, que hoy dice "la mitad del ancho cada uno" (1).
- **CLAUDE.md**: la línea `[004]` del sistema visual suma los tamaños de letra nuevos.

Prioridad sugerida: primero 1, 2 y 7; después 3 a 6, 9 y 11; al final 8, 10 y 12.

## Fuentes

- **Material Design 3** (m3.material.io):
  - Styles, Typography, Type scale: Display, Headline, Title, Body y Label, con sus interlineados.
  - Foundations, Layout: window size classes, con compacto hasta 599 dp, mediano de 600 a 839 y expandido desde 840; márgenes de 16 dp en compacto y 24 desde mediano; 24 dp entre paneles.
  - Components: Buttons, con etiqueta de una línea, relleno de 24 dp y 16 del lado del ícono; Dialogs, con diálogo a pantalla completa en compacto.
  - Foundations, Accessibility: área táctil mínima de 48 × 48 dp.
- **Apple Human Interface Guidelines** (developer.apple.com/design/human-interface-guidelines):
  - Typography: tamaños por defecto de Dynamic Type, con Large Title de 34 pt, Title 1 de 28, Title 2 de 22, Title 3 de 20, Body de 17 y Caption 1 de 12.
  - Layout: márgenes de 16 a 20 pt.
  - Accessibility y Buttons: área táctil mínima de 44 × 44 pt.
- **WCAG 2.1** (w3.org/TR/WCAG21):
  - 1.4.4 Redimensionar texto (AA).
  - 1.4.8 Presentación visual (AAA): 80 caracteres por renglón como máximo e interlineado de 1,5 o más.
  - 1.4.10 Reajuste a 320 px (AA).
  - 1.4.12 Espaciado del texto (AA).
  - 2.5.5 Tamaño del objetivo (AAA): 44 × 44 px.
- **WCAG 2.2**: 2.5.8 Tamaño mínimo del objetivo (AA): 24 × 24 px.
- **WebKit**: Safari en iOS hace zoom al enfocar un campo con letra menor a 16 px. Es un comportamiento del navegador, no una regla de WCAG.
