# Feature Specification: Guantera v8 — Mantenimiento técnico

**Feature Branch**: `008-mantenimiento-tecnico`

**Created**: 2026-12-07

**Status**: Draft

**Estado de la spec**: abierta · **Iteración actual**: 1

**Input**: User description: "Especificación: Guantera v8 — Mantenimiento técnico. Junta cambios internos del código para mantenerlo ordenado, sin agregar funciones ni cambiar lo que el dueño puede hacer, y se trabaja por iteraciones. La iteración 1 unifica dos convenciones: pasa las medidas de la interfaz a rem y las direcciones de las pantallas al inglés, con nombres cortos y comunes, sin cambiar ningún texto de pantalla. Las direcciones viejas y los enlaces de emails enviados antes siguen funcionando. Incluye cómo funciona la spec, objetivo, usuarios, HU1–HU4, RF1–RF7, RN1–RN6, CA1–CA17, CL1–CL5 y lo que queda fuera de alcance."

**Base**: esta spec cambia [Guantera v2](../002-cuentas-sincronizacion/spec.md), [Guantera v3](../003-varios-vehiculos/spec.md), [Guantera v4](../004-diseno-busqueda/spec.md), [Guantera v5](../005-listas-paginadas/spec.md) y [Guantera v6](../006-mi-perfil/spec.md), y deja como están [Guantera v1](../001-libreta-services/spec.md) y [Guantera v7](../007-iconos/spec.md). Todo lo de v1 a v7 sigue vigente salvo lo que indica la sección [Cambios sobre v1 a v7](#cambios-sobre-v1-a-v7). Las referencias a las otras specs dicen siempre "de v1" a "de v7" (por ejemplo, "RN3 de v4"). Sin esa aclaración, el número es de esta spec.

Como en v4 a v7, las medidas en px corresponden al tamaño de letra normal del navegador, que es de 16 px, y "celular", "tablet" y "computadora" son los anchos de pantalla de RN3 de v4. Las direcciones se escriben como se ven después del "#" de la barra del navegador: `#/login` es `https://…/#/login`.

## Cómo funciona esta spec

- Esta spec junta cambios internos del código para mantenerlo ordenado. No agrega funciones ni cambia lo que el dueño puede hacer.
- Se trabaja por iteraciones. Cada iteración puede tratar cualquier tema, siempre que sea de código: convenciones, orden del código, dependencias, tests o rendimiento, por ejemplo.
- Cada iteración suma su propio bloque "Iteración N" en cada sección, con su tema al principio, sin tocar los bloques anteriores, que quedan como historia.
- Al terminar una iteración, la spec pasa a "cerrada". Para iterar de nuevo, se reabre, se suma la iteración siguiente y se cambia el estado a "abierta".
- Una iteración no puede agregar funciones ni cambiar textos visibles. Si algo cambia lo que el dueño puede hacer o leer, va en una spec nueva (principio 3 de la constitución).

## Clarifications

### Session 2026-12-07 (iteración 1)

Preguntas hechas antes de redactar la spec, a pedido del dueño.

- Q: La descripción dice que parte de la interfaz está medida en px. Pero desde v4 la interfaz ya está toda en rem: bordes, anillo de foco, sombras e íconos incluidos. Solo el texto oculto para lectores de pantalla usa 1 px, y los emails son de texto plano, sin estilos. Lo único en otra unidad son los cortes de pantalla, en em, que crecen con la letra: con la letra en "Grande", "Mis vehículos" pasa a 3 columnas recién a los 1.280 px. ¿Qué se hace con las medidas? → A: Primero, lo de la descripción: bordes, anillo de foco y sombras pasaban a px y los cortes, a 640 y 1.024 px fijos. **Lo reemplazan la aclaración de las sombras y la última de esta sesión**: todo pasa a rem, sin ningún px.
- Q: Desde v5, las listas llevan la página y el año en la dirección, en español: `#/?pagina=2` y `#/vehiculos/5?anio=2024`. RN3 no los menciona. ¿Pasan a inglés también? → A: Sí, a `?page=N` y `?year=AAAA`. Las direcciones con `?pagina` y `?anio` llevan a las nuevas con el mismo valor. Queda en RN3 y RN4.
- Q: Hoy, una dirección desconocida, como `#/cualquier-cosa`, no muestra "No encontramos lo que buscás.". Con sesión lleva a "Mis vehículos" y sin sesión a "Iniciá sesión", y reemplaza la dirección. Esa pantalla sale solo con un vehículo o un service que no existe o no es de la cuenta. CA15 de la descripción pedía mostrarla para cualquier dirección. ¿Qué se hace? → A: Como hoy. Cualquier otra dirección lleva a `#/vehicles` con sesión y a `#/login` sin sesión. "No encontramos lo que buscás." sigue saliendo para los vehículos y los services que no existen. Queda en RN3, FR-009, CA15 y CL3.
- Q: El principio 2 de la constitución dice "Toda la interfaz, los mensajes, los errores y la libreta en PDF están en español rioplatense". La dirección se ve en la barra del navegador, así que pasarla a inglés puede leerse como un choque, y si chocan, gana la constitución. ¿Cómo se resuelve? → A: Se aclara la constitución: la enmienda 2.0.1 del principio 2 dice que las direcciones de las pantallas no son textos de la interfaz y van en inglés. Se hizo junto con esta spec, con el motivo anotado. Queda en RN6.
- Q: Además de los cortes de pantalla, hay medidas que dependen de la letra del propio elemento y ya crecen con la del navegador: el largo máximo de "Qué se hizo" (32 em) y los cortes de los campos, los estados y el paginador (10 em y 12,75 em, los que arreglaron la letra al 200 % en v5 y v7). ¿Qué se hace con ellas? → A: El dueño quiere todo en rem, sin mezclar px, rem y em, siempre que rem y em se comporten igual. Hoy se comportan igual en todos los casos: esos elementos tienen la letra base, de 1 rem, y en los cortes de pantalla em y rem miden lo mismo. Pasan a rem con el mismo número. Queda en RN1.
- Q: La tabla de RN1 trae dos ejemplos con valores viejos: los títulos de pantalla de 24 px (hoy son de 28 px en el celular y 32 en la computadora) y la foto del encabezado de 40 px (32 px desde la aclaración del 2026-12-06 de v6). Además, los controles miden 48 px con pantalla táctil desde v4. ¿Qué valores van? → A: Los de hoy, así todo se ve igual (RF3). Queda en RN1.
- Q: RN1 de la descripción dejaba las sombras en px. La única sombra de verdad es la del menú de la cuenta. Las demás dibujan partes de la interfaz: la franja azul de la chapa, el segundo borde rojo de los campos con error y el aro blanco de la foto del encabezado. ¿Cómo se tratan? → A: En rem. Y, en la pregunta siguiente, todas: la del menú, la franja, el borde rojo y el aro. Siguen creciendo con la letra, como hoy. Queda en RN1.
- Q: (mensaje del dueño: "De ahora en más todo en rem") La primera respuesta dejaba en px los cortes de pantalla, los bordes de 1 y 2 px y el anillo de foco. En los cortes, rem se comporta igual que em: con los cortes en rem, el armado sigue cambiando con la letra, como hoy. ¿Cómo queda la convención? → A: Todo en rem, cortes incluidos. Ninguna medida de la interfaz queda en px. Los cortes son de 40 y 64 rem, 640 y 1.024 px con la letra normal, y siguen creciendo con la letra, como hoy. Reemplaza RN2 y CA3 de la descripción, que pedían cortes fijos en px, y las excepciones en px de su RN1. Queda en RN1, RN2, CA2, CA3, CL4 y la tabla de cambios.

  Con estas respuestas, la parte de medidas de la iteración 1 no cambia nada de lo que se ve, con ningún tamaño de letra, salvo la distancia de un globo al borde de la ventana (FR-003): deja una sola unidad en el código. Lo único que el dueño nota es la dirección.

- Q: (durante `/speckit-clarify`) ¿Se suma un control automático que falle si alguien vuelve a escribir una medida en px o em en los estilos, o una dirección de pantalla en español? → A: Sí, para las dos. Una regla falla si un estilo tiene una medida en px o em, como la que hoy rechaza los comentarios. Un test compara las direcciones de la app con la tabla de RN3, y las viejas de RN4 solo pueden aparecer en la lista que lleva a las nuevas. Los dos corren antes de cada commit y en el control de cada cambio. Queda en FR-011 y Assumptions.
- Q: (durante `/speckit-clarify`) ¿Qué cuenta como "se ven iguales" al comparar cada pantalla antes y después del cambio, con la letra normal y con la "Grande"? → A: Medido al píxel. En Chrome, la posición y el tamaño de cada elemento de cada pantalla y ventana tienen que coincidir al píxel con los del CSS del último commit, a 390, 768 y 1.440 px de ancho, con la letra normal y con la "Grande". Es como se midió en T137 y T138 de v5, sin herramientas nuevas. Queda en la User Story 3 y SC-001.
- Q: (durante `/speckit-analyze`) Fuera de alcance dice que no se renombran variables, pero la constante del margen del globo lleva `_PX` en el nombre y pasa a rem. ¿Se renombra? → A: Sí, como única excepción: pasa a `TOOLTIP_VIEWPORT_MARGIN_REM`. Queda en Fuera de alcance.

### Session 2026-12-08 (después del cierre)

- Q: (hallazgo de la prueba con Chrome sin ventana) Con el sistema en modo oscuro, Guantera sigue en claro (CL26 de v4). Pero si en Chrome se activa el tema oscuro para sitios, Chrome la oscurece igual, y la chapa queda negra con letras blancas. Con `color-scheme: only light`, en vez de `light`, Chrome no la oscurece, y sin esa opción se ve igual al píxel. ¿Se corrige? → A: Sí, en esta versión. El CSS y el `<meta name="color-scheme">` dicen `only light`. Simular "prefers-color-scheme: dark" en DevTools sigue funcionando, y el alto contraste de Windows también. Si un día Guantera tiene modo oscuro, que sigue fuera de alcance, los dos pasan a `light dark`, y no se sacan: sin ellos, el navegador la volvería a oscurecer. Es la tarea T114.

## User Scenarios & Testing _(mandatory)_

### Contexto y usuarios

#### Iteración 1 — Medidas en rem y direcciones en inglés

Hoy conviven convenciones que conviene unificar:

- **Medidas.** Casi toda la interfaz está medida en rem, que sigue a la letra que el dueño eligió en su navegador. Pero quedan medidas en otras unidades: los cortes de pantalla y algunas medidas que dependen de la letra del propio elemento, en em, y un detalle en px. Dan el mismo resultado, pero obligan a elegir una unidad cada vez. Esta iteración deja todo en rem, sin cambiar cómo se ve nada.
- **Direcciones.** Las direcciones de las pantallas están en español (por ejemplo, `#/iniciar-sesion`), mientras que el código está en inglés. Esta iteración las pasa a inglés (por ejemplo, `#/login`), con nombres cortos y comunes. Los textos que se leen en pantalla siguen en español.

- **Dueño de vehículos**: el mismo de v7. No tiene que notar ningún cambio, salvo la dirección en la barra del navegador.
- **Dueño que agranda la letra del navegador**: necesita que todo siga creciendo en proporción, como hasta ahora.
- **Quien mantiene Guantera**: necesita una sola convención de medidas y de direcciones, para que cada cambio futuro sea predecible.

Usos reales:

- Con cualquier tamaño de letra, el dueño no ve ninguna diferencia, salvo la dirección en la barra del navegador.
- Un dueño que usa la letra del navegador en "Grande" sigue viendo todo más grande y en proporción: texto, espacios, botones, bordes e íconos.
- Un dueño que tenía en favoritos la dirección vieja de iniciar sesión entra igual.
- Un dueño abre un enlace de recuperación que le llegó ayer, con la dirección vieja, y funciona.

### User Story 1 - Cada pantalla con su dirección en inglés (Priority: P1)

(HU1, HU4) Cada pantalla y cada ventana tiene la dirección de RN3. Todo lo demás funciona como antes: actualizar, Atrás, Adelante y los textos.

**Why this priority**: Es el cambio de la iteración que el dueño ve, y toca todas las pantallas. Si una dirección nueva falla, el dueño se queda sin la pantalla.

**Independent Test**: Recorrer todas las pantallas y ventanas de RN3, con y sin sesión, mirando la barra del navegador. En cada una, actualizar y usar Atrás y Adelante. Comparar los textos con los de v7.

**Acceptance Scenarios**:

1. **Dado** la sesión iniciada, **cuando** se recorren "Mis vehículos", la pantalla de un vehículo, "Mi perfil" y sus ventanas, **entonces** la barra del navegador muestra la dirección de RN3 de cada una. Por ejemplo, "Mis vehículos" termina en `#/vehicles`, "Mi perfil" en `#/profile` y "Agregar service" en `#/vehicles/{vehículo}/services/new`. _(CA6, RN3)_
2. **Dado** la sesión cerrada, **cuando** se recorren "Iniciá sesión", "Creá tu cuenta", "Confirmá tu email" y "Recuperá tu contraseña", **entonces** sus direcciones terminan en `#/login`, `#/signup`, `#/verify-email` y `#/forgot-password`. _(CA6, RN3)_
3. **Dado** la página 2 de los services de un vehículo con el año 2024 elegido, **cuando** se mira la dirección, **entonces** termina en `#/vehicles/{vehículo}?page=2&year=2024`. La página 2 de "Mis vehículos" termina en `#/vehicles?page=2`. _(RN3, aclaración del 2026-12-07)_
4. **Dado** cualquier dirección nueva de RN3, **cuando** se actualiza la pantalla, **entonces** se ve la misma pantalla, con la misma ventana abierta, la misma página y el mismo año. _(CA12)_
5. **Dado** una ventana abierta, como "Editar service", **cuando** se toca Atrás, **entonces** la ventana se cierra y se ve la pantalla de abajo, como en v4. Adelante la vuelve a abrir. _(CA13)_
6. **Dado** `#/`, **cuando** se abre con la sesión iniciada, **entonces** se ve "Mis vehículos" en `#/vehicles`. Sin sesión, se ve "Iniciá sesión" en `#/login`. En los dos casos, Atrás no vuelve a `#/`. _(CA14, RN3)_
7. **Dado** una dirección que no existe, como `#/cualquier-cosa`, **cuando** se abre, **entonces** se ve "Mis vehículos" en `#/vehicles` con sesión, o "Iniciá sesión" en `#/login` sin sesión, como en v7. _(CA15, aclaración del 2026-12-07)_
8. **Dado** la dirección de un vehículo que no existe o es de otra cuenta, como `#/vehicles/999999`, **cuando** se abre con sesión, **entonces** se ve "No encontramos lo que buscás.", como en v7. _(CA15, CL3)_
9. **Dado** todas las pantallas, ventanas, confirmaciones, avisos y mensajes, **cuando** se comparan con los de v7, **entonces** ningún texto cambió ni pasó a inglés. _(CA16, RN6)_

---

### User Story 2 - Los favoritos y los enlaces de antes siguen funcionando (Priority: P1)

(HU3) Una dirección vieja, de un favorito o de un email enviado antes del cambio, lleva a su dirección nueva y muestra lo mismo que antes.

**Why this priority**: Sin esto, el dueño que entra desde un favorito o un enlace de email recibido antes del cambio se queda afuera. Es lo único de la iteración que puede dejar a alguien sin acceso.

**Independent Test**: Abrir cada dirección vieja de la tabla de RN4, con y sin sesión, y mirar la pantalla, la dirección y qué hace Atrás. Pedir un enlace de recuperación antes del cambio y usarlo después.

**Acceptance Scenarios**:

1. **Dado** la sesión cerrada, **cuando** se abre `#/iniciar-sesion`, **entonces** se ve "Iniciá sesión" con la dirección `#/login`, y Atrás no vuelve a `#/iniciar-sesion`. _(CA7, RN4)_
2. **Dado** la sesión iniciada, **cuando** se abre `#/vehiculos/42`, **entonces** se ve la pantalla de ese vehículo con la dirección `#/vehicles/42`. _(CA8, RN4)_
3. **Dado** la sesión iniciada, **cuando** se abre `#/vehiculos/42/services/nuevo`, **entonces** se ve la ventana "Agregar service" abierta sobre ese vehículo, con la dirección `#/vehicles/42/services/new`. Lo mismo con las demás ventanas: por ejemplo, `#/perfil/contrasena` abre "Cambiar contraseña" en `#/profile/password`. _(CA9, RN4)_
4. **Dado** un favorito de la página 3 de un vehículo con el año 2019, `#/vehiculos/42?pagina=3&anio=2019`, **cuando** se abre, **entonces** se ve esa página con ese año, en `#/vehicles/42?page=3&year=2019`. _(RN4, aclaración del 2026-12-07)_
5. **Dado** un enlace de recuperación enviado antes del cambio, con la dirección `#/contrasena-nueva/{código}` y todavía vigente, **cuando** se abre, **entonces** se ve "Creá una contraseña nueva" en `#/reset-password/{código}`, y la contraseña nueva se guarda. _(CA10, RN5)_
6. **Dado** un enlace de confirmación de email y uno de cambio de email enviados antes del cambio y vigentes, **cuando** se abren, **entonces** llevan a `#/verify-email/confirm/{código}` y a `#/verify-email-change/{código}` y funcionan como en v2 y v6. _(RN5)_
7. **Dado** un enlace viejo de email que ya venció o ya se usó, **cuando** se abre, **entonces** lleva a la dirección nueva y muestra "Este enlace ya no sirve", como antes. _(CL2)_
8. **Dado** la sesión cerrada, **cuando** se abre la dirección vieja de un vehículo, **entonces** se ve "Iniciá sesión" en `#/login`, y al entrar se va a "Mis vehículos", como en v3. _(CL6)_
9. **Dado** que se pide una recuperación, una confirmación o un cambio de email después del cambio, **cuando** llega el email, **entonces** su enlace usa la dirección nueva: `#/reset-password/…`, `#/verify-email/confirm/…` o `#/verify-email-change/…`. El resto del email es igual que antes. _(CA5, CA11, RN5)_

---

### User Story 3 - Guantera se ve igual con cualquier tamaño de letra (Priority: P2)

(HU1, HU2) Al pasar todas las medidas a rem, nada cambia a la vista: ni con la letra normal ni con la letra agrandada o achicada en el navegador.

**Why this priority**: Es la condición de la parte de medidas: si algo se ve distinto, la iteración cambió lo que ve el dueño, y eso no está permitido. Va después de las direcciones porque, bien hecha, no se nota.

**Independent Test**: En Chrome, medir la posición y el tamaño de cada elemento de cada pantalla y ventana, antes y después del cambio, a 390, 768 y 1.440 px de ancho, con la letra normal y en "Grande", y compararlos al píxel. Repetir con la letra al 200 % en un celular de 320 px.

**Acceptance Scenarios**:

1. **Dado** la letra normal, **cuando** se miden en Chrome la posición y el tamaño de cada elemento de cada pantalla y ventana, antes y después del cambio, a 390, 768 y 1.440 px de ancho, **entonces** coinciden al píxel. Lo único distinto es la dirección. _(CA1, RF3, aclaración del 2026-12-07)_
2. **Dado** la letra del navegador en "Grande", **cuando** se repiten las mismas medidas, **entonces** también coinciden al píxel: todo está más grande y en proporción, como antes, bordes incluidos. _(CA2, RN1, aclaración del 2026-12-07)_
3. **Dado** la letra en "Grande" (20 px), **cuando** se agranda la ventana, **entonces** "Mis vehículos" pasa de 1 a 2 columnas a los 800 px y de 2 a 3 a los 1.280 px de ancho, igual que antes del cambio. Con la letra normal pasa a los 640 y a los 1.024 px. _(CA3, RN2)_
4. **Dado** un celular de 320 px con la letra al 200 %, **cuando** se recorren las pantallas, **entonces** se siguen cumpliendo CA9 de v4, CA18 de v5 y CL5 de v7: nada se desplaza de costado, el paginador se arma como en v7 y los campos se ven como en v5. _(CA4)_
5. **Dado** el zoom del navegador, **cuando** se agranda o se achica, **entonces** todo cambia de tamaño, bordes incluidos, como siempre. _(CL5)_

---

### Edge Cases

#### Iteración 1

Los casos CL1 a CL5 son los de la descripción, con CL4 ajustado a "todo en rem". Del CL6 en adelante salen de las aclaraciones y los supuestos.

- **CL1** — Un favorito guardado con una dirección vieja: lleva a la dirección nueva (RN4).
- **CL2** — Un enlace viejo de email que ya venció o ya se usó: lleva a la dirección nueva y muestra "Este enlace ya no sirve", como antes.
- **CL3** — La dirección vieja de un vehículo eliminado o de otra cuenta: lleva a la dirección nueva y muestra "No encontramos lo que buscás.". Lo mismo pasa con un service que no existe en "Editar service".
- **CL4** — La letra del navegador en "Muy pequeña": todo se achica en proporción, bordes incluidos, igual que antes del cambio, y los bordes se siguen viendo.
- **CL5** — El zoom del navegador: todo crece, bordes incluidos, como siempre.
- **CL6** — Una dirección vieja sin sesión: lleva a la dirección nueva y, como cualquier pantalla que necesita sesión, a "Iniciá sesión" en `#/login`. Al entrar se va a "Mis vehículos", como en v3.
- **CL7** — Una dirección vieja que no está en la tabla de RN4, como `#/eliminar-cuenta` de v4: lleva a `#/vehicles` con sesión y a `#/login` sin sesión, como cualquier dirección desconocida (CL24 de v6).
- **CL8** — Una dirección nueva con la página o el año con el nombre viejo, como `#/vehicles?pagina=2`: pasa a `#/vehicles?page=2`. Si la página ya no existe, o el año no tiene services, se corrige como en v5.
- **CL9** — "Confirmá tu email" abierto desde un favorito, con la dirección vieja o la nueva: como en v7, sin un email recién cargado lleva a "Iniciá sesión".
- **CL10** — Una dirección vieja o nueva con una barra al final, como `#/iniciar-sesion/` o `#/login/`: funciona igual que sin ella, como en v7.
- **CL11** — Una dirección vieja de una pantalla sin sesión, abierta con la sesión iniciada, como `#/crear-cuenta`: lleva a la nueva y, como en v7, a "Mis vehículos".
- **CL12** — Se abre una dirección vieja y después se toca Atrás: se vuelve a lo que se veía antes de abrirla, nunca a la dirección vieja.
- **CL13** — Un enlace viejo de confirmación de email se abre con la sesión de otra cuenta iniciada: pasa lo mismo que en v2 con el enlace nuevo, porque la dirección vieja solo lleva a la nueva.

## Requirements _(mandatory)_

### Cambios sobre v1 a v7

Todo lo de v1 a v7 se mantiene igual, salvo lo de esta tabla.

| Antes | En v8 |
| --- | --- |
| v2: las pantallas sin sesión y los enlaces de los emails están en `#/iniciar-sesion`, `#/crear-cuenta`, `#/confirma-tu-email`, `#/recuperar-contrasena`, `#/confirmar-email/{código}` y `#/contrasena-nueva/{código}`. | Pasan a `#/login`, `#/signup`, `#/verify-email`, `#/forgot-password`, `#/verify-email/confirm/{código}` y `#/reset-password/{código}` (RN3). Los emails nuevos llevan las direcciones nuevas, y las viejas llevan a las nuevas (RN4, RN5). |
| FR-006 de v3: cada vehículo tiene su dirección, `#/vehiculos/{vehículo}`, y "Mis vehículos" está en `#/`. | El vehículo pasa a `#/vehicles/{vehículo}` y "Mis vehículos", a `#/vehicles`. `#/` lleva a `#/vehicles` con sesión y a `#/login` sin sesión (RN3). |
| v4: las ventanas tienen su dirección: `#/vehiculos/nuevo`, `#/vehiculos/{vehículo}/patente/corregir`, `#/vehiculos/{vehículo}/services/nuevo` y `#/vehiculos/{vehículo}/services/{service}/editar`. | Pasan a `#/vehicles/new`, `#/vehicles/{vehículo}/edit`, `#/vehicles/{vehículo}/services/new` y `#/vehicles/{vehículo}/services/{service}/edit` (RN3). |
| RN4 de v5 y su aclaración del 2026-12-02: la página y el año van en la dirección como `?pagina=N` y `?anio=AAAA`. | Van como `?page=N` y `?year=AAAA`. Las direcciones con los nombres viejos llevan a las nuevas con el mismo valor (RN3, RN4). |
| FR-004 y FR-010 de v6: "Mi perfil" está en `#/perfil`, con sus ventanas en `#/perfil/email`, `#/perfil/contrasena` y `#/perfil/eliminar-cuenta`. El enlace de cambio de email es `#/confirmar-nuevo-email/{código}`. | Pasan a `#/profile`, `#/profile/email`, `#/profile/password`, `#/profile/delete-account` y `#/verify-email-change/{código}` (RN3). |
| RN2 y RN3 de v4, aclaraciones del 2026-12-02 de v5 y F1 de v7: las medidas crecen con la letra del navegador. La mayoría está en rem, pero los cortes de pantalla y los cortes de los campos, los estados y el paginador están en em, y un detalle, en px. | Todas las medidas de la interfaz están en rem, sin px ni em (RN1). Los cortes siguen en 640 y 1.024 px con la letra normal y crecen con ella, como hasta ahora (RN2). Nada cambia a la vista, con ningún tamaño de letra. |
| Principio 2 de la constitución 2.0.0: toda la interfaz está en español rioplatense. | La constitución 2.0.1 aclara que las direcciones de las pantallas no son textos de la interfaz y van en inglés. Los textos siguen todos en español (RN6). |
| Verificaciones pendientes de v7: T059–T117 de su `tasks.md`, que incluyen las de v2 a v6, la flecha del filtro por año con la lista abierta y T069 de v3. | Pasan a esta versión (Assumptions). |

### Functional Requirements

#### Iteración 1

**Medidas**

- **FR-001** _(RF1)_: Todas las medidas de la interfaz deben estar en rem, con 1 rem = 16 px con la letra normal, sin excepciones: también los cortes de pantalla, los bordes, el anillo de foco, las sombras y los cortes de los campos, los estados y el paginador (RN1, aclaraciones del 2026-12-07).
- **FR-002** _(RF2)_: Los cortes de pantalla deben seguir en 640 y 1.024 px con la letra normal y crecer con la letra del navegador, como hasta ahora (RN2).
- **FR-003** _(RF3)_: Con la letra normal, y también con cualquier otro tamaño de letra del navegador, cada pantalla debe verse exactamente igual que antes del cambio. La única excepción es la distancia de un globo al borde de la ventana: con la letra normal sigue de 8 px, y con otro tamaño de letra crece como lo demás (RN1).

**Direcciones**

- **FR-004** _(RF4)_: Cada pantalla y cada ventana debe tener la dirección en inglés de RN3, también la página y el año de las listas.
- **FR-005** _(RF5)_: Cada dirección vieja en español debe llevar a su dirección nueva, con las mismas partes variables, y reemplazarse en el historial (RN4).
- **FR-006** _(RF6)_: Los enlaces de los emails que se envíen a partir del cambio deben usar las direcciones nuevas. Los enlaces de los emails enviados antes deben seguir funcionando, con las mismas reglas de vencimiento y de un solo uso (RN5).
- **FR-007** _(RF7)_: Todos los textos que se leen en pantalla deben seguir en español, sin ningún cambio (RN6).
- **FR-008**: `#/` debe llevar a `#/vehicles` con sesión y a `#/login` sin sesión, reemplazándose en el historial (RN3).
- **FR-009**: Cualquier dirección que no sea de RN3 ni de RN4 debe llevar a `#/vehicles` con sesión y a `#/login` sin sesión, como en v7. "No encontramos lo que buscás." sigue saliendo solo para los vehículos y los services que no existen o no son de la cuenta (aclaración del 2026-12-07).
- **FR-010**: Las direcciones deben seguir armándose como hoy, con el "#" en la barra del navegador.

**Convención** _(HU4)_

- **FR-011**: Un control automático debe fallar si un estilo de la interfaz tiene una medida en px o em, y otro, si una dirección de pantalla no está en la tabla de RN3. Las direcciones viejas de RN4 solo pueden aparecer en la lista que lleva a las nuevas. Los dos corren antes de cada commit y en el control de cada cambio (aclaración del 2026-12-07).

**Dispositivos y accesibilidad**

- **FR-012**: Todo lo de esta spec debe cumplir FR-019 de v4:
  - se usa completo desde un celular de 320 px;
  - está en español de Argentina con voseo, con exactamente los textos de v7;
  - cumple WCAG 2.2 nivel AA, también con teclado, TalkBack, VoiceOver, el modo de alto contraste de Windows y la letra agrandada al 200 %.

### Reglas de negocio

#### Iteración 1

#### RN1. Medidas en rem

- **Todo en rem**: los tamaños de letra, los espacios, los anchos y los altos, las esquinas redondeadas, los bordes, el anillo de foco y su separación del elemento, las sombras, los tamaños de los íconos, la foto genérica, los controles, el menú de la cuenta, los globos, los cortes de pantalla y los cortes de los campos, los estados y el paginador (aclaraciones del 2026-12-07).
- **Ninguna en otra unidad**: ninguna medida queda en px ni en unidades que dependan de la letra o del renglón del propio elemento. Donde hoy hay una de esas, pasa a rem con el valor que da lo mismo con cualquier tamaño de letra, porque la letra y el renglón de esos elementos ya están en rem.
- **Conversión**: el valor en px con la letra normal, dividido 16. Ningún valor cambia: esta tabla muestra los de hoy (aclaración del 2026-12-07).

| px con la letra normal | rem | Ejemplo de uso |
| --- | --- | --- |
| 1 | 0,0625 | Bordes de tarjetas, campos y botones; segundo borde rojo de los campos con error |
| 2 | 0,125 | Borde de la chapa; anillo de foco y su separación; aro blanco de la foto del encabezado |
| 4 | 0,25 | Entre el campo y su línea de pista; franja azul de la chapa |
| 8 | 0,5 | Esquinas de botones y campos; distancia del globo al borde de la ventana |
| 12 | 0,75 | Esquinas de tarjetas |
| 14 | 0,875 | Texto secundario |
| 16 | 1 | Texto |
| 18 | 1,125 | Patente en las tarjetas, en el celular |
| 20 | 1,25 | Íconos de los botones |
| 28 | 1,75 | Títulos de pantalla en el celular |
| 32 | 2 | Títulos de pantalla en la computadora; foto del encabezado; íconos de los estados |
| 44 | 2,75 | Controles con mouse |
| 48 | 3 | Controles con pantalla táctil |
| 64 | 4 | Alto del encabezado |
| 96 | 6 | Foto de "Mi perfil" |
| 160 | 10 | Ancho de un campo, un estado o el filtro desde el que se acomodan para la letra muy grande (v5) |
| 204 | 12,75 | Ancho del paginador desde el que "Página X de Y" pasa arriba de las flechas (F1 de v7) |
| 240 | 15 | Ancho del menú de la cuenta |
| 400 | 25 | Tarjeta de las pantallas sin sesión |
| 480 | 30 | Ventanas |
| 512 | 32 | Largo máximo del texto de "Qué se hizo" en la tarjeta |
| 640 | 40 | Corte de la tablet (RN2) |
| 960 | 60 | Ancho máximo del contenido |
| 1.024 | 64 | Corte de la computadora (RN2) |

- **No cambian**:
  - los valores sin unidad, como el alto de renglón, y el trazo de los íconos, de 1,75 px con la letra normal, que crece con el ícono, como hoy;
  - lo que se mide en proporción de la ventana o de otro elemento, como todo el alto de la ventana o todo el ancho de una tarjeta: no es una medida fija;
  - la libreta, que no se mide en píxeles de pantalla;
  - los emails, que son de texto plano y no tienen estilos (aclaración del 2026-12-07).

#### RN2. Cortes de pantalla

- Son los de RN3 de v4: 40 rem (640 px con la letra normal) para la tablet y 64 rem (1.024 px) para la computadora.
- Siguen creciendo con la letra del navegador, como hasta ahora (aclaración del 2026-12-07). Ejemplo: con la letra en "Grande" (20 px), "Mis vehículos" pasa a 2 columnas a los 800 px de ancho y a 3 columnas a los 1.280 px.
- Reemplaza RN2 de la descripción, que pedía cortes fijos en px.

#### RN3. Direcciones nuevas

- En inglés, en minúsculas, con las palabras separadas por guiones, en plural para las listas y sin barra al final.
- Las partes variables (el número del vehículo, el del service y el código de los enlaces) quedan como hoy, en el mismo lugar.
- La página y el año de las listas van como `?page=N` y `?year=AAAA`, con las mismas reglas de v5: la página 1 sin año no agrega nada (aclaración del 2026-12-07).
- El "#" sigue en la dirección, como hoy (FR-010).

| Pantalla o ventana | Dirección nueva |
| --- | --- |
| Inicio | `#/`: lleva a `#/vehicles` con sesión y a `#/login` sin sesión, sin quedar en el historial |
| "Mis vehículos" | `#/vehicles` |
| "Agregar vehículo" | `#/vehicles/new` |
| Pantalla de un vehículo | `#/vehicles/{vehículo}` |
| "Corregir patente" | `#/vehicles/{vehículo}/edit` |
| "Agregar service" | `#/vehicles/{vehículo}/services/new` |
| "Editar service" | `#/vehicles/{vehículo}/services/{service}/edit` |
| "Mi perfil" | `#/profile` |
| "Cambiar email" | `#/profile/email` |
| "Cambiar contraseña" | `#/profile/password` |
| "Eliminar tu cuenta" | `#/profile/delete-account` |
| "Iniciá sesión" | `#/login` |
| "Creá tu cuenta" | `#/signup` |
| "Confirmá tu email" | `#/verify-email` |
| "Recuperá tu contraseña" | `#/forgot-password` |
| Enlace de confirmación de email | `#/verify-email/confirm/{código}` |
| Enlace para crear una contraseña nueva ("Creá una contraseña nueva") | `#/reset-password/{código}` |
| Enlace de cambio de email | `#/verify-email-change/{código}` |
| Cualquier otra dirección | Lleva a `#/vehicles` con sesión y a `#/login` sin sesión, como en v7 (FR-009) |

#### RN4. Direcciones viejas

- Cada dirección vieja en español lleva a su dirección nueva y conserva las partes variables, la página y el año. Ejemplo: `#/iniciar-sesion` lleva a `#/login`.
- La dirección vieja se reemplaza en el historial: Atrás no vuelve a ella (CL12).
- Después de llevar a la dirección nueva, todo sigue como con la nueva: si la pantalla necesita sesión y no la hay, se ve "Iniciá sesión" (CL6), y si el vehículo no existe, "No encontramos lo que buscás." (CL3).
- Las direcciones viejas siguen funcionando hasta que una iteración futura de esta spec diga lo contrario.
- La tabla completa, armada con las direcciones de v7:

| Dirección de v7 | Lleva a |
| --- | --- |
| `#/` ("Mis vehículos") | `#/vehicles` con sesión y `#/login` sin sesión (RN3) |
| `#/vehiculos/nuevo` | `#/vehicles/new` |
| `#/vehiculos/{vehículo}` | `#/vehicles/{vehículo}` |
| `#/vehiculos/{vehículo}/patente/corregir` | `#/vehicles/{vehículo}/edit` |
| `#/vehiculos/{vehículo}/services/nuevo` | `#/vehicles/{vehículo}/services/new` |
| `#/vehiculos/{vehículo}/services/{service}/editar` | `#/vehicles/{vehículo}/services/{service}/edit` |
| `#/perfil` | `#/profile` |
| `#/perfil/email` | `#/profile/email` |
| `#/perfil/contrasena` | `#/profile/password` |
| `#/perfil/eliminar-cuenta` | `#/profile/delete-account` |
| `#/iniciar-sesion` | `#/login` |
| `#/crear-cuenta` | `#/signup` |
| `#/confirma-tu-email` | `#/verify-email` |
| `#/recuperar-contrasena` | `#/forgot-password` |
| `#/confirmar-email/{código}` | `#/verify-email/confirm/{código}` |
| `#/contrasena-nueva/{código}` | `#/reset-password/{código}` |
| `#/confirmar-nuevo-email/{código}` | `#/verify-email-change/{código}` |
| `?pagina=N`, en cualquier dirección | `?page=N` |
| `?anio=AAAA`, en cualquier dirección | `?year=AAAA` |

Ejemplo con todo junto: `#/vehiculos/42?pagina=3&anio=2019` lleva a `#/vehicles/42?page=3&year=2019`.

#### RN5. Enlaces de los emails

- Los emails que se envían a partir del cambio llevan enlaces con las direcciones nuevas: `#/verify-email/confirm/{código}`, `#/reset-password/{código}` y `#/verify-email-change/{código}`.
- El resto del email no cambia: el asunto, el texto y el formato de texto plano son los de v2 y v6.
- Los enlaces de los emails enviados antes funcionan por RN4, con las mismas reglas de vencimiento y de un solo uso de v2 y v6. Llevar de la dirección vieja a la nueva no usa el enlace ni cambia cuándo vence.

#### RN6. Lo que no cambia para el dueño

- Ningún texto de pantalla, título, mensaje, aviso ni botón cambia ni pasa a inglés.
- La única diferencia visible, con cualquier tamaño de letra, es la dirección en la barra del navegador. Con otro tamaño de letra cambia, además, apenas la distancia de un globo al borde de la ventana, que ahora crece con la letra (FR-003).
- La dirección no es un texto de la interfaz: va en inglés, como aclara la constitución 2.0.1 en su principio 2 (aclaración del 2026-12-07).

### Textos de la interfaz

La iteración 1 no suma ni cambia ningún texto (RN6).

## Success Criteria _(mandatory)_

### Measurable Outcomes

#### Iteración 1

- **SC-001**: En Chrome, la posición y el tamaño de cada elemento de cada pantalla y ventana coinciden al píxel con los de antes del cambio, a 390, 768 y 1.440 px de ancho, con la letra normal y con la letra en "Grande". Lo único distinto es la dirección. _(CA1, CA2, FR-003, aclaración del 2026-12-07)_
- **SC-002**: Con la letra en "Grande", "Mis vehículos" pasa a 2 columnas a los 800 px y a 3 a los 1.280 px, y con la letra normal, a los 640 y a los 1.024 px, igual que antes del cambio. _(CA3, RN2)_
- **SC-003**: En un celular de 320 px con la letra al 200 %, se siguen cumpliendo CA9 de v4, CA18 de v5 y CL5 de v7, y nada se desplaza de costado. _(CA4)_
- **SC-004**: Las 17 pantallas, ventanas y enlaces de RN3 muestran su dirección nueva, y al actualizar cada una se ve la misma pantalla, con la misma ventana, página y año. _(CA6, CA12, FR-004)_
- **SC-005**: Cada dirección de la tabla de RN4, con y sin página y año, lleva a la pantalla o ventana de su dirección nueva, y Atrás nunca vuelve a la dirección vieja. _(CA7, CA8, CA9, CA13, FR-005)_
- **SC-006**: Un enlace de recuperación pedido antes del cambio y todavía vigente permite crear la contraseña nueva. Los tres tipos de email pedidos después del cambio traen la dirección nueva, con el resto del texto igual que antes. _(CA5, CA10, CA11, FR-006)_
- **SC-007**: `#/` lleva a "Mis vehículos" con sesión y a "Iniciá sesión" sin sesión. Una dirección desconocida hace lo mismo, y un vehículo que no existe muestra "No encontramos lo que buscás.". _(CA14, CA15, FR-008, FR-009)_
- **SC-008**: Al comparar todos los textos de pantalla con los de v7, no hay ninguno nuevo, cambiado ni en inglés. _(CA16, FR-007)_
- **SC-009**: Los criterios CA1–CA17 de esta iteración y los de v1 a v7 que siguen vigentes se cumplen al usar la aplicación como lo haría el dueño, desde un celular y desde una computadora. _(CA17)_

## Assumptions

### Iteración 1

- Siguen valiendo los supuestos de v1 a v7:
  - los navegadores;
  - el celular de referencia, con datos móviles 4G;
  - la conexión a internet, necesaria para usar Guantera;
  - quien recibe la libreta;
  - el servicio de envío de emails;
  - el sistema visual de v4, con los cambios de v5 a v7.
- **Datos**: v8 no pide ni guarda ningún dato nuevo, y los datos guardados no cambian (principio 5 de la constitución). Por eso esta spec no tiene la sección Key Entities.
- **Criterios de la descripción**: CA2, CA3 y CL4 se ajustan a "todo en rem", porque los bordes y los cortes siguen creciendo con la letra, como hoy. CA5 se cumple con el enlace nuevo, porque los emails no tienen estilos. CA15 se ajusta a "como hoy" (aclaraciones del 2026-12-07). Los CA1–CA17 no se copian como lista. Cada uno está como etiqueta en su escenario: CA1–CA4 en la User Story 3, CA5 y CA7–CA11 en la 2, y CA6 y CA12–CA16 en la 1. CA17 está en SC-009.
- **Lo que el navegador calcula mientras se usa**: la posición de un globo o el alto de "Qué se hizo", que crece con el texto, salen de lo que mide el navegador en la pantalla. No son medidas fijas de la interfaz, y siguen como hoy.
- **Que la convención se mantenga** (HU4): la cuidan los dos controles automáticos de FR-011, que fallan con una medida en px o em en los estilos o con una dirección de pantalla fuera de RN3. Para el dueño se comprueba con SC-001 a SC-005.
- **Las direcciones de la API del server no cambian**: el cambio es solo en las direcciones de las pantallas y en los enlaces de los emails.
- **Pendientes de v7**: pasan a esta versión, y las tareas de esta versión los incluyen. Las verificaciones se hacen sobre v8. Son T059–T117 de [tasks.md de v7](../007-iconos/tasks.md), con lo que les falta según su lista "Pasa a la próxima spec":
  - el celular real (Android e iPhone) y la tablet táctil, con Atrás de Android y el gesto de Atrás;
  - TalkBack y VoiceOver;
  - el modo de alto contraste de Windows y el modo oscuro;
  - el throttling real ("Slow 4G" y sin conexión) y la opción de reducir el movimiento del sistema;
  - los tiempos en el celular de referencia;
  - dos dispositivos reales;
  - los 48 px con pantalla táctil y la letra grande del celular;
  - Firefox, Safari y Edge, y la opción "Grande" real de los navegadores;
  - Lighthouse;
  - los gestores de contraseñas y el teclado del celular;
  - las libretas, revisadas con Acrobat Reader, en otro celular y en otra computadora sin las tipografías;
  - producción real: HTTPS y la redirección de `http://`, la cookie segura, el proxy, las copias, el monitoreo y el servicio de emails real en Gmail y en Outlook;
  - la prueba de 1.000 dueños;
  - la revisión de FR-011 de v2;
  - la revisión antes de cada commit;
  - T069 de v3 (la herramienta que detecta pedidos repetidos todavía no ve las rutas de la API);
  - la flecha del filtro por año con la lista abierta, en Chrome y Edge, en Firefox y Safari, y en el celular real.

### Fuera de alcance

#### Iteración 1

- Cualquier función nueva o cambio en lo que el dueño puede hacer.
- Cambiar textos visibles, títulos, mensajes o la libreta.
- Cambiar las direcciones de la API del server.
- Renombrar archivos, componentes o variables del código. La única excepción es la constante del margen del globo, `TOOLTIP_VIEWPORT_MARGIN_PX`, que lleva la unidad en el nombre y pasa a rem (FR-003): se llama `TOOLTIP_VIEWPORT_MARGIN_REM` (aclaración del 2026-12-07).
- Cambiar cómo se arman las direcciones: siguen llevando "#".
- Mostrar "No encontramos lo que buscás." en las direcciones desconocidas (aclaración del 2026-12-07).
- Cambiar los valores de las medidas o de los cortes de pantalla, o agregar cortes nuevos.
- Cortes de pantalla que no crezcan con la letra del navegador (aclaración del 2026-12-07).
- Emails en HTML o con estilos.
- Sacar las direcciones viejas.
- Todo lo que ya estaba fuera de alcance en v1 a v7. Son:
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
    - emojis, íconos de otra familia, con relleno, de colores o animados, íconos junto a datos, en títulos o en la libreta, y elegir los íconos;
    - globos en los botones que tienen texto o en el celular;
    - otros idiomas o monedas.
