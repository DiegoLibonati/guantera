# Feature Specification: Guantera v4 — Diseño, búsqueda y último service

**Feature Branch**: `004-diseno-busqueda`

**Created**: 2026-11-30

**Status**: Approved

**Input**: User description: "Especificación: Guantera v4. Le da a toda la aplicación un estilo visual inspirado en una libreta de papel, suma búsqueda y filtro por año en los services y muestra el último service de cada vehículo. Los datos, las reglas y el contenido de la libreta no cambian. Incluye objetivo, usuarios, HU1–HU6, RF1–RF15, RN1–RN17, CA1–CA38, CL1–CL12, los cambios sobre v1, v2 y v3 y lo que queda fuera de alcance."

**Base**: esta spec cambia [Guantera v1](../001-libreta-services/spec.md), [Guantera v2](../002-cuentas-sincronizacion/spec.md) y [Guantera v3](../003-varios-vehiculos/spec.md). Todo lo de v1, v2 y v3 sigue vigente salvo lo que indica la sección [Cambios sobre v1, v2 y v3](#cambios-sobre-v1-v2-y-v3). Las referencias a las otras specs dicen siempre "de v1", "de v2" o "de v3" (por ejemplo, "RN6 de v1"). Sin esa aclaración, el número es de esta spec.

Todas las medidas en px de esta spec corresponden al tamaño de letra normal del navegador, que es de 16 px (RN2). "Celular", "tablet" y "computadora" son los anchos de pantalla de RN3.

## Clarifications

### Session 2026-11-30

- Q: RN1 dice que ningún otro color aparece en la aplicación, pero RN5 dice que los botones de peligro "se oscurecen" al pasar el mouse. ¿Qué color usan? → A: #8C1D18, para el fondo del botón de peligro y para el texto de peligro al pasar el mouse o presionar. El blanco sobre #8C1D18 da 9,1 a 1. Queda en RN1 y RN5.
- Q: El calendario del dispositivo muestra la fecha según el idioma del dispositivo: DD/MM/AAAA en un celular en español de Argentina, pero "03/15/2026" o "Mar 15, 2026" en uno en inglés. ¿Cómo se cumple el DD/MM/AAAA del principio 2 de la constitución? → A: El campo Fecha muestra siempre DD/MM/AAAA y se puede escribir, como hoy, y además abre el calendario del dispositivo. Al escribir la fecha en el celular aparece el teclado numérico. Siguen la pista "DD/MM/AAAA" y todos los mensajes de RN2 de v1. Queda en RN6. La pregunta del calendario, más abajo, lo ajusta: en el celular la fecha ya no se escribe.
- Q: ¿Qué encuentra una búsqueda con varias palabras, como "cambio aceite"? → A: Cada palabra se busca por separado y tienen que estar todas, en cualquier orden: "cambio aceite" y "filtro aceite" encuentran "Cambio de aceite y filtro". Queda en RN13.
- Q: RN8 da el texto para eliminar un vehículo con 5 services. ¿Qué dice con 0 y con 1? ¿Se mantiene el consejo "Si querés una copia, descargá la libreta antes." de v1 y v3? → A: Sin services, solo "No se puede deshacer."; con 1, "También se borra su service. No se puede deshacer."; desde 1.000, la cantidad lleva punto de miles. El consejo de la copia se mantiene al final de las dos confirmaciones: la del vehículo, solo si tiene services, y la de la cuenta. Queda en RN8.
- Q: Mientras se ve el estado "Sin services", ¿se ve "Descargar libreta"? → A: No. Se oculta junto con "Agregar service", y deja de aplicar FR-012 de v1 (al tocarlo sin services se mostraba "Todavía no cargaste ningún service."). Queda en RN9.
- Q: "Este vehículo fue eliminado desde otro dispositivo.", "Este service fue eliminado desde otro dispositivo." y "Llegaste al máximo de 20 vehículos." ¿son avisos de RF14? → A: No. Siguen fijos en la pantalla, en el rojo de los errores, hasta la próxima acción: explican por qué cambió la pantalla y no conviene que se vayan solos. Queda en FR-016 y RN10.
- Q: RF7 cambia la pantalla del enlace de recuperación que ya no sirve. ¿Y el enlace de confirmación del email que venció o ya se usó (RN10 de v2)? → A: Usa el mismo formato: título "Este enlace ya no sirve", texto "Venció o ya se usó. Iniciá sesión para pedir uno nuevo." y el botón principal "Iniciar sesión". Queda en FR-007.
- Q: RN6 pone la pista "Al menos 8 caracteres." al crear la cuenta, pero el máximo de 64 se sigue controlando, y no dice nada de "Contraseña nueva". ¿Qué pista llevan? → A: "Entre 8 y 64 caracteres." en las dos, como hoy, porque avisa los dos límites. Queda en RN6.
- Q: ¿Se aceptan los supuestos propuestos? Son la tablet, la lista de services en una columna, cómo se abren y se cierran las ventanas, el botón mientras se procesa, los títulos de las ventanas, las pantallas sin sesión, los tipos de los botones que RN5 no nombra, el encabezado, la búsqueda y el filtro sin etiqueta visible, el contador, el último service con filtros, la carga, los avisos, la fecha al cargar, el kilometraje y el costo, los límites de "Qué se hizo", las tipografías servidas por Guantera, la libreta, la accesibilidad, lo que viene de v3 y los controles del dispositivo. → A: Sí, todos. Quedan en las reglas de negocio, los casos límite y la sección Assumptions.
- Q: En el celular, un toque en el campo Fecha no puede abrir a la vez el teclado numérico y el calendario. ¿Cómo se abre el calendario? → A: En el celular, el campo muestra la fecha como DD/MM/AAAA y al tocarlo se abre el calendario del dispositivo, sin teclado. En la computadora se escribe como hoy. Se quitan el teclado numérico y las barras automáticas, que solo hacían falta para escribir en el celular. Queda en RN6 y CL19.
- Q: (durante `/speckit-clarify`) En el celular, ¿las confirmaciones para eliminar un service o un vehículo se abren a pantalla completa, como las ventanas, o como una tarjeta centrada sobre el fondo oscurecido? → A: Como una tarjeta centrada sobre el fondo oscurecido, a 16 px de los bordes, con los botones apilados a todo el ancho de la tarjeta: la acción arriba y "Cancelar" abajo. Es corta, y deja ver sobre qué service o vehículo se pregunta. Las ventanas de FR-005, incluida "Eliminar tu cuenta", siguen a pantalla completa. Queda en RN8.
- Q: (durante `/speckit-clarify`) Con una confirmación para eliminar abierta, ¿qué pasa al tocar Atrás en el navegador o en el celular? → A: Atrás cierra la confirmación sin eliminar nada, y se sigue en la misma pantalla, igual que con las ventanas. La confirmación no tiene dirección propia: al actualizar la pantalla, desaparece. Queda en RN8 y CL28.
- Q: (durante `/speckit-plan`) RN1 dice que los enlaces siempre van subrayados, pero "Guantera" del encabezado es un enlace con estilo propio. ¿Va subrayado? → A: No. Es el nombre de la aplicación: se subraya solo al pasar el mouse y tiene el anillo de foco con Tab. Queda en RN1.
- Q: (durante `/speckit-plan`) Dentro del filtro por año cerrado y de la búsqueda, el navegador dibuja una flecha y una cruz para borrar. ¿Se dejan? → A: La flecha del filtro sí, dibujada por el navegador en el color del texto, porque avisa que es una lista. La cruz de la búsqueda no: es un gris fuera de RN1, y "Limpiar filtros" ya vacía la búsqueda. Queda en RN6.
- Q: (durante `/speckit-plan`) En v1 la letra raíz quedó fija en 16 px, y así la opción de tamaño de letra del navegador no cambia nada. ¿Se cambia para cumplir RN2 y CA9? → A: Sí. Con la letra normal sigue siendo de 16 px, y crece con la del navegador. Queda en RN2.

### Session 2026-12-01

- Q: (después de implementar, al ver la aplicación) Newsreader, con serifa, hace que Guantera parezca un diario. ¿Qué tipografías usa? → A: Inter para todo, títulos incluidos, y Barlow Semi Condensed Bold solo para "Guantera" y la patente como chapa, en la web y en la libreta. Barlow es angosta, como la letra de las chapas y los carteles de ruta. Se saca Newsreader. El dueño lo eligió entre cuatro opciones compuestas lado a lado: solo Inter, títulos en Barlow, todo en Barlow, y esta. Queda en RN2 y RN16.
- Q: (después de implementar, al ver la aplicación) Papel crema con verde inglés es una combinación muy vista en páginas hechas con inteligencia artificial. ¿Qué colores usa? → A: Los de la patente Mercosur: blanco, tinta y el azul de su franja (#0B3A8E, "azul patente"), sobre un fondo gris claro. El encabezado es una franja azul con el texto en blanco, y cada chapa lleva la franja arriba, en la web y en la libreta. El rojo de peligro no cambia. El dueño la eligió entre cuatro paletas compuestas lado a lado: la de papel y verde inglés, esta, la de chapa negra y la de amarillo de señal. Queda en RN1, RN2, RN5 y RN16.
- Q: (al ver el inicio de sesión) Hay mucho espacio entre "Email" y "Contraseña", y entre "Crear una cuenta" y "Me olvidé la contraseña". → A: Se achica sin perder la línea fija de RN6: la línea de pista, aunque esté vacía, ya separa un campo del siguiente, así que debajo de ella van 8 px y no 16. Los enlaces de abajo van uno debajo del otro sin espacio entre sus áreas táctiles de 44 px. Queda en RN4.
- Q: (después de achicar los espacios) La línea de pista vacía es la que separa tanto "Email" de "Contraseña". ¿Puede no ocupar lugar cuando no hace falta? → A: Sí. La línea se ve solo si el campo tiene pista o un error. Los campos sin pista (Email, Contraseña al iniciar sesión y en "Eliminar tu cuenta", Kilometraje y Costo) no la reservan: cuando aparece un error, lo de abajo baja un renglón. Entre un campo y lo que sigue vuelven los 16 px. Reemplaza lo de los campos de la respuesta anterior; lo de los enlaces sigue. Queda en RN4 y RN6.
- Q: (al reabrir la spec, con la auditoría de [auditoria-ui.md](./auditoria-ui.md)) ¿Se ajustan los espaciados, la escala de letra y los botones a Material Design 3, las guías de Apple y WCAG 2.1, por tamaño de pantalla? → A: Sí, todo lo de la auditoría: "Agregar service" y "Descargar libreta" uno debajo del otro en el celular; 48 px de alto con pantalla táctil y 44 con mouse; títulos que crecen con la pantalla; en las pantallas sin sesión, el título más grande que "Guantera"; más relleno a los costados de los botones; el botón principal a todo el ancho en el celular también sin sesión; el contenido del encabezado alineado con la columna en la computadora; más espacio entre tarjetas desde la tablet y entre bloques en la computadora; "Qué se hizo" con hasta unos 70 caracteres por renglón; y la ventana del service más ancha. No se suma un tercer corte de pantalla para los márgenes de 32 px en tablets grandes: siguen los cortes de RN3. Queda en RN2 a RN6.
- Q: (después de la auditoría, al ver el filtro por año) La flecha del filtro queda pegada al borde derecho, en la computadora y en el celular. ¿Cómo se corrige? → A: Chrome dibuja su flecha a una distancia fija del borde e ignora el relleno del campo, así que la flecha pasa a dibujarla Guantera: una flecha hacia abajo de línea, como la lupa de la búsqueda, en el color del texto y a 16 px del borde derecho. Sigue avisando que es una lista, y la lista abierta la sigue dibujando el dispositivo. Reemplaza la respuesta de la flecha dada durante `/speckit-plan`. Queda en RN5 y RN6.
- Q: (al ver la pantalla del vehículo) ¿La flecha de "← Mis vehículos" va subrayada? → A: No. Solo va subrayado el texto "Mis vehículos": la flecha es decorativa y el lector de pantalla no la lee. Queda en RN1.
- Q: (después de sacarle el subrayado a la flecha) ¿"← Mis vehículos" va subrayado siempre o solo al pasar el mouse? → A: Solo al pasar el mouse, como "Guantera" del encabezado: es navegación y la flecha ya avisa que es un enlace. Al pasar el mouse se subraya solo el texto, nunca la flecha. En el celular no se subraya, porque no hay mouse; con el teclado se ve el anillo de foco. Los demás enlaces y botones de texto siguen siempre subrayados. Queda en RN1 y RN5.
- Q: (al ver el encabezado) "Cerrar sesión" sigue subrayado. ¿No debería comportarse como "Guantera" y "← Mis vehículos"? → A: Sí. En la franja azul del encabezado, "Cerrar sesión" va sin subrayar y se subraya solo al pasar el mouse; con el teclado se ve el anillo de foco blanco. Reemplaza el subrayado que se engrosaba al pasar el mouse. Queda en RN1 y RN5.

## User Scenarios & Testing _(mandatory)_

### Contexto y usuarios

Guantera funciona, pero no tiene diseño. Usa la fuente del sistema, dos tamaños de letra y un solo color para todo, así que "Eliminar cuenta" se ve igual que "Entrar". En la computadora muestra la misma columna angosta que en el celular. No reacciona al pasar el mouse, y mientras carga queda la pantalla en blanco. Además, con 40 services no hay forma de encontrar uno.

Guantera v4 le da a toda la aplicación un estilo visual sobrio, fácil de leer y con identidad propia, tomado de la libreta de services y de la patente del auto (aclaraciones del 2026-12-01). También suma búsqueda y filtro por año en los services, y muestra el último service de cada vehículo. Los datos, las reglas y el contenido de la libreta no cambian.

- **Dueño de vehículos**: el mismo de v3. Usa Guantera desde el celular, muchas veces en la calle, o desde la computadora.
- **Quien mira la pantalla del dueño**: un comprador o un mecánico. No usa Guantera: ve lo que el dueño le muestra.
- **Quien recibe la libreta**: el mismo de v1.

Usos reales:

- Está en el taller, al sol, con el celular en la mano. La pantalla se lee bien, los botones se tocan sin errar y la fecha se elige de un calendario.
- El mecánico pregunta cuándo fue el último cambio de correa. Escribe "correa" y aparece al instante.
- Le muestra la pantalla a un comprador. Se ve como un registro prolijo y confiable, y borrar algo nunca se confunde con guardar.

### User Story 1 - Cargar un service en el taller, desde el celular (Priority: P1)

(HU4) El dueño lee bien la pantalla al sol desde el celular y carga un service en el taller sin errar los toques.

**Why this priority**: Es el uso más frecuente de Guantera y el que más sufre la falta de diseño. Toda la aplicación pasa por el sistema visual de esta historia.

**Independent Test**: En el celular de referencia, iniciar sesión, entrar a un vehículo y cargar un service con errores y sin errores, revisando colores, tipografías, campos, botones y el aviso final.

**Acceptance Scenarios**:

1. **Dado** cualquier pantalla de Guantera, **cuando** se mira, **entonces** el fondo es gris claro, el encabezado es azul patente, las tarjetas son blancas, "Guantera" y las patentes usan Barlow Semi Condensed, el resto del texto, títulos incluidos, usa Inter y el botón principal es azul patente con texto blanco. _(CA1, RN1, RN2)_
2. **Dado** la pantalla de AB 123 CD, **cuando** se mira, **entonces** la patente se ve como chapa y es lo más grande de la pantalla. En "Mis vehículos", cada patente también se ve como chapa. _(CA7, RN2)_
3. **Dado** la pantalla de AB 123 CD en el celular, **cuando** se toca "Agregar service", **entonces** se abre la ventana "Agregar service" a pantalla completa, con "Fecha" completo con la fecha de hoy. _(CA15, CA19, FR-009)_
4. **Dado** esa ventana en el celular, **cuando** se toca "Fecha", **entonces** se abre el calendario del teléfono, sin teclado, y la fecha elegida se ve como DD/MM/AAAA en el campo, aunque el teléfono esté en otro idioma. _(CA19, RN6)_
5. **Dado** esa ventana en el celular, **cuando** se elige en el calendario una fecha posterior a hoy y se toca "Guardar", **entonces** aparece "La fecha no puede ser posterior a hoy." y no se guarda nada. _(CL19, RN6, RN2 de v1)_
6. **Dado** esa ventana, **cuando** se mira, **entonces** "Kilometraje" muestra "km" adentro del campo, a la derecha, y "Costo (opcional)" muestra "$" adentro del campo, a la izquierda. _(CA20, RN6)_
7. **Dado** esa ventana con "Qué se hizo" vacío, **cuando** se toca "Guardar", **entonces** el borde del campo se pone rojo, "Ingresá qué se hizo." reemplaza a "Hasta 500 caracteres." debajo del campo y el botón "Guardar" no se mueve de lugar. _(CA18, RN6)_
8. **Dado** esa ventana con datos válidos, **cuando** se toca "Guardar" dos veces seguidas, **entonces** el botón muestra "Guardando…", no se puede volver a tocar y se guarda un solo service. Después la ventana se cierra y aparece "Service guardado." abajo, que desaparece solo a los 3 segundos. _(CA30, CL11, RN5, RN10)_
9. **Dado** un celular de 320 px de ancho, **cuando** se recorren todas las pantallas y ventanas, **entonces** nada se desplaza de costado y todos los botones tienen al menos 44 px de alto. _(CL12, RN3, RN5)_

---

### User Story 2 - Borrar sin confundirlo con guardar (Priority: P1)

(HU5) El dueño reconoce de un vistazo qué botones borran algo, y nunca borra sin querer.

**Why this priority**: Borrar no se puede deshacer. Es lo que más daño hace si se confunde, y hoy "Eliminar cuenta" se ve igual que "Entrar".

**Independent Test**: Recorrer todas las pantallas y ventanas buscando los botones rojos y los principales, y abrir y cancelar cada confirmación de eliminar.

**Acceptance Scenarios**:

1. **Dado** cualquier pantalla o ventana, **cuando** se mira, **entonces** tiene como máximo un botón azul patente con fondo. _(CA2, RN5)_
2. **Dado** cualquier pantalla o ventana, **cuando** se buscan los botones y enlaces para eliminar, **entonces** todos son rojos, y ningún otro botón es rojo. _(CA3, RN1, RN5)_
3. **Dado** "Mis vehículos", **cuando** se mira, **entonces** "Eliminar cuenta" aparece al final, debajo de los vehículos y separado por una línea, y no al lado de "Cerrar sesión". _(CA13, FR-003)_
4. **Dado** la pantalla de un vehículo, **cuando** se mira, **entonces** "Corregir patente" y "Eliminar vehículo" aparecen al final, debajo de la lista, separados por una línea. _(CA16, FR-004)_
5. **Dado** un service del 15/03/2026 a 45.000 km, **cuando** se toca su "Eliminar", **entonces** se abre la confirmación "¿Eliminar este service?" con el texto "15/03/2026 · 45.000 km. No se puede deshacer.", "Cancelar" a la izquierda y "Eliminar" en rojo a la derecha, y el foco en "Cancelar". _(CA33, RN8)_
6. **Dado** AB 123 CD con 5 services, **cuando** se toca "Eliminar vehículo", **entonces** se abre "¿Eliminar AB 123 CD?" con "También se borran sus 5 services. No se puede deshacer. Si querés una copia, descargá la libreta antes." y los botones "Cancelar" y "Eliminar vehículo". _(RN8)_
7. **Dado** A 123 BCD sin services, **cuando** se toca "Eliminar vehículo", **entonces** la confirmación dice solo "No se puede deshacer." Con 1 service dice "También se borra su service. No se puede deshacer. Si querés una copia, descargá la libreta antes." _(RN8)_
8. **Dado** "Mis vehículos", **cuando** se toca "Eliminar cuenta", **entonces** se abre la ventana "Eliminar tu cuenta" con "Se borran tu email, tus vehículos y todos sus services.", "No se puede deshacer." en negrita, "Si querés una copia, descargá la libreta de cada vehículo antes.", el campo "Contraseña" y los botones "Cancelar" y "Eliminar cuenta". _(CA15, RN8)_
9. **Dado** cualquier confirmación de eliminar, **cuando** se toca "Cancelar", la tecla Escape o Atrás del navegador o del celular, **entonces** se cierra, no cambia nada y se sigue en la misma pantalla. Tocar el fondo oscurecido no la cierra. _(RN8, CL28)_
10. **Dado** el celular, **cuando** se toca "Eliminar" en un service, **entonces** la confirmación se abre como una tarjeta centrada sobre el fondo oscurecido, sin ocupar toda la pantalla, con "Eliminar" arriba y "Cancelar" abajo, los dos a todo el ancho de la tarjeta. _(RN8, RN5)_

---

### User Story 3 - Buscar cuándo se hizo un trabajo (Priority: P1)

(HU1) El dueño escribe una palabra y ve enseguida los services en los que aparece, para saber cuándo hizo un trabajo.

**Why this priority**: Es la función nueva de v4. Con 40 services, hoy no hay forma de encontrar uno.

**Independent Test**: En un vehículo con services de textos variados, buscar palabras completas, partes de palabras, con y sin tildes, en mayúsculas y con varias palabras, y revisar los resultados y el contador.

**Acceptance Scenarios**:

1. **Dado** AB 123 CD con "Cambio de aceite y filtro" (15/03/2026) y "Rotación de cubiertas" (10/01/2026), **cuando** se busca "aceite", **entonces** se ve solo el primero y "Mostrando 1 de 2 services". _(CA23, RN13)_
2. **Dado** ese mismo vehículo, **cuando** se busca "ACEITE", "acei", "cambio aceite" o "filtro aceite", **entonces** se ve "Cambio de aceite y filtro". _(RN13)_
3. **Dado** un service "Cambio de batería", **cuando** se busca "bateria", **entonces** aparece. _(CA24, RN13)_
4. **Dado** una búsqueda sin resultados, **cuando** se mira la lista, **entonces** se ve el estado "No hay services que coincidan." con el botón "Limpiar filtros", y al tocarlo vuelven a verse todos los services. _(CA27, RN9)_
5. **Dado** una búsqueda con solo espacios, **cuando** se mira la lista, **entonces** se ven todos los services, sin contador. _(CL1, RN13)_
6. **Dado** un vehículo sin services, **cuando** se abre su pantalla, **entonces** no se ven la búsqueda ni el filtro, solo el estado "Todavía no cargaste ningún service." _(CL2, RN9)_
7. **Dado** la búsqueda "aceite" con su service a la vista, **cuando** se edita y su texto pasa a "Rotación de cubiertas", **entonces** aparece "Service actualizado." y el service deja de verse en la lista filtrada. _(CL4)_
8. **Dado** un service con "Qué se hizo" de 500 caracteres y varios renglones, **cuando** aparece en la lista o en una búsqueda, **entonces** se ve completo en su tarjeta, en varias líneas. _(CL8, RN7)_
9. **Dado** un vehículo con 100 services, **cuando** se escribe una búsqueda, **entonces** los resultados aparecen mientras se escribe, en menos de 1 segundo. _(CA37, RN17)_

---

### User Story 4 - Revisar los services de un año (Priority: P2)

(HU2) El dueño ve solo los services de un año, solos o junto con una búsqueda, para revisar el mantenimiento de ese año.

**Why this priority**: Complementa la búsqueda. Sin ella, la búsqueda ya resuelve el caso principal.

**Independent Test**: En un vehículo con services de varios años, elegir años, combinarlos con búsquedas, eliminar el único service de un año, pasar a otro vehículo y descargar la libreta con filtros activos.

**Acceptance Scenarios**:

1. **Dado** AB 123 CD con services de 2024 y de 2026, **cuando** se abre el filtro, **entonces** las opciones son "Todos los años", "2026" y "2024", sin 2025. _(CA25, RN14)_
2. **Dado** ese vehículo, **cuando** se elige 2026, **entonces** se ven solo los services de 2026, en el orden de RN6 de v1. _(CA25, RN15)_
3. **Dado** un vehículo con services de 2025, **cuando** se busca "aceite" con 2025 elegido, **entonces** se ven solo los services de 2025 que contienen "aceite". _(CA26, RN15)_
4. **Dado** 12 services, 2 de 2026 con "aceite", **cuando** se busca "aceite" con 2026 elegido, **entonces** se ve "Mostrando 2 de 12 services". _(RN15)_
5. **Dado** 2026 elegido y un solo service de 2026, **cuando** se elimina ese service, **entonces** aparece "Service eliminado." y el filtro vuelve a "Todos los años". _(CL3)_
6. **Dado** 12 services con un filtro que muestra 2, **cuando** se agrega un service que no coincide, **entonces** aparece "Service guardado." y el contador pasa a "Mostrando 2 de 13 services". _(CL5)_
7. **Dado** filtros activos en AB 123 CD, **cuando** se descarga la libreta, **entonces** incluye todos los services del vehículo. _(CA28, RN15)_
8. **Dado** una búsqueda y un año elegidos en AB 123 CD, **cuando** se vuelve a "Mis vehículos" y se entra a A 123 BCD, o se actualiza la pantalla, **entonces** la búsqueda y el filtro aparecen vacíos. _(CA29, RN15)_

---

### User Story 5 - Ver qué vehículo está más atrasado (Priority: P2)

(HU3) El dueño ve el último service de cada vehículo en "Mis vehículos", sin entrar a cada uno.

**Why this priority**: Con varios vehículos, es lo que el dueño mira para decidir cuál llevar al taller. Usa datos que ya existen.

**Independent Test**: Con varios vehículos, con y sin services y con dos services el mismo día, revisar "Mis vehículos" y la pantalla de cada vehículo antes y después de cargar, editar y eliminar services.

**Acceptance Scenarios**:

1. **Dado** AB 123 CD con 5 services, el más reciente del 15/03/2026 a 45.000 km, **cuando** se mira "Mis vehículos", **entonces** su tarjeta muestra la chapa, "5 services", "Último: 15/03/2026 · 45.000 km" y la flecha "›". _(CA21, RN7, RN12)_
2. **Dado** A 123 BCD sin services, **cuando** se mira "Mis vehículos", **entonces** su tarjeta muestra "Sin services" y no muestra "Último". _(CA21)_
3. **Dado** AB 123 CD, **cuando** se le carga un service más reciente y se vuelve a "Mis vehículos", **entonces** el "Último" de la tarjeta y de la pantalla del vehículo cambia a ese service. _(CA22)_
4. **Dado** dos services del 15/03/2026, a 45.000 km y a 45.200 km, **cuando** se mira "Último", **entonces** muestra "Último: 15/03/2026 · 45.200 km". _(CL7, RN12)_
5. **Dado** el último service de un vehículo, **cuando** se elimina o se edita su fecha a una más antigua, **entonces** "Último" pasa a mostrar el que ahora es el primero de la lista. Si no queda ninguno, desaparece. _(CL6)_
6. **Dado** filtros activos en AB 123 CD, **cuando** se mira su pantalla, **entonces** "Último" sigue mostrando el último service del vehículo, aunque no esté entre los resultados. _(RN12)_

---

### User Story 6 - Usar y mostrar Guantera en la computadora (Priority: P2)

El dueño usa Guantera en la computadora con una pantalla que aprovecha el ancho y reacciona al mouse y al teclado, y se la muestra a un comprador como un registro prolijo.

**Why this priority**: La computadora es el segundo uso, a la noche con los tickets. Hoy muestra la misma columna angosta que el celular.

**Independent Test**: En una computadora, recorrer todas las pantallas con el mouse y solo con el teclado, con la letra del navegador normal y en "Grande".

**Acceptance Scenarios**:

1. **Dado** la computadora, **cuando** se mira "Mis vehículos", **entonces** muestra tres tarjetas por fila y el contenido queda centrado. En una tablet, dos por fila. En el celular, una por fila. _(CA12, RN3)_
2. **Dado** cualquier pantalla con sesión, **cuando** se toca "Guantera" en el encabezado, **entonces** se ve "Mis vehículos". _(CA10, FR-002)_
3. **Dado** la computadora, **cuando** se mira el encabezado, **entonces** muestra el email de la cuenta a la izquierda de "Cerrar sesión". En el celular, solo "Cerrar sesión". _(CA11, FR-002)_
4. **Dado** un email muy largo, **cuando** se mira el encabezado en la computadora, **entonces** el email se corta con "…" y no tapa "Cerrar sesión". _(CL9)_
5. **Dado** la computadora, **cuando** se pasa el mouse sobre un botón o una tarjeta de vehículo, **entonces** cambia de color o de borde. _(CA4, RN5, RN7)_
6. **Dado** cualquier pantalla, **cuando** se recorre con la tecla Tab, **entonces** cada elemento seleccionado se ve marcado con un anillo azul patente, también el botón principal, y con uno blanco en el encabezado. _(CA5, RN5)_
7. **Dado** la lista de services, **cuando** se mira, **entonces** los montos quedan alineados uno debajo del otro: "$ 85.000,00" y "$ 9.500,00" terminan en la misma columna. _(CA6, RN2)_
8. **Dado** la computadora, **cuando** se abre la pantalla de iniciar sesión, **entonces** se ve una sola tarjeta centrada a lo alto y a lo ancho, con "Guantera" en azul patente y debajo "Tu libreta de services, siempre a mano." _(CA14, FR-006)_
9. **Dado** la pantalla de iniciar sesión, **cuando** se mira el campo "Contraseña", **entonces** "Mostrar" está adentro del campo, a la derecha, y al tocarlo cambia a "Ocultar". _(CA20, RN6)_
10. **Dado** la computadora, **cuando** se toca "Agregar vehículo", "Corregir patente", "Agregar service", "Editar" o "Eliminar cuenta", **entonces** se abre una ventana centrada sobre la pantalla oscurecida, con los botones abajo a la derecha y "Cancelar" a la izquierda de la acción. _(CA15, FR-005, RN5)_
11. **Dado** la computadora con el tamaño de letra del navegador en "Grande", **cuando** se recorren las pantallas, **entonces** el texto y los botones se ven más grandes y nada se superpone. _(CA9, RN2)_
12. **Dado** una ventana abierta, **cuando** se toca Atrás del navegador, **entonces** la ventana se cierra sin guardar y se sigue viendo la pantalla de abajo. _(FR-005)_
13. **Dado** la ventana "Agregar service" en la computadora, **cuando** se borra la fecha de hoy y se escribe "15/03/2026" en "Fecha", **entonces** se guarda con esa fecha, como en v1, y no se abre ningún calendario. _(RN6, RN2 de v1)_

---

### User Story 7 - Saber qué pasa: avisos, carga y estados (Priority: P3)

(HU6) El dueño ve un aviso cuando algo se guarda o se elimina, nunca ve la pantalla en blanco mientras carga y entiende qué hacer cuando algo no está.

**Why this priority**: Da confianza, pero las acciones ya funcionan sin estos avisos.

**Independent Test**: Hacer cada acción de RF14, cargar pantallas con una conexión lenta y sin conexión, abrir direcciones que no existen y enlaces vencidos, y revisar avisos, tarjetas grises y estados.

**Acceptance Scenarios**:

1. **Dado** cada una de estas acciones, **cuando** termina bien, **entonces** aparece su aviso: agregar un vehículo, "Vehículo agregado."; corregir la patente, "Patente corregida."; eliminar un vehículo, "Vehículo eliminado."; agregar un service, "Service guardado."; editar un service, "Service actualizado."; y eliminar un service, "Service eliminado." _(FR-014, RN10)_
2. **Dado** un aviso a la vista, **cuando** se hace otra acción con aviso, **entonces** el aviso nuevo reemplaza al anterior. _(CL10, RN10)_
3. **Dado** una conexión lenta, **cuando** se pasa de "Mis vehículos" a un vehículo, **entonces** el encabezado y "← Mis vehículos" siguen visibles y se ven tarjetas grises en lugar de una pantalla en blanco. _(CA31, FR-015)_
4. **Dado** un vehículo sin services, **cuando** se abre su pantalla, **entonces** muestra "Todavía no cargaste ningún service." con su botón "Agregar service", y arriba no aparecen otro "Agregar service" ni "Descargar libreta". _(CA32, RN9)_
5. **Dado** una cuenta sin vehículos, **cuando** se abre "Mis vehículos", **entonces** muestra "Todavía no agregaste ningún vehículo." con su botón "Agregar vehículo", y arriba no aparece otro "Agregar vehículo". _(RN9)_
6. **Dado** la dirección de un vehículo eliminado, **cuando** se abre, **entonces** se ve "No encontramos lo que buscás." con "Puede que se haya eliminado." y el botón "Ir a Mis vehículos". _(CA34, RN9)_
7. **Dado** que no hay conexión, **cuando** "Mis vehículos" o la pantalla de un vehículo no cargan, **entonces** se ve "No se pudo cargar." con "Revisá tu conexión." y el botón "Reintentar". _(RN9)_
8. **Dado** un enlace de recuperación ya usado, vencido o reemplazado, **cuando** se abre, **entonces** se ve "Este enlace ya no sirve", "Venció o ya se usó. Pedí uno nuevo para crear tu contraseña." y el botón "Pedir un enlace nuevo", sin el formulario de contraseña. _(CA17, FR-007)_
9. **Dado** un enlace de confirmación del email que venció o ya se usó, **cuando** se abre, **entonces** se ve "Este enlace ya no sirve", "Venció o ya se usó. Iniciá sesión para pedir uno nuevo." y el botón "Iniciar sesión". _(FR-007)_
10. **Dado** la opción de reducir el movimiento activada en el dispositivo, **cuando** se abre una ventana o aparece un aviso, **entonces** aparecen sin transición. _(CA8, RN11)_
11. **Dado** A 123 BCD abierto en el celular, **cuando** se elimina desde la computadora y el celular toca "Guardar" en un service, **entonces** el celular vuelve a "Mis vehículos" y muestra "Este vehículo fue eliminado desde otro dispositivo." en rojo, fijo, hasta la próxima acción. _(FR-016, RN5 de v3)_
12. **Dado** una cuenta con 20 vehículos, **cuando** se toca "Agregar vehículo", **entonces** no se abre la ventana y aparece "Llegaste al máximo de 20 vehículos." en rojo, fijo, hasta la próxima acción. _(FR-016, RN1 de v3)_
13. **Dado** un service eliminado desde otro dispositivo mientras se editaba, **cuando** se toca "Guardar" y después "← Mis vehículos", **entonces** se ve "Mis vehículos" con ese solo toque. _(FR-018)_

---

### User Story 8 - Entregar una libreta prolija (Priority: P3)

El dueño descarga la libreta de un vehículo y quien la recibe la ve con el mismo estilo de Guantera, en cualquier dispositivo.

**Why this priority**: El contenido de la libreta no cambia y ya funciona. Esta historia solo cambia su aspecto.

**Independent Test**: Descargar la libreta de un vehículo con 0, 1, 3 y 100 services, con y sin filtros, y abrirla en otro celular y en otra computadora que no tengan Guantera.

**Acceptance Scenarios**:

1. **Dado** AB 123 CD con 3 services, **cuando** se toca "Descargar libreta", **entonces** el botón muestra "Preparando libreta…" y no se puede volver a tocar hasta que termina. _(RN5)_
2. **Dado** esa libreta, **cuando** se abre, **entonces** "Guantera", "Libreta de services" y cada "Service N.º X" están en azul patente, "Guantera" y la patente de la portada, como chapa con su franja azul, en Barlow Semi Condensed, el resto en Inter, las hojas son blancas y el contenido es el mismo que en v1. _(CA35, RN16)_
3. **Dado** esa libreta, **cuando** se abre en un celular y en una computadora que no tienen Inter ni Barlow Semi Condensed instaladas, **entonces** se ve con las mismas tipografías. _(CA36, RN16)_
4. **Dado** un service con "Qué se hizo" de 500 caracteres y 20 renglones, **cuando** se descarga la libreta, **entonces** ese texto entra completo en su hoja. _(RN16, RN7 de v1)_

---

### Edge Cases

Los casos CL1 a CL12 son los de la descripción. Del CL13 en adelante salen de las aclaraciones y los supuestos aceptados.

- **CL1** — La búsqueda tiene solo espacios: se toma como vacía y se ven todos los services (RN13).
- **CL2** — El vehículo no tiene services: no se muestran la búsqueda ni el filtro, solo el estado "Sin services" (RN9).
- **CL3** — Se elimina el único service del año elegido: el filtro vuelve a "Todos los años". Pasa lo mismo si se edita la fecha del único service de ese año a otro año (RN14).
- **CL4** — Se edita un service y deja de coincidir con la búsqueda: aparece "Service actualizado." y el service deja de verse en la lista filtrada.
- **CL5** — Se agrega un service que no coincide con los filtros activos: aparece "Service guardado." y el contador se actualiza, por ejemplo a "Mostrando 2 de 13 services".
- **CL6** — Se elimina o se edita el último service: "Último" pasa a mostrar el que ahora es el primero de la lista. Si no queda ninguno, desaparece (RN12).
- **CL7** — Hay dos services el mismo día: "Último" muestra el de más kilómetros (RN12).
- **CL8** — "Qué se hizo" es largo: se muestra completo en la tarjeta, en varias líneas (RN7).
- **CL9** — El email de la cuenta es muy largo: en el encabezado se corta con "…".
- **CL10** — Hay varios avisos seguidos: cada uno reemplaza al anterior (RN10).
- **CL11** — Se toca dos veces seguidas "Guardar": se guarda una sola vez, porque el botón queda bloqueado mientras se procesa (RN5).
- **CL12** — La pantalla tiene 320 px de ancho: todo se ve sin desplazarse de costado (RN3).
- **CL13** — Se busca con varias palabras: cada una se busca por separado y tienen que estar todas, en cualquier orden. "aceite filtro" encuentra "Cambio de aceite y filtro"; "aceite correa" no lo encuentra (RN13).
- **CL14** — Se busca con o sin tildes, con ñ o con varios espacios seguidos: "rotacion" encuentra "Rotación", "cano" encuentra "Caño de escape", y "cambio" y "aceite" separados por varios espacios es lo mismo que "cambio aceite" (RN13).
- **CL15** — Un vehículo tiene 1 service y hay un filtro activo: el contador dice "Mostrando 1 de 1 service". Desde 1.000 services, lleva punto de miles: "Mostrando 2 de 1.000 services" (RN15).
- **CL16** — Los filtros no dejan ningún service: se ve el estado "No hay services que coincidan." en lugar del contador, así hay un solo "Limpiar filtros" (RN9, RN15).
- **CL17** — Hay filtros activos: "Último" sigue mostrando el último service del vehículo, aunque no esté entre los resultados (RN12).
- **CL18** — Se elimina un vehículo sin services, con 1 o con 1.000 services: la confirmación usa el texto de RN8 para esa cantidad.
- **CL19** — Se elige en el calendario del celular una fecha posterior a hoy, o anterior al 01/01/1900: al tocar "Guardar" aparece el mensaje de RN2 de v1 que corresponde, como si se hubiera escrito (RN6).
- **CL20** — El dispositivo está en otro idioma, por ejemplo en inglés: el campo Fecha muestra igual DD/MM/AAAA, también después de elegir la fecha en el calendario (RN6).
- **CL21** — Se toca el fondo oscurecido detrás de una ventana: la ventana no se cierra, así no se pierde lo escrito. Escape y "Cancelar" la cierran sin guardar y sin pedir confirmación (FR-005).
- **CL22** — Se actualiza la pantalla con una ventana abierta, o se abre su dirección: la ventana se vuelve a abrir sobre su pantalla. Atrás del navegador o del celular la cierra (FR-005).
- **CL23** — Se entra directo a la dirección de un vehículo con una conexión lenta: la patente todavía no se conoce, así que también se ve gris hasta que carga (FR-015).
- **CL24** — Después de "Este service fue eliminado desde otro dispositivo.", se toca "← Mis vehículos": se llega a "Mis vehículos" con un solo toque. Corrige el bug que quedó de v3 (FR-018).
- **CL25** — La letra del navegador está al 200 % en un celular de 320 px: nada se corta ni se tapa, y no hay desplazamiento de costado, como en FR-020 de v1.
- **CL26** — El dispositivo está en modo oscuro: Guantera se sigue viendo en modo claro, con los colores de RN1.
- **CL27** — Se vuelve a "Mis vehículos" y se entra otra vez al mismo vehículo: la búsqueda y el filtro aparecen vacíos, porque no se recuerdan (RN15). Abrir y cerrar una ventana del mismo vehículo no los limpia.
- **CL28** — Con la confirmación para eliminar un service o un vehículo abierta, se toca Atrás del celular o del navegador: la confirmación se cierra sin eliminar nada y se sigue en la misma pantalla. Si en cambio se actualiza la pantalla, la confirmación desaparece, porque no tiene dirección propia (RN8).

## Requirements _(mandatory)_

### Cambios sobre v1, v2 y v3

Todo lo de v1, v2 y v3 se mantiene igual, salvo lo de esta tabla.

| Antes                                                                                                                                                            | En v4                                                                                                                                                                                                                                                            |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fuera de alcance de v1: buscar o filtrar services                                                                                                                | Entra en v4: búsqueda en "Qué se hizo" y filtro por año (FR-010 a FR-013, RN13 a RN15).                                                                                                                                                                          |
| RN2 de v1: al cargar un service, la Fecha arranca vacía; se escribe como DD/MM/AAAA                                                                              | Arranca con la fecha de hoy (FR-009). En el celular y en la tablet se elige en el calendario del dispositivo, sin teclado; en la computadora se escribe como hoy. Siempre se ve como DD/MM/AAAA (RN6). La pista "DD/MM/AAAA" y los mensajes de RN2 de v1 siguen. |
| FR-011 de v1 y FR-025 de v2: "Armando la libreta…" mientras se arma la libreta                                                                                   | El botón "Descargar libreta" dice "Preparando libreta…" (RN5).                                                                                                                                                                                                   |
| FR-012 de v1 y escenario 3 de la User Story 4 de v3: Descargar libreta sin services muestra "Todavía no cargaste ningún service."                                | Sin services, "Descargar libreta" no aparece (RN9).                                                                                                                                                                                                              |
| RN7 de v1 y `001-libreta-services/contracts/libreta-pdf.md`: Helvetica sin incrustar, solo texto negro                                                           | Inter y Barlow Semi Condensed incluidas en el PDF, títulos en azul patente y la patente de la portada como chapa, con su franja azul (RN16). El contenido y el tamaño no cambian.                                                                                |
| Textos de v1: confirmación para eliminar un service ("¿Eliminar el service del [fecha] a [kilometraje]? No se puede deshacer.")                                  | Título "¿Eliminar este service?" y texto "[fecha] · [kilometraje]. No se puede deshacer." (RN8).                                                                                                                                                                 |
| Textos de v1 y v3: confirmación para eliminar el vehículo ("¿Eliminar el vehículo [patente] y todos sus services? …") con el botón Eliminar                      | Título "¿Eliminar [patente]?", el texto según la cantidad de services y el botón "Eliminar vehículo" (RN8). El consejo de la copia sigue si el vehículo tiene services.                                                                                          |
| Textos de v1: botón Cargar service y título del formulario "Cargar service"                                                                                      | "Agregar service", como botón y como título de la ventana. "Editar service" no cambia.                                                                                                                                                                           |
| FR-007 de v1 y FR-005 de v3: el formulario de service es una pantalla; Guardar y Cancelar vuelven a la pantalla del vehículo                                     | Es una ventana sobre la pantalla del vehículo (FR-005). Guardar y Cancelar la cierran, y queda la pantalla del vehículo.                                                                                                                                         |
| FR-012 de v2 y FR-009 de v3: "Entraste como [email]", Cerrar sesión y Eliminar cuenta arriba en "Mis vehículos" (aclaración de v3)                               | El encabezado tiene "Cerrar sesión" en todas las pantallas con sesión y, en la computadora, el email solo, sin "Entraste como" (FR-002). En el celular no se ve el email. "Eliminar cuenta" va al final de "Mis vehículos" (FR-003).                             |
| RN4 de v2: enlace de recuperación usado, vencido o reemplazado, "El enlace venció. Pedí uno nuevo." con el botón Pedir otro enlace                               | Pantalla "Este enlace ya no sirve" con el botón "Pedir un enlace nuevo" (FR-007).                                                                                                                                                                                |
| RN10 de v2: enlace de confirmación vencido, "El enlace venció. Pedí uno nuevo." con el botón Iniciar sesión                                                      | Pantalla "Este enlace ya no sirve" con el botón "Iniciar sesión" (FR-007).                                                                                                                                                                                       |
| Textos de v2: "Creando la cuenta…"                                                                                                                               | "Creando cuenta…" (RN5).                                                                                                                                                                                                                                         |
| Textos de v2: botón Guardar de la pantalla Creá una contraseña nueva                                                                                             | "Guardar contraseña" (RN5). La espera sigue siendo "Guardando…".                                                                                                                                                                                                 |
| Textos de v2: la pista de Contraseña es "Entre 8 y 64 caracteres."                                                                                               | Sigue, en "Crear cuenta" y en "Contraseña nueva" (RN6). Se suman las pistas de Patente y "Qué se hizo".                                                                                                                                                          |
| FR-018 de v2 y FR-015 de v3: "No se pudo cargar. Revisá tu conexión e intentá de nuevo." con Reintentar                                                          | Estado "No se pudo cargar." con "Revisá tu conexión." y "Reintentar" (RN9).                                                                                                                                                                                      |
| FR-025 de v2 y FR-015 de v3: "Cargando…" mientras se carga una lista                                                                                             | Tarjetas grises con la forma del contenido (FR-015). El lector de pantalla sigue anunciando "Cargando…".                                                                                                                                                         |
| FR-016 de v2, FR-006 y CL8 de v3: "No encontramos lo que buscás." con Volver a Mis vehículos                                                                     | Estado con "Puede que se haya eliminado." y el botón "Ir a Mis vehículos" (RN9).                                                                                                                                                                                 |
| RN9 de v2 y FR-010 de v3: pantalla Eliminar cuenta                                                                                                               | Ventana "Eliminar tu cuenta", con los textos de RN8. Lo demás de RN9 de v2 sigue igual.                                                                                                                                                                          |
| RN3 y CA4 de v3: cada vehículo como "AB 123 CD · 5 services"                                                                                                     | Tarjeta de vehículo de RN7, con el último service de RN12. CA4 de v3 se reemplaza por CA21.                                                                                                                                                                      |
| FR-002, FR-004 y FR-005 de v3: pantallas Agregar vehículo y Corregir patente; pantalla del vehículo con la patente como título y el botón Volver a Mis vehículos | Agregar vehículo y Corregir patente son ventanas (FR-005). La pantalla del vehículo sigue el orden de FR-004, y "← Mis vehículos" reemplaza a Volver a Mis vehículos, siempre con un toque (FR-018).                                                             |
| FR-008 de v3: al eliminar un vehículo se vuelve a "Mis vehículos" sin ningún mensaje                                                                             | Se vuelve a "Mis vehículos" con el aviso "Vehículo eliminado." (FR-014).                                                                                                                                                                                         |
| RN4 de v3 (rendimiento) y la prueba de 1.000 dueños (Assumptions de v3)                                                                                          | Siguen iguales. "Mis vehículos" se mide con el último service de cada vehículo (RN17).                                                                                                                                                                           |
| Tareas manuales pendientes de v3 (T077–T089, con las de v2), T069 y el bug de T076                                                                               | Pasan a esta versión (Assumptions). El bug se corrige con FR-018.                                                                                                                                                                                                |

### Functional Requirements

**Estructura de las pantallas**

- **FR-001** _(RF1)_: Toda la aplicación, en el celular, en la tablet y en la computadora, debe seguir el sistema visual de RN1 a RN11.
- **FR-002** _(RF2)_: Con la sesión iniciada, todas las pantallas deben tener arriba un encabezado, según RN3, con:
  - "Guantera" a la izquierda, que lleva a "Mis vehículos".
  - "Cerrar sesión" a la derecha. En la computadora, el email de la cuenta aparece a su izquierda, sin "Entraste como". Si no entra, se corta con "…" (CL9).
- **FR-003** _(RF3)_: "Mis vehículos" debe mostrar, en este orden:
  1. El título "Mis vehículos" con el botón "Agregar vehículo".
  2. Las tarjetas de los vehículos (RN7), en el orden de RN3 de v3.
  3. Al final, separado por una línea, "Eliminar cuenta".
- **FR-004** _(RF4)_: La pantalla de un vehículo debe mostrar, en este orden:
  1. "← Mis vehículos".
  2. La patente, la cantidad de services y el último service (RN12).
  3. Los botones "Agregar service" y "Descargar libreta".
  4. La búsqueda y el filtro por año.
  5. Las tarjetas de los services (RN7), en el orden de RN6 de v1.
  6. Al final, separados por una línea, "Corregir patente" y "Eliminar vehículo".
- **FR-005** _(RF5)_: Agregar vehículo, Corregir patente, Agregar service, Editar service y Eliminar cuenta deben abrirse como ventana centrada en la tablet y en la computadora, y a pantalla completa en el celular. Cada ventana:
  - Pone el foco en su primer campo al abrirse.
  - Se cierra sin guardar y sin pedir confirmación con "Cancelar", con la tecla Escape o con Atrás del navegador o del celular. Tocar el fondo oscurecido no la cierra (CL21).
  - Al cerrarse, devuelve el foco al botón que la abrió.
  - Tiene su propia dirección, como hoy: al actualizar la pantalla o al abrir esa dirección, se vuelve a abrir sobre su pantalla (CL22).
- **FR-006** _(RF6)_: Las pantallas sin sesión (crear cuenta, iniciar sesión, recuperar contraseña, crear contraseña nueva, "Confirmá tu email" y las de los enlaces) deben mostrar una sola tarjeta, centrada a lo alto y a lo ancho. La tarjeta lleva "Guantera", debajo "Tu libreta de services, siempre a mano." y después el título de la pantalla de v2 ("Iniciá sesión", "Creá tu cuenta", etc.), con todo su contenido de v2, incluida la línea de FR-011 de v2 debajo de "Crear cuenta". Los mensajes de esas pantallas ("Tu sesión se cerró. Iniciá sesión de nuevo.", "Tu cuenta fue eliminada.", "Listo. Ya podés entrar con tu contraseña nueva.") siguen dentro de la tarjeta.
- **FR-007** _(RF7)_: Si un enlace de recuperación venció, ya se usó o fue reemplazado, la pantalla debe mostrar el título "Este enlace ya no sirve", el texto "Venció o ya se usó. Pedí uno nuevo para crear tu contraseña." y el botón "Pedir un enlace nuevo", que lleva a "Recuperá tu contraseña". No muestra el formulario de contraseña. Si el enlace de confirmación del email venció o ya se usó, la pantalla muestra el mismo título, el texto "Venció o ya se usó. Iniciá sesión para pedir uno nuevo." y el botón "Iniciar sesión". Reemplazan los mensajes de RN4 y RN10 de v2.

**Datos nuevos en pantalla**

- **FR-008** _(RF8)_: Cada tarjeta de vehículo y la pantalla de cada vehículo deben mostrar el último service, según RN12.
- **FR-009** _(RF9)_: Al agregar un service, el campo "Fecha" debe venir completo con la fecha de hoy del dispositivo. Al editar, viene con la fecha del service. Reemplaza "el campo arranca vacío" de RN2 de v1.

**Búsqueda y filtro**

- **FR-010** _(RF10)_: En la pantalla de un vehículo se debe poder buscar services por el texto de "Qué se hizo", según RN13.
- **FR-011** _(RF11)_: Se deben poder filtrar los services por año, según RN14.
- **FR-012** _(RF12)_: La búsqueda y el filtro por año se deben poder usar juntos, según RN15.
- **FR-013** _(RF13)_: Con la búsqueda o el filtro activos, se debe ver "Mostrando X de Y services" y el botón "Limpiar filtros", según RN15. "Limpiar filtros" vacía la búsqueda y vuelve el filtro a "Todos los años".

**Avisos, mensajes y carga**

- **FR-014** _(RF14)_: Después de cada una de estas acciones se debe mostrar un aviso breve, según RN10: "Vehículo agregado.", "Patente corregida.", "Vehículo eliminado.", "Service guardado.", "Service actualizado." y "Service eliminado.".
- **FR-015** _(RF15)_: Mientras una pantalla carga, el encabezado y el título se deben quedar en su lugar, y en lugar del contenido se deben ver tarjetas grises con su forma (RN9). En la pantalla de un vehículo, la patente se ve si ya se conocía, por ejemplo al llegar desde "Mis vehículos"; si no, también se ve gris (CL23). En las pantallas sin sesión que esperan la respuesta de un enlace, la tarjeta muestra "Guantera" y el lema, y un bloque gris en lugar del resto. En todos los casos, el lector de pantalla anuncia "Cargando…".
- **FR-016**: "Este vehículo fue eliminado desde otro dispositivo.", "Este service fue eliminado desde otro dispositivo." y "Llegaste al máximo de 20 vehículos." no son avisos: se deben mostrar fijos en la pantalla, arriba de las tarjetas y en el rojo de los errores, hasta la próxima acción. "No se pudo guardar. Revisá tu conexión e intentá de nuevo." sigue al lado del botón Guardar de su ventana, y "No se pudo descargar la libreta. Revisá tu conexión e intentá de nuevo.", al lado de "Descargar libreta".

**Libreta**

- **FR-017**: La libreta debe tener el estilo de RN16 e incluir siempre todos los services del vehículo, aunque haya filtros activos (RN15). Su contenido sigue siendo el de RN7 de v1.

**Lo que queda de v3**

- **FR-018**: "← Mis vehículos" debe llevar siempre a "Mis vehículos" con un solo toque, como pide FR-005 de v3, también después de "Este service fue eliminado desde otro dispositivo." (CL24). Corrige el bug que anotó T076 de v3.

**Dispositivos, idioma, privacidad y accesibilidad**

- **FR-019**: Todas las pantallas, ventanas, avisos y estados deben cumplir FR-018, FR-019 y FR-020 de v1: se usan completos desde un celular de 320 px de ancho, están en español de Argentina con voseo, usan exactamente los textos de esta spec y cumplen WCAG 2.2 nivel AA, también con teclado, TalkBack, VoiceOver y la letra agrandada al 200 %. El lector de pantalla anuncia los avisos, los mensajes fijos y el texto de espera de cada botón.
- **FR-020** _(RN17)_: El sistema debe cumplir los tiempos de RN17.
- **FR-021**: Las tipografías las debe entregar Guantera misma, no un servicio de otra empresa, así ningún dato del dueño, ni siquiera su dirección IP, llega a terceros al abrir Guantera o al descargar la libreta (FR-019 de v2).

### Reglas de negocio

#### RN1. Colores

Solo modo claro, aunque el dispositivo esté en modo oscuro (CL26). Estos son todos los colores de la aplicación:

| Uso                                                                         | Color                                                                        |
| --------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Fondo de pantalla                                                           | #F3F3F1 (gris claro)                                                         |
| Tarjetas, ventanas y campos                                                 | #FFFFFF (blanco)                                                             |
| Encabezado                                                                  | #0B3A8E (azul patente), con "Guantera", el email y "Cerrar sesión" en blanco |
| Texto principal                                                             | #111418 (tinta)                                                              |
| Texto secundario                                                            | #5C6370 (gris)                                                               |
| Acento: botón principal, enlaces, "Guantera", foco y franja de la chapa     | #0B3A8E (azul patente)                                                       |
| Acento al pasar el mouse o presionar                                        | #082C6E                                                                      |
| Peligro: eliminar, errores y borde de campo con error                       | #B3261E (rojo)                                                               |
| Peligro al pasar el mouse o presionar                                       | #8C1D18                                                                      |
| Borde de tarjetas y líneas divisorias                                       | #DCDDE1                                                                      |
| Borde de campos y botones secundarios, y borde de tarjeta al pasar el mouse | #7D838E                                                                      |
| Botón secundario al pasar el mouse                                          | #EDEEF1                                                                      |
| Tarjetas grises mientras carga                                              | #E4E5E8                                                                      |
| Fondo de los avisos                                                         | #111418, con texto blanco                                                    |
| Fondo detrás de una ventana                                                 | #111418 al 40 %                                                              |

- Todas las combinaciones de texto y fondo tienen un contraste de al menos 4,5 a 1, y los bordes de los campos de al menos 3 a 1, como pide WCAG 2.2 nivel AA (FR-020 de v1). Por ejemplo, el texto secundario sobre el fondo da 5,4 a 1; el borde de los campos sobre el fondo, 3,43 a 1; el blanco sobre el azul patente, 10,4 a 1; y el blanco sobre #8C1D18, 9,1 a 1.
- Ningún otro color aparece en lo que dibuja Guantera. El calendario del dispositivo y la lista abierta de años se ven como los dibuja el dispositivo.
- Los enlaces siempre van subrayados, porque el azul patente se distingue poco del texto principal. Las excepciones son "Guantera" y "Cerrar sesión" en el encabezado, y "← Mis vehículos": se subrayan solo al pasar el mouse; en "← Mis vehículos" se subraya solo el texto, nunca la flecha.

#### RN2. Tipografía

- Si se agranda el tamaño de letra del navegador, el texto, los botones y los espacios crecen en la misma proporción. Con la letra normal, la raíz es de 16 px.
- Dos tipografías:
  - Inter para todo: títulos, textos, campos, botones y números.
  - Barlow Semi Condensed Bold solo para "Guantera" y la patente como chapa. Es angosta, como la letra de las chapas y los carteles de ruta, y le da a Guantera el aire de auto.

| Uso                                                                  | Tipografía            | Celular / tablet / computadora | Peso     |
| -------------------------------------------------------------------- | --------------------- | ------------------------------ | -------- |
| Título de pantalla ("Mis vehículos")                                 | Inter                 | 28 / 28 / 32 px                | Semibold |
| Patente en la pantalla del vehículo, que es su título                | Barlow Semi Condensed | 28 / 32 / 36 px                | Bold     |
| "Guantera" en el encabezado                                          | Barlow Semi Condensed | 18 px                          | Bold     |
| "Guantera" en las pantallas sin sesión                               | Barlow Semi Condensed | 20 px                          | Bold     |
| Título de la tarjeta de las pantallas sin sesión                     | Inter                 | 22 / 24 / 24 px                | Semibold |
| Título de ventana, de confirmación y de estado vacío o de error      | Inter                 | 20 / 22 / 22 px                | Semibold |
| Patente en las tarjetas                                              | Barlow Semi Condensed | 18 / 18 / 20 px                | Bold     |
| Fecha y costo en la tarjeta del service                              | Inter                 | 16 / 16 / 18 px                | Semibold |
| Texto, campos y "Qué se hizo"                                        | Inter                 | 16 px                          | Regular  |
| Texto de botones                                                     | Inter                 | 16 px                          | Semibold |
| Etiquetas de campos                                                  | Inter                 | 14 px                          | Semibold |
| Texto secundario, pistas, errores, contadores y email del encabezado | Inter                 | 14 px                          | Regular  |

- Los títulos van con interlineado de 1,25 y el texto, de 1,5. La patente de la pantalla del vehículo es siempre lo más grande de esa pantalla (CA7). Los tamaños siguen las escalas de Material Design 3 y de Apple para aplicaciones (aclaración del 2026-12-01).
- En la computadora, "Qué se hizo" ocupa como máximo unos 70 caracteres por renglón dentro de su tarjeta (WCAG 1.4.8).

- Los números usan dígitos de ancho fijo, así los kilómetros y los montos quedan alineados. Ejemplo: "$ 85.000,00" y "$ 9.500,00" terminan en la misma columna.
- La patente siempre se muestra como una chapa: en mayúsculas, en Barlow Semi Condensed Bold y dentro de un recuadro blanco con borde de 2 px en tinta y una franja azul patente de 4 px arriba, por dentro, como la patente Mercosur. En los títulos y los textos, como "¿Eliminar AB 123 CD?", la patente va en la letra del resto del texto.

#### RN3. Disposición

- Celular (menos de 640 px de ancho): una columna, con márgenes laterales de 16 px.
- Tablet (de 640 a 1.023 px): "Mis vehículos" muestra 2 tarjetas por fila.
- Computadora (desde 1.024 px): "Mis vehículos" muestra 3 tarjetas por fila. El contenido ocupa como máximo 960 px de ancho, centrado, con márgenes de 24 px.
- Lo que esta spec dice de "la computadora" vale desde 640 px, salvo las 3 tarjetas por fila, el ancho máximo de 960 px, la alineación del encabezado y los tamaños y distancias que RN2 y RN4 dan aparte para la tablet y la computadora, que valen desde 1.024 px. La tablet tiene márgenes de 24 px.
- Los services se ven en una sola columna en cualquier ancho, porque son una lista por fecha.
- Encabezado: 64 px de alto, fondo azul patente (RN1) y sin línea abajo. Se desplaza con la pantalla, no queda fijo arriba. En la computadora, el fondo ocupa todo el ancho y su contenido se alinea con la columna de 960 px: "Guantera" sobre el borde izquierdo del título y "Cerrar sesión" sobre el borde derecho del contenido. Los avisos de abajo se alinean con ese mismo borde derecho.
- En la computadora, "Agregar vehículo" va a la derecha del título. En el celular va debajo, a todo el ancho.
- En el celular, "Agregar service" y "Descargar libreta" van uno debajo del otro, a todo el ancho y con el principal arriba, cada uno en una sola línea. En la computadora, uno al lado del otro con el ancho de su texto.
- En el celular, los botones de las ventanas, de las confirmaciones y de las pantallas sin sesión ocupan todo el ancho, con la acción arriba. En la computadora, el ancho de su texto.
- En la computadora, la búsqueda y el filtro por año van en una fila. En el celular, el filtro va debajo de la búsqueda.
- Tarjeta de las pantallas sin sesión: como máximo 400 px de ancho. Ventanas: como máximo 480 px de ancho, y la del service, 560 px.
- En el formulario de service en la computadora, "Fecha" y "Kilometraje" van en la misma fila.
- Desde 320 px de ancho no hay desplazamiento de costado.

#### RN4. Espaciado

- Solo se usan estas distancias: 4, 8, 16, 20, 24, 32, 40 y 48 px.
- Entre la etiqueta y su campo: 8 px. Entre el campo y su línea de pista: 4 px.
- Entre un campo y lo que sigue (el campo siguiente o los botones): 16 px, contados desde su línea de pista cuando se ve (RN6).
- Entre tarjetas: 16 px en el celular y 24 px desde la tablet, así la separación nunca es menor que el relleno de las tarjetas.
- Dentro de las tarjetas y ventanas: 16 px en el celular y 24 px desde la tablet.
- Entre el encabezado y el título: 24 px en el celular, 32 en la tablet y 40 en la computadora.
- Entre el título y el contenido, y entre los bloques de una pantalla (botones, búsqueda, lista): 24 px en el celular y la tablet, y 32 en la computadora.
- Antes y después de la línea del final de una pantalla ("Eliminar cuenta", "Corregir patente"): 32 px, y 48 en la computadora.
- Los enlaces debajo de un formulario ("Crear una cuenta", "Me olvidé la contraseña") van a 16 px del botón, uno debajo del otro y sin espacio entre sus áreas táctiles (RN5): entre sus textos se ven 24 px con mouse y 28 con pantalla táctil.

#### RN5. Botones

Hay cinco tipos. Todos miden 48 px de alto en los dispositivos con pantalla táctil y 44 px con mouse (Material Design 3 pide 48 dp y las guías de Apple, 44 pt). Los de texto se ven como texto, pero su área táctil mide al menos 48 × 48 px con pantalla táctil y 44 × 44 con mouse.

| Tipo             | Aspecto                                                                                                                   | Se usa en                                                                                                                                                                                                |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Principal        | Fondo azul patente, texto blanco                                                                                          | "Entrar", "Crear cuenta", "Enviar enlace", "Reenviar el enlace", "Guardar contraseña", "Pedir un enlace nuevo", "Iniciar sesión", "Agregar vehículo", "Agregar service", "Guardar", "Ir a Mis vehículos" |
| Secundario       | Fondo blanco, borde gris, texto principal                                                                                 | "Descargar libreta", "Cancelar", "Limpiar filtros", "Reintentar"                                                                                                                                         |
| Texto            | Texto azul patente subrayado, sin fondo ("← Mis vehículos" y "Cerrar sesión" del encabezado, solo al pasar el mouse, RN1) | "← Mis vehículos", "Cerrar sesión", "Crear una cuenta", "Ya tengo cuenta", "Me olvidé la contraseña", "Volver a iniciar sesión", "Corregir patente", "Editar", "Mostrar" y "Ocultar"                     |
| Peligro en texto | Texto rojo, sin fondo                                                                                                     | "Eliminar" en la tarjeta del service, "Eliminar vehículo" en la pantalla del vehículo, "Eliminar cuenta" en "Mis vehículos"                                                                              |
| Peligro          | Fondo rojo, texto blanco                                                                                                  | Solo el botón que confirma una eliminación: "Eliminar" y "Eliminar vehículo" en sus confirmaciones, y "Eliminar cuenta" en la ventana "Eliminar tu cuenta"                                               |

- Como máximo hay un botón principal por pantalla o ventana.
- Esquinas redondeadas de 8 px.
- Los botones con fondo llevan 20 px a los costados en el celular y 24 px desde la tablet; del lado del ícono, 16 px. Con la letra del navegador en su tamaño normal, su texto va en una sola línea desde 320 px de ancho; con la letra agrandada puede pasar a dos renglones, pero nunca se corta (WCAG 1.4.4 y 1.4.10).
- Al pasar el mouse o presionar:
  - El principal pasa a #082C6E.
  - El secundario toma fondo #EDEEF1.
  - El de texto pasa a #082C6E. En el encabezado, "Cerrar sesión" va en blanco, sin subrayar, y se subraya al pasar el mouse, como "Guantera" (RN1).
  - El de peligro pasa a fondo #8C1D18, y el de peligro en texto, a texto #8C1D18.
- Mientras se procesa una acción, el botón no se puede volver a tocar, mantiene sus colores y cambia su texto:

| Botón                                                          | Texto mientras se procesa |
| -------------------------------------------------------------- | ------------------------- |
| Entrar                                                         | Entrando…                 |
| Crear cuenta                                                   | Creando cuenta…           |
| Enviar enlace y Reenviar el enlace                             | Enviando…                 |
| Guardar y Guardar contraseña                                   | Guardando…                |
| Eliminar, Eliminar vehículo y Eliminar cuenta (los de peligro) | Eliminando…               |
| Descargar libreta                                              | Preparando libreta…       |

- Al moverse con la tecla Tab, el elemento seleccionado se marca con un anillo azul patente de 2 px. El anillo va separado del borde del botón, así se ve también sobre el botón principal, que es azul. En el encabezado, que también es azul, el anillo es blanco.
- En ventanas y confirmaciones:
  - En la computadora, los botones van abajo a la derecha, con "Cancelar" a la izquierda de la acción.
  - En el celular van apilados a todo el ancho, con la acción arriba y "Cancelar" abajo.
- Íconos de línea, del mismo estilo y del color del texto del botón, solo en estos lugares:
  - "+" en "Agregar vehículo" y "Agregar service".
  - Flecha hacia abajo en "Descargar libreta".
  - Lupa dentro de la búsqueda.
  - Flecha hacia abajo dentro del filtro por año, a 16 px del borde derecho.
  - Flecha "›" a la derecha de cada tarjeta de vehículo.
  - Un ícono arriba de cada estado vacío o de error (RN9).
- Ningún botón es solo un ícono.

#### RN6. Campos

- Etiqueta arriba. Costo se etiqueta "Costo (opcional)".
- Campos de 48 px de alto con pantalla táctil y 44 con mouse, como los botones (RN5), fondo blanco, borde gris de 1 px y esquinas de 8 px.
- Debajo de cada campo con pista hay una línea fija para la pista o el error, así nada se corre cuando aparece un error. Los campos sin pista no reservan esa línea: aparece solo con un error, y lo de abajo baja un renglón (aclaración del 2026-12-01):
  - Muestra la pista, si la hay:

    | Campo                          | Pista                    |
    | ------------------------------ | ------------------------ |
    | Patente                        | Ej.: AB 123 CD           |
    | Fecha                          | DD/MM/AAAA               |
    | Qué se hizo                    | Hasta 500 caracteres.    |
    | Contraseña, al crear la cuenta | Entre 8 y 64 caracteres. |
    | Contraseña nueva               | Entre 8 y 64 caracteres. |

  - Si hay un error, el mensaje en rojo reemplaza a la pista y el borde del campo pasa a rojo de 2 px.
  - En "Qué se hizo", "Máximo 500 caracteres." y "Máximo 20 renglones." (RN4 de v1) aparecen en esa misma línea, en lugar de la pista, mientras el texto está en el límite. Si además hay un error, se ve el error.
- Los campos no muestran texto de ejemplo adentro. La única excepción es la búsqueda, que dice "Buscar en los services".
- "Kilometraje" muestra "km" fijo a la derecha, adentro del campo. "Costo" muestra "$" fijo a la izquierda. Los dos aceptan lo mismo que en v1, por ejemplo "45.000" o "$ 85.000": el "km" y el "$" fijos no forman parte de lo escrito.
- **Fecha**:
  - Muestra siempre la fecha como DD/MM/AAAA, en cualquier dispositivo y en cualquier idioma del dispositivo (CL20).
  - En el celular y en la tablet, al tocar el campo se abre el calendario del dispositivo, sin teclado. La fecha elegida se ve como DD/MM/AAAA.
  - En la computadora se escribe como hoy, con el teclado, y no se abre ningún calendario.
  - Acá cuenta cómo se usa el dispositivo, no el ancho de RN3: en un celular o una tablet, que se usan tocando la pantalla, se abre el calendario; en una computadora, con teclado y mouse, se escribe.
  - Sigue RN2 de v1, con sus mensajes, tanto para la fecha elegida en el calendario como para la escrita. Por ejemplo, una fecha posterior a hoy muestra "La fecha no puede ser posterior a hoy." al tocar "Guardar" (CL19).
- "Qué se hizo" arranca con 3 líneas de alto y crece solo hasta 8 líneas. Con más renglones, se desplaza adentro del campo. No muestra la esquina para agrandarlo.
- Los campos de contraseña ("Contraseña", "Contraseña nueva" y el de la ventana "Eliminar tu cuenta") tienen adentro, a la derecha, el botón de texto "Mostrar", que cambia a "Ocultar".
- La búsqueda y el filtro por año no tienen etiqueta visible ni línea de pista. La búsqueda muestra su texto de ejemplo y la lupa; el filtro, el año elegido o "Todos los años". El lector de pantalla los anuncia como "Buscar en los services" y "Año".
- El filtro cerrado muestra una flecha hacia abajo, en el color del texto y a 16 px del borde derecho, que dibuja Guantera y no el navegador (aclaración del 2026-12-01). La búsqueda no muestra la cruz para borrar que dibujan algunos navegadores.

#### RN7. Tarjetas

- Fondo blanco, borde de 1 px, esquinas de 12 px y sin sombras.
- **Tarjeta de vehículo:** toda la tarjeta lleva al vehículo y al pasar el mouse su borde pasa a #8A8276. Muestra:
  - La patente como chapa.
  - Debajo, la cantidad de services: "5 services", "1 service" o "Sin services". Desde 1.000, con punto de miles: "1.000 services".
  - Debajo, el último service (RN12), si tiene.
  - La flecha "›" a la derecha.
- **Tarjeta de service:**
  - Primera línea: la fecha a la izquierda y el costo a la derecha, ambos en semibold. Sin costo, se muestra "—", como en v1.
  - Segunda línea: el kilometraje, en texto secundario.
  - Debajo, a 8 px: "Qué se hizo", completo, con sus saltos de línea.
  - Abajo a la derecha: "Editar" (texto) y "Eliminar" (peligro en texto).

#### RN8. Ventanas y confirmaciones

- Se abren sobre el fondo oscurecido y tienen un título de 18 px.
- Títulos de las ventanas: "Agregar vehículo", "Corregir patente", "Agregar service", "Editar service" y "Eliminar tu cuenta".
- En las confirmaciones, el foco arranca en "Cancelar" y la acción usa el botón de peligro.
- En el celular, las confirmaciones para eliminar un service o un vehículo no van a pantalla completa: son una tarjeta centrada sobre el fondo oscurecido, a 16 px de los bordes, con los botones apilados a todo el ancho de la tarjeta (RN5). En la tablet y en la computadora, como las ventanas, miden como máximo 480 px de ancho (RN3).
- Las confirmaciones se cierran sin eliminar nada con "Cancelar", con la tecla Escape o con Atrás del navegador o del celular, y se sigue en la misma pantalla. Tocar el fondo oscurecido no las cierra. No tienen dirección propia: al actualizar la pantalla, la confirmación desaparece (CL28).
- **Eliminar un service**: título "¿Eliminar este service?", texto "15/03/2026 · 45.000 km. No se puede deshacer." y botones "Cancelar" y "Eliminar".
- **Eliminar un vehículo**: título "¿Eliminar AB 123 CD?" y botones "Cancelar" y "Eliminar vehículo". El texto depende de la cantidad de services:

  | Services | Texto                                                                                                       |
  | -------- | ----------------------------------------------------------------------------------------------------------- |
  | 0        | No se puede deshacer.                                                                                       |
  | 1        | También se borra su service. No se puede deshacer. Si querés una copia, descargá la libreta antes.          |
  | 5        | También se borran sus 5 services. No se puede deshacer. Si querés una copia, descargá la libreta antes.     |
  | 1.000    | También se borran sus 1.000 services. No se puede deshacer. Si querés una copia, descargá la libreta antes. |

- **Eliminar la cuenta**:
  - Título "Eliminar tu cuenta" y texto "Se borran tu email, tus vehículos y todos sus services.", seguido de "No se puede deshacer." en negrita y de "Si querés una copia, descargá la libreta de cada vehículo antes."
  - Debajo, el campo "Contraseña", que recibe el foco al abrirse, y los botones "Cancelar" y "Eliminar cuenta".

#### RN9. Estados vacíos, de error y de carga

- Se muestran dentro de una tarjeta, centrados, con un ícono de 32 px, un título de 18 px, un texto secundario y, si corresponde, un botón.

| Estado                 | Título                                  | Texto                                        | Botón                            |
| ---------------------- | --------------------------------------- | -------------------------------------------- | -------------------------------- |
| Sin vehículos          | "Todavía no agregaste ningún vehículo." | "Agregá la patente para empezar tu libreta." | "Agregar vehículo" (principal)   |
| Sin services           | "Todavía no cargaste ningún service."   | "Cargá el primero con el ticket del taller." | "Agregar service" (principal)    |
| Sin resultados         | "No hay services que coincidan."        | "Probá con otra palabra o con otro año."     | "Limpiar filtros" (secundario)   |
| Página no encontrada   | "No encontramos lo que buscás."         | "Puede que se haya eliminado."               | "Ir a Mis vehículos" (principal) |
| Sin conexión al cargar | "No se pudo cargar."                    | "Revisá tu conexión."                        | "Reintentar" (secundario)        |

- Mientras se ve el estado "Sin vehículos", el botón "Agregar vehículo" de arriba no aparece. Mientras se ve el estado "Sin services", no aparecen arriba "Agregar service" ni "Descargar libreta", ni la búsqueda y el filtro (CL2). Así hay un solo botón principal. Deja de aplicar FR-012 de v1.
- Mientras se ve el estado "Sin resultados", no se ve el contador "Mostrando X de Y services", así hay un solo "Limpiar filtros" (CL16).
- Mientras carga, se ven 3 tarjetas grises con la forma del contenido (FR-015).

#### RN10. Avisos

- Solo las seis acciones de FR-014 muestran avisos.
- Aparecen abajo y al centro en el celular, y abajo a la derecha en la computadora.
- Desaparecen solos a los 3 segundos.
- Cada aviso nuevo reemplaza al anterior.
- El lector de pantalla los anuncia.
- Los mensajes de FR-016 no son avisos: quedan fijos en la pantalla hasta la próxima acción.

#### RN11. Movimiento

- Las transiciones duran como máximo 200 milisegundos: botones al pasar el mouse, ventanas al abrir y cerrar, y avisos al aparecer.
- No hay elementos 3D, parallax ni animaciones decorativas.
- Si el dispositivo tiene activada la opción de reducir el movimiento, no hay transiciones.

#### RN12. Último service

- Es el primero de la lista según el orden de RN6 de v1: el de fecha más reciente y, si hay dos el mismo día, el de más kilómetros. Si además tienen el mismo kilometraje, el que se cargó último.
- Se muestra como "Último: 15/03/2026 · 45.000 km".
- Si el vehículo no tiene services, no se muestra.
- Es siempre el del vehículo completo: la búsqueda y el filtro no lo cambian (CL17).

#### RN13. Búsqueda

- Busca solo en "Qué se hizo".
- Encuentra palabras completas o partes de palabras, sin distinguir mayúsculas ni tildes. Los espacios al principio o al final no cuentan.
- Con varias palabras, busca cada una por separado y tienen que estar todas, en cualquier orden (CL13).
- Las letras con tilde y la ü se comparan como si no la tuvieran, y la ñ como n. Varios espacios seguidos cuentan como uno (CL14).
- Ejemplos:
  - "aceite", "ACEITE" y "acei" encuentran "Cambio de aceite y filtro".
  - "cambio aceite" y "filtro aceite" encuentran "Cambio de aceite y filtro"; "aceite correa" no.
  - "bateria" encuentra "Cambio de batería".
- Una búsqueda con solo espacios se toma como vacía (CL1).
- Los resultados se actualizan mientras se escribe.

#### RN14. Filtro por año

- Las opciones son "Todos los años" y los años que tienen services, del más reciente al más antiguo.
- Ejemplo: con services en 2024 y en 2026, las opciones son "Todos los años", "2026" y "2024". No aparece 2025.
- Si el año elegido se queda sin services, porque se eliminó o se editó el único service de ese año, el filtro vuelve a "Todos los años" (CL3).

#### RN15. Búsqueda y filtro juntos

- Juntos, muestran solo los services que cumplen las dos condiciones.
- Los resultados mantienen el orden de RN6 de v1.
- El contador dice "Mostrando X de Y services", donde Y es la cantidad total de services del vehículo. Con Y igual a 1, "Mostrando 1 de 1 service". Desde 1.000, con punto de miles (CL15).
- Ejemplo: con 12 services, si 2 contienen "aceite" y son de 2026, se ve "Mostrando 2 de 12 services".
- La búsqueda y el filtro se limpian al salir de la pantalla del vehículo (al volver a "Mis vehículos" o al pasar a otro vehículo) y al actualizar la pantalla. Abrir y cerrar una ventana del mismo vehículo no los limpia (CL27).
- La libreta incluye siempre todos los services del vehículo, aunque haya filtros activos.

#### RN16. Estilo de la libreta

- El contenido y el tamaño son los de RN7 de v1.
- "Guantera", "Libreta de services" y cada "Service N.º X" van en azul patente: "Guantera" en Barlow Semi Condensed Bold, y los otros dos en Inter Semibold. Los datos y sus títulos van en Inter y en tinta.
- Las hojas tienen fondo blanco, para que se impriman bien. No hay otros colores, fondos ni imágenes.
- Las tipografías van incluidas en el PDF, así la libreta se ve igual en cualquier dispositivo.
- La patente de la portada se muestra como chapa, en Barlow Semi Condensed Bold, con borde de 2 px en tinta y la franja azul patente arriba.
- "Qué se hizo" sigue entrando completo en su hoja, aunque tenga 500 caracteres y 20 renglones (RN7 de v1).

#### RN17. Rendimiento

- Con 100 services, los resultados de la búsqueda y del filtro aparecen en menos de 1 segundo.
- Mostrar el último service no cambia los tiempos de RN4 de v3: "Mis vehículos" aparece en menos de 1 segundo con 20 vehículos de 100 services cada uno, también con los 1.000 dueños simultáneos.
- La libreta se sigue descargando en menos de 3 segundos, con las tipografías incluidas (SC-003 de v2).

### Textos de la interfaz

Siguen vigentes todos los textos de v1, v2 y v3, salvo los que esta tabla agrega o reemplaza.

| Situación                                | Texto                                                                                                                                                                                                                                           |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Encabezado                               | Guantera — [email] (solo en la computadora) — Cerrar sesión. Reemplaza "Entraste como [email]"                                                                                                                                                  |
| Tarjeta de las pantallas sin sesión      | Guantera — Tu libreta de services, siempre a mano. — y el título de la pantalla de v2                                                                                                                                                           |
| Pantalla Mis vehículos                   | Título: Mis vehículos — Botón: Agregar vehículo — Al final: Eliminar cuenta                                                                                                                                                                     |
| Tarjeta de vehículo                      | [patente] — 5 services, 1 service o Sin services — Último: [fecha] · [kilometraje] — ›                                                                                                                                                          |
| Pantalla del vehículo                    | ← Mis vehículos (reemplaza Volver a Mis vehículos) — [patente] — [cantidad] — Último: [fecha] · [kilometraje] — Botones: Agregar service (reemplaza Cargar service), Descargar libreta — Al final: Corregir patente, Eliminar vehículo          |
| Búsqueda                                 | Texto de ejemplo: Buscar en los services. Para el lector de pantalla: Buscar en los services                                                                                                                                                    |
| Filtro por año                           | Todos los años, [año], [año]… Para el lector de pantalla: Año                                                                                                                                                                                   |
| Contador con filtros                     | Mostrando [X] de [Y] services, o Mostrando 1 de 1 service — Botón: Limpiar filtros                                                                                                                                                              |
| Tarjeta de service                       | [fecha] [costo o —] — [kilometraje] — [qué se hizo] — Botones: Editar, Eliminar                                                                                                                                                                 |
| Ventana Agregar vehículo                 | Título: Agregar vehículo — Campo: Patente (pista: Ej.: AB 123 CD) — Botones: Guardar, Cancelar                                                                                                                                                  |
| Ventana Corregir patente                 | Título: Corregir patente — Campo: Patente, con la patente actual (pista: Ej.: AB 123 CD) — Botones: Guardar, Cancelar                                                                                                                           |
| Ventana de service                       | Título: Agregar service (reemplaza Cargar service) o Editar service — Campos: Fecha (pista: DD/MM/AAAA), Kilometraje (con km), Qué se hizo (pista: Hasta 500 caracteres.), Costo (opcional) (con $) — Botones: Guardar, Cancelar                |
| Confirmación para eliminar un service    | Título: ¿Eliminar este service? — Texto: [fecha] · [kilometraje]. No se puede deshacer. — Botones: Cancelar, Eliminar                                                                                                                           |
| Confirmación para eliminar un vehículo   | Título: ¿Eliminar [patente]? — Texto: el de RN8 según la cantidad de services — Botones: Cancelar, Eliminar vehículo                                                                                                                            |
| Ventana Eliminar tu cuenta               | Título: Eliminar tu cuenta — Texto: Se borran tu email, tus vehículos y todos sus services. **No se puede deshacer.** Si querés una copia, descargá la libreta de cada vehículo antes. — Campo: Contraseña — Botones: Cancelar, Eliminar cuenta |
| Estados vacíos, de error y no encontrado | Los de la tabla de RN9                                                                                                                                                                                                                          |
| Mientras carga (lector de pantalla)      | Cargando…                                                                                                                                                                                                                                       |
| Avisos                                   | Vehículo agregado. — Patente corregida. — Vehículo eliminado. — Service guardado. — Service actualizado. — Service eliminado.                                                                                                                   |
| Esperas en los botones                   | Las de la tabla de RN5. "Creando cuenta…" reemplaza "Creando la cuenta…" y "Preparando libreta…" reemplaza "Armando la libreta…"                                                                                                                |
| Pantalla Creá una contraseña nueva       | Botón: Guardar contraseña (reemplaza Guardar). La pista sigue: Entre 8 y 64 caracteres.                                                                                                                                                         |
| Enlace de recuperación que ya no sirve   | Título: Este enlace ya no sirve — Texto: Venció o ya se usó. Pedí uno nuevo para crear tu contraseña. — Botón: Pedir un enlace nuevo. Reemplaza "El enlace venció. Pedí uno nuevo." y Pedir otro enlace                                         |
| Enlace de confirmación que ya no sirve   | Título: Este enlace ya no sirve — Texto: Venció o ya se usó. Iniciá sesión para pedir uno nuevo. — Botón: Iniciar sesión. Reemplaza "El enlace venció. Pedí uno nuevo."                                                                         |

### Key Entities

- **Cuenta, vehículo, service, sesión, enlaces, copia de seguridad y entrada del registro de actividad**: los mismos de v3. v4 no agrega ningún dato.
- **Último service de un vehículo**: no es un dato nuevo. Es el primero de sus services en el orden de RN6 de v1 (RN12), y cambia cuando cambian sus services.
- **Búsqueda y filtro por año**: viven solo en la pantalla del vehículo mientras se usa. No se guardan en la cuenta ni en el dispositivo (RN15).
- **Libreta**: la misma de v3, con el estilo de RN16.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Con 40 services, el dueño encuentra cuándo fue el último cambio de correa escribiendo "correa", sin desplazarse por la lista: el primer resultado es el más reciente. _(HU1, RN13, RN15)_
- **SC-002**: Con 100 services, los resultados de una búsqueda y del filtro por año aparecen en menos de 1 segundo mientras se escribe o se elige, en el celular de referencia. _(CA37, RN17)_
- **SC-003**: En el celular de referencia con datos móviles 4G, "Mis vehículos" aparece en menos de 1 segundo con 20 vehículos de 100 services cada uno, mostrando el último service de cada uno. La prueba de 1.000 dueños, con el perfil de v3, sigue informando que el 95 % de las veces cada acción cumplió su tiempo y que ninguna terminó en error. _(RN17, RN4 de v3)_
- **SC-004**: En todas las pantallas y ventanas, los únicos botones rojos son los de eliminar, y ninguna tiene más de un botón principal. _(CA2, CA3)_
- **SC-005**: Con un verificador de contraste sobre la aplicación, todas las combinaciones de texto y fondo dan al menos 4,5 a 1 y los bordes de los campos al menos 3 a 1. _(RN1)_
- **SC-006**: A 320 px de ancho y con la letra al 200 %, ninguna pantalla, ventana, aviso o estado se desplaza de costado ni tapa nada, y todos los botones tienen al menos 44 px de alto. _(CL12, CL25, RN5)_
- **SC-007**: Toda la aplicación se usa entera solo con el teclado en una computadora, con el foco siempre visible, y solo con TalkBack o VoiceOver en un celular, incluidas las ventanas, la búsqueda, el filtro y los avisos. _(CA5, FR-019)_
- **SC-008**: Ninguna pantalla queda en blanco mientras carga, también con "Slow 4G": se ven el encabezado, el título y las tarjetas grises. _(CA31, FR-015)_
- **SC-009**: La libreta de un vehículo con 100 services se descarga en menos de 3 segundos y se ve con las mismas tipografías en un celular y en una computadora sin Guantera, con el mismo contenido que en v1. _(CA35, CA36, RN16, RN17)_
- **SC-010**: Desde el celular de referencia, con 20 vehículos en la cuenta, el dueño sigue cargando un service en el último vehículo en menos de 1 minuto, desde que abre Guantera hasta que ve el aviso "Service guardado.". _(SC-001 de v3)_
- **SC-011**: Los criterios CA1–CA38 de esta spec y los de v1, v2 y v3 que siguen vigentes se cumplen al usar la aplicación como lo haría el dueño, desde un celular y desde una computadora. _(CA38)_

## Assumptions

- Siguen valiendo los supuestos de v1, v2 y v3: navegadores, celular de referencia con datos móviles 4G, conexión a internet necesaria para abrir Guantera, "hoy" como fecha del dispositivo (también para la fecha que trae "Fecha" al agregar un service), quien recibe la libreta, cuentas que no vencen, servicio de envío de emails y perfil de la prueba de 1.000 dueños.
- v4 no pide ni guarda ningún dato nuevo (principio 5 de la constitución). El último service sale de los services que ya existen, y la búsqueda y el filtro no se guardan.
- Las tipografías Inter y Barlow Semi Condensed tienen licencias que permiten usarlas en la aplicación e incluirlas en el PDF. Guantera las entrega desde su propio servidor (FR-021).
- El calendario del dispositivo y la lista abierta del filtro por año son controles del dispositivo: su aspecto no sigue RN1 ni RN2, y cada dispositivo los dibuja a su manera.
- Se mantiene WCAG 2.2 nivel AA (FR-020 de v1), aunque la descripción nombraba WCAG 2.1: los umbrales de contraste de RN1 son los mismos en las dos.
- Mientras se procesa una acción, el botón no cambia de color, porque un gris de "deshabilitado" sería un color fuera de RN1.
- Cada ventana conserva su dirección, como las pantallas de v3 que reemplaza, así Atrás del navegador o del celular la cierra y actualizar no la pierde (FR-005).
- La libreta de v1 cambia solo de aspecto: siguen su contenido, su tamaño, el nombre del archivo y los caracteres que admite "Qué se hizo" (RN4 de v1). El contrato `001-libreta-services/contracts/libreta-pdf.md` se actualiza en el plan para las tipografías y los colores.
- Las verificaciones manuales que quedaron pendientes de v3 (T077–T089 de [tasks.md de v3](../003-varios-vehiculos/tasks.md), que incluyen las de v2 y v1) se hacen en esta versión, sobre v4. T069 (`nplus1 scan` no ve las rutas de `/api`) sigue como estaba. El bug de T076 de v3 se corrige con FR-018. La prueba de carga de T082 de v3 mide "Mis vehículos" con el último service (RN17). Las tareas de esta versión las incluyen.

### Fuera de alcance

- Modo oscuro.
- Logo, ilustraciones o fotos. "Guantera" se muestra solo como texto.
- Elegir colores o temas.
- Datos del vehículo además de la patente, la cantidad de services y el último service.
- Buscar en otros datos además de "Qué se hizo": fecha, kilometraje o costo.
- Filtrar por rango de fechas, kilometraje o costo.
- Ordenar los services de otra forma.
- Buscar, filtrar u ordenar vehículos.
- Recordar la búsqueda o el filtro.
- Descargar una libreta solo con los services filtrados.
- Cambiar el contenido de la libreta.
- Elementos 3D, parallax, sonidos o animaciones decorativas.
- Todo lo que ya estaba fuera de alcance en v1, v2 y v3, salvo "Buscar o filtrar services": pagos y planes, más de 20 vehículos por cuenta, ponerle un nombre o apodo a un vehículo, un selector para pasar de un vehículo a otro sin volver a "Mis vehículos", recordar el último vehículo que se vio, mover un service de un vehículo a otro, una libreta con varios vehículos, compartir un vehículo con otra cuenta, usar Guantera sin conexión o sin cuenta, iniciar sesión con Google, Facebook u otros servicios, verificación en dos pasos, cambiar el email de la cuenta, cambiar la contraseña sin la recuperación por email, ver o cerrar las sesiones de otros dispositivos (salvo al crear una contraseña nueva o al eliminar la cuenta), pedir otros datos personales, pasar a la cuenta los datos de v1, transferir el historial de una patente a otra cuenta, ver los cambios de otro dispositivo sin actualizar la pantalla, una página de privacidad o de términos, avisos por email de inicios de sesión o cambios de contraseña, importar datos, otros datos del vehículo o del service, recordatorios, totales, estadísticas o comparaciones, compartir la libreta desde la app, verificar la patente en un registro oficial, otros idiomas o monedas y la accesibilidad de la libreta PDF.
