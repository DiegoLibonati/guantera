# Feature Specification: Guantera v7 — Íconos

**Feature Branch**: `007-iconos`

**Created**: 2026-12-07

**Status**: Draft

**Input**: User description: "Especificación: Guantera v7. Suma íconos de una sola familia (Lucide, de línea y sin emojis) en las acciones, la navegación, los campos, los avisos y los estados. Solo en seis botones el ícono reemplaza al texto: el botón de la cuenta, el lápiz y el tacho de la tarjeta de service, el ojo de la contraseña, la X de las ventanas y las flechas del paginador en el celular. Incluye objetivo, usuarios, HU1–HU4, RF1–RF6, RN1–RN7, CA1–CA24, CL1–CL5, los cambios sobre v1 a v6 y lo que queda fuera de alcance."

**Base**: esta spec cambia [Guantera v4](../004-diseno-busqueda/spec.md), [Guantera v5](../005-listas-paginadas/spec.md) y [Guantera v6](../006-mi-perfil/spec.md), y deja como están [Guantera v1](../001-libreta-services/spec.md), [Guantera v2](../002-cuentas-sincronizacion/spec.md) y [Guantera v3](../003-varios-vehiculos/spec.md). Todo lo de v1 a v6 sigue vigente salvo lo que indica la sección [Cambios sobre v1 a v6](#cambios-sobre-v1-a-v6). Las referencias a las otras specs dicen siempre "de v1" a "de v6" (por ejemplo, "RN5 de v4"). Sin esa aclaración, el número es de esta spec.

Como en v4 a v6, las medidas en px corresponden al tamaño de letra normal del navegador, que es de 16 px, y "celular", "tablet" y "computadora" son los anchos de pantalla de RN3 de v4. Los colores son los de RN1 de v4 (aclaración del 2026-12-07).

## Clarifications

### Session 2026-12-07

Preguntas hechas antes de redactar la spec, a pedido del dueño.

- Q: La descripción usa colores de la paleta de papel y verde inglés (#6B655C, #F2EEE6, #163828, #E4DED3 y el verde inglés). La aclaración del 2026-12-01 de v4 la reemplazó por la de la patente Mercosur, y RN1 de v4 no permite ningún otro color. ¿Qué colores llevan los íconos? → A: Los de la paleta actual. Cada color pasa a su equivalente, como en v6:
  - el verde inglés, a azul patente #0B3A8E, y su color fuerte #163828, a #082C6E;
  - el fondo #F2EEE6 al pasar el mouse, a #EDEEF1;
  - el gris cálido #6B655C, a #5C6370;
  - el círculo #E4DED3 de la foto, a #DCDDE1.

  El rojo #B3261E y su color fuerte #8C1D18 no cambian. El botón de la cuenta sigue con el aspecto de v6. Queda en RN1, RN3 y RN5.
- Q: La descripción dice que la foto del encabezado es un círculo de 40 px con el ícono de 24 px. Pero desde la aclaración del 2026-12-06 de v6 mide 32 px, para que el fondo al pasar el mouse no quede pegado a la foto. ¿Cómo queda? → A: Sigue de 32 px, con el ícono de 20 px, el mismo tamaño que en los botones. Ocupa el 62 % del círculo, casi el 60 % de la descripción. En "Mi perfil" sigue de 96 px, con el ícono de 56 px. Queda en RN5.
- Q: RN3 pide un área táctil de 44 × 44 px, pero RN5 de v4 dice que todos los controles miden 48 px con pantalla táctil y 44 con mouse. ¿Qué tamaño tienen los botones con solo un ícono? → A: 48 × 48 px con pantalla táctil y 44 × 44 con mouse, como todos los controles, con el ícono de 20 px en el centro. Queda en RN3.
- Q: Hoy el paginador usa botones secundarios. En el celular quedan solo las flechas. ¿Cómo se ven? → A: Siguen siendo botones secundarios, cuadrados: blancos, con borde gris y la flecha en tinta, como "Anterior" y "Siguiente" desde 640 px. Al pasar el mouse toman fondo #EDEEF1. Queda en RN3 y RN6.
- Q: En el filtro por año, la descripción dice que "la flecha propia del dispositivo sigue a la derecha". Pero desde la aclaración del 2026-12-01 de v4, esa flecha la dibuja Guantera, porque Chrome pegaba la suya al borde. ¿Qué lleva el filtro? → A: Lleva el calendario a la izquierda y, a la derecha, la flecha hacia abajo (`chevron-down`) que dibuja Guantera, a 16 px del borde, como hoy. Esa flecha se suma a la lista de RN4. Queda en RN4.
- Q: El campo "Fecha" suma un calendario, y "tocarlo abre el calendario, igual que tocar el campo". Pero RN6 de v4 dice que en la computadora la fecha se escribe con el teclado y no se abre ningún calendario. ¿Qué pasa al hacer clic en ese ícono en la computadora? → A: El ícono es parte del campo y no es un botón: tocarlo es lo mismo que tocar el campo. Con pantalla táctil, abre el calendario del dispositivo. En la computadora, pone el cursor en el campo para escribir, sin calendario, como en v4. Queda en RN4 y CL9.
- Q: RF5 pide la X en "todas las ventanas, las de v4 y las de v6", y RN4 pone el triángulo rojo en "las confirmaciones". En v4, las ventanas y las confirmaciones son cosas distintas. ¿Dónde van la X y el triángulo? → A: Van separados:
  - La X va en las siete ventanas: "Agregar vehículo", "Corregir patente", "Agregar service", "Editar service", "Eliminar tu cuenta", "Cambiar email" y "Cambiar contraseña".
  - El triángulo va solo en las dos confirmaciones: "¿Eliminar este service?" y "¿Eliminar AB 123 CD?".
  - Las confirmaciones no llevan X, porque ya se cierran con "Cancelar", Escape y Atrás.
  - "Eliminar tu cuenta" no lleva triángulo, porque es una ventana.

  Queda en FR-005, RN3 y RN4.
- Q: RN4 pone el ícono de alerta en "los mensajes fijos en rojo", como "Este vehículo fue eliminado desde otro dispositivo.". Hay otros mensajes en rojo que no son de un campo. ¿Cuáles llevan el ícono? → A: Todos los mensajes en rojo llevan a la izquierda el círculo con el signo de exclamación, de 20 px:
  - los fijos de la pantalla;
  - los que aparecen al lado de los botones de las ventanas y de las pantallas sin sesión, como "No se pudo guardar. Revisá tu conexión e intentá de nuevo.", "Email o contraseña incorrectos." y "Demasiados intentos. Probá de nuevo en 15 minutos.";
  - "Tu sesión se cerró. Iniciá sesión de nuevo.".

  Los mensajes que no son rojos no llevan ícono, como "Tu cuenta fue eliminada." o "Te enviamos un enlace a… para confirmar el cambio.". Queda en RN2 y RN4.
- Q: La lista de estados de RN4 no incluye la pantalla "No se pudo cambiar el email" de v6. Aparece cuando otra cuenta se quedó con el email antes de que se abriera el enlace. ¿Lleva ícono? → A: Sí, `mail-x`, un sobre con una cruz. Es el par de `mail-check` de "Email actualizado". Queda en RN4.
- Q: ¿Se aceptan los supuestos propuestos para lo que la descripción no dice? Son:
  - el globo, que se cierra con Escape, no se va al pasar el mouse sobre él y no aparece con el menú de la cuenta abierto (WCAG 1.4.13);
  - los íconos de "Agregar vehículo", "Agregar service" y "Limpiar filtros" en todos los lugares donde aparecen esos botones;
  - el subrayado, solo debajo del texto;
  - "Página X de Y" en dos renglones con la letra grande, con las flechas en la misma fila;
  - la pista gris y los avisos de límite de "Qué se hizo", sin ícono;
  - los íconos, que vienen con Guantera y no se descargan aparte;
  - el título de una ventana, que pasa de renglón antes de llegar a la X;
  - lo pendiente de v6, que pasa a esta spec.

  → A: Sí, todos. Quedan en las reglas de negocio, los casos límite y la sección Assumptions.
- Q: (durante `/speckit-clarify`) Hoy el título y el texto de las confirmaciones y de las pantallas de los enlaces van alineados a la izquierda. Los estados vacíos y "No se pudo cargar.", que también tienen un ícono de 32 px arriba del título, van centrados. ¿Cómo se alinean el triángulo de las confirmaciones y el ícono de las pantallas de los enlaces? → A: Centrados. En las dos confirmaciones y en las pantallas de los enlaces, el ícono, el título y el texto van centrados, como los estados vacíos y los diálogos con ícono de Material Design 3. Los botones quedan donde están (RN5 de v4). Así, las pantallas de los enlaces se ven igual que su "No se pudo cargar.", que ya está centrado. Queda en RN4 y en los escenarios 9 y 11 de la User Story 2.
- Q: (durante `/speckit-clarify`) Al abrirse una ventana, el foco sigue yendo al primer campo (v4). Con el teclado, ¿en qué lugar del orden de Tab va la X? → A: Primero, como se ve: después del título y antes de los campos, en el orden en que se lee la ventana (WCAG 2.4.3). Desde el primer campo, Shift+Tab llega a la X, y el lector de pantalla la encuentra al principio, al lado del título. Queda en RN3 y en el escenario 10 de la User Story 3.
- Q: (durante `/speckit-plan`) CL2 y RN3 dicen que la X hace lo mismo que "Cancelar" y que, mientras se guarda, no hace nada. Así funcionan las tres ventanas de v6. Pero en "Agregar vehículo", "Corregir patente", "Agregar service" y "Editar service", "Cancelar" y Escape cierran la ventana aunque se esté guardando, y el guardado sigue por detrás. ¿Cómo quedan esas ventanas? → A: Las siete iguales. Mientras se guarda, la X, "Cancelar" y Escape no hacen nada, como en las ventanas de v6, y "Cancelar" queda deshabilitado hasta que termina. Queda en CL2 y en la tabla de cambios.
- Q: (después de implementar, F1 del recorrido en Chrome) A 320 px con la letra al 200 %, entre las dos flechas quedan 16 px para "Página X de Y", y el texto se parte letra por letra en 10 a 14 renglones. A 375 px ocupa tres renglones, y "Página 1 de 1.000" también ocupa tres a 414 px. Con controles de 2,75 rem, CL5 y SC-004 no se pueden cumplir ahí. ¿Qué se hace? → A: Cuando "Página X de Y" no entra en dos renglones entre las flechas, pasa a su propia fila, arriba de ellas, como en v5. Las flechas quedan debajo, una en cada borde. En los demás tamaños sigue todo en una fila. Queda en RN6, CL5, SC-004, el escenario 4 de la User Story 4 y la tabla de cambios.
- Q: (pedido del dueño, después de implementar) Al abrir el menú de la cuenta o la lista del filtro por año, la flecha sigue hacia abajo. ¿Cambia? → A: Sí. Mientras el desplegable está abierto, la flecha apunta hacia arriba (`chevron-up`), y al cerrarse vuelve hacia abajo. La lista del año la dibuja el dispositivo, así que su flecha gira solo en los navegadores que avisan que la lista está abierta (`:open`). En los demás queda hacia abajo, como hasta ahora. Queda en RN3 y RN4.

## User Scenarios & Testing _(mandatory)_

### Contexto y usuarios

Hoy Guantera tiene pocos íconos, y la flecha de "← Mis vehículos" es un carácter de texto. Todas las acciones son palabras:

- cada tarjeta de service lleva "Editar" y "Eliminar" escritos;
- el campo de contraseña dice "Mostrar";
- en el celular, el paginador ocupa dos filas para que entren "Anterior" y "Siguiente".

Guantera v7 suma íconos de una sola familia, de línea y sin emojis, en las acciones, la navegación, los campos, los avisos y los estados. Solo en seis botones el ícono reemplaza al texto: donde la acción se reconoce sin leer y donde falta espacio. Cada uno de esos botones se anuncia con su nombre y, en la computadora, lo muestra en un globo.

- **Dueño de vehículos**: el mismo de v6. Reconoce íconos comunes, como el lápiz, el tacho, la lupa o el ojo de la contraseña.
- **Dueño que usa lector de pantalla o teclado**: necesita que cada botón con solo un ícono tenga un nombre que se anuncie.
- **Quien recibe la libreta**: el mismo de v1. La libreta no lleva íconos.

Usos reales:

- En un vehículo con 30 services, cada tarjeta muestra un lápiz y un tacho en lugar de dos palabras, y los datos se leen mejor.
- Busca "Cerrar sesión" en el menú y lo encuentra por el ícono, sin leer.
- En el celular, el paginador entra cómodo en una fila con dos flechas.

### User Story 1 - Tarjetas de service más livianas (Priority: P1)

(HU2, HU3, HU4) Cada tarjeta de service muestra un lápiz y un tacho en lugar de "Editar" y "Eliminar". En la computadora, un globo dice qué hace cada uno antes de tocarlo, y el lector de pantalla los anuncia con la fecha y el kilometraje del service.

**Why this priority**: Es el cambio que más se ve: en un vehículo con 30 services son 60 palabras menos, y los datos se leen mejor. También es donde un ícono sin nombre haría más daño, porque hay muchos botones iguales en la misma pantalla.

**Independent Test**: En un vehículo con varios services, dos de ellos del mismo día, editar y eliminar desde el lápiz y el tacho con el mouse, con el teclado, tocando en el celular y con TalkBack o VoiceOver. Mirar los globos de los services que quedan cerca de los bordes de la pantalla.

**Acceptance Scenarios**:

1. **Dado** un vehículo con services, **cuando** se mira una tarjeta, **entonces** abajo a la derecha se ven un lápiz azul patente y un tacho rojo, a 8 px uno del otro, sin las palabras "Editar" y "Eliminar". _(CA6, CA16, RN3)_
2. **Dado** la computadora y el service del 15/03/2026 a 45.000 km, **cuando** se deja el mouse medio segundo sobre el lápiz, **entonces**:
   - el lápiz toma fondo #EDEEF1 y pasa a #082C6E;
   - debajo aparece el globo "Editar service del 15/03/2026 a 45.000 km";
   - al llegar al lápiz con la tecla Tab, el mismo globo aparece enseguida.

   _(CA7, RN3)_
3. **Dado** TalkBack o VoiceOver, **cuando** se llega al tacho de ese service, **entonces** se anuncia "Eliminar service del 15/03/2026 a 45.000 km". _(CA8, RN3)_
4. **Dado** el celular, **cuando** se toca el lápiz, **entonces** se abre la ventana "Editar service", sin globo. Tocar el tacho abre la confirmación "¿Eliminar este service?". _(CA9)_
5. **Dado** dos services del 15/03/2026, uno a 45.000 km y otro a 46.200 km, **cuando** se recorren con el lector de pantalla, **entonces** sus lápices se anuncian distinto. _(RN3, CL1)_
6. **Dado** el último service de la pantalla, pegado al borde de abajo de la ventana del navegador, **cuando** se deja el mouse sobre el tacho, **entonces** el globo aparece arriba del botón y se ve completo. _(CA13, RN3)_
7. **Dado** el tamaño de letra del navegador en "Grande", **cuando** se mira una tarjeta, **entonces** el lápiz y el tacho crecen con el texto y siguen centrados en sus botones. _(CA4, RN1)_

---

### User Story 2 - Reconocer cada acción de un vistazo (Priority: P1)

(HU1) El dueño encuentra las acciones, los campos y los mensajes por su ícono, sin leer, y los datos siguen sin íconos.

**Why this priority**: Es el objetivo de v7 y toca todas las pantallas. Los íconos acompañan al texto, así que nada se pierde para quien no los reconoce.

**Independent Test**: Recorrer "Mis vehículos", la pantalla de un vehículo, "Mi perfil", las ventanas, las confirmaciones, las pantallas sin sesión y las de los enlaces. Provocar los estados vacíos y de error, los avisos y los mensajes en rojo. Comparar cada ícono con RN4 y buscar íconos en los lugares de RN2.

**Acceptance Scenarios**:

1. **Dado** "Mis vehículos" y la pantalla de un vehículo, **cuando** se miran los botones, **entonces** "Agregar vehículo" y "Agregar service" tienen un signo más a la izquierda del texto, y "Descargar libreta", un documento con una flecha hacia abajo. _(CA14, RN4)_
2. **Dado** el menú de la cuenta abierto, **cuando** se mira, **entonces** "Mi perfil" tiene una silueta de persona y "Cerrar sesión", el ícono de salida. El email no tiene ícono. _(CA15, RN4)_
3. **Dado** la pantalla de un vehículo y "Mi perfil", **cuando** se miran, **entonces**:
   - "Mis vehículos" tiene una flecha hacia la izquierda, en lugar de "←";
   - "Corregir patente", "Cambiar email" y "Cambiar contraseña" tienen un lápiz;
   - "Eliminar vehículo" y "Eliminar cuenta" tienen un tacho, rojo como su texto.

   _(CA16, RN4)_
4. **Dado** la pantalla de un vehículo, **cuando** se miran la búsqueda y el filtro por año, **entonces** la búsqueda tiene una lupa a la izquierda, y el filtro, un calendario a la izquierda y la flecha hacia abajo a la derecha. _(CA17, RN4)_
5. **Dado** la ventana "Agregar service", **cuando** se mira el campo "Fecha", **entonces** tiene un calendario a la derecha. En el celular, tocarlo abre el calendario del dispositivo. En la computadora, pone el cursor en el campo para escribir la fecha. _(CA17, RN4, CL9)_
6. **Dado** la ventana "Agregar service" con "Kilometraje" vacío, **cuando** se toca "Guardar", **entonces** debajo del campo aparece el error en rojo, con un círculo con un signo de exclamación de 16 px antes del mensaje. _(CA18, RN4)_
7. **Dado** un service recién guardado, **cuando** aparece el aviso "Service guardado.", **entonces** tiene a la izquierda una tilde dentro de un círculo, en blanco. _(CA19, RN4)_
8. **Dado** un vehículo eliminado desde otro dispositivo, **cuando** se ve "Este vehículo fue eliminado desde otro dispositivo.", **entonces** tiene a la izquierda el círculo con el signo de exclamación, en rojo. Lo mismo pasa con "No se pudo guardar. Revisá tu conexión e intentá de nuevo." en una ventana sin conexión, y con "Tu sesión se cerró. Iniciá sesión de nuevo." en "Iniciá sesión". _(RN4, aclaración del 2026-12-07)_
9. **Dado** un service, **cuando** se toca el tacho, **entonces** la confirmación "¿Eliminar este service?" muestra arriba del título un triángulo de advertencia rojo de 32 px, y el triángulo, el título y el texto van centrados. La confirmación "¿Eliminar AB 123 CD?" también. _(CA20, RN4)_
10. **Dado** una cuenta sin vehículos, un vehículo sin services y una búsqueda sin resultados, **cuando** se ven sus estados, **entonces** muestran arriba del título, en gris, un auto, una llave inglesa y una lupa tachada. _(CA21, RN4)_
11. **Dado** un enlace de recuperación, de confirmación o de cambio de email que ya no sirve, **cuando** se abre, **entonces** "Este enlace ya no sirve" muestra arriba del título un eslabón cortado, y el ícono, el título y el texto van centrados. "Email actualizado" muestra un sobre con una tilde, y "No se pudo cambiar el email", un sobre con una cruz, también centrados. _(CA21, RN4)_
12. **Dado** el encabezado y "Mi perfil", **cuando** se mira la foto genérica, **entonces** es el mismo círculo gris de v6, con la silueta de persona de Lucide en el centro. _(CA22, RN5)_
13. **Dado** cualquier pantalla, **cuando** se buscan íconos, **entonces** no hay ninguno junto a la fecha, el kilometraje, el costo, la patente o la cantidad de services, ni en los títulos, ni en "Guardar", "Cancelar", "Entrar" y los demás botones de RN2. _(CA2, CA3, RN2)_

---

### User Story 3 - El ojo, la X y las flechas del paginador (Priority: P2)

(HU3, HU4) El dueño usa los otros botones con solo un ícono: el ojo para ver la contraseña, la X para cerrar una ventana, las flechas para pasar de página en el celular y el botón de la cuenta.

**Why this priority**: Ahorran espacio en los campos, en las ventanas y en el paginador del celular. Usan los mismos globos y nombres que la User Story 1.

**Independent Test**: Usar el ojo en cada campo de contraseña y cerrar cada ventana con la X, también mientras guarda. Recorrer el paginador en un celular de 320 px y en la computadora, con el mouse, con el teclado y con el lector de pantalla.

**Acceptance Scenarios**:

1. **Dado** un campo de contraseña con texto, **cuando** se toca el ojo, **entonces** se ve la contraseña y el ícono pasa a ser un ojo tachado. El lector de pantalla anuncia "Mostrar contraseña" antes y "Ocultar contraseña" después. _(CA10, RN3)_
2. **Dado** cualquiera de las siete ventanas, **cuando** se mira, **entonces** tiene arriba a la derecha una X. Tocarla cierra la ventana igual que "Cancelar", y el foco vuelve al botón que la abrió. _(CA11, FR-005)_
3. **Dado** la ventana "Agregar service" mientras guarda, **cuando** se toca la X, **entonces** la ventana no se cierra hasta que termina de guardar, igual que con "Cancelar". _(CL2)_
4. **Dado** las confirmaciones "¿Eliminar este service?" y "¿Eliminar AB 123 CD?", **cuando** se miran, **entonces** no tienen X. Se cierran con "Cancelar", Escape o Atrás, como en v4. _(FR-005, aclaración del 2026-12-07)_
5. **Dado** un celular de 320 px en la página 2 de 4, **cuando** se mira el paginador, **entonces** en una sola fila se ven una flecha a la izquierda, "Página 2 de 4" al centro y una flecha a la derecha, como botones blancos con borde gris. El lector de pantalla anuncia las flechas como "Página anterior" y "Página siguiente". _(CA12, RN3, RN6)_
6. **Dado** la computadora, **cuando** se mira el paginador, **entonces** "Anterior" tiene la flecha a la izquierda del texto, y "Siguiente", a la derecha. _(CA12, RN4)_
7. **Dado** la página 1 de 4 en el celular, **cuando** se mira el paginador, **entonces** se ve solo la flecha de la derecha, y "Página 1 de 4" queda en el mismo lugar que en las otras páginas. _(RN6)_
8. **Dado** la computadora, **cuando** se deja el mouse sobre el botón de la cuenta, **entonces** aparece el globo "Menú de la cuenta", corrido a la izquierda para verse completo. Al abrir el menú, el globo desaparece. _(RN3, CA13, CL6, CL13)_
9. **Dado** una tablet con mouse, **cuando** se deja el mouse sobre la X de una ventana, **entonces** aparece el globo "Cerrar". Tocando la pantalla, no aparece. _(CL3, RN3)_
10. **Dado** la ventana "Agregar service" abierta en la computadora, con el foco en "Fecha", **cuando** se aprieta Shift+Tab, **entonces** el foco pasa a la X y aparece el globo "Cerrar". Enter cierra la ventana igual que "Cancelar", y el foco vuelve a "Agregar service". _(RN3, aclaración del 2026-12-07)_

---

### User Story 4 - Con lector de pantalla, alto contraste, letra grande y conexión lenta (Priority: P3)

(HU4) Los íconos no estorban ni desaparecen en las condiciones en que el dueño usa Guantera.

**Why this priority**: Son casos menos frecuentes, pero un ícono que no se ve o que se lee dos veces empeora Guantera justo para quien más lo necesita.

**Independent Test**: Recorrer la aplicación con TalkBack o VoiceOver, con el modo de alto contraste de Windows, con la letra al 200 % en un celular de 320 px, con la opción de reducir el movimiento y con una conexión lenta. Descargar una libreta.

**Acceptance Scenarios**:

1. **Dado** TalkBack o VoiceOver, **cuando** se llega a "Agregar service", **entonces** se anuncia solo "Agregar service": el ícono no se lee. _(FR-007, RN1)_
2. **Dado** el modo de alto contraste de Windows, **cuando** se recorren las pantallas, **entonces** todos los íconos se ven, en el color del texto del sistema. _(CA23, RN6)_
3. **Dado** el tamaño de letra del navegador en "Grande", **cuando** se recorren las pantallas, **entonces** los íconos crecen con el texto y siguen alineados con él. _(CA4, RN1)_
4. **Dado** un celular de 320 px con la letra al 200 %, **cuando** se recorren las pantallas, **entonces** nada se desplaza de costado, y "Página X de Y" va en su propia fila, arriba de las flechas, porque entre ellas no entra. _(CL5, RN6)_
5. **Dado** la opción de reducir el movimiento, **cuando** aparece un globo, **entonces** aparece sin transición. _(CL4)_
6. **Dado** una conexión lenta, **cuando** se abre cualquier pantalla, **entonces** los íconos aparecen junto con el texto, sin cuadros vacíos ni parpadeo. _(CA24, RN7)_
7. **Dado** un vehículo con services, **cuando** se descarga la libreta, **entonces** no tiene íconos ni emojis, como en v6. _(CA5, FR-006)_
8. **Dado** cualquier pantalla, **cuando** se buscan emojis o los caracteres "+", "›", "←" y "▾" usados como íconos, **entonces** no hay ninguno, y todos los íconos tienen el mismo estilo de línea y el mismo grosor. _(CA1, FR-001)_

---

### Edge Cases

Los casos CL1 a CL5 son los de la descripción. Del CL6 en adelante salen de las aclaraciones y los supuestos.

- **CL1** — Dos services del mismo día y el mismo kilometraje: sus botones se anuncian igual. Es aceptable, porque son dos registros iguales que el dueño distingue por "Qué se hizo".
- **CL2** — Se toca la X de una ventana mientras se guarda: la ventana no se cierra hasta que termina de guardar, igual que con "Cancelar" y con Escape. Vale para las siete ventanas (aclaración del 2026-12-07, durante `/speckit-plan`).
- **CL3** — Una tablet con mouse: los globos aparecen al pasar el mouse.
- **CL4** — La opción de reducir el movimiento está activada: los globos aparecen sin transición.
- **CL5** — La letra del navegador es muy grande en el celular: los íconos crecen y el paginador sigue en una fila, porque en el celular solo muestra flechas, con "Página X de Y" en dos renglones si hace falta. Si ni así entra entre las flechas, como a 320 px con la letra al 200 %, "Página X de Y" pasa a su propia fila, arriba de ellas, como en v5.
- **CL6** — Con el menú de la cuenta abierto, el botón de la cuenta no muestra su globo, que taparía el menú.
- **CL7** — Se aprieta Escape con un globo a la vista: el globo se cierra. Si el foco está dentro de una ventana, Escape además cierra la ventana, como siempre (RN8 de v4), y el globo se va con ella.
- **CL8** — El mouse pasa del botón al globo: el globo sigue a la vista, y se va cuando el mouse sale de los dos.
- **CL9** — Se toca un ícono que está dentro de un campo: es lo mismo que tocar el campo.
  - En la computadora, el clic en el calendario del campo "Fecha" pone el cursor en el campo para escribir, sin abrir ningún calendario (aclaración del 2026-12-07).
  - La lupa pone el cursor en la búsqueda.
  - El calendario y la flecha del filtro por año abren su lista.
- **CL10** — El foco vuelve a un botón con solo un ícono al cerrar una ventana o una confirmación, por ejemplo al lápiz después de "Editar service". El globo aparece solo si el foco vuelve con su anillo, es decir, si se cerró con el teclado.
- **CL11** — Una ventana tiene un título largo, o la letra está agrandada: el título pasa de renglón antes de llegar a la X, y nunca queda debajo de ella.
- **CL12** — La ventana del navegador de una computadora mide menos de 640 px: el paginador muestra solo las flechas, y como hay mouse, sus globos dicen "Página anterior" y "Página siguiente".
- **CL13** — Un globo no entra a un costado, como el del botón de la cuenta, que está contra el borde derecho: se corre hasta verse completo. Si no entra debajo del botón, va arriba (CA13).
- **CL14** — "Limpiar filtros" aparece al lado de "Mostrando X de Y services" y en el estado "Sin resultados": en los dos lugares lleva la X. "Agregar vehículo" y "Agregar service" llevan el signo más también en los estados vacíos.
- **CL15** — Un campo de contraseña es muy angosto, por ejemplo con la letra al 200 % en un celular de 320 px: como "Mostrar" en v5, el ojo pasa debajo del campo, a la derecha.
- **CL16** — "Iniciá sesión" muestra a la vez "Tu cuenta fue eliminada." y "Email o contraseña incorrectos.": solo el mensaje rojo lleva ícono.
- **CL17** — En el modo de alto contraste de Windows, el círculo de la foto genérica puede no verse, pero la silueta sí, en el color del texto del sistema.

## Requirements _(mandatory)_

### Cambios sobre v1 a v6

Todo lo de v1 a v6 se mantiene igual, salvo lo de esta tabla.

| Antes | En v7 |
| --- | --- |
| RN5 de v4: ningún botón es solo un ícono. RN2 de v6: el botón de la cuenta es la única excepción. | Hay seis botones con solo un ícono, en la lista cerrada de RN3. Ningún otro botón muestra solo un ícono (FR-003). |
| RN5 de v4 y RN2 de v6: los íconos van solo en la lista de RN5 de v4 (el "+", la flecha de "Descargar libreta", la lupa, la flecha del filtro, la "›" de las tarjetas y los estados), más la foto y la flecha del botón de la cuenta. RN3 de v6: el menú de la cuenta no tiene íconos. | Los íconos van solo en los lugares de RN3, RN4 y RN5 (FR-002), y todos son de Lucide (RN1). "Descargar libreta" pasa de la flecha hacia abajo a un documento con una flecha. "← Mis vehículos" lleva la flecha de Lucide en lugar del carácter "←". Las opciones del menú de la cuenta llevan ícono. |
| RN1 de v6 y Assumptions de v6: la foto genérica es un dibujo propio, una silueta de cabeza y hombros que no es de la colección de íconos. | Es el ícono `user-round` de Lucide, centrado en el mismo círculo y con los mismos colores (RN5). |
| RN5 y RN6 de v4: "Mostrar" y "Ocultar" son botones de texto dentro de los campos de contraseña. | Son el ojo y el ojo tachado, con los nombres "Mostrar contraseña" y "Ocultar contraseña" (RN3). |
| RN5 y RN7 de v4: la tarjeta de service tiene abajo a la derecha "Editar" (texto) y "Eliminar" (peligro en texto). | Tiene el lápiz y el tacho (RN3). |
| RN1 de v5 y sus aclaraciones: en el celular, "Página X de Y" va arriba, y "Anterior" y "Siguiente", debajo. Con la letra al 200 %, "Siguiente" puede pasar a otra fila. | En el celular, el paginador va en una fila, con las flechas solas y "Página X de Y" al centro. Si la letra es tan grande que "Página X de Y" no entra entre las flechas, va arriba de ellas, como en v5. Desde 640 px, las flechas van con "Anterior" y "Siguiente" (RN6). |
| RN8 de v4 y FR-010 de v6: las ventanas se cierran con "Cancelar", Escape y Atrás. | Las siete ventanas suman la X arriba a la derecha (FR-005). Las confirmaciones siguen sin X y suman el triángulo, con el título y el texto centrados (RN4). |
| RN8 de v4: en "Agregar vehículo", "Corregir patente", "Agregar service" y "Editar service", "Cancelar" y Escape cierran la ventana también mientras se guarda. | Mientras se guarda, la X, "Cancelar" y Escape no hacen nada en las siete ventanas, como en las de v6, y "Cancelar" queda deshabilitado hasta que termina (CL2, aclaración del 2026-12-07). |
| RN6 de v4: la búsqueda tiene la lupa y el filtro por año, la flecha hacia abajo. El campo "Fecha" y la línea de error no tienen ícono. | Se suman el calendario del filtro, a la izquierda; el del campo "Fecha", a la derecha; y el ícono de la línea de error (RN4). |
| RN10 y FR-016 de v4, y los mensajes en rojo de v2 a v6: solo texto. | Los avisos llevan una tilde dentro de un círculo, y todos los mensajes en rojo, el círculo con el signo de exclamación (RN4, aclaración del 2026-12-07). |
| RN9 y FR-007 de v4, y RN4 y RN6 de v6: los estados vacíos y de error tienen un ícono; las pantallas de los enlaces, no. | Cada estado y cada pantalla de enlace tiene el ícono de la tabla de RN4. En las pantallas de los enlaces, el ícono, el título y el texto van centrados. |
| Criterio de subrayado de v5. | En los botones y enlaces de texto con ícono, el subrayado va solo debajo del texto. Los botones con solo un ícono no se subrayan nunca (RN3). |
| Verificaciones pendientes de v6: T069–T077 y T079–T121 de su `tasks.md`, que incluyen las de v2 a v5. | Pasan a esta versión, salvo el subrayado de "Editar" en el celular, porque "Editar" deja de existir (Assumptions). |

### Functional Requirements

**Íconos**

- **FR-001** _(RF1)_: Todos los íconos de Guantera deben ser de una sola familia, Lucide, de línea, con el estilo de RN1.
- **FR-002** _(RF2)_: Los íconos deben estar en los lugares de RN3, RN4 y RN5, y en ningún otro. Nunca en los lugares de RN2.
- **FR-003** _(RF3)_: Solo los seis botones de RN3 deben mostrar únicamente un ícono. El resto de los botones con ícono también llevan texto.
- **FR-004** _(RF4)_: Cada botón de RN3 debe tener el nombre de RN3, que anuncia el lector de pantalla. En los dispositivos con mouse, ese nombre debe aparecer en un globo al pasar el mouse o al llegar con el teclado (RN3).
- **FR-005** _(RF5)_: Las siete ventanas de v4 y v6 deben tener arriba a la derecha el botón "Cerrar", que hace lo mismo que "Cancelar", también mientras se guarda (CL2). Las dos confirmaciones no lo llevan (aclaración del 2026-12-07).
- **FR-006** _(RF6)_: No debe haber emojis en ninguna parte de Guantera ni de la libreta.
- **FR-007**: Un ícono que va con texto no se debe anunciar: el lector de pantalla lee solo el texto (RN1).
- **FR-008** _(RN7)_: Los íconos deben verse al mismo tiempo que el texto, sin cuadros vacíos ni parpadeo, también con una conexión lenta.

**Dispositivos y accesibilidad**

- **FR-009**: Todo lo de esta spec debe cumplir FR-019 de v4:
  - se usa completo desde un celular de 320 px;
  - está en español de Argentina con voseo, con exactamente los textos de esta spec;
  - cumple WCAG 2.2 nivel AA, también con teclado, TalkBack, VoiceOver, el modo de alto contraste de Windows y la letra agrandada al 200 %.

### Reglas de negocio

#### RN1. Familia y estilo

- **Familia**: Lucide (lucide.dev), con licencia libre ISC. Es una sola familia, toda de línea.
- **Trazo**: de 1,75 px, con puntas y uniones redondeadas y sin relleno. Se ve igual de grueso en todos los tamaños.
- **Tamaños**:
  - 16 px en la línea de error de los campos.
  - 20 px en los botones, las opciones del menú, los campos, los avisos, los mensajes en rojo, el paginador y la foto del encabezado.
  - 32 px en los estados vacíos y de error, en las pantallas de los enlaces y en las confirmaciones.
  - 56 px en la foto de "Mi perfil" (RN5).
- Los íconos crecen con el tamaño de letra del navegador, igual que el texto (RN2 de v4).
- **Color**: el del texto del elemento, y cambia con él al pasar el mouse. Por ejemplo, azul patente en un botón de texto, blanco en un botón principal, tinta en un botón secundario y rojo en uno de peligro en texto (aclaración del 2026-12-07). Las excepciones son:
  - en los estados vacíos y de error y en las pantallas de los enlaces, gris #5C6370;
  - en las confirmaciones y en la línea de error, rojo #B3261E;
  - en los avisos, blanco.
- No se suma ningún color: todos son de RN1 de v4.
- **Posición**: un ícono que va con texto se ubica a la izquierda del texto, a 8 px y centrado a lo alto. Las excepciones son:
  - la flecha de "Siguiente", que va a la derecha del texto;
  - la flecha de la tarjeta de vehículo, que va a la derecha de la tarjeta;
  - los íconos de los campos, que van donde dice RN4.
- Un ícono que va con texto no se anuncia: el lector de pantalla lee solo el texto (FR-007).

#### RN2. Dónde no van íconos

- Junto a datos: la fecha, el kilometraje, el costo, la patente o la cantidad de services. Tampoco en "Último: 15/03/2026 · 45.000 km", en "Mostrando X de Y services" ni en "Página X de Y".
- En los títulos de pantalla, de tarjeta, de ventana o de confirmación. El triángulo de las confirmaciones va arriba del título, no en él. "Guantera" no tiene logo.
- En los botones que envían o cancelan un formulario o una confirmación: "Guardar", "Cancelar", "Entrar", "Crear cuenta", "Enviar enlace", "Guardar contraseña", "Pedir un enlace nuevo", "Reenviar el enlace", "Continuar", "Iniciar sesión", "Ir a Mis vehículos", "Reintentar" y el botón rojo que confirma una eliminación. Tampoco en sus textos de espera, como "Guardando…".
- En los enlaces de las pantallas sin sesión, como "Crear una cuenta" y "Me olvidé la contraseña".
- En el email del menú de la cuenta y en el de "Mi perfil".
- En la pista gris de los campos y en los avisos de límite de "Qué se hizo" ("Máximo 500 caracteres." y "Máximo 20 renglones."). Solo el error lleva ícono.
- En los mensajes que no son rojos: "Tu cuenta fue eliminada.", "Listo. Ya podés entrar con tu contraseña nueva.", "Te enviamos un enlace a… para confirmar el cambio." y los textos de las pantallas sin sesión (aclaración del 2026-12-07).
- "km" y "$" dentro de los campos siguen siendo texto.
- En la libreta.

#### RN3. Botones con solo un ícono

Lista cerrada. Ningún otro botón muestra solo un ícono.

| Botón | Ícono de Lucide | Nombre que se anuncia y aparece en el globo | Dónde | Color |
| --- | --- | --- | --- | --- |
| Cuenta | `user-round` en la foto de RN5, con `chevron-down` a la derecha, que con el menú abierto pasa a `chevron-up` | "Menú de la cuenta" | Encabezado | La foto de RN5 y la flecha en blanco, como en v6 |
| Editar service | `pencil` | "Editar service del 15/03/2026 a 45.000 km" | Tarjeta de service | Azul patente #0B3A8E |
| Eliminar service | `trash-2` | "Eliminar service del 15/03/2026 a 45.000 km" | Tarjeta de service | Rojo #B3261E |
| Mostrar u ocultar la contraseña | `eye` o `eye-off` | "Mostrar contraseña" u "Ocultar contraseña" | Dentro de cada campo de contraseña, a la derecha | Azul patente #0B3A8E |
| Cerrar ventana | `x` | "Cerrar" | Arriba a la derecha de cada una de las siete ventanas | Azul patente #0B3A8E |
| Página anterior y siguiente | `chevron-left` y `chevron-right` | "Página anterior" y "Página siguiente" | Paginador, solo en el celular (menos de 640 px) | Tinta #111418 |

- **Nombre de los botones de la tarjeta de service**: lleva la fecha y el kilometraje del service, con los formatos de siempre (DD/MM/AAAA y "45.000 km"). Así, dos services del mismo día no se anuncian igual (CL1).
- **Tamaño**: 48 × 48 px con pantalla táctil y 44 × 44 con mouse, como los demás controles (RN5 de v4), con el ícono de 20 px en el centro (aclaración del 2026-12-07). El botón de la cuenta mide lo de RN2 de v6.
- **Aspecto**:
  - El lápiz, el tacho, el ojo y la X no tienen borde ni fondo. Al pasar el mouse o presionar, el botón toma fondo #EDEEF1 con esquinas de 8 px, y el ícono pasa al color fuerte: #082C6E, o #8C1D18 en el tacho.
  - Las flechas del paginador son botones secundarios de RN5 de v4, cuadrados: blancos, con borde gris y la flecha en tinta. Al pasar el mouse toman fondo #EDEEF1 (aclaración del 2026-12-07).
  - El botón de la cuenta queda como en RN2 de v6: al pasar el mouse toma fondo #082C6E, y con el menú abierto la foto tiene un anillo blanco.
  - Con Tab, todos se marcan con el anillo de foco de RN5 de v4. Nunca se subrayan.
- **En la tarjeta de service**, los dos botones van abajo a la derecha, con el lápiz a la izquierda del tacho y 8 px entre ellos.
- **El ojo** cambia de ícono y de nombre al tocarlo, y lo escrito no se borra. Si el campo es demasiado angosto, pasa debajo del campo, a la derecha, como "Mostrar" en v5 (CL15).
- **La X**:
  - Va arriba a la derecha de la ventana, a la altura del título, también en el celular, donde la ventana ocupa toda la pantalla. El título pasa de renglón antes de llegar a ella (CL11).
  - Hace lo mismo que "Cancelar": cierra la ventana sin guardar y el foco vuelve al botón que la abrió. Mientras se guarda, no hace nada (CL2).
  - En el orden de Tab va después del título y antes de los campos, como se ve. Al abrirse la ventana, el foco sigue yendo al primer campo (v4), y desde ahí Shift+Tab llega a la X (aclaración del 2026-12-07).
- **El globo**:
  - Solo aparece en los dispositivos con mouse, como una computadora o una tablet con mouse. En el celular no hay globo, y tocar la pantalla nunca lo muestra.
  - Aparece al dejar el mouse medio segundo sobre el botón, o enseguida al llegar con el teclado, cuando el botón muestra el anillo de foco (CL10).
  - Dice el mismo nombre que anuncia el lector de pantalla, y el lector de pantalla lo anuncia una sola vez.
  - Tiene fondo tinta #111418, texto blanco de 14 px y esquinas de 8 px, y se ubica debajo del botón.
  - Si no entra debajo, se ubica arriba. Si no entra a un costado, se corre hasta verse completo. Nunca queda cortado por el borde de la pantalla (CA13, CL13).
  - Se va cuando el mouse sale del botón y del globo, cuando el botón pierde el foco o con Escape (CL7, CL8). No aparece en el botón de la cuenta con el menú abierto (CL6).
  - Aparece con la transición de RN11 de v4, y sin transición si el dispositivo pide reducir el movimiento (CL4).

#### RN4. Íconos con texto

| Lugar | Elemento | Ícono de Lucide |
| --- | --- | --- |
| Menú de la cuenta | "Mi perfil" | `user-round` |
| Menú de la cuenta | "Cerrar sesión" | `log-out` |
| "Mis vehículos" | "Agregar vehículo", también en el estado "Sin vehículos" | `plus` |
| "Mis vehículos" | Tarjeta de vehículo, a la derecha | `chevron-right` |
| Pantalla del vehículo y "Mi perfil" | "Mis vehículos" para volver (reemplaza "←") | `arrow-left` |
| Pantalla del vehículo | "Agregar service", también en el estado "Sin services" | `plus` |
| Pantalla del vehículo | "Descargar libreta" | `file-down` |
| Pantalla del vehículo | "Limpiar filtros", al lado de "Mostrando X de Y services" y en el estado "Sin resultados" | `x` |
| Pantalla del vehículo | "Corregir patente" | `pencil` |
| Pantalla del vehículo | "Eliminar vehículo", en rojo | `trash-2` |
| "Mi perfil" | "Cambiar email" y "Cambiar contraseña" | `pencil` |
| "Mi perfil" | "Eliminar cuenta", en rojo | `trash-2` |
| Paginador, desde 640 px | "Anterior", con el ícono a la izquierda | `chevron-left` |
| Paginador, desde 640 px | "Siguiente", con el ícono a la derecha | `chevron-right` |
| Búsqueda | Dentro del campo, a la izquierda | `search` |
| Filtro por año | Dentro del campo, a la izquierda | `calendar` |
| Filtro por año | Dentro del campo, a 16 px del borde derecho. La dibuja Guantera, no el dispositivo (aclaraciones del 2026-12-01 de v4 y del 2026-12-07). La lista abierta la sigue dibujando el dispositivo. Con la lista abierta apunta hacia arriba, en los navegadores que avisan que está abierta (aclaración del pedido del dueño) | `chevron-down` |
| Campo "Fecha" | Dentro del campo, a la derecha. Tocarlo es lo mismo que tocar el campo (aclaración del 2026-12-07) | `calendar` |
| Línea de error de un campo | Antes del mensaje, de 16 px y en rojo | `circle-alert` |
| Avisos | A la izquierda del texto, en blanco | `circle-check` |
| Mensajes en rojo: los fijos de la pantalla, como "Este vehículo fue eliminado desde otro dispositivo."; los que aparecen al lado de los botones de las ventanas y de las pantallas sin sesión; el de debajo del encabezado cuando no se puede cerrar la sesión (CL27 de v6); y "Tu sesión se cerró. Iniciá sesión de nuevo." | A la izquierda del texto, de 20 px y en rojo (aclaración del 2026-12-07) | `circle-alert` |
| Confirmaciones "¿Eliminar este service?" y "¿Eliminar AB 123 CD?" | Arriba del título, de 32 px y en rojo | `triangle-alert` |

**Estados vacíos y de error** (RN9 de v4) **y pantallas de los enlaces** (FR-007 de v4 y RN4 y RN6 de v6), con el ícono de 32 px en gris arriba del título:

| Estado | Ícono de Lucide |
| --- | --- |
| Sin vehículos | `car` |
| Sin services | `wrench` |
| Sin resultados | `search-x` |
| Página no encontrada | `file-question-mark` |
| Sin conexión al cargar | `wifi-off` |
| "Este enlace ya no sirve", del enlace de recuperación, de confirmación y de cambio de email | `link-2-off` |
| "Email actualizado" | `mail-check` |
| "No se pudo cambiar el email" (aclaración del 2026-12-07) | `mail-x` |

- **Alineación**: en las dos confirmaciones y en las pantallas de los enlaces, el ícono, el título y el texto van centrados, como en los estados vacíos. "Guantera" y el lema de las pantallas de los enlaces siguen a la izquierda, y los botones quedan donde están (RN5 de v4) (aclaración del 2026-12-07).
- **Íconos dentro de un campo**: no son botones. No reciben el foco, no se anuncian y tocarlos es lo mismo que tocar el campo (CL9).
- **Subrayado**: en los botones y enlaces de texto con ícono, como "Corregir patente" o "Mis vehículos", el subrayado va solo debajo del texto, nunca debajo del ícono. Cuándo se subraya sigue el criterio de v5.

#### RN5. Foto genérica

- Es el círculo #DCDDE1 de RN1 de v6, con el ícono `user-round` en #5C6370 en el centro (aclaración del 2026-12-07).
- En el encabezado, la foto mide 32 px y el ícono, 20 px. En "Mi perfil", la foto mide 96 px y el ícono, 56 px (aclaración del 2026-12-07).
- El resto de RN1 de v6 no cambia: es la misma para todas las cuentas, no se puede cambiar, es decorativa y la silueta sobre el círculo da 4,4 a 1.

#### RN6. Adaptación

- **Paginador en el celular** (menos de 640 px):
  - Va en una sola fila: la flecha de "Página anterior" a la izquierda, "Página X de Y" al centro y la flecha de "Página siguiente" a la derecha.
  - En la primera y en la última página falta una flecha. Su lugar queda vacío, así que "Página X de Y" no se mueve (RN1 de v5).
  - Con la letra grande, "Página X de Y" puede pasar a dos renglones, y las flechas siguen en la misma fila (CL5).
  - Si ni en dos renglones entra entre las flechas, como a 320 px con la letra al 200 %, "Página X de Y" va en su propia fila, arriba. Las flechas quedan debajo, una en cada borde, y la que falta deja su lugar vacío, como en la fila (CL5).
- **Paginador desde 640 px**: las flechas van con "Anterior" y "Siguiente", en una fila, como en v5.
- **Globos**: solo en los dispositivos con mouse, como una computadora o una tablet con mouse (RN3).
- **Alto contraste**: en el modo de alto contraste de Windows, los íconos toman el color del texto del sistema y siguen viéndose (CA23, CL17).
- **Ancho**: desde 320 px de ancho no hay desplazamiento de costado, también con la letra al 200 %.

#### RN7. Rendimiento

- Los íconos vienen con Guantera y no se descargan aparte. Así se ven al mismo tiempo que el texto, sin cuadros vacíos ni parpadeo, también con una conexión lenta (CA24).
- Los tiempos de v2 a v6 no cambian.

### Textos de la interfaz

Siguen vigentes todos los textos de v1 a v6, salvo los que esta tabla agrega o reemplaza.

| Situación | Texto |
| --- | --- |
| Lápiz de la tarjeta de service (lector de pantalla y globo) | Editar service del [fecha] a [kilometraje]. Por ejemplo: Editar service del 15/03/2026 a 45.000 km. Reemplaza "Editar" |
| Tacho de la tarjeta de service (lector de pantalla y globo) | Eliminar service del [fecha] a [kilometraje]. Reemplaza "Eliminar" |
| Ojo de los campos de contraseña (lector de pantalla y globo) | Mostrar contraseña — Ocultar contraseña. Reemplazan "Mostrar" y "Ocultar" |
| X de las ventanas (lector de pantalla y globo) | Cerrar |
| Flechas del paginador en el celular (lector de pantalla y globo) | Página anterior — Página siguiente. Desde 640 px siguen "Anterior" y "Siguiente" |
| Botón de la cuenta (globo) | Menú de la cuenta, el mismo nombre que anuncia el lector de pantalla desde v6 |
| Volver a "Mis vehículos" | Mis vehículos, con la flecha hacia la izquierda de Lucide. Reemplaza el carácter "←" |

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Al recorrer todas las pantallas, ventanas, confirmaciones, estados, avisos y mensajes, cada ícono que se ve está en RN3, RN4 o RN5 y es de Lucide, de línea y con el mismo grosor. No hay ningún emoji, ningún "+", "›", "←" o "▾" usado como ícono, y ningún ícono en los lugares de RN2. _(CA1, CA2, CA3, FR-001, FR-002)_
- **SC-002**: Solo los seis botones de RN3 muestran únicamente un ícono. Con TalkBack o VoiceOver, cada uno se anuncia con su nombre de RN3, y ningún ícono que va con texto se anuncia. _(CA8, CA10, FR-003, FR-004, FR-007)_
- **SC-003**: En una computadora, cada botón de RN3 muestra su globo completo y dentro de la pantalla a los 0,5 segundos de dejar el mouse encima, y enseguida al llegar con Tab, también cerca de los cuatro bordes. En un celular, tocar esos botones nunca muestra un globo. _(CA7, CA9, CA13)_
- **SC-004**: En un celular de 320 px, el paginador ocupa una sola fila en todas las páginas, con la letra normal y con la "Grande". Con la letra al 200 %, "Página X de Y" va arriba de las flechas, en un renglón, y nada se desplaza de costado. En la computadora muestra "Anterior" y "Siguiente" con sus flechas. _(CA12, CL5)_
- **SC-005**: En el modo de alto contraste de Windows se ven todos los íconos. Un verificador de contraste encuentra solo colores de RN1 de v4, y cada ícono da al menos 3 a 1 contra su fondo, como pide WCAG para un elemento gráfico. _(CA23, RN1)_
- **SC-006**: Con la letra del navegador en "Grande" y al 200 %, los íconos crecen con el texto y siguen centrados a lo alto con él, y a 320 px de ancho nada se desplaza de costado. _(CA4, RN6)_
- **SC-007**: Con "Slow 4G", como en SC-008 de v4, al abrir cualquier pantalla no se ve ningún cuadro vacío ni ningún ícono que aparezca después del texto, y los tiempos de v2 a v6 se siguen cumpliendo. _(CA24, RN7)_
- **SC-008**: Las siete ventanas se cierran con la X igual que con "Cancelar", también mientras guardan. Las dos confirmaciones muestran el triángulo y no tienen X. _(CA11, CA20, CL2)_
- **SC-009**: La libreta descargada es igual a la de v6: sin íconos ni emojis. _(CA5, FR-006)_
- **SC-010**: Los criterios CA1–CA24 de esta spec y los de v1 a v6 que siguen vigentes se cumplen al usar la aplicación como lo haría el dueño, desde un celular y desde una computadora.

## Assumptions

- Siguen valiendo los supuestos de v1 a v6:
  - los navegadores;
  - el celular de referencia, con datos móviles 4G;
  - la conexión a internet, necesaria para usar Guantera;
  - quien recibe la libreta;
  - el servicio de envío de emails;
  - el sistema visual de v4, con los cambios de v5 y v6.
- **Datos**: v7 no pide ni guarda ningún dato nuevo. Solo cambia cómo se ve y cómo se anuncia Guantera (principio 5 de la constitución). Por eso esta spec no tiene la sección Key Entities.
- **Colores**: son los de RN1 de v4, no los de la descripción, que eran de la paleta anterior (aclaración del 2026-12-07).
- **El globo** cumple WCAG 1.4.13 (contenido al pasar el mouse o con el foco):
  - se cierra con Escape;
  - no se va al pasar el mouse sobre él;
  - queda a la vista hasta que el mouse sale, el botón pierde el foco o se aprieta Escape.

  No aparece en el botón de la cuenta con el menú abierto, porque taparía el menú (CL6, CL7, CL8).
- **Los mismos botones llevan el mismo ícono** en todos los lugares donde aparecen. Por ejemplo, "Agregar vehículo" y "Agregar service" llevan el signo más también en los estados vacíos, y "Limpiar filtros" lleva la X también en "Sin resultados" (CL14).
- **Subrayado**: en los botones y enlaces de texto con ícono, va solo debajo del texto, como el de "← Mis vehículos" desde la aclaración del 2026-12-01 de v4.
- **Paginador con la letra grande**: "Página X de Y" puede pasar a dos renglones, con las flechas en la misma fila. Si ni así entra, va arriba de ellas (CL5).
- **Pista y avisos de límite**: no llevan ícono. Solo lo lleva el error, que es lo que pide atención.
- **Los íconos vienen con Guantera**: no se piden a otro servicio, así que se ven con el texto, también con una conexión lenta (RN7). La licencia ISC de Lucide permite usarlos sin costo, y se cita junto a las licencias de las tipografías.
- **Título de las ventanas**: pasa de renglón antes de llegar a la X (CL11).
- **Pendientes de v6**: pasan a esta versión, y las tareas de esta versión los incluyen. Las verificaciones se hacen sobre v7. Son T069–T077 y T079–T121 de [tasks.md de v6](../006-mi-perfil/tasks.md), con lo que les falta según su lista "Pasa a la próxima spec":
  - el celular real (Android e iPhone), con Atrás y el gesto de Atrás;
  - TalkBack y VoiceOver;
  - el throttling real y la opción de reducir el movimiento del sistema;
  - dos dispositivos reales;
  - los tiempos en el celular de referencia;
  - el email en Gmail y en Outlook, en producción;
  - la prueba de 1.000 dueños;
  - los gestores de contraseñas y el teclado del celular;
  - Lighthouse y el modo oscuro del dispositivo;
  - Firefox y Safari;
  - las libretas, revisadas con Acrobat Reader;
  - producción: los encabezados, el proxy, las copias, el monitoreo y el servicio de emails real;
  - la revisión de FR-011 de v2;
  - la revisión antes de cada commit;
  - los 48 px con pantalla táctil y la letra grande en el celular real;
  - T069 de v3 (la herramienta que detecta pedidos repetidos todavía no ve las rutas de la API).

  El subrayado de "Editar" en el celular deja de verificarse, porque "Editar" pasa a ser el lápiz.

### Fuera de alcance

- Emojis.
- Íconos de otra familia, con relleno o de colores.
- Íconos junto a datos, en títulos o en los botones de RN2.
- Íconos en la libreta.
- Un logo de Guantera.
- Íconos según el tipo de vehículo. Guantera no pide el tipo.
- Íconos animados.
- Elegir o personalizar los íconos.
- Un botón para borrar la búsqueda dentro del campo.
- La X en las confirmaciones y el triángulo en "Eliminar tu cuenta" (aclaración del 2026-12-07).
- Abrir el calendario del navegador en la computadora desde el campo "Fecha" (aclaración del 2026-12-07).
- Globos en los botones que tienen texto o en el celular.
- Todo lo que ya estaba fuera de alcance en v1 a v6. Son:
  - **Cuenta y acceso**:
    - pagos y planes;
    - usar Guantera sin conexión o sin cuenta;
    - iniciar sesión con Google, Facebook u otros servicios;
    - verificación en dos pasos;
    - ver o cerrar una por una las sesiones de otros dispositivos;
    - pedir nombre, apellido, teléfono u otros datos personales;
    - pasar a la cuenta los datos de v1;
    - transferir el historial de una patente a otra cuenta;
    - ver los cambios de otro dispositivo sin actualizar la pantalla;
    - una página de privacidad o de términos;
    - avisos por email de inicios de sesión o de cambios de contraseña;
    - avisar al email anterior cuando se cambia el email;
    - guardar en la cuenta el email con el que se creó o los emails anteriores;
    - cancelar un cambio de email pendiente;
    - preferencias: idioma, tema o notificaciones;
    - otras opciones en el menú de la cuenta además de "Mi perfil" y "Cerrar sesión".
  - **Vehículos**:
    - más de 20 vehículos por cuenta;
    - ponerle un nombre o apodo a un vehículo;
    - ordenar, buscar o filtrar vehículos;
    - un selector para pasar de un vehículo a otro sin volver a "Mis vehículos";
    - recordar el último vehículo que se vio;
    - compartir un vehículo con otra cuenta;
    - otros datos del vehículo;
    - verificar la patente en un registro oficial.
  - **Services**:
    - mover un service de un vehículo a otro;
    - importar datos;
    - otros datos del service;
    - recordatorios;
    - totales, estadísticas o comparaciones;
    - buscar en otros datos del service además de "Qué se hizo";
    - filtrar por rango de fechas, kilometraje o costo;
    - ordenar los services de otra forma;
    - recordar la búsqueda o el filtro (salvo el año, que va en la dirección de la pantalla del vehículo).
  - **Listas**:
    - números de página para saltar a una página puntual, o botones de primera y última página;
    - elegir cuántos vehículos o services se ven por página;
    - desplazamiento infinito o botón "Cargar más";
    - recordar la página al volver a entrar a una pantalla (salvo con Atrás, al actualizar o con un enlace copiado);
    - paginar otras listas o la libreta.
  - **Libreta**:
    - una libreta con varios vehículos;
    - una libreta solo con los services filtrados;
    - cambiar el contenido de la libreta;
    - compartir la libreta desde la app;
    - la accesibilidad de la libreta PDF.
  - **Diseño e idioma**:
    - modo oscuro, elegir colores o temas;
    - cambiar la foto de perfil, subir una propia o mostrar iniciales;
    - logo, ilustraciones o fotos;
    - elementos 3D, parallax, sonidos o animaciones decorativas;
    - otros idiomas o monedas.
