# Feature Specification: Guantera v5 — Listas paginadas

**Feature Branch**: `005-listas-paginadas`

**Created**: 2026-12-01

**Status**: Approved

**Input**: User description: "Especificación: Guantera v5. Muestra "Mis vehículos" y la lista de services de cada vehículo de a páginas, con un mismo paginador, y la búsqueda y el filtro por año siguen buscando en todos los services del vehículo. Incluye objetivo, usuarios, HU1–HU4, RF1–RF5, RN1–RN8, CA1–CA21, CL1–CL7, los cambios sobre v1, v2, v3 y v4 y lo que queda fuera de alcance."

**Base**: esta spec cambia [Guantera v1](../001-libreta-services/spec.md), [Guantera v2](../002-cuentas-sincronizacion/spec.md), [Guantera v3](../003-varios-vehiculos/spec.md) y [Guantera v4](../004-diseno-busqueda/spec.md). Todo lo de v1 a v4 sigue vigente salvo lo que indica la sección [Cambios sobre v1, v2, v3 y v4](#cambios-sobre-v1-v2-v3-y-v4). Las referencias a las otras specs dicen siempre "de v1", "de v2", "de v3" o "de v4" (por ejemplo, "RN9 de v4"). Sin esa aclaración, el número es de esta spec.

Como en v4, las medidas en px corresponden al tamaño de letra normal del navegador, que es de 16 px, y "celular", "tablet" y "computadora" son los anchos de pantalla de RN3 de v4.

## Clarifications

### Session 2026-12-01

Preguntas hechas antes de redactar la spec, a pedido del dueño.

- Q: Al guardar un vehículo nuevo, v3 abre su pantalla con el aviso "Vehículo agregado." (FR-002 de v3), pero la descripción (RN5 y CA4) decía que se muestra la última página de "Mis vehículos". ¿Qué pasa al agregar un vehículo? → A: Se abre la pantalla del vehículo nuevo, como en v3 y v4, lista para cargar su primer service. Al volver a "Mis vehículos" se ve la página 1 (RN4), y el vehículo nuevo queda en la última página. Queda en RN5 y CA4.
- Q: Con los botones secundarios de RN5 de v4, "Anterior" (105 px), "Siguiente" (115 px) y "Página 1 de 4" (91 px) suman 311 px sin contar los espacios, y un celular de 320 px deja 288 px útiles. ¿Cómo entra el paginador en el celular? → A: En dos filas: "Página X de Y" centrado arriba y, debajo, "Anterior" a la izquierda y "Siguiente" a la derecha, como botones secundarios. Desde la tablet, en una sola fila. Queda en RN1 y CA18.
- Q: La página no tiene dirección propia. Estando en la página 3 de un vehículo, ¿qué hace Atrás del navegador o del celular? → A: Sale de la pantalla, como hoy: cambiar de página no agrega pasos al historial. Queda en RN4 y CL8. (Desde el 2026-12-02 la página va en la dirección, pero sigue sin agregar pasos al historial: ver Session 2026-12-02.)
- Q: "Mis vehículos" tiene como máximo 20 vehículos, que hoy llegan todos en un solo pedido. ¿Cada página se pide al cambiar, o se pasa de página al instante con los que ya llegaron? → A: Se pide cada página, igual que los services: al entrar llegan solo los 12 primeros, y cada cambio de página muestra las tarjetas grises y trae la página como está en ese momento. Así las dos listas se comportan igual (RF4) y RN6 vale también para los vehículos. El dueño lo prefiere así también para no traer todo de una vez si algún día la cuenta admite más vehículos. Queda en RN6 y RN7.
- Q: (durante `/speckit-clarify`) Cuando llega una página nueva, ¿la cantidad de services, el "Último", las opciones del filtro por año y el contador "Mostrando X de Y" se actualizan junto con ella? → A: Sí. Cada página que llega actualiza todo lo que depende de la lista, así la pantalla nunca se contradice: si desde otro dispositivo se eliminaron 10 de 37 services, "Página 3 de 3" aparece junto con "27 services". En "Mis vehículos" se actualiza el total de vehículos, que usan el paginador y el aviso del máximo de 20. Queda en FR-007, RN7, CL16 y el escenario 3 de la User Story 5.
- Q: (durante `/speckit-clarify`) Después de guardar o eliminar un service, mientras se vuelve a pedir la página al día, ¿qué se ve? → A: La ventana o la confirmación sigue abierta, con "Guardando…" o "Eliminando…", hasta que llega la página al día. Recién ahí se cierra, con la lista ya actualizada y el aviso, sin tarjetas grises. Así la lista no parpadea ni muestra datos viejos, como en v4. Guardar, editar y eliminar siguen tardando menos de 1 segundo (RN8 de v2). Queda en RN5, RN7, RN8, CL17 y el escenario 9 de la User Story 4.
- Q: (durante `/speckit-plan`) Desde v2, el Email de iniciar sesión, crear cuenta y recuperar la contraseña es un campo de email marcado como nombre de usuario, para que los gestores de contraseñas guarden el email junto con la contraseña. Las herramientas de accesibilidad lo marcan, porque HTML reserva el nombre de usuario para los campos de texto. ¿Cómo se marca en v5? → A: Como campo de texto con el teclado de email del celular, marcado como nombre de usuario y sin mayúscula automática ni corrector. Los gestores de contraseñas siguen guardando el email junto con la contraseña, el celular sigue mostrando el teclado de email y el HTML es válido. Lo que se acepta y los mensajes no cambian. Queda en Assumptions.

### Session 2026-12-02

Pedidos del dueño al probar la implementación en el navegador.

- Q: Al tocar "Siguiente" abajo de todo, la pantalla sube solo hasta el principio de la lista y queda en el medio. ¿A dónde tiene que ir? → A: Arriba de todo, sin animación, también si el principio de la lista ya está a la vista. Queda en RN7 y en el escenario 4 de la User Story 1.
- Q: Al actualizar la pantalla, o al abrir un enlace copiado, se vuelve a la página 1. ¿Se puede seguir en la misma? → A: Sí, con la página en la dirección: `#/?pagina=2` en "Mis vehículos" y `#/vehiculos/42?pagina=3&anio=2019` en la pantalla de un vehículo, que también lleva el año elegido. La página 1 sin año no agrega nada. Cambiar de página, elegir un año o buscar reemplaza la dirección sin agregar pasos al historial, así que Atrás sigue saliendo de la pantalla (CL8). Lo que se escribe en la búsqueda nunca va en la dirección (FR-015): mientras se busca, la dirección lleva solo el año, y al actualizar se ve la página 1 con ese año y sin búsqueda. Las ventanas llevan en su dirección la página de la pantalla de abajo. Atrás desde un vehículo vuelve a la página de "Mis vehículos" desde la que se entró; "← Mis vehículos", las tarjetas y el inicio de sesión siguen llevando a la página 1. Queda en RN4, CL8, CL13, el escenario 9 de la User Story 1 y el 9 de la User Story 3. (Primero se probó que la pestaña recordara la página sin ponerla en la dirección: no servía para pasar el enlace, y en el navegador volvía a la página 1.)
- Q: (después del recorrido en Chrome, T077) En un celular de 320 px con la letra al 200 %, "Anterior" y "Siguiente" se parten letra por letra en 7 a 9 renglones, porque cada uno ocupa la mitad del ancho aunque su texto no entre. ¿Cómo se acomodan? → A: Cada botón mide lo que su texto, como ya decía RN1. Si los dos no entran en la misma fila, "Siguiente" pasa a la fila de abajo, a 8 px y también a la derecha. Un botón pasa su texto a dos renglones solo si no entra en el ancho de la pantalla. Queda en RN1 y CL12.
- Q: (después del recorrido en Chrome, T077) En un celular de 320 px con la letra al 200 %, "Guantera" y "Cerrar sesión" se tapan en el encabezado, y algunas palabras y fechas se parten en cualquier letra ("vehículo/s", "Agrega/r", "Desca/rgar", "23/08/202/5"). Viene de v4 (CL25 de v4). ¿Cómo se acomodan, sin que cambie nada con la letra normal? → A:
  - El encabezado pasa a dos filas si los dos no entran juntos, con "Cerrar sesión" abajo, a la derecha.
  - Los botones que ocupan todo el ancho en el celular (los de las ventanas y las confirmaciones, los de iniciar sesión, crear cuenta y recuperar la contraseña, "Agregar vehículo", "Agregar service" y "Descargar libreta") tienen 8 px de relleno a los costados, así sus palabras entran enteras. Como el texto va centrado, con la letra normal se ven igual.
  - Una palabra de un título o de un botón que no entra en su lugar se parte en sílabas, con guion ("vehícu-los", "Reinten-tar").
  - Las fechas no se parten: en la tarjeta de un vehículo la flecha baja a otro renglón, a la derecha, y en la de un service el costo baja debajo de la fecha, también a la derecha.
  - En el mismo recorrido, los campos se veían cortados: la fecha "23/08/2025" se leía "23/08/202", el kilometraje "370.000" se leía "370.0" y la contraseña dejaba lugar para dos puntos al lado de "Mostrar". Cuando un campo es angosto para su letra, tiene 8 px de relleno a los costados, "Mostrar" pasa debajo del campo de la contraseña, a la derecha, y lo que igual no entra, como el texto de ejemplo de la búsqueda o "Todos los años", termina en "…" mientras el campo no tiene el foco.
  - Queda en Assumptions y en "Cambios sobre v1, v2, v3 y v4".
- Q: (al probar la pantalla del vehículo) "Editar" de cada service y "Corregir patente" van siempre subrayados, y en la misma pantalla "Guantera", "Cerrar sesión" y "← Mis vehículos" se subrayan solo al pasar el mouse. ¿No deberían comportarse igual? → A: Sí. Van sin subrayar y se subrayan al pasar el mouse, cuando también pasan a #082C6E, como "← Mis vehículos". Con el teclado se ve el anillo de foco, y en el celular no se subrayan, porque no hay mouse. Son botones sueltos, no enlaces dentro de un texto, así que no necesitan el subrayado para distinguirse del texto (el motivo de RN1 de v4). Los demás botones de texto ("Crear una cuenta", "Ya tengo cuenta", "Me olvidé la contraseña", "Volver a iniciar sesión", "Mostrar" y "Ocultar") siguen subrayados, y los de peligro en texto ("Eliminar", "Eliminar vehículo" y "Eliminar cuenta") siguen sin subrayar. Queda en "Cambios sobre v1, v2, v3 y v4".
- Q: (después de cambiar "Editar" y "Corregir patente") ¿Los demás botones de texto quedan como están, o hay un estándar para todos? → A: Un criterio para los botones y enlaces azules de texto (el tipo Texto de RN5 de v4), en lugar de una lista de excepciones:
  - Se subrayan solo al pasar el mouse los del encabezado ("Guantera" y "Cerrar sesión"), "← Mis vehículos" y los botones de texto que van en una fila de acciones junto a otro botón ("Editar" con "Eliminar", "Corregir patente" con "Eliminar vehículo"): el lugar ya dice que se tocan.
  - Se subrayan siempre los que están entre los textos y los campos de un formulario ("Crear una cuenta", "Ya tengo cuenta", "Me olvidé la contraseña", "Volver a iniciar sesión", "Mostrar" y "Ocultar"). Los enlaces tienen letra normal, el azul patente contra el texto principal tiene un contraste de 1,8 a 1 (WCAG pide 3 a 1 para distinguir un enlace solo por el color), y en el celular, sin mouse, el subrayado es la única señal; "Mostrar" está pegado al campo de la contraseña y sin subrayado se leería como una ayuda del campo.
  - Los de peligro en texto ("Eliminar", "Eliminar vehículo" y "Eliminar cuenta") siguen como en v4.
  - La app ya lo cumple, así que el código no cambia. Vale para las pantallas que se agreguen. Queda en "Cambios sobre v1, v2, v3 y v4".

## User Scenarios & Testing _(mandatory)_

### Contexto y usuarios

Hoy "Mis vehículos" y la pantalla de cada vehículo muestran todo de una vez. Un vehículo con muchos años de services se vuelve una lista larga que tarda en cargar, sobre todo en el celular y con mala conexión, y que obliga a desplazarse sin fin.

Guantera v5 muestra las dos listas de a páginas, con un mismo paginador. La búsqueda y el filtro por año siguen buscando en todos los services del vehículo, no solo en la página que se está viendo.

- **Dueño de vehículos**: el mismo de v4. Puede tener hasta 20 vehículos y muchos services en cada uno.
- **Quien recibe la libreta**: el mismo de v1. La libreta no cambia.

Usos reales:

- Abre la pantalla de su auto en el taller, con poca señal. Aparecen enseguida los 10 services más recientes, que son los que le importan.
- Quiere ver services viejos. Toca "Siguiente" y pasa a los anteriores.
- Busca "correa". Aparece el cambio de correa de hace 6 años, aunque esté en la última página.

### User Story 1 - Ver los services de a páginas (Priority: P1)

(HU1, HU3) El dueño con muchos services ve los 10 más recientes enseguida, pasa a los anteriores con "Siguiente" y sabe siempre en qué página está y cuántas hay.

**Why this priority**: Es el motivo de v5. Un vehículo con años de services tarda en cargar y obliga a desplazarse sin fin, sobre todo en el celular.

**Independent Test**: En un vehículo con 37 services y en otro con 1.000, entrar a su pantalla y recorrer las páginas con "Siguiente" y "Anterior", con el mouse, solo con el teclado y con el lector de pantalla, en el celular y en la computadora.

**Acceptance Scenarios**:

1. **Dado** AB 123 CD con 37 services, **cuando** se abre su pantalla, **entonces** se ven los 10 más recientes y, debajo, el paginador con "Página 1 de 4" y "Siguiente", sin "Anterior". _(CA5, RN1, RN3)_
2. **Dado** esa pantalla, **cuando** se toca "Siguiente" tres veces, **entonces** se ve "Página 4 de 4" con los 7 services más antiguos, "Anterior" y sin "Siguiente". _(CA5, RN2)_
3. **Dado** un vehículo con 10 services, **cuando** se abre su pantalla, **entonces** se ven los 10 y no se ve el paginador. Con 11 services se ve "Página 1 de 2", y la página 2 tiene 1 service. _(CA6, CL1)_
4. **Dado** la página 1 en el celular, desplazada hasta el paginador, **cuando** se toca "Siguiente", **entonces** la pantalla vuelve arriba de todo y se ven los services de la página 2. _(CA15, RN7)_
5. **Dado** la página 1, **cuando** se toca dos veces seguidas "Siguiente", **entonces** se pasa a la página 2 y no a la 3. _(CA17, RN7)_
6. **Dado** la computadora, **cuando** se recorre la pantalla con la tecla Tab y se activa "Siguiente", **entonces** se llega a "Anterior" y a "Siguiente", el lector de pantalla anuncia "Página 2 de 4" y el foco pasa al principio de la lista. _(CA19, RN7)_
7. **Dado** un celular de 320 px de ancho en la página 2 de 4, **cuando** se mira el paginador, **entonces** "Página 2 de 4" está centrado arriba y, debajo, "Anterior" a la izquierda y "Siguiente" a la derecha, sin desplazarse de costado. En la tablet y en la computadora, los tres van en una sola fila. _(CA18, RN1)_
8. **Dado** la página 3, **cuando** se abre y se cierra la ventana "Corregir patente", o se abre la confirmación para eliminar un service y se toca "Cancelar", **entonces** se sigue en la página 3. _(RN4)_
9. **Dado** la página 3, que se ve en la dirección como `#/vehiculos/42?pagina=3`, **cuando** se actualiza la pantalla o se abre esa dirección en otra pestaña o en otro dispositivo de la misma cuenta, **entonces** se sigue viendo la página 3. _(CA11, RN4, aclaración del 2026-12-02)_
10. **Dado** la página 3 de AB 123 CD, a la que se llegó desde "Mis vehículos", **cuando** se toca Atrás del navegador o del celular, **entonces** se ve "Mis vehículos", y al volver a entrar a AB 123 CD se ve la página 1. _(RN4, CL8)_
11. **Dado** la página 4, **cuando** se mira la pantalla y después se vuelve a "Mis vehículos", **entonces** la pantalla y la tarjeta del vehículo siguen mostrando "37 services" y como "Último" el service más reciente. _(CA12, FR-007)_
12. **Dado** la página 2, **cuando** se descarga la libreta, **entonces** incluye los 37 services del vehículo. _(CA13, FR-008)_
13. **Dado** AF 999 AA con 1.000 services, **cuando** se toca su tarjeta en "Mis vehículos" y después "Siguiente", **entonces** la primera página aparece con "Página 1 de 100", y tanto ella como la siguiente aparecen en menos de 1 segundo cada una. _(CA20, RN8)_

---

### User Story 2 - Buscar en todas las páginas (Priority: P1)

(HU4) El dueño busca una palabra o elige un año y encuentra services de cualquier página, sin recorrerlas una por una.

**Why this priority**: Sin esto, paginar rompería la búsqueda de v4: solo encontraría lo que está en la página que se ve.

**Independent Test**: En un vehículo con 37 services de textos y años variados, y en otro con 1.000, buscar palabras que aparezcan en la última página, elegir años que solo tengan services viejos, combinar los dos y recorrer las páginas de los resultados.

**Acceptance Scenarios**:

1. **Dado** 37 services, 15 de ellos con "aceite" y uno de esos en la página 4, **cuando** se busca "aceite", **entonces** se ve "Mostrando 15 de 37 services" y "Página 1 de 2", y ese service aparece entre los resultados. _(CA7, FR-006)_
2. **Dado** la página 3, **cuando** se escribe en la búsqueda, **entonces** se ve la página 1 de los resultados. Pasa lo mismo al elegir un año o al tocar "Limpiar filtros". _(CA8, RN4)_
3. **Dado** una búsqueda cuyos resultados entran en una página, **cuando** se mira la lista, **entonces** no se ve el paginador. _(CL2, RN1)_
4. **Dado** un vehículo cuyos services de 2019 están todos en la última página, **cuando** se abre el filtro por año, **entonces** 2019 está entre las opciones. _(FR-007, RN14 de v4)_
5. **Dado** "Cambio de batería" en la última página, **cuando** se busca "bateria", **entonces** aparece entre los resultados, con las mismas reglas de RN13 de v4. _(FR-006)_
6. **Dado** la pantalla de un vehículo, **cuando** se escribe "correa", **entonces** los resultados aparecen al dejar de escribir por un momento, con tarjetas grises en la lista mientras llegan, y el foco sigue en la búsqueda. _(RN7)_
7. **Dado** AF 999 AA con 1.000 services, **cuando** se busca "aceite" o se elige un año, **entonces** los resultados aparecen en menos de 1 segundo. _(CA20, RN8)_

---

### User Story 3 - Ver los vehículos de a páginas (Priority: P2)

(HU2) El dueño con muchos vehículos los ve de a 12 en "Mis vehículos", con el mismo paginador que los services.

**Why this priority**: Una cuenta tiene como máximo 20 vehículos, así que la lista nunca es tan larga como la de services. Ordena la pantalla, pero no resuelve el problema principal de v5.

**Independent Test**: Con cuentas de 12, 13 y 20 vehículos, recorrer "Mis vehículos", entrar a un vehículo de la página 2 y volver, agregar el vehículo 13 y eliminar uno desde su pantalla.

**Acceptance Scenarios**:

1. **Dado** una cuenta con 20 vehículos, **cuando** se abre "Mis vehículos", **entonces** se ven los 12 primeros que se agregaron y el paginador dice "Página 1 de 2", con "Siguiente" y sin "Anterior". _(CA1, RN2, RN3)_
2. **Dado** esa pantalla, **cuando** se toca "Siguiente", **entonces** se ven los 8 restantes y "Página 2 de 2", con "Anterior" y sin "Siguiente". _(CA2)_
3. **Dado** una cuenta con 12 vehículos o menos, **cuando** se abre "Mis vehículos", **entonces** no se ve el paginador. _(CA3)_
4. **Dado** una cuenta con 12 vehículos, **cuando** se agrega el número 13, **entonces** se abre la pantalla del vehículo nuevo con el aviso "Vehículo agregado.". Al tocar "← Mis vehículos" se ve la página 1 con "Página 1 de 2", y el vehículo nuevo está en la página 2. _(CA4, RN5)_
5. **Dado** una cuenta con 20 vehículos y un vehículo con 37 services, **cuando** se comparan el paginador de "Mis vehículos" y el de la pantalla del vehículo, **entonces** se ven y se comportan igual. _(CA14, RN1)_
6. **Dado** la página 2 de "Mis vehículos", **cuando** se entra a un vehículo y se vuelve con "← Mis vehículos", **entonces** se ve la página 1. _(RN4)_
7. **Dado** la página 2 de "Mis vehículos", **cuando** se entra a un vehículo y se lo elimina, **entonces** se ve la página 1 de "Mis vehículos" con el aviso "Vehículo eliminado.". _(RN5)_
8. **Dado** una cuenta con 20 vehículos, en la página 1, que muestra 12, **cuando** se toca "Agregar vehículo", **entonces** aparece "Llegaste al máximo de 20 vehículos." y no se abre la ventana. _(RN1 de v3, FR-016 de v4)_
9. **Dado** la página 2 de "Mis vehículos", que se ve en la dirección como `#/?pagina=2`, **cuando** se actualiza la pantalla, o se entra a un vehículo y se toca Atrás del navegador o del celular, **entonces** se ve la página 2. _(RN4, aclaración del 2026-12-02)_

---

### User Story 4 - Agregar, editar y eliminar sin perder la página (Priority: P2)

El dueño carga, corrige o borra un service y sigue en la página donde estaba, con la lista al día.

**Why this priority**: Volver a la página 1 después de cada cambio obligaría a recorrer las páginas otra vez. Las acciones ya funcionan; esta historia dice dónde queda la pantalla después.

**Independent Test**: En un vehículo con 37 services, agregar, editar y eliminar services desde las páginas 1, 3 y 4, con fechas que los dejen en la misma página o los lleven a otra, con y sin búsqueda.

**Acceptance Scenarios**:

1. **Dado** la página 1, **cuando** se agrega un service con la fecha de hoy, **entonces** aparece "Service guardado." y el service nuevo se ve arriba de todo. _(RN5)_
2. **Dado** la página 3 de 4, **cuando** se agrega un service con la fecha de hoy, **entonces** aparece "Service guardado." y se sigue en la página 3, que ahora empieza con el que antes era el último de la página 2. El service nuevo está en la página 1. _(RN5)_
3. **Dado** la página 3, **cuando** se edita un service sin cambiar la fecha y se toca "Guardar", **entonces** aparece "Service actualizado." y se sigue en la página 3, con el service cambiado en su lugar. _(CA9, RN5)_
4. **Dado** la página 1, **cuando** se edita un service y su nueva fecha lo lleva a la página 3, **entonces** aparece "Service actualizado.", el service deja de verse en la página 1 y al final sube el primero de la página 2. _(CL7, RN5)_
5. **Dado** la página 2 de 4, **cuando** se elimina un service, **entonces** aparece "Service eliminado.", se sigue en la página 2 y al final sube el que era el primero de la página 3. _(RN5)_
6. **Dado** la última página con un solo service, **cuando** se elimina, **entonces** se ve la página anterior, que ahora es la última. _(CA10, RN5, RN6)_
7. **Dado** 11 services, **cuando** se elimina uno, **entonces** el paginador desaparece y se ven los 10 que quedan. _(CL3)_
8. **Dado** la búsqueda "aceite" en la página 2 de 2 de los resultados, que tiene un solo service, **cuando** se edita ese service y deja de decir "aceite", **entonces** aparece "Service actualizado." y se ve la página 1 de los resultados. _(RN5, RN6, CL4 de v4)_
9. **Dado** una conexión lenta, en la página 3, **cuando** se agrega, edita o elimina un service, **entonces** el botón muestra "Guardando…" o "Eliminando…" hasta que la ventana o la confirmación se cierra, con la página 3 ya al día y el aviso, sin tarjetas grises en la lista. _(RN5, CL17)_

---

### User Story 5 - Con mala conexión y desde dos dispositivos (Priority: P3)

El dueño cambia de página con poca señal o mientras usa Guantera en otro dispositivo, y siempre entiende qué ve.

**Why this priority**: Son casos menos frecuentes, pero el uso real de v5 es el taller con poca señal.

**Independent Test**: Cambiar de página con "Slow 4G" y sin conexión, y cambiar de página en el celular después de agregar o eliminar services y vehículos desde la computadora.

**Acceptance Scenarios**:

1. **Dado** una conexión lenta, **cuando** se cambia de página, **entonces** en la lista se ven tarjetas grises, mientras el encabezado, la patente, los botones, la búsqueda, el filtro y el paginador siguen en su lugar. _(CA16, RN7)_
2. **Dado** la página 1 sin conexión, **cuando** se toca "Siguiente", **entonces** en la lista se ve "No se pudo cargar." con "Revisá tu conexión." y "Reintentar". Con la conexión de vuelta, "Reintentar" muestra la página 2. _(CL6, RN7)_
3. **Dado** un vehículo con 4 páginas abierto en el celular, en la página 3, **cuando** desde la computadora se eliminan 10 services y en el celular se toca "Siguiente", **entonces** se ve la página 3, que ahora es la última, con "Página 3 de 3", y arriba la cantidad pasa a "27 services". _(CL4, CL16, RN6, RN7)_
4. **Dado** una cuenta con 20 vehículos, con "Mis vehículos" abierto en el celular en la página 1, **cuando** desde la computadora se eliminan 9 vehículos y en el celular se toca "Siguiente", **entonces** se ve la página 1 con los 11 vehículos que quedan y sin paginador. _(RN6)_
5. **Dado** la página 1 abierta en el celular, **cuando** desde la computadora se agrega un service con la fecha de hoy y en el celular se toca "Siguiente", **entonces** la página 2 empieza con el service que antes era el último de la página 1. _(CL5, RN7)_
6. **Dado** un vehículo abierto en el celular, **cuando** se lo elimina desde la computadora y en el celular se toca "Siguiente" o se busca, **entonces** el celular vuelve a "Mis vehículos" y muestra "Este vehículo fue eliminado desde otro dispositivo.". _(CL9, RN5 de v3)_

---

### Edge Cases

Los casos CL1 a CL7 son los de la descripción. Del CL8 en adelante salen de las aclaraciones y los supuestos.

- **CL1** — Hay exactamente 10 services: hay una sola página y no se ve el paginador. Con 11 hay 2 páginas, y la segunda tiene 1 service.
- **CL2** — Los resultados de una búsqueda entran en una página: no se ve el paginador.
- **CL3** — Al eliminar un service quedan 10 o menos: el paginador desaparece.
- **CL4** — Desde otro dispositivo se eliminan services y la página pedida ya no existe: se muestra la última que exista (RN6).
- **CL5** — Desde otro dispositivo se agrega un service mientras se pasa de página: cada página muestra los services como están en el momento de pedirla, así que un service puede pasar a la página siguiente y verse al final de una y al principio de la otra (RN7).
- **CL6** — Se pierde la conexión al cambiar de página: en la lista se ve el estado "No se pudo cargar." de RN9 de v4, y "Reintentar" vuelve a pedir esa misma página (RN7).
- **CL7** — Se edita un service y su nueva fecha lo lleva a otra página: deja de verse en la página actual y aparece "Service actualizado." (RN5).
- **CL8** — Se toca Atrás del navegador o del celular en la página 3: se sale de la pantalla, como en v4. Las páginas no quedan en el historial: la dirección lleva solo la página que se ve (RN4).
- **CL9** — El vehículo se eliminó desde otro dispositivo y se cambia de página, se busca o se elige un año: se vuelve a "Mis vehículos" con "Este vehículo fue eliminado desde otro dispositivo.", fijo hasta la próxima acción (RN5 de v3, FR-016 de v4).
- **CL10** — Se elimina el único service del año elegido mientras se ve la página 2 de los resultados: el filtro vuelve a "Todos los años" (CL3 de v4) y se ve la página 1 (RN4).
- **CL11** — El vehículo tiene 1.000 services: hay 100 páginas. Desde 10.000 services, los números llevan punto de miles: "Página 1 de 1.000" (RN1).
- **CL12** — La letra del navegador está al 200 % en un celular de 320 px: el paginador puede ocupar más renglones, con "Siguiente" en una fila aparte si no entra al lado de "Anterior", pero nada se corta, se tapa ni se desplaza de costado (RN1, CL25 de v4, aclaración del 2026-12-02).
- **CL13** — Se actualiza la pantalla con la ventana "Editar service" abierta, para un service que estaba en la página 3: la ventana se vuelve a abrir con los datos de ese service (CL22 de v4), y debajo se ve la página 3, que está en la dirección de la ventana (RN4). Si la dirección no tiene la página, como una guardada en v4, debajo se ve la página 1.
- **CL14** — Hay un mensaje fijo a la vista, como "Este service fue eliminado desde otro dispositivo.", y se cambia de página: el mensaje desaparece, porque cambiar de página es la próxima acción (RN7, FR-016 de v4).
- **CL15** — Se escribe rápido en la búsqueda: los resultados se piden al dejar de escribir por un momento y no con cada letra. Mientras tanto, el foco sigue en la búsqueda y la pantalla no se mueve (RN7).
- **CL16** — Desde otro dispositivo se agregan o eliminan services y se cambia de página: junto con la página llegan al día la cantidad de services, el "Último", las opciones del filtro y el contador (RN7). Si el año elegido se quedó sin services, el filtro vuelve a "Todos los años" y se ve la página 1 (RN4, RN14 de v4).
- **CL17** — Se guarda o se elimina un service con una conexión lenta: la ventana o la confirmación no se cierra hasta tener la página al día, así la lista nunca muestra tarjetas grises ni el service viejo después del aviso (RN5).

## Requirements _(mandatory)_

### Cambios sobre v1, v2, v3 y v4

Todo lo de v1 a v4 se mantiene igual, salvo lo de esta tabla.

| Antes                                                                                                                                                 | En v5                                                                                                                                                                                                   |
| ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RN3 de v3 y FR-003 de v4: "Mis vehículos" muestra todos los vehículos                                                                                 | Muestra 12 por página, en el mismo orden, con el paginador (FR-001, RN1 a RN3). Cada página se pide al mostrarla (RN7).                                                                                 |
| RN6 de v1 y FR-004 de v4: la pantalla del vehículo muestra todos sus services                                                                         | Muestra 10 por página, en el mismo orden, con el paginador (FR-002, RN1 a RN3). La libreta sigue incluyendo todos (FR-008).                                                                             |
| RN13 a RN15 de v4: la búsqueda y el filtro muestran todos sus resultados juntos                                                                       | Buscan en todos los services del vehículo y muestran los resultados de a 10 por página (FR-006). Lo que encuentran no cambia.                                                                           |
| RN13 de v4: los resultados se actualizan mientras se escribe                                                                                          | Se siguen actualizando mientras se escribe, cada vez que se deja de escribir por un momento. Mientras llegan, la lista muestra tarjetas grises (RN7).                                                   |
| FR-015 y RN9 de v4: tarjetas grises y "No se pudo cargar." mientras carga o falla una pantalla                                                        | También dentro de la lista, al cambiar de página, buscar, filtrar o reintentar, con el resto de la pantalla en su lugar (RN7). Después de guardar o eliminar, la ventana espera la página al día (RN5). |
| FR-002 de v3: al agregar un vehículo se abre su pantalla                                                                                              | Sigue igual (RN5). Al volver a "Mis vehículos" se ve la página 1, y el vehículo nuevo queda en la última.                                                                                               |
| RN5 de v3: "Este vehículo fue eliminado desde otro dispositivo." aparece en la próxima acción sobre el vehículo                                       | También al cambiar de página, buscar o elegir un año en ese vehículo (CL9).                                                                                                                             |
| RN17 de v4 (rendimiento)                                                                                                                              | Se amplía con RN8: 1.000 services por vehículo.                                                                                                                                                         |
| Prueba de 1.000 dueños (Assumptions de v3)                                                                                                            | Cambia el perfil (Assumptions).                                                                                                                                                                         |
| CL25 de v4: con la letra al 200 % en un celular de 320 px, nada se corta ni se tapa                                                                  | Además, el encabezado pasa a dos filas si no entra, las palabras y las fechas no se parten en cualquier letra, y los campos muestran entero lo que tienen o terminan en "…" (aclaración del 2026-12-02, Assumptions). Con la letra normal nada cambia. |
| RN1 y RN5 de v4: los botones de texto van subrayados, salvo "Cerrar sesión" y "← Mis vehículos", que se subrayan solo al pasar el mouse | "Editar" de cada service y "Corregir patente" también se subrayan solo al pasar el mouse. Queda un criterio: solo al pasar el mouse en el encabezado, "← Mis vehículos" y los botones de texto de una fila de acciones; siempre, los que están entre los textos y los campos de un formulario (aclaraciones del 2026-12-02). |
| Verificaciones manuales pendientes de v4 (T090–T116, con las de v3 y v2), los 48 px en el celular real, T069 y la decisión sobre el campo Email de v4 | Pasan a esta versión (Assumptions).                                                                                                                                                                     |

### Functional Requirements

**Listas paginadas**

- **FR-001** _(RF1)_: "Mis vehículos" debe mostrar como máximo 12 vehículos por página, según RN2 y RN3.
- **FR-002** _(RF2)_: La pantalla de un vehículo debe mostrar como máximo 10 services por página, según RN2 y RN3.
- **FR-003** _(RF3)_: Cuando una lista tiene más de una página, se debe ver el paginador de RN1 debajo de la lista. Con una sola página, o sin nada que mostrar, no se ve.
- **FR-004** _(RF4)_: Las dos listas deben usar el mismo paginador, con el mismo aspecto y el mismo comportamiento (RN1, RN4, RN6 y RN7). Si una spec futura pagina otra lista, usa este mismo paginador.
- **FR-005**: Cada página se debe pedir al mostrarla, debe mostrar la lista como está en ese momento (RN7, CL5) y debe traer solo los vehículos o services de esa página, nunca la lista entera. Los tiempos están en FR-014.

**Búsqueda y filtro**

- **FR-006** _(RF5)_: La búsqueda y el filtro por año deben buscar en todos los services del vehículo, con las reglas de RN13 a RN15 de v4. Los resultados se muestran de a 10 por página, con el mismo paginador.
- **FR-007**: Las opciones del filtro por año, el contador "Mostrando X de Y services", la cantidad de services, el "Último" (RN12 de v4) y el texto de la confirmación para eliminar el vehículo (RN8 de v4) deben salir de todos los services del vehículo, no de los de la página que se ve (CA12), y se deben actualizar con cada página que llega, junto con el paginador (RN7). En "Mis vehículos", lo mismo vale para el total de vehículos.

**Libreta**

- **FR-008**: La libreta debe incluir siempre todos los services del vehículo, en cualquier página y con cualquier búsqueda o filtro (CA13). Su contenido, su estilo y su tiempo no cambian.

**Qué página se ve**

- **FR-009**: La lista debe volver a la página 1 en los casos de RN4 y quedarse en la misma página en los demás, también al abrir y cerrar ventanas y confirmaciones.
- **FR-010**: Después de agregar, editar o eliminar, se debe ver la página que indica RN5.
- **FR-011**: Si la página que se pide ya no existe, se debe mostrar la última que exista (RN6).
- **FR-012**: Al cambiar de página y mientras la lista espera una página, se debe cumplir RN7.

**Dispositivos, accesibilidad y rendimiento**

- **FR-013**: El paginador, las tarjetas grises y los estados de la lista deben cumplir FR-019 de v4: se usan completos desde un celular de 320 px, en español de Argentina con voseo, con exactamente los textos de esta spec y con WCAG 2.2 nivel AA, también con teclado, TalkBack, VoiceOver y la letra agrandada al 200 %. El lector de pantalla anuncia "Página X de Y" en cada cambio de página (RN7).
- **FR-014** _(RN8)_: El sistema debe cumplir los tiempos de RN8.

**Privacidad**

- **FR-015**: Lo que se escribe en la búsqueda llega a Guantera solo para buscar: no se debe guardar en el registro de actividad ni en ningún otro registro, porque es texto de los services (RN13 de v2, principio 5 de la constitución). En v4 la búsqueda no salía del dispositivo.

### Reglas de negocio

#### RN1. Paginador

- Va debajo de la lista, a 24 px, y arriba de la línea del final de la pantalla ("Eliminar cuenta", "Corregir patente" y "Eliminar vehículo"), que sigue a las distancias de RN4 de v4.
- Tiene tres partes:
  - "Anterior" y "Siguiente": botones secundarios (RN5 de v4), sin ícono, de 48 px de alto con pantalla táctil y 44 con mouse.
  - "Página X de Y": texto secundario de 14 px (RN2 de v4), con dígitos de ancho fijo. Desde 1.000, los números llevan punto de miles: "Página 1 de 1.000" (CL11).
- En la tablet y en la computadora va en una sola fila: "Anterior" a la izquierda, "Página X de Y" en el centro y "Siguiente" a la derecha, en los bordes de la columna de contenido.
- En el celular va en dos filas, porque las tres partes no entran en 320 px (aclaración del 2026-12-01): "Página X de Y" centrado arriba y, 8 px más abajo, "Anterior" a la izquierda y "Siguiente" a la derecha, cada uno con el ancho de su texto. Si los dos botones no entran en la misma fila, como con la letra agrandada, "Siguiente" pasa a una fila más, 8 px más abajo y también a la derecha (aclaración del 2026-12-02).
- En la primera página no se ve "Anterior", y en la última no se ve "Siguiente". El botón que queda no cambia de lado, y "Página X de Y" sigue en el centro.
- Si la lista entra en una sola página, o no tiene nada, el paginador no se ve.
- No hay números de página para saltar a una página puntual, ni botones de primera y última página.
- Con la letra del navegador agrandada, el paginador puede ocupar más renglones. El texto de un botón pasa a dos (RN5 de v4) solo si no entra en el ancho de la pantalla. Nada se corta, se tapa ni se desplaza de costado (CL12).
- Es el mismo en "Mis vehículos", en la pantalla de un vehículo y en los resultados de la búsqueda y el filtro: mismo aspecto, mismos textos y mismo comportamiento (RN4, RN6 y RN7).

#### RN2. Tamaño de las páginas

- "Mis vehículos": 12 vehículos por página. Ejemplo: con 20 vehículos, la página 1 muestra los vehículos 1 a 12 y la página 2, del 13 al 20.
- Services: 10 por página. Ejemplo: con 37 services hay 4 páginas, con 10, 10, 10 y 7 services.
- 12 entra justo en las grillas de 1, 2 y 3 columnas de RN3 de v4, así que la última fila de cada página nunca queda a medias si la página está completa.
- Los resultados de la búsqueda y el filtro también van de a 10 por página.

#### RN3. Orden

- Las páginas siguen el orden que ya tenía cada lista: los vehículos en el orden en que se agregaron (RN3 de v3) y los services del más reciente al más antiguo (RN6 de v1). Corregir una patente no cambia el lugar de su vehículo.
- La página 1 de un vehículo muestra siempre los 10 services más recientes.
- Los resultados de la búsqueda y el filtro siguen el mismo orden de los services (RN15 de v4).

#### RN4. Qué página se ve

- La página va en la dirección (aclaración del 2026-12-02): `?pagina=N` desde la página 2 y, en la pantalla de un vehículo, `?anio=AAAA` con el año elegido. La página 1 sin año no agrega nada. Al actualizar la pantalla o al abrir la dirección en otra pestaña o en otro dispositivo de la misma cuenta, se ve esa página con ese año.
- Lo que se escribe en la búsqueda nunca va en la dirección (FR-015): mientras se busca, la dirección lleva solo el año. Al actualizar se ve la página 1 con ese año y sin búsqueda.
- Si la página de la dirección ya no existe, se ve la última y la dirección se corrige (RN6). Una página o un año que no se entienden (`?pagina=abc`, `?anio=hoy`) se ven como la página 1 sin año y se sacan de la dirección. Si la dirección cambia mientras se ve la pantalla, se ve esa página sin búsqueda.
- Se vuelve a la página 1:
  - Al entrar a "Mis vehículos" o a la pantalla de un vehículo con "← Mis vehículos", con "Guantera" del encabezado, al tocar una tarjeta o al iniciar sesión.
  - Al escribir en la búsqueda, al cambiar el año o al tocar "Limpiar filtros". También cuando el filtro vuelve solo a "Todos los años" porque el año elegido se quedó sin services (CL10, RN14 de v4).
- Atrás del navegador o del celular vuelve a la dirección anterior con su página: desde la pantalla de un vehículo, a la página de "Mis vehículos" desde la que se entró.
- La página no cambia al abrir y cerrar una ventana (Agregar vehículo, Eliminar tu cuenta, Agregar service, Editar service, Corregir patente) o una confirmación, ni al descargar la libreta. La ventana lleva en su dirección la página y el año de la pantalla de abajo.
- Cambiar de página, elegir un año o buscar reemplaza la dirección sin agregar pasos al historial del navegador: Atrás sale de la pantalla, como en v4, y no vuelve a la página anterior (aclaraciones del 2026-12-01 y del 2026-12-02, CL8).

#### RN5. Después de agregar, editar o eliminar

- **Agregar un vehículo**: como en v3 y v4, se abre la pantalla del vehículo nuevo con el aviso "Vehículo agregado." (FR-002 de v3), lista para cargar su primer service. Al volver a "Mis vehículos" se ve la página 1 (RN4). El vehículo nuevo está en la última página, porque los vehículos siguen el orden en que se agregaron (aclaración del 2026-12-01).
- **Corregir la patente**: se cierra la ventana, aparece "Patente corregida." y se sigue en la misma página de services.
- **Eliminar un vehículo**: se vuelve a la página 1 de "Mis vehículos", con el aviso "Vehículo eliminado." (FR-014 de v4).
- **Agregar un service**: se sigue en la misma página y aparece "Service guardado.". El service nuevo se ve si cae en esa página. Ejemplo: en la página 1, un service con la fecha de hoy aparece arriba de todo. Si cae en otra página, no se ve en esta, y los services de esta se corren según el orden de RN3.
- **Editar un service**: se sigue en la misma página y aparece "Service actualizado.". Si el cambio de fecha lo lleva a otra página, o si con la búsqueda o el filtro deja de coincidir (CL4 de v4), deja de verse en esta.
- **Eliminar un service**: se sigue en la misma página, aparece "Service eliminado." y el primer service de la página siguiente sube.
- Después de agregar, editar o eliminar un service, la página se vuelve a mostrar como está en ese momento, también con lo que haya cambiado desde otro dispositivo. Si quedó vacía, se muestra la última que exista (RN6), que en general es la anterior.
- La ventana del service o la confirmación para eliminarlo sigue abierta, con "Guardando…" o "Eliminando…" (RN5 de v4), hasta que llega esa página al día. Recién entonces se cierra, con la lista ya actualizada, y aparece el aviso. La lista no muestra tarjetas grises ni datos viejos (aclaración del 2026-12-01).
- Si no hay conexión, pasa lo mismo que en v4: aparece "No se pudo guardar. Revisá tu conexión e intentá de nuevo." y no se muestra ningún aviso (FR-016 de v4).

#### RN6. Página que ya no existe

- Si la página pedida ya no existe, porque se eliminaron services o vehículos desde otro dispositivo o porque se acaba de eliminar o editar un service, se muestra la última página que exista.
- Vale para las dos listas y para los resultados de la búsqueda y el filtro.
- Ejemplo con services: con 4 páginas, desde la computadora se eliminan 10 services. En el celular, al tocar "Siguiente" en la página 3, se muestra la página 3, que ahora es la última.
- Ejemplo con vehículos: con 20 vehículos, desde la computadora se eliminan 9. En el celular, al tocar "Siguiente" en la página 1 de "Mis vehículos", se sigue viendo la página 1, ahora con los 11 que quedan y sin paginador.

#### RN7. Cambio de página y espera

- Cada página se pide en el momento de mostrarla y muestra la lista como está entonces (CL5). En "Mis vehículos" también, aunque la cuenta tenga como máximo 20 vehículos (aclaración del 2026-12-01).
- Al tocar "Anterior" o "Siguiente":
  - La pantalla vuelve arriba de todo, sin animación, aunque el principio de la lista ya esté a la vista (aclaración del 2026-12-02).
  - El foco pasa al principio de la lista, así con Tab se sigue por la primera tarjeta de la página nueva.
  - Cuando llega la página, el paginador se actualiza y el lector de pantalla anuncia "Página X de Y".
- Mientras la lista espera una página (al cambiar de página, al buscar, al elegir un año, al tocar "Limpiar filtros" y al tocar "Reintentar"; después de agregar, editar o eliminar un service no, porque espera la ventana, RN5):
  - En lugar de la lista se ven las tarjetas grises de RN9 de v4, y el lector de pantalla anuncia "Cargando…".
  - El encabezado, "← Mis vehículos", el título o la patente, la cantidad de services, el último service, los botones, la búsqueda, el filtro, el contador y el paginador quedan en su lugar, con lo que mostraban, hasta que llega la página.
  - "Anterior" y "Siguiente" no responden, y no cambian de color ni de texto, como los botones de RN5 de v4 mientras se procesa una acción. Tocar dos veces "Siguiente" avanza una sola página.
- Cuando llega la página, todo lo que depende de la lista se actualiza junto con ella, así la pantalla nunca se contradice (aclaración del 2026-12-01):
  - En la pantalla de un vehículo: el paginador, la cantidad de services, el "Último", las opciones del filtro por año y el contador "Mostrando X de Y services".
  - En "Mis vehículos": el paginador y el total de vehículos, que también usa el aviso del máximo de 20.
  - Ejemplo: con 37 services, desde la computadora se eliminan 10. En el celular, al tocar "Siguiente" en la página 3, aparecen juntos "Página 3 de 3" y "27 services".
- La búsqueda pide los resultados cuando se deja de escribir por un momento, unos 300 milisegundos, y no con cada letra. Mientras se escribe, el foco sigue en la búsqueda y la pantalla no se mueve. Elegir un año o tocar "Limpiar filtros" los pide enseguida. Al buscar o filtrar, el lector de pantalla anuncia el contador, como en v4.
- Si la página no llega por falta de conexión, en lugar de la lista se ve el estado "No se pudo cargar." de RN9 de v4, con "Revisá tu conexión." y "Reintentar", que vuelve a pedir esa misma página (CL6). El paginador sigue mostrando la última página que se vio, y "Anterior" y "Siguiente" vuelven a responder.
- Cambiar de página es una acción: los mensajes fijos de FR-016 de v4 desaparecen, como con cualquier otra acción (CL14).

#### RN8. Rendimiento

- Con 1.000 services en un vehículo, tardan menos de 1 segundo:
  - mostrar la primera página;
  - cambiar de página;
  - mostrar los resultados de una búsqueda o del filtro por año.
- En "Mis vehículos", cambiar de página también tarda menos de 1 segundo, con 20 vehículos de 100 services cada uno.
- Estos tiempos se cumplen también con los 1.000 dueños simultáneos de RN8 de v2.
- Los tiempos de "Mis vehículos" (RN4 de v3) y de la libreta (RN8 de v2) no cambian.
- Guardar, editar y eliminar un service siguen tardando menos de 1 segundo (RN8 de v2), contando la página al día con la que se cierra la ventana o la confirmación (RN5), también en un vehículo con 1.000 services.
- Cómo se mide, igual que en RN8 de v2:
  - **Con 1.000 dueños** (CA21): la prueba mide cuánto tarda Guantera en responder cada acción, sin contar la red ni el celular del dueño. El 95 % de las veces, cada acción tiene que cumplir su tiempo, y ninguna puede terminar en error. El perfil de la prueba está en Assumptions.
  - **En el celular** (CA20): en el celular de referencia de v1, con datos móviles 4G y Guantera ya abierta antes en ese celular. La primera página, desde que se toca el vehículo en "Mis vehículos" hasta que se ve (RN4 de v3). El cambio de página, desde que se toca "Anterior" o "Siguiente" hasta que se ve la página nueva. La búsqueda, desde la última letra escrita hasta que se ven los resultados, contando la pausa de RN7. El filtro, desde que se elige el año.

### Textos de la interfaz

Siguen vigentes todos los textos de v1 a v4. v5 suma estos:

| Situación                                                | Texto                                                                                                   |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Paginador                                                | Anterior — Página [X] de [Y] — Siguiente. Desde 1.000, con punto de miles: Página 1 de 1.000            |
| Al cambiar de página (lector de pantalla)                | Página [X] de [Y]                                                                                       |
| Mientras la lista espera una página (lector de pantalla) | Cargando… (el mismo de v4)                                                                              |
| Si la página no llega                                    | Los del estado "No se pudo cargar." de RN9 de v4: No se pudo cargar. — Revisá tu conexión. — Reintentar |

### Key Entities

- **Cuenta, vehículo, service, sesión, enlaces, copia de seguridad y entrada del registro de actividad**: los mismos de v4. v5 no agrega ningún dato.
- **Página**: una parte de una lista, de hasta 12 vehículos o 10 services, en el orden de RN3. No se guarda en la cuenta ni en el dispositivo: va en la dirección de la pantalla, junto con el año elegido del vehículo (RN4).
- **Resultados de la búsqueda y el filtro**: los services del vehículo que cumplen RN13 a RN15 de v4, buscados entre todos y mostrados de a páginas. Como en v4, no se guardan.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: En el celular de referencia con datos móviles 4G, en un vehículo con 1.000 services, la primera página aparece en menos de 1 segundo desde que se toca el vehículo, y cada cambio de página, cada búsqueda y cada filtro por año, también en menos de 1 segundo. _(CA20, RN8)_
- **SC-002**: La prueba de 1.000 dueños simultáneos, con el perfil de Assumptions, informa que para cada acción de RN8 de v2, de RN4 de v3 y de RN8 de esta spec, el 95 % de las veces se cumplió su tiempo. También informa que ninguna acción terminó en error, que ningún dueño recibió datos de otra cuenta y que ninguna página tuvo services de otro vehículo. _(CA21)_
- **SC-003**: Con 37 services, el dueño encuentra el cambio de correa de la última página escribiendo "correa", sin tocar "Siguiente": aparece en la primera página de resultados. _(HU4, CA7)_
- **SC-004**: Desde el celular de referencia, con 20 vehículos en la cuenta, el dueño sigue cargando un service en el último vehículo, que ahora está en la página 2, en menos de 1 minuto, desde que abre Guantera hasta que ve "Service guardado.". _(HU2, SC-010 de v4)_
- **SC-005**: El paginador se ve y se comporta igual en "Mis vehículos" y en la pantalla de un vehículo, y a 320 px de ancho, también con la letra al 200 %, no se desplaza de costado ni tapa nada. _(CA14, CA18, CL12)_
- **SC-006**: Solo con el teclado en una computadora, y solo con TalkBack o VoiceOver en un celular, se pasa de página en las dos listas, y el lector de pantalla anuncia "Página X de Y" en cada cambio. _(CA19)_
- **SC-007**: Con "Slow 4G", tocar dos veces seguidas "Siguiente" avanza una sola página, y mientras carga se ven tarjetas grises en la lista, con el resto de la pantalla en su lugar. _(CA16, CA17)_
- **SC-008**: Los criterios CA1–CA21 de esta spec y los de v1 a v4 que siguen vigentes se cumplen al usar la aplicación como lo haría el dueño, desde un celular y desde una computadora.

## Assumptions

- Siguen valiendo los supuestos de v1 a v4: navegadores, celular de referencia con datos móviles 4G, conexión a internet necesaria para usar Guantera, quien recibe la libreta, servicio de envío de emails y sistema visual de v4.
- v5 no pide ni guarda ningún dato nuevo (principio 5 de la constitución). La página que se ve no se guarda en ningún lado.
- La búsqueda y el filtro encuentran exactamente lo mismo que en v4 (RN13 a RN15 de v4). Solo cambia que buscan entre todos los services aunque la lista se vea de a páginas.
- La búsqueda admite hasta 500 caracteres, los mismos que "Qué se hizo" (CL8 de v1): el campo no deja escribir más.
- Las tarjetas grises son las 3 de RN9 de v4, con la forma de la tarjeta de cada lista, también al cambiar de página.
- La pausa de unos 300 milisegundos de la búsqueda (RN7) es corta para que los resultados se sientan inmediatos y larga para no pedir una página por cada letra.
- El máximo de 20 vehículos se controla con el total de la cuenta que llegó con la última página (RN7), no con los vehículos que muestra la página: con 20 vehículos, "Agregar vehículo" muestra "Llegaste al máximo de 20 vehículos." también desde la página 1, que muestra 12 (RN1 de v3, FR-016 de v4).
- Cambiar de página es una lectura: no cambia ningún dato y no lleva aviso de RN10 de v4.
- **Letra al 200 % en un celular de 320 px** (CL25 de v4, aclaración del 2026-12-02): el encabezado pasa a dos filas si "Guantera" y "Cerrar sesión" no entran juntos, con "Cerrar sesión" abajo, a la derecha. Los botones que ocupan todo el ancho en el celular tienen 8 px de relleno a los costados. Una palabra de un título o de un botón que no entra en su lugar se parte en sílabas, con guion. Las fechas no se parten: la flecha de la tarjeta de un vehículo y el costo de la de un service bajan a otro renglón, a la derecha. Los campos angostos para su letra, y el botón de "No se pudo cargar.", tienen 8 px de relleno a los costados, "Mostrar" pasa debajo del campo de la contraseña, y lo que igual no entra en un campo de un renglón termina en "…" mientras el campo no tiene el foco. Con la letra normal, en todos los anchos, todo se ve igual que en v4. Un texto que escribió el dueño, como un email largo o "Qué se hizo", se sigue partiendo donde haga falta para que nada se desplace de costado.
- **Prueba de 1.000 dueños** (RN8, CA21, SC-002): sigue el perfil de v3 con un cambio. En las 500 cuentas con 20 vehículos, 19 tienen 100 services y uno tiene 1.000, en total unos 1.450.500 services. En cada vuelta, esas cuentas también pasan a la página 2 de "Mis vehículos", abren el vehículo de 1.000 services, pasan dos páginas, buscan una palabra y eligen un año. La libreta se sigue descargando de un vehículo de 100 services, como en v2 y v3. La prueba también comprueba que ninguna página trae services de otro vehículo.
- Lo que quedó pendiente de v4 pasa a esta versión y las tareas de esta versión lo incluyen: las verificaciones manuales T090–T116 de [tasks.md de v4](../004-diseno-busqueda/tasks.md), que incluyen las de v3 y v2; la comprobación de los 48 px de alto con pantalla táctil en el celular real; T069 (la herramienta que detecta pedidos repetidos todavía no ve las rutas de la API); y la decisión sobre cómo se marca el campo Email para los gestores de contraseñas, que quedó abierta en el cierre de v4. El dueño la tomó al planificar (Clarifications): el Email pasa a ser un campo de texto con el teclado de email, marcado como nombre de usuario. Las verificaciones se hacen sobre v5.

### Fuera de alcance

- Números de página para saltar a una página puntual, o botones de primera y última página.
- Elegir cuántos vehículos o services se ven por página.
- Desplazamiento infinito o botón "Cargar más".
- Recordar la página al volver a entrar a una pantalla con "← Mis vehículos", con "Guantera" o con una tarjeta (con Atrás, al actualizar y con un enlace copiado sí se ve, porque está en la dirección, RN4), y poner en la dirección o recordar lo que se escribió en la búsqueda.
- Paginar la libreta o cambiar su contenido.
- Cambiar los tiempos de la libreta.
- Paginar cualquier otra lista.
- Todo lo que ya estaba fuera de alcance en v1, v2, v3 y v4: pagos y planes, más de 20 vehículos por cuenta, ponerle un nombre o apodo a un vehículo, ordenar, buscar o filtrar vehículos, un selector para pasar de un vehículo a otro sin volver a "Mis vehículos", recordar el último vehículo que se vio, mover un service de un vehículo a otro, una libreta con varios vehículos, compartir un vehículo con otra cuenta, usar Guantera sin conexión o sin cuenta, iniciar sesión con Google, Facebook u otros servicios, verificación en dos pasos, cambiar el email de la cuenta, cambiar la contraseña sin la recuperación por email, ver o cerrar las sesiones de otros dispositivos (salvo al crear una contraseña nueva o al eliminar la cuenta), pedir otros datos personales, pasar a la cuenta los datos de v1, transferir el historial de una patente a otra cuenta, ver los cambios de otro dispositivo sin actualizar la pantalla, una página de privacidad o de términos, avisos por email de inicios de sesión o cambios de contraseña, importar datos, otros datos del vehículo o del service, recordatorios, totales, estadísticas o comparaciones, buscar en otros datos del service además de "Qué se hizo", filtrar por rango de fechas, kilometraje o costo, ordenar los services de otra forma, recordar la búsqueda o el filtro (salvo el año, que va en la dirección de la pantalla del vehículo, RN4), descargar una libreta solo con los services filtrados, modo oscuro, elegir colores o temas, logo, ilustraciones o fotos, elementos 3D, parallax, sonidos o animaciones decorativas, compartir la libreta desde la app, verificar la patente en un registro oficial, otros idiomas o monedas y la accesibilidad de la libreta PDF.
