# Mapa de specs

Qué specs hay, qué aporta cada una, en qué estado está y qué cambió de las anteriores. Se actualiza en cada `/speckit-plan` y cada vez que una spec cambia de estado (ver `CLAUDE.md`).

## Specs

| #   | Nombre                                                  | Qué aporta                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Estado                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Rama                                                                                                     |
| --- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| 001 | Guantera v1 — Libreta de services                       | Registrar la patente; cargar, editar y eliminar services (fecha, kilometraje, qué se hizo y costo opcional); verlos ordenados; corregir la patente o eliminar el vehículo; descargar la libreta PDF A5 (portada + una hoja por service). SPA sin backend, con los datos en `localStorage`.                                                                                                                                                                                                                                                                                                                                                                          | Cerrada el 2026-11-28 y mergeada en `main` (PR #1). **Modificada por 002** (ver 001 -> 002): sigue vigente salvo la persistencia, el aviso de privacidad y la regla de red. Sus verificaciones manuales pendientes pasaron a 002. **La modifica 003**, cerrada (ver 001 -> 003): de un vehículo a hasta 20 por cuenta. **La modifica 004**, cerrada (ver 001 -> 004): búsqueda y filtro, fecha de hoy al cargar y estilo de la libreta. **La modifica 009**, creada el 2026-12-09 (ver 001 -> 009): la portada de la libreta suma el kilometraje actual con su fecha. **La modifica 011**, creada el 2026-12-13 (ver 001 -> 011): cada costo tiene su moneda (ARS o USD), los formatos de v1 valen para el español y la libreta se descarga en el idioma que se está usando. | `001-libreta-services`                                                                                   |
| 002 | Guantera v2 — Cuentas y datos en todos los dispositivos | Cuentas con email y contraseña, confirmación por email, inicio y cierre de sesión, recuperación de la contraseña y eliminación de la cuenta. El vehículo y los services quedan en la cuenta y se ven desde cualquier dispositivo, con reglas para cambios desde dos a la vez. Suma copias diarias, registro de actividad, límite de emails y la prueba de 1.000 dueños. El repo pasa a `client/` + `server/` (Fastify + PostgreSQL).                                                                                                                                                                                                                                | Cerrada el 2026-11-29, reabierta ese día para la Fase 11 de bugs (T178–T180) y cerrada otra vez. Todo mergeado en `main` (PR #2, #3 y #4). **Modifica 001** (ver 001 -> 002). **La modifica 003**, cerrada (ver 002 -> 003). Sus verificaciones pendientes pasaron a 003 (T159, T167–T177 y las comprobaciones de T178 y T179), y de ahí a 004, con las de 003. **La modifica 004**, cerrada (ver 002 -> 004): encabezado, pantallas sin sesión, enlaces que ya no sirven y esperas. **La modifica 005**, cerrada el 2026-12-02 (ver 002 -> 005): el Email de las pantallas sin sesión pasa a ser un campo de texto con el teclado de email. **La modifica 006**, creada el 2026-12-05 (ver 002 -> 006): el email y la contraseña se cambian desde "Mi perfil", las ventanas nuevas suman al contador de intentos, los enlaces de recuperación y de cambio de email se anulan entre sí, el límite de emails suma un tercer tipo y el registro de actividad, tres eventos. **La modifica 008**, creada el 2026-12-07 (ver 002 -> 008): las pantallas sin sesión y los enlaces de los emails pasan a direcciones en inglés (`#/login`, `#/reset-password/…`), y las viejas siguen llevando a las nuevas. **La modifica 009**, creada el 2026-12-09 (ver 002 -> 009): la prueba de 1.000 dueños suma actualizar el kilometraje, y las reglas de dos dispositivos lo incluyen. **La modifica 011**, creada el 2026-12-13 (ver 002 -> 011): la cuenta suma su idioma, y los emails van en ese idioma. | `002-cuentas-sincronizacion`, `002-cuentas-sincronizacion-bugfixes`, `002-cuentas-sincronizacion-cierre` |
| 003 | Guantera v3 — Varios vehículos en la misma cuenta       | Hasta 20 vehículos por cuenta, cada uno con sus services y su libreta. Al entrar se ve "Mis vehículos", con la patente y la cantidad de services de cada uno. Se agrega un vehículo, se abre su pantalla, que tiene su propia dirección, y se vuelve a la lista en un toque. La patente no se repite dentro de la cuenta. Suma reglas para agregar y eliminar vehículos desde dos dispositivos a la vez, y la prueba de 1.000 dueños pasa a incluir cuentas con 20 vehículos de 100 services.                                                                                                                                                                       | Cerrada el 2026-11-29 y mergeada en `main` (PR #6). T001–T076 y T090 hechas, y lo que se puede probar en Chrome de escritorio, verificado por un agente (cierre de la Fase 9 de su `tasks.md`). Pasan a 004 las verificaciones manuales T077–T089 (incluyen las pendientes de 002), T069 (`nplus1` no ve las rutas de `/api`) y el bug de T076: Volver a Mis vehículos necesita dos toques después de "Este service fue eliminado desde otro dispositivo.". **Modifica 001 y 002** (ver 001 -> 003 y 002 -> 003). **La modifica 004**, cerrada (ver 003 -> 004): tarjetas de vehículo con el último service, ventanas en lugar de pantallas y "← Mis vehículos". **La modifica 005**, cerrada el 2026-12-02 (ver 003 -> 005): "Mis vehículos" de a 12 por página. **La modifica 008**, creada el 2026-12-07 (ver 003 -> 008): "Mis vehículos" pasa a `#/vehicles` y cada vehículo, a `#/vehicles/{vehículo}`; las direcciones viejas siguen llevando a las nuevas. **La modifica 009**, creada el 2026-12-09 (ver 003 -> 009): cada vehículo suma un kilometraje actual con su fecha, que se mantiene al corregir la patente, y actualizarlo se suma a las acciones de RN5 de v3. | `003-varios-vehiculos`, `003-varios-vehiculos-cierre` |
| 004 | Guantera v4 — Diseño, búsqueda y último service         | Estilo visual propio en toda la app: los colores de la patente Mercosur (azul patente, con el encabezado como franja azul), tipografías Inter y Barlow Semi Condensed (esta, solo para "Guantera" y la chapa), cinco tipos de botón (los de eliminar, en rojo), campos con pista fija, tarjetas, ventanas, avisos breves y tarjetas grises mientras carga. Encabezado con "Guantera" y Cerrar sesión, y pantallas para celular, tablet y computadora. Suma la búsqueda en "Qué se hizo" y el filtro por año en los services, y el último service de cada vehículo en "Mis vehículos" y en su pantalla. La libreta cambia de tipografías y colores, no de contenido. | Creada y planificada el 2026-11-30. Implementada el 2026-12-01, cerrada ese día, reabierta ese mismo día para una auditoría de espaciados, tipografía y botones (`auditoria-ui.md`), aplicada en la Fase 17, y cerrada otra vez; después de T144–T148, el dueño la dio por terminada. El commit lo hace el dueño. T001–T089, T117 y T118–T148 hechas (T144 a T148, detalles que encontró el dueño: la alineación de la ventana del service, la flecha del filtro por año y el subrayado de "← Mis vehículos" y de "Cerrar sesión", que pasa a verse solo al pasar el mouse). Por aclaraciones del dueño, la Fase 12 cambia Newsreader por Inter en los títulos y Barlow Semi Condensed en "Guantera" y la chapa, la Fase 13 cambia el papel y el verde inglés por la paleta de la patente Mercosur y las Fases 14 y 15 achican los espacios de los formularios. En el cierre (Fase 16), un agente verificó en Chrome de escritorio lo que se puede probar ahí y corrigió un bug: la ventana de un service conservaba los datos de otro al cambiar la dirección (T137). Pasan a la próxima spec las verificaciones manuales T090–T116 (incluyen T077–T089 de 003 y las pendientes de 002), T069 (`nplus1` no ve las rutas de `/api`), la comprobación de los 48 px con pantalla táctil en el celular real y la decisión sobre `autocomplete="username"` en los campos de email (lista en el cierre final de su `tasks.md`). Corrige el bug de los dos toques de 003 con su FR-018. **Modifica 001, 002 y 003** (ver 001 -> 004, 002 -> 004 y 003 -> 004). **La modifica 005**, cerrada el 2026-12-02 (ver 004 -> 005): los services de a 10 por página, la búsqueda y el filtro en todas las páginas, las tarjetas grises al cambiar de página, la letra al 200 % en el celular y el subrayado de "Editar" y "Corregir patente". Lo que pasaba a la próxima spec pasa a 005. **La modifica 006**, creada el 2026-12-05 (ver 004 -> 006): el encabezado cambia el email y "Cerrar sesión" por el botón de la cuenta, "Eliminar cuenta" pasa a "Mi perfil", se suman dos ventanas y el aviso "Contraseña actualizada.", y el menú es lo único con sombra. **La modifica 007**, creada el 2026-12-07 (ver 004 -> 007): los íconos pasan a ser todos de Lucide y se suman en las acciones, los campos, los avisos, los mensajes en rojo, las confirmaciones y las pantallas de los enlaces; "Editar", "Eliminar", "Mostrar" y "Ocultar" pasan a ser botones con solo un ícono, y las ventanas suman la X. Desde el plan de 007, mientras se guarda, "Agregar vehículo", "Corregir patente", "Agregar service" y "Editar service" ya no se cierran con "Cancelar" ni con Escape. **La modifica 008**, creada el 2026-12-07 (ver 004 -> 008): las ventanas pasan a direcciones en inglés, y todas las medidas, cortes de pantalla incluidos, quedan en rem, sin cambiar cómo se ve nada. **La modifica 009**, creada el 2026-12-09 (ver 004 -> 009): la pantalla del vehículo suma la tarjeta del kilometraje actual, la tarjeta de vehículo suma el kilometraje, y se suman la ventana "Actualizar kilometraje" y el aviso "Kilometraje actualizado.". **La modifica 010**, creada el 2026-12-12 (ver 004 -> 010): la pantalla del vehículo junta sus acciones en una barra entre los datos y la búsqueda, "Corregir patente" y "Eliminar vehículo" pasan a un menú "Más acciones" y ya no hay línea al final, y en el celular "Descargar libreta" dice "Libreta" y "Preparando…". **La modifica 011**, creada el 2026-12-13 (ver 004 -> 011): el selector de moneda reemplaza el "$" fijo del costo, la fecha se ve en el formato del idioma de Guantera y las pantallas sin sesión suman el botón para cambiar de idioma. | `004-diseno-busqueda` |
| 005 | Guantera v5 — Listas paginadas                          | "Mis vehículos" y la lista de services de cada vehículo se ven de a páginas (12 vehículos y 10 services), con un mismo paginador: "Anterior", "Página X de Y" y "Siguiente". Cada página se pide al mostrarla, también en "Mis vehículos". La búsqueda y el filtro por año siguen buscando en todos los services del vehículo y muestran los resultados de a páginas. Suma reglas para la página que se ve al entrar, al actualizar y después de agregar, editar o eliminar, para los cambios desde otro dispositivo y para la espera, y los tiempos con 1.000 services por vehículo. La libreta no cambia.                                                         | Creada el 2026-12-01 con `/speckit-specify`, después de cuatro aclaraciones del dueño: al agregar un vehículo se sigue abriendo su pantalla, el paginador va en dos filas en el celular, Atrás sale de la pantalla y "Mis vehículos" pide cada página. Recibe de 004 las verificaciones manuales T090–T116 (con las de 003 y 002), la comprobación de los 48 px con pantalla táctil en el celular real, T069 y la decisión sobre `autocomplete="username"`. Planificada el mismo día con `/speckit-plan`: el dueño decidió que el Email pase a ser un campo de texto con el teclado de email (Clarifications), y el plan arma las páginas en el server, con la búsqueda en el cuerpo del pedido para que no quede en ningún registro. Implementada el 2026-12-02 por un agente con `/speckit-implement`, sin commitear (el commit lo hace el dueño): T001–T075, T078 y T119 hechas; T076 (`nplus1`) y T077 (el recorrido en Chrome) quedan sin hacer porque el agente no tenía esas herramientas, y T079–T118 quedan para el dueño. El mismo día, a pedido del dueño después de probarla, el paginador lleva la pantalla arriba de todo, y la página (con el año del vehículo) va en la dirección, así se sigue en ella al actualizar y con un enlace copiado, sin agregar pasos al historial (aclaraciones del 2026-12-02, T120–T136; el primer intento, que la pestaña recordara la página, no funcionó en el navegador). T136 queda para el dueño. Ese día un agente hizo el recorrido en Chrome de escritorio (T077) y corrigió lo que encontró con la letra al 200 % en un celular de 320 px (T137 y T138), y, a pedido del dueño, "Editar" y "Corregir patente" pasan a subrayarse solo al pasar el mouse (T139). Cerrada el 2026-12-02: el dueño la dio por terminada después de T137–T139, sin commitear todavía (el commit lo hace el dueño). T076 se corrió en el cierre: `nplus1` en modo `tests` no capturó las consultas, como en v2, y el N+1 lo siguen controlando ESLint y los tests que cuentan sentencias. Pasan a la próxima spec T079–T118 y T136 (las verificaciones manuales, con las de 004, 003 y 002), los 48 px y la letra al 200 % en el celular real, el subrayado de "Editar" al cerrar su ventana en el celular y T069 (lista en el cierre de su `tasks.md`). Lo pendiente pasa a 006. **Modifica 002, 003 y 004** (ver 002 -> 005, 003 -> 005 y 004 -> 005). **La modifica 006**, creada el 2026-12-05 (ver 005 -> 006): la prueba de 1.000 dueños suma las acciones de la cuenta y, con la letra al 200 %, el que baja a la segunda fila del encabezado es el botón de la cuenta. **La modifica 007**, creada el 2026-12-07 (ver 005 -> 007): en el celular, el paginador pasa a una sola fila, con las flechas solas y "Página X de Y" al centro. **La modifica 008**, creada el 2026-12-07 (ver 005 -> 008): la página y el año de la dirección pasan a `?page=N` y `?year=AAAA`, y los de antes siguen funcionando. | `005-listas-paginadas` |
| 006 | Guantera v6 — Mi perfil | Junta lo de la cuenta en un solo lugar. El encabezado cambia el email y "Cerrar sesión" por un botón con una foto genérica, igual para todas las cuentas, que abre un menú con el email, "Mi perfil" y "Cerrar sesión". "Mi perfil" muestra el email y tiene "Cambiar email", "Cambiar contraseña" y "Eliminar cuenta", que deja "Mis vehículos". El email se cambia con la contraseña actual y un enlace al email nuevo, que vence a las 24 horas. La contraseña se cambia con la actual: cierra las otras sesiones y anula los enlaces pendientes. Suma un tercer tipo de email al límite, tres eventos al registro de actividad y las acciones nuevas a la prueba de 1.000 dueños. | Creada el 2026-12-05 con `/speckit-specify`, después de siete aclaraciones del dueño. Los colores del botón son los de la paleta Mercosur, porque la descripción traía los de papel y verde inglés. Tocar afuera del menú lo cierra y hace lo que se tocó. El email nuevo tiene su propio límite. La recuperación y el cambio de email se anulan entre sí. Las tres ventanas dicen "La contraseña es incorrecta.". El texto del email copia el formato de v2, y la prueba de 1.000 dueños hace las tres acciones nuevas. Recibe de 005 T079–T118 y T136 (con las de 004, 003 y 002), los 48 px y la letra al 200 % en el celular real, el subrayado de "Editar" al cerrar su ventana en el celular y T069. Aclarada el mismo día con `/speckit-clarify`, con cuatro preguntas más: el registro de actividad guarda los dos emails del cambio, si no se puede mandar el email no queda ningún cambio pendiente (como al crear la cuenta), "Cambiar email" y "Cambiar contraseña" son botones secundarios dentro de sus tarjetas y la cuenta no guarda el email con el que se creó. Planificada el mismo día con `/speckit-plan`: el cambio pendiente vive en una tabla propia que se borra con la cuenta; cuatro endpoints nuevos, con cada regla en una sola sentencia (el email nuevo es de la primera cuenta que abre su enlace, y de dos cambios de contraseña a la vez gana el primero); y el menú agrega un paso al historial y, si se toca afuera, lo quita y repite el toque sobre lo que se tocó, así Atrás sigue saliendo de la pantalla con un solo toque. Sin dependencias nuevas. Implementada el 2026-12-06 por un agente con `/speckit-implement`, sin commitear (el commit lo hace el dueño): T001–T068 y T122 hechas. En el recorrido en Chrome de escritorio (T067), el agente encontró y corrigió dos problemas de disposición de "Mi perfil": "← Mis vehículos" se estiraba a todo el ancho, y con la letra al 200 % el título "Contraseña" no se partía y la pantalla se desplazaba de costado. `nplus1` sigue sin capturar las consultas (T066). T069–T121 quedan para el dueño. El mismo día, al probarla, el dueño encontró que al abrir el menú con un clic "Mi perfil" aparecía con fondo gris antes de pasar el mouse: el fondo pasó a mostrarse solo al pasar el mouse o con el foco del teclado (aclaración del 2026-12-06, T123). También, a su pedido, la foto del encabezado pasó de 40 a 32 px, para que el fondo del botón al pasar el mouse no quede pegado a ella (T124). Cerrada el 2026-12-06: a pedido del dueño, un agente repitió en Chrome de escritorio lo de T069–T121 que se puede probar ahí. Encontró y corrigió que el foco quedaba en la página después de "Cerrar sesión" sin conexión y de "Mi perfil" en "Mi perfil" (T125). T078 quedó hecha; lo que falta de T069–T077 y T079–T121 (el celular real, TalkBack y VoiceOver, dos dispositivos reales, producción, k6, Lighthouse, los gestores de contraseñas, las libretas con `pdffonts` y `nplus1`) pasa a la próxima spec, sin commitear todavía (el commit lo hace el dueño). Lo pendiente pasa a 007. **Modifica 002, 004 y 005** (ver 002 -> 006, 004 -> 006 y 005 -> 006). **La modifica 007**, creada el 2026-12-07 (ver 006 -> 007): la foto genérica pasa a ser el ícono de persona de Lucide, el botón de la cuenta deja de ser la única excepción a "ningún botón es solo un ícono" y muestra su nombre en un globo, las opciones del menú llevan ícono, las tres ventanas de "Mi perfil" suman la X y sus pantallas de enlace, un ícono. **La modifica 008**, creada el 2026-12-07 (ver 006 -> 008): "Mi perfil", sus ventanas y el enlace de cambio de email pasan a direcciones en inglés (`#/profile`, `#/verify-email-change/…`). **La modifica 010**, creada el 2026-12-12 (ver 006 -> 010): el menú de la cuenta deja de ser lo único con sombra, porque el menú "Más acciones" de la pantalla del vehículo funciona y se ve igual, y nunca hay dos menús abiertos. **La modifica 011**, creada el 2026-12-13 (ver 006 -> 011): "Mi perfil" suma la tarjeta "Idioma" antes de "Eliminar cuenta". | `006-mi-perfil` |
| 007 | Guantera v7 — Íconos | Íconos de una sola familia, Lucide, de línea y sin emojis, en las acciones, la navegación, los campos, los avisos, los mensajes en rojo, las confirmaciones, los estados y las pantallas de los enlaces. Siempre van con texto, salvo en seis botones: el de la cuenta, el lápiz y el tacho de la tarjeta de service, el ojo de los campos de contraseña, la X que suman todas las ventanas y las flechas del paginador en el celular, que pasa a una sola fila. Cada uno de esos botones se anuncia con su nombre y, con mouse, lo muestra en un globo. La foto genérica pasa a ser el ícono de persona. Los datos, los títulos y los botones que envían o cancelan no llevan íconos, y la libreta no cambia. | Creada el 2026-12-07 con `/speckit-specify`, después de diez aclaraciones del dueño. Los colores son los de la paleta Mercosur, porque la descripción traía los de papel y verde inglés. La foto del encabezado sigue de 32 px, con el ícono de 20. Los botones con solo un ícono miden 48 px con pantalla táctil y 44 con mouse. En el celular, las flechas del paginador siguen siendo botones secundarios. El filtro por año suma el calendario y conserva la flecha que dibuja Guantera. El calendario del campo "Fecha" no abre nada en la computadora. La X va solo en las siete ventanas, y el triángulo, solo en las dos confirmaciones. Todos los mensajes en rojo llevan el ícono de alerta, y "No se pudo cambiar el email" lleva un sobre con una cruz. Aclarada el mismo día con `/speckit-clarify`, con dos preguntas más: el ícono, el título y el texto de las confirmaciones y de las pantallas de los enlaces van centrados, y la X va primera en el orden de Tab, antes de los campos. Recibe de 006 lo que falta de T069–T077 y T079–T121 (con las de 005, 004, 003 y 002), salvo el subrayado de "Editar" en el celular, que deja de existir. Planificada el mismo día con `/speckit-plan`, con una pregunta más: mientras se guarda, la X, "Cancelar" y Escape no hacen nada en las siete ventanas, también en las cuatro de v4, que hasta v6 se cerraban. Solo cambia el client, sin dependencias nuevas ni datos: todo ícono pasa por un componente que fija el trazo de 1,75 px y lo esconde del lector de pantalla; los botones con solo un ícono tienen su nombre en el lector de pantalla y un globo propio, encima de todo, que aparece solo con mouse o con el teclado; y el paginador elige las flechas solas o con texto según el ancho. Implementada el 2026-12-07 por un agente con `/speckit-implement`, sin commitear (el commit lo hace el dueño): T001–T058 y T118 hechas. Al implementar, `Icon` calcula el trazo porque `absoluteStrokeWidth` está deprecado en `lucide-react` 1.85 (R2). El chunk inicial pasa de 108,96 a 111,68 kB con gzip. En el recorrido en Chrome de escritorio (T058), el agente encontró que en un celular de 320 px con la letra al 200 % "Página X de Y" no entra entre las dos flechas y se parte letra por letra (F1 de su `tasks.md`). Con controles de 2,75 rem, CL5 y SC-004 no se pueden cumplir en ese tamaño, así que queda para que decida el dueño. `nplus1` sigue sin capturar las consultas (T057). El mismo día, a pedido del dueño, un agente hizo en Chrome de escritorio lo de T059–T117 que se puede probar ahí (recorrido de cierre de su `tasks.md`), también con la imagen de producción y su CSP, y no encontró errores nuevos. T059–T117 pasan a la próxima spec con lo que les falta (el celular real, los lectores de pantalla, otros navegadores, producción real y lo demás de la lista), sin commitear todavía (el commit lo hace el dueño). Después, el dueño eligió para F1 pasar "Página X de Y" arriba de las flechas solo cuando no entra (T119, Fase 8). También a pedido del dueño, la flecha del menú de la cuenta y la del filtro por año apuntan hacia arriba con el desplegable abierto (T121, Fase 9). Cerrada el 2026-12-07: el dueño la dio por terminada después de T119–T122, sin commitear todavía (el commit lo hace el dueño). Pasan a la próxima spec T059–T117 (las verificaciones manuales, con las de 006, 005, 004, 003 y 002), con lo que les falta según "Pasa a la próxima spec" de su `tasks.md`, entre ellas la flecha del año con la lista abierta en otros navegadores y en el celular real, y T069. Lo pendiente pasa a 008. **Modifica 004, 005 y 006** (ver 004 -> 007, 005 -> 007 y 006 -> 007). **La modifica 009**, creada el 2026-12-09 (ver 007 -> 009): `pencil` en "Actualizar kilometraje", y la X en la ventana nueva, que es la octava. **La modifica 010**, creada el 2026-12-12 (ver 007 -> 010): "Más acciones", con `ellipsis`, es el séptimo botón con solo un ícono, y su globo dice menos que su nombre ("Más acciones" contra "Más acciones para AB 123 CD"); "Actualizar kilometraje" pasa a `gauge`. **La modifica 011**, creada el 2026-12-13 (ver 007 -> 011): suma el ícono `languages`. | `007-iconos` |
| 008 | Guantera v8 — Mantenimiento técnico | Spec de mantenimiento, por iteraciones: junta cambios internos del código sin sumar funciones ni cambiar textos. La iteración 1 deja todas las medidas de la interfaz en rem, sin px ni em, también los cortes de pantalla (40 y 64 rem, que siguen creciendo con la letra), sin cambiar cómo se ve nada con ningún tamaño de letra. Y pasa las direcciones de las pantallas al inglés (`#/vehicles`, `#/login`, `#/profile`, `?page=N`, `?year=AAAA`): las viejas en español, de favoritos y de emails enviados antes, llevan a las nuevas sin quedar en el historial, y los emails nuevos traen las direcciones nuevas. | Cerrada (iteración 1), sin commitear. Creada el 2026-12-07 con `/speckit-specify`, después de nueve preguntas al dueño. Como la interfaz ya estaba casi toda en rem desde v4, el dueño eligió todo en rem, cortes, bordes, anillo de foco y sombras incluidos, así nada cambia a la vista: se reemplazan RN2 y CA3 de la descripción, que pedían cortes fijos en px. La página y el año de la dirección también pasan a inglés. Una dirección desconocida sigue llevando a "Mis vehículos" o a "Iniciá sesión", como en v7. La constitución pasa a 2.0.1: el principio 2 aclara que las direcciones no son textos de la interfaz y van en inglés. Recibe de 007 T059–T117 (con las de 006, 005, 004, 003 y 002), la flecha del año con la lista abierta y T069. Aclarada el mismo día con `/speckit-clarify`, con dos preguntas más: un control automático falla si vuelve una medida en px o em o una dirección fuera de RN3, y "se ve igual" se mide en Chrome, con la posición y el tamaño de cada elemento al píxel, con la letra normal y con la "Grande". Implementada el mismo día con `/speckit-implement`: un agente hizo T001–T045 y T113. Pasan los 1.903 tests del client y los 598 del server. En Chrome, la medición al píxel dio cero diferencias en 306 combinaciones de pantalla, ancho y letra, y el recorrido de V1–V3, V5 y V6 dio lo esperado. Los controles de FR-011 corren en el pre-commit y en el trabajo "Convenciones" de CI. Quedan para el dueño T046–T112: V1–V8 en el celular y en la computadora, la letra "Grande" real (SC-002), las verificaciones que vienen de 007 (T059–T117) y T069. El mismo día, a pedido del dueño, un agente hizo en Chrome de escritorio lo de T046–T112 que se puede probar ahí (recorrido de cierre de su `tasks.md`), también con la imagen de producción y su CSP, y no encontró errores. Con la letra al 56,25, 75, 150 y 200 %, la medición al píxel dio cero diferencias en otras 336 combinaciones. Los textos de 28 pantallas son los de v7, lo que completa V7 (T051). Cerrada el 2026-12-07 con la iteración 1, sin commitear todavía (el commit lo hace el dueño). El 2026-12-08, también a pedido del dueño, un agente corrió en la computadora del dueño, con la imagen de producción, lo que no es de Chrome pero no necesita un celular. Lighthouse dio 100 en accesibilidad en 24 pantallas y ventanas. `pdffonts` encontró Inter y Barlow Semi Condensed incrustadas en las libretas de 1, 3 y 100 services, que se ven bien sin las tipografías instaladas. La prueba de 1.000 dueños con k6 cumplió todos los umbrales, con un p95 de 43 ms o menos, y con eso quedan hechas T069, T078, T093 y T101. Con Chrome sin ventana pasaron los escenarios de v4 a v7 con "Slow 4G", "Offline", reducir el movimiento, dos sesiones y el SMTP caído, y queda hecha T065. Hay dos excepciones. El paso de V11 de v5 que pide actualizar sin conexión no se puede hacer, porque el navegador muestra su página sin conexión (error de la guía). Y el tema oscuro para sitios de Chrome oscurecía Guantera (CL26 de v4). A pedido del dueño se corrigió con `color-scheme: only light` (T114 y T115). Pasan a la próxima spec las demás de T046–T050 y T052–T112, con lo que les falta según "Pasa a la próxima spec" de su `tasks.md`: el celular real, la letra "Grande" real y el zoom (SC-002), los lectores de pantalla, otros navegadores, producción real, el pre-commit al commitear, T069 de 003 (`nplus1`) y la flecha del año con la lista abierta, que la automatización de Chrome no llega a abrir. **Modifica 002, 003, 004, 005 y 006** (ver 002 -> 008, 003 -> 008, 004 -> 008, 005 -> 008 y 006 -> 008). **La modifica 009**, creada el 2026-12-09 (ver 008 -> 009): las direcciones de RN3 suman `#/vehicles/{vehículo}/mileage`. Lo pendiente pasa a 009. | `008-mantenimiento-tecnico` |
| 009 | Guantera v9 — Kilometraje actual | Cada vehículo tiene un kilometraje actual con la fecha en que se actualizó. El dueño lo actualiza a mano desde la pantalla del vehículo, en la ventana "Actualizar kilometraje", y sube solo al agregar un service con más kilómetros o al subirle los kilómetros a uno. Eliminar un service o bajarle los kilómetros nunca lo baja. Se ve en una tarjeta de la pantalla del vehículo, en la tarjeta de "Mis vehículos" (sin la fecha) y en la portada de la libreta. Los vehículos con services arrancan con el kilometraje del service de más kilómetros. Suma el aviso "Kilometraje actualizado.", la dirección `#/vehicles/{vehículo}/mileage` y la acción nueva a la prueba de 1.000 dueños. | Cerrada, sin commitear. Creada el 2026-12-09 con `/speckit-specify`, después de cuatro preguntas al dueño (una se volvió a hacer, porque traía un dato equivocado sobre la tarjeta de service). Al editar un service, el kilometraje sube solo si la edición cambia sus kilómetros: editar la fecha, el texto o el costo no lo toca. Si al arrancar hay services empatados en kilómetros, gana la fecha más reciente. El bloque de la pantalla del vehículo es una tarjeta, como las de "Mi perfil". El kilometraje de la tarjeta de "Mis vehículos" mide 16 px y 18 desde 1.024 px, como la fecha y el costo de la tarjeta de service. Aclarada el mismo día con `/speckit-clarify`, con cuatro preguntas más: la regla de editar un service queda como estaba, la subida automática muestra solo el aviso de siempre ("Service guardado." o "Service actualizado."), "Actualizar kilometraje" va siempre subrayado, como "Limpiar filtros", y "Sin cargar" va en gris de 14 px. Recibe de 008 lo que falta de T046–T050 y T052–T112. Planificada el mismo día con `/speckit-plan`, sin preguntas nuevas: dos columnas en `vehicles` con la migración `0006`, que arranca cada vehículo desde sus services; `PUT /api/vehicles/{vehículo}/mileage` para la carga a mano, con la fecha del dispositivo; la subida dentro de la misma sentencia del alta y de la edición de un service (la edición compara contra los kilómetros guardados del service), y `currentMileage` en las tres lecturas que ya existen. El contrato de la libreta de 001 suma la línea de la portada. CA15 se reescribió después del análisis: toda libreta de un vehículo con services lleva la línea. Implementada el mismo día con `/speckit-implement`: un agente hizo T001–T045 y T117. Pasan los 1.986 tests del client y los 668 del server. Al implementar, la edición de un service pasó a bloquear primero el vehículo, como eliminarlo, para que una edición y la eliminación del vehículo a la vez no choquen (T026). En Chrome de escritorio, el recorrido de V1–V8 (T045) dio lo esperado, también la carrera de CL13 en los dos órdenes y la libreta de AB 123 CD, igual a la de v8 salvo la línea nueva; la de 100 services sale en menos de 1 segundo. Quedaron para el dueño T046–T116. El 2026-12-12, a pedido del dueño, un agente hizo en su computadora lo de T046–T116 que no necesita un celular, un lector de pantalla, Firefox o Safari ni producción real. Usó la imagen de producción, la configuración real de letra y zoom de Chrome, Edge, Lighthouse y k6. La migración, ensayada desde la imagen de v8 con 11.000 vehículos y 1.455.000 services, tardó 0,46 s y dio el service esperado en todos, también con empates y vehículos sin services. La prueba de 1.000 dueños, con `mileage`, cumplió todos los umbrales, con un p95 de 49 ms o menos (T055). Con la letra "Grande" real, "Mis vehículos" tiene 2 columnas desde 800 px y 3 desde 1.280, y el zoom de 50 a 200 % no desborda nada. El globo queda a 8 y 10 px del borde (T060). Con un clic real, la flecha del año gira con la lista abierta en Chrome y Edge. Lighthouse dio 100 en accesibilidad en las pantallas de v9. Los pedidos no salen de Guantera (T099), `activity_log` no tiene patentes ni kilometrajes (T108), y una copia se restauró con el kilometraje de cada vehículo y sin la cuenta eliminada. Hallazgo de v3, para decidir: el registro de PostgreSQL guarda la patente cuando alguien agrega una repetida. Cerrada el 2026-12-12, sin commitear todavía (el commit lo hace el dueño). Pasa a la próxima spec el resto de T046–T116, con lo que le falta a cada una según el cierre de su `tasks.md`: el celular real, dos dispositivos reales, TalkBack y VoiceOver, el alto contraste de Windows, los tiempos en el celular de referencia, Firefox y Safari, producción real, la revisión de FR-011 de v2, T069 de 003 y el pre-commit al commitear. Para entrar con `carga-0001` en desarrollo, correr antes `npm run load:seed` con la contraseña del dueño, porque las cuentas de carga de desarrollo tienen una al azar que no se guardó. **Modifica 001, 002, 003, 004, 007 y 008** (ver 001 -> 009, 002 -> 009, 003 -> 009, 004 -> 009, 007 -> 009 y 008 -> 009). **La modifica 010**, creada el 2026-12-12 (ver 009 -> 010): la tarjeta del kilometraje pierde su botón, y "Actualizar kilometraje" pasa a la barra de acciones como botón secundario, con `gauge`. Lo pendiente pasa a 010. **La modifica 011**, creada el 2026-12-13 (ver 009 -> 011): en inglés, el kilometraje actual se ve y se escribe en millas, y se sigue guardando en kilómetros. | `009-kilometraje-actual` |
| 010 | Guantera v10 — Barra de acciones del vehículo | Junta todas las acciones de la pantalla de un vehículo en una sola barra, entre la tarjeta del kilometraje y la búsqueda: "Agregar service" (principal), "Actualizar kilometraje" y "Descargar libreta" a la vista, y "Más acciones", un botón con solo un ícono (`ellipsis`) que abre un menú con "Corregir patente" y, separado por una línea y en rojo, "Eliminar vehículo". El menú funciona y se ve como el de la cuenta, y se abre arriba si no entra debajo. En la computadora, los cuatro botones van en una fila; en el celular y la tablet, en dos, y en el celular la segunda dice "Kilometraje" y "Libreta", con el nombre completo para el lector de pantalla. Sin services, la barra tiene solo "Actualizar kilometraje" y "Más acciones". Al final de la pantalla ya no queda ninguna acción. No cambia lo que hace ninguna acción, ni los datos, ni las direcciones. | Cerrada, sin commitear. Creada el 2026-12-12 con `/speckit-specify`, después de cinco preguntas al dueño, todas con la opción recomendada: la cantidad y el último service siguen debajo de la patente, antes de la tarjeta del kilometraje; "Agregar service" es azul patente y la barra está a 24 px de los datos y de la búsqueda (32 en la computadora), porque la descripción traía el verde y los 24 px fijos; si el vehículo se eliminó desde otro dispositivo, se sabe al tocar "Guardar" o "Eliminar vehículo", como hoy; en el celular, "Libreta" dice "Preparando…" mientras se prepara; y sin services, "Actualizar kilometraje" ocupa el ancho con su texto completo. Aclarada el mismo día con `/speckit-clarify`, con tres preguntas más, todas con la opción recomendada: en el celular y la tablet, el foco y el lector de pantalla siguen el orden en que se ven los botones ("Agregar service", "Más acciones", "Kilometraje", "Libreta"); "Más acciones" conserva el fondo #EDEEF1 mientras su menú está abierto; y "Eliminar vehículo" pasa a #8C1D18 al pasar el mouse. Planificada el mismo día con `/speckit-plan`, sin preguntas nuevas. Solo cambia el client, sin datos, endpoints ni dependencias nuevas. La lógica del menú de la cuenta pasa a un hook compartido (`useMenuButton`), y su aspecto, a un componente `Menu` con las variables `--menu-*`, que usan los dos menús. Elegir una opción cierra el menú, quita su paso del historial y después abre lo de siempre, así el historial queda como en v9. `placeMenu`, como el helper del globo, abre el menú arriba si no entra debajo. La barra (`VehicleActions`) arma el DOM en el orden en que se ve con `DESKTOP_QUERY`, y en el celular pone el texto corto en `aria-hidden`, con el completo en `visually-hidden`. Tareas generadas el mismo día con `/speckit-tasks`: 113, de las que T001–T037 y T113 son del agente y T038–T112 del dueño (V1–V8 y lo que viene de 009). Al armarlas se ajustó el diseño: "Más acciones" va siempre en la primera fila de la barra, también en la computadora, para que un menú abierto no se cierre al girar una tablet; `placeMenu` mide el menú en su lugar de abajo; y `chooseItem` es la forma de elegir una opción en los dos menús. Analizada el mismo día con `/speckit-analyze`, sin problemas críticos: el dueño eligió las dos opciones recomendadas (los botones de la fila 2 quedan mitad y mitad o uno debajo del otro, nunca de anchos distintos; y un menú que no entra ni arriba ni abajo se abre del lado con más lugar y se ve desplazando la pantalla, CL14), y se corrigieron las tareas: T046–T054 copiadas tal cual de 009, T032 y T037 con la imagen de producción, y tres pruebas más (otro botón con el menú abierto, la barra en todos los estados de la lista y la transición del menú). Recibe de 009 el resto de T046–T116 (T046–T112 de esta lista). Implementada el mismo día con `/speckit-implement`: un agente hizo T001–T037 y T113. Pasan los 2.130 tests del client (98,17 % de sentencias) y los 668 del server, que no cambió. Como la extensión de Chrome no estaba conectada, T032 y T037 se hicieron con Chrome sin ventana manejado por CDP, el `dist/` de producción con la CSP de nginx y el server de desarrollo, con anchos reales. Al medir aparecieron dos bugs de disposición y se corrigieron, midiéndolos antes y después. Con la letra grande, el contenedor de "Más acciones" se estiraba con la fila y el menú quedaba lejos del botón (`align-self: start`). Y la fila 2 nunca pasaba uno debajo del otro, porque `min(100%, max-content)` no es válido y Chrome lo descartaba (`min-width: fit-content`). El menú de la cuenta quedó idéntico al de v9, con las mismas 539 propiedades calculadas. El recorrido de V1–V8 en Chrome dio lo esperado, sin errores de CSP. Queda una decisión del dueño: a 320 px con la letra al 200 %, "Actualizar kilometraje" y "Agregar service" no entran en dos renglones (CL13), y se parten en cualquier letra, aunque no se cortan ni desbordan (ver el final de su `tasks.md`). El 2026-12-13, a pedido del dueño, un agente hizo en su computadora lo de T038–T112 que no necesita un celular real, un lector de pantalla, Firefox o Safari, el alto contraste real de Windows ni producción. Usó Chrome 158 y Edge 159 sin ventana, el celular simulado (390 px táctiles), la configuración real de zoom y letra, axe-core en lugar de Lighthouse y el stack de desarrollo, sin bajar nada. axe no dio ninguna violación en ninguna pantalla, ventana ni menú. El menú de la cuenta, sobre `useMenuButton`, se comporta como en v9, también sin conexión (CL27 de v6). La barra no se desborda con el zoom de 50 a 200 %, ni con "Muy pequeña" ni con "Grande", y con el modo oscuro automático de Chrome la pantalla se pinta igual. Los enlaces de los emails, viejos y nuevos, las direcciones, las listas, las libretas (2, 4, 40 y 101 hojas) y Edge dieron lo esperado, y todos los pedidos van a Guantera. Cerrada el 2026-12-13, sin commitear todavía (el commit lo hace el dueño), con T001–T038 y T113 hechas. Pasa a la próxima spec el resto de T039–T112, con lo que le falta a cada una según el cierre de su `tasks.md`: el celular y la tablet reales, TalkBack y VoiceOver, dos dispositivos reales, el alto contraste de Windows, los tiempos en el celular de referencia, Firefox y Safari, producción real y lo demás que venía de 009. También pasan dos decisiones del dueño: CL13 a 320 px con la letra al 200 %, que no se cumple, y la patente en el registro de PostgreSQL al agregar una repetida (de v3). **Modifica 004, 006, 007 y 009** (ver 004 -> 010, 006 -> 010, 007 -> 010 y 009 -> 010). **La modifica 011**, creada el 2026-12-13 (ver 010 -> 011): lo pendiente pasa a 011. | `010-acciones-vehiculo` |
| 011 | Guantera v11 — Inglés de Estados Unidos y moneda de cada service | Suma el inglés de Estados Unidos como segundo idioma, completo: pantallas, avisos, globos, lector de pantalla, emails y libreta, con fechas MM/DD/YYYY, coma de miles y distancias en millas (siempre se guardan kilómetros). El español rioplatense sigue siendo el original y el predeterminado. El idioma sale del navegador en la primera visita, se cambia con "English" o "Español" al pie de las pantallas sin sesión y con la tarjeta "Idioma" de "Mi perfil", y queda en la cuenta para todos los dispositivos. Cada service guarda la moneda de su costo, ARS o USD, que se elige al lado del monto y se ve sin conversiones. Los emails van en el idioma de la cuenta, y la libreta, en el que se está usando. | Creada el 2026-12-13 con `/speckit-specify`, después de siete preguntas al dueño, todas con la opción recomendada: solo patentes argentinas; la tabla completa de textos en inglés va en la spec y la revisa el dueño antes del plan; la constitución pasa a 3.0.0 antes de escribir la spec (el principio 2 pasa a "Idiomas y mercado"); al salir de la cuenta, el idioma no cambia; la moneda se guarda solo con un costo y viene elegida la del último service con costo; si en inglés no se toca el número de millas, los kilómetros guardados no cambian; y los dos textos de costo de v1 dejan de decir "pesos". Recibe de 010 T039–T112 y dos decisiones del dueño (CL13 de 010 y la patente en el registro de PostgreSQL, de v3). Aclarada el mismo día con `/speckit-clarify`, con cinco preguntas más, todas con la opción recomendada: la pestaña sigue diciendo solo "Guantera"; la tarjeta "Idioma" muestra las dos opciones, una debajo de la otra, y guarda al tocar; con la letra grande, el monto pasa debajo del selector de moneda; el botón de idioma sin sesión nunca cambia la cuenta, tampoco una sin confirmar; y la prueba de 1.000 dueños suma cuentas en inglés, services en USD y un cambio de idioma por dueño. **Modifica 001, 002, 004, 006, 007, 009 y 010** (ver 001 -> 011, 002 -> 011, 004 -> 011, 006 -> 011, 007 -> 011, 009 -> 011 y 010 -> 011). | `011-idiomas-monedas` |

## Notas de relación entre specs

### 001 -> 002

002 parte de 001 y mantiene la patente, los services, la libreta, RN1–RN7 de 001, sus textos y los requisitos de dispositivos, idioma y accesibilidad. El detalle está en "Cambios sobre v1" de la spec 002. Lo que cambia:

- **Datos**: pasan de `localStorage` (FR-013 de 001) a la cuenta en el server (FR-013 de 002). El código de v1 se movió a `client/` y se borró `storageService.ts`.
- **Patente** (FR-001 de 001): se pide cuando la cuenta no tiene vehículo. Sin sesión, se pide iniciar sesión.
- **Aviso** "Tus datos se guardan solo en este dispositivo…" (FR-014 de 001): lo reemplaza "Entraste como [email]" (FR-012 de 002).
- **Red** (FR-015 de 001: ningún dato sale del dispositivo, CSP `connect-src 'none'`): lo reemplaza FR-019 de 002 (mismo origen, `connect-src 'self'`, HTTPS).
- **Error al guardar** (FR-016 y CL23 de 001): lo reemplaza FR-018 de 002.
- **Dejan de aplicar**: CA10, CA22, CL11 y CL13 de 001. CL25 de 001 se reemplaza por CL25 de 002.
- **Criterios de éxito**: SC-002 de 001 (libreta en menos de 10 s) → SC-003 de 002 (menos de 3 s). SC-003 de 001 → SC-005 y SC-006. SC-004 de 001 → SC-008.
- **Fuera de alcance de 001 que entra en 002**: cuentas, sincronización entre dispositivos y recuperación de los datos.
- **Tareas**: T097 de 001 se reemplaza por la verificación de FR-019. T096, T098, T099 y T100 de 001 pasan a las verificaciones manuales de 002.
- **Siguen vigentes**: FR-017 de 001 (dos pestañas), CL24 de 001 (sin conexión) y `001-libreta-services/contracts/libreta-pdf.md`.

### 001 -> 003

003 mantiene todo lo de 001 dentro de cada vehículo: los services, su orden, la libreta, RN1–RN7 de 001 y sus textos. El detalle está en "Cambios sobre v1 y v2" de la spec 003. Lo que cambia:

- **Vehículo** (FR-001 y FR-002 de 001): de uno solo a hasta 20 por cuenta (FR-001 a FR-003 y RN1 de 003). Ya no se pide la patente: el vehículo se agrega desde "Mis vehículos".
- **Corregir la patente** (FR-003 de 001): sigue, pero no se puede corregir a la patente de otro vehículo de la cuenta (RN2 de 003).
- **Eliminar el vehículo** (FR-004 de 001): sigue, pero al confirmar se vuelve a "Mis vehículos" y los demás vehículos no cambian (FR-008 de 003).
- **Criterios**: CA1 y CA18 de 001 se reemplazan por CA1 y CA13 de 003. Deja de aplicar el escenario 6 de la User Story 1 de 001 (no hay forma de agregar otro vehículo).
- **Pantallas**: la pantalla Agregar vehículo reemplaza la de la patente ("Ingresá la patente de tu vehículo"). La pantalla principal pasa a ser la pantalla de cada vehículo.
- **Siguen vigentes**: la libreta (RN7 de 001 y `001-libreta-services/contracts/libreta-pdf.md`), ahora con los services de un solo vehículo.

### 002 -> 003

003 mantiene las cuentas, las sesiones, los enlaces, las copias, el registro de actividad y RN7 de 002 dentro de cada vehículo. El detalle está en "Cambios sobre v1 y v2" de la spec 003. Lo que cambia:

- **Entrada** (FR-007, FR-015 y RN10 de 002): después de iniciar sesión o de confirmar el email, y al abrir Guantera con la sesión iniciada, siempre se va a "Mis vehículos". CA2 de 002 se reemplaza por CA2 de 003.
- **Datos de la cuenta** (FR-004, FR-006 y FR-012 de 002): "Entraste como [email]", Cerrar sesión y Eliminar cuenta quedan solo en "Mis vehículos".
- **No encontrado** (FR-016 y CL7 de 002): vale también para la dirección de un vehículo. El botón Ir al inicio pasa a ser Volver a Mis vehículos.
- **Dos dispositivos** (RN7 y CL22 de 002): si el vehículo se eliminó desde otro dispositivo, se vuelve a "Mis vehículos" en lugar de pedir la patente. La misma patente se agrega una sola vez, y dos patentes distintas se agregan las dos (RN5 de 003).
- **Eliminar la cuenta** (RN9 de 002): borra todos los vehículos y cambia el texto de la confirmación.
- **Rendimiento** (RN8 y SC-003 de 002): se suma "Mis vehículos" (RN4 de 003), y la lista de services se mide desde que se toca el vehículo. En la prueba de 1.000 dueños, la mitad de las cuentas tiene 1 vehículo con 1 service y la otra mitad, 20 vehículos con 100 services. Las cuentas con 1 vehículo, además, agregan y eliminan un vehículo en cada vuelta.
- **Datos existentes**: el vehículo de cada cuenta de 002 pasa a ser el primero de "Mis vehículos", con todos sus services.
- **Contratos de 002** (implementados en 003): `GET /api/me` trae la lista de vehículos con su cantidad de services, sin los services; se suma `GET /api/vehicles/:vehicleId`; `POST /api/vehicles` agrega un vehículo en lugar de reemplazar el que había, con `requestId`; y se suman los errores `plateTaken` y `vehicleLimitReached`. Las rutas del client pasan a `#/vehiculos/:vehicleId/…`. El detalle está en `contracts/api.md` y `contracts/ui.md` de 003.
- **Fuera de alcance de 002 que entra en 003**: más de un vehículo por cuenta.
- **Tareas**: T159, T167–T177 y las comprobaciones de T178 y T179 de 002 pasan a las verificaciones de 003. La prueba de carga (T171) usa el perfil nuevo.

### 001 -> 004

004 mantiene los services, sus datos y sus reglas, su orden y el contenido de la libreta. El detalle está en "Cambios sobre v1, v2 y v3" de la spec 004. Lo que cambia:

- **Buscar o filtrar services** (fuera de alcance de 001): entra con la búsqueda en "Qué se hizo" y el filtro por año (FR-010 a FR-013 y RN13–RN15 de 004).
- **Fecha** (RN2 de 001): al cargar un service arranca con la fecha de hoy. En el celular y en la tablet se elige en el calendario del dispositivo, sin teclado, y en la computadora se escribe como hoy. Siempre se ve como DD/MM/AAAA. Siguen la pista "DD/MM/AAAA" y los mensajes.
- **Libreta** (RN7 de 001 y `001-libreta-services/contracts/libreta-pdf.md`): Inter y Barlow Semi Condensed incluidas en el PDF, títulos en azul patente y la patente de la portada como chapa, con su franja azul. No cambian el contenido, el tamaño ni el nombre del archivo. El plan de 004 ya actualizó el contrato, que dice qué es de v1 y qué de 004.
- **Descargar sin services** (FR-012 de 001): sin services, el botón Descargar libreta no aparece.
- **Formulario de service** (FR-007 de 001): pasa a ser una ventana sobre la pantalla del vehículo.
- **Textos**: "Armando la libreta…" pasa a "Preparando libreta…", Cargar service a "Agregar service", y cambian las confirmaciones para eliminar un service y el vehículo (RN8 de 004).

### 002 -> 004

004 mantiene las cuentas, las sesiones, las contraseñas, los emails, las copias, el registro de actividad y FR-019 de 002. El detalle está en "Cambios sobre v1, v2 y v3" de la spec 004. Lo que cambia:

- **"Entraste como [email]"** (FR-012 de 002): lo reemplaza el email solo, en el encabezado y solo en la computadora. Cerrar sesión pasa al encabezado de todas las pantallas con sesión.
- **Pantallas sin sesión**: una tarjeta centrada con "Guantera" y "Tu libreta de services, siempre a mano.", con el contenido de 002.
- **Enlaces que ya no sirven** (RN4 y RN10 de 002): pantalla "Este enlace ya no sirve", con el botón "Pedir un enlace nuevo" (recuperación) o "Iniciar sesión" (confirmación).
- **Esperas y carga** (FR-018 y FR-025 de 002): "Creando la cuenta…" pasa a "Creando cuenta…"; "Cargando…" pasa a tarjetas grises, y el lector de pantalla lo sigue anunciando; "No se pudo cargar." es un estado con Reintentar. El botón Guardar de Creá una contraseña nueva pasa a "Guardar contraseña".
- **Eliminar la cuenta** (RN9 de 002): ventana "Eliminar tu cuenta" con el texto nuevo. El resto de RN9 de 002 sigue igual.
- **Privacidad** (FR-019 de 002): sigue. Las tipografías las entrega Guantera misma, no un servicio de otra empresa (FR-021 de 004).

### 003 -> 004

004 mantiene los vehículos, sus reglas, sus direcciones y los cambios desde dos dispositivos. El detalle está en "Cambios sobre v1, v2 y v3" de la spec 004. Lo que cambia:

- **"Mis vehículos"** (RN3, FR-009 y CA4 de 003): cada vehículo es una tarjeta con la chapa, la cantidad y el último service (RN7, RN12 y CA21 de 004), con 1, 2 o 3 tarjetas por fila según el ancho. "Eliminar cuenta" va al final. Reemplaza la aclaración de 003 que ponía "Entraste como [email]", Cerrar sesión y Eliminar cuenta arriba.
- **Pantalla del vehículo** (FR-004 y FR-005 de 003): sigue el orden de FR-004 de 004, y "← Mis vehículos" reemplaza a Volver a Mis vehículos. Es un enlace a `#/` y no Atrás del historial: R9 del research de 004 cambia R9 del de 003 para corregir el bug de los dos toques.
- **Ventanas** (FR-002 de 003 y R9 de su research): Agregar vehículo, Corregir patente, el formulario de service y Eliminar cuenta pasan a ser ventanas, cada una con su dirección.
- **Mensajes**: eliminar un vehículo muestra el aviso "Vehículo eliminado." en lugar de "sin ningún mensaje" (FR-008 de 003). "No encontramos lo que buscás." suma "Puede que se haya eliminado." y el botón pasa a "Ir a Mis vehículos". "Llegaste al máximo de 20 vehículos." y "Este vehículo fue eliminado desde otro dispositivo." siguen fijos en la pantalla.
- **Rendimiento** (RN4 de 003): los mismos tiempos y el mismo perfil de la prueba de 1.000 dueños, con el último service en "Mis vehículos" (RN17 de 004).
- **Tareas**: T077–T089, T069 y el bug de T076 pasan a 004. El bug se corrige con FR-018 de 004.

### 002 -> 005

005 mantiene las cuentas, las sesiones, la recuperación de la contraseña y los textos de 002. Lo que cambia:

- **Campo Email** (decisión de v2 para los gestores de contraseñas): en iniciar sesión, crear cuenta y recuperar la contraseña pasa a ser un campo de texto con el teclado de email, marcado como nombre de usuario, sin mayúscula automática ni corrector (Clarifications de 005). Los gestores siguen guardando el email junto con la contraseña. Lo que se acepta y los mensajes no cambian.
- **Rendimiento** (RN8 de v2): los tiempos de guardar, editar y eliminar un service cuentan también la página al día con la que se cierra la ventana (RN5 y RN8 de 005).

### 003 -> 005

005 mantiene los vehículos, su orden, sus reglas, sus direcciones y los cambios desde dos dispositivos. El detalle está en "Cambios sobre v1, v2, v3 y v4" de la spec 005. Lo que cambia:

- **"Mis vehículos"** (RN3 de v3): muestra 12 vehículos por página, en el orden en que se agregaron, con el paginador de RN1 de 005. Cada página se pide al mostrarla. Al entrar con "← Mis vehículos", "Guantera" o al iniciar sesión se ve la página 1; al actualizar, con un enlace copiado o con Atrás, la de la dirección.
- **Direcciones** (FR-006 de v3): no cambian, pero suman `?pagina=N` desde la página 2 y, en la pantalla de un vehículo, `?anio=AAAA` (RN4 de 005, aclaración del 2026-12-02). Las ventanas llevan la de su pantalla. Lo que se busca nunca va en la dirección.
- **Agregar un vehículo** (FR-002 de v3): sigue abriendo la pantalla del vehículo nuevo. Al volver se ve la página 1, y el vehículo nuevo queda en la última.
- **Vehículo eliminado desde otro dispositivo** (RN5 de v3): "Este vehículo fue eliminado desde otro dispositivo." también aparece al cambiar de página, buscar o elegir un año en ese vehículo.
- **Rendimiento** (RN4 de v3): los tiempos no cambian, y se suma cambiar de página en "Mis vehículos" (RN8 de 005). En la prueba de 1.000 dueños, uno de los 20 vehículos de las cuentas grandes tiene 1.000 services, y cada vuelta pasa de página, busca y filtra.

### 004 -> 005

005 mantiene el sistema visual, lo que encuentran la búsqueda y el filtro, el último service, las ventanas, los avisos y la libreta. El detalle está en "Cambios sobre v1, v2, v3 y v4" de la spec 005. Lo que cambia:

- **Pantalla del vehículo** (FR-004 de v4): los services van de a 10 por página, con el paginador debajo. La cantidad, el último service, las opciones del filtro y el contador siguen saliendo de todos los services.
- **Búsqueda y filtro** (RN13 a RN15 de v4): buscan en todos los services y muestran los resultados de a 10 por página. Los resultados se piden cuando se deja de escribir por un momento, en lugar de con cada letra.
- **Carga** (FR-015 y RN9 de v4): las tarjetas grises también aparecen en la lista cada vez que espera una página, y "No se pudo cargar.", cuando no la recibe, con "Reintentar" para esa página.
- **Rendimiento** (RN17 de v4): la búsqueda y el filtro pasan de 100 a 1.000 services, y se suman la primera página y el cambio de página (RN8 de 005).
- **Letra al 200 % en un celular de 320 px** (CL25 de v4): además de que nada se corte ni se tape, el encabezado pasa a dos filas si no entra, las palabras y las fechas no se parten en cualquier letra y los campos muestran entero lo que tienen o terminan en "…" (aclaración del 2026-12-02 de 005). Con la letra normal nada cambia.
- **Subrayado** (RN1 y RN5 de v4): "Editar" de cada service y "Corregir patente" se subrayan solo al pasar el mouse, como "Cerrar sesión" y "← Mis vehículos", y queda un criterio para todas las pantallas: solo al pasar el mouse en el encabezado, "← Mis vehículos" y los botones de texto de una fila de acciones; siempre, los que están entre los textos y los campos de un formulario (aclaraciones del 2026-12-02 de 005).
- **Tareas**: T090–T116 (con T077–T089 de 003 y las de 002), la comprobación de los 48 px con pantalla táctil en el celular real, T069 y la decisión sobre `autocomplete="username"` pasan a 005.

### 002 -> 006

006 mantiene las cuentas, las sesiones, la confirmación del email, la recuperación de la contraseña, la eliminación de la cuenta, las copias y FR-019 de 002. El detalle está en "Cambios sobre v1 a v5" de la spec 006. Lo que cambia:

- **Email** (RN1 de v2): se puede cambiar desde "Mi perfil", con la contraseña actual y un enlace al email nuevo que vence a las 24 horas (RN4 de 006). Hasta abrir el enlace, la cuenta sigue con el email actual, y al abrirlo el anterior queda libre. Se suma "Ese ya es tu email.".
- **Contraseña**: se puede cambiar desde "Mi perfil" con la actual, sin la recuperación (RN5 de 006). La nueva tiene que ser distinta de la actual.
- **Intentos fallidos** (RN3 de v2): también suman los de "Cambiar email" y "Cambiar contraseña", y la contraseña actual correcta vuelve el contador a 0.
- **Sesiones** (RN5 de v2): cambiar la contraseña cierra las sesiones de los otros dispositivos, no la del que se usó.
- **Enlaces** (RN4 y RN10 de v2): toda contraseña nueva, desde "Mi perfil" o con la recuperación, anula el cambio de email pendiente. Confirmar un email nuevo anula la recuperación pendiente. Cambiar la contraseña desde "Mi perfil" anula también la recuperación pendiente.
- **Límite de emails** (RN12 de v2): un tercer tipo, "Confirmá tu nuevo email de Guantera", con el mismo límite, contado sobre el email nuevo.
- **Registro de actividad** (RN13 de v2): se suman cambio de email pedido, email cambiado y contraseña cambiada.
- **Rendimiento** (RN8 de v2): se suman "Mi perfil", enviar el cambio de email y guardar la contraseña, también con 1.000 dueños.
- **Fuera de alcance de 002 que entra en 006**: cambiar el email de la cuenta y cambiar la contraseña sin usar la recuperación por email.

### 004 -> 006

006 mantiene el sistema visual, las ventanas, las tarjetas, los avisos, los estados y la libreta de 004. El detalle está en "Cambios sobre v1 a v5" de la spec 006. Lo que cambia:

- **Encabezado** (FR-002 y CA11 de v4): el email y "Cerrar sesión" se reemplazan por el botón de la cuenta, con la foto genérica y la flecha hacia abajo, que abre el menú con el email, "Mi perfil" y "Cerrar sesión" (RN2 y RN3 de 006). CA11 de v4 se reemplaza por CA1 de 006.
- **"Mis vehículos"** (FR-003 y CA13 de v4): "Eliminar cuenta" pasa al final de "Mi perfil". CA13 de v4 se reemplaza por CA10 de 006.
- **Botones e íconos** (RN5 de v4): el botón de la cuenta es la única excepción a "ningún botón es solo un ícono". La foto genérica y la flecha del botón se suman a los íconos.
- **Colores y sombras** (RN1 y RN7 de v4): el menú de la cuenta es lo único con sombra, #111418 al 12 %. La foto y el botón usan colores de RN1 de v4, no los de papel y verde inglés que traía la descripción.
- **Ventanas y avisos** (FR-005, FR-014, RN8 y RN10 de v4): se suman "Cambiar email", "Cambiar contraseña" y el aviso "Contraseña actualizada.". "Eliminar tu cuenta" se abre sobre "Mi perfil", en `#/perfil/eliminar-cuenta`.
- **Enlaces** (FR-006 y FR-007 de v4): se suman las pantallas del enlace de cambio de email: "Email actualizado", "Este enlace ya no sirve" y "No se pudo cambiar el email".
- **Fuera de alcance de 004**: "Logo, ilustraciones o fotos" sigue, salvo la silueta de la foto genérica.

### 005 -> 006

006 mantiene las listas paginadas, las direcciones con la página y el criterio de subrayado de 005. Lo que cambia:

- **Letra al 200 %** (aclaración del 2026-12-02 de 005): el que baja a la segunda fila del encabezado es el botón de la cuenta, en lugar de "Cerrar sesión".
- **Subrayado** (aclaraciones del 2026-12-02 de 005): "Cerrar sesión" deja el encabezado. El botón de la cuenta y las opciones del menú no se subrayan: al pasar el mouse cambian de fondo.
- **"Mis vehículos"** (RN1 de 005): sin "Eliminar cuenta", el paginador es lo último de la pantalla.
- **Rendimiento** (RN8 y Assumptions de 005): la prueba de 1.000 dueños suma, en cada vuelta, abrir "Mi perfil", pedir un cambio de email y cambiar la contraseña.
- **Tareas**: T079–T118 y T136 (con las de 004, 003 y 002), los 48 px y la letra al 200 % en el celular real, el subrayado de "Editar" al cerrar su ventana en el celular y T069 pasan a 006.

### 004 -> 007

007 mantiene los colores, las tipografías, los cinco tipos de botón, los campos, las tarjetas, las ventanas, los avisos y la libreta de 004. Los íconos usan solo colores de RN1 de 004. El detalle está en "Cambios sobre v1 a v6" de la spec 007. Lo que cambia:

- **Botones con solo un ícono** (RN5 de v4): "ningún botón es solo un ícono" se reemplaza por la lista cerrada de seis botones de RN3 de 007, que miden 48 px con pantalla táctil y 44 con mouse, como los demás controles.
- **Lista de íconos** (RN5 de v4): se reemplaza por RN3, RN4 y RN5 de 007, todos de Lucide. "Descargar libreta" pasa a un documento con una flecha, y "← Mis vehículos" lleva la flecha de Lucide en lugar del carácter "←".
- **Tarjeta de service** (RN5 y RN7 de v4): "Editar" y "Eliminar" pasan a ser el lápiz y el tacho, con el nombre del service en el lector de pantalla y en un globo.
- **Campos** (RN6 de v4): "Mostrar" y "Ocultar" pasan a ser el ojo. El filtro por año suma un calendario y conserva la flecha que dibuja Guantera (aclaración del 2026-12-01 de 004), que desde T121 de 007 apunta hacia arriba con la lista abierta en los navegadores que lo avisan. El campo "Fecha" suma un calendario, que en la computadora no abre nada. La línea de error suma un ícono.
- **Ventanas y confirmaciones** (RN8 de v4): las ventanas suman la X arriba a la derecha. Las confirmaciones no, y suman un triángulo rojo arriba del título.
- **Ventanas mientras se guarda** (RN8 de v4, aclaración de `/speckit-plan` de 007): en "Agregar vehículo", "Corregir patente", "Agregar service" y "Editar service", "Cancelar" y Escape dejaban cerrar la ventana mientras se guardaba. Desde 007, la X, "Cancelar" y Escape no hacen nada hasta que termina, como en las ventanas de 006, y "Cancelar" queda deshabilitado.
- **Estados, avisos y mensajes** (RN9, RN10, FR-007 y FR-016 de v4): las pantallas de los enlaces suman un ícono, los avisos una tilde y todos los mensajes en rojo un ícono de alerta.
- **Fuera de alcance de 004**: "logo, ilustraciones o fotos" sigue.

### 005 -> 007

007 mantiene las listas paginadas, las direcciones con la página y el criterio de subrayado de 005. Lo que cambia:

- **Paginador** (RN1 de 005 y sus aclaraciones del 2026-12-02): en el celular va en una sola fila, con las flechas solas y "Página X de Y" al centro, y deja de pasar "Siguiente" a otra fila con la letra al 200 %. Desde 640 px, las flechas van con "Anterior" y "Siguiente". Al implementar se midió que a 320 px con la letra al 200 % "Página X de Y" no entra entre las flechas y se parte letra por letra, y a 375 px ocupa tres renglones (F1 de 007). Se corrigió con una consulta de contenedor: cuando no entra entre las flechas, "Página X de Y" vuelve a ir arriba, como en v5 (T119 de 007).
- **Subrayado**: en los botones y enlaces de texto con ícono, va solo debajo del texto. El lápiz y el tacho no se subrayan.

### 006 -> 007

007 mantiene "Mi perfil", el menú de la cuenta, sus reglas y los colores del botón de 006. Lo que cambia:

- **Foto genérica** (RN1 y Assumptions de 006): deja de ser un dibujo propio y pasa a ser el ícono de persona de Lucide, en el mismo círculo y con los mismos colores. Sigue de 32 px en el encabezado, con el ícono de 20 px, y de 96 px en "Mi perfil", con el de 56 px.
- **Botón de la cuenta** (RN2 de 006): deja de ser la única excepción a "ningún botón es solo un ícono" y pasa a la lista de RN3 de 007. Con mouse, muestra "Menú de la cuenta" en un globo, salvo con el menú abierto. Con el menú abierto, su flecha apunta hacia arriba (T121 de 007).
- **Menú de la cuenta** (RN3 de 006): "Mi perfil" y "Cerrar sesión" llevan ícono.
- **Ventanas y enlaces** (FR-010, RN4 y RN6 de 006): "Cambiar email", "Cambiar contraseña" y "Eliminar tu cuenta" suman la X. "Email actualizado", "Este enlace ya no sirve" y "No se pudo cambiar el email" suman un ícono.
- **Tareas**: lo que falta de T069–T077 y T079–T121 pasa a 007, salvo el subrayado de "Editar" en el celular, porque "Editar" pasa a ser el lápiz.

### 002 -> 008

008 mantiene las cuentas, las sesiones, los enlaces, sus reglas de vencimiento y de un solo uso, y el texto de los emails de 002. Lo que cambia:

- **Direcciones**: "Iniciá sesión", "Creá tu cuenta", "Confirmá tu email" y "Recuperá tu contraseña" pasan a `#/login`, `#/signup`, `#/verify-email` y `#/forgot-password`. Los enlaces de confirmación y de recuperación pasan a `#/verify-email/confirm/{código}` y `#/reset-password/{código}` (RN3 de 008).
- **Enlaces de emails enviados antes**: siguen funcionando, porque la dirección vieja lleva a la nueva sin usar el enlace ni cambiar cuándo vence (RN4 y RN5 de 008).
- **Al implementar**: la dirección pierde la barra del final (`#/login/` lleva a `#/login`). Los emails de v8 tienen el mismo asunto y el mismo texto que los de v7; solo cambia el camino del enlace.

### 003 -> 008

008 mantiene los vehículos, sus reglas y que cada uno tenga su dirección, por número. Lo que cambia:

- **Direcciones** (FR-006 de v3): "Mis vehículos" pasa de `#/` a `#/vehicles`, y cada vehículo, de `#/vehiculos/{vehículo}` a `#/vehicles/{vehículo}`. `#/` lleva a `#/vehicles` con sesión y a `#/login` sin sesión. Una dirección desconocida sigue llevando a "Mis vehículos" (RN3 y FR-009 de 008).
- **Al implementar**: `#/vehicles/` y `#/vehiculos/{vehículo}/` pierden la barra del final.

### 004 -> 008

008 mantiene el sistema visual de 004, sus valores y sus cortes de pantalla. Lo que cambia:

- **Ventanas**: sus direcciones pasan a inglés: `#/vehicles/new`, `#/vehicles/{vehículo}/edit`, `#/vehicles/{vehículo}/services/new` y `#/vehicles/{vehículo}/services/{service}/edit` (RN3 de 008).
- **Medidas** (RN2 y RN3 de v4): todas pasan a rem, sin px ni em, también los cortes de 640 y 1.024 px (40 y 64 rem), que siguen creciendo con la letra. Con ningún tamaño de letra cambia nada a la vista (RN1 y RN2 de 008, aclaraciones del 2026-12-07).
- **Al implementar**: una ventana abierta desde afuera con su dirección vieja, como primera entrada de la pestaña, se cierra con "Cancelar", la X o Escape y deja su pantalla, sin salir de Guantera, como con la dirección nueva (R9 de 008).

### 005 -> 008

008 mantiene las listas paginadas y que la página y el año vayan en la dirección. Lo que cambia:

- **Página y año** (RN4 de v5 y su aclaración del 2026-12-02): pasan de `?pagina=N` y `?anio=AAAA` a `?page=N` y `?year=AAAA`. Las direcciones con los nombres viejos llevan a las nuevas con el mismo valor (RN3 y RN4 de 008).
- **Al implementar**: si la dirección trae el nombre viejo y el nuevo, gana el nuevo.
- **Letra al 200 %**: los cortes de los campos y los estados pasan a rem con el mismo valor, y se ven igual (RN1 de 008).

### 006 -> 008

008 mantiene "Mi perfil", sus ventanas, sus reglas y el enlace de cambio de email de 006. Lo que cambia:

- **Direcciones** (FR-004 y FR-010 de v6): `#/perfil`, `#/perfil/email`, `#/perfil/contrasena` y `#/perfil/eliminar-cuenta` pasan a `#/profile`, `#/profile/email`, `#/profile/password` y `#/profile/delete-account`, y `#/confirmar-nuevo-email/{código}`, a `#/verify-email-change/{código}`. Las viejas llevan a las nuevas (RN3 y RN4 de 008).

### 001 -> 009

009 mantiene los services, sus reglas y la libreta de 001, con los cambios de 004. El detalle está en "Cambios sobre v1 a v8" de la spec 009. Lo que cambia:

- **Libreta** (RN7 de 001 y `001-libreta-services/contracts/libreta-pdf.md`): la portada suma, debajo de la patente, "Kilometraje actual: 52.300 km, al 08/12/2026", si el vehículo tiene kilometraje cargado. "La libreta no incluye ningún otro dato" pasa a incluir este. Las hojas de los services, la cantidad de hojas, el tamaño y el nombre del archivo no cambian.
- **Kilometraje** (RN3 y CL4 de 001): el kilometraje actual usa las mismas reglas y los mismos mensajes. Un service se sigue aceptando con cualquier kilometraje válido, pero ahora puede subir el kilometraje actual del vehículo (RN3 de 009).
- **Fuera de alcance de 001 que entra en 009**: un dato del vehículo además de la patente, solo el kilometraje actual con su fecha.

### 002 -> 009

009 mantiene las cuentas, las sesiones, las copias y las reglas de dos dispositivos de 002. Lo que cambia:

- **Dos dispositivos** (RN7 de v2): si se actualiza el kilometraje a mano desde dos dispositivos, queda el último que se guardó, y la libreta usa el guardado al descargarla.
- **Rendimiento** (RN8 de v2): guardar el kilometraje es una acción más, de menos de 1 segundo, y la prueba de 1.000 dueños la suma en cada vuelta.
- **Sin conexión** (FR-018 de v2): vale también para la ventana nueva.
- **Una regla por sentencia** (plan de v2): la edición de un service bloquea primero el vehículo (`FOR NO KEY UPDATE`), en el mismo orden que eliminarlo, y sube el kilometraje en la misma sentencia. Si el vehículo se elimina a la vez desde otro dispositivo, la edición responde que el vehículo fue eliminado, en lugar de un error (T026 de 009).

### 003 -> 009

009 mantiene los vehículos, sus reglas y sus direcciones. Lo que cambia:

- **Vehículo**: suma el kilometraje actual y su fecha. Se mantienen al corregir la patente y se borran con el vehículo. Agregar un vehículo no lo pide. Al publicar v9, los que tienen services arrancan con el del service de más kilómetros; si hay varios con esos kilómetros, con la fecha más reciente (aclaración del 2026-12-08 de 009).
- **Vehículo eliminado desde otro dispositivo** (RN5 de v3): actualizar el kilometraje se suma a las acciones que muestran "Este vehículo fue eliminado desde otro dispositivo." y vuelven a "Mis vehículos".

### 004 -> 009

009 mantiene el sistema visual de 004, con sus colores, tipografías y tamaños de letra. Lo que cambia:

- **Pantalla del vehículo** (FR-004 de v4): entre la patente, con la cantidad y el último service, y los botones va la tarjeta del kilometraje actual: "Kilometraje actual", el valor en 18 px semibold, "Actualizado el …" y el botón de texto "Actualizar kilometraje", con el lápiz. Sin kilometraje, dice "Sin cargar". Es una tarjeta como las de "Mi perfil" (aclaración del 2026-12-08 de 009).
- **Tarjeta de vehículo** (RN7 de v4): suma el kilometraje entre la chapa y la cantidad, en semibold, de 16 px y de 18 px desde 1.024 px, como la fecha y el costo de la tarjeta de service (aclaración del 2026-12-09 de 009). Sin kilometraje, la línea no aparece.
- **Ventanas y avisos** (FR-005, FR-014 y RN10 de v4): se suman la ventana "Actualizar kilometraje" y el aviso "Kilometraje actualizado.".

### 007 -> 009

009 mantiene los íconos, los botones con solo un ícono y los globos de 007. Lo que cambia:

- **Íconos** (RN4 de v7): se suma `pencil` en "Actualizar kilometraje". La etiqueta, el valor y la fecha no llevan íconos (RN2 de v7).
- **Ventanas** (FR-005 y CL2 de v7): la ventana nueva lleva la X, y mientras se guarda, la X, "Cancelar" y Escape no hacen nada. Pasan a ser ocho ventanas.

### 008 -> 009

009 mantiene las medidas en rem y las direcciones en inglés de 008. Lo que cambia:

- **Direcciones** (RN3 de v8): se suma `#/vehicles/{vehículo}/mileage`. No tiene dirección vieja, porque la ventana no existía en v7. Son 18 direcciones, más `*`, en `GuanteraRouter.addresses.test.tsx`.
- **Tareas**: lo que falta de T046–T050 y T052–T112 pasa a 009.

### 004 -> 010

010 mantiene el sistema visual de 004, sus botones, sus ventanas y sus confirmaciones. El detalle está en "Cambios sobre v1 a v9" de la spec 010. Lo que cambia:

- **Pantalla del vehículo** (FR-004 de v4, con el cambio de 009): las acciones van en una barra entre la tarjeta del kilometraje y la búsqueda. "Corregir patente" y "Eliminar vehículo" dejan el final de la pantalla y pasan al menú "Más acciones", y la línea del final desaparece. La cantidad y el último service siguen debajo de la patente (aclaración del 2026-12-12 de 010).
- **Disposición** (RN3 de v4): la barra va en una fila en la computadora, desde 1.024 px, y en dos en el celular y la tablet, en lugar de cambiar a los 640 px.
- **Espaciado** (RN4 de v4): la barra usa la distancia entre bloques, 24 px y 32 en la computadora (aclaración del 2026-12-12 de 010). La pantalla del vehículo ya no tiene la línea del final.
- **Botones** (RN5 de v4): "Corregir patente" y "Eliminar vehículo" pasan de botón de texto y de peligro en texto a opciones del menú. En el celular, "Descargar libreta" dice "Libreta" y, mientras se prepara, "Preparando…", con el nombre completo para el lector de pantalla.
- **Foco** (FR-005 de v4): la ventana "Corregir patente" y la confirmación "¿Eliminar AB 123 CD?" devuelven el foco a "Más acciones".
- **Al implementar**: "Más acciones" va siempre en la primera fila de la barra, también en la computadora, para que un menú abierto no se cierre al girar una tablet. Con la letra agrandada, los botones de la fila 2 pasan uno debajo del otro en cuanto el texto no entra en su mitad, y en la computadora los que no entran pasan a la fila siguiente.

### 006 -> 010

010 mantiene el menú de la cuenta de 006 tal como está. Lo que cambia:

- **Menú** (RN3 de v6): el menú "Más acciones" funciona igual (historial, teclado, tocar afuera, transición) y se ve igual, con la misma sombra, así que el menú de la cuenta deja de ser lo único de Guantera con sombra. A diferencia del de la cuenta, no tiene nada arriba de las opciones y se abre arriba del botón si no entra debajo.
- **Un solo menú abierto**: abrir uno cierra el otro, con el mismo toque (CL4 de 010).
- **Al implementar**: "Mi perfil" y "Cerrar sesión" eligen la opción con `chooseItem`, como las del vehículo: foco en el botón, cierre del menú, se quita su paso del historial y después la acción. Hacen lo mismo que en v9, y el menú se ve idéntico (T032 de 010).

### 007 -> 010

010 mantiene la familia de íconos, los tamaños y los globos de 007. Lo que cambia:

- **Botones con solo un ícono** (RN3 de v7): se suma "Más acciones", con `ellipsis`, cuadrado y secundario como las flechas del paginador. Es el primero cuyo globo no dice exactamente lo que anuncia el lector de pantalla: el globo dice "Más acciones", y el lector, "Más acciones para AB 123 CD".
- **Íconos con texto** (RN4 de v7): "Corregir patente" (`pencil`) y "Eliminar vehículo" (`trash-2`) conservan sus íconos dentro del menú.

### 009 -> 010

010 mantiene el kilometraje actual, su ventana, su dirección y sus reglas. Lo que cambia:

- **Tarjeta del kilometraje** (FR-002 y RN4 de v9): queda sin botón. Se deja de usar la aclaración del 2026-12-09 de 009 sobre el subrayado de "Actualizar kilometraje".
- **"Actualizar kilometraje"**: pasa a la barra como botón secundario, con `gauge` en lugar de `pencil`. En el celular dice "Kilometraje". Al guardar, el foco vuelve a ese botón (RN2 de v9).
- **Tareas**: el resto de T046–T116 pasa a 010.

### 001 -> 011

011 mantiene todo lo de 001 en español. El detalle está en "Cambios sobre v1 a v10" de la spec 011. Lo que cambia:

- **Costo** (RN5 de 001): cada costo tiene su moneda, ARS o USD, con los mismos límites del monto. Los services con costo que ya existen quedan en ARS, y los que no tienen costo, sin moneda.
- **Textos del costo**: "El costo tiene que ser un monto en pesos, con hasta 2 decimales." pasa a "El costo tiene que ser un monto con hasta 2 decimales.", y "El costo no puede superar $ 999.999.999,99." muestra el máximo en la moneda elegida (con ARS, igual que antes).
- **Formatos** (RN2, RN3 y RN5 de 001): valen para el español. En inglés, MM/DD/YYYY, coma de miles y millas, de 0 a 1,242,742 mi. Siempre se guardan kilómetros.
- **Libreta** (RN7 de 001 y `contracts/libreta-pdf.md`): se descarga en el idioma que se está usando, con cada costo en su moneda. En español es igual a la de v10, salvo los costos en dólares, que dicen "US$".
- **Fuera de alcance de 001 que entra en 011**: el inglés de Estados Unidos y el dólar estadounidense. Los demás idiomas y monedas siguen afuera.

### 002 -> 011

- **Cuenta**: suma su idioma. Se guarda al crearla, con el que se estaba usando, vale en todos los dispositivos y se cambia en "Mi perfil". Las cuentas que ya existen quedan en español.
- **Emails** (v2): van en el idioma de la cuenta, aunque se pidan desde una pantalla en el otro idioma.
- **Dos dispositivos** (RN7 de 002): si se cambia el idioma desde dos a la vez, queda el último que se guardó.

### 004 -> 011

- **Formulario del service** (RN6 de 004): el "$" fijo del costo se reemplaza por el selector de moneda, a la izquierda del monto. "Kilometraje" muestra "mi" en inglés.
- **Fecha** (RN6 y CL20 de 004): el campo muestra el formato del idioma de Guantera, no el del dispositivo.
- **Pantallas sin sesión** (FR-006 de 004): suman al pie el botón "English" o "Español".
- **Textos y accesibilidad** (FR-019 de 004): en el idioma elegido.

### 006 -> 011

- **Mi perfil** (RF5 de 006): suma la tarjeta "Idioma", después de "Contraseña" y antes de "Eliminar cuenta". El menú de la cuenta no cambia.
- **Fuera de alcance de 006 que entra en 011**: el idioma como preferencia de la cuenta. El tema y las notificaciones siguen afuera.

### 007 -> 011

- **Íconos** (RN4 de 007): suma `languages`, en el botón para cambiar de idioma de las pantallas sin sesión.

### 009 -> 011

- **Kilometraje actual**: en inglés se ve y se escribe en millas, y se sigue guardando en kilómetros. La comparación de RN3 de 009 se hace con los kilómetros, y si no se cambia el número de millas, los kilómetros guardados no cambian.
- **Libreta** (RN6 de 009): en inglés, "Current mileage: 32,498 mi as of 12/08/2026".
- **Fuera de alcance de 009 que entra en 011**: las millas. Las demás unidades siguen afuera.

### 010 -> 011

- **Textos**: la barra y el menú suman su versión en inglés ("Mileage", "Log", "More actions for AB 123 CD").
- **Pendientes**: T039–T112 y dos decisiones del dueño (CL13 de 010 y la patente en el registro de PostgreSQL) pasan a 011.

## Fuera de alcance acumulado (todavía no)

Lo que todavía no construye ninguna spec. Entre corchetes, las specs que lo dejaron afuera.

- Pagos y planes. [001, 002, 003]
- Más de 20 vehículos por cuenta. [003]
- Ponerle un nombre o apodo a un vehículo. [003]
- Ordenar, buscar o filtrar vehículos. [003, 004]
- Un selector para pasar de un vehículo a otro sin volver a "Mis vehículos". [003]
- Recordar al iniciar sesión cuál fue el último vehículo que se vio. [003]
- Mover un service de un vehículo a otro. [003]
- Descargar una libreta con varios vehículos juntos. [003]
- Compartir un vehículo con otra cuenta. [003]
- Usar Guantera sin conexión a internet. [001, 002]
- Usar Guantera sin cuenta. [002]
- Iniciar sesión con Google, Facebook u otros servicios. [002]
- Verificación en dos pasos. [002, 006]
- Ver o cerrar una por una las sesiones de otros dispositivos. Se cierran todas al crear una contraseña nueva o al eliminar la cuenta, y desde 006 también al cambiar la contraseña, salvo la del dispositivo que se usó. [002, 006]
- Pedir datos personales además del email, como nombre, apellido, DNI o teléfono. [002, 006]
- Cambiar la foto de perfil, subir una propia o mostrar iniciales. [006]
- Avisar al email anterior cuando se cambia el email, con o sin un enlace para deshacer el cambio. [006] Riesgo aceptado: quien sepa la contraseña puede cambiar el email y quedarse con la cuenta (Assumptions de 006).
- Guardar en la cuenta el email con el que se creó o los anteriores. El registro de actividad une el anterior con el nuevo durante 30 días. [006]
- Cancelar un cambio de email pendiente: vence solo, o se anula al cambiar la contraseña. [006]
- Preferencias de la cuenta: tema o notificaciones. [006] (011 suma el idioma.)
- Otras opciones en el menú de la cuenta además de "Mi perfil" y "Cerrar sesión". [006]
- Pasar a la cuenta los datos guardados con v1 en el dispositivo. [002]
- Transferir el historial de una patente a otra cuenta. [002]
- Ver los cambios de otro dispositivo sin actualizar la pantalla. [002]
- Una página de privacidad o de términos y condiciones (solo está la línea de FR-011 de 002). [002]
- Avisar por email de un inicio de sesión nuevo o de un cambio de contraseña. [002, 006]
- Límite de pedidos por IP, pantalla de administración y emails en HTML (los dejó afuera el plan de 002). [002]
- Importar datos, incluso desde una libreta descargada de Guantera. [001]
- Datos del vehículo además de la patente: tipo, marca, modelo, año o color. [001, 003, 004] (009 suma solo el kilometraje actual.)
- Datos del service además de fecha, kilometraje, qué se hizo y costo: taller, mecánico, repuestos, fotos o tickets. [001]
- Recordatorios o avisos del próximo service, también por kilometraje. [001, 009]
- Totales, estadísticas o gráficos, también totales o comparaciones entre vehículos. [001, 003]
- Buscar en otros datos del service además de "Qué se hizo": fecha, kilometraje o costo. [004]
- Filtrar los services por rango de fechas, kilometraje o costo. [004]
- Ordenar los services de otra forma. [004]
- Recordar la búsqueda o el filtro. [004] (005 pone el año en la dirección de la pantalla del vehículo.)
- Números de página para saltar a una página puntual, o botones de primera y última página. [005]
- Elegir cuántos vehículos o services se ven por página. [005]
- Desplazamiento infinito o botón "Cargar más". [005]
- Recordar la página al volver a entrar a una pantalla con "← Mis vehículos", "Guantera" o una tarjeta (con Atrás, al actualizar y con un enlace copiado sí se ve, porque está en la dirección desde el 2026-12-02), y poner en la dirección o recordar lo que se escribió en la búsqueda. [005]
- Paginar la libreta. [005]
- Paginar otras listas además de "Mis vehículos" y los services. [005]
- Descargar una libreta solo con los services filtrados. [004]
- Cambiar el contenido de la libreta, salvo la línea del kilometraje actual de la portada, que suma 009. [004, 005]
- Modo oscuro, elegir colores o temas. [004]
- Logo, ilustraciones o fotos: "Guantera" se muestra solo como texto. [004, 007] (006 suma solo la silueta de la foto genérica, igual para todas las cuentas, que desde 007 es el ícono de persona de Lucide.)
- Elementos 3D, parallax, sonidos o animaciones decorativas. [004]
- Emojis, en Guantera y en la libreta. [007]
- Íconos de otra familia, con relleno, de colores o animados. [007]
- Íconos junto a datos, en títulos, en los botones que envían o cancelan, o en la libreta. [007]
- Íconos según el tipo de vehículo. [007]
- Elegir o personalizar los íconos. [007]
- Un botón para borrar la búsqueda dentro del campo. [007]
- La X en las confirmaciones y el triángulo en "Eliminar tu cuenta". [007]
- Abrir el calendario del navegador en la computadora desde el campo "Fecha". [007]
- Globos en los botones que tienen texto, o en el celular. [007]
- Compartir la libreta desde la app. [001]
- Verificar la patente en un registro oficial. [001]
- Otros idiomas o variantes, como inglés británico o portugués, y otras monedas además de ARS y USD. [001, 011]
- Mostrar "No encontramos lo que buscás." en cualquier dirección desconocida: llevan a "Mis vehículos" con sesión y a "Iniciá sesión" sin sesión. [008]
- Cortes de pantalla que no crezcan con la letra del navegador. [008]
- Sacar las direcciones viejas en español: siguen llevando a las nuevas. [008]
- Historial de kilometrajes anteriores, gráficos o promedios de kilómetros por día. [009]
- Calcular cuántos kilómetros se hicieron desde el último service. [009]
- Actualizar el kilometraje desde "Mis vehículos" o al agregar un vehículo. [009]
- Borrar el kilometraje actual o elegir a mano su fecha. [009]
- Avisar cuando el kilometraje cargado es menor que el anterior. [009]
- Otras unidades además de kilómetros y millas, como galones o consumo. [009, 011]
- Mostrar la fecha del kilometraje en "Mis vehículos". [009]
- Completar el kilometraje de un service nuevo con el kilometraje actual. [009]
- Una barra de acciones del vehículo que quede fija al desplazarse. [010]
- Un botón flotante para "Agregar service". [010]
- Mover a una barra o a un menú las acciones de otras pantallas, como "Mis vehículos" o "Mi perfil". [010]
- Una dirección propia para el menú "Más acciones". [010]
- Accesibilidad de la libreta PDF. [001]
- Elegir la unidad de distancia o el formato de fecha aparte del idioma. [011]
- Convertir montos de una moneda a otra o mostrar cotizaciones. [011]
- Traducir lo que escribe el dueño. [011]
- Direcciones distintas según el idioma, como /en/login. [011]
- Un selector de idioma en el menú de la cuenta. [011]
- Banderas para elegir el idioma. [011]
- Patentes de otros países, como las de Estados Unidos. [011]
- Volver a enviar en el idioma nuevo los emails que ya se enviaron. [011]
- Un título de pestaña distinto por pantalla, como "Log in · Guantera". [011]

### Ya salieron de la lista

- Cuentas, registro, inicio de sesión y contraseñas: estaban fuera en 001 y entraron en 002.
- Sincronizar los datos entre dispositivos o navegadores: fuera en 001, entró en 002.
- Recuperar los datos si se borran: fuera en 001, entró en 002 (los datos viven en la cuenta, con copias diarias).
- Verificar el email al crear la cuenta: estaba fuera en la descripción de 002 y entró en su clarify (RN10).
- Más de un vehículo por cuenta: estaba fuera en 001 y 002 y entra en 003, con un máximo de 20.
- Buscar o filtrar services: estaba fuera en 001 y entra en 004, con la búsqueda en "Qué se hizo" y el filtro por año.
- Cambiar el email de la cuenta: estaba fuera en 002 y entra en 006, con la contraseña actual y un enlace al email nuevo.
- Cambiar la contraseña sin usar la recuperación por email: estaba fuera en 002 y entra en 006, con la contraseña actual.
- El kilometraje actual del vehículo, con su fecha: es un dato del vehículo además de la patente, que estaba fuera desde 001, y entra en 009, también en la portada de la libreta. Los demás datos del vehículo siguen afuera.
- El inglés de Estados Unidos, las millas, el dólar estadounidense y el idioma como preferencia de la cuenta: estaban fuera en 001, 006 y 009 y entran en 011.
