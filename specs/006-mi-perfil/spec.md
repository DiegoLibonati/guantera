# Feature Specification: Guantera v6 — Mi perfil

**Feature Branch**: `006-mi-perfil`

**Created**: 2026-12-05

**Status**: Draft

**Input**: User description: "Especificación: Guantera v6. Junta lo de la cuenta en un solo lugar: un botón con una foto genérica en el encabezado abre el menú de la cuenta, con el email, 'Mi perfil' y 'Cerrar sesión'. En 'Mi perfil' se ve el email, se cambia el email, se cambia la contraseña y se elimina la cuenta. Incluye objetivo, usuarios, HU1–HU5, RF1–RF9, RN1–RN8, CA1–CA28, CL1–CL9, los cambios sobre v1 a v5 y lo que queda fuera de alcance."

**Base**: esta spec cambia [Guantera v2](../002-cuentas-sincronizacion/spec.md), [Guantera v4](../004-diseno-busqueda/spec.md) y [Guantera v5](../005-listas-paginadas/spec.md), y deja como están [Guantera v1](../001-libreta-services/spec.md) y [Guantera v3](../003-varios-vehiculos/spec.md). Todo lo de v1 a v5 sigue vigente salvo lo que indica la sección [Cambios sobre v1 a v5](#cambios-sobre-v1-a-v5). Las referencias a las otras specs dicen siempre "de v1", "de v2", "de v3", "de v4" o "de v5" (por ejemplo, "RN3 de v2"). Sin esa aclaración, el número es de esta spec.

Como en v4 y v5, las medidas en px corresponden al tamaño de letra normal del navegador, que es de 16 px, y "celular", "tablet" y "computadora" son los anchos de pantalla de RN3 de v4.

## Clarifications

### Session 2026-12-05

Preguntas hechas antes de redactar la spec, a pedido del dueño.

- Q: La descripción usa colores de la paleta de papel y verde inglés (#E4DED3, #6B655C, #F2EEE6 y el verde inglés), que la aclaración del 2026-12-01 de v4 reemplazó por la de la patente Mercosur, y RN1 de v4 dice que no aparece ningún otro color. Además, una flecha "▾" en tinta sobre el encabezado azul tiene un contraste de 1,8 a 1, y WCAG pide 3 a 1. ¿Qué colores lleva el botón de la cuenta? → A: Los de la paleta actual, sin sumar ninguno. La foto es un círculo #DCDDE1 con la silueta en #5C6370. La flecha es la flecha hacia abajo de línea del filtro por año, en blanco: "▾" no está entre los caracteres de la Inter que entrega Guantera, y los íconos de v4 son de línea. Al pasar el mouse, el botón toma fondo #082C6E, y con el menú abierto la foto tiene un anillo blanco de 2 px. En el menú, el email va en #5C6370, las opciones en tinta y, al pasar el mouse o con el foco, la opción toma fondo #EDEEF1. Queda en RN1, RN2 y RN3.
- Q: CA3 dice que, con el menú abierto, tocar afuera lo cierra "sin hacer nada más", pero CL7 dice que tocar "Guantera" lo cierra y además va a "Mis vehículos". ¿Qué pasa al tocar una tarjeta, un botón o un campo con el menú abierto? → A: El menú se cierra y además pasa lo que se tocó, como en CL7. Tocar un lugar vacío solo cierra el menú. Queda en RN3, CL7 y los escenarios 3 y 4 de la User Story 1.
- Q: RN12 de v2 limita cada tipo de email a 1 por minuto y 5 por hora, contados por la casilla que lo recibe. ¿Qué límite tiene "Confirmá tu nuevo email de Guantera"? → A: Es un tercer tipo, con el mismo límite, contado sobre el email nuevo. Si se pasa, la ventana muestra "Esperá unos minutos para pedir otro enlace." y no se manda nada. Así nadie puede llenarle la casilla a otra persona. Queda en RN4 y CL17.
- Q: Cambiar la contraseña desde "Mi perfil" anula el enlace de recuperación y el del cambio de email. ¿Qué pasa si se crea una contraseña nueva con el enlace de recuperación (RN4 de v2) mientras hay un cambio de email pendiente, o si se confirma el email nuevo mientras hay una recuperación pendiente, que se mandó al email anterior? → A: Se anulan entre sí. Cualquier contraseña nueva, venga de "Mi perfil" o de la recuperación, anula el cambio de email pendiente, y confirmar el email nuevo anula la recuperación pendiente. Así, quien todavía entra al email anterior no puede usar un enlace viejo. Queda en RN4, RN5, CL13 y CL14.
- Q: Con una contraseña incorrecta, la ventana "Eliminar tu cuenta" muestra "La contraseña es incorrecta." (RN9 de v2), y la descripción pedía "La contraseña no es correcta." en las ventanas nuevas. ¿Qué texto llevan? → A: "La contraseña es incorrecta." en las tres ventanas: un solo texto para el mismo error. Queda en RN4, RN5 y Textos de la interfaz.
- Q: La descripción solo da el asunto del email de cambio. ¿Qué texto lleva? → A: El del formato del email de confirmación de v2: "Hola. Tocá este enlace para confirmar tu nuevo email de Guantera: [enlace] El enlace sirve una sola vez y vence en 24 horas. Si no pediste este cambio, ignorá este email.", con el enlace solo en su renglón. Queda en Textos de la interfaz.
- Q: CA27 solo suma abrir "Mi perfil" a la prueba de 1.000 dueños simultáneos, pero RN8 también pide que pedir el cambio de email y cambiar la contraseña cumplan su tiempo con esa carga. ¿Qué hace cada dueño en la prueba? → A: En cada vuelta, cada dueño abre "Mi perfil", pide un cambio de email a un buzón de prueba propio y cambia la contraseña, alternando entre dos. Así RN8 queda comprobado completo, con carga. Queda en RN8, Assumptions y el escenario 6 de la User Story 5.
- Q: ¿Se aceptan los supuestos propuestos para lo que la descripción no dice? Son:
  - las direcciones de "Mi perfil" y de sus ventanas;
  - el email de una cuenta sin confirmar;
  - el aviso del cambio pendiente, guardado en la cuenta;
  - el enlace del email nuevo, que no abre la sesión;
  - el contador de intentos;
  - los tamaños del botón y del menú;
  - el paso en el historial al abrir el menú;
  - lo que se guarda y lo que no;
  - lo pendiente de v5;
  - avisar al email anterior, que queda fuera de alcance.

  → A: Sí, todos. Quedan en las reglas de negocio, los casos límite y la sección Assumptions.
- Q: (durante `/speckit-clarify`) Cuando se cambia el email, ¿qué guarda el registro de actividad? Solo lo ve quien administra Guantera, y cada entrada se borra a los 30 días. → A: Los dos emails. "Cambio de email pedido" guarda el email de la cuenta y el email pedido, y "email cambiado" guarda el anterior y el nuevo, los dos con la dirección IP. Si alguien que sabe la contraseña se queda con la cuenta cambiando el email (el riesgo de Assumptions), el registro es lo único que le dice al administrador cuál era el email anterior. Se borran a los 30 días, como todo el registro. Queda en FR-015, Key Entities y Assumptions.
- Q: (durante `/speckit-clarify`) Al tocar "Enviar enlace", ¿qué pasa si Guantera no logra mandar el email al email nuevo, por ejemplo porque el servicio de envío de emails está caído? → A: Pasa lo mismo que al crear la cuenta en v2. La ventana sigue abierta con "No se pudo guardar. Revisá tu conexión e intentá de nuevo.", y lo escrito no se borra. No queda ningún cambio pendiente: si había uno anterior, su enlace deja de servir y su aviso desaparece. El intento no cuenta para el límite de emails. Es lo más simple, y "Mi perfil" nunca dice "Te enviamos un enlace a…" si no salió nada. Queda en RN4, CL30, Key Entities y el escenario 7 de la User Story 5.
- Q: (durante `/speckit-clarify`) En "Mi perfil", ¿cómo se ven "Cambiar email" y "Cambiar contraseña" dentro de sus tarjetas? → A: Como botones secundarios, blancos con borde gris como "Descargar libreta", debajo del contenido de la tarjeta. Van a todo el ancho de la tarjeta en el celular, y con el ancho de su texto desde la tablet. Se ven claramente como botones, y no hace falta sumar un caso al criterio de subrayado de v5. Queda en RN9.
- Q: (durante `/speckit-clarify`, a propuesta del dueño) Además del registro de 30 días, ¿la cuenta guarda para siempre el email con el que se creó y el email anterior, para poder devolverla si alguien se queda con ella? → A: No. Queda solo el registro: "email cambiado" une el email anterior con el nuevo durante 30 días, y después se borra. Hay tres motivos:
  - Los emails se reciclan: si un email del trabajo pasa a otra persona, esa persona podría reclamar la cuenta como "dueña del email original".
  - Guardar para siempre un email que ya no es del dueño choca con el principio 5 de la constitución y con la ley 25.326.
  - Ninguna pantalla ni proceso de Guantera lo usaría.

  Avisar al email anterior con un enlace para deshacer el cambio, que es lo que protege del robo, sigue fuera de alcance. Queda en Assumptions y Fuera de alcance.
- Q: (durante `/speckit-analyze`) Si en "Contraseña nueva" se escribe lo mismo que en "Contraseña actual" y además es corta o larga, ¿qué error aparece? → A: "La contraseña nueva tiene que ser distinta de la actual.", como dice CL18: se compara primero con lo escrito, y las reglas de RN2 de v2 se miran solo si son distintas. Queda en RN5 y CL18.
- Q: (durante `/speckit-analyze`) Si el email de un pedido nuevo no se pudo mandar y había un cambio pendiente de antes, ¿cuándo desaparece su aviso de "Mi perfil"? → A: En ese momento, con la ventana todavía abierta. Sin conexión, el aviso sigue, porque no se sabe si el pedido llegó, hasta que se vuelve a abrir "Mi perfil". Queda en RN4 y CL30.

### Session 2026-12-06

Después de implementarla, al probarla el dueño.

- Q: Al abrir el menú con un clic, "Mi perfil" aparece con el fondo #EDEEF1 antes de pasar el mouse, porque el menú le pasa el foco (RN3). ¿Es lo que se quiere? → A: No, es un error. El fondo aparece al pasar el mouse o con el foco del teclado, que es el que muestra el anillo azul. Abierto con un clic o un toque, ninguna opción cambia de fondo hasta pasar el mouse. El foco sigue yendo a "Mi perfil", así que el lector de pantalla y las flechas no cambian.
- Q: Al pasar el mouse por el botón de la cuenta, el fondo #082C6E queda pegado a la foto: el botón mide 44 px de alto con mouse y la foto 40, así que solo hay 2 px arriba y abajo, y 4 a los costados. ¿Se achica la foto? → A: Sí. En el encabezado mide 32 px, con 8 px de relleno a los costados, y la flecha sigue a 4 px. El botón mide lo mismo (72 px de ancho y el alto de los controles), así que el encabezado no se mueve, y quedan 6 px arriba y abajo con mouse y 8 con pantalla táctil. En "Mi perfil" sigue de 96 px.

## User Scenarios & Testing _(mandatory)_

### Contexto y usuarios

Hoy lo de la cuenta está repartido. El email y "Cerrar sesión" están sueltos en el encabezado, y "Eliminar cuenta" está al final de "Mis vehículos". Para cambiar la contraseña hay que usar la recuperación por email, y el email no se puede cambiar.

Guantera v6 junta todo en un solo lugar. Un botón con una foto genérica en el encabezado abre el menú de la cuenta, y desde ahí se llega a "Mi perfil". En "Mi perfil" se ve el email, se cambia el email, se cambia la contraseña y se elimina la cuenta. La foto es la misma para todos y no se puede cambiar.

- **Dueño de vehículos**: el mismo de v5. Reconoce la foto redonda arriba a la derecha como el lugar de su cuenta, como en la mayoría de las aplicaciones.
- **Quien recibe la libreta**: el mismo de v1. La libreta no cambia.

Usos reales:

- Le prestó la computadora a alguien. Toca su foto arriba a la derecha y elige "Cerrar sesión".
- Dejó de usar el email del trabajo. Entra a "Mi perfil", cambia el email y lo confirma desde el nuevo. Sus vehículos y services siguen ahí.
- Sospecha que alguien vio su contraseña. La cambia desde "Mi perfil", y se cierra la sesión en sus otros dispositivos.

### User Story 1 - Ir a la cuenta desde la foto (Priority: P1)

(HU4) El dueño toca su foto arriba a la derecha, en cualquier pantalla, y elige "Mi perfil" o "Cerrar sesión".

**Why this priority**: El menú reemplaza al email y a "Cerrar sesión" del encabezado. Sin él no se puede cerrar la sesión ni llegar a "Mi perfil".

**Independent Test**: En "Mis vehículos", en la pantalla de un vehículo y en "Mi perfil", abrir y cerrar el menú de todas las formas: con el mouse, tocando, con el teclado y con el lector de pantalla. Probarlo en el celular y en la computadora, y cerrar sesión desde el menú.

**Acceptance Scenarios**:

1. **Dado** cualquier pantalla con sesión, **cuando** se mira el encabezado, **entonces** a la derecha se ve la foto genérica con la flecha hacia abajo, y no se ven el email ni "Cerrar sesión". _(CA1, RN2)_
2. **Dado** el encabezado, **cuando** se toca la foto, **entonces** debajo se abre un menú con el email de la cuenta, "Mi perfil" y "Cerrar sesión", al instante y sin tarjetas grises. _(CA2, CA26, RN3)_
3. **Dado** el menú abierto, **cuando** se toca un lugar vacío de la pantalla, se aprieta Escape o se toca otra vez la foto, **entonces** el menú se cierra y no pasa nada más. _(CA3, RN3)_
4. **Dado** el menú abierto en "Mis vehículos", **cuando** se toca la tarjeta de un vehículo, **entonces** el menú se cierra y se abre ese vehículo, con un solo toque. Lo mismo pasa con "Guantera", que lleva a "Mis vehículos". _(CL7, aclaración del 2026-12-05)_
5. **Dado** el menú abierto en el celular, **cuando** se toca Atrás, **entonces** el menú se cierra y se sigue en la misma pantalla. Otro Atrás hace lo mismo que si el menú no se hubiera abierto. _(CA4, RN3)_
6. **Dado** la computadora, **cuando** se llega a la foto con Tab y se aprieta Enter, **entonces** el menú se abre con el foco en "Mi perfil". La flecha abajo pasa a "Cerrar sesión", y Escape cierra el menú y deja el foco en la foto. Con el menú abierto, Tab lo cierra y sigue al próximo elemento de la pantalla. _(CA5, RN3)_
7. **Dado** TalkBack o VoiceOver, **cuando** se llega a la foto, **entonces** se anuncia "Menú de la cuenta" y si el menú está abierto o cerrado. Al abrirlo, se anuncian el email y las dos opciones. _(CA6, RN2, RN3)_
8. **Dado** la sesión abierta en la computadora y en el celular, **cuando** en la computadora se elige "Cerrar sesión" en el menú, **entonces** la computadora va a "Iniciá sesión" y el celular sigue con la sesión abierta. _(CA7, FR-003)_
9. **Dado** una cuenta con un email de 60 caracteres, **cuando** se abre el menú, **entonces** el email termina en "…" y el menú tiene el mismo ancho que con un email corto. _(CA8, RN3)_
10. **Dado** un celular de 320 px de ancho, también con la letra al 200 %, **cuando** se abre el menú, **entonces** se ve entero, sin desplazarse de costado. _(CL9, RN3)_
11. **Dado** "Mi perfil", **cuando** se elige "Mi perfil" en el menú, **entonces** el menú se cierra y se sigue en "Mi perfil". _(CL25)_

---

### User Story 2 - Ver la cuenta y eliminarla desde "Mi perfil" (Priority: P1)

(HU1, HU5) El dueño ve con qué email entra y encuentra "Eliminar cuenta" donde la busca, en "Mi perfil".

**Why this priority**: Es la pantalla a la que llevan el menú y las dos ventanas nuevas. Además, "Eliminar cuenta" deja "Mis vehículos" y pasa a esta pantalla.

**Independent Test**: Entrar a "Mi perfil" desde el menú en el celular y en la computadora. Después, actualizar la pantalla, volver con "← Mis vehículos", comparar dos cuentas, eliminar una cuenta desde ahí y recorrer la pantalla a 320 px con la letra al 200 %.

**Acceptance Scenarios**:

1. **Dado** el menú de la cuenta, **cuando** se elige "Mi perfil", **entonces** se ven, en este orden:
   - "← Mis vehículos";
   - el título "Mi perfil";
   - la foto grande con el email al lado;
   - la tarjeta "Email", con el email y "Cambiar email";
   - la tarjeta "Contraseña", con "Cambiar contraseña";
   - al final, debajo de una línea, "Eliminar cuenta" en rojo.

   _(CA9, FR-005)_
2. **Dado** "Mis vehículos", **cuando** se recorre hasta el final, **entonces** no aparece "Eliminar cuenta". _(CA10, FR-009)_
3. **Dado** "Mi perfil", que se ve en la dirección como `#/perfil`, **cuando** se actualiza la pantalla, **entonces** se sigue viendo "Mi perfil". Mientras carga, se ven el encabezado, "← Mis vehículos", el título y bloques grises con la forma del resto. _(CA11, FR-004, FR-013)_
4. **Dado** "Mi perfil", **cuando** se toca "← Mis vehículos", **entonces** se ve la página 1 de "Mis vehículos", con un solo toque. _(CA12)_
5. **Dado** dos cuentas distintas, **cuando** se comparan su encabezado y su "Mi perfil", **entonces** muestran la misma foto, y en "Mi perfil" no hay ninguna opción para cambiarla. _(CA13, RN1)_
6. **Dado** "Mi perfil", **cuando** se toca "Eliminar cuenta", se escribe la contraseña y se toca "Eliminar cuenta" en la ventana, **entonces** se borran el email, los vehículos y los services. Se ve "Iniciá sesión" con "Tu cuenta fue eliminada.", como en v4. _(CA25, FR-008)_
7. **Dado** el celular, **cuando** se abre "Cambiar email", "Cambiar contraseña" o "Eliminar cuenta", **entonces** la ventana ocupa toda la pantalla. En la tablet y en la computadora se abre centrada. "Cancelar", Escape y Atrás la cierran, y el foco vuelve al botón que la abrió. _(CA28, FR-010)_
8. **Dado** la dirección `#/eliminar-cuenta`, que v4 usaba para eliminar la cuenta, **cuando** se abre con la sesión iniciada, **entonces** se ve "Mis vehículos". _(CL24)_
9. **Dado** un celular de 320 px con la letra al 200 % y una cuenta con un email largo, **cuando** se mira "Mi perfil", **entonces** nada se desplaza de costado. El email pasa debajo de la foto y se parte donde haga falta. _(CL9, CL22)_
10. **Dado** "Mis vehículos" sin conexión, **cuando** se elige "Mi perfil" en el menú, **entonces** en lugar de la foto y las tarjetas se ve el estado "No se pudo cargar." con "Revisá tu conexión." y "Reintentar". Con la conexión de vuelta, "Reintentar" muestra "Mi perfil". _(FR-013)_

---

### User Story 3 - Cambiar la contraseña (Priority: P2)

(HU3) El dueño cambia la contraseña sabiendo la actual, sin pasar por la recuperación por email, y los otros dispositivos pierden la sesión.

**Why this priority**: Es la respuesta a "alguien vio mi contraseña", y no depende del email. Va después de las dos historias anteriores porque se abre desde "Mi perfil".

**Independent Test**: Con la sesión abierta en la computadora y en el celular, cambiar la contraseña en la computadora y usar el celular. Probar también los errores de la ventana, el bloqueo compartido con el inicio de sesión, y un enlace de recuperación y un cambio de email pedidos antes.

**Acceptance Scenarios**:

1. **Dado** la sesión abierta en la computadora y en el celular, **cuando** en la computadora se cambia "auto1234" por "moto5678", **entonces**:
   - aparece "Contraseña actualizada." y la computadora sigue con la sesión abierta;
   - con su próxima acción, el celular va a "Iniciá sesión" con "Tu sesión se cerró. Iniciá sesión de nuevo.";
   - desde ese momento se entra con "moto5678" y no con "auto1234".

   _(CA20, RN5)_
2. **Dado** la ventana "Cambiar contraseña", **cuando** en "Contraseña nueva" se escribe lo mismo que en "Contraseña actual" y se toca "Guardar", **entonces** aparece "La contraseña nueva tiene que ser distinta de la actual." y no cambia nada. _(CA21, RN5)_
3. **Dado** la ventana, **cuando** la contraseña nueva es "moto567", **entonces** aparece "La contraseña tiene que tener al menos 8 caracteres." (RN2 de v2) y no cambia nada. _(CA22)_
4. **Dado** la ventana, **cuando** la contraseña actual es incorrecta, **entonces** aparece "La contraseña es incorrecta." y no cambia nada. _(RN5, aclaración del 2026-12-05)_
5. **Dado** 3 intentos fallidos al iniciar sesión y 2 con la contraseña actual incorrecta en "Cambiar contraseña", **cuando** se intenta otra vez, en la ventana o al iniciar sesión, **entonces** aparece "Demasiados intentos. Probá de nuevo en 15 minutos." aunque la contraseña sea correcta, y no cambia nada. _(CA23, RN3 de v2)_
6. **Dado** un enlace de recuperación pedido antes de cambiar la contraseña, **cuando** se abre después del cambio, **entonces** se ve "Este enlace ya no sirve" y no deja crear una contraseña. _(CA24, RN5)_
7. **Dado** un cambio de email pendiente, **cuando** se cambia la contraseña, **entonces** el aviso del cambio desaparece de "Mi perfil", y el enlace que llegó al email nuevo muestra "Este enlace ya no sirve". _(CL5, RN5)_
8. **Dado** la ventana con datos válidos, **cuando** se toca dos veces seguidas "Guardar", **entonces** el botón muestra "Guardando…" y la contraseña se cambia una sola vez. _(RN7)_

---

### User Story 4 - Cambiar el email (Priority: P2)

(HU2) El dueño pide cambiar su email, lo confirma desde el email nuevo y sigue con los mismos vehículos y services.

**Why this priority**: Resuelve el caso del email del trabajo que se deja de usar, pero es menos frecuente que cambiar la contraseña, y depende de que llegue el email.

**Independent Test**: Con una cuenta con vehículos y services, pedir el cambio a un email propio, abrir el enlace con sesión y sin sesión, e iniciar sesión con los dos emails. Probar también los errores de la ventana, el límite de emails, los enlaces vencidos, usados o reemplazados, y dos cuentas que piden el mismo email.

**Acceptance Scenarios**:

1. **Dado** la cuenta ana@mail.com, **cuando** se pide el cambio a ana.perez@mail.com con la contraseña correcta, **entonces**:
   - llega a ana.perez@mail.com un email con el asunto "Confirmá tu nuevo email de Guantera";
   - la ventana se cierra y "Mi perfil" muestra "Te enviamos un enlace a ana.perez@mail.com para confirmar el cambio.";
   - se sigue entrando con ana@mail.com.

   _(CA14, RN4)_
2. **Dado** ese pedido, **cuando** se abre el enlace, **entonces** se ve "Email actualizado" con "Desde ahora entrás con ana.perez@mail.com.". Desde ese momento se entra con ana.perez@mail.com y no con ana@mail.com, y los vehículos y services son los mismos. _(CA15, RN4)_
3. **Dado** la ventana "Cambiar email", **cuando** se pide el cambio a un email que usa otra cuenta confirmada, **entonces** aparece "Ya existe una cuenta con ese email.". Si se pide al mismo email de la cuenta, también escrito con mayúsculas o espacios, aparece "Ese ya es tu email.". _(CA16, CL1, RN4)_
4. **Dado** la ventana, **cuando** la contraseña actual es incorrecta, **entonces** aparece "La contraseña es incorrecta." y no llega ningún email. _(CA17, RN4)_
5. **Dado** un enlace de cambio de email ya usado, vencido o reemplazado por uno pedido después, **cuando** se abre, **entonces** se ve "Este enlace ya no sirve". _(CA18, CL2, RN6)_
6. **Dado** dos cuentas que piden cambiar al mismo email, **cuando** las dos abren su enlace, **entonces** la primera cambia su email y la segunda ve "No se pudo cambiar el email". _(CA19, RN6, RN7)_
7. **Dado** un cambio pedido a ana.perez@mail.com hace menos de un minuto, **cuando** se pide otra vez al mismo email, **entonces** aparece "Esperá unos minutos para pedir otro enlace.", no llega ningún email y el enlace anterior sigue sirviendo. _(CL17, aclaración del 2026-12-05)_
8. **Dado** un celular sin sesión en Guantera, **cuando** se abre ahí el enlace, **entonces** el email cambia igual y "Continuar" lleva a "Iniciá sesión". _(CL3, RN4)_
9. **Dado** la sesión de la cuenta abierta en la computadora, **cuando** el enlace se abre ahí y se toca "Continuar", **entonces** se ve "Mi perfil" con el email nuevo, también en el menú de la cuenta. _(RN4)_
10. **Dado** un enlace de recuperación pedido para ana@mail.com, **cuando** se confirma el cambio a ana.perez@mail.com y después se abre ese enlace, **entonces** se ve "Este enlace ya no sirve". _(CL14, aclaración del 2026-12-05)_
11. **Dado** un cambio pedido desde la computadora, **cuando** se abre "Mi perfil" en el celular, **entonces** también muestra "Te enviamos un enlace a ana.perez@mail.com para confirmar el cambio.". _(RN4, Assumptions)_

---

### User Story 5 - Con dos dispositivos, mala conexión y carga (Priority: P3)

El dueño cambia el email o la contraseña mientras usa Guantera en otro dispositivo, o con mala conexión, y siempre entiende qué pasó.

**Why this priority**: Son casos menos frecuentes, pero cambiar la contraseña existe justamente para sacar a otro dispositivo.

**Independent Test**: Cambiar la contraseña y el email en la computadora y seguir usando el celular. Guardar sin conexión, cambiar la contraseña en los dos dispositivos casi a la vez y correr la prueba de 1.000 dueños con el perfil nuevo.

**Acceptance Scenarios**:

1. **Dado** la sesión abierta en la computadora y en el celular, **cuando** se cambia la contraseña en la computadora y en el celular se toca cualquier cosa que pida datos, **entonces** el celular va a "Iniciá sesión" con "Tu sesión se cerró. Iniciá sesión de nuevo.". _(RN7, CL9 de v2)_
2. **Dado** el celular con la sesión abierta, **cuando** desde la computadora se confirma un cambio de email, **entonces** el celular sigue con la sesión abierta, y muestra el email nuevo al actualizar la pantalla o al entrar a "Mi perfil". _(RN7)_
3. **Dado** la ventana "Cambiar email" o "Cambiar contraseña" con datos escritos, **cuando** se pierde la conexión y se toca el botón de la acción, **entonces** aparece "No se pudo guardar. Revisá tu conexión e intentá de nuevo." y lo escrito no se borra. _(CL8)_
4. **Dado** la ventana "Cambiar email" con datos válidos, **cuando** se toca dos veces seguidas "Enviar enlace", **entonces** el botón muestra "Enviando…" y llega un solo email. _(RN7)_
5. **Dado** la sesión abierta en la computadora y en el celular, **cuando** se cambia la contraseña en los dos casi a la vez, **entonces** queda la del primero que guardó. El otro, en lugar del aviso, va a "Iniciá sesión", porque su sesión se cerró. _(CL28, RN7)_
6. **Dado** la prueba de 1.000 dueños simultáneos con el perfil de Assumptions, **cuando** termina, **entonces** informa que abrir "Mi perfil", enviar el cambio de email y guardar la contraseña nueva cumplieron su tiempo el 95 % de las veces, y que ninguna acción terminó en error. _(CA27, RN8)_
7. **Dado** el servicio de envío de emails caído, **cuando** se toca "Enviar enlace" en "Cambiar email", **entonces** aparece "No se pudo guardar. Revisá tu conexión e intentá de nuevo.", lo escrito sigue en la ventana y "Mi perfil" no muestra ningún aviso de cambio pendiente. Con el servicio de vuelta, se pide de nuevo y el email llega. _(CL30)_

---

### Edge Cases

Los casos CL1 a CL9 son los de la descripción. Del CL10 en adelante salen de las aclaraciones y los supuestos.

- **CL1** — El email nuevo tiene mayúsculas o espacios al principio o al final: se toma como en RN1 de v2. " Ana.Perez@Mail.com " es ana.perez@mail.com, y " ANA@mail.com " en la cuenta ana@mail.com muestra "Ese ya es tu email.".
- **CL2** — Se pide el cambio de email dos veces: solo sirve el último enlace, y el aviso de "Mi perfil" muestra el último email pedido.
- **CL3** — El enlace se abre en un dispositivo sin sesión: el email cambia igual, y "Continuar" lleva a "Iniciá sesión".
- **CL4** — El email nuevo nunca se confirma: la cuenta sigue con el email actual. El aviso de "Mi perfil" desaparece cuando vence el enlace, la próxima vez que se abre o se actualiza la pantalla.
- **CL5** — Se cambia la contraseña con un cambio de email pendiente: el enlace del cambio deja de servir y su aviso desaparece (RN5).
- **CL6** — Se elimina la cuenta con un cambio de email pendiente: el enlace muestra "Este enlace ya no sirve".
- **CL7** — Con el menú abierto se toca "Guantera": el menú se cierra y se va a "Mis vehículos". Lo mismo con cualquier otra cosa que se toque: el menú se cierra y además pasa lo que se tocó (aclaración del 2026-12-05).
- **CL8** — Se pierde la conexión al guardar en una ventana: aparece "No se pudo guardar. Revisá tu conexión e intentá de nuevo." y lo escrito no se borra, como en CA18 de v2.
- **CL9** — La pantalla mide 320 px de ancho: el menú y "Mi perfil" se ven sin desplazarse de costado, también con la letra al 200 %.
- **CL10** — Se toca Atrás con el menú abierto: el menú se cierra y se sigue en la misma pantalla. Atrás nunca vuelve a abrir el menú, porque cerrarlo de cualquier forma quita el paso que agregó al historial (RN3).
- **CL11** — La cuenta está bloqueada por RN3 de v2: "Cambiar email" y "Cambiar contraseña" muestran "Demasiados intentos. Probá de nuevo en 15 minutos.", no envían nada y no cambian nada, aunque la contraseña sea correcta, como CL30 de v2 en "Eliminar tu cuenta".
- **CL12** — El email nuevo es el de una cuenta sin confirmar: como esa cuenta no ocupa el email (RN10 de v2), el cambio se puede pedir. Al confirmarlo, la cuenta sin confirmar se borra, y sus enlaces dejan de servir.
- **CL13** — Se crea una contraseña nueva con el enlace de recuperación mientras hay un cambio de email pendiente: el cambio se anula, su enlace muestra "Este enlace ya no sirve" y su aviso desaparece de "Mi perfil" (aclaración del 2026-12-05).
- **CL14** — Se confirma el email nuevo mientras hay un enlace de recuperación pendiente, que se mandó al email anterior: ese enlace muestra "Este enlace ya no sirve" (aclaración del 2026-12-05).
- **CL15** — El enlace se abre en un dispositivo con la sesión de otra cuenta: el email que cambia es el de la cuenta que pidió el cambio. "Continuar" lleva al "Mi perfil" de la sesión abierta, que sigue mostrando su propio email.
- **CL16** — El enlace se abre dos veces: la primera cambia el email; la segunda muestra "Este enlace ya no sirve".
- **CL17** — Se pasa el límite de emails (RN4): aparece "Esperá unos minutos para pedir otro enlace.", no se manda nada y el cambio pendiente anterior, si lo hay, sigue igual. Los emails de confirmación y de recuperación que se mandaron a ese email no cuentan para este límite, porque cada tipo tiene el suyo (RN12 de v2).
- **CL18** — La contraseña nueva es igual a lo escrito en "Contraseña actual": aparece "La contraseña nueva tiene que ser distinta de la actual.", también si además es corta o larga (aclaración del 2026-12-05). No se envía nada, así que no suma un intento fallido ni dice si la contraseña actual es correcta.
- **CL19** — Se actualiza la pantalla con "Cambiar email" o "Cambiar contraseña" abierta: la ventana se vuelve a abrir sobre "Mi perfil", con los campos vacíos (CL22 de v4).
- **CL20** — La sesión se cerró desde otro dispositivo mientras se ve "Mi perfil": la próxima acción que llega a Guantera lleva a "Iniciá sesión" con "Tu sesión se cerró. Iniciá sesión de nuevo." (RN5 de v2). Son acciones así enviar el cambio de email, guardar la contraseña, eliminar la cuenta y actualizar la pantalla.
- **CL21** — Con la letra al 200 % en un celular de 320 px, "Guantera" y el botón de la cuenta no entran en una fila: el botón pasa a una segunda fila, a la derecha, como "Cerrar sesión" en v5. El menú se abre debajo del botón y nunca es más ancho que la pantalla.
- **CL22** — El email es muy largo: en "Mi perfil" se ve entero, partido donde haga falta, porque es un texto que escribió el dueño (Assumptions de v5). En el menú termina en "…" (CA8).
- **CL23** — Se abre "Mi perfil" después de que venció un cambio pendiente: no se ve el aviso, y la tarjeta "Email" muestra solo el email actual (CL4).
- **CL24** — Se abre la dirección `#/eliminar-cuenta` de v4, por ejemplo desde un marcador: se ve "Mis vehículos". La ventana ahora está en `#/perfil/eliminar-cuenta`.
- **CL25** — Se elige "Mi perfil" en el menú estando en "Mi perfil": el menú se cierra y se sigue en la misma pantalla, sin un paso más en el historial.
- **CL26** — Se abre `#/perfil` sin sesión: se ve "Iniciá sesión", y al entrar se va a "Mis vehículos", como con cualquier dirección (FR-007 de v2, con el cambio de v3).
- **CL27** — No hay conexión al elegir "Cerrar sesión" en el menú: el menú se cierra, la sesión sigue y en el encabezado aparece "No se pudo guardar. Revisá tu conexión e intentá de nuevo.", como hoy.
- **CL28** — Se cambia la contraseña en dos dispositivos casi a la vez: queda la del primero que guarda. El otro va a "Iniciá sesión", porque su sesión se cerró con el primer cambio, y la contraseña que escribió no queda guardada.
- **CL29** — El dispositivo tiene activada la opción de reducir el movimiento: el menú aparece y desaparece sin transición (RN11 de v4).
- **CL30** — Guantera no logra mandar el email de cambio, por ejemplo porque el servicio de envío de emails está caído. La ventana muestra "No se pudo guardar. Revisá tu conexión e intentá de nuevo." y lo escrito no se borra. No queda ningún cambio pendiente: si había uno anterior, su enlace muestra "Este enlace ya no sirve" y su aviso desaparece en ese momento (aclaración del 2026-12-05). Pedirlo de nuevo enseguida no choca con el límite de emails, porque el intento no contó (aclaración del 2026-12-05).

## Requirements _(mandatory)_

### Cambios sobre v1 a v5

Todo lo de v1 a v5 se mantiene igual, salvo lo de esta tabla.

| Antes | En v6 |
| --- | --- |
| FR-002 (RF2) y CA11 de v4, y la fila "Encabezado" de RN1 de v4: el encabezado tiene "Guantera", el email (solo en la computadora) y "Cerrar sesión", en blanco. | Tiene "Guantera" y el botón de la cuenta (FR-001, RN2), que abre el menú con el email, "Mi perfil" y "Cerrar sesión" (RN3). En blanco van "Guantera" y la flecha del botón. CA11 de v4 se reemplaza por CA1. |
| FR-003 (RF3) y CA13 de v4, y el botón de peligro en texto "Eliminar cuenta" de RN5 de v4: "Eliminar cuenta" está al final de "Mis vehículos", debajo de una línea. | Pasa al final de "Mi perfil" (FR-005). "Mis vehículos" termina en las tarjetas y el paginador, sin la línea (FR-009). CA13 de v4 se reemplaza por CA10. |
| RN5 de v4: ningún botón es solo un ícono, y los íconos van solo en los lugares de su lista. | El botón de la cuenta es la única excepción (RN2). La foto genérica (RN1) y la flecha hacia abajo del botón de la cuenta, la misma del filtro por año, se suman a la lista. La descripción pedía "▾" en tinta: es la flecha de línea, en blanco (aclaración del 2026-12-05). |
| RN7 de v4: tarjetas sin sombras. RN1 de v4: esos son todos los colores. | El menú de la cuenta es lo único de Guantera con sombra: #111418 al 12 %, que se suma a la tabla de RN1 de v4 (RN3). La foto y el botón usan colores de RN1 de v4, no los de la descripción (aclaración del 2026-12-05). |
| FR-005 (RF5) y RN8 de v4: las ventanas son Agregar vehículo, Corregir patente, Agregar service, Editar service y Eliminar tu cuenta, que se abre sobre "Mis vehículos". | Se suman "Cambiar email" y "Cambiar contraseña". Las tres ventanas de la cuenta se abren sobre "Mi perfil", con dirección propia (FR-010). |
| FR-014 (RF14) y RN10 de v4: seis avisos. | Se suma "Contraseña actualizada." (FR-012). |
| FR-006 y FR-007 de v4: las pantallas sin sesión, y las de los enlaces de recuperación y de confirmación que ya no sirven. | Se suman las pantallas del enlace de cambio de email: "Email actualizado", "Este enlace ya no sirve" con su texto, y "No se pudo cambiar el email" (RN4, RN6). Se ven igual con sesión o sin ella (FR-011). |
| RN1 de v2: el email de la cuenta no se puede cambiar. | Se cambia con la contraseña actual y se confirma desde el email nuevo (RN4). "Ya existe una cuenta con ese email." vale también para el cambio, y se suma "Ese ya es tu email.". |
| RN3 de v2: suman al bloqueo los intentos fallidos al iniciar sesión y al eliminar la cuenta, y un inicio de sesión correcto vuelve el contador a 0. | También suman los de "Cambiar email" y "Cambiar contraseña". La contraseña actual correcta en esas ventanas también vuelve el contador a 0 (RN4, RN5). |
| RN4 de v2: crear una contraseña nueva con el enlace de recuperación cierra la sesión en todos los dispositivos. | Además anula el cambio de email pendiente. Confirmar un email nuevo anula el enlace de recuperación pendiente (aclaración del 2026-12-05). |
| RN5 de v2: la sesión se cierra en todos los dispositivos solo al crear una contraseña nueva o al eliminar la cuenta. | También al cambiar la contraseña desde "Mi perfil", salvo en el dispositivo donde se cambió (RN5). |
| RN12 de v2: los emails de confirmación y los de recuperación tienen cada uno su límite. | Se suma un tercer tipo con el mismo límite, "Confirmá tu nuevo email de Guantera", contado sobre el email nuevo (aclaración del 2026-12-05). |
| RN13 de v2: los eventos del registro de actividad, cada uno con un email como máximo. | Se suman tres: cambio de email pedido, email cambiado y contraseña cambiada. Los dos del email guardan dos emails: el de la cuenta y el pedido, o el anterior y el nuevo (FR-015, aclaración del 2026-12-05). |
| RN8 de v2 y de v5 (rendimiento), y el perfil de la prueba de 1.000 dueños (Assumptions de v5). | Se suman abrir "Mi perfil", enviar el cambio de email y guardar la contraseña nueva (RN8), y la prueba los hace en cada vuelta (Assumptions). |
| Aclaración del 2026-12-02 de v5: con la letra al 200 %, el encabezado pasa a dos filas, con "Cerrar sesión" abajo, a la derecha. | El que pasa abajo, a la derecha, es el botón de la cuenta (CL21). |
| Criterio de subrayado de v5: "Cerrar sesión" del encabezado se subraya solo al pasar el mouse. | "Cerrar sesión" deja el encabezado. El botón de la cuenta y las opciones del menú no se subrayan nunca: al pasar el mouse cambian de fondo (RN2, RN3). En "Mi perfil", "← Mis vehículos" sigue el criterio de v5. |
| Fuera de alcance de v2: cambiar el email de la cuenta, y cambiar la contraseña sin usar la recuperación por email. | Entran en v6. |
| Fuera de alcance de v4: logo, ilustraciones o fotos. | Sigue, salvo la silueta de la foto genérica: un dibujo propio, igual para todas las cuentas (RN1). |
| Verificaciones manuales pendientes de v5 (T079–T118 y T136, con las de v4, v3 y v2), la letra al 200 % y los 48 px en el celular real, el subrayado de "Editar" al cerrar su ventana en el celular y T069. | Pasan a esta versión (Assumptions). |

### Functional Requirements

**Botón y menú de la cuenta**

- **FR-001** _(RF1)_: Con la sesión iniciada, el encabezado debe mostrar a la derecha el botón de la cuenta (RN2) en lugar del email y de "Cerrar sesión". "Guantera" sigue a la izquierda.
- **FR-002** _(RF2)_: Al tocar el botón de la cuenta se debe abrir el menú de la cuenta (RN3), con el email de la cuenta y las opciones "Mi perfil" y "Cerrar sesión".
- **FR-003** _(RF3)_: "Cerrar sesión" del menú debe funcionar igual que en v2: cierra la sesión solo en ese dispositivo y lleva a "Iniciá sesión" (RN5 de v2).

**Mi perfil**

- **FR-004** _(RF4)_: "Mi perfil" debe tener su propia dirección, `#/perfil`. Al actualizar la pantalla se sigue viendo "Mi perfil".
- **FR-005** _(RF5)_: "Mi perfil" debe mostrar, en este orden y con la disposición de RN9:
  1. "← Mis vehículos", que lleva a la página 1 de "Mis vehículos" con un solo toque, como en la pantalla de un vehículo (FR-018 de v4).
  2. El título "Mi perfil".
  3. La foto genérica de 96 px y, al lado, el email de la cuenta.
  4. La tarjeta "Email", con el email actual, el aviso del cambio pendiente si lo hay (RN4) y el botón "Cambiar email".
  5. La tarjeta "Contraseña", con el botón "Cambiar contraseña".
  6. Al final, separado por una línea, "Eliminar cuenta".
- **FR-006** _(RF6)_: "Cambiar email" debe abrir la ventana para pedir el cambio de email (RN4).
- **FR-007** _(RF7)_: "Cambiar contraseña" debe abrir la ventana para cambiar la contraseña (RN5).
- **FR-008** _(RF8)_: "Eliminar cuenta" debe abrir la ventana "Eliminar tu cuenta" de RN8 de v4, sin cambios en sus textos, su campo, sus botones, sus mensajes ni lo que borra (RN9 de v2).
- **FR-009**: "Mis vehículos" ya no debe mostrar "Eliminar cuenta" ni la línea del final (CA10).
- **FR-010**: "Cambiar email", "Cambiar contraseña" y "Eliminar tu cuenta" deben ser ventanas de FR-005 de v4, sobre "Mi perfil" y con su dirección: `#/perfil/email`, `#/perfil/contrasena` y `#/perfil/eliminar-cuenta`. Se abren a pantalla completa en el celular y centradas en la tablet y en la computadora (CA28).

**Enlace de cambio de email**

- **FR-011** _(RF9)_: El enlace que llega al email nuevo debe abrir una pantalla que confirma el cambio (RN4) o explica por qué no se pudo hacer (RN6). Esa pantalla tiene el formato de las pantallas sin sesión de FR-006 de v4, haya sesión o no.

**Avisos y carga**

- **FR-012**: Al guardar la contraseña nueva se debe mostrar el aviso "Contraseña actualizada.", según RN10 de v4.
- **FR-013**: Mientras "Mi perfil" carga, se deben quedar en su lugar el encabezado, "← Mis vehículos" y el título. En lugar de la foto, el email y las tarjetas se ven bloques grises con su forma (FR-015 de v4), y el lector de pantalla anuncia "Cargando…". Sin conexión, se ve el estado "No se pudo cargar." de RN9 de v4, con "Reintentar". El menú de la cuenta no carga nada: se abre al instante (CA26).

**Seguridad y datos**

- **FR-014**: "Cambiar email" y "Cambiar contraseña" deben pedir la contraseña actual. Sus intentos fallidos cuentan para el bloqueo de RN3 de v2, junto con los del inicio de sesión y los de "Eliminar tu cuenta" (RN4, RN5).
- **FR-015**: Guantera debe guardar solo lo que estos cambios necesitan (principio 5 de la constitución):
  - El email nuevo pedido se guarda solo mientras el cambio está pendiente (Key Entities).
  - No se pide ningún otro dato personal.
  - El registro de actividad suma tres eventos: cambio de email pedido, email cambiado y contraseña cambiada. Como los demás eventos, nunca guardan contraseñas ni enlaces (RN13 de v2).
  - Los dos eventos del email guardan dos emails, con la dirección IP: "cambio de email pedido", el email de la cuenta y el pedido; "email cambiado", el anterior y el nuevo. "Contraseña cambiada" guarda el email de la cuenta y la dirección IP, como los eventos de v2 (aclaración del 2026-12-05).
- **FR-016**: El servicio de envío de emails debe recibir solo el email nuevo y el enlace, como en FR-019 de v2.

**Dispositivos, accesibilidad y rendimiento**

- **FR-017**: El botón y el menú de la cuenta, "Mi perfil", sus ventanas y las pantallas del enlace deben cumplir FR-019 de v4:
  - se usan completos desde un celular de 320 px;
  - están en español de Argentina con voseo, con exactamente los textos de esta spec;
  - cumplen WCAG 2.2 nivel AA, también con teclado, TalkBack, VoiceOver y la letra agrandada al 200 %.
- **FR-018** _(RN8)_: El sistema debe cumplir los tiempos de RN8.

### Reglas de negocio

#### RN1. Foto genérica

- Es un círculo #DCDDE1 con la silueta de una persona (cabeza y hombros) en #5C6370 (aclaración del 2026-12-05). Es un dibujo propio de Guantera, no una foto.
- Es la misma para todas las cuentas y no se puede cambiar.
- Mide 32 px en el encabezado (aclaración del 2026-12-06) y 96 px en "Mi perfil". Como todo, crece con la letra del navegador (RN2 de v4).
- Es decorativa: el lector de pantalla no la lee. En el encabezado anuncia el botón (RN2), y en "Mi perfil", el email que va al lado.
- Contraste, como pide WCAG para un dibujo (3 a 1):
  - La silueta sobre el círculo da 4,4 a 1, y sobre el fondo de la pantalla, 5,4 a 1.
  - El círculo sobre el azul patente del encabezado da 7,7 a 1.

#### RN2. Botón de la cuenta

- Muestra la foto genérica de 32 px y, 4 px a su derecha, la flecha hacia abajo del filtro por año (RN5 de v4), en blanco (aclaración del 2026-12-05).
- Mide 48 px de alto con pantalla táctil y 44 con mouse, como los demás botones (RN5 de v4), con la foto centrada a lo alto y 8 px de relleno a los costados (aclaración del 2026-12-06). Va a la derecha del encabezado, sobre el borde derecho del contenido en la computadora (RN3 de v4).
- Esquinas de 8 px, como los botones. No tiene fondo; al pasar el mouse o presionar, toma fondo #082C6E.
- Mientras el menú está abierto, la foto tiene un anillo blanco de 2 px.
- Con Tab se marca con el anillo de foco blanco del encabezado (RN5 de v4).
- El lector de pantalla lo anuncia como "Menú de la cuenta" y dice si el menú está abierto o cerrado.
- Es la única excepción a "Ningún botón es solo un ícono" (RN5 de v4). No se subraya.
- Con la letra agrandada, si "Guantera" y el botón no entran en una fila, el botón pasa a una segunda fila, a la derecha (CL21).

#### RN3. Menú de la cuenta

- **Aspecto:**
  - Se abre 4 px debajo del botón, alineado a su borde derecho, sobre el contenido de la pantalla, sin correrlo.
  - Mide 240 px de ancho. Nunca es más ancho que la pantalla menos 16 px de cada lado, tampoco con la letra al 200 % (CL9).
  - Fondo blanco, borde de 1 px #DCDDE1, esquinas de 12 px y una sombra suave #111418 al 12 %. Es lo único de Guantera con sombra, porque flota sobre la pantalla.
  - Arriba va el email de la cuenta, en texto secundario de 14 px (#5C6370), con 16 px de relleno. No se puede tocar. Si no entra, termina en "…", y el lector de pantalla lo lee completo (CA8).
  - Debajo, una línea divisoria #DCDDE1 y las opciones "Mi perfil" y "Cerrar sesión":
    - en tinta, de 16 px y sin subrayar, alineadas a la izquierda con 16 px de relleno;
    - cada una a todo el ancho del menú, de 48 px de alto con pantalla táctil y 44 con mouse;
    - al pasar el mouse o con el foco del teclado, la opción toma fondo #EDEEF1 (aclaraciones del 2026-12-05 y del 2026-12-06). Abierto con un clic o un toque, ninguna opción tiene ese fondo hasta pasar el mouse.
  - No tiene íconos.
- **Cuándo se abre:** al tocar o hacer clic en el botón de la cuenta. No se abre solo con pasar el mouse.
- **Al elegir una opción:** el menú se cierra.
  - "Mi perfil" lleva a "Mi perfil". Si ya se está ahí, se sigue en la misma pantalla (CL25). Atrás desde "Mi perfil" vuelve a la pantalla donde se abrió el menú.
  - "Cerrar sesión" cierra la sesión (FR-003). Sin conexión, la sesión sigue y aparece el mensaje de CL27.
- **Cuándo se cierra sin elegir una opción:**
  - Con Escape, al tocar otra vez el botón, con Atrás del navegador o del celular (sin salir de la pantalla) y al cambiar de pantalla.
  - Al tocar afuera. Si lo que se tocó es un lugar vacío, solo se cierra el menú. Si es un enlace, un botón, una tarjeta o un campo, el menú se cierra y además pasa lo que se tocó, con ese mismo toque (CL7, aclaración del 2026-12-05).
- **Historial:** abrir el menú agrega un paso al historial, como las confirmaciones de v4, así Atrás lo cierra sin salir de la pantalla (CA4). Cerrarlo de cualquier otra forma quita ese paso. Atrás nunca vuelve a abrir el menú (CL10).
- **Teclado:**
  - Enter o Espacio sobre el botón abren el menú con el foco en "Mi perfil". El foco también pasa a "Mi perfil" cuando se abre con el mouse o tocando.
  - Las flechas arriba y abajo pasan de una opción a otra. Desde la última, la flecha abajo vuelve a la primera, y desde la primera, la flecha arriba va a la última.
  - Escape cierra el menú y devuelve el foco al botón. Tab cierra el menú y sigue al próximo elemento de la pantalla.
- **Lector de pantalla:** al abrirse, anuncia el email y las dos opciones del menú.
- **Carga:** se abre al instante, sin tarjetas grises, porque el email ya se conoce (CA26).
- **Movimiento:** aparece y desaparece con la transición de RN11 de v4, de 200 milisegundos como máximo, y sin transición si el dispositivo pide reducir el movimiento (CL29).

#### RN4. Cambiar el email

- **La ventana "Cambiar email" tiene:**
  - El campo "Email nuevo", sin pista. Es de texto, con el teclado de email del celular, como los emails de v5.
  - El campo "Contraseña actual", sin pista y con "Mostrar".
  - Los botones "Cancelar" y "Enviar enlace" (principal). Mientras se envía, "Enviar enlace" dice "Enviando…" (RN5 de v4).
- **Errores de "Email nuevo"**, en la línea de su campo (RN6 de v4). Sigue las reglas de RN1 de v2:
  - Vacío: "Ingresá tu email.".
  - Sin formato de email: "El email no es válido.".
  - El mismo email de la cuenta, también con mayúsculas o espacios: "Ese ya es tu email." (CL1).
  - El email de otra cuenta confirmada: "Ya existe una cuenta con ese email.". Una cuenta sin confirmar no ocupa su email (CL12).
- **Errores de "Contraseña actual"**, en la línea de su campo:
  - Vacía: "Ingresá tu contraseña.".
  - Incorrecta: "La contraseña es incorrecta." (aclaración del 2026-12-05). No se envía nada.
- **El orden de los errores:**
  - "Email nuevo" se compara con las otras cuentas solo si la contraseña actual es correcta.
  - Con la contraseña incorrecta, la ventana no dice nada de si ese email tiene una cuenta.
  - Los errores que no necesitan a Guantera (vacío, formato y "Ese ya es tu email.") aparecen sin enviar nada.
- **Intentos fallidos:**
  - Una contraseña actual incorrecta suma al contador de RN3 de v2, que cuenta juntos los intentos del inicio de sesión y de las tres ventanas de "Mi perfil".
  - Después de 5 intentos fallidos seguidos, desde el sexto aparece "Demasiados intentos. Probá de nuevo en 15 minutos." al lado de los botones, aunque la contraseña sea correcta, como en "Eliminar tu cuenta" (CL11).
  - Una contraseña actual correcta vuelve el contador a 0, como un inicio de sesión correcto.
- **Límite de emails:**
  - "Confirmá tu nuevo email de Guantera" es un tercer tipo de RN12 de v2: como máximo 1 por minuto y 5 en los últimos 60 minutos a un mismo email nuevo (aclaración del 2026-12-05).
  - Si se pasa el límite, aparece "Esperá unos minutos para pedir otro enlace." al lado de los botones y no se manda nada. El cambio pendiente anterior, si lo hay, sigue igual (CL17).
- **Sin conexión**, aparece "No se pudo guardar. Revisá tu conexión e intentá de nuevo." al lado de los botones, y lo escrito no se borra (CL8).
- **Si el email no se puede mandar**, por ejemplo porque el servicio de envío de emails está caído, aparece el mismo mensaje, como al crear la cuenta en v2, y lo escrito no se borra. Además, no queda ningún cambio pendiente: si había uno anterior, su enlace deja de servir y su aviso desaparece en ese momento. El intento no cuenta para el límite de emails (CL30, aclaración del 2026-12-05).
- **Al enviar:**
  - Llega al email nuevo un email con el asunto "Confirmá tu nuevo email de Guantera" y un enlace (Textos de la interfaz).
  - La cuenta sigue con el email actual hasta que se abre el enlace: el inicio de sesión, la recuperación y todo lo demás usan el email actual.
  - La ventana se cierra y el foco vuelve a "Cambiar email". La tarjeta "Email" de "Mi perfil" muestra "Te enviamos un enlace a nuevo@mail.com para confirmar el cambio.", y el lector de pantalla lo anuncia. No hay aviso.
  - El cambio pendiente queda guardado en la cuenta. Su aviso se ve también al actualizar la pantalla y en los otros dispositivos, hasta que el cambio se confirma, vence, se reemplaza o se anula.
- **El enlace:**
  - Sirve una sola vez y vence a las 24 horas, igual que el de confirmación de v2. Ejemplo: si se pidió el 05/12/2026 a las 10:00, funciona hasta el 06/12/2026 a las 10:00, y a las 10:01 muestra "Este enlace ya no sirve" (RN6).
  - Si se pide otro cambio, el enlace anterior deja de servir y el aviso muestra el último email pedido (CL2).
  - Deja de servir si se crea una contraseña nueva, desde "Mi perfil" o con el enlace de recuperación, si se elimina la cuenta y si el email de un pedido nuevo no se pudo mandar (CL5, CL6, CL13, CL30).
  - Funciona en cualquier dispositivo, con sesión o sin ella. No abre la sesión.
- **Al abrir el enlace, si todavía sirve:**
  - El email de la cuenta cambia.
  - Las sesiones abiertas siguen abiertas, en todos los dispositivos.
  - Los vehículos y los services no cambian.
  - El enlace de recuperación pendiente, que se mandó al email anterior, deja de servir (CL14).
  - Si el email nuevo era el de una cuenta sin confirmar, esa cuenta se borra con sus enlaces (CL12).
  - El email anterior queda libre: con él se puede crear una cuenta nueva, que hay que confirmar y que empieza vacía (RN10 de v2).
  - Se ve una tarjeta como las de FR-006 de v4, con "Guantera", el lema, el título "Email actualizado", el texto "Desde ahora entrás con nuevo@mail.com." y el botón "Continuar" (principal).
  - "Continuar" lleva a "Mi perfil" si el dispositivo tiene una sesión abierta, y a "Iniciá sesión" si no (CL3, CL15). En "Mi perfil" y en el menú se ve el email nuevo.
- **Mientras espera la respuesta del enlace**, la tarjeta muestra "Guantera", el lema y un bloque gris (FR-015 de v4). Sin conexión, muestra "No se pudo cargar." con "Revisá tu conexión." y "Reintentar", como las pantallas de los otros enlaces.
- **Ejemplo:**
  - Ana entra con ana@mail.com y pide cambiarlo a ana.perez@mail.com.
  - Hasta abrir el enlace, sigue entrando con ana@mail.com.
  - Después de abrirlo, entra con ana.perez@mail.com. ana@mail.com queda libre para otra cuenta, y sus vehículos y services no cambian.

#### RN5. Cambiar la contraseña

- **La ventana "Cambiar contraseña" tiene:**
  - El campo "Contraseña actual", sin pista y con "Mostrar".
  - El campo "Contraseña nueva", con "Mostrar" y la pista "Entre 8 y 64 caracteres.".
  - Los botones "Cancelar" y "Guardar" (principal). Mientras se guarda, "Guardar" dice "Guardando…" (RN5 de v4).
- **La contraseña nueva** sigue las reglas de RN2 de v2, con sus mensajes ("Ingresá tu contraseña.", "La contraseña tiene que tener al menos 8 caracteres." y "La contraseña puede tener hasta 64 caracteres.").
- **Tiene que ser distinta de la actual.** Si es igual a lo escrito en "Contraseña actual", aparece "La contraseña nueva tiene que ser distinta de la actual." en la línea de "Contraseña nueva", también si además es corta o larga: se compara antes que las reglas de RN2 de v2. No se envía nada, así que no suma un intento ni dice si la contraseña actual es correcta (CL18).
- **La contraseña actual:**
  - Vacía: "Ingresá tu contraseña.".
  - Incorrecta: "La contraseña es incorrecta." (aclaración del 2026-12-05), y suma al mismo contador de RN4. Con la cuenta bloqueada aparece el mensaje de bloqueo al lado de los botones (CL11).
  - Correcta: el contador vuelve a 0.
- **Sin conexión**, aparece "No se pudo guardar. Revisá tu conexión e intentá de nuevo." al lado de los botones, y lo escrito no se borra (CL8).
- **Al guardar:**
  - La ventana se cierra, el foco vuelve a "Cambiar contraseña" y aparece el aviso "Contraseña actualizada.".
  - Se cierra la sesión en todos los otros dispositivos. En el que se usó, la sesión sigue abierta. En los otros, la próxima acción lleva a "Iniciá sesión" con "Tu sesión se cerró. Iniciá sesión de nuevo." (RN5 de v2).
  - La contraseña anterior deja de funcionar.
  - Dejan de servir los enlaces pendientes: el de recuperación de la contraseña y el de cambio de email. Si había un cambio de email pendiente, su aviso desaparece de "Mi perfil".
  - No se manda ningún email.
- **Lo mismo vale para la recuperación:** crear una contraseña nueva con el enlace de recuperación (RN4 de v2) también anula el cambio de email pendiente (CL13).
- **Ejemplo:** Ana cambia "auto1234" por "moto5678" desde la computadora. Sigue adentro en la computadora, el celular pierde la sesión, y desde ese momento entra con "moto5678".

#### RN6. Enlace de cambio de email que no sirve

- Si el enlace venció, ya se usó, fue reemplazado o se anuló (RN4), o si no es un enlace de Guantera, se ve el formato de FR-007 de v4:
  - Título: "Este enlace ya no sirve".
  - Texto: "Venció o ya se usó. Pedí el cambio de nuevo desde Mi perfil.".
  - Botón: "Continuar" (principal), que lleva al mismo lugar que en RN4.
- Si mientras tanto otra cuenta confirmada empezó a usar ese email, se ve:
  - Título: "No se pudo cambiar el email".
  - Texto: "Ese email ya lo usa otra cuenta.".
  - Botón: "Continuar" (principal), que lleva al mismo lugar que en RN4.
  - El cambio pendiente se anula: su aviso desaparece de "Mi perfil" y el enlace deja de servir.
- Si la cuenta se eliminó, el enlace no sirve: se ve "Este enlace ya no sirve" (CL6).

#### RN7. Cambios desde dos dispositivos a la vez

- Si dos cuentas piden cambiar al mismo email nuevo, se lo queda la primera que abre su enlace. La otra ve "No se pudo cambiar el email" (RN6).
- Si se cambia la contraseña en un dispositivo, en los otros la próxima acción lleva a "Iniciá sesión", como en CL9 de v2.
- Si se cambia la contraseña en dos dispositivos casi a la vez, queda la del primero que guarda, y el otro va a "Iniciá sesión" (CL28).
- Si se cambia el email, los otros dispositivos siguen con la sesión abierta. Ven el email nuevo al actualizar la pantalla o al entrar a "Mi perfil".
- Tocar dos veces seguidas "Enviar enlace" o "Guardar" hace el cambio una sola vez, y en el caso del email llega un solo email (CL11 de v4).

#### RN8. Rendimiento

- "Mi perfil" aparece en menos de 1 segundo.
- Enviar el cambio de email y guardar la contraseña nueva tardan menos de 1 segundo, como iniciar sesión en RN8 de v2.
- Estos tiempos se cumplen también con los 1.000 dueños simultáneos de RN8 de v2. El perfil de la prueba está en Assumptions.
- El menú de la cuenta se abre al instante, porque no pide nada (CA26).
- Cómo se mide, igual que en RN8 de v2:
  - **Con 1.000 dueños** (CA27): la prueba mide cuánto tarda Guantera en responder cada acción, sin contar la red ni el celular del dueño. El 95 % de las veces, cada acción tiene que cumplir su tiempo, y ninguna puede terminar en error.
  - **En el celular**: en el celular de referencia de v1, con datos móviles 4G y Guantera ya abierta antes en ese celular. "Mi perfil" se mide desde que se elige en el menú hasta que se ve. Enviar el cambio y guardar la contraseña se miden desde que se toca el botón hasta que la ventana se cierra.

#### RN9. Disposición de "Mi perfil"

- Ocupa la columna de contenido de RN3 de v4, con las distancias de RN4 de v4 entre el título, los bloques y las tarjetas.
- **La foto y el email:**
  - La foto de 96 px va a la izquierda, y el email, en texto principal de 16 px, a 16 px de ella y centrado a lo alto con la foto.
  - Si el email no entra en un renglón al lado de la foto, por ejemplo con la letra agrandada, pasa debajo de ella, a 16 px.
  - Si tampoco entra ahí, se parte donde haga falta, porque es un texto que escribió el dueño (CL22).
- **Las tarjetas "Email" y "Contraseña"** siguen RN7 de v4:
  - Cada una empieza con su título, con el tamaño de los títulos de las ventanas (RN2 de v4).
  - En la tarjeta "Email", 8 px debajo del título, va el email actual. Debajo, a 8 px, el aviso del cambio pendiente, en texto secundario de 14 px.
  - El botón de cada tarjeta va 16 px debajo de lo anterior. Es secundario (RN5 de v4), blanco con borde gris, como "Descargar libreta": a todo el ancho de la tarjeta en el celular, y con el ancho de su texto desde la tablet (aclaración del 2026-12-05).
- **Al final**, separado por una línea, va "Eliminar cuenta" como botón de peligro en texto (RN5 de v4), con las distancias de la línea del final de RN4 de v4.
- Es la única pantalla con sesión sin botón principal: las acciones están en sus ventanas.

### Textos de la interfaz

Siguen vigentes todos los textos de v1 a v5, salvo los que esta tabla agrega o reemplaza.

| Situación | Texto |
| --- | --- |
| Encabezado | Guantera — botón de la cuenta (foto y flecha). Reemplaza el email y "Cerrar sesión" |
| Botón de la cuenta (lector de pantalla) | Menú de la cuenta, y si está abierto o cerrado |
| Menú de la cuenta | [email] — Mi perfil — Cerrar sesión |
| Pantalla Mi perfil | ← Mis vehículos — Título: Mi perfil — [email] — Tarjeta: Email, [email], el aviso del cambio pendiente si lo hay, botón Cambiar email — Tarjeta: Contraseña, botón Cambiar contraseña — Al final: Eliminar cuenta |
| Cambio de email pendiente | Te enviamos un enlace a [email nuevo] para confirmar el cambio. |
| Ventana Cambiar email | Título: Cambiar email — Campos: Email nuevo, Contraseña actual — Botones: Enviar enlace, Cancelar |
| Ventana Cambiar contraseña | Título: Cambiar contraseña — Campos: Contraseña actual, Contraseña nueva (pista: Entre 8 y 64 caracteres.) — Botones: Guardar, Cancelar |
| El email nuevo es el de la cuenta | Ese ya es tu email. |
| El email nuevo es de otra cuenta | Ya existe una cuenta con ese email. (el mismo de v2) |
| Contraseña actual incorrecta | La contraseña es incorrecta. (el mismo de "Eliminar tu cuenta") |
| Contraseña nueva igual a la actual | La contraseña nueva tiene que ser distinta de la actual. |
| Email vacío o mal escrito, contraseña vacía, corta o larga | Los de v2: Ingresá tu email. — El email no es válido. — Ingresá tu contraseña. — La contraseña tiene que tener al menos 8 caracteres. — La contraseña puede tener hasta 64 caracteres. |
| Bloqueo por intentos fallidos | Demasiados intentos. Probá de nuevo en 15 minutos. (el mismo de v2) |
| Límite de emails superado | Esperá unos minutos para pedir otro enlace. (el mismo de v2) |
| Sin conexión al enviar o guardar, o el email de cambio no se pudo mandar | No se pudo guardar. Revisá tu conexión e intentá de nuevo. (el mismo de v2) |
| Esperas en los botones | Enviar enlace: Enviando… — Guardar: Guardando… (los de RN5 de v4) |
| Aviso | Contraseña actualizada. |
| Enlace de cambio de email que funcionó | Título: Email actualizado — Texto: Desde ahora entrás con [email nuevo]. — Botón: Continuar |
| Enlace de cambio de email que ya no sirve | Título: Este enlace ya no sirve — Texto: Venció o ya se usó. Pedí el cambio de nuevo desde Mi perfil. — Botón: Continuar |
| Email nuevo que ya usa otra cuenta, al abrir el enlace | Título: No se pudo cambiar el email — Texto: Ese email ya lo usa otra cuenta. — Botón: Continuar |
| Email de cambio de email | Remitente: Guantera — Asunto: Confirmá tu nuevo email de Guantera — Texto: Hola. Tocá este enlace para confirmar tu nuevo email de Guantera: [enlace] El enlace sirve una sola vez y vence en 24 horas. Si no pediste este cambio, ignorá este email. |

Como en los emails de v2, `[enlace]` va solo en su renglón, con un renglón vacío antes y otro después, y sin ningún signo pegado.

### Key Entities

- **Vehículo, service, libreta, copia de seguridad**: los mismos de v5.
- **Cuenta**: la misma de v2. Su email ahora se puede cambiar (RN4). Suma, como máximo, un cambio de email pendiente.
- **Cambio de email pendiente**: el email nuevo que se pidió y su enlace.
  - Hay uno por cuenta como máximo: pedir otro lo reemplaza.
  - Termina cuando se confirma (el email nuevo pasa a ser el de la cuenta) o cuando vence a las 24 horas.
  - También termina cuando se anula: con una contraseña nueva, con otra cuenta que se quedó con ese email (RN6), al eliminar la cuenta o cuando no se pudo mandar el email de un pedido nuevo (CL30).
  - El email nuevo pedido se guarda solo mientras el cambio está pendiente. Al terminar se borra, y si vence, a más tardar en la hora siguiente.
- **Enlace de cambio de email**: lo recibe el email nuevo. Sirve una vez, vence a las 24 horas y no abre la sesión. Solo funciona el último (RN4).
- **Enlaces de confirmación y de recuperación**: los mismos de v2. El de recuperación también deja de servir al confirmar un cambio de email y al cambiar la contraseña desde "Mi perfil".
- **Sesión**: la misma de v2. Cambiar la contraseña cierra todas las demás sesiones de la cuenta (RN5).
- **Entrada del registro de actividad**: la misma de v2, con tres eventos más (FR-015). Las de "cambio de email pedido" y "email cambiado" tienen dos emails (el de la cuenta y el pedido, o el anterior y el nuevo) y la dirección IP. Las demás, como en v2, tienen como máximo un email y la dirección IP. Todas se borran a los 30 días.
- **Foto genérica**: no es un dato. Es la misma para todas las cuentas y no se guarda en ninguna (RN1).

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: En el celular de referencia con datos móviles 4G, "Mi perfil" aparece en menos de 1 segundo desde que se elige en el menú. Enviar el cambio de email y guardar la contraseña nueva también tardan menos de 1 segundo, y el menú se abre al instante, sin tarjetas grises. _(RN8, CA26)_
- **SC-002**: La prueba de 1.000 dueños simultáneos, con el perfil de Assumptions, informa tres cosas: para cada acción de RN8 de v2, de RN4 de v3, de RN8 de v5 y de RN8 de esta spec, el 95 % de las veces se cumplió su tiempo; ninguna acción terminó en error; y ningún dueño recibió datos de otra cuenta. _(CA27)_
- **SC-003**: Desde el celular de referencia y con la sesión abierta, el dueño cambia la contraseña en menos de 1 minuto, desde que abre Guantera hasta que ve "Contraseña actualizada.". _(HU3)_
- **SC-004**: El email "Confirmá tu nuevo email de Guantera" llega en menos de 5 minutos a la bandeja de entrada de una cuenta de Gmail y de una de Outlook, no al correo no deseado, como SC-002 de v2. _(HU2, RN4)_
- **SC-005**: Después de cambiar el email, la cuenta tiene los mismos vehículos con la misma cantidad de services que antes, se entra solo con el email nuevo, y con el anterior se puede crear una cuenta nueva y vacía. _(CA15, RN4)_
- **SC-006**: Después de cambiar la contraseña en un dispositivo, en todos los otros la próxima acción lleva a "Iniciá sesión". La contraseña anterior, el enlace de recuperación y el enlace de cambio de email pedidos antes dejan de funcionar. _(CA20, CA24, RN5)_
- **SC-007**: Solo con el teclado en una computadora, y solo con TalkBack o VoiceOver en un celular, se abre y se cierra el menú, se cierra la sesión, se llega a "Mi perfil" y se usan sus tres ventanas. El lector de pantalla anuncia "Menú de la cuenta" y si el menú está abierto o cerrado. _(CA5, CA6, FR-017)_
- **SC-008**: A 320 px de ancho, también con la letra al 200 %, el encabezado, el menú, "Mi perfil", sus ventanas y las pantallas del enlace no se desplazan de costado ni tapan nada, y el botón de la cuenta y las opciones del menú tienen al menos 44 px de alto. _(CL9, CL21, CL22)_
- **SC-009**: Un verificador de contraste sobre el botón, el menú y "Mi perfil" encuentra solo colores de RN1 de v4 (más la sombra del menú). Todo el texto da al menos 4,5 a 1, y la flecha, la silueta y el círculo, al menos 3 a 1. _(RN1, RN2, RN3)_
- **SC-010**: Al revisar el registro de actividad después de cambiar el email y la contraseña, aparecen los tres eventos nuevos, y "email cambiado" tiene el email anterior y el nuevo. Ninguna entrada tiene una contraseña ni un enlace, y ninguna tiene más de 30 días. _(FR-015, SC-011 de v2)_
- **SC-011**: Los criterios CA1–CA28 de esta spec y los de v1 a v5 que siguen vigentes se cumplen al usar la aplicación como lo haría el dueño, desde un celular y desde una computadora.

## Assumptions

- Siguen valiendo los supuestos de v1 a v5:
  - los navegadores;
  - el celular de referencia, con datos móviles 4G;
  - la conexión a internet, necesaria para usar Guantera;
  - quien recibe la libreta;
  - el servicio de envío de emails;
  - el sistema visual de v4, con los cambios de v5.
- **Datos** (principio 5 de la constitución):
  - v6 no pide ningún dato personal nuevo. Solo guarda el email nuevo mientras el cambio está pendiente, y tres eventos más en el registro de actividad.
  - El email anterior desaparece de las copias de seguridad en 30 días como máximo, como los datos de una cuenta eliminada (RN11 de v2).
  - Las entradas del registro que lo tengan se borran a los 30 días (RN13 de v2). Hasta entonces, "email cambiado" une el email anterior con el nuevo, así el administrador puede rastrear un robo de cuenta (aclaración del 2026-12-05).
  - La cuenta guarda solo su email actual. No guarda el email con el que se creó ni los anteriores, porque los emails se reciclan y pueden pasar a otra persona (aclaración del 2026-12-05).
- **Direcciones**: "Mi perfil" es `#/perfil`, y sus ventanas son `#/perfil/email`, `#/perfil/contrasena` y `#/perfil/eliminar-cuenta`. La dirección `#/eliminar-cuenta` de v4 deja de existir y lleva a "Mis vehículos", como cualquier dirección desconocida (CL24).
- **El enlace del email nuevo no abre la sesión.** Al contrario del de confirmación de v2, el cambio no necesita entrar a Guantera, y abrir una sesión con un enlace que llegó a otro email no agrega nada. Si el dispositivo tiene la sesión de otra cuenta, "Continuar" lleva al "Mi perfil" de esa sesión (CL15).
- **Contador de intentos** (RN3 de v2): es el mismo para el inicio de sesión y para las tres ventanas de "Mi perfil".
  - Una contraseña actual correcta lo vuelve a 0.
  - Con la cuenta bloqueada, las ventanas muestran el mensaje de bloqueo.
  - "Tiene que ser distinta de la actual" se compara con lo escrito, sin enviar nada, así que no suma un intento.
- **Tamaños**: el botón de la cuenta y las opciones del menú miden 48 px de alto con pantalla táctil y 44 con mouse, como los demás controles, en lugar de los 44 px fijos de la descripción. El menú mide 240 px, pero nunca más que la pantalla menos sus márgenes, también con la letra al 200 %.
- **Atrás con el menú abierto**: abrir el menú agrega un paso al historial, como las confirmaciones de v4, y cerrarlo de cualquier forma lo quita (RN3, CA4).
- **Sin avisos por email**:
  - Cambiar la contraseña no manda ningún email.
  - Cambiar el email no avisa al email anterior (Fuera de alcance).
  - **Riesgo aceptado por el dueño**: alguien que sepa la contraseña puede cambiar el email por uno suyo y quedarse con la cuenta, sin que el dueño se entere por email. Es el caso de "Sospechás que alguien vio tu contraseña". Para evitarlo, el dueño tiene que cambiar la contraseña antes de que lo haga el otro. Cambiar la contraseña anula cualquier cambio de email pendiente (RN5).
- **La foto genérica** es un dibujo propio de Guantera (RN1), no un ícono de la colección de íconos de v4.
- **Prueba de 1.000 dueños** (RN8, CA27, SC-002): sigue el perfil de v5 con un cambio. En cada vuelta, cada dueño simulado también:
  - abre "Mi perfil";
  - pide un cambio de email a un buzón de prueba propio, distinto del de los otros dueños, sin abrir el enlace;
  - cambia la contraseña, alternando entre dos. La vuelta siguiente inicia sesión con la contraseña nueva.

  Los emails van a un servidor de correo de prueba, no a casillas reales. Con unos 30 segundos entre una acción y la siguiente, ningún dueño llega al límite de emails de RN4.
- **Pendientes de v5**: pasan a esta versión, y las tareas de esta versión los incluyen. Las verificaciones se hacen sobre v6. Son:
  - las verificaciones manuales T079–T118 y T136 de [tasks.md de v5](../005-listas-paginadas/tasks.md), que incluyen las de v4, v3 y v2;
  - la comprobación de los 48 px de alto con pantalla táctil y de la letra al 200 % en el celular real;
  - el subrayado de "Editar" al cerrar su ventana en el celular;
  - T069 (la herramienta que detecta pedidos repetidos todavía no ve las rutas de la API).

### Fuera de alcance

- Cambiar la foto de perfil, subir una propia o mostrar iniciales.
- Pedir nombre, apellido, teléfono u otros datos personales.
- Avisar al email anterior cuando se cambia el email, con o sin un enlace para deshacer el cambio (ver el riesgo en Assumptions).
- Guardar en la cuenta el email con el que se creó o los emails anteriores. Solo el registro de actividad los une, durante 30 días (aclaración del 2026-12-05).
- Cancelar un cambio de email pendiente: vence solo, o se anula al cambiar la contraseña.
- Ver o cerrar una por una las sesiones de otros dispositivos.
- Verificación en dos pasos.
- Preferencias: idioma, tema o notificaciones.
- Otras opciones en el menú de la cuenta además de "Mi perfil" y "Cerrar sesión".
- Todo lo que ya estaba fuera de alcance en v1 a v5, salvo cambiar el email y cambiar la contraseña sin la recuperación por email. Son:
  - **Cuenta y acceso**:
    - pagos y planes;
    - usar Guantera sin conexión o sin cuenta;
    - iniciar sesión con Google, Facebook u otros servicios;
    - verificación en dos pasos;
    - ver o cerrar las sesiones de otros dispositivos (salvo al crear o cambiar la contraseña, o al eliminar la cuenta);
    - pedir otros datos personales;
    - pasar a la cuenta los datos de v1;
    - transferir el historial de una patente a otra cuenta;
    - ver los cambios de otro dispositivo sin actualizar la pantalla;
    - una página de privacidad o de términos;
    - avisos por email de inicios de sesión o de cambios de contraseña.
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
    - logo, ilustraciones o fotos, salvo la silueta de la foto genérica;
    - elementos 3D, parallax, sonidos o animaciones decorativas;
    - otros idiomas o monedas.
