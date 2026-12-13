# Feature Specification: Guantera v10 — Barra de acciones del vehículo

**Feature Branch**: `010-acciones-vehiculo`

**Created**: 2026-12-12

**Status**: Draft

**Input**: User description: "Especificación: Guantera v10. Junta todas las acciones de la pantalla de un vehículo en una sola barra, arriba de la lista: "Agregar service", "Actualizar kilometraje" y "Descargar libreta" a la vista, y "Corregir patente" y "Eliminar vehículo" en un menú "Más acciones" dentro de la misma barra. Incluye objetivo, usuarios, HU1–HU3, RF1–RF5, RN1–RN5, CA1–CA14, CL1–CL4, los cambios sobre v1 a v9 y lo que queda fuera de alcance."

**Base**: esta spec cambia [Guantera v4](../004-diseno-busqueda/spec.md), [Guantera v6](../006-mi-perfil/spec.md), [Guantera v7](../007-iconos/spec.md) y [Guantera v9](../009-kilometraje-actual/spec.md), y deja como están [Guantera v1](../001-libreta-services/spec.md), [Guantera v2](../002-cuentas-sincronizacion/spec.md), [Guantera v3](../003-varios-vehiculos/spec.md), [Guantera v5](../005-listas-paginadas/spec.md) y [Guantera v8](../008-mantenimiento-tecnico/spec.md). Todo lo de v1 a v9 sigue vigente salvo lo que indica la sección [Cambios sobre v1 a v9](#cambios-sobre-v1-a-v9). Las referencias a las otras specs dicen siempre "de v1" a "de v9" (por ejemplo, "RN3 de v6"). Sin esa aclaración, el número es de esta spec.

Como en v4 a v9, las medidas en px corresponden al tamaño de letra normal del navegador, que es de 16 px, y los colores son los de RN1 de v4. En esta spec, "celular" es menos de 640 px de ancho, "tablet" va de 640 a 1.023 px y "computadora" es desde 1.024 px, como en RN3 de v4.

## Clarifications

### Session 2026-12-12

Preguntas hechas antes de redactar la spec, a pedido del dueño.

- Q: Hoy (v9) van la patente, debajo "3 services" y "Último: …", y después la tarjeta "Kilometraje actual". RN4 de la descripción dice "Debajo, la cantidad de services y el último service, como en v4", y RF1 nombra primero el kilometraje. ¿En qué orden van los datos? → A: Como en v9. La cantidad y el último service siguen debajo de la patente, y después va la tarjeta del kilometraje, ya sin botón. Es el lugar que tienen desde v4, y lo único que cambia en los datos es que la tarjeta pierde su botón. Queda en FR-001 y RN4.
- Q: La descripción trae dos valores que cambiaron: CA3 dice que "Agregar service" es "verde con fondo", y RN2 pone la barra a 24 px de los datos y de la búsqueda. El botón principal es azul patente #0B3A8E desde v4, y RN4 de v4 separa los bloques de la pantalla 24 px en el celular y la tablet y 32 px en la computadora. ¿Qué valores se usan? → A: Los vigentes. "Agregar service" es azul patente con fondo, y la barra queda a 24 px de los datos y de la búsqueda en el celular y la tablet, y a 32 px en la computadora, como los demás bloques de la pantalla. Queda en RN1, RN2 y el escenario 3 de la User Story 1.
- Q: CL2 de la descripción dice que, si el vehículo se eliminó desde otro dispositivo, "al elegir una opción" de "Más acciones" se ve el aviso. Hoy, "Corregir patente" y "Eliminar vehículo" abren su ventana o su confirmación sin consultar la cuenta, y el aviso aparece al tocar "Guardar" (RN5 de v3). ¿Cuándo aparece? → A: Como hoy. Al elegir la opción se abre la ventana o la confirmación de siempre. Lo que pasa con el vehículo eliminado se ve al tocar "Guardar" o "Eliminar vehículo", como en RN5 de v3, y no se guarda nada. Así cada acción hace lo mismo que antes (FR-005). Queda en CL2 y en el escenario 4 de la User Story 4.
- Q: En el celular, "Descargar libreta" dice "Libreta" en media fila. Mientras se prepara la libreta, hoy el botón dice "Preparando libreta…", que en media fila de un celular de 390 px no entra en un renglón (RN5 de v4 pide un solo renglón con la letra normal). ¿Qué dice en el celular? → A: "Preparando…", y el lector de pantalla anuncia "Preparando libreta…", como hoy. En la tablet y en la computadora sigue diciendo "Preparando libreta…". Queda en RN2 y en los textos de la interfaz.
- Q: En un vehículo sin services, la barra muestra solo "Actualizar kilometraje" y "Más acciones", en una fila. En el celular y la tablet, ¿qué ancho tiene "Actualizar kilometraje" y qué dice? → A: Ocupa todo el ancho menos el de "Más acciones", como "Agregar service" en la fila 1, y dice "Actualizar kilometraje", porque entra. En la computadora tiene el ancho de su texto. Queda en RN5.

### Session 2026-12-12 (clarify)

Preguntas de `/speckit-clarify`.

- Q: En el celular y la tablet, la barra va en dos filas: arriba "Agregar service" y "Más acciones", abajo "Kilometraje" y "Libreta". ¿En qué orden pasa el foco con Tab y lee el lector de pantalla en esos anchos? → A: En el orden en que se ven, de izquierda a derecha y de arriba abajo: "Agregar service", "Más acciones", "Actualizar kilometraje" y "Descargar libreta". En la computadora, el de RN1, que es también el que se ve. Así el foco nunca salta hacia atrás en la pantalla. Queda en RN2, CL7 y el escenario 1 de la User Story 4.
- Q: Mientras el menú "Más acciones" está abierto, ¿cómo se ve su botón? → A: Conserva el fondo #EDEEF1 que toma al pasar el mouse o presionarlo, mientras el menú esté abierto. Marca qué botón abrió el menú sin sumar colores ni estilos. Queda en RN1 y en el escenario 1 de la User Story 2.
- Q: En el menú, al pasar el mouse o con el foco del teclado, cada opción toma fondo #EDEEF1. ¿"Eliminar vehículo", que está en rojo #B3261E, cambia de color? → A: Sí. Con el fondo #EDEEF1, el texto y el tacho pasan a #8C1D18, como el tacho de la tarjeta de service (RN3 de v7) y los botones de peligro en texto (RN5 de v4). "Corregir patente" sigue en tinta. Queda en RN3.

### Session 2026-12-12 (analyze)

Decisiones de `/speckit-analyze`, tomadas por el dueño con la opción recomendada.

- Q: En el celular, si los dos botones de la fila 2 entran en un renglón pero el texto de uno no entra en su mitad (por ejemplo, a 320 px con la letra un poco agrandada), ¿quedan de anchos distintos o pasan uno debajo del otro? → A: Pasan uno debajo del otro, a todo el ancho. Siempre quedan mitad y mitad o uno debajo del otro, nunca de anchos distintos. Queda en RN2 y CL3.
- Q: Si la pantalla es tan baja que el menú "Más acciones" no entra ni debajo ni arriba del botón, ¿qué pasa? → A: Se abre del lado con más lugar, abajo si empatan, y lo que no se ve se alcanza desplazando la pantalla, porque el menú se mueve con su botón. Queda en RN3 y CL14.

## User Scenarios & Testing _(mandatory)_

### Contexto y usuarios

Hoy, en la pantalla de un vehículo, las acciones están repartidas en tres lugares:

- "Agregar service" y "Descargar libreta", como botones arriba de la lista.
- "Actualizar kilometraje", dentro de la tarjeta del kilometraje actual.
- "Corregir patente" y "Eliminar vehículo", al final de todo, debajo de la lista y del paginador.

Para corregir la patente hay que bajar hasta el final, y el dueño no ve de un vistazo todo lo que puede hacer con su vehículo.

Guantera v10 junta todas las acciones del vehículo en una sola barra, arriba de la lista. Las de todos los días quedan a la vista. Las que se usan poco, y la de eliminar, van en un menú "Más acciones" dentro de la misma barra. Así siguen juntas sin cargar la pantalla, y eliminar sigue siendo difícil de tocar sin querer.

- **Dueño de vehículos**: el mismo de v9. Conoce el botón "⋯" de otras apps como el lugar donde están las demás opciones.
- **Dueño que usa teclado o lector de pantalla**: necesita llegar a todas las acciones en orden, y que el menú se anuncie.

Usos reales:

- Mira el tablero, entra a su auto y actualiza el kilometraje con el botón que está al lado de "Agregar service".
- Se equivocó en la patente. Toca "Más acciones", arriba, y elige "Corregir patente", sin bajar hasta el final.
- Vendió el auto. "Eliminar vehículo" está en el mismo menú, separado y en rojo, y pide confirmación como siempre.

### User Story 1 - Las acciones de todos los días, a mano (Priority: P1)

(HU1, HU2) En la pantalla de un vehículo, entre los datos y la búsqueda, el dueño encuentra "Agregar service", "Actualizar kilometraje" y "Descargar libreta" juntos, con "Más acciones" al final de la misma barra. Debajo de la lista no queda ninguna acción.

**Why this priority**: Es el cambio que se ve. Pone a mano las tres acciones que más se usan, incluido el kilometraje, que hoy está dentro de su tarjeta.

**Independent Test**: Abrir un vehículo con services en la computadora, en una tablet y en un celular de 390 px y de 320 px, mirar la barra y usar cada uno de sus tres botones.

**Acceptance Scenarios**:

1. **Dado** un vehículo con services, **cuando** se abre su pantalla, **entonces** se ven, en este orden, "Mis vehículos", la patente con la cantidad de services y el último service, la tarjeta "Kilometraje actual" sin botón, la barra con "Agregar service", "Actualizar kilometraje", "Descargar libreta" y "Más acciones", la búsqueda y el filtro por año, y las tarjetas de los services con el paginador. _(CA1, FR-001)_
2. **Dado** esa pantalla, **cuando** se baja hasta el final, **entonces** debajo de la lista y del paginador no hay ninguna acción: ni "Corregir patente", ni "Eliminar vehículo", ni la línea que los separaba. _(CA2, FR-002)_
3. **Dado** una computadora, **cuando** se mira la barra, **entonces** los cuatro botones están en una fila, en ese orden, alineados a la izquierda, a 8 px uno de otro y cada uno del ancho de su texto. Solo "Agregar service" es azul patente con fondo; "Actualizar kilometraje", "Descargar libreta" y "Más acciones" son blancos con borde gris. La barra está a 32 px de los datos y de la búsqueda. _(CA3, RN1, RN2, aclaración del 2026-12-12)_
4. **Dado** un celular de 390 px, **cuando** se mira la barra, **entonces** la primera fila tiene "Agregar service" a todo el ancho menos el de "Más acciones", que va a su derecha. La segunda fila tiene "Kilometraje" y "Libreta", mitad y mitad, a 8 px de la primera. La barra está a 24 px de los datos y de la búsqueda, y no hay desplazamiento de costado. _(CA4, RN2)_
5. **Dado** una tablet, **cuando** se mira la barra, **entonces** tiene las mismas dos filas que el celular, pero la segunda dice "Actualizar kilometraje" y "Descargar libreta". _(RN2)_
6. **Dado** el celular, **cuando** se llega con TalkBack o VoiceOver a "Kilometraje" y a "Libreta", **entonces** se anuncian "Actualizar kilometraje" y "Descargar libreta". _(CA5, RN2)_
7. **Dado** la tarjeta "Kilometraje actual", **cuando** se mira, **entonces** muestra la etiqueta, el valor y "Actualizado el …", o "Sin cargar", y no tiene ningún botón. _(CA11, RN4)_
8. **Dado** la barra, **cuando** se toca "Actualizar kilometraje" (o "Kilometraje" en el celular), **entonces** se abre la misma ventana de v9, con la dirección `#/vehicles/{vehículo}/mileage`. Al guardar o al cerrarla, el foco vuelve a ese mismo botón de la barra. _(CA11, FR-005)_
9. **Dado** la barra, **cuando** se toca "Agregar service", **entonces** se abre la misma ventana de v4. **Cuando** se toca "Descargar libreta", se descarga la misma libreta de v9, y mientras se prepara el botón dice "Preparando libreta…", o "Preparando…" en el celular. _(FR-005, RN2, aclaración del 2026-12-12)_

---

### User Story 2 - Corregir la patente y eliminar el vehículo desde "Más acciones" (Priority: P1)

(HU3) El dueño toca "Más acciones", arriba, y elige "Corregir patente" o "Eliminar vehículo". Las dos opciones hacen lo mismo que antes, pero están guardadas en un menú, y eliminar va aparte y en rojo.

**Why this priority**: Es la otra mitad del cambio. Sin el menú, corregir la patente y eliminar el vehículo quedarían sin lugar en la pantalla.

**Independent Test**: En un vehículo con services, abrir "Más acciones" con el mouse, con el dedo y con el teclado; elegir cada opción y cerrar lo que se abrió de todas las formas posibles; abrir el menú cerca del borde de abajo y en un celular de 320 px.

**Acceptance Scenarios**:

1. **Dado** la pantalla de un vehículo, **cuando** se toca "Más acciones", **entonces** se abre un menú debajo del botón, alineado a su borde derecho, con "Corregir patente" y su lápiz en tinta, una línea divisoria y "Eliminar vehículo" con su tacho en rojo. Mientras el menú está abierto, el botón tiene fondo #EDEEF1. _(CA6, RN1, RN3, aclaración del 2026-12-12)_
2. **Dado** el menú abierto, **cuando** se elige "Corregir patente", **entonces** el menú se cierra y se abre la misma ventana "Corregir patente" de antes, con la dirección `#/vehicles/{vehículo}/edit`. Al cerrarla con "Cancelar", la X, Escape o Atrás, o al guardar, el foco vuelve a "Más acciones". _(CA7, FR-005, RN3)_
3. **Dado** el menú abierto, **cuando** se elige "Eliminar vehículo", **entonces** el menú se cierra y se abre la misma confirmación de RN8 de v4, "¿Eliminar AB 123 CD?". Al tocar "Cancelar", no se elimina nada y el foco vuelve a "Más acciones". Al confirmar, se elimina y se vuelve a "Mis vehículos" con el aviso "Vehículo eliminado.", como en v4. _(CA8, FR-005, RN3)_
4. **Dado** el menú abierto, **cuando** se aprieta Escape, se toca Atrás o se toca un lugar vacío de la pantalla, **entonces** el menú se cierra sin hacer nada y se sigue en la misma pantalla. Con Escape, el foco vuelve a "Más acciones". _(CA9, RN3)_
5. **Dado** el menú abierto, **cuando** se toca "Agregar service" u otro botón de la pantalla, **entonces** el menú se cierra y, con ese mismo toque, pasa lo que se tocó, como con el menú de la cuenta (CL7 de v6). _(RN3)_
6. **Dado** una computadora, **cuando** se deja el mouse medio segundo sobre "Más acciones", **entonces** aparece el globo "Más acciones". Con el menú abierto, el globo no aparece. _(CA13, RN3)_
7. **Dado** "Más acciones" cerca del borde de abajo de la pantalla, **cuando** se abre el menú, **entonces** se abre arriba del botón y se ve completo. _(CL1, RN3)_
8. **Dado** un celular de 320 px, **cuando** se abre el menú, **entonces** se ve completo, sin quedar cortado por ningún borde de la pantalla. _(CA14, RN3)_

---

### User Story 3 - Vehículo sin services (Priority: P2)

Un vehículo recién agregado todavía no tiene services. La barra muestra solo lo que se puede hacer con él, y el estado "Sin services" sigue ofreciendo "Agregar service".

**Why this priority**: Es el caso de todo vehículo nuevo. Depende de la barra de la User Story 1.

**Independent Test**: Agregar un vehículo, mirar su pantalla en el celular, la tablet y la computadora, usar la barra y cargar el primer service.

**Acceptance Scenarios**:

1. **Dado** un vehículo sin services, **cuando** se abre su pantalla, **entonces** la barra muestra solo "Actualizar kilometraje" y "Más acciones", en una fila, y debajo está el estado "Sin services" con su botón "Agregar service". No se ven "Agregar service" ni "Descargar libreta" en la barra. _(CA12, RN5)_
2. **Dado** ese vehículo en el celular o en la tablet, **cuando** se mira la barra, **entonces** "Actualizar kilometraje" ocupa todo el ancho menos el de "Más acciones", que va a su derecha, y dice "Actualizar kilometraje", también en el celular. En la computadora, tiene el ancho de su texto. _(RN5, aclaración del 2026-12-12)_
3. **Dado** ese vehículo, **cuando** se carga su primer service desde el estado "Sin services", **entonces** la barra pasa a tener los cuatro botones de RN1, como en la User Story 1. _(RN5)_
4. **Dado** ese vehículo, **cuando** se abre "Más acciones", **entonces** tiene las mismas dos opciones, que hacen lo mismo que con services. _(RN3, RN5)_

---

### User Story 4 - Con teclado, lector de pantalla, letra grande y dos dispositivos (Priority: P3)

Los casos menos frecuentes funcionan igual que el resto de Guantera.

**Why this priority**: Son reglas que ya rigen en v4 a v9, aplicadas a la barra y al menú nuevos.

**Independent Test**: Recorrer la barra y el menú solo con el teclado y con TalkBack o VoiceOver, mirar la barra con la letra al 200 % en un celular de 320 px, abrir los dos menús uno después del otro y eliminar el vehículo desde otro dispositivo con la pantalla abierta.

**Acceptance Scenarios**:

1. **Dado** la pantalla de un vehículo con services en la computadora, **cuando** se recorre con Tab, **entonces** el foco pasa por "Agregar service", "Actualizar kilometraje", "Descargar libreta" y "Más acciones", en ese orden, y después llega a la búsqueda. En el celular y la tablet, el orden es el que se ve: "Agregar service", "Más acciones", "Kilometraje" y "Libreta" (o "Actualizar kilometraje" y "Descargar libreta" en la tablet), y el lector de pantalla los lee en ese mismo orden. Enter sobre "Más acciones" abre el menú con el foco en "Corregir patente", y la flecha abajo pasa a "Eliminar vehículo". _(CA10, RN2, RN3, aclaración del 2026-12-12)_
2. **Dado** TalkBack o VoiceOver, **cuando** se llega a "Más acciones", **entonces** se anuncia "Más acciones para AB 123 CD", como un botón que abre un menú, y si el menú está abierto o cerrado. Al abrirlo, se anuncian el menú y sus dos opciones. _(RN3)_
3. **Dado** un celular de 320 px con la letra al 200 %, **cuando** se mira la barra, **entonces** "Kilometraje" y "Libreta" pasan uno debajo del otro si no entran uno al lado del otro, en el mismo orden y a todo el ancho. Nada se desplaza de costado y ningún texto se corta. _(CL3, RN2)_
4. **Dado** el vehículo abierto en el celular y eliminado desde la computadora, **cuando** el celular abre "Más acciones" y elige "Corregir patente", **entonces** se abre la ventana de siempre, y al tocar "Guardar" se ve "Este vehículo fue eliminado desde otro dispositivo." y se vuelve a "Mis vehículos", como en RN5 de v3. Si en cambio elige "Eliminar vehículo" y confirma, vuelve a "Mis vehículos" sin mensaje de error, como en CL14 de v3. _(CL2, aclaración del 2026-12-12)_
5. **Dado** el menú de la cuenta abierto, **cuando** se toca "Más acciones", **entonces** se cierra el menú de la cuenta y se abre el de "Más acciones". Al revés pasa lo mismo. Nunca hay dos menús abiertos. _(CL4, RN3)_

---

### Edge Cases

Los casos CL1 a CL4 son los de la descripción. Del CL5 en adelante salen de las aclaraciones y los supuestos.

- **CL1** — Se abre "Más acciones" cerca del borde de abajo de la pantalla: el menú se abre hacia arriba, completo (RN3).
- **CL2** — El vehículo se eliminó desde otro dispositivo con la pantalla abierta: al elegir una opción del menú, se abre la ventana o la confirmación de siempre. Al tocar "Guardar" en "Corregir patente", se ve "Este vehículo fue eliminado desde otro dispositivo." y se vuelve a "Mis vehículos", como en RN5 de v3, sin guardar nada. Al confirmar "Eliminar vehículo", se vuelve a "Mis vehículos" sin mensaje de error, como en CL14 de v3 (aclaración del 2026-12-12).
- **CL3** — La letra del navegador está en "Grande" en el celular: si el texto de "Kilometraje" o de "Libreta" no entra en su mitad, pasan uno debajo del otro, en el mismo orden (RN2, aclaración del 2026-12-12, analyze).
- **CL4** — El menú de la cuenta está abierto y se toca "Más acciones": se cierra el menú de la cuenta y se abre el de "Más acciones", con el mismo toque. Nunca hay dos menús abiertos (RN3).
- **CL5** — Se toca "Más acciones" con su menú abierto: el menú se cierra, como el de la cuenta (RN3 de v6).
- **CL6** — Con el menú abierto, se toca Atrás: el menú se cierra sin salir de la pantalla. Otro Atrás sale de la pantalla como siempre, y Atrás nunca vuelve a abrir el menú (RN3 de v6).
- **CL7** — Con el menú abierto, se aprieta Tab: el menú se cierra y el foco sigue al elemento que va después de "Más acciones" (RN3 de v6): la búsqueda en la computadora, "Kilometraje" o "Actualizar kilometraje" en el celular y la tablet, y en un vehículo sin services, el "Agregar service" del estado "Sin services" (RN2).
- **CL8** — Se elige "Eliminar vehículo" y, al confirmar, no hay conexión: aparece "No se pudo guardar. Revisá tu conexión e intentá de nuevo.", como en v4, no se elimina nada y el foco vuelve a "Más acciones".
- **CL9** — Se abre "Corregir patente" desde su dirección, por ejemplo al actualizar la pantalla con la ventana abierta: se abre sobre la pantalla del vehículo, como en FR-005 de v4, y al cerrarla el foco va a "Más acciones".
- **CL10** — Se desplaza la pantalla con el menú abierto: el menú se mueve con su botón. El lado, arriba o abajo, se elige al abrirlo (RN3).
- **CL11** — En la computadora, la letra del navegador está agrandada y los cuatro botones no entran en una fila: los que no entran pasan a la fila siguiente, en el mismo orden, sin desplazamiento de costado (RN2).
- **CL12** — Mientras se prepara la libreta en el celular, el botón dice "Preparando…" y el lector de pantalla anuncia "Preparando libreta…"; el resto de la barra y "Más acciones" se pueden usar (RN2, aclaración del 2026-12-12).
- **CL13** — En un vehículo sin services, la barra queda en una fila también en el celular de 320 px, con "Actualizar kilometraje" a todo el ancho menos el de "Más acciones". Con la letra grande, el texto puede pasar a dos renglones, pero nunca se corta (RN5, RN5 de v4).
- **CL14** — La pantalla es tan baja que el menú no entra ni debajo ni arriba de "Más acciones", por ejemplo un celular acostado con la letra al 200 %: se abre del lado con más lugar, abajo si empatan, y lo que no se ve se alcanza desplazando la pantalla (RN3, aclaración del 2026-12-12, analyze).

## Requirements _(mandatory)_

### Cambios sobre v1 a v9

Todo lo de v1 a v9 se mantiene igual, salvo lo de esta tabla.

| Antes | En v10 |
| --- | --- |
| FR-004 de v4, con el cambio de v9: la pantalla del vehículo muestra "Mis vehículos", la patente con la cantidad y el último service, la tarjeta del kilometraje, los botones "Agregar service" y "Descargar libreta", la búsqueda y el filtro, las tarjetas de los services y, al final, separados por una línea, "Corregir patente" y "Eliminar vehículo". | El orden es el de FR-001: la barra de acciones va entre la tarjeta del kilometraje y la búsqueda, y al final no queda ninguna acción ni la línea (FR-002). |
| RN3 de v4: en el celular, "Agregar service" y "Descargar libreta" van uno debajo del otro, a todo el ancho; desde 640 px, uno al lado del otro, con el ancho de su texto. | La barra va en dos filas en el celular y la tablet, y en una fila en la computadora, desde 1.024 px (RN2). |
| RN4 de v4: 32 px antes y después de la línea del final de una pantalla, y 48 px en la computadora, con "Corregir patente" como ejemplo. | La pantalla del vehículo ya no tiene esa línea. Las demás pantallas no cambian. |
| RN5 de v4: "Corregir patente" es un botón de texto y "Eliminar vehículo", uno de peligro en texto, en la pantalla del vehículo. | Son opciones del menú "Más acciones", con el aspecto de las opciones del menú de la cuenta, y "Eliminar vehículo" en rojo (RN3). Sus ventanas, confirmaciones y avisos no cambian. |
| RN5 de v4: mientras se procesa, "Descargar libreta" dice "Preparando libreta…". | En el celular dice "Preparando…", y el lector de pantalla anuncia "Preparando libreta…". En la tablet y en la computadora no cambia (RN2). |
| FR-005 de v4: al cerrarse, una ventana devuelve el foco al botón que la abrió. | Para la ventana "Corregir patente" y la confirmación "¿Eliminar AB 123 CD?", ese botón es "Más acciones" (RN3). |
| RN3 de v6: el menú de la cuenta "es lo único de Guantera con sombra, porque flota sobre la pantalla". | El menú "Más acciones" también la lleva, porque también flota (RN3). Los dos menús nunca están abiertos a la vez (CL4). |
| RN3 de v7: lista cerrada de seis botones con solo un ícono, y el globo dice el mismo nombre que anuncia el lector de pantalla. | Se suma "Más acciones", con el ícono `ellipsis`. El lector de pantalla anuncia "Más acciones para AB 123 CD", y el globo dice "Más acciones" (RN3). |
| RN4 de v7 y de v9: `pencil` en "Corregir patente" y en "Actualizar kilometraje", y `trash-2` en "Eliminar vehículo", en la pantalla del vehículo. | "Corregir patente" y "Eliminar vehículo" conservan sus íconos dentro del menú. "Actualizar kilometraje" pasa a `gauge` (RN1). |
| FR-002 y RN4 de v9: la tarjeta del kilometraje tiene el botón de texto "Actualizar kilometraje", siempre subrayado (aclaración del 2026-12-09 de v9). | La tarjeta queda sin botón (RN4). "Actualizar kilometraje" pasa a la barra como botón secundario, sin subrayado (RN1). |
| RN2 de v9: al guardar el kilometraje, el foco vuelve a "Actualizar kilometraje". | Vuelve al botón de la barra, que en el celular dice "Kilometraje". |
| Verificaciones pendientes de v9: el resto de T046–T116 de su `tasks.md`. | Pasan a esta versión (Assumptions). |

### Functional Requirements

**Pantalla del vehículo**

- **FR-001** _(RF1)_: La pantalla de un vehículo debe mostrar, en este orden (aclaración del 2026-12-12):
  1. "Mis vehículos" para volver.
  2. La patente, con la cantidad de services y el último service debajo, como en v4.
  3. La tarjeta del kilometraje actual, sin botón (RN4).
  4. La barra de acciones (RN1).
  5. La búsqueda y el filtro por año, si el vehículo tiene services.
  6. Las tarjetas de los services y el paginador, o el estado "Sin services".
- **FR-002** _(RF2)_: Debajo de la lista y del paginador no debe haber ninguna acción ni la línea que antes separaba "Corregir patente" y "Eliminar vehículo".

**Barra de acciones**

- **FR-003** _(RF3)_: La barra debe mostrar los botones "Agregar service", "Actualizar kilometraje", "Descargar libreta" y "Más acciones", con la disposición de RN2. Sin services, solo "Actualizar kilometraje" y "Más acciones" (RN5).
- **FR-004** _(RF4)_: "Más acciones" debe abrir un menú con "Corregir patente" y "Eliminar vehículo", separados por una línea (RN3).
- **FR-005** _(RF5)_: Cada acción debe hacer lo mismo que en v9: abrir la misma ventana, con la misma dirección, la misma confirmación o la misma descarga, con los mismos avisos y mensajes. Elegir una opción del menú no consulta la cuenta antes de abrir la ventana o la confirmación (aclaración del 2026-12-12).
- **FR-006**: Al cerrar el menú con Escape, o al cerrar la ventana o la confirmación que se abrió desde él, el foco debe volver a "Más acciones" (RN3).
- **FR-007**: En el celular, los botones "Kilometraje" y "Libreta" deben anunciarse con su nombre completo, "Actualizar kilometraje" y "Descargar libreta", y "Preparando…", como "Preparando libreta…" (RN2).

**Dispositivos y accesibilidad**

- **FR-008**: Todo lo de esta spec debe cumplir FR-019 de v4:
  - se usa completo desde un celular de 320 px;
  - está en español de Argentina con voseo, con exactamente los textos de esta spec;
  - cumple WCAG 2.2 nivel AA, también con teclado, TalkBack, VoiceOver, el modo de alto contraste de Windows y la letra agrandada al 200 %.

### Reglas de negocio

#### RN1. Barra de acciones

| Orden | Botón | Tipo (RN5 de v4) | Ícono de Lucide |
| --- | --- | --- | --- |
| 1 | "Agregar service" | Principal | `plus` |
| 2 | "Actualizar kilometraje" | Secundario | `gauge` |
| 3 | "Descargar libreta" | Secundario | `file-down` |
| 4 | "Más acciones" (solo ícono) | Secundario | `ellipsis` |

- Las acciones van de la más usada a la menos usada, y "Más acciones" siempre va última, pegada a las demás. En el celular y la tablet, donde la barra tiene dos filas, va al final de la primera, al lado de "Agregar service" (RN2).
- Sigue habiendo un solo botón principal: "Agregar service", azul patente #0B3A8E con texto blanco (aclaración del 2026-12-12). Los secundarios son blancos, con borde gris y texto en tinta, como en RN5 de v4.
- "Más acciones" es un botón cuadrado, como las flechas del paginador (RN3 de v7): 48 × 48 px con pantalla táctil y 44 × 44 con mouse, blanco con borde gris, con los tres puntos de 20 px en tinta en el centro. Al pasar el mouse o presionarlo toma fondo #EDEEF1, y mientras su menú está abierto conserva ese fondo, para que se vea qué botón lo abrió (aclaración del 2026-12-12, clarify).
- Los íconos van a la izquierda del texto, a 8 px, como en RN1 de v7. Los botones con texto no llevan globo (RN3 de v7).
- La barra se ve en todos los estados de la lista: mientras carga, si no carga por falta de conexión y cuando una búsqueda no encuentra nada.
- Si no se puede descargar la libreta, el mensaje en rojo de v4, "No se pudo descargar la libreta. Revisá tu conexión e intentá de nuevo.", aparece justo debajo de la barra, como hoy aparece debajo de los botones.

#### RN2. Disposición según el ancho

- **Computadora (desde 1.024 px)**: los cuatro botones van en una sola fila, alineados a la izquierda, a 8 px uno de otro. Cada uno tiene el ancho de su texto. Si con la letra agrandada no entran en una fila, los que no entran pasan a la siguiente, en el mismo orden (CL11).
- **Celular y tablet (menos de 1.024 px)**: dos filas, a 8 px una de otra.
  - Fila 1: "Agregar service" ocupa todo el ancho menos el de "Más acciones" y los 8 px que los separan. "Más acciones" va a su derecha.
  - Fila 2: "Actualizar kilometraje" y "Descargar libreta", la mitad del ancho cada uno, a 8 px uno de otro.
- **Celular (menos de 640 px)**: los botones de la fila 2 dicen "Kilometraje" y "Libreta", para que entren, con los mismos íconos.
  - El lector de pantalla los anuncia con el nombre completo: "Actualizar kilometraje" y "Descargar libreta". El nombre que se anuncia contiene el texto que se ve, así que también funcionan con el control por voz, diciendo "Kilometraje" o "Libreta" (WCAG 2.5.3).
  - Mientras se prepara la libreta, "Libreta" dice "Preparando…", y el lector de pantalla anuncia "Preparando libreta…" (aclaración del 2026-12-12).
  - En la tablet y en la computadora dicen "Actualizar kilometraje", "Descargar libreta" y "Preparando libreta…".
- Si en una pantalla muy angosta, o con la letra grande, el texto de alguno de los dos botones de la fila 2 no entra en su mitad, pasan uno debajo del otro, a todo el ancho, en el mismo orden (CL3). Nunca quedan de anchos distintos (aclaración del 2026-12-12, analyze).
- Con la letra normal, el texto de cada botón va en un solo renglón desde 320 px. Con la letra agrandada puede pasar a dos renglones, pero nunca se corta (RN5 de v4).
- La barra está a 24 px de los datos de arriba y de la búsqueda en el celular y la tablet, y a 32 px en la computadora, como los demás bloques de la pantalla (RN4 de v4, aclaración del 2026-12-12).
- **Orden del foco y del lector de pantalla**: el que se ve, de izquierda a derecha y de arriba abajo, así el foco nunca salta hacia atrás en la pantalla (aclaración del 2026-12-12, clarify).
  - En la computadora: "Agregar service", "Actualizar kilometraje", "Descargar libreta" y "Más acciones", el orden de RN1.
  - En el celular y la tablet: "Agregar service", "Más acciones", "Actualizar kilometraje" y "Descargar libreta". Si la fila 2 pasa a dos filas, el orden no cambia.
  - Sin services, en todos los anchos: "Actualizar kilometraje" y "Más acciones" (RN5).
- Ejemplo en un celular de 390 px: "Agregar service" mide de ancho lo que queda al lado de "Más acciones", y "Kilometraje" y "Libreta" miden lo mismo cada uno.

#### RN3. Menú "Más acciones"

- **Funciona igual que el menú de la cuenta** (RN3 de v6):
  - Se abre al tocar o hacer clic en "Más acciones", no al pasar el mouse. Se abre al instante, sin esperas.
  - Abrirlo agrega un paso al historial, así Atrás lo cierra sin salir de la pantalla. Cerrarlo de cualquier otra forma quita ese paso, y Atrás nunca lo vuelve a abrir (CL6).
  - Se cierra con Escape, al tocar otra vez "Más acciones" (CL5), con Atrás, al tocar afuera, al elegir una opción y al cambiar de pantalla. Si lo que se tocó afuera es un botón, un enlace, una tarjeta o un campo, el menú se cierra y además pasa lo que se tocó, con ese mismo toque.
  - Enter o Espacio sobre el botón lo abren con el foco en "Corregir patente". El foco también va ahí cuando se abre con el mouse o tocando. Las flechas arriba y abajo pasan de una opción a otra: desde la última, la flecha abajo vuelve a la primera, y desde la primera, la flecha arriba va a la última. Escape lo cierra y devuelve el foco a "Más acciones". Tab lo cierra y sigue al próximo elemento de la pantalla (CL7).
  - Aparece y desaparece con la transición de RN11 de v4, de 200 milisegundos como máximo, y sin transición si el dispositivo pide reducir el movimiento.
- **Aspecto**, igual que el menú de la cuenta:
  - mide 240 px de ancho, y nunca es más ancho que la pantalla menos 16 px de cada lado, tampoco con la letra al 200 %;
  - fondo blanco, borde de 1 px #DCDDE1, esquinas de 12 px y la sombra suave #111418 al 12 %;
  - flota sobre la pantalla, sin correr lo que hay debajo.
- **Posición**:
  - Se abre 4 px debajo de "Más acciones", alineado a su borde derecho.
  - Si no entra debajo, en lo que se ve de la pantalla, se abre 4 px arriba del botón (CL1).
  - De costado, nunca queda cortado: si alineado al borde derecho del botón se sale por la izquierda, se corre hasta verse completo, a 16 px del borde (CA14).
  - Si la pantalla es tan baja que no entra ni debajo ni arriba, se abre del lado con más lugar, abajo si empatan, y lo que no se ve se alcanza desplazando la pantalla, porque el menú se mueve con su botón (CL14, aclaración del 2026-12-12, analyze).
  - El lado se elige al abrirlo. Si la pantalla se desplaza con el menú abierto, el menú se mueve con su botón (CL10).
- **Opciones**, en este orden:
  1. "Corregir patente", con el ícono `pencil`, en tinta #111418.
  2. Una línea divisoria de 1 px #DCDDE1, a todo el ancho del menú.
  3. "Eliminar vehículo", con el ícono `trash-2`, en rojo #B3261E.
- **Cada opción**, como las del menú de la cuenta:
  - de 16 px y sin subrayar, alineada a la izquierda con 16 px de relleno, con su ícono de 20 px a la izquierda, a 8 px del texto y del mismo color;
  - a todo el ancho del menú, de 48 px de alto con pantalla táctil y 44 con mouse;
  - al pasar el mouse o con el foco del teclado, toma fondo #EDEEF1. "Corregir patente" sigue en tinta, y el texto y el tacho de "Eliminar vehículo" pasan a #8C1D18, como el tacho de RN3 de v7 y los botones de peligro en texto de RN5 de v4 (aclaración del 2026-12-12, clarify). Abierto con un clic o un toque, ninguna opción tiene ese fondo hasta pasar el mouse.
- El menú no tiene título ni nada más arriba de las opciones.
- **Al elegir una opción**, el menú se cierra y:
  - "Corregir patente" abre la ventana "Corregir patente" de siempre, con su dirección `#/vehicles/{vehículo}/edit` (FR-005);
  - "Eliminar vehículo" abre la confirmación de RN8 de v4, "¿Eliminar AB 123 CD?", con el mismo texto y los mismos botones (FR-005).
- **Lector de pantalla**:
  - Anuncia el botón como "Más acciones para AB 123 CD", con la patente del vehículo, como un botón que abre un menú, y dice si el menú está abierto o cerrado.
  - Al abrirse, anuncia el menú y sus dos opciones.
  - La línea divisoria no se anuncia como una opción.
- **Globo**: en la computadora, o en cualquier dispositivo con mouse, el globo de RN3 de v7 dice "Más acciones". El nombre que se anuncia contiene ese texto. Con el menú abierto, el globo no aparece, como en el botón de la cuenta (CL6 de v7).
- **Foco**: al cerrar el menú con Escape, y al cerrar la ventana o la confirmación que se abrió desde él, el foco vuelve a "Más acciones". Eso incluye cerrar "Corregir patente" con "Cancelar", la X, Escape o Atrás, o al guardar, y cancelar o fallar la confirmación (CL8, CL9). Si el vehículo se elimina, se va a "Mis vehículos", como en v4.
- **Un solo menú**: si el menú de la cuenta está abierto y se toca "Más acciones", se cierra el de la cuenta y se abre este, con el mismo toque. Al revés pasa lo mismo (CL4).

#### RN4. Datos del vehículo

- Debajo de la patente siguen la cantidad de services y el último service, como en v4 y en v9 (aclaración del 2026-12-12).
- Debajo va la tarjeta del kilometraje actual (RN4 de v9), igual que en v9 pero sin botón:
  - la etiqueta "Kilometraje actual";
  - el valor, por ejemplo "52.300 km", y "Actualizado el 08/12/2026"; o, sin kilometraje cargado, "Sin cargar".
- La tarjeta conserva su fondo, su borde, sus esquinas y su relleno. El lector de pantalla lee la etiqueta, el valor y la fecha, en ese orden, como en v9.

#### RN5. Vehículo sin services

- Como en v4, mientras se ve el estado "Sin services", no aparecen "Agregar service" ni "Descargar libreta" en la barra. El estado tiene su propio botón "Agregar service", que sigue siendo el único principal de la pantalla.
- La barra muestra solo "Actualizar kilometraje" y "Más acciones", en una fila, en todos los anchos:
  - En el celular y la tablet, "Actualizar kilometraje" ocupa todo el ancho menos el de "Más acciones" y los 8 px que los separan, y dice "Actualizar kilometraje", también en el celular, porque entra (aclaración del 2026-12-12).
  - En la computadora, tiene el ancho de su texto, con "Más acciones" a 8 px.
- Al cargar el primer service, la barra pasa a tener los cuatro botones de RN1.

### Textos de la interfaz

Siguen vigentes todos los textos de v1 a v9, salvo los que esta tabla agrega. "Corregir patente", "Eliminar vehículo", "Agregar service", "Actualizar kilometraje", "Descargar libreta" y "Preparando libreta…" no cambian.

| Situación | Texto |
| --- | --- |
| Barra en el celular: "Actualizar kilometraje" | Se ve: Kilometraje — El lector de pantalla anuncia: Actualizar kilometraje |
| Barra en el celular: "Descargar libreta" | Se ve: Libreta — El lector de pantalla anuncia: Descargar libreta |
| Barra en el celular: "Libreta" mientras se prepara | Se ve: Preparando… — El lector de pantalla anuncia: Preparando libreta… |
| "Más acciones": nombre que anuncia el lector de pantalla | Más acciones para [patente]. Por ejemplo: Más acciones para AB 123 CD |
| "Más acciones": globo | Más acciones |
| Opciones del menú "Más acciones" | Corregir patente — Eliminar vehículo |

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: En un celular de 390 × 844 px y en una computadora, el dueño ve los cuatro botones de la barra apenas abre un vehículo con 10 services, sin desplazar la pantalla, y llega a "Corregir patente" o a "Eliminar vehículo" con dos toques: "Más acciones" y la opción. _(CA1, CA6, HU3)_
- **SC-002**: En la pantalla de un vehículo hay exactamente un lugar con acciones del vehículo, entre los datos y la búsqueda, y cero acciones debajo de la lista y del paginador. _(CA1, CA2)_
- **SC-003**: En un celular de 390 px, la barra tiene las dos filas de RN2; en un celular de 320 px con la letra al 200 %, nada se desplaza de costado, ningún texto se corta y el menú se ve completo. _(CA4, CA14, CL3)_
- **SC-004**: Cada una de las cinco acciones, usada desde la barra o desde el menú, da el mismo resultado que en v9: la misma ventana con la misma dirección, la misma confirmación, la misma libreta y los mismos avisos. _(CA7, CA8, CA11, FR-005)_
- **SC-005**: Solo con el teclado, el dueño llega a las cuatro acciones de la barra y a las dos del menú, y después de cerrar el menú, la ventana o la confirmación, el foco queda en el botón que los abrió. Con TalkBack o VoiceOver, "Kilometraje" y "Libreta" se anuncian con su nombre completo, y "Más acciones" con la patente y su estado. _(CA5, CA7, CA8, CA10)_
- **SC-006**: El menú se abre al instante, con una transición de 200 milisegundos como máximo, y los tiempos de la pantalla del vehículo no cambian (RN8 de v5).
- **SC-007**: Los criterios CA1–CA14 de esta spec y los de v1 a v9 que siguen vigentes se cumplen al usar la aplicación como lo haría el dueño, desde un celular y desde una computadora.

## Assumptions

- Siguen valiendo los supuestos de v1 a v9:
  - los navegadores;
  - el celular de referencia, con datos móviles 4G;
  - la conexión a internet, necesaria para usar Guantera;
  - quien recibe la libreta;
  - el servicio de envío de emails;
  - el sistema visual de v4, con los cambios de v5 a v9.
- **Datos** (principio 5 de la constitución): v10 no pide, guarda ni muestra ningún dato nuevo. Solo cambia dónde están las acciones.
- **Direcciones**: el menú no tiene dirección propia. Las ventanas que abre la barra o el menú conservan las suyas (`#/vehicles/{vehículo}/services/new`, `#/vehicles/{vehículo}/mileage` y `#/vehicles/{vehículo}/edit`), así que RN3 y RN4 de v8 no cambian.
- **Registro de actividad**: no suma eventos, como no los tienen los vehículos ni los services (v2).
- **Menú sin título**: a diferencia del de la cuenta, que muestra el email arriba, el menú "Más acciones" no tiene nada arriba de las opciones, porque son del vehículo de la pantalla y el botón ya lo nombra.
- **Foco al guardar la patente**: "al cerrar la ventana" incluye guardar, como en FR-005 de v4, así que después de "Patente corregida." el foco también va a "Más acciones".
- **Pendientes de v9**: pasan a esta versión, y las tareas de esta versión los incluyen. Las verificaciones se hacen sobre v10. Son el resto de T046–T116 de [tasks.md de v9](../009-kilometraje-actual/tasks.md), salvo T055, T060, T099 y T108, que ya están hechas, con lo que les falta según su sección "Cierre (2026-12-12)":
  - T046–T054: el celular real (Android e iPhone), con el modo avión; dos dispositivos reales; TalkBack y VoiceOver; el modo de alto contraste de Windows; y los tiempos en el celular de referencia;
  - T048: el arranque de v9 en producción;
  - de 008, como estaban:
    - el celular real y la tablet táctil;
    - TalkBack y VoiceOver;
    - el alto contraste de Windows;
    - el modo oscuro en el celular;
    - la opción de reducir el movimiento del sistema;
    - los tiempos en el celular de referencia y dos dispositivos reales;
    - los 48 px y la letra grande en el celular real;
    - Firefox y Safari, también los cortes en rem en Safari;
    - los gestores de contraseñas y el teclado del celular;
    - las libretas en otro celular;
    - producción real: HTTPS, la cookie, el proxy, las copias en otro disco, el monitoreo y el servicio de emails real en Gmail y en Outlook;
    - la revisión de FR-011 de v2;
    - T069 de v3 (la herramienta que detecta pedidos repetidos todavía no ve las rutas de la API);
    - el pre-commit, cuando el dueño haga el primer commit de la rama;
  - de T059 de v9, solo el celular de 320 px con la letra al 200 %;
  - de T116 de v9, la flecha del filtro por año con la lista abierta en Firefox, Safari y los celulares;
  - el hallazgo de v9 para decidir: la patente en el registro de la base de datos al repetir una patente (de v3).

### Fuera de alcance

- Una barra de acciones que quede fija al desplazarse.
- Un botón flotante para "Agregar service".
- Acciones nuevas o cambios en lo que hace cada acción, también consultar la cuenta al elegir una opción del menú (aclaración del 2026-12-12).
- Mover acciones de otras pantallas, como "Mis vehículos" o "Mi perfil".
- Una dirección propia para el menú "Más acciones".
- Todo lo que ya estaba fuera de alcance en v1 a v9. Son:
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
    - otros datos del vehículo además de la patente y el kilometraje actual, como tipo, marca, modelo, año o color;
    - verificar la patente en un registro oficial.
  - **Kilometraje actual**:
    - historial de kilometrajes anteriores, gráficos o promedios de kilómetros por día;
    - calcular cuántos kilómetros se hicieron desde el último service;
    - recordatorios o avisos por kilometraje, como el próximo service a cierta cantidad de kilómetros;
    - actualizar el kilometraje desde "Mis vehículos" o al agregar un vehículo;
    - borrar el kilometraje actual o elegir a mano su fecha;
    - avisar cuando el número cargado es menor que el anterior;
    - millas u otras unidades;
    - mostrar la fecha del kilometraje en "Mis vehículos";
    - completar el campo "Kilometraje" de un service nuevo con el kilometraje actual;
    - que la fecha del kilometraje siga a la del service que lo hizo subir cuando a ese service se le cambia solo la fecha.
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
    - otros cambios al contenido de la libreta además de la línea del kilometraje actual;
    - compartir la libreta desde la app;
    - la accesibilidad de la libreta PDF.
  - **Diseño e idioma**:
    - modo oscuro, elegir colores o temas;
    - cambiar la foto de perfil, subir una propia o mostrar iniciales;
    - logo, ilustraciones o fotos;
    - elementos 3D, parallax, sonidos o animaciones decorativas;
    - emojis, íconos de otra familia o íconos junto a datos y en títulos;
    - otros idiomas o monedas.
  - **Direcciones**:
    - mostrar "No encontramos lo que buscás." en cualquier dirección desconocida;
    - cortes de pantalla que no crezcan con la letra del navegador;
    - sacar las direcciones viejas en español.
